// 28/12: el camino completo del Trío sin IA. Después de «Son $29.900 + $5.000 de envío = $34.900, y lo pagás cuando
// te llega. ¿Me pasás calle, número y barrio?» (ciudad-sin-ia.ts), si el cliente manda la dirección, el pedido se crea
// solo, al recibir. Antes, con la IA sin crédito, la dirección recibía «En un rato te escribimos» y la venta se enfriaba.

import { ciudadDicha, nombraOtraProvincia } from "./ciudad-sin-ia";
import { COTIZO, ES_ESPERA_SIN_IA, SIGUE_DIRECCION } from "./respuestas-sin-ia";
import { soloDireccion, tieneDireccion } from "./whatsapp-interactivo";

export const caminoTrio = (n: number) => `/carrito?p=c-trio-de-frutos-secos*${n}`;

const titulo = (s: string) => s.replace(/\b[a-zñáéíóú]/g, (l, i: number, t: string) => (i === 0 || /[\s.]/.test(t[i - 1]) ? l.toUpperCase() : l));

// 29/12 (Daniel, Carlos Paz): había dado la dirección antes de la cotización, el bot se la volvió a pedir y él contestó
// «Ya se lo había enviado». Se toma la que ya mandó, no se le pide dos veces.
const YA_LA_DIO = /\bya (te |se |les? )?(la|lo|las|los)? ?(habia |he )?(envi|mand|pas|di\b|dije|escrib|puse|deje)|\b(esta|figura|lo puse|la puse) (mas )?arriba\b/;
export function direccionYaDada(texto: string, previo: { de: string; texto: string }[]): string | null {
  const t = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (t.length > 80 || t.includes("?") || !YA_LA_DIO.test(t)) return null;
  return previo.slice().reverse().find((h) => h.de === "yo" && !h.texto.includes("?") && tieneDireccion(h.texto))?.texto ?? null;
}

/** La localidad dentro de un primer mensaje largo («…llegan a La Calera…»). */
function lugarNombrado(t: string, soloSiNombra = false): string {
  const m = t.match(/\b(calera|villa allende|saldan|mendiolaza|unquillo|rio ceballos|salsipuedes|malague[nñ]o|alta gracia|bialet mas{1,2}e|siquiman|tanti|icho cruz|cosquin|mayu sumaj)\b/)?.[1];
  return m ? titulo(m === "calera" ? "la calera" : m) : soloSiNombra ? "" : titulo(t).slice(0, 60);
}

export type CierreTrio = { direccion: string; costo: number; lugar: string; cantidad: number };

/**
 * 1/1/2027: «Soy de Córdoba, barrio Alberdi, Duarte Quirós 1500» en respuesta a la oferta: ya dijo todo. Se le volvía a pedir la
 * dirección. Solo donde el envío es el de la oferta ($ 5.000): en el resto tiene que ver antes el total.
 */
export function ciudadYDireccion(texto: string, oferta: string, envioPropia: (lugar: string) => number): CierreTrio | null {
  const envio = Number(oferta.match(/te lo llevamos nosotros \(envío \$\s?([\d.]+)\)/)?.[1]?.replace(/\./g, "") ?? 0);
  if (!envio || !/\bTr[ií]o\b/.test(oferta) || !/¿De qué ciudad sos\?/.test(oferta)) return null;
  if (/[?¿]/.test(texto) || !tieneDireccion(texto) || nombraOtraProvincia(texto)) return null;
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const esCarlosPaz = /\bcarlos paz\b|\bvcp\b/.test(t);
  const esCapital = /\b(cordoba|cba)\b/.test(t) && !/\b(calera|allende|mendiolaza|unquillo|ceballos|salsipuedes|malagueno|alta gracia|saldan|juarez celman|rio cuarto|villa maria|provincia)\b/.test(t);
  if (!esCarlosPaz && !esCapital) return null;
  const z = ciudadDicha(esCarlosPaz ? "carlos paz" : "cordoba capital", envioPropia);
  if (!z || z.tipo === "correo") return null;
  const direccion = soloDireccion(texto).replace(/^\s*(hola|buenas?( tardes| noches)?|buen dia)?[,. ]*(yo )?(soy|vivo|estoy) (de|en) /i, "").trim();
  if (direccion.length < 6 || direccion.length > 140 || !/\d/.test(direccion)) return null;
  return { direccion, costo: envio, lugar: esCarlosPaz ? "Carlos Paz" : "Córdoba Capital", cantidad: 1 };
}

/** El Trío que ya se le cotizó en esta charla y la zona, para sumarle otro producto sin perderlo. */
export function trioCotizado(historial: { de: string; texto: string }[], envioPropia: (lugar: string) => number): { cantidad: number; costo: number; zona: "cba" | "vcp" } | null {
  for (let i = historial.length - 1; i >= 0; i--) {
    if (historial[i].de !== "acopio") continue;
    const m = historial[i].texto.match(COTIZO);
    if (!m) continue;
    for (const h of historial.slice(0, i).reverse()) {
      if (h.de !== "yo") continue;
      const z = ciudadDicha(h.texto, envioPropia);
      if (!z || z.tipo === "correo") continue;
      return { cantidad: Number(m[1] ?? 1), costo: Number(m[2].replace(/\./g, "")), zona: /carlos paz|\bvcp\b/i.test(h.texto) ? "vcp" : "cba" };
    }
    return null;
  }
  return null;
}

