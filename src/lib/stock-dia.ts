// Faltantes del día que el bot no debe ofrecer aunque el producto siga activo en la tienda (los pedidos ya
// tomados se siguen entregando con lo reservado). 27/11: sin dátiles; el bot decía «se terminaron los dátiles»
// y en la misma charla mandaba la lista de precios con «Dátiles $14.000» (María Inés, Viky, Debora).
// Vaciar cuando vuelvan.
// 29/11 (Santiago): volvió la campaña del Trío con dátiles → hay dátiles otra vez. Lista vacía = se ofrece todo.
export const SIN_STOCK_HOY: { etiqueta: string }[] = [];

export const faltaHoy = (etiqueta: string) => SIN_STOCK_HOY.some((s) => s.etiqueta === etiqueta);
