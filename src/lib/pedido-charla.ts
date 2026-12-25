// El pedido que se arma charlando: lo nuevo se suma a lo guardado y la zona ya dicha se reutiliza. Puro.
import { hablaDeFueraDeZona, zonaDeLugar } from "./envio-zona";
import { vecinaNombrada } from "./envios/vecinas";
import { lugarCotizado } from "./lugar-cotizado";
import { ENVIO_CORDOBA_AL_RECIBIR, ENVIO_CORDOBA_TRANSFERENCIA } from "./cordoba-viaje";
/** Suma lo nuevo a lo guardado: la misma cosa pisa la cantidad, el resto queda. */
export function sumarLineas(previas: { tipo: "producto" | "combo"; id: string; cantidad: number }[], nuevas: { tipo: "producto" | "combo"; id: string; cantidad: number }[]) {
  const out = previas.map((l) => ({ ...l }));
  for (const n of nuevas) {
    const i = out.findIndex((l) => l.tipo === n.tipo && l.id === n.id);
    if (i >= 0) out[i] = { ...out[i], cantidad: n.cantidad };
    else out.push({ ...n });
  }
  return out;
}

/** De dónde es, si ya lo dijo: el botón de zona, o el «Envío a X:» del vendedor. null si no se sabe. */
export function lugarDelHistorial(historial: { de: "yo" | "acopio"; texto: string }[]): string | null {
  for (const h of [...historial].reverse()) {
    if (h.de === "acopio") {
      const lugar = lugarCotizado(h.texto);
      if (lugar) return lugar;
      continue;
    }
    const t = h.texto.trim();
    if (/^(carlos paz( y zona)?|villa carlos paz|c[oó]rdoba capital)$/i.test(t)) return t.replace(/ y zona$/i, "");
  }
  return null;
}

/**
 * 2/12 (Angélica: dijo «soy de La Falda» dos veces y el bot le volvió a preguntar «¿De qué barrio o ciudad sos?»
 * dos veces más → «No, no nos estamos entendiendo»). Un lugar que no está en la lista de zonas igual es un lugar:
 * «soy de X», «vivo en X», «somos de X», «estoy en X (ciudad)». Puro.
 */
export function dijoDeDonde(texto: string): boolean {
  return /\b(soy de|somos de|vivo en|vivimos en|soy del barrio|estoy en el barrio|es (para|en) (el barrio|la ciudad de))\s+\S+/i.test(texto ?? "");
}

/**
 * 16/11 (seguridad): el cliente nombró en la charla un lugar fuera de la zona propia (Córdoba Capital, Malagueño,
 * otra provincia o «por correo»). Desde el 15/11 una dirección o un «los espero» cierran un pedido Cobrar al entregar,
 * y una dirección como «Av. Colón 1234, Córdoba» no la detecta lugarDelHistorial (solo mira el botón y «Envío a X:»).
 * Si el mismo mensaje nombra un lugar de la zona propia, vale ese. Puro.
 */
/**
 * 26/11 (Myriam: «La Antartida 598 esq San Luis»; Su: «entre San Luis y Mendoza»): en Carlos Paz muchas calles se llaman
 * como provincias o ciudades. «esq. San Luis», «entre X y Y», «calle Mendoza» o «Córdoba 450» son calles, no lugares:
 * se sacan antes de buscar si nombra algo fuera de la zona. «Av. Colón 1234, Córdoba» sigue diciendo Córdoba.
 */
export function sinCallesConNombreDeLugar(t: string): string {
  return t
    .replace(/\b(entre)\s+[a-záéíóúñ.]+(?:\s+[a-záéíóúñ.]+){0,2}\s+y\s+[a-záéíóúñ.]+(?:\s+[a-záéíóúñ.]+){0,2}/gi, " ")
    .replace(/\b(esq\.?|esquina|calle|av\.?|avda\.?|avenida|pasaje|pje\.?|bv\.?|bulevar|boulevard)\s+[a-záéíóúñ.]+(?:\s+(?!y\b)[a-záéíóúñ.]+){0,2}/gi, " ")
    .replace(/\b[a-záéíóúñ]{3,}(?:\s+[a-záéíóúñ]{3,})?\s+\d{1,5}\b/gi, " ");
}

export function clienteNombraFueraDeZona(historial: { de: "yo" | "acopio"; texto: string }[], textoActual = ""): boolean {
  const delCliente = [...historial.filter((h) => h.de === "yo").map((h) => h.texto), textoActual].filter(Boolean).map(sinCallesConNombreDeLugar);
  return delCliente.some((t) => {
    const z = zonaDeLugar(t, null);
    return z ? z.tipo !== "propia" : hablaDeFueraDeZona(t);
  });
}

