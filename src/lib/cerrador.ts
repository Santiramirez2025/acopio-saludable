// Agente cerrador (Santiago, 2/12: «el botón en el lugar justo, para que el cliente lo toque cuando quiere… y ahí
// interactúa y trata de cerrar la venta. A la gente le molesta hablar con una inteligencia artificial»).
//
// Lo que molesta no es la IA: son las vueltas (preguntas repetidas, «¿así lo dejamos?» tres veces, totales que no
// llegan). El botón «Armame el pedido» y los momentos de traba (tocó «Tengo una duda», repite, se queja del bot,
// pide una persona) pasan la charla a este modo: un modelo más fuerte con una sola misión, armar el pedido en un
// mensaje con el total y pedir la dirección.
//
// Honestidad (regla fija): el cerrador es el asistente de Acopio. Si le preguntan si es una persona, dice la verdad.
// Nunca firma como Nico ni dice que es del equipo. Quien pide una persona recibe la verdad y la opción de que le
// escriba alguien del equipo; si insiste, la charla pasa a una persona (lo de siempre en atencion.ts).

import { normalizar } from "./asistente";

/** Texto del botón (WhatsApp corta en 20 caracteres). */
export const BOTON_CERRADOR = "Armame el pedido 🛒";

const TRABA = /\b(ya te (dije|lo dije|pregunte)|te (dije|pregunte) que|no (me )?entend(es|iste|is)|no entiendo nada|otra vez|de nuevo te|me (hac[eé]s|hacen|estas haciendo) lio|mucho lio|que lio|sos un (bot|robot)|es un (bot|robot)|habla un (bot|robot)|contestame|no me contest|respondeme|no me respond|persona real|un humano|(hablar|habla|hablo|comunicarme|atienda|atiende|pasame|quiero|prefiero) con (alguien|una persona|un humano|un asesor|una asesora|el due[nñ]o|un vendedor|una vendedora)|quiero (una persona|un humano|un asesor)|prefiero (una persona|un humano))\b/;

/** ¿Este mensaje dispara el cerrador? Botón, «Tengo una duda», traba o pedido de persona. */
export function disparaCerrador(texto: string): boolean {
  const t = normalizar(texto ?? "");
  if (!t) return false;
  if (/\b(tengo una duda|armame el pedido)\b/.test(t)) return true;
  return TRABA.test(t);
}

/** El cerrador sigue a cargo si lo disparó alguno de los últimos mensajes del cliente (hasta 6). */
export function enModoCerrador(mensaje: string, anterioresDelCliente: string[]): boolean {
  return disparaCerrador(mensaje) || anterioresDelCliente.slice(-6).some(disparaCerrador);
}

/** Pidió una persona: «una persona», «un humano», «hablar con alguien/el dueño», «un asesor». */
export function pideHumano(texto: string): boolean {
  return /\b(persona real|persona de verdad|(hablar|habla|hablo|comunicarme|atienda|atiende|pasame|quiero|prefiero) con (alguien|una persona|un humano|un asesor|una asesora|el due[nñ]o|un vendedor|una vendedora)|quiero (una persona|un humano|un asesor)|prefiero (una persona|un humano)|atencion personalizada)\b/.test(normalizar(texto ?? ""));
}

/** Nota que va pegada al mensaje del cliente cuando el cerrador está a cargo (no rompe el caché del prompt). */
export const NOTA_CERRADOR = [
  "(MODO CERRADOR: esta persona se trabó o pidió que le armemos el pedido. Tu única misión es dejar el pedido listo, sin vueltas.",
  "- Un solo mensaje con TODO: lo que lleva (renglón por producto con precio), el envío de su zona y el TOTAL. Si no sabés la zona, armalo igual y preguntá solo el barrio o la ciudad.",
  "- Nunca repitas una pregunta que ya contestó (zona, dirección, producto). Releé la charla antes de preguntar.",
  "- Si ya eligió, no ofrezcas otra cosa ni preguntes «¿así lo dejamos?» dos veces: confirmá una vez y pedí lo que falta (calle y número).",
  "- Si se quejó: disculpas en media frase, sin justificar, y directo a resolver.",
  "- Que se sienta como hablar con el mejor vendedor de la dietética del barrio: llamalo por su nombre, frases cortas y naturales en rioplatense, una sola idea por mensaje, cero fórmulas («Gracias por tu consulta», «Con gusto te ayudo», «¿Hay algo más en lo que pueda ayudarte?»), nada de listas con viñetas salvo el detalle del pedido con el total. Si dijo algo personal (es para la nieta, para el negocio, para la dieta), retomalo en media frase.",
  "- Máximo 60 palabras. Un emoji como mucho.",
  "- PRESENTACIÓN (18/12): no te presentes ni nombres asistente, bot o IA; contestá directo, como cualquier mensaje de Acopio. Si firmás, firmá «Nico». VERDAD: si pregunta derecho si sos una persona o un bot, NUNCA digas que sos una persona: «Te responde el sistema de Acopio. Si querés, te paso con alguien del equipo».",
  "- Si pidió hablar con una persona: «Dale, alguien del equipo te escribe por acá. Si querés, mientras tanto te lo dejo armado en un minuto». No le prometas una hora que no está en la charla.)",
].join("\n");
