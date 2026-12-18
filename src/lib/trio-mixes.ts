// 18/12 (Santiago): oferta de prueba «Trío de Mixes (3 kg)», combo 283 del panel. Trae 1 kg de Mix tropical
// (LG-MIXTROP), 1 kg de Mix energizante (LG-MIXENERG) y 1 kg de Mix cervecero (LG-MIXCERV), de La Granja.
// $29.000 más el envío de la zona; en Córdoba Capital, $39.900 con el envío. Va en un anuncio aparte y no toca el
// Trío de dátiles. Existe porque el Trío depende de que haya dátiles y los mixes se fraccionan fácil.
// Reglas: se ofrece solo con el combo activo en el panel y con los tres mixes en stock; si falta uno (el
// energizante es el que suele faltar), no se vende: vuelve en unos días y se ofrece el Trío.
// Puro: se prueba sin base.

export const TRIO_MIXES_SLUG = "trio-de-mixes-3-kg";
export const PRECIO_TRIO_MIXES = 29000;

/** Lo que trae, tal cual (guía fija: no se inventan contenidos, gramos ni promesas de salud). */
export const TRAE_TRIO_MIXES = "1 kg de Mix tropical, 1 kg de Mix energizante y 1 kg de Mix cervecero";
/** Para qué es cada uno, con las palabras del anuncio. Nada de salud. */
export const USO_TRIO_MIXES = "el Tropical para lo dulce y la merienda, el Energizante para arrancar el día o el gimnasio, y el Cervecero para la cerveza del finde";

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const MIXES = /\b(tropical|energizante|cervecero)\b/g;
const UN_MIX = /\b(tropical|energizante|cervecero)\b/;

/** El cliente (o la charla) pide el Trío de Mixes: lo nombra, o nombra dos de los tres mixes. */
export function pideTrioDeMixes(texto: string | null | undefined): boolean {
  const t = plano(texto ?? "");
  if (/\btrio de (los )?mix(es)?\b|\btrio mixes\b|\b(tres|3|los 3|los tres) mixes\b/.test(t)) return true;
  return new Set(t.match(MIXES) ?? []).size >= 2;
}

/** El anuncio que tocó es el del Trío de Mixes (el gancho de las bolsitas del súper, o nombra los mixes). */
export function anuncioDeMixes(texto: string | null | undefined): boolean {
  const t = plano(texto ?? "");
  if (!t.trim()) return false;
  return pideTrioDeMixes(t) || (/\bmix(es)?\b/.test(t) && UN_MIX.test(t)) || (/bolsitas/.test(t) && /medio kilo/.test(t) && /\b3 kilos\b/.test(t));
}

export type EstadoTrioMixes = { activo: boolean; disponible: boolean; faltan: string[] };

/** Se vende solo si está activo en el panel y tiene los tres mixes. */
export const trioMixesSeVende = (e: EstadoTrioMixes | null | undefined): boolean => !!e && e.activo && e.disponible && !e.faltan.length;

const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;

/** Lo que falta, para decirlo al cliente («Mix energizante»). */
const loQueFalta = (e: EstadoTrioMixes) => (e.faltan.length ? e.faltan.join(" y ") : "uno de los mixes");

export type ZonaMixes = "capital" | "propia" | "otra" | null;

/**
 * La respuesta con precio, sin modelo. Córdoba Capital: $39.900 con el envío. Carlos Paz y la zona: $29.000 más su
 * envío. Fuera de la zona, o sin saber de dónde es: el precio y la pregunta de la ciudad. Después del precio, la
 * invitación a sumar algo (la ganancia está en lo que suman).
 */
