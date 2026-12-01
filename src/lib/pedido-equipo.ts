// Pedidos que carga el equipo desde la charla (POST /admin/whatsapp/pedido). Puro: se prueba sin base.
//
// 1/12 (Mari, Malagueño, 2 fruta escurrida LG-FRUTAESC-500): el Cerrador y el Vigía intentaron crear el pedido
// tres veces y siempre volvió «500», sin decir por qué. La fruta escurrida no está publicada hoy (oculta o fuera de
// margen), el sistema la descartaba en silencio, el pedido quedaba vacío y la excepción salía como error 500.
// Peor todavía si el pedido traía otra cosa: se creaba sin ese renglón y con un total distinto del que se le dijo.
// Ahora se avisa ANTES de crear qué renglones no se pueden vender, con nombre, para sacarlos o consultarlo.

import type { LineaEntrada } from "./tienda-saneo";

export type LineaCotizadaMin = { tipo: "producto" | "combo"; id: string; nombre: string; disponible: boolean };

/** Renglones pedidos que hoy no entran en un pedido: código inexistente o no publicado (oculto, inactivo, sin margen). */
export function renglonesNoVendibles(pedidas: LineaEntrada[], cotizadas: LineaCotizadaMin[]): string[] {
  const porClave = new Map(cotizadas.map((l) => [`${l.tipo}:${l.id}`, l]));
  const out: string[] = [];
  for (const p of pedidas) {
    const c = porClave.get(`${p.tipo}:${p.id}`);
    if (!c) out.push(`${p.id} (no existe ese código)`);
    else if (!c.disponible) out.push(`${c.nombre} · ${p.id} (no está a la venta hoy)`);
  }
  return out;
}

/** El mensaje que devuelve el panel: claro para el agente, que no reintente lo mismo. */
export function errorNoVendibles(xs: string[]): string {
  return `No se creó el pedido. Estos renglones no se pueden vender hoy: ${xs.join("; ")}. Sacalos del pedido o consultá con Compras si hay que publicarlos; no reintentes igual.`;
}
