// Avisos por WhatsApp del pedido en marcha:
// · «ya salió», con cómo paga (sin referidos: no se mezcla con la venta);
// · con el pedido pagado y entregado, gracias + link para recomendar (5% para el amigo y 5% para él).

import type { Order } from "@prisma/client";
import { enviarSaliente, enviarTexto } from "./whatsapp-cloud";
import { cambiarEstado, registrarSalida, ventanaAbierta } from "./whatsapp-memoria";
import { avisarReparto } from "./aviso-reparto";
import { numeroPedido } from "./pedido-calculos";
import { BOTON_GONDOLAS, ID_BOTON_GONDOLAS, mensajeDespacho, mensajesGracias } from "./despacho-texto";
import { urlSitio } from "./sitio";
import { telefonoWa } from "./telefono";
import { prisma } from "./prisma";
import { imagenReciboEntregado } from "./presupuesto-firma";
import { graciasAunVale } from "./despacho-texto";

function telefonoDe(p: Order): string | null {
  const d = p.telefono.replace(/\D/g, "");
  return telefonoWa(d);
}

function primerNombre(p: Order): string {
  const n = p.nombre.trim().split(/\s+/)[0] ?? "";
  return n && !/cliente/i.test(n) ? n : "";
}

export async function avisarDespachoWhatsapp(p: Order): Promise<"texto" | "plantilla" | null> {
  const tel = telefonoDe(p);
  if (!tel) return null;
  // Por correo (Andreani, etc.): no es «el reparto de hoy». Va «salió por X» con el seguimiento, solo con la charla abierta.
  if (p.envioOrigen && p.envioOrigen !== "propia") {
    const nombre = primerNombre(p);
    const t = `¡Hola${nombre ? ` ${nombre}` : ""}! Tu pedido ${numeroPedido(p.id)} ya salió por ${p.envioNombre}.${p.tracking ? ` Número de seguimiento: ${p.tracking}.` : " Apenas tengamos el número de seguimiento te lo pasamos."}`;
    if ((await ventanaAbierta(tel).catch(() => false)) && (await enviarTexto(tel, t))) {
      await registrarSalida(tel, "persona", t).catch(() => undefined);
      return "texto";
    }
    return null;
  }
  // 17/11 (Santiago, en plena entrega): en la puerta se cobra el precio al recibir, sin ofrecer otro precio.
  const texto = mensajeDespacho(p);
  if ((await ventanaAbierta(tel).catch(() => false)) && (await enviarTexto(tel, texto))) {
    await registrarSalida(tel, "persona", texto).catch(() => undefined);
    return "texto";
  }
  // Charla cerrada: la plantilla aprobada de «sale en el reparto».
  return avisarReparto(tel, primerNombre(p), numeroPedido(p.id), "ahora", texto);
}

/** Pedido pagado y entregado: gracias + el súper por WhatsApp, con el botón de las góndolas (15/12). Si no está pago, no se manda nada. */
export async function agradecerConReferidos(p: Order): Promise<boolean> {
  if (!p.pagadoAt || p.estado !== "ENTREGADO") return false;
  // 15/12: se prendió de nuevo, solo para los que se entregan de ahora en adelante (no a Olga 283, Eva 232, Norma 284…).
  const ev = await prisma.orderEvent.findFirst({ where: { orderId: p.id, estado: "ENTREGADO" }, orderBy: { fecha: "asc" }, select: { fecha: true } }).catch(() => null);
  if (!graciasAunVale(ev?.fecha ?? null, Date.now())) return false;
  const tel = telefonoDe(p);
  if (!tel || !(await ventanaAbierta(tel).catch(() => false))) return false;
  // 21/11 (Santiago: «le mandamos 200 mensajes encima justo cuando estoy llegando»): un solo mensaje de gracias, no dos.
  const [uno] = mensajesGracias(p, urlSitio());
  // 16/12 (Santiago, por Martina 285): el gracias lleva arriba el recibo de «pagado y entregado», en el mismo mensaje.
  const items = await prisma.orderItem.findMany({ where: { orderId: p.id }, orderBy: { id: "asc" }, select: { producto: true, presentacion: true, cantidad: true, precioUnitario: true } }).catch(() => []);
  const recibo = imagenReciboEntregado({ id: p.id, numero: numeroPedido(p.id), nombre: p.nombre, total: p.total, envioCobrado: p.envioCobrado, medioPago: p.medioPago }, items);
  const botones = [{ id: ID_BOTON_GONDOLAS, titulo: BOTON_GONDOLAS }];
  let salio = recibo ? await enviarSaliente(tel, { tipo: "botones", cuerpo: uno, botones, imagen: recibo }) : false;
  // Si Meta no acepta la imagen, el gracias sale igual, sin recibo.
  if (!salio) salio = await enviarSaliente(tel, { tipo: "botones", cuerpo: uno, botones });
  if (!salio) return false;
  await registrarSalida(tel, "persona", `${recibo ? `[Recibo ${numeroPedido(p.id)}] ` : ""}${uno}`).catch(() => undefined);
  // 15/12 (Olga 283): el pedido ya se entregó; la charla vuelve al bot para que el botón de las góndolas conteste.
  await cambiarEstado(tel, "bot").catch(() => undefined);
  return true;
}
