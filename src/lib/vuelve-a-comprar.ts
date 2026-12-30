// 30/12 (Eva, AS-00232 ya entregado): «Quisiera saber si tienen nueces mariposa y el precio» quedó sin respuesta porque
// tenía un pedido guardado. Con el pedido ya cerrado, quien pregunta por un producto está comprando de nuevo.
import { esReclamoParaPersona } from "./espejo";
import { productoPreguntado } from "./precio-producto-sin-ia";
import { quierePedir } from "./respuestas-sin-ia";
import { nombraElTrio, pidePreciosPorKilo } from "./whatsapp-interactivo";

export const PEDIDO_CERRADO = ["ENTREGADO", "CANCELADO"];

/** ¿Se le contesta sin IA aunque tenga un pedido? Solo si ese pedido ya se cerró y el mensaje es una compra nueva, no un reclamo ni un comentario. */
export function vuelveAComprar(texto: string, estadoPedido: string | null | undefined): boolean {
  if (!estadoPedido || !PEDIDO_CERRADO.includes(estadoPedido)) return false;
  if (esReclamoParaPersona(texto)) return false;
  if (/\b(lleg[oó]|llegaron|vino|vinieron|trajeron|falt[oó]|me gust|riqu[ií]sim|rico|ricos|excelente|calidad)\b/i.test(texto)) return false;
  return productoPreguntado(texto) !== null || pidePreciosPorKilo(texto) || quierePedir(texto) || (nombraElTrio(texto) && /\b(quiero|quisiera|precio|cu[aá]nto|sale|tienen|ten[eé]s|necesito)\b/i.test(texto));
}