export function textoTrioMixes(a: { estado: EstadoTrioMixes; zona: ZonaMixes; envio?: number | null; lugar?: string | null; nombre?: string | null; precioTrio?: number }): string {
  const hola = a.nombre ? `¡Hola, ${a.nombre}! ` : "";
  if (!trioMixesSeVende(a.estado)) {
    const trio = a.precioTrio ? ` a ${pesos(a.precioTrio)}` : "";
    const falta = a.estado.activo && a.estado.faltan.length ? `: nos falta ${loQueFalta(a.estado)}` : "";
    return `${hola}El Trío de Mixes hoy no lo tenemos${falta} y vuelve en unos días. Si querés, te ofrezco el Trío de frutos secos (1 kg de mix con cajú y girasol, 1 kg de dátiles y 1 kg de pasas)${trio}. ¿Te lo dejo listo?`;
  }
  const base = `${hola}El Trío de Mixes trae ${TRAE_TRIO_MIXES}: ${USO_TRIO_MIXES}.`;
  const sumar = "Si querés sumar algo más (nuez, almendras, dátiles), va en el mismo envío.";
  if (a.zona === "capital") {
    const envio = a.envio ?? 10900;
    return `${base} Son ${pesos(PRECIO_TRIO_MIXES + envio)} con el envío a tu casa en ${a.lugar || "Córdoba Capital"}, y lo pagás cuando te llega, en efectivo o por transferencia. ${sumar}`;
  }
  if (a.zona === "propia" && a.envio != null) {
    const envioTxt = a.envio > 0 ? ` más ${pesos(a.envio)} de envío: ${pesos(PRECIO_TRIO_MIXES + a.envio)} en total` : ", con el envío sin cargo";
    return `${base} Son ${pesos(PRECIO_TRIO_MIXES)}${envioTxt} a ${a.lugar || "tu casa"}, y lo pagás cuando te llega, en efectivo o por transferencia. ${sumar}`;
  }
  return `${base} Sale ${pesos(PRECIO_TRIO_MIXES)} más el envío. ¿De qué ciudad sos, así te digo cuánto te queda?`;
}

/** Lo que el vendedor (modelo) tiene que hacer en una charla del Trío de Mixes: guía fija, como la del Trío. */
export function instruccionTrioMixes(a: { estado: EstadoTrioMixes; cordoba351?: boolean; precioTrio?: number }): string {
  if (!trioMixesSeVende(a.estado)) {
    return (
      ` Es el anuncio del TRÍO DE MIXES (slug ${TRIO_MIXES_SLUG}), pero HOY NO SE VENDE: falta ${loQueFalta(a.estado)}. En ESTE mensaje decí en media frase que el Trío de Mixes vuelve en unos días ` +
      `y ofrecé el Trío de frutos secos (slug trio-de-frutos-secos)${a.precioTrio ? ` a ${pesos(a.precioTrio)}` : ""}. No cargues el Trío de Mixes al pedido ni prometas cuándo vuelve.`
    );
  }
  return (
    ` Es el anuncio del TRÍO DE MIXES: combo slug ${TRIO_MIXES_SLUG}, a ${pesos(PRECIO_TRIO_MIXES)} con cualquier medio de pago. Ofrecé ESE combo, no el Trío de dátiles ni otro. ` +
    `Trae EXACTAMENTE ${TRAE_TRIO_MIXES} (no agregues ingredientes, gramos ni otros contenidos; no digas el costo). Para qué es: ${USO_TRIO_MIXES}. ` +
    `Sin promesas de salud (nada de «saludable para el corazón», «baja el colesterol», «da energía» como beneficio médico). ` +
    `Envío: en Córdoba Capital son ${pesos(PRECIO_TRIO_MIXES + 10900)} con el envío incluido ($10.900); en cualquier otro lugar sumá SIEMPRE el envío de esa zona (cotizar_envio) y decí el total. ` +
    `Se paga al recibir, en efectivo o por transferencia. Después de darle el precio, en la misma respuesta o la siguiente, ofrecé sumar algo más en el mismo envío (nuez, almendras, dátiles u otro producto que pida).` +
    (a.cordoba351 ? ` Su número es de Córdoba (351) y todavía no dijo de dónde es: decí «${pesos(PRECIO_TRIO_MIXES + 10900)} con envío a tu casa en Córdoba» y preguntá si es para Córdoba Capital.` : "")
  );
}