/**
 * 22/11 (Liliana, Bialet Massé, AS-152): el bot le cotizó «Envío: $ 3.000 · Total con envío $27.000», ella dijo
 * «al recibirlo pago efectivo» y el pedido salió «$24.000 con envío sin cargo», porque el cierre al recibir tomaba
 * «Villa Carlos Paz» por defecto. Lo último que le cotizamos de envío en la charla (null si nunca se dijo).
 */
export function envioCotizadoEnCharla(historial: { de: "yo" | "acopio"; texto: string }[]): number | null {
  for (const h of [...historial].reverse().filter((x) => x.de === "acopio").slice(0, 8)) {
    const m = h.texto.match(/\benv[ií]o(?: a [^:\n(]{2,40})?:? \(?\$ ?(\d{1,3}(?:\.\d{3})+|\d{3,6})\)?/i);
    if (m) return Number(m[1].replace(/\./g, ""));
    if (/env[ií]o sin cargo|va sin cargo|sin costo de env[ií]o/i.test(h.texto)) return 0;
  }
  return null;
}

/**
 * 8/12 (Gloria, AS-00241): tocó «Carlos Paz y zona», el bot le cotizó «Envío a Carlos Paz: $ 3.000», ella escribió
 * «Bialet Masse», el bot le dijo «A Bialet Massé el envío son $5.000, total $33.900», y con la dirección el pedido salió
 * a Carlos Paz con $3.000 ($31.900): el cierre solo mira el botón y la línea «Envío a X:». La última localidad que
 * nombró el cliente, si es una vecina con cargo (Bialet, Tanti, Icho Cruz…). null si lo último que nombró es Carlos Paz
 * o no nombró ninguna. Las calles con nombre de lugar («esq. Tanti 450») no cuentan. Puro.
 */
export function vecinaQueDijoElCliente(historial: { de: "yo" | "acopio"; texto: string }[], textoActual = ""): { lugar: string; cargo: number } | null {
  const delCliente = [...historial.filter((h) => h.de === "yo").map((h) => h.texto), textoActual].filter(Boolean).reverse();
  for (const crudo of delCliente) {
    const t = sinCallesConNombreDeLugar(crudo);
    if (/\b(villa )?carlos paz\b|\bvcp\b/i.test(t)) return null;
    const v = vecinaNombrada(t);
    if (v) return v;
  }
  return null;
}

/**
 * ¿Pide cambiar lo que lleva un pedido ya tomado? «Te confirmo 2 tríos», «sumame un kilo de nuez», «agregá la miel»,
 * «en vez de pasas, avena». Una pregunta («¿si te pido 2 el envío es gratis?») no es un cambio.
 */
export function pideCambioDePedido(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (t.includes("?") || /\bsi te pido\b/.test(t)) return false;
  return /\b(\d|dos|tres|cuatro|otro|otra|uno mas|una mas)\b.{0,25}\b(trios?|combos?|kilos?|kg|bolsas?|paquetes?|alacenas?|despensas?|kits?)\b|\b(sumame|agregame|agrega|suma|poneme|quiero tambien|tambien quiero|en vez de|cambiame|sacame|saca (el|la|los|las)|mejor que sean)\b/.test(t);
}

/**
 * 2/12 (AS-00210, Argüello): desde el 22/11 Córdoba Capital y Malagueño también pagan al recibir (viaje a
 * Córdoba, $9.000), pero clienteNombraFueraDeZona (16/11, cuando Capital pagaba antes) trata a Capital como «fuera»:
 * dio calle y número, tocó «Sí, dejalo listo» y el bot repreguntó «¿Cómo preferís pagarlo?» tres veces hasta que Nico
 * lo cargó a mano. La zona que vale es la ÚLTIMA que nombró el cliente (de lo más nuevo a lo más viejo):
 * «propia» (Carlos Paz y la zona), «capital» (viaje a Córdoba) o «fuera» (correo, otra provincia). null si no nombró. Puro.
 */
/**
 * 5/12 (Hilda, AS-00217, Talleres Este): dijo «Soy de Cordoba» 13 mensajes antes del «Sí, dejalo listo» (fuera de los
 * 12 que mira el cierre), el bot le cotizó «$24.000 + $9.000, viaje del martes 8/12» y el pedido salió como
 * Villa Carlos Paz, $27.000 con $3.000 de envío, «sale hoy en el reparto de las 16». Si el cliente no nombró zona en lo
 * que se ve, vale lo que le cotizamos: el último mensaje nuestro que habla del envío/viaje dice Córdoba Capital. Puro.
 */
/**
 * 11/12 (José, AS-00266, Domingo de Irala, Córdoba): el bot le cotizó «$24.000 más $10.900 de envío a tu casa, $34.900
 * en total» (envío de Córdoba desde el 8/12), dijo «Ok» y el pedido salió como Villa Carlos Paz, $29.000 con $5.000 y
 * «sale hoy en el reparto de las 16». Esto solo reconocía el envío viejo de $9.000. Ahora toma el envío vigente del
 * viaje (y el de $9.000, para charlas de antes) y el total del Trío a la puerta en Córdoba.
 */
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\.");
// 25/12: Córdoba y Carlos Paz pagan el mismo envío ($5.000) y el mismo total ($34.900): ya no distinguen. Quedan los
// envíos viejos de Córdoba ($9.000 y $10.900) y la mención de Córdoba Capital.
const ENVIOS_CBA = [9000, 10900].map(miles).join("|");
const COTIZA_CBA = new RegExp(
  `viaje (a|de) c[oó]rdoba|c[oó]rdoba capital|viaje del (martes|viernes)|\\$ ?(${ENVIOS_CBA}) (de env[ií]o|si pag[aá]s)|m[aá]s \\$ ?(${ENVIOS_CBA})\\b`,
  "i",
);
export function cotizamosViajeCordoba(historial: { de: "yo" | "acopio"; texto: string }[]): boolean {
  for (const h of [...historial].reverse().filter((x) => x.de === "acopio")) {
    const t = h.texto;
    if (COTIZA_CBA.test(t)) return true;
    // 16/12 (Clara, AS-00310; antes Juana 286, Aurora 296 y Raúl 300, cargados como Carlos Paz con $5.000): después de
    // cotizarle Córdoba hablaron del día («el viernes te lo llevamos, el reparto sale desde las 16») y eso cortaba la
    // búsqueda. Solo corta un mensaje que cotiza OTRO envío (un monto de envío, Carlos Paz, correo, Vía Cargo).
    if (/\$ ?[\d.]+ de env[ií]o|env[ií]o (a|de|es|sale|son|sin)\b|carlos paz|\bcorreo\b|v[ií]a cargo/i.test(t)) return false;
  }
  return false;
}

/**
 * 7/12 (Osmar, Alta Gracia: le cotizamos «A Alta Gracia va por correo… Se paga antes de despacharlo», dijo «te confirmo
 * la semana que viene» y el «sin apuro» le contestó «En Carlos Paz y la zona… lo pagás cuando te llega»). Alta Gracia
 * no está en la lista de lugares, así que la zona salía de otro lado. Lo último que NOSOTROS le dijimos del envío manda:
 * si fue «por correo», es correo. Puro.
 */
export function ultimoEnvioFuePorCorreo(historial: { de: "yo" | "acopio"; texto: string }[]): boolean {
  for (const h of [...historial].reverse().filter((x) => x.de === "acopio").slice(0, 8)) {
    const t = h.texto;
    if (/\bpor correo\b|\bel correo tarda\b|se paga antes de despacharlo|v[ií]a cargo/i.test(t)) return true;
    if (/env[ií]o|reparto|te lo llevamos|viaje (a|de) c[oó]rdoba/i.test(t)) return false;
  }
  return false;
}

export type ZonaCliente = "propia" | "capital" | "fuera" | null;
export function zonaQueDijoElCliente(historial: { de: "yo" | "acopio"; texto: string }[], textoActual = ""): ZonaCliente {
  const delCliente = [textoActual, ...historial.filter((h) => h.de === "yo").map((h) => h.texto).reverse()].filter(Boolean).map(sinCallesConNombreDeLugar);
  for (const t of delCliente) {
    const z = zonaDeLugar(t, null);
    if (z) return z.tipo === "correo" ? "fuera" : z.tipo;
    if (hablaDeFueraDeZona(t)) return "fuera";
  }
  return null;
}

/** 19/12: el botón «Tengo una duda» (o el texto igual), sin la duda escrita. */
export function esTengoUnaDuda(texto: string): boolean {
  return /^\s*tengo una duda\s*[.!]?\s*$/i.test(texto);
}
