// 15/12 (Santiago: «Sí, sí. Es clave.»): el bot muestra «escribiendo…» y contesta entre 2 y 6 segundos según el largo
// de la respuesta, como una persona. Cuenta desde que apareció el «escribiendo…»: si pensar ya tardó eso, no espera
// nada más. Tope fijo de 6 s, así nunca se acerca al límite de la función. Puro.

export const DEMORA_MIN_MS = 2000;
export const DEMORA_MAX_MS = 6000;
const CORTO = 40; // hasta acá, 2 s
const LARGO = 400; // desde acá, 6 s

/**
 * Cuánto tardaría una persona en escribir una respuesta de ese largo. El mínimo y el máximo se editan en el panel
 * (/admin/bot, bot-config-puro.ts); sin nada cargado son 2 y 6 s.
 */
export function demoraHumanaMs(largo: number, minMs = DEMORA_MIN_MS, maxMs = DEMORA_MAX_MS): number {
  const x = Math.min(1, Math.max(0, (largo - CORTO) / (LARGO - CORTO)));
  return Math.round(minMs + x * (maxMs - minMs));
}

/** Lo que falta esperar antes del primer envío, contando lo que ya pasó desde el «escribiendo…». */
export function faltaEsperarMs(desdeMs: number, ahoraMs: number, largo: number, minMs = DEMORA_MIN_MS, maxMs = DEMORA_MAX_MS): number {
  return Math.max(0, Math.min(maxMs, demoraHumanaMs(largo, minMs, maxMs) - Math.max(0, ahoraMs - desdeMs)));
}
