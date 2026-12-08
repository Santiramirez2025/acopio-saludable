// 8/12 (Santiago): «el bot ya le está respondiendo cuando la gente todavía está escribiendo».
// La gente manda de a dos o tres mensajes. Antes se esperaban 4 s fijos: poco para una señora que
// escribe «Hola» y después tipea la pregunta. Ahora la espera depende de cómo quedó el mensaje:
// si parece que sigue escribiendo, se espera más. La respuesta igual se descarta si entra otro
// mensaje mientras el modelo piensa (atencion.ts), así que esperar de más no duplica nada.

const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Saludo solo: casi siempre viene la pregunta atrás. */
const SALUDO = /^(hola+|holis|buenas+|buen(os)? d[ií]as?|buenas (tardes|noches)|que tal|como estas?|hola,? (buen(as|os)? (dias?|tardes|noches)|que tal|como (estas?|andan|va)))[\s!.,🙂😊👋🙋‍♀️🙋]*$/i;
/** Quedó cortado: termina en coma, «y», «que», puntos suspensivos o dos puntos. */
const CORTADO = /(,|:|\.\.\.|…|\b(y|o|que|pero|para|con|de|el|la|los|las|un|una|porque|xq|tambien|ademas))\s*$/i;

export function esperaRafagaMs(texto: string): number {
  const t = sinTildes(texto);
  if (!t) return 7000;
  if (SALUDO.test(t)) return 15000;
  if (CORTADO.test(t)) return 15000;
  // Corto y sin pregunta («quería consultar», «vi el anuncio»): suele seguir.
  if (t.length <= 30 && !t.includes("?")) return 11000;
  return 7000;
}

/** Después de una foto o un archivo (el comprobante y atrás «ahí te lo mandé»). */
export const ESPERA_MEDIO_MS = 8000;
