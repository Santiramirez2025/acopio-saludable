// Postventa que vende (Santiago, 14/12: «Lo único que quiero automático es que me traiga ventas en postventa»;
// «algunas preguntas para romper el hielo y después le tiramos la promo irresistible»; «alineado con todos los
// productos… lo que va a querer el cliente en ese momento»). Lo puro, para probarlo.
//
// Cómo funciona: a los 3–10 días de entregado le llega UNA pregunta corta con botones («¿Qué tal te llegó…? ¿Qué fue lo
// que más te gustó?»). Si contesta, el vendedor tiene en la charla la nota con la oferta que corresponde a lo que
// compró y a la fecha. Si no contesta, no se le manda nada más (regla 2 de automaticos.ts) y tampoco le cae la recompra.

import { resumenPedido, nombreVigente, type ItemRecompra } from "./recompra-reglas";

/** v2 (1/1/2027, Santiago: «es muy largo… puede molestar»): una línea, sin nombre ni lista de productos, y como aviso de pedido. */
export const PLANTILLA_POSTVENTA = "acopio_postventa_v2";
export const BOTON_BIEN = "Todo bien";
export const BOTON_MAL = "Algo no me gustó";
export const BOTON_REPETIR = "Quiero repetir";
export const CUERPO_POSTVENTA =
  "¡Hola! Te escribimos de Acopio por tu pedido {{1}}. ¿Llegó todo bien?";

/** Días después de entregado en que sale la pregunta (antes es muy pronto; después ya entra la recompra, 20–35). */
export const VENTANA_POSTVENTA = { desde: 3, hasta: 10 } as const;

const compro = (items: ItemRecompra[], re: RegExp) => items.some((i) => re.test(i.comboSlug ?? "") || re.test(nombreVigente(i.producto)));

/**
 * La oferta «irresistible» que el vendedor tira si la charla da: UNA, pensada para lo que compró y el momento.
 * Nunca inventa precios ni descuentos: el precio sale de las herramientas del vendedor.
 */
export function ofertaPostventa(items: ItemRecompra[], hoyMs: number): string {
  const d = new Date(hoyMs - 3 * 3600_000);
  const fiestas = d.getUTCMonth() === 11 && d.getUTCDate() <= 23;
  const regalo = compro(items, /regalo|kit regalo|caja/i);
  if (fiestas && !regalo)
    return "el Kit Regalo navideño para regalar en las fiestas (recomendar_combo; con caja si lo quiere listo para regalar), con el argumento de que lo llevamos nosotros y se olvida de salir a buscar regalos";
  const trio = compro(items, /trio|tr[ií]o/i);
  const combo = items.some((i) => i.comboSlug);
  if (!trio && !combo)
    return "el Trío de frutos secos (1 kg de mix con cajú y girasol, 1 kg de dátiles con carozo y 1 kg de pasas, con el recetario de regalo), con el argumento de que sale menos que comprando suelto";
  return "repetir lo mismo que llevó y sumarle 1 kg de dátiles con carozo (buscar_productos), con el argumento de que va en el mismo reparto y no paga otro envío";
}

/** Lo que queda en la charla: lo que vio el cliente + una nota corta para el vendedor (el panel no la muestra). */
export function textoPostventa(o: { id: number; numero: string; items: ItemRecompra[]; hoyMs: number }): string {
  return (
    `[Postventa pedido ${o.numero} (id ${o.id})] ${CUERPO_POSTVENTA.replace("{{1}}", o.numero)} [Botones: ${BOTON_BIEN} · ${BOTON_MAL}] ` +
    `[Para el vendedor: llevó ${resumenPedido(o.items)}. Si está conforme, agradecé en una frase y ofrecé ${ofertaPostventa(o.items, o.hoyMs)}. Si se queja, no ofrezcas nada hasta resolverlo.]`
  );
}

/** ¿Este id de mensaje es una pregunta de postventa? (para medir cuántos contestan y compran). */
export const esPostventa = (id: string) => id.startsWith("post.q1.");

/** Sale solo si está prendida y Meta ya aprobó la plantilla (sin aprobación, Meta la rechaza igual: mejor ni intentarlo). */
export const puedeSalirPostventa = (prendido: boolean, estadoPlantilla: string | null) => prendido && estadoPlantilla === "APPROVED";
