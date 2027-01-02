// 1/1/2027 (Santiago: «es muy largo el postventa y puede molestar»). Ese mismo día contestaron tres clientes («Todo
// bárbaro», «Todo ok, gracias») y el bot no les dijo nada: sin IA nadie leía la nota del vendedor, y el pedido viejo
// guardado frenaba la respuesta. Lo que se contesta a la postventa, la recompra y la promo es fijo y corto.
// Acá va lo puro; los datos del pedido los pone atencion.ts.

type Turno = { de: string; texto: string };
export type MensajePropio = { tipo: "postventa" | "recompra" | "promo"; orden: number | null; camino: string | null };

/** ¿Lo último que le mandamos fue una postventa, una recompra o una promo? */
export function ultimoAutomatico(historial: Turno[]): MensajePropio | null {
  const u = [...historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  const m = u.match(/^\[(Postventa|Recompra) pedido AS-\d+ \(id (\d+)\)\]/);
  if (m) return { tipo: m[1] === "Postventa" ? "postventa" : "recompra", orden: Number(m[2]), camino: null };
  if (u.startsWith("[Promo semanal]")) return { tipo: "promo", orden: null, camino: u.match(/carrito: (\/carrito\?p=[^\s\]]+)/)?.[1] ?? null };
  return null;
}

export type Intencion = "mal" | "mal-detalle" | "repetir" | "cambiar" | "bien";
const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

const MAL = /\bno (me |nos )?(gust|lleg|vino|trajer|estaba[n]? buen|era[n]? buen|son buen)|\b(feo|fea|feos|feas|rancio|rancia|rancios|rancias|humedo|humeda|humedos|humedas|vencid\w*|podrid\w*|bichos?|gorgojos?|polillas?|moho|rot[oa]s?|abiert[oa]s?|falt(o|aba|aban|aron)|horrible|malisim\w*|mal sabor|viej[oa]s|dur[oa]s|sec[oa]s|pas(o|aron) mal|cayo mal|decepcion\w*|reclamo|devolu\w*)\b/;

/** Qué quiso decir, o null si es otra cosa (una pregunta, un producto): sigue el camino de siempre. */
export function leerRespuesta(texto: string, tipo: MensajePropio["tipo"]): Intencion | null {
  const t = limpio(texto);
  if (!t || t.length > 300) return null;
  if (/^algo no me gusto$/.test(t)) return "mal";
  if (/^quiero cambiar algo$/.test(t)) return "cambiar";
  if (!/\bnada mal\b/.test(t) && MAL.test(t)) return "mal-detalle";
  if (/[?¿]/.test(texto)) return null;
  // 2/1/2027 (Higinia): «Sí llegó bien pero me cobraron mucho por traerme» recibió «¡Qué bueno!». Con un pero o una queja de precio, no es «bien».
  if (/\bpero\b|\b(muy|mas|tan|re) car[oa]s?\b|\bcobra(n|ron|ste)? (mucho|de mas|demasiado|caro)\b/.test(t) && !/\bpero (muy )?(ric|buen|bien)/.test(t)) return "mal-detalle";
  if (/^(si )?(quiero repetir|lo mismo|si lo mismo|repetir|repito|quiero lo mismo|si quiero lo mismo)$/.test(t)) return "repetir";
  if (tipo !== "postventa") return /^(si|dale|bueno|si dale|si quiero|quiero|si por favor|ok si|si gracias|dale si|ok dale)$/.test(t) ? "repetir" : null;
  if (t.length <= 120 && /\b(barbaro|bien|ric[oa]s?|riquisim[oa]s?|excelentes?|buen[oa]s?|buenisim[oa]s?|ok|perfecto|gusto|gustaron|encanto|encantaron|genial|espectacular|impecable|diez|10|gracias|conforme|contenta?|contento|si)\b/.test(t)) return "bien";
  return null;
}

export const TEXTO_BIEN = "¡Qué bueno! Gracias por contarnos 💚\nCuando quieras repetir, tocá acá y te lo llevamos.";
export const TEXTO_MAL = "Uy, perdón. ¿Qué fue lo que no te gustó? Contame y lo vemos.";
export const TEXTO_MAL_DETALLE = "Uy, perdón por eso, y gracias por avisarnos. Lo vemos y te escribimos por acá.";
export const TEXTO_CAMBIAR = "¡Dale! Decime qué querés llevar y te paso el total.";
export const TEXTO_OTRA_DIRECCION = "¡Dale! ¿A qué calle, número y barrio te lo llevamos?";
/** No se puede armar solo (producto que no está, otra provincia): lo cierra una persona. */
export const TEXTO_REPETIR_A_MANO = "¡Genial! Te confirmo el total y el día por acá.";

/** «Libertad 370» se nombra; «Es a 5 cuadras de la ruta 38 ya que el negocio…» no. */
const calleClara = (calle: string) => calle.length <= 45 && /\d/.test(calle) && !/^(es|est[aá]|a|al|frente|entre|por|cerca)\b/i.test(calle.trim());

/** La oferta de repetir: qué lleva, total con envío y a dónde. Un toque y queda el pedido. */
export function textoRepetir(o: { renglones: string[]; subtotal: number; envio: number; calle: string; ciudad: string; pesos: (n: number) => string }): string {
  return `¡Genial! Te llevamos lo mismo:\n${o.renglones.map((r) => `• ${r}`).join("\n")}\n\nCon ${o.pesos(o.envio)} de envío son ${o.pesos(o.subtotal + o.envio)}, y lo pagás cuando te llega.\n${calleClara(o.calle) ? `¿Va a ${o.calle}${o.ciudad && !limpio(o.calle).includes(limpio(o.ciudad)) ? `, ${o.ciudad}` : ""}?` : "¿Va a la misma dirección de la otra vez?"}`;
}

/** El carrito de un pedido anterior, para cotizarlo con los precios de hoy. null si algo no se puede repetir solo. */
export function lineasParaRepetir(items: { codigo: string; cantidad: number; comboSlug: string | null }[]): { tipo: "producto" | "combo"; id: string; cantidad: number }[] | null {
  if (!items.length || items.some((i) => !i.comboSlug && /^(MANUAL|KIT-)/i.test(i.codigo))) return null;
  const combos = new Map<string, number>();
  for (const i of items) if (i.comboSlug) combos.set(i.comboSlug, Math.min(combos.get(i.comboSlug) ?? Infinity, i.cantidad));
  return [
    ...[...combos].map(([id, cantidad]) => ({ tipo: "combo" as const, id, cantidad })),
    ...items.filter((i) => !i.comboSlug).map((i) => ({ tipo: "producto" as const, id: i.codigo, cantidad: i.cantidad })),
  ];
}

export const ID_REPITE = "repite|";
export const ID_REPITE_OTRA = "repite-otra|";
export const ID_REPETIR = "repetir|";
/** Los botones propios de este módulo: repetir|399, repite|399, repite-otra|399. */
export function leerToqueRepetir(id: string | null | undefined): { paso: "ofrecer" | "confirmar" | "otra-direccion"; orden: number } | null {
  const m = (id ?? "").match(/^(repetir|repite|repite-otra)\|(\d+)$/);
  return m ? { paso: m[1] === "repetir" ? "ofrecer" : m[1] === "repite" ? "confirmar" : "otra-direccion", orden: Number(m[2]) } : null;
}
