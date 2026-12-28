// Firma sincrónica (Node) de la URL del comprobante: el mismo HMAC que verifica /api/presupuesto-imagen con Web Crypto.
// Separado de comprobante.ts para que la ruta edge no cargue node:crypto.
import { cobraAntes } from "./trio-mixes";
import { createHmac } from "node:crypto";
import { fechaLarga, itemsDeRenglones, type Comprobante } from "./presupuesto-imagen";
import { traeFaltante } from "./galeria";
import { avisoReparto, entregaHoySiEntra } from "./salida-reparto";
import { urlSitio } from "./sitio";
import { REEMPLAZO_HOY } from "./stock-dia";
import { lineasConPrecioChat } from "./precio-chat";
import { pesos } from "./precios";

const secreto = () => process.env.COMPROBANTE_SECRETO || process.env.NEXTAUTH_SECRET || "";

export function urlComprobanteSync(c: Comprobante, base = urlSitio(), clave = secreto()): string | null {
  if (!clave) return null;
  const d = Buffer.from(JSON.stringify(c), "utf8").toString("base64url");
  const s = createHmac("sha256", clave).update(d).digest("base64url").slice(0, 22);
  return `${base.replace(/\/$/, "")}/api/presupuesto-imagen?d=${d}&s=${s}`;
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const AR_MS = 3 * 3_600_000;

/** «Hoy, desde las 16 h» / «Mañana martes, desde las 16 h» / «El lunes, desde las 16 h». */
export function entregaCorta(ms: number): string {
  const a = avisoReparto(ms);
  if (a.dia === "hoy") return entregaHoySiEntra(ms);
  if (a.dia === "mañana") return `Mañana ${DIAS[(new Date(ms - AR_MS).getUTCDay() + 1) % 7]}, desde el mediodía`;
  return `${a.dia.charAt(0).toUpperCase()}${a.dia.slice(1)}, desde el mediodía`;
}

/**
 * Santiago 30/11: lo que hoy falta (los dátiles) no va en presupuesto ni recibo: esa foto después no sirve.
 * Mira los nombres y los combos del carrito («c-trio-de-frutos-secos»).
 */
export function sinFaltantes(textos: string[], camino = ""): boolean {
  // 1/12: el Trío se vende con granola en lugar de los dátiles (REEMPLAZO_HOY): ese sí va, con el nombre de hoy.
  const combos = [...camino.matchAll(/c-([a-z0-9-]+)/g)].map((m) => m[1]).filter((c) => !REEMPLAZO_HOY[c]);
  return !traeFaltante(textos.map(renglonDeHoy).join(" "), combos);
}

/** «Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg) — $24.000» → «Trío de frutos secos (mix, pasas y granola) — $24.000» mientras va con reemplazo. */
export function renglonDeHoy(r: string): string {
  if (!/tr[ií]o de frutos secos/i.test(r) || !REEMPLAZO_HOY["trio-de-frutos-secos"]) return r;
  return r.replace(/(tr[ií]o de frutos secos)\s*·[^—]*?(?=\s*—|$)/i, "$1 (mix, pasas y granola)");
}

/**
 * El recibo en imagen de un pedido recién creado (bot o equipo). null si no corresponde (sin secreto, con faltantes).
 * 1/12: también para los pedidos que carga el equipo (antes solo salía en los que cerraba el bot).
 */
export async function imagenRecibo(
  pedido: { id: number; total: unknown; envioCobrado: unknown },
  camino: string,
  nombre: string | null,
  medio: "TRANSFERENCIA" | "AL_RECIBIR",
  lugar: string,
  costoEnvio: number | null,
  ahora = Date.now(),
  /** 15/12: el día que pidió el cliente («Jueves 17/12, desde las 16 h»); sin esto, el próximo reparto. */
  entregaPedida: string | null = null,
): Promise<{ tipo: "imagen"; url: string; pie: string } | null> {
  const { cotizarCarrito } = await import("./tienda");
  const { leerPedido } = await import("./pedido-enlace");
  const { numeroPedido } = await import("./pedidos");
  const cot = await cotizarCarrito(leerPedido(camino.replace(/^\/carrito\?p=/, "")));
  const chat = lineasConPrecioChat(cot.lineas);
  const renglones = chat.lineas.filter((l) => l.disponible).map((l) => renglonDeHoy(`${l.cantidad > 1 ? `${l.cantidad} x ` : ""}${l.nombre} — ${pesos(l.subtotal)}`));
  if (!renglones.length || !sinFaltantes(renglones, camino)) return null;
  const items = itemsDeRenglones(renglones);
  if (!items.length) return null;
  const envioCobrado = Number(pedido.envioCobrado);
  const cordoba = /c[oó]rdoba|malague|calera|allende/i.test(lugar);
  const n = (nombre ?? "").trim().split(/\s+/)[0];
  const url = urlComprobanteSync({
    t: "r",
    nro: numeroPedido(pedido.id),
    para: n && /^[\p{L}]{2,}$/u.test(n) && !/cliente/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : undefined,
    fecha: fechaLarga(ahora),
    items,
    envio: envioCobrado > 0 ? pesos(envioCobrado) : costoEnvio === 0 ? "Sin cargo" : undefined,
    total: pesos(Number(pedido.total)),
    entrega: medio === "AL_RECIBIR" ? (cordoba ? "En el viaje a Córdoba" : entregaPedida ?? entregaCorta(ahora)) : "Cuando se acredite el pago",
    pago: medio === "AL_RECIBIR" ? "Al recibir, efectivo o transferencia" : "Transferencia",
  });
  return url ? { tipo: "imagen", url, pie: `Tu pedido ${numeroPedido(pedido.id)}` } : null;
}

type EnvioP = { costo: number | null; lugar?: string; alRecibir?: boolean; zonaPropia?: boolean; propia?: boolean; totalConEnvio: string | null };

/** El presupuesto en imagen para un pedido ya cotizado con envío. null si no corresponde (sin secreto, sin precios, con faltantes). */
export function imagenPresupuesto(p: { camino: string; renglones: string[]; total: string; envio?: EnvioP | null }, ahora = Date.now()): { tipo: "imagen"; url: string; pie: string } | null {
  if (!p.envio || p.envio.costo === null) return null;
  const renglones = p.renglones.map(renglonDeHoy);
  const items = itemsDeRenglones(renglones);
  if (!items.length || !sinFaltantes(renglones, p.camino)) return null;
  const total = p.envio.totalConEnvio ?? p.total;
  const cordoba = Boolean(p.envio.propia && !p.envio.zonaPropia && (p.envio.costo ?? 0) > 0) || /c[oó]rdoba|malague|calera/i.test(p.envio.lugar ?? "");
  const url = urlComprobanteSync({
    t: "p",
    fecha: fechaLarga(ahora),
    items,
    envio: p.envio.costo === 0 ? "Sin cargo" : pesos(p.envio.costo),
    total,
    entrega: p.envio.alRecibir || p.envio.zonaPropia ? (cordoba ? "Martes o viernes, en el viaje a Córdoba" : entregaCorta(ahora)) : "Por correo, al acreditarse el pago",
    // 18/12: el Trío de Mixes no ofrece pagar al recibir.
    pago: p.envio.alRecibir && !cobraAntes(p.camino) ? "Al recibir, efectivo o transferencia" : "Transferencia o Mercado Pago",
  });
  return url ? { tipo: "imagen", url, pie: `Tu presupuesto: ${total}` } : null;
}

/**
 * 1/12 (Santiago, «cada presupuesto que mandamos con imagen cierra más»): el recordatorio de un carrito sin respuesta
 * lleva arriba el presupuesto en imagen, sin envío (el envío ya se le dijo en la charla o se lo dice el bot).
 */
export async function imagenPresupuestoCamino(camino: string, ahora = Date.now()): Promise<{ tipo: "imagen"; url: string; pie: string } | null> {
  if (!camino.startsWith("/carrito?p=")) return null;
  const { cotizarCarrito } = await import("./tienda");
  const { leerPedido } = await import("./pedido-enlace");
  const cot = await cotizarCarrito(leerPedido(camino.replace(/^\/carrito\?p=/, "")));
  const chat = lineasConPrecioChat(cot.lineas);
  const renglones = chat.lineas.filter((l) => l.disponible).map((l) => renglonDeHoy(`${l.cantidad > 1 ? `${l.cantidad} x ` : ""}${l.nombre} — ${pesos(l.subtotal)}`));
  if (!renglones.length || !sinFaltantes(renglones, camino)) return null;
  const items = itemsDeRenglones(renglones);
  const total = pesos(chat.lineas.filter((l) => l.disponible).reduce((a, l) => a + l.subtotal, 0));
  const url = urlComprobanteSync({ t: "p", fecha: fechaLarga(ahora), items, total, entrega: entregaCorta(ahora) + " (Carlos Paz y zona)", pago: "Al recibir o por transferencia" });
  return url ? { tipo: "imagen", url, pie: `Tu presupuesto: ${total}` } : null;
}

type ItemEntregado = { producto: string; presentacion: string; cantidad: number; precioUnitario: unknown };

/**
 * 16/12 (Santiago, por Martina 285: «a partir de ahora le mandemos a todos el recibo cuando pongo entregado»):
 * los datos del recibo de un pedido pagado y entregado. Si los renglones más el envío no dan el total
 * (combos con precio propio, descuentos), los renglones van sin precio y manda el total.
 */
export function comprobanteEntregado(
  p: { id: number; numero: string; nombre: string | null; total: unknown; envioCobrado: unknown; medioPago?: string | null },
  items: ItemEntregado[],
  ahora = Date.now(),
): Comprobante | null {
  if (!items.length) return null;
  const envio = Number(p.envioCobrado) || 0;
  const total = Number(p.total);
  const suma = items.reduce((a, i) => a + Number(i.precioUnitario) * i.cantidad, 0);
  const cierra = Math.abs(suma + envio - total) < 1;
  const n = (p.nombre ?? "").trim().split(/\s+/)[0];
  return {
    t: "e",
    nro: p.numero,
    para: n && /^[\p{L}]{2,}$/u.test(n) && !/cliente/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : undefined,
    fecha: fechaLarga(ahora),
    items: items.slice(0, 12).map((i) => [`${i.cantidad > 1 ? `${i.cantidad} x ` : ""}${i.producto} ${i.presentacion}`.trim(), cierra ? pesos(Number(i.precioUnitario) * i.cantidad) : ""] as [string, string]),
    envio: envio > 0 ? pesos(envio) : undefined,
    total: pesos(total),
    entrega: `Entregado el ${fechaLarga(ahora)}`,
    pago: p.medioPago === "MERCADO_PAGO" ? "Pagado con Mercado Pago" : "Pagado",
  };
}

export function imagenReciboEntregado(p: Parameters<typeof comprobanteEntregado>[0], items: ItemEntregado[], ahora = Date.now()): string | null {
  const c = comprobanteEntregado(p, items, ahora);
  return c ? urlComprobanteSync(c) : null;
}
