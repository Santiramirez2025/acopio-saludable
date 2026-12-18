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

/** Dirección («Laprida 470 3 B», «Maciel 210»): atrás suele venir la ubicación, el barrio o el nombre. */
const DIRECCION = /^[a-zñ. ]{3,40}\s\d{2,5}\b/i;

// 17/12 (Santiago: «contesta dos veces y a veces se contradice»): en 52 h de charlas, el segundo mensaje del cliente
// llegó entre 16 y 25 s después del primero y el bot ya había contestado a los 7–11 s. Se espera un poco más en los
// mensajes que casi siempre siguen (cortos sin pregunta, una dirección) y 9 s como piso.
export function esperaRafagaMs(texto: string): number {
  const t = sinTildes(texto);
  if (!t) return 9000;
  if (SALUDO.test(t)) return 18000;
  if (CORTADO.test(t)) return 18000;
  if (DIRECCION.test(t) && !t.includes("?")) return 16000;
  // Corto y sin pregunta («quería consultar», «vi el anuncio»): suele seguir.
  if (t.length <= 30 && !t.includes("?")) return 16000;
  return 9000;
}

/**
 * De una ráfaga contesta uno solo: el último mensaje del cliente. Cada mensaje espera su tiempo y, al terminar, mira
 * cuál es el último que entró; si no es él, se calla y deja que conteste ese, que ya ve todos los anteriores.
 */
export const contestaEste = (idMensaje: string, ultimoDelCliente: string | null | undefined): boolean => !ultimoDelCliente || ultimoDelCliente === idMensaje;

/** Después de una foto o un archivo (el comprobante y atrás «ahí te lo mandé»). */
export const ESPERA_MEDIO_MS = 8000;

/**
 * 8/12 (Nina, AS-00246): mandó «Rio primero 1467 barrio Altamira» y enseguida «Gallo Maria de los Angeles». La ráfaga
 * la contesta solo el último mensaje, y ese no traía la dirección: el kit no se agendó y el bot repreguntó. Los pasos
 * fijos (kit, cierre) miran la ráfaga entera: los mensajes seguidos del cliente desde nuestra última respuesta (hasta 4).
 * `historial` incluye el mensaje actual al final (como lo devuelve historialDe).
 */
export function textoDeRafaga(historial: { de: "yo" | "acopio"; texto: string }[], actual: string): string {
  const previos: string[] = [];
  for (let i = historial.length - 2; i >= 0 && historial[i].de === "yo" && previos.length < 3; i--) {
    const t = historial[i].texto.trim();
    if (t && !t.startsWith("[")) previos.unshift(t.slice(0, 200));
  }
  return [...previos, actual].join("\n");
}
