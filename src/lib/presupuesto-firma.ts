// Firma sincrónica (Node) de la URL del comprobante: el mismo HMAC que verifica /api/presupuesto-imagen con Web Crypto.
// Separado de comprobante.ts para que la ruta edge no cargue node:crypto.
import { createHmac } from "node:crypto";
import { fechaLarga, itemsDeRenglones, type Comprobante } from "./presupuesto-imagen";
import { traeFaltante } from "./galeria";
import { avisoReparto } from "./salida-reparto";
import { urlSitio } from "./sitio";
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
  if (a.dia === "hoy") return "Hoy, desde las 16 h";
  if (a.dia === "mañana") return `Mañana ${DIAS[(new Date(ms - AR_MS).getUTCDay() + 1) % 7]}, desde las 16 h`;
  return `${a.dia.charAt(0).toUpperCase()}${a.dia.slice(1)}, desde las 16 h`;
}

/**
 * Santiago 30/11: lo que hoy falta (los dátiles) no va en presupuesto ni recibo: esa foto después no sirve.
 * Mira los nombres y los combos del carrito («c-trio-de-frutos-secos»).
 */
export function sinFaltantes(textos: string[], camino = ""): boolean {
  const combos = [...camino.matchAll(/c-([a-z0-9-]+)/g)].map((m) => m[1]);
  return !traeFaltante(textos.join(" "), combos);
}

type EnvioP = { costo: number | null; lugar?: string; alRecibir?: boolean; zonaPropia?: boolean; propia?: boolean; totalConEnvio: string | null };

/** El presupuesto en imagen para un pedido ya cotizado con envío. null si no corresponde (sin secreto, sin precios, con faltantes). */
export function imagenPresupuesto(p: { camino: string; renglones: string[]; total: string; envio?: EnvioP | null }, ahora = Date.now()): { tipo: "imagen"; url: string; pie: string } | null {
  if (!p.envio || p.envio.costo === null) return null;
  const items = itemsDeRenglones(p.renglones);
  if (!items.length || !sinFaltantes(p.renglones, p.camino)) return null;
  const total = p.envio.totalConEnvio ?? p.total;
  const cordoba = Boolean(p.envio.propia && !p.envio.zonaPropia && (p.envio.costo ?? 0) > 0) || /c[oó]rdoba|malague|calera/i.test(p.envio.lugar ?? "");
  const url = urlComprobanteSync({
    t: "p",
    fecha: fechaLarga(ahora),
    items,
    envio: p.envio.costo === 0 ? "Sin cargo" : pesos(p.envio.costo),
    total,
    entrega: p.envio.alRecibir || p.envio.zonaPropia ? (cordoba ? "Martes o viernes, en el viaje a Córdoba" : entregaCorta(ahora)) : "Por correo, al acreditarse el pago",
    pago: p.envio.alRecibir ? "Al recibir, efectivo o transferencia" : "Transferencia o Mercado Pago",
  });
  return url ? { tipo: "imagen", url, pie: `Tu presupuesto: ${total}` } : null;
}
