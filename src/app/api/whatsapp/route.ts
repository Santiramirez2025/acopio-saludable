// Webhook de WhatsApp Cloud API: el mismo vendedor del chat de la web, atendiendo WhatsApp.
//
// Tres cosas que no son obvias y que si se hacen mal se pagan caro:
//
// 1) Se verifica la firma de Meta y se rechaza lo que no venga firmado. Sin esto, cualquiera
//    que descubra la URL manda mensajes falsos y nos hace gastar tokens de API a su gusto.
// 2) Se contesta 200 enseguida y el trabajo pesado va en after(). Meta reintenta si tardás,
//    y un reintento con la respuesta ya mandada es el mismo mensaje dos veces.
// 3) El dedupe es la base: el wamid es clave primaria, así que una reentrega no inserta nada
//    y no se contesta. Antes era un Set en memoria que se perdía con cada instancia.
//
// La charla vive en la base: el hilo sobrevive a que Vercel recicle, y una persona puede
// tomarla desde el panel. Cuando la charla está en manos de una persona, el bot se calla.
//
// Las reglas de contenido son las mismas que en la web: salud se contesta siempre igual y
// sin pasar por el modelo.

import { after, NextResponse } from "next/server";
import crypto from "node:crypto";
import { cola } from "@/lib/atencion";
import { atenderWhatsapp, type Cambio, type Entrante } from "@/lib/whatsapp-entrada";
import { encolar, marcarFallo, marcarProcesado } from "@/lib/cola-webhook";
import { correrRecordatoriosSiToca } from "@/lib/whatsapp-recordatorio-correr";

export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // hace falta crypto y after()
export const maxDuration = 120; // el asistente de Santiago puede encadenar varias herramientas

function firmaValida(crudo: string, cabecera: string | null): boolean {
  const secreto = process.env.WHATSAPP_APP_SECRET;
  if (!secreto || !cabecera?.startsWith("sha256=")) return false;
  const esperada = crypto.createHmac("sha256", secreto).update(crudo).digest();
  const recibida = Buffer.from(cabecera.slice(7), "hex");
  return esperada.length === recibida.length && crypto.timingSafeEqual(esperada, recibida);
}

/** Meta pide esto una sola vez, cuando se da de alta la URL en la consola. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const esperado = process.env.WHATSAPP_VERIFY_TOKEN;
  if (esperado && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === esperado) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200, headers: { "content-type": "text/plain" } });
  }
  return new Response("no", { status: 403 });
}

export async function POST(req: Request) {
  const crudo = await req.text();
  const firma = req.headers.get("x-hub-signature-256");
  if (!firmaValida(crudo, firma)) {
    // Esto es lo primero que hay que mirar cuando "no contesta": si el app secret está mal
    // pegado, todos los webhooks mueren acá y sin este log no se ve.
    console.error("whatsapp: firma inválida", { conFirma: Boolean(firma), conSecreto: Boolean(process.env.WHATSAPP_APP_SECRET), bytes: crudo.length });
    return NextResponse.json({ error: "firma inválida" }, { status: 401 });
  }

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = JSON.parse(crudo);
  } catch {
    console.error("whatsapp: cuerpo no es JSON");
    return NextResponse.json({ ok: true }); // nunca devolver error: Meta reintenta
  }

  const mensajes: { m: Entrante; nombre: string | null }[] = [];
  for (const e of (cuerpo.entry as { changes?: Cambio[] }[]) ?? []) {
    for (const c of e.changes ?? []) {
      const nombres = new Map((c.value?.contacts ?? []).map((k) => [k.wa_id ?? "", k.profile?.name ?? null]));
      for (const m of c.value?.messages ?? []) mensajes.push({ m, nombre: nombres.get(m.from) ?? null });
    }
  }
  console.log("whatsapp: webhook recibido", { mensajes: mensajes.length, tipos: mensajes.map((x) => x.m.type) });
  // 20/12: primero se guarda en la cola. Si la base no responde, 500: Meta lo reintenta y no se pierde la charla.
  try {
    await encolar(mensajes.filter((x) => x.m?.from && x.m.id).map((x) => ({ id: x.m.id, payload: x })));
  } catch (e) {
    console.error("whatsapp: no se pudo encolar, se pide reintento a Meta", e);
    return NextResponse.json({ error: "reintentar" }, { status: 500 });
  }

  // El 200 sale ahora; contestar puede tardar varios segundos y Meta no espera.
  after(async () => {
    // En paralelo y no uno detrás del otro: si alguien manda «Hola» y «¿hay almendras?» juntos,
    // los dos quedan guardados enseguida y el vendedor contesta una sola vez, al último, con los dos a la vista.
    await Promise.all(
      mensajes.map(async ({ m, nombre }) => {
        if (!m?.from || !m.id) return;
        try {
          await atenderWhatsapp(m, nombre);
          await marcarProcesado(m.id).catch(() => undefined);
        } catch (e) {
          console.error("whatsapp: atender falló, queda en la cola", cola(m.from), e);
          await marcarFallo(m.id, e).catch(() => undefined);
        }
      }),
    );
    await correrRecordatoriosSiToca();
  });

  return NextResponse.json({ ok: true });
}

