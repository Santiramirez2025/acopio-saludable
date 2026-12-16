// Presupuesto y recibo en imagen para WhatsApp (Santiago 30/11: «lo que está funcionando mucho es mandar la foto con el
// presupuesto y la fecha»). El bot manda la imagen sola: cada cotización con envío sale como presupuesto y cada venta
// cerrada como recibo, con la letra serif y la marca de Acopio.
//
// La imagen la dibuja /api/presupuesto-imagen con los datos que viajan en la URL. Van firmados (HMAC) para que nadie pueda
// fabricar un «recibo de Acopio» cambiando la URL.

export type Comprobante = {
  /** p = presupuesto, r = recibo, n = caja navideña personalizada, e = recibo de pedido pagado y entregado (16/12) */
  t: "p" | "r" | "n" | "e";
  /** Caja navideña: lo que sale por separado, tachado arriba del total. */
  antes?: string;
  /** Caja navideña: el precio de la caja (sin envío). */
  precioCaja?: string;
  /** AS-00199 (solo recibo) */
  nro?: string;
  /** Primer nombre del cliente */
  para?: string;
  /** «lunes 30 de noviembre» */
  fecha: string;
  /** [nombre, precio] */
  items: [string, string][];
  /** «$3.000», «Sin cargo» */
  envio?: string;
  total: string;
  /** «Martes 1/12, desde las 16 h» */
  entrega?: string;
  /** «Pagás al recibir, efectivo o transferencia» */
  pago?: string;
};

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const AR_MS = 3 * 3_600_000;

/** «lunes 30 de noviembre», en hora de Argentina. */
export function fechaLarga(ms: number): string {
  const d = new Date(ms - AR_MS);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

/** «2 x Mix con cajú — $11.500» → ["2 x Mix con cajú", "$11.500"]. Los renglones que no tienen precio se descartan. */
export function itemsDeRenglones(renglones: string[]): [string, string][] {
  return renglones
    .map((r) => {
      const i = r.lastIndexOf(" — ");
      return i > 0 ? ([r.slice(0, i).trim(), r.slice(i + 3).trim()] as [string, string]) : null;
    })
    .filter((x): x is [string, string] => Boolean(x && /\$/.test(x[1])))
    .slice(0, 12);
}

const aBytes = (s: string) => new TextEncoder().encode(s);

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function desdeB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function firma(datos: string, secreto: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", aBytes(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = new Uint8Array(await crypto.subtle.sign("HMAC", k, aBytes(datos)));
  return b64url(s).slice(0, 22);
}

/**
 * Compara dos firmas sin cortar en el primer carácter distinto (Rodri 1/12): con `!==` el tiempo de
 * respuesta dice cuántos caracteres del principio acertó quien prueba firmas. Sin node:crypto porque
 * la ruta corre en edge.
 */
export function igualesTiempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

const secretoDe = () => process.env.COMPROBANTE_SECRETO || process.env.NEXTAUTH_SECRET || "";

/** La URL pública de la imagen, o null si no hay secreto configurado. */
export async function urlComprobante(c: Comprobante, base: string, secreto = secretoDe()): Promise<string | null> {
  if (!secreto) return null;
  const d = b64url(aBytes(JSON.stringify(c)));
  return `${base.replace(/\/$/, "")}/api/presupuesto-imagen?d=${d}&s=${await firma(d, secreto)}`;
}

/** Lee y verifica los datos de la URL. null si la firma no coincide o los datos no sirven. */
export async function leerComprobante(d: string | null, s: string | null, secreto = secretoDe()): Promise<Comprobante | null> {
  if (!d || !s || !secreto || d.length > 6000) return null;
  if (!igualesTiempoConstante(await firma(d, secreto), s)) return null;
  try {
    const c = JSON.parse(new TextDecoder().decode(desdeB64url(d))) as Comprobante;
    if ((c.t !== "p" && c.t !== "r" && c.t !== "n" && c.t !== "e") || !Array.isArray(c.items) || !c.items.length || typeof c.total !== "string") return null;
    return c;
  } catch {
    return null;
  }
}
