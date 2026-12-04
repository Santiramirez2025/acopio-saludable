// Tope de respuestas con modelo por cliente (Rodri, 4/12 · OWASP LLM10, consumo sin límite).
//
// Cada mensaje de un cliente que no resuelven los botones ni las reglas va al modelo (Anthropic), y si escribe
// «tengo una duda» o se traba, al modelo más caro (el cerrador). No había ningún límite por teléfono: un número que
// manda cientos de mensajes, a mano o con un script, generaba cientos de llamadas pagas.
//
// Los topes están muy por encima de una charla normal. A quien los pasa no se lo bloquea: la charla pasa a una
// persona del equipo, que la ve en la bandeja y le contesta a mano, y a Santiago le llega un aviso por día.

/** Mensajes del cliente en la última hora a partir de los cuales el modelo deja de contestar. */
export const TOPE_IA_HORA = 40;
/** Mensajes del cliente en las últimas 24 horas a partir de los cuales el modelo deja de contestar. */
export const TOPE_IA_DIA = 150;

/** ¿Este cliente ya pasó el tope? (los conteos incluyen el mensaje que acaba de llegar). */
export function superaTopeIA(c: { hora: number; dia: number }): boolean {
  return c.hora > TOPE_IA_HORA || c.dia > TOPE_IA_DIA;
}
