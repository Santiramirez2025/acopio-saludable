// «¿Cómo pago?» de las páginas públicas (fiestas, locales, sin TACC), en un solo lugar.
// Política de Santiago (21/11): en Villa Carlos Paz y la zona de reparto propio, pagar al recibir
// (efectivo o transferencia) es la opción normal; Córdoba Capital y Malagueño también pagan al
// recibir (22/11). Por correo al resto del país, siempre pago anticipado.
// Desde el 1/12 (#622) el checkout de la web también ofrece «Pagás cuando te llega» cuando lo lleva
// nuestro reparto (modalidad propia); por correo, solo Mercado Pago o transferencia. Estas respuestas van también al JSON-LD FAQPage: tienen que coincidir con
// lo que pasa de verdad (nunca «el pedido sale cuando el pago está acreditado» para la zona).

export const PAGO_ZONA =
  "En Villa Carlos Paz y la zona de reparto pagás al recibir el pedido, en efectivo o por transferencia: pedilo por WhatsApp o por la web y lo pagás cuando te llega.";
export const PAGO_WEB = "En la web, si te lo lleva nuestro reparto, elegís «Pagás cuando te llega»; también podés pagar con Mercado Pago (tarjeta, débito o dinero en cuenta) o por transferencia.";
export const PAGO_CORREO = "Para envíos por correo al resto del país, el pago es por adelantado, con Mercado Pago o transferencia.";

/** Respuesta a «¿Cómo pago?». `reparto`: la página habla de un lugar donde llega nuestro reparto. */
export function textoComoPagar({ reparto = true }: { reparto?: boolean } = {}): string {
  return reparto ? `${PAGO_ZONA} ${PAGO_WEB} ${PAGO_CORREO}` : `${PAGO_CORREO} Si estás en Villa Carlos Paz, la zona de reparto o Córdoba Capital, pagás al recibir.`;
}
