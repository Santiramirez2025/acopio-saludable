// Notificaciones de Mercado Libre (questions, orders_v2). ML espera un 200 rápido; lo demás se hace igual
// dentro del tiempo de la función. Si algo se pierde, el barrido diario lo levanta.
import { NextResponse } from "next/server";
import { avisarVenta, conectado, miUsuario, responderPregunta } from "@/lib/mercadolibre";
import { esDeNuestraCuentaMl, recursoNotificacionMl } from "@/lib/mercadolibre-reglas";
import { conRegistro } from "@/lib/salud";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const n = (await req.json().catch(() => ({}))) as { topic?: unknown; resource?: unknown; user_id?: unknown };
  // ML no firma las notificaciones: solo se procesa lo que tiene la forma de ML y es de nuestra cuenta. Lo demás
  // recibe 200 igual (no le contamos a nadie qué rechazamos) y el barrido diario levanta lo que se pierda.
  const r = recursoNotificacionMl(n.topic, n.resource);
  if (!r || !(await conectado())) return NextResponse.json({ ok: true });
  try {
    if (!esDeNuestraCuentaMl(n.user_id, await miUsuario())) {
      console.warn("ml notificación: de otra cuenta, ignorada", r.tipo);
      return NextResponse.json({ ok: true });
    }
    if (r.tipo === "pregunta") {
      await conRegistro("ml-pregunta", () => responderPregunta(r.id), (x) => `${r.id}: ${x}`);
    } else {
      await avisarVenta(`/orders/${r.id}`);
    }
  } catch (e) {
    console.error("ml notificación", r.tipo, e);
  }
  return NextResponse.json({ ok: true });
}
