// 15/12 (Marizol): el bot mandó «$24.000. $15.500) son $39.500», con media frase comida. La pasada final que saca
// preguntas repetidas («¿de qué ciudad sos?», «¿te lo armo?») borraba desde un «¿» suelto hasta el «?» de otra
// frase, paréntesis incluido. Ahora solo se saca una pregunta entera: sin paréntesis ni otra oración adentro.

/** Saca de `t` lo que coincide con `re`, pero solo si es una pregunta suelta; si no, deja el texto como estaba. */
export function quitarPregunta(t: string, re: RegExp): string {
  return t.replace(re, (m) => (/[()]|[.!]\s|\n/.test(m.trim()) ? m : ""));
}
