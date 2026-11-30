// 29/11: el anuncio vuelve a decir «3 kilos por $24.000» y la foto del Trío salía con «$ 30.000» (el precio web)
// mientras el texto decía $24.000 (Elba, Yeny, Mirta, Sergio…). En el chat, el Trío lleva el precio del anuncio.
// 29/11 noche (Fernando, La Rioja; Silvia, Paraná; Carlos, AS-00198): el texto ya decía $24.000 pero el resumen del
// carrito que va debajo seguía con «Trío … — $ 30.000 · Total: $ 30.000». Fernando preguntó «¿cuál es el precio real?»
// y lo dejó para mañana. El resumen usa el mismo precio que el resto del chat (y que el pedido: pedidos.ts respeta $24.000).
export const PRECIO_CHAT: Record<string, number> = { "trio-de-frutos-secos": 24000 };

export const precioEnChat = (slug: string, precio: number) => PRECIO_CHAT[slug] ?? Math.round(precio);

type Linea = { tipo: "producto" | "combo"; id: string; cantidad: number; precioUnitario: number; subtotal: number };

/** Las líneas con el precio del chat y cuánto baja el subtotal (0 si nada cambia). Nunca sube un precio. */
export function lineasConPrecioChat<T extends Linea>(lineas: T[]): { lineas: T[]; rebaja: number } {
  let rebaja = 0;
  const out = lineas.map((l) => {
    const chat = l.tipo === "combo" ? PRECIO_CHAT[l.id] : undefined;
    if (chat === undefined || l.precioUnitario <= chat) return l;
    const subtotal = chat * l.cantidad;
    rebaja += l.subtotal - subtotal;
    return { ...l, precioUnitario: chat, subtotal };
  });
  return { lineas: out, rebaja };
}
