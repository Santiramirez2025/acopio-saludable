// Pulso de ventas (Santiago 30/11: «con el Meta Ads prendido siempre queda una o dos para cerrar;
// revisá cada 10 o 20 minutos, pero económico»). El Vigía llama primero a ?que=pulso: el código
// separa las charlas que de verdad piden una mano y, si no hay ninguna, el agente termina sin leer nada.

export type MsgPulso = { de: string; texto: string; fecha: Date };
export type CharlaPulso = { telefono: string; nombre: string | null; anuncio: boolean; mensajes: MsgPulso[] };
export type Accionable = { telefono: string; nombre: string | null; motivo: "sin_respuesta" | "quiere_comprar"; ultimos: { de: string; texto: string; hace: string }[] };

const SI = /(^|[\s¡!,.])(s[ií]+|dale|ok(a|ey)?|okk*|listo|lo quiero|la quiero|quiero (el|un|uno|dos|comprar|pedir)|confirm\w*|arm[aá]l[oa]|dej[aá]l[oa]|mand[aá]l[oa]|tra[eé]l[oa]|me interesa (el|comprar)|compro)([\s!.,]|$)/i;
const PAGO = /(transfer(i|í|encia|ir)|comprobante|ya (te )?(pagu[eé]|deposit[eé])|^\[foto)/i;
const NO = /(no gracias|no,? gracias|m[aá]s adelante|lo pienso|te aviso|cuando cobre|despu[eé]s te|no por ahora|muy lejos|mucho (el )?env[ií]o)/i;
const DIRECCION = /(📍|ubicaci[oó]n|\b(calle|av\.?|avenida|pasaje|bv\.?|boulevard|barrio|b[°º])\b|\b(?!(?:hace|haga|tengo|son|unos|unas|como|por|de|a|los|las|con)\b)[a-záéíóúñ]{3,}\.? \d{2,5}\b(?!\s*,?\s*(a[ñn]os|kg|kilos?|gr|g\b|mil|pesos|%|personas|d[ií]as|u\b|unidades)))/i;

// Un «gracias», «ok» o «bueno» al final no espera respuesta: no es una charla trabada.
const CIERRE = /^[\s¡!.]*(muchas\s+)?(gracias|ok+|okey|bueno|buenas|dale|listo|perfecto|genial|joya|igualmente|de nada|chau|bendiciones|👍|🙏|❤️|😊|🙌)[\s\S]{0,40}$/i;

const hace = (f: Date, ahora: number) => {
  const m = Math.round((ahora - f.getTime()) / 60_000);
  return m < 60 ? `${m} min` : `${Math.round(m / 60)} h`;
};

/**
 * sin_respuesta: el último mensaje es del cliente, tiene más de `minSinRespuesta` minutos y menos de 3 h
 * (el bot no contestó: caída, audio, foto rara).
 * quiere_comprar: en las últimas 3 h el cliente dijo que sí y pasó dirección o ubicación, no se echó atrás
 * después, y no tiene pedido abierto creado en los últimos 3 días.
 */
export function accionables(charlas: CharlaPulso[], conPedido: Set<string>, ahora = Date.now(), minSinRespuesta = 4): Accionable[] {
  const out: Accionable[] = [];
  for (const c of charlas) {
    const ms = [...c.mensajes].sort((a, b) => a.fecha.getTime() - b.fecha.getTime());
    if (!ms.length) continue;
    const ult = ms[ms.length - 1];
    const edadUlt = ahora - ult.fecha.getTime();
    const ultimos = ms.slice(-5).map((m) => ({ de: m.de, texto: m.texto.slice(0, 220), hace: hace(m.fecha, ahora) }));
    if (ult.de === "cliente" && edadUlt > minSinRespuesta * 60_000 && edadUlt < 3 * 3_600_000 && !/^\[(reacci[oó]n|sticker)/i.test(ult.texto) && !CIERRE.test(ult.texto.trim())) {
      out.push({ telefono: c.telefono, nombre: c.nombre, motivo: "sin_respuesta", ultimos });
      continue;
    }
    if (conPedido.has(c.telefono)) continue;
    const recientes = ms.filter((m) => m.de === "cliente" && ahora - m.fecha.getTime() < 3 * 3_600_000);
    if (!recientes.length) continue;
    // 6/12 (Marcela): dio dirección y nombre, transfirió y mandó el comprobante, y no se le creó el pedido porque
    // nunca dijo «sí». Querer transferir o mandar el comprobante también es un sí.
    const esSi = (t: string) => SI.test(t) || PAGO.test(t);
    const iSi = recientes.findIndex((m) => esSi(m.texto));
    const hayDir = recientes.some((m) => DIRECCION.test(m.texto));
    const ultNo = [...recientes].reverse().find((m) => NO.test(m.texto));
    const ultSi = iSi >= 0 ? [...recientes].reverse().find((m) => esSi(m.texto)) : undefined;
    const echoAtras = ultNo && (!ultSi || ultNo.fecha.getTime() > ultSi.fecha.getTime());
    if (iSi >= 0 && hayDir && !echoAtras) out.push({ telefono: c.telefono, nombre: c.nombre, motivo: "quiere_comprar", ultimos });
  }
  return out;
}
