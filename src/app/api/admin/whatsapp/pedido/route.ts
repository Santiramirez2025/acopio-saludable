// Crear a mano el pedido de una venta cerrada en el chat (por ejemplo, una de antes de que
// las ventas por WhatsApp se cargaran solas). Solo administrador.
//
// POST { telefono, nombre, camino, medio: "TRANSFERENCIA" | "AL_RECIBIR", lugar, costoEnvio, direccion?, horario?, mayoristaPct?, retiro? }
// retiro: true (o costoEnvio 0 con «retira»/«YPF» en lugar o dirección): retira en el punto de encuentro, sin envío.
// mayoristaPct (10, 15 o 20): precio por volumen sobre la lista web; reemplaza el descuento por transferencia.
// Devuelve link: la página del pedido (total, datos para transferir y estado), para mandarla en la charla.
// Sin el link, el agente que arma el pedido no tenía cómo pasarle al cliente dónde pagarlo.

import { esAdmin } from "@/lib/admin-acceso";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { completarEntrega, crearPedidoWhatsapp, numeroPedido } from "@/lib/pedidos";
import { leerPedido } from "@/lib/pedido-enlace";
import { guardarPedido } from "@/lib/whatsapp-memoria";
import { urlSitio } from "@/lib/sitio";
import { esRetiro } from "@/lib/envio-whatsapp";
import { imagenRecibo } from "@/lib/presupuesto-firma";
import { enviarSaliente } from "@/lib/whatsapp-cloud";
import { registrarSalida } from "@/lib/whatsapp-memoria";
import { cotizarCarrito } from "@/lib/tienda";
import { ErrorPedido } from "@/lib/pedido-calculos";
import { errorNoVendibles, renglonesNoVendibles } from "@/lib/pedido-equipo";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const s = (k: string) => (typeof b[k] === "string" ? String(b[k]).trim() : "");
  const telefono = s("telefono").replace(/\D/g, "");
  const camino = s("camino");
  if (!telefono || !camino.startsWith("/carrito?p=")) return NextResponse.json({ error: "Faltan teléfono o pedido" }, { status: 400 });
  const medio = s("medio") === "AL_RECIBIR" ? "AL_RECIBIR" : "TRANSFERENCIA";
  const lineas = leerPedido(camino.slice("/carrito?p=".length));
  // 1/12 (Mari, fruta escurrida): lo que no se puede vender hoy se dice con nombre, antes de crear (antes: 500 o renglón perdido).
  const noVendibles = renglonesNoVendibles(lineas, (await cotizarCarrito(lineas)).lineas);
  if (noVendibles.length) return NextResponse.json({ error: errorNoVendibles(noVendibles), noVendibles }, { status: 422 });
  const pedido = await crearPedidoWhatsapp({
    lineas,
    medioPago: medio,
    nombre: s("nombre"),
    telefono,
    envio: { lugar: s("lugar") || "A confirmar", costo: Number.isFinite(Number(b.costoEnvio)) && b.costoEnvio !== "" ? Number(b.costoEnvio) : null, retiro: esRetiro(b) },
    mayoristaPct: Number(b.mayoristaPct) || 0,
  }).catch((e: unknown) => (e instanceof ErrorPedido ? e : Promise.reject(e)));
  if (pedido instanceof ErrorPedido) return NextResponse.json({ error: pedido.message }, { status: 422 });
  if (s("direccion") || s("horario")) await completarEntrega(pedido.id, { direccion: s("direccion"), horario: s("horario") });
  await guardarPedido(telefono, `orden:${pedido.id}`);
  // 1/12 (Santiago: «el presupuesto por imagen queda mucho mejor»): el pedido que carga el equipo también le llega
  // al cliente como recibo en imagen (sin dátiles mientras faltan). Con { recibo: false } no se manda.
  let recibo = false;
  if (b.recibo !== false) {
    const img = await imagenRecibo(pedido, camino, s("nombre"), medio, s("lugar"), Number.isFinite(Number(b.costoEnvio)) && b.costoEnvio !== "" ? Number(b.costoEnvio) : null).catch(() => null);
    if (img && (await enviarSaliente(telefono, img).catch(() => false))) {
      recibo = true;
      await registrarSalida(telefono, "persona", `[Foto] ${img.pie}`).catch(() => undefined);
    }
  }
  return NextResponse.json({ ok: true, pedido: numeroPedido(pedido.id), id: pedido.id, total: Number(pedido.total), recibo, link: `${urlSitio()}/pedido/${pedido.token}` });
}
