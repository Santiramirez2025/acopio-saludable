// 18/12 (revisión del cobro): al cerrar por transferencia el bot decía «ya con el 8% de descuento por transferencia»
// aunque el pedido fuera solo combos de precio único (el Trío, el Trío de Mixes), que no tienen descuento. Solo se
// nombra el descuento si hay algo en el pedido que de verdad lo lleva.
export { medioDeCierre } from "./trio-mixes";

export function textoDescuentoTransferencia(pct: number, baseConDescuento: number): string {
  return pct > 0 && baseConDescuento > 0 ? `, ya con el ${pct}% de descuento por transferencia` : "";
}
