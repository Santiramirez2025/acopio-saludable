// 29/11: el anuncio vuelve a decir «3 kilos por $24.000» y la foto del Trío salía con «$ 30.000» (el precio web)
// mientras el texto decía $24.000 (Elba, Yeny, Mirta, Sergio…). En el chat, el Trío lleva el precio del anuncio.
// 29/11 noche (Fernando, La Rioja; Silvia, Paraná; Carlos, AS-00198): el texto ya decía $24.000 pero el resumen del
// carrito que va debajo seguía con «Trío … — $ 30.000 · Total: $ 30.000». Fernando preguntó «¿cuál es el precio real?»
// y lo dejó para mañana. El resumen usa el mismo precio que el resto del chat (y que el pedido: pedidos.ts respeta $24.000).
// 18/12: el Trío de Mixes (prueba, trio-mixes.ts) a $29.000 en la web y en el chat.
export const PRECIO_CHAT: Record<string, number> = { "trio-de-frutos-secos": 29900, "trio-de-mixes-3-kg": 29000 };

export const precioEnChat = (slug: string, precio: number) => PRECIO_CHAT[slug] ?? Math.round(precio);

/**
 * 1/12 (Santiago: placa de pistachos para todos los contactos): promo por cantidad de un producto, hasta una fecha.
 * El pistacho viene en bolsas de 250 g ($14.600): 2 bolsas (medio kilo) a $24.000 y 4 (el kilo) a $45.000.
 */
export const PROMO_CANTIDAD: Record<string, { hasta: string; packs: [number, number][] }> = {
  "LG-PISTACHO-250": { hasta: "2026-12-06", packs: [[4, 45000], [2, 24000]] },
};

/** Lo que sale `cantidad` de `codigo` con la promo vigente (o null si no hay promo o no conviene). Puro. */
export function precioPromoCantidad(codigo: string, cantidad: number, unitario: number, hoy = new Date()): number | null {
  const p = PROMO_CANTIDAD[codigo];
  if (!p || new Date(`${p.hasta}T23:59:59-03:00`) < hoy) return null;
  let resto = cantidad;
  let total = 0;
  for (const [n, precio] of p.packs) {
    const veces = Math.floor(resto / n);
    total += veces * precio;
    resto -= veces * n;
  }
  total += resto * unitario;
  return total < cantidad * unitario ? Math.round(total) : null;
}

type Linea = { tipo: "producto" | "combo"; id: string; cantidad: number; precioUnitario: number; subtotal: number };

/** Las líneas con el precio del chat y cuánto baja el subtotal (0 si nada cambia). Nunca sube un precio. */
export function lineasConPrecioChat<T extends Linea>(lineas: T[]): { lineas: T[]; rebaja: number } {
  let rebaja = 0;
  const out = lineas.map((l) => {
    if (l.tipo === "producto") {
      const promo = precioPromoCantidad(l.id, l.cantidad, l.precioUnitario);
      if (promo === null || promo >= l.subtotal) return l;
      rebaja += l.subtotal - promo;
      return { ...l, precioUnitario: Math.round(promo / l.cantidad), subtotal: promo };
    }
    const chat = l.tipo === "combo" ? PRECIO_CHAT[l.id] : undefined;
    if (chat === undefined || l.precioUnitario <= chat) return l;
    const subtotal = chat * l.cantidad;
    rebaja += l.subtotal - subtotal;
    return { ...l, precioUnitario: chat, subtotal };
  });
  return { lineas: out, rebaja };
}
