// Postventa: la pregunta para romper el hielo a los 3–10 días de entregado (ver postventa-reglas.ts).
// Sale una sola vez por pedido, con plantilla (pasaron más de 24 h). Santiago dio el sí el 15/12 («Sí, hacé todo»):
// viene prendida, pero cada corrida primero le pregunta a Meta si la plantilla está APROBADA y, si no, no manda nada.
// Se apaga con AUTOMATICOS_APAGAR=postventa. Pasa por bloqueoAutomatico (nunca a quien no contestó el último automático, a quien atiende
// Santiago, a quien tiene un pedido sin entregar ni a quien está charlando).

import { automaticoActivo, bloqueoAutomatico } from "./automaticos";
import { prisma } from "./prisma";
import { primerNombre } from "./whatsapp-interactivo";
import { numeroPedido } from "./pedido-calculos";
import { resumenPedido, type ItemRecompra } from "./recompra-reglas";
import { puedeSalirPostventa, PLANTILLA_POSTVENTA, CUERPO_POSTVENTA, BOTON_BIEN, BOTON_MAL, BOTON_REPETIR, VENTANA_POSTVENTA, textoPostventa } from "./postventa-reglas";
import { telefonoWa } from "./telefono";

const GRAPH = "https://graph.facebook.com/v21.0";
const TOPE = 30;

type Candidato = { id: number; nombre: string; telefono: string };

async function candidatos(): Promise<Candidato[]> {
  return prisma.$queryRaw<Candidato[]>`
    SELECT o."id", o."nombre", o."telefono" FROM "Order" o
    JOIN LATERAL (SELECT max(e."fecha") AS entregado FROM "OrderEvent" e WHERE e."orderId" = o."id" AND e."estado" = 'ENTREGADO') ev ON true
    WHERE o."estado" = 'ENTREGADO' AND o."nombre" NOT ILIKE '%prueba%'
      AND coalesce(ev.entregado, o."updatedAt") BETWEEN now() - make_interval(days => ${VENTANA_POSTVENTA.hasta}) AND now() - make_interval(days => ${VENTANA_POSTVENTA.desde})
      AND NOT EXISTS (SELECT 1 FROM "Order" n WHERE n."id" <> o."id" AND n."createdAt" > o."createdAt" AND n."estado" <> 'CANCELADO'
                      AND right(regexp_replace(n."telefono", '[^0-9]', '', 'g'), 10) = right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10))
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."id" LIKE 'post.q1.' || o."id"::text || '.%')
      -- 20/12 (Eva, AS-00232): ya había escrito «muy buena calidad todo» y le llegó «¿qué tal te llegó?». Si el cliente
      -- escribió después de recibir el pedido, no se le pregunta.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."de" = 'cliente' AND m."fecha" > coalesce(ev.entregado, o."updatedAt")
                      AND right(m."telefono", 10) = right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10))
      AND NOT EXISTS (SELECT 1 FROM "WhatsappConversacion" c WHERE c."baja" AND right(c."telefono", 10) = right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10))
    ORDER BY o."id"
    LIMIT ${TOPE}`;
}

