/**
 * 27/11 (seguridad): ¿se puede sumar lo que pide el cliente al MISMO pedido ya tomado?
 *
 * Solo si todavía no está cobrado. Si el pedido ya figura como pagado (PAGADO o con pagadoAt: Mercado Pago aprobado o
 * transferencia que confirmó Santiago), sumarle ítems sube el total pero el pedido sigue «pagado»: el repartidor ve
 * «pagado» y lo agregado se entrega sin cobrar la diferencia. En ese caso no se suma solo: queda el aviso para Santiago
 * y el resto sigue como siempre (carrito aparte, que se cobra aparte). Puro.
 */
export function puedeSumarAOrden(o: { estado: string; pagadoAt?: Date | string | null }): boolean {
  return o.estado === "PENDIENTE_PAGO" && !o.pagadoAt;
}

/** ¿Hay que avisarle a Santiago un cambio que no se cargó solo? Pedido tomado, sin salir y (si está cobrado) siempre. */
export function avisarCambioNoCargado(estado: string | null | undefined): boolean {
  return estado === "PENDIENTE_PAGO" || estado === "PAGADO";
}

/**
 * 9/12 (Olga, AS-00257): pidió 1 kg de nuez, el bot lo sumó al pedido y le dijo «tocá el botón para confirmarlo»; ella
 * preguntó «¿qué botón?» y el bot lo volvió a sumar: el pedido quedó con 2 kg y $83.900 en vez de $59.400. Lo mismo
 * que ya se sumó en los últimos 5 minutos no se suma de nuevo (es la misma charla re-explicándose, no un pedido nuevo).
 * Puro.
 */
export function yaSumadoRecien(eventos: { nota: string | null; fecha: Date | string }[], agregado: string, ahora: number = Date.now()): boolean {
  if (!agregado) return false;
  const marca = `Sumó por WhatsApp: ${agregado} (`;
  return eventos.some((e) => (e.nota ?? "").startsWith(marca) && ahora - new Date(e.fecha).getTime() < 5 * 60_000);
}

/**
 * 9/12 (Olga, AS-00257): con el pedido ya tomado, lo que pide se suma DIRECTO al pedido y los botones se sacan, pero el
 * texto del modelo seguía diciendo «Tocá el botón para confirmarlo». Ella contestó «¿Qué botón? No entiendo» y hubo que
 * escribirle a mano. Ya sumado: se sacan las frases que la mandan a tocar un botón y, si no quedó dicho, se avisa que ya
 * está en el pedido con el total nuevo. Puro.
 */
export function textoTrasSumar(texto: string, total: number): string {
  const plata = `$${Math.round(total).toLocaleString("es-AR")}`;
  const frases = texto.split(/(?<=[.!?])\s+/);
  const quedan = frases.filter((f) => !/\bbot[oó]n|\btoc(?:á|a|ar|alo|álo|ás|as)\b/i.test(f));
  let limpio = quedan.join(" ").trim();
  const sacoAlgo = quedan.length < frases.length;
  if (sacoAlgo || !limpio) {
    const yaDice = /ya (?:te )?(?:lo |la |los |las )?(?:sum|agreg)|qued[oó] sumad/i.test(limpio);
    const aviso = yaDice ? "" : `Ya quedó sumado a tu pedido${limpio.includes(plata) ? "" : `: el total queda en ${plata}`}, no tenés que tocar nada.`;
    limpio = [limpio, aviso].filter(Boolean).join(" ").trim();
  }
  return limpio;
}

const sinT = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const NUM = "(?:\\d+|un|uno|una|dos|tres|cuatro|cinco)";
/**
 * 19/12 (Ana, AS-00328: «voy a querer dos combos» → el bot ofreció «¿dejar 2 Tríos en vez de los 3?» y ella «Sí, 2 Tríos»;
 * se sumaron 2 a los 3 y el pedido quedó en $130.900). Es un CAMBIO de cantidad, no algo que se suma: el pedido se
 * reemplaza. Mira lo que escribió el cliente y la última pregunta de Acopio.
 */
export function esCambioDeCantidad(cliente: string, ultimoAcopio = ""): boolean {
  const c = sinT(cliente);
  const a = sinT(ultimoAcopio);
  if (/\b(sum[aá]|sumame|agreg|ademas|tambien|otro mas|otra mas|uno mas|una mas)\b/.test(c)) return false;
  const re = new RegExp(`\\b(en vez de (?:los |las )?${NUM}|en lugar de (?:los |las )?${NUM}|voy a querer ${NUM}|quiero (?:solo|solamente|nada mas) ${NUM}|que sean ${NUM}|(?:deja|dejalo|dejame|dejalos) (?:en |solo )?${NUM}|quedan? ${NUM}|bajalo a ${NUM}|cambio[, ]+(?:voy a querer|quiero) ${NUM})\\b`);
  if (re.test(c)) return true;
  // Responde que sí a «¿Querés dejar 2 … en vez de los 3?».
  return re.test(a) && /\b(si|dale|ok|perfecto|eso|exacto)\b|^\s*\d+\s+\w+/.test(c) && /\?/.test(ultimoAcopio);
}

/** 19/12 (Ana: «quedan 2 Tríos, $48.000 en total» sin el envío): si el texto no dice el total real, se lo agrega. */
export function conTotalReal(texto: string, total: number): string {
  const plata = `$${Math.round(total).toLocaleString("es-AR")}`;
  if (!texto || texto.includes(plata)) return texto;
  const sinTotalFalso = texto.replace(/,?\s*\$\s?[\d.]+\s+en total/gi, "");
  return `${sinTotalFalso.trimEnd().replace(/[.!]?$/, ".")} Con el envío, el total queda en ${plata}.`;
}
