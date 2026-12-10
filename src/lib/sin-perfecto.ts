// Reglas de Santiago para todo lo que escribe el bot.

/** El bot nunca dice «perfecto» (regla de Santiago): si se le escapa, se cambia antes de mandar. */
export function sinPerfecto(t: string): string {
  return sinPromesaDeLlamada(t).replace(/\b(P|p)erfect[oa]\b([!.,]?)/g, (_m, p: string, sig: string) => `${p === "P" ? "Genial" : "genial"}${sig}`);
}

/** Lo que el bot dice en lugar de prometer una llamada. */
export const TEXTO_EN_VEZ_DE_LLAMADA = "una persona del equipo te escribe por acá";

/**
 * 10/12 (Laura): el bot prometía «te llamamos en un rato» y nadie llamaba (Ester …8403, Alicia …6201,
 * Osvaldo …6061 y Marta …0616 en 7 días). Las llamadas no las hace nadie del equipo en el momento: si el
 * modelo igual la promete, se cambia por «una persona del equipo te escribe por acá» antes de mandar.
 * El aviso a Santiago («Pide que lo llamen») sigue saliendo igual: si él quiere llamar, llama.
 * No toca «te llamó la atención», «¿cómo te llamás?» ni «Santiago te llama» (la llamada agendada del otro negocio).
 */
export function sinPromesaDeLlamada(t: string): string {
  const re =
    /\b([Tt]e|[Ll]o|[Ll]a)\s+(llamamos|vamos a llamar|van a llamar|llamo|llama alguien del equipo)(\s+al\s+\+?\d[\d -]{4,}\d)?(\s+(en un rato|en un ratito|enseguida|ahora|ya|a la brevedad|más tarde|mas tarde|hoy|mañana|en breve|apenas podamos))?\b/g;
  return t.replace(re, (_m, pron: string) => {
    const mayus = pron[0] === pron[0].toUpperCase();
    return mayus ? TEXTO_EN_VEZ_DE_LLAMADA[0].toUpperCase() + TEXTO_EN_VEZ_DE_LLAMADA.slice(1) : TEXTO_EN_VEZ_DE_LLAMADA;
  });
}