/** Estado de la plantilla en Meta (APPROVED, PENDING, REJECTED…), o null si no se pudo saber. */
export async function estadoPlantillaPostventa(): Promise<string | null> {
  const token = process.env.WHATSAPP_TOKEN;
  const waba = process.env.WHATSAPP_WABA_ID;
  if (!token || !waba) return null;
  const res = await fetch(`${GRAPH}/${waba}/message_templates?name=${PLANTILLA_POSTVENTA}&fields=name,status`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const j = (await res.json().catch(() => null)) as { data?: { name: string; status: string }[] } | null;
  return j?.data?.find((t) => t.name === PLANTILLA_POSTVENTA)?.status ?? null;
}

async function plantilla(tel: string, nombre: string, resumen: string): Promise<boolean> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return false;
  const p = (text: string) => ({ type: "text", text });
  const res = await fetch(`${GRAPH}/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ messaging_product: "whatsapp", to: tel, type: "template", template: { name: PLANTILLA_POSTVENTA, language: { code: "es_AR" }, components: [{ type: "body", parameters: [p(nombre), p(resumen)] }] } }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res?.ok) console.error("postventa: plantilla rechazada", res?.status, res ? (await res.text()).slice(0, 300) : "");
  return Boolean(res?.ok);
}

/** Con simular, dice a quién le saldría sin mandar nada. */
export async function correrPostventa(opts: { simular?: boolean } = {}): Promise<{ enviados: string[]; saldrian: string[]; salteados: string[]; fallidos: number; prendido: boolean; plantilla: string | null }> {
  const prendido = automaticoActivo("postventa");
  const estado = await estadoPlantillaPostventa();
  const enviados: string[] = [];
  const saldrian: string[] = [];
  const salteados: string[] = [];
  let fallidos = 0;
  if (!opts.simular && !puedeSalirPostventa(prendido, estado)) return { enviados, saldrian, salteados, fallidos, prendido, plantilla: estado };
  for (const o of await candidatos()) {
    const tel = telefonoWa(o.telefono);
    if (!tel) { fallidos++; continue; }
    const items = await prisma.$queryRaw<ItemRecompra[]>`SELECT "codigo", "producto", "presentacion", "cantidad", "comboSlug" FROM "OrderItem" WHERE "orderId" = ${o.id} ORDER BY "id"`;
    if (!items.length) continue;
    const quien = `${o.nombre} (${numeroPedido(o.id)})`;
    const bloqueo = await bloqueoAutomatico(tel);
    if (bloqueo) { salteados.push(`${quien}: ${bloqueo}`); continue; }
    if (opts.simular) { saldrian.push(quien); continue; }
    const nombre = primerNombre(o.nombre) || "¿cómo estás?";
    if (await plantilla(tel, nombre, resumenPedido(items))) {
      const texto = textoPostventa({ id: o.id, numero: numeroPedido(o.id), nombre, items, hoyMs: Date.now() });
      await prisma.$executeRaw`
        INSERT INTO "WhatsappConversacion" ("telefono", "nombre", "ultimoMensaje") VALUES (${tel}, ${o.nombre}, now())
        ON CONFLICT ("telefono") DO UPDATE SET "ultimoMensaje" = now()`;
      await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${`post.q1.${o.id}.${Date.now()}`}, ${tel}, 'bot', ${texto})`;
      enviados.push(quien);
    } else fallidos++;
    await new Promise((r) => setTimeout(r, 500));
  }
  return { enviados, saldrian, salteados, fallidos, prendido, plantilla: estado };
}

/** Cuántos contestaron y cuántos compraron en los 10 días siguientes (lo lee la rutina de mejora diaria). */
export async function medirPostventa(dias = 30): Promise<{ enviadas: number; contestaron: number; compraron: number }> {
  const [r] = await prisma.$queryRaw<{ enviadas: bigint; contestaron: bigint; compraron: bigint }[]>`
    SELECT count(*) AS enviadas,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = e."telefono" AND m."de" = 'cliente' AND m."fecha" > e."fecha" AND m."fecha" < e."fecha" + interval '3 days')) AS contestaron,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(e."telefono", 10) AND o."estado" <> 'CANCELADO' AND o."createdAt" > e."fecha" AND o."createdAt" < e."fecha" + interval '10 days')) AS compraron
    FROM "WhatsappMensaje" e WHERE e."id" LIKE 'post.q1.%' AND e."fecha" > now() - (${dias} * interval '1 day')`;
  return { enviadas: Number(r?.enviadas ?? 0), contestaron: Number(r?.contestaron ?? 0), compraron: Number(r?.compraron ?? 0) };
}

/** Pide a Meta la plantilla (categoría marketing). Solo cuando Santiago dé el sí: Meta la revisa antes de dejarla usar. */
export async function crearPlantillaPostventa(): Promise<unknown> {
  const token = process.env.WHATSAPP_TOKEN;
  const waba = process.env.WHATSAPP_WABA_ID;
  if (!token || !waba) return { error: "faltan WHATSAPP_TOKEN o WHATSAPP_WABA_ID" };
  const res = await fetch(`${GRAPH}/${waba}/message_templates`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: PLANTILLA_POSTVENTA,
      language: "es_AR",
      category: "MARKETING",
      components: [
        { type: "BODY", text: CUERPO_POSTVENTA, example: { body_text: [["Ana", "la Alacena de frutos secos"]] } },
        { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: BOTON_BIEN }, { type: "QUICK_REPLY", text: BOTON_MAL }, { type: "QUICK_REPLY", text: BOTON_REPETIR }] },
      ],
    }),
  });
  return res.json();
}