/** Si el bot acaba de pedir la dirección del Trío y esto es una dirección: qué pedido crear. null, y sigue el camino de siempre. */
export function cierreTrioPorDireccion(texto: string, historial: { de: string; texto: string }[], envioPropia: (lugar: string) => number): CierreTrio | null {
  // El mensaje que llega puede estar ya guardado como último del historial: se mira lo anterior.
  // 2/1/2027 (María Teresa): «Gral Guillermo Miller 3723.» y «Está bien hoy» en el mismo minuto: el segundo ya estaba guardado
  // cuando se atendía la dirección y el pedido no se creó. Se corta el historial donde está este mensaje.
  let corte = historial.length;
  for (let k = historial.length - 1; k >= 0 && historial[k].de === "yo"; k--) if (historial[k].texto.trim() === texto.trim()) { corte = k; break; }
  const previo = historial.slice(0, corte);
  const ultimo = previo.map((h) => h.de).lastIndexOf("acopio");
  if (ultimo < 0) return null;
  const junta = ciudadYDireccion(texto, previo[ultimo].texto, envioPropia);
  if (junta && previo.length - 1 - ultimo <= 1) return junta;
  // Entre la pregunta y esto, a lo sumo otro mensaje del cliente («ya te paso»).
  if (previo.length - 1 - ultimo > 1) return null;
  // 29/12: si entre la cotización y la dirección preguntó algo («¿cuándo llega?»), las respuestas fijas del bot vuelven a
  // pedir la dirección con SIGUE_DIRECCION. Cualquier otro mensaje nuestro (una persona, otro pedido) corta.
  let i = ultimo;
  while (i >= 0 && (previo[i].de !== "acopio" || previo[i].texto.trim().endsWith(SIGUE_DIRECCION) || ES_ESPERA_SIN_IA.test(previo[i].texto))) i--; // la espera del bot no corta la venta (Olivia, 2/1/2027)
  if (i < 0) return null;
  const m = previo[i].texto.match(COTIZO);
  if (!m) return null;
  if (!tieneDireccion(texto)) {
    const dada = direccionYaDada(texto, previo);
    if (!dada) return null;
    texto = dada;
  }
  // «Soy de Rosario, San Martín 450»: no es para el reparto.
  if (nombraOtraProvincia(texto)) return null;
  const direccion = soloDireccion(texto).trim();
  if (direccion.length < 6 || direccion.length > 140 || !/\d/.test(direccion) || /\?/.test(direccion)) return null;
  const costo = Number(m[2].replace(/\./g, ""));
  if (!(costo > 0)) return null;
  // La ciudad es la que dijo antes de la pregunta.
  let lugar = "";
  for (const h of previo.slice(0, i).reverse()) {
    if (h.de !== "yo") continue;
    const z = ciudadDicha(h.texto, envioPropia);
    if (!z || z.tipo === "correo") continue;
    const dicho = h.texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\b(hola|buenas|buen dia|tardes|noches|soy|somos|de|del|vivo|estoy|en|yo|gracias|aca|aqui)\b/g, " ").replace(/\s+/g, " ").trim().replace(/ y zona$/, "");
    // «Provincia de Córdoba» aclara, no dice la localidad (Viví, 2/1/2027).
    if (/^provincia\b/.test(dicho)) continue;
    const nombrado = lugarNombrado(dicho, true);
    if (nombrado) { lugar = nombrado; break; }
    lugar = /\bcarlos paz\b|\bvcp\b/.test(dicho) ? "Carlos Paz" : z.tipo === "capital" && /^(cordoba|cba)( capital| cptal| ciudad)?$/.test(dicho) ? "Córdoba Capital" : /\b(trio|quiero|kilos?)\b/.test(dicho) || dicho.length > 40 ? (z.tipo === "capital" && z.envio === 5000 ? "Córdoba Capital" : lugarNombrado(dicho)) : titulo(dicho).slice(0, 60);
    break;
  }
  return { direccion, costo, lugar: lugar || "Córdoba Capital", cantidad: Number(m[1] ?? 1) };
}

/**
 * 2/1/2027 (Viví): «Jonás Salk 403 barrio Oro Verde» y, 11 segundos después, «Salsipuedes». El bot atiende el último mensaje de la
 * tanda y perdía la dirección. Se busca en todo lo que escribió desde nuestro último mensaje, y el barrio o la referencia suelta se suma.
 */
export function cierreTrioDeLaTanda(texto: string, historial: { de: string; texto: string }[], envioPropia: (lugar: string) => number): CierreTrio | null {
  const directo = cierreTrioPorDireccion(texto, historial, envioPropia);
  const ultimo = historial.map((h) => h.de).lastIndexOf("acopio");
  const tanda = historial.slice(ultimo + 1).filter((h) => h.de === "yo").map((h) => h.texto.trim());
  if (!tanda.includes(texto.trim())) tanda.push(texto.trim());
  if (directo) return directo;
  for (const [i, t] of tanda.entries()) {
    const c = t === texto.trim() ? null : cierreTrioPorDireccion(t, [...historial.slice(0, ultimo + 1), { de: "yo", texto: t }], envioPropia);
    if (!c) continue;
    const barrio = tanda.slice(i + 1).find((x) => /^(barrio|b°|bº)\s+\S/i.test(x) && x.length < 50);
    return barrio && !/\bbarrio\b/i.test(c.direccion) ? { ...c, direccion: `${c.direccion}, ${barrio}` } : c;
  }
  return null;
}
