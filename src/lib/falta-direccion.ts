// 15/12 (Santiago, por Cristina: el pedido quedó sin dirección y ella escribió última). Mientras el pedido no tenga
// dirección, el bot no lo da por confirmado y se la pide en la misma respuesta, con el botón de WhatsApp «Enviar
// ubicación». Nunca es un mensaje automático aparte: va solo cuando el cliente escribió. Puro, sin base.

import { tieneDireccion, type Saliente } from "./whatsapp-interactivo";
import { direccionDeUbicacion } from "./direccion-cliente";

/** El botón «Enviar ubicación», con la opción de escribirla. */
export const pedidoDeUbicacion = (): Saliente => ({
  tipo: "ubicacion",
  cuerpo: "Para confirmarlo me falta tu dirección: tocá acá y mandame tu ubicación 📍, o escribime calle, número y barrio.",
});

/** El texto del pedido recién tomado sin dirección: anotado, todavía sin confirmar. */
export function textoPedidoSinDireccion(p: { nombre: string | null; numero: string; total: string; envioTxt: string; resto?: string }): string {
  return `¡Ya casi${p.nombre ? `, ${p.nombre}` : ""}! Te anoté el pedido ${p.numero}: ${p.total} ${p.envioTxt}${p.resto ?? ""}.`;
}

const pideDireccion = (s: Saliente) =>
  s.tipo === "ubicacion" || /\b(ubicaci[oó]n|direcci[oó]n|calle y n[uú]mero)\b/i.test(s.tipo === "texto" ? s.texto : s.tipo === "botones" || s.tipo === "cta" ? s.cuerpo : "");

/**
 * Pedido tomado y sin dirección: a la respuesta se le suma el botón de ubicación, salvo que ya la pida, que el cliente
 * la esté pasando ahora, que el pedido ya haya salido o se haya cancelado, o que la charla pase a una persona.
 * Tampoco si nuestro último mensaje ya la pidió y el cliente no la dio (no se le pide dos veces seguidas).
 */
export function conPedidoDeUbicacion(
  salientes: Saliente[],
  c: { hayPedido: boolean; tieneCalle: boolean; estado: string | null; derivar: boolean; textoCliente: string; ultimoNuestro: string },
): Saliente[] {
  if (!c.hayPedido || c.tieneCalle || c.derivar || !salientes.length) return salientes;
  if (c.estado && ["ENVIADO", "ENTREGADO", "CANCELADO"].includes(c.estado)) return salientes;
  if (tieneDireccion(c.textoCliente) || direccionDeUbicacion(c.textoCliente)) return salientes;
  if (salientes.some(pideDireccion)) return salientes;
  if (/\[Botón: Enviar ubicación\]/.test(c.ultimoNuestro)) return salientes;
  return [...salientes, pedidoDeUbicacion()];
}
