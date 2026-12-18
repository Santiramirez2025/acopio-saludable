// 17/12 (Sara, AS-00318): aceptó un pedido de $129.400 y el bot, al recibir la dirección, creó el pedido con lo único
// que había en el carrito (la quinoa pop) y le confirmó $11.900. Lo mismo con Alejandra (AS-00320): $79.550 hablados,
// $10.800 en el recibo. Antes de crear un pedido se compara lo que va a cobrar con el último total que le dijimos: si
// el pedido sale por menos de la mitad, no se confirma solo; pasa a una persona.

const montos = (t: string): number[] => [...t.matchAll(/\$\s?(\d{1,3}(?:\.\d{3})+|\d{4,})/g)].map((m) => Number(m[1].replace(/\./g, "")));

/** El último total que le dijimos al cliente («el total es $129.400», «Total: $ 58.900», «son $34.900 en total»). */
export function totalDicho(nuestros: string[]): number | null {
  for (let i = nuestros.length - 1; i >= 0; i--) {
    const t = nuestros[i];
    if (/^\[(Foto|Video)\]/.test(t) || !/\btotal\b/i.test(t)) continue;
    const despues = t.match(/\btotal[^$\n]{0,40}\$\s?(\d{1,3}(?:\.\d{3})+|\d{4,})/i);
    if (despues) return Number(despues[1].replace(/\./g, ""));
    const antes = t.match(/\$\s?(\d{1,3}(?:\.\d{3})+|\d{4,})[^$\n]{0,25}\b(?:en )?total\b/i);
    if (antes) return Number(antes[1].replace(/\./g, ""));
    const todos = montos(t);
    if (todos.length) return Math.max(...todos);
  }
  return null;
}

/** ¿El pedido que se va a crear cobra menos de la mitad de lo que le dijimos? Entonces falta cargar cosas. */
export const pedidoIncompleto = (dicho: number | null, aCobrar: number | null): boolean => !!dicho && !!aCobrar && dicho >= 20000 && aCobrar < dicho * 0.5;
