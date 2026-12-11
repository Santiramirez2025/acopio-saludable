// Faltantes del día que el bot no debe ofrecer aunque el producto siga activo en la tienda (los pedidos ya
// tomados se siguen entregando con lo reservado). 27/11: sin dátiles; el bot decía «se terminaron los dátiles»
// y en la misma charla mandaba la lista de precios con «Dátiles $14.000» (María Inés, Viky, Debora).
// Vaciar cuando vuelvan.
// 29/11 (Santiago): volvió la campaña del Trío con dátiles → hay dátiles otra vez. Lista vacía = se ofrece todo.
// 30/11 (Santiago): no se consiguieron dátiles (falta ~1 semana): el Trío va con 1 kg de granola en lugar de los dátiles.
// 5/12 (Santiago): llegaron los dátiles (se retiran hoy en Via Cargo). Se ofrecen otra vez y el Trío vuelve a ir con dátiles.
// 11/12 15:05 (Santiago): se terminaron los dátiles con el reparto de hoy; vuelven el lunes 14/12. El Trío va con granola.
export const SIN_STOCK_HOY: { etiqueta: string }[] = [{ etiqueta: "Dátiles" }];

/** Combos que se siguen vendiendo con un reemplazo mientras falta algo (30/11: el Trío va con granola). Vaciar junto con SIN_STOCK_HOY. */
export const REEMPLAZO_HOY: Record<string, string> = { "trio-de-frutos-secos": "hasta el lunes va con 1 kg de granola en lugar de los dátiles, mismo precio" };

export const faltaHoy = (etiqueta: string) => SIN_STOCK_HOY.some((s) => s.etiqueta === etiqueta);
