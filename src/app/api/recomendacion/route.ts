// El checkout pregunta si quien compra tiene beneficio por recomendación, para mostrarlo antes de confirmar.
// Devuelve solo el porcentaje y el texto: nada sobre quién recomendó ni sobre otros pedidos.
// 10/12 (Rodri): con freno por IP (ver RECOMENDACION_MAX_POR_IP): la ruta es pública, recorre todos los pedidos
// y su respuesta dice si un teléfono ya compró. Pasado el tope contesta «sin beneficio»; el pedido lo recalcula igual.

import { NextResponse } from "next/server";
import { beneficioRecomendacion } from "@/lib/recomendacion-db";
import { admiteFreno, ipDe, RECOMENDACION_MAX_POR_IP, respuestaRecomendacion, SIN_BENEFICIO, VENTANA_PUBLICA_MS } from "@/lib/freno";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let c: { telefono?: unknown; email?: unknown; origen?: unknown };
  try {
    c = await req.json();
  } catch {
    return NextResponse.json(SIN_BENEFICIO);
  }
  const s = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  const admite = admiteFreno(`recomendacion:${ipDe(req)}`, RECOMENDACION_MAX_POR_IP, VENTANA_PUBLICA_MS);
  try {
    const b = await respuestaRecomendacion(admite, () => beneficioRecomendacion({ telefono: s(c.telefono, 40), email: s(c.email, 160), origen: s(c.origen, 300) }));
    return NextResponse.json({ pct: b.pct, texto: b.texto, ...("tipo" in b ? { tipo: b.tipo } : {}) });
  } catch (e) {
    console.error("beneficio recomendación", e);
    return NextResponse.json(SIN_BENEFICIO);
  }
}
