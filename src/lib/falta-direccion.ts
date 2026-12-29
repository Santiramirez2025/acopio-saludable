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

// 15/12 (Santiago, por Cristina): él tomó la charla, le pidió la ubicación y se la devolvió al bot. Cuando ella la
// mande, el bot «se tiene que dar cuenta»: la carga en el pedido que ya está tomado y lo confirma, sin volver a pedirla.

/** Nuestro último mensaje (del bot o de una persona del equipo) le pidió la dirección o la ubicación. */
export function lePedimosDireccion(ultimoNuestro: string): boolean {
  return /\[Botón: Enviar ubicación\]|\b(ubicaci[oó]n|direcci[oó]n|domicilio|calle y n[uú]mero)\b/i.test(ultimoNuestro);
}

/**
 * La dirección que el cliente manda para un pedido ya tomado: su ubicación de WhatsApp o un texto con calle y número.
 * No cuenta si pregunta algo («¿hacen envíos a Belgrano 120?») ni si está pidiendo productos: eso lo sigue el vendedor.
 */
export function direccionParaCargar(texto: string, c: { pideProductos: boolean; limpiar: (t: string) => string }): string | null {
  const ubic = direccionDeUbicacion(texto);
  if (ubic) return ubic;
  if (texto.includes("?") || c.pideProductos || !tieneDireccion(texto)) return null;
  const d = c.limpiar(texto).trim();
  return d.length > 4 ? d : null;
}

/** La confirmación, en una línea: ya está la dirección y el pedido queda confirmado. */
export function textoDireccionCargada(p: { nombre: string | null; numero: string }): string {
  return `¡Listo${p.nombre ? `, ${p.nombre}` : ""}! Ya tengo tu dirección 📍 Tu pedido ${p.numero} queda confirmado ✅`;
}

// 29/12 (Santiago: «1 de cada 5 está mal… sin llenarlo de ansiedad»): el pedido ya está hecho y con la calle escrita; el
// botón de ubicación va UNA vez, como ayuda y no como requisito. Si no puede o no quiere, no se insiste.

const CUERPO_PUNTO = "¿Estás ahora en el lugar de entrega? Tocá este botón y el cadete llega directo a tu puerta 📍\n\nSi no, contame qué hay cerca o cómo es el frente.";
export const pedidoDePunto = (): Saliente => ({ tipo: "ubicacion", cuerpo: CUERPO_PUNTO });
const PIDIO_PUNTO = /el cadete llega directo a tu puerta/;

/** Lo que contesta al botón de ubicación con texto. null: es otra cosa (pregunta, cambio, producto) y sigue el camino normal. */
export function respuestaAlPunto(texto: string, ultimoNuestro: string): { respuesta: string; referencia: string | null } | null {
  if (!PIDIO_PUNTO.test(ultimoNuestro)) return null;
  const t = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (!t || t.length > 200 || /[?¿]/.test(texto)) return null;
  if (/\b(quiero|quisiera|agreg\w*|sum(a|ar|ame|o)|cancel\w*|suspend\w*|cambi\w*|precio|cuanto|cuando|trio|kit|kilos?|kg|pag(o|ar|ue)|transfer\w*|alias|caro|persona|estafa)\b/.test(t)) return null;
  // «ok», «no puedo», «no sé cómo»: con la dirección alcanza.
  if (/^(ok|oka|okey|dale|bueno|listo|si|perfecto|genial|gracias|muchas gracias|ok gracias|dale gracias)[\s.!👍🙏]*$/u.test(t) || /\b(no (puedo|se|entiendo|me (sale|deja|anda))|ahora no|despues|mas tarde|no estoy|estoy trabajando)\b/.test(t))
    return { respuesta: "Tranqui, con la dirección ya está 👍 El cadete te escribe antes de llegar.", referencia: null };
  if (!/[a-z]{2,}/.test(t)) return null;
  return { respuesta: "¡Anotado! El cadete te escribe antes de llegar 🙌", referencia: texto.trim().slice(0, 140) };
}

/** Llegó el punto y el pedido ya tenía la dirección. */
export const textoPuntoGuardado = (nombre: string | null) => `¡Buenísimo${nombre ? `, ${nombre}` : ""}! Con eso el cadete llega directo 📍`;
