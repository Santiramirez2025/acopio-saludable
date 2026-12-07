// 3/12 (Martina, Agus, Martín): la respuesta automática a comentarios de Instagram y Facebook (público y privado)
// cotizaba el Trío CON DÁTILES (trio-de-frutos-secos, $30.000 en la web, sin dátiles desde el 30/11) y además
// armaba «$X pagando antes por transferencia o $Y al recibir». Quien comentaba el reel «Mismos $24.000, 3 kilos»
// recibía $30.000 por privado: parece un anuncio trucho y Martina tuvo que corregir a mano a 10 personas.
// Regla (Santiago 21/11 y 28/11): el Trío que se ofrece es el Trío de la mañana, $24.000 con cualquier medio de
// pago, una sola cifra, más $3.000 de envío en Carlos Paz, y se paga al recibir.
import { pesos, renglonCombo } from "./precios";

export const TRIO_COMENTARIOS = "trio-de-la-manana";

type ComboOferta = {
  slug: string;
  precio: number;
  items: { cantidad: number; producto: { producto: string; contenido: number | null; unidad: string | null } }[];
};

// 7/12 (Martina: a Jesús María y Río Cuarto les llegaba solo «$3.000 de envío en Carlos Paz… al recibir»): se aclara
// que fuera de la zona va por correo con pago antes.
/** Texto de la oferta para comentarios. null si el Trío de la mañana no está activo (sale el mensaje genérico). */
export function ofertaTrioComentario(trio: ComboOferta | null | undefined): string | null {
  if (!trio || trio.slug !== TRIO_COMENTARIOS || !(trio.precio > 0)) return null;
  const trae = trio.items.map((i) => renglonCombo(i.producto, i.cantidad)).join(", ");
  return `El Trío son 3 kg (${trae}): ${pesos(Math.round(trio.precio))}, más $3.000 de envío en Carlos Paz y la zona; lo pagás al recibir. A otras ciudades va por correo y se paga antes.`;
}
