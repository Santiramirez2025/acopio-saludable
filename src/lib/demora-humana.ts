// 15/12 (Santiago: «Sí, sí. Es clave.»): el bot muestra «escribiendo…» y contesta entre 2 y 6 segundos según el largo
// de la respuesta, como una persona. Cuenta desde que apareció el «escribiendo…»: si pensar ya tardó eso, no espera
// nada más. Tope fijo de 6 s, así nunca se acerca al límite de la función. Puro.

// 18/12: nunca menos de 3 s, ni a un «hola».
export const DEMORA_MIN_MS = 4000; // 28/12 (Santiago: «contestamos rápido, ponemos nerviosa a la gente, no tenés timing»): más pausado
export const DEMORA_MAX_MS = 9000;
const CORTO = 40; // hasta acá, 3 s
const LARGO = 400; // desde acá, 6 s

/** Cuánto tardaría una persona en escribir una respuesta de ese largo. */
export function demoraHumanaMs(largo: number): number {
  const x = Math.min(1, Math.max(0, (largo - CORTO) / (LARGO - CORTO)));
  return Math.round(DEMORA_MIN_MS + x * (DEMORA_MAX_MS - DEMORA_MIN_MS));
}

/** Lo que falta esperar antes del primer envío, contando lo que ya pasó desde el «escribiendo…». */
export function faltaEsperarMs(desdeMs: number, ahoraMs: number, largo: number): number {
  return Math.max(0, Math.min(DEMORA_MAX_MS, demoraHumanaMs(largo) - Math.max(0, ahoraMs - desdeMs)));
}
