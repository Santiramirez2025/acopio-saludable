import { precioPromoCantidad } from "./precio-chat";
import { envioPedidoWhatsapp } from "./envio-whatsapp";
import { randomBytes } from "node:crypto";
import { MARCA, campaniaEnMensajes } from "./origen-web";
import type { MedioPago, Order, OrderItem } from "@prisma/client";
import { prisma } from "./prisma";
import { enviarComprobante, urlComprobante } from "./comprobante-envio";
import { leerConfig, type Config } from "./config";
import { pesos, precioVenta, redondear2 } from "./precios";
import { cotizarCarrito, estaPublicado, comboVigente, sanearLineas, type Cotizacion } from "./tienda";
import { armarBultos, PESO_POR_DEFECTO_G } from "./envios/bultos";
import { cotizarEnvio } from "./envios/cotizar";
import { cpEnLista, normalizarCp, zonaDeProvincia } from "./envios/geo";
import { MINIMO_ZONA_PAGA } from "./envios/tabla";
import { cargoVecinaPorCp, cargoVecinaPorLugar } from "./envios/vecinas";
import { envioPedidoZonaPropia, zonaDeLugar } from "./envio-zona";
import type { Bulto, OpcionEnvio } from "./envios/tipos";
import { enviarEmail, escaparHtml } from "./email";
import { SITIO, urlSitio } from "./sitio";
import { buscarPagosDelPedido, mpConfigurado } from "./mercadopago";
import { linkSeguimiento } from "./envios/seguimiento";
import { AL_RECIBIR_MAX_ABIERTOS_POR_TEL, decisionPagoMp, emailObligatorio, ErrorPedido, envioQueSeCobra, listaDeCompra, medioPagoWeb, NOMBRE_MEDIO, numeroPedido, unirNotas, validarCliente } from "./pedido-calculos";
import { beneficioRecomendacion } from "./recomendacion-db";
import { ORDEN_PROVEEDORES, PROVEEDORES, proveedorDe } from "./proveedores";

export * from "./pedido-calculos";


// ---------- Carrito → renglones del pedido ----------

// Renglon y aItemDePedido viven en pedido-calculos (sin base de datos) y ya salen por el `export *` de arriba.
import { aItemDePedido, type Renglon } from "./pedido-calculos";
import { telefonoFin } from "./telefono";
import { puedeSumarAOrden, yaSumadoRecien } from "./sumar-pedido";

/** Abre productos y combos en renglones con precio y costo. Solo entra lo que hoy se vende. */
export async function expandirCarrito(entrada: unknown, cfg: Config): Promise<Renglon[]> {
  const lineas = sanearLineas(entrada);
  const codigos = lineas.filter((l) => l.tipo === "producto").map((l) => l.id);
  const slugs = lineas.filter((l) => l.tipo === "combo").map((l) => l.id);
  const [productos, combos] = await Promise.all([
    codigos.length ? prisma.product.findMany({ where: { codigo: { in: codigos } } }) : [],
    slugs.length ? prisma.combo.findMany({ where: { slug: { in: slugs }, tipo: "COMBO" }, include: { items: { include: { product: true } } } }) : [],
  ]);
  const porCodigo = new Map(productos.map((p) => [p.codigo, p]));
  const porSlug = new Map(combos.map((c) => [c.slug, c]));
  const out: Renglon[] = [];
  for (const l of lineas) {
    if (l.tipo === "producto") {
      const p = porCodigo.get(l.id);
      if (!p || !estaPublicado(p, cfg.margenMinimoPct)) continue;
      out.push({ codigo: p.codigo, producto: p.producto, presentacion: p.presentacion, cantidad: l.cantidad, precioUnitario: precioVenta(Number(p.precioPublico), cfg.recargoPrecioPct), costoUnitario: Number(p.costo), pesoG: p.pesoBrutoG, comboSlug: null, congelado: p.categoria === "Congelados" });
    } else {
      const c = porSlug.get(l.id);
      if (!c || !comboVigente(c) || !c.items.length || !c.items.every((i) => estaPublicado(i.product, cfg.margenMinimoPct))) continue;
      const factor = 1 - Number(c.descuentoPct) / 100;
      for (const i of c.items) {
        out.push({ codigo: i.codigo, producto: i.product.producto, presentacion: i.product.presentacion, cantidad: i.cantidad * l.cantidad, precioUnitario: redondear2(precioVenta(Number(i.product.precioPublico), cfg.recargoPrecioPct) * factor), costoUnitario: Number(i.product.costo), pesoG: i.product.pesoBrutoG, comboSlug: c.slug, congelado: i.product.categoria === "Congelados" });
      }
    }
  }
  return out;
}


export type EnvioPreparado ={ cotizacion: Cotizacion; renglones: Renglon[]; bultos: Bulto[]; pesoTotalG: number; unidadesSinPeso: number; opciones: OpcionEnvio[] };

/** Cotiza carrito y envío juntos. Lo usan el checkout (para mostrar) y la creación del pedido (para cobrar). */
export async function prepararEnvio(entrada: unknown, cpCrudo: string, provincia: string, cfg?: Config): Promise<EnvioPreparado> {
  const c = cfg ?? (await leerConfig());
  const cp = normalizarCp(cpCrudo);
  if (!cp) throw new ErrorPedido("Revisá el código postal (4 números)");
  if (!zonaDeProvincia(provincia)) throw new ErrorPedido("Elegí la provincia");
  // En la zona de reparto propio la compra mínima es más baja; y si hay envío fijo bajo mínimo, no hay mínimo: se compra con cualquier subtotal.
  const enZona = c.entregaPropiaActiva && (cargoVecinaPorCp(cp) > 0 || /^5153/.test(cp.replace(/\D/g, "")) || cpEnLista(cp, c.cpEntregaPropia));
  const minimoZona = Math.min(c.compraMinimaPropia, c.compraMinima);
  // En la zona de entrega propia con cargo (Córdoba Capital, Malagueño) el mínimo es el de la ruta, no el del correo.
  const enPaga = c.entregaPropiaActiva && !enZona && Boolean(c.tabla.propiaPaga && cpEnLista(cp, c.tabla.propiaPaga.cps));
  const minimo = enZona ? (c.envioBajoMinimo > 0 ? 0 : minimoZona) : enPaga ? Math.min(MINIMO_ZONA_PAGA, c.compraMinima) : c.compraMinima;
  const [cotizacion, renglones] = await Promise.all([cotizarCarrito(entrada, minimo), expandirCarrito(entrada, c)]);
  if (!renglones.length) throw new ErrorPedido("Tu carrito está vacío");
  const bultos = armarBultos(renglones.map((r) => ({ pesoG: r.pesoG ?? PESO_POR_DEFECTO_G, cantidad: r.cantidad })));
  const todas = await cotizarEnvio(
    {
      cpOrigen: c.cpOrigen,
      entregaPropiaActiva: c.entregaPropiaActiva,
      cpEntregaPropia: c.cpEntregaPropia,
      plazoEntregaPropia: c.plazoEntregaPropia,
      envioGratisDesde: c.envioGratisDesde,
      tabla: c.tabla,
      propiaBajoMinimo: c.envioBajoMinimo > 0 ? { precio: c.envioBajoMinimo, desde: minimoZona } : undefined,
    },
    { cpDestino: cp, provincia, bultos, subtotal: cotizacion.subtotal },
  );
  // Los congelados necesitan cadena de frío: solo viajan en el reparto propio, nunca por correo.
  const congelados = [...new Set(renglones.filter((r) => r.congelado).map((r) => r.producto))];
  const opciones = congelados.length ? todas.filter((o) => o.modalidad === "propia") : todas;
  if (!opciones.length) throw new ErrorPedido(`Los congelados solo se entregan en Villa Carlos Paz y el sur de Punilla. Para enviar a tu zona, quitá del carrito: ${congelados.join(", ")}.`);
  return {
    cotizacion,
    renglones,
    bultos,
    pesoTotalG: bultos.reduce((s, b) => s + b.pesoG, 0),
    unidadesSinPeso: renglones.filter((r) => r.pesoG === null).reduce((s, r) => s + r.cantidad, 0),
    opciones,
  };
}

/** `transferible`: la parte del subtotal que lleva descuento por transferencia (todo menos los combos de precio único). */
export function totales(subtotal: number, envio: number, medioPago: MedioPago, cfg: Config, extraPct = 0, envioFijo = false, transferible = subtotal) {
  // El extra es el beneficio por recomendación: se suma al de transferencia, sobre los productos.
  const descuentoExacto = redondear2((medioPago === "TRANSFERENCIA" ? (transferible * cfg.descuentoTransferenciaPct) / 100 : 0) + (subtotal * extraPct) / 100);
  // Con tarjeta el envío va con la comisión adentro; por transferencia sale lo que cuesta.
  const envioCobrado = envioQueSeCobra(envio, medioPago, cfg.comisionPagoPct, envioFijo);
  // Total redondo (a $100, para abajo: la diferencia va como descuento): «$33.200», no «$33.258».
  const exacto = redondear2(subtotal - descuentoExacto + envioCobrado);
  const total = exacto >= 1000 ? Math.floor(exacto / 100) * 100 : exacto;
  const descuento = redondear2(descuentoExacto + (exacto - total));
  const comisionPago = medioPago === "MERCADOPAGO" ? redondear2((total * cfg.comisionPagoPct) / 100) : 0;
  return { descuento, envioCobrado, total, comisionPago };
}

// ---------- Alta ----------

/** Por SQL directo: el cliente de Prisma puede ser anterior a la columna. Si falla, el pedido sigue igual. */
async function guardarOrigen(id: number, origen: string): Promise<void> {
  await prisma.$executeRaw`UPDATE "Order" SET "origen" = ${origen} WHERE "id" = ${id}`.catch((e) => console.error("origen del pedido", e));
}

export async function crearPedido(args: { lineas?: unknown; cliente?: unknown; envioOpcionId?: unknown; medioPago?: unknown; origen?: unknown; mpDisponible: boolean }): Promise<Order> {
  const cliente = validarCliente(args.cliente);
  // Primero se valida lo básico (sin envío); «al recibir» se confirma contra la opción de envío cotizada acá abajo.
  medioPagoWeb(args.medioPago, "propia", args.mpDisponible);
  const cfg = await leerConfig();
  const prep = await prepararEnvio(args.lineas, cliente.cp, cliente.provincia, cfg);
  if (!prep.cotizacion.puedePagar) throw new ErrorPedido(`El pedido no llega a la compra mínima de ${pesos(prep.cotizacion.compraMinima)} para tu zona`);
  const opcion = prep.opciones.find((o) => o.id === args.envioOpcionId);
  if (!opcion) throw new ErrorPedido("Esa opción de envío ya no está disponible. Volvé a elegir el envío.");
  const medioPago = medioPagoWeb(args.medioPago, opcion.modalidad, args.mpDisponible);
  if (emailObligatorio(medioPago) && !cliente.email) throw new ErrorPedido("Para pagar con Mercado Pago necesitamos tu email");
  if (medioPago === "AL_RECIBIR") {
    const fin = telefonoFin(cliente.telefono);
    const abiertos = await prisma.order.findMany({
      where: { medioPago: "AL_RECIBIR", estado: "PENDIENTE_PAGO", createdAt: { gte: new Date(Date.now() - 3 * 86_400_000) } },
      select: { telefono: true },
      orderBy: { id: "desc" },
      take: 200,
    });
    if (abiertos.filter((o: { telefono: string }) => telefonoFin(o.telefono) === fin).length >= AL_RECIBIR_MAX_ABIERTOS_POR_TEL) {
      throw new ErrorPedido("Ya tenés pedidos para pagar al recibir esperando entrega. Escribinos por WhatsApp y lo sumamos a esos.");
    }
  }

  const subtotal = prep.cotizacion.subtotal;
  const origenCrudo = typeof args.origen === "string" ? args.origen : "";
  const beneficio = await beneficioRecomendacion({ telefono: cliente.telefono, email: cliente.email, origen: origenCrudo }).catch(() => null);
  const { descuento, envioCobrado, total, comisionPago } = totales(subtotal, opcion.precio, medioPago, cfg, beneficio?.pct ?? 0, opcion.modalidad === "propia", prep.cotizacion.subtotalTransferible);
  const pedido = await prisma.order.create({
    data: {
      token: randomBytes(18).toString("base64url"),
      medioPago,
      ...cliente,
      subtotal,
      descuento,
      envioCobrado,
      total,
      costoProductos: redondear2(prep.renglones.reduce((s, r) => s + r.costoUnitario * r.cantidad, 0)),
      costoEnvioReal: opcion.costo,
      comisionPago,
      costoPackaging: redondear2(cfg.costoPackaging * (opcion.modalidad === "propia" ? 1 : prep.bultos.length)),
      envioOpcionId: opcion.id,
      envioNombre: opcion.nombre,
      envioPlazo: opcion.plazo,
      envioOrigen: opcion.proveedor,
      pesoTotalG: prep.pesoTotalG,
      bultos: prep.bultos.length,
      items: { create: prep.renglones.map(aItemDePedido) },
      eventos: { create: { estado: "PENDIENTE_PAGO", nota: "Pedido recibido" } },
    },
  });
  const origenWeb = origenCrudo.trim() ? origenCrudo.replace(/[^\p{L}\p{N} ./:·_()>→-]/gu, "").slice(0, 200) : "web · directo";
  // La marca del beneficio va al final para que no se corte y el premio no se pueda usar dos veces.
  await guardarOrigen(pedido.id, beneficio?.marca ? `${origenWeb.slice(0, 170)} · ${beneficio.marca}` : origenWeb);
  await avisarPedidoRecibido(pedido, cfg);
  await avisarVenta(pedido, "Nueva venta en la web").catch((e) => console.error("aviso de venta web falló", e));
  return pedido;
}

// ---------- Pago y estados ----------

/** Idempotente: si el pedido ya no está pendiente, no hace nada. */
export async function confirmarPago(orderId: number, nota: string, mpPaymentId?: string): Promise<boolean> {
  const confirmado = await prisma.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: orderId, estado: "PENDIENTE_PAGO" }, data: { estado: "PAGADO", pagadoAt: new Date(), mpPaymentId } });
    if (r.count === 0) return false;
    await tx.orderEvent.create({ data: { orderId, estado: "PAGADO", nota } });
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const i of items) await tx.product.updateMany({ where: { codigo: i.codigo }, data: { vendidos: { increment: i.cantidad } } });
    return true;
  });
  if (confirmado) {
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    await avisarVenta(pedido, "Pago confirmado").catch((e) => console.error("aviso de pago falló", e));
    const comprobante = urlComprobante(pedido.token);
    await enviarComprobante(pedido).catch((e) => console.error("comprobante por WhatsApp falló", e));
    if (pedido.email) await enviarEmail({
      para: pedido.email,
      asunto: `Recibimos tu pago · Pedido ${numeroPedido(pedido.id)}`,
      html: plantilla(`¡Gracias, ${escaparHtml(pedido.nombre)}!`, `<p>Confirmamos el pago de tu pedido <b>${numeroPedido(pedido.id)}</b> por <b>${pesos(Number(pedido.total))}</b>. Ya lo estamos preparando.</p><p><a href="${comprobante}">Ver tu comprobante de pago</a></p>`, pedido.token),
      responderA: (await leerConfig()).emailContacto,
    });
  }
  return confirmado;
}

/**
 * Pago registrado con el pedido ya en marcha (preparado, enviado): marca la fecha de pago, suma vendidos
 * y le manda el comprobante, sin cambiar el estado del pedido.
 */
export async function registrarPago(orderId: number, nota: string, { avisarCliente = true, avisarSantiago = true }: { avisarCliente?: boolean; avisarSantiago?: boolean } = {}): Promise<boolean> {
  const hecho = await prisma.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: orderId, pagadoAt: null }, data: { pagadoAt: new Date() } });
    if (r.count === 0) return false;
    await tx.orderEvent.create({ data: { orderId, estado: "PAGADO", nota } });
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const i of items) await tx.product.updateMany({ where: { codigo: i.codigo }, data: { vendidos: { increment: i.cantidad } } });
    return true;
  });
  if (hecho) {
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (avisarSantiago) await avisarVenta(pedido, "Pago registrado").catch((e) => console.error("aviso de pago falló", e));
    // «Silencioso» (Santiago lo pidió así): se registra sin mandarle nada al cliente.
    if (avisarCliente) await enviarComprobante(pedido).catch((e) => console.error("comprobante por WhatsApp falló", e));
  }
  return hecho;
}

/**
 * Pago al recibir: se cobra en mano al entregar. Registra el cobro (fecha, vendidos y aviso interno)
 * sin mandarle al cliente «recibimos tu pago»: ya lo sabe, nos pagó en la puerta.
 */
export async function registrarCobroAlRecibir(orderId: number, nota: string): Promise<boolean> {
  const hecho = await prisma.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: orderId, pagadoAt: null }, data: { pagadoAt: new Date() } });
    if (r.count === 0) return false;
    await tx.orderEvent.create({ data: { orderId, estado: "PAGADO", nota } });
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const i of items) await tx.product.updateMany({ where: { codigo: i.codigo }, data: { vendidos: { increment: i.cantidad } } });
    return true;
  });
  if (hecho) {
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    // Mismo medio que la nota del evento (Rodri 7/11, #470): sin la aclaración de acreditación, que es para el historial.
    await avisarVenta(pedido, nota.startsWith("Marcado Entregado") ? nota.split(" (")[0] : "Cobrado al entregar").catch((e) => console.error("aviso de cobro falló", e));
  }
  return hecho;
}

/** Consulta un pago en Mercado Pago y, si está aprobado y coincide con el pedido, lo confirma. */
export async function procesarPagoMp(pago: { id: number; status: string; external_reference: string | null; transaction_amount: number; currency_id: string }): Promise<"confirmado" | "ignorado"> {
  if (pago.status !== "approved" || !pago.external_reference) return "ignorado";
  const pedido = await prisma.order.findUnique({ where: { token: pago.external_reference } });
  const decision = decisionPagoMp(pago, pedido && { ...pedido, total: Number(pedido.total) });
  if (!pedido || decision === "ignorar") {
    if (pedido && !pedido.pagadoAt && (pedido.medioPago === "MERCADOPAGO" || pedido.medioPago === "AL_RECIBIR")) console.error(`Mercado Pago: el pago ${pago.id} no coincide con el pedido ${pedido.id}`);
    return "ignorado";
  }
  const nota = `Pago aprobado en Mercado Pago (${pago.id})`;
  // Un «al recibir» pagado con tarjeta pasa a Mercado Pago: el repartidor ya no lo cobra en la puerta.
  if (pedido.medioPago === "AL_RECIBIR") {
    await prisma.order.updateMany({ where: { id: pedido.id, pagadoAt: null }, data: { medioPago: "MERCADOPAGO", mpPaymentId: String(pago.id) } });
  }
  if (decision === "avisar-cancelado") {
    await prisma.orderEvent.create({ data: { orderId: pedido.id, estado: pedido.estado, nota: `${nota} sobre un pedido CANCELADO: revisar devolución` } });
    await avisarVenta(pedido, "Pago de Mercado Pago sobre un pedido cancelado: revisar devolución").catch((e) => console.error("aviso falló", e));
    return "ignorado";
  }
  if (decision === "confirmar" && (await confirmarPago(pedido.id, nota, String(pago.id)))) return "confirmado";
  // Ya en preparación o en camino (o cambió entre la lectura y la escritura): se registra el pago sin tocar el estado.
  await registrarPago(pedido.id, nota);
  return "confirmado";
}

/**
 * Conciliación de Mercado Pago (respaldo del webhook). Pedidos de Mercado Pago sin pagar de las últimas 48 h:
 * se buscan sus pagos en Mercado Pago y cada pago aprobado pasa por el mismo camino que el aviso
 * (procesarPagoMp → decisionPagoMp valida monto, moneda y estado; no confirma dos veces).
 * Lo corre el cron de Vercel, que no pasa por el desafío del firewall.
 */
export async function conciliarPagosMp(max = 20): Promise<{ revisados: number; confirmados: number; errores: number }> {
  const res = { revisados: 0, confirmados: 0, errores: 0 };
  if (!mpConfigurado()) return res;
  const pendientes = await prisma.order.findMany({
    where: { medioPago: "MERCADOPAGO", estado: "PENDIENTE_PAGO", pagadoAt: null, createdAt: { gte: new Date(Date.now() - 2 * 86_400_000) } },
    select: { token: true },
    orderBy: { id: "desc" },
    take: max,
  });
  for (const { token } of pendientes) {
    res.revisados++;
    try {
      for (const pago of await buscarPagosDelPedido(token)) {
        if ((await procesarPagoMp(pago)) === "confirmado") {
          res.confirmados++;
          break;
        }
      }
    } catch (e) {
      res.errores++;
      console.error("conciliación de Mercado Pago falló para un pedido", e instanceof Error ? e.message : e);
    }
  }
  return res;
}

// ---------- Avisos ----------

function plantilla(titulo: string, cuerpo: string, token: string): string {
  return `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;color:#1c1917"><h2 style="color:#3a5124">${titulo}</h2>${cuerpo}<p><a href="${urlSitio()}/pedido/${token}">Ver el estado de tu pedido</a></p><p style="color:#78716c;font-size:13px">${SITIO.nombre} · ${SITIO.base}</p></div>`;
}

async function avisarPedidoRecibido(pedido: Order, cfg: Config) {
  if (!pedido.email) return; // sin email (opcional desde el 8/12) el aviso va por WhatsApp
  const items = await prisma.orderItem.findMany({ where: { orderId: pedido.id } });
  const filas = items.map((i) => `<li>${i.cantidad} × ${escaparHtml(i.producto)} <span style="color:#78716c">${escaparHtml(i.presentacion)}</span></li>`).join("");
  const pago =
    pedido.medioPago === "TRANSFERENCIA"
      ? `<p>Para confirmarlo, transferí <b>${pesos(Number(pedido.total))}</b>${cfg.transferenciaDatos ? ` a:</p><pre style="background:#f3ebdd;padding:12px;border-radius:8px;white-space:pre-wrap">${escaparHtml(cfg.transferenciaDatos)}</pre>` : ". Te pasamos los datos de la cuenta por WhatsApp.</p>"}`
      : pedido.medioPago === "AL_RECIBIR"
        ? `<p>Total: <b>${pesos(Number(pedido.total))}</b>. Lo pagás cuando te llega, en efectivo o por transferencia. Te escribimos por WhatsApp para coordinar la entrega.</p>`
        : `<p>Total: <b>${pesos(Number(pedido.total))}</b>. Si todavía no pagaste, podés hacerlo desde el enlace de abajo.</p>`;
  await enviarEmail({
    para: pedido.email,
    asunto: `Recibimos tu pedido ${numeroPedido(pedido.id)}`,
    html: plantilla(`Recibimos tu pedido ${numeroPedido(pedido.id)}`, `<ul>${filas}</ul><p>Envío: ${escaparHtml(pedido.envioNombre)}</p>${pago}`, pedido.token),
    responderA: cfg.emailContacto,
  });
}


/**
 * Aviso al cliente cuando el pedido sale.
 * El número de seguimiento solo sirve si llega a quien espera el paquete: en el panel no lo ve nadie.
 */
export async function avisarDespachado(orderId: number): Promise<boolean> {
  const [pedido, cfg] = await Promise.all([prisma.order.findUnique({ where: { id: orderId } }), leerConfig()]);
  if (!pedido?.email) return false;
  const rastreo = linkSeguimiento(cfg.tabla.correo, pedido.tracking);
  const seguimiento = pedido.tracking
    ? `<p>Número de seguimiento: <b>${escaparHtml(pedido.tracking)}</b>${rastreo ? ` · <a href="${rastreo}">seguí tu envío</a>` : ""}</p>`
    : "";
  return enviarEmail({
    para: pedido.email,
    // Reparto propio (sin seguimiento): va en el reparto de hoy y le escribimos antes; no «ya salió».
    asunto: pedido.tracking ? `Tu pedido ${numeroPedido(pedido.id)} ya salió` : `Tu pedido ${numeroPedido(pedido.id)} ya está en el reparto de hoy`,
    html: plantilla(
      pedido.tracking ? `Tu pedido ${numeroPedido(pedido.id)} está en camino` : `Tu pedido ${numeroPedido(pedido.id)} va en el reparto de hoy`,
      pedido.tracking
        ? `<p>Lo despachamos por <b>${escaparHtml(pedido.envioNombre)}</b>.${pedido.envioPlazo ? ` ${escaparHtml(pedido.envioPlazo)}.` : ""}</p>${seguimiento}`
        : `<p>Durante el día te escribimos por WhatsApp para coordinar la entrega.</p>`,
      pedido.token,
    ),
    responderA: cfg.emailContacto,
  });
}

// ---------- Pedidos que se cierran por WhatsApp ----------

/** Lo que falta saber para entregar: se pide en la charla y se completa después. */
export const A_CONFIRMAR = "A confirmar por WhatsApp";


/**
 * Una venta cerrada en el chat pasa a ser un pedido como los de la web: con número, productos,
 * costo, envío y lista de compra a Distrimay. Así se prepara y se entrega desde el mismo panel.
 */
export async function crearPedidoWhatsapp(a: {
  lineas: unknown;
  medioPago: "TRANSFERENCIA" | "AL_RECIBIR";
  nombre: string;
  telefono: string;
  /** retiro: retira en el punto de encuentro (YPF), sin envío. Solo lo marca el panel. */
  envio: { lugar: string; costo: number | null; retiro?: boolean };
  /** Precio por volumen (escalera mayorista −10/−15/−20%): reemplaza el descuento por transferencia, no se suma. */
  mayoristaPct?: number;
}): Promise<Order & { items: OrderItem[] }> {
  const cfg = await leerConfig();
  const mayoristaPct = Math.min(20, Math.max(0, Math.round(Number(a.mayoristaPct) || 0)));
  const [cotizacion, renglones] = await Promise.all([cotizarCarrito(a.lineas), expandirCarrito(a.lineas, cfg)]);
  if (!renglones.length) throw new ErrorPedido("El pedido está vacío");
  // Ya hay un pedido abierto de este teléfono con lo mismo (de los últimos 3 días): se devuelve ese, no se crea otro.
  // El 26/10 a Carmelo se le crearon 3 pedidos iguales en 36 segundos (agentes y bot a la vez).
  const fin = telefonoFin(a.telefono);
  const firma = (xs: { codigo: string; cantidad: number }[]) => xs.map((x) => `${x.codigo}×${x.cantidad}`).sort().join(",");
  const nueva = firma(renglones.map((r) => ({ codigo: r.codigo, cantidad: r.cantidad })));
  const abiertos = await prisma.order.findMany({ where: { estado: { notIn: ["CANCELADO", "ENTREGADO"] }, createdAt: { gte: new Date(Date.now() - 3 * 86_400_000) } }, include: { items: true }, orderBy: { id: "desc" }, take: 40 });
  const igual = abiertos.find((o) => telefonoFin(o.telefono) === fin && firma(o.items) === nueva);
  if (igual) {
    console.log("pedido: ya existe uno igual, no se duplica", igual.id);
    return igual;
  }
  const bultos = armarBultos(renglones.map((r) => ({ pesoG: r.pesoG ?? PESO_POR_DEFECTO_G, cantidad: r.cantidad })));
  // En la zona de reparto propio el envío lo decide el subtotal real (sin cargo desde el umbral; abajo, el fijo),
  // no lo que traía el botón: el pedido pudo cambiar entre que se cotizó el lugar y que tocó pagar.
  const zonaPropia = cfg.entregaPropiaActiva && zonaDeLugar(a.envio.lugar, null)?.tipo === "propia";
  // 29/11 (Santiago): al viaje a Córdoba, $9.000 pagando al recibir y $6.000 si transfiere antes.
  const capital = zonaDeLugar(a.envio.lugar, null)?.tipo === "capital";
  // Retiro en el punto de encuentro (YPF): sin envío aunque el lugar sea de la zona (AS-202, 30/11).
  const { envio, propia, retiro } = envioPedidoWhatsapp({
    zonaPropia,
    capital,
    envioZona: zonaPropia ? envioPedidoZonaPropia(cfg, a.envio.lugar, cotizacion.subtotal) : 0,
    costo: a.envio.costo,
    medioPago: a.medioPago,
    retiro: a.envio.retiro,
  });
  // El envío propio se cobra tal cual, sin recargo por comisión; y a nosotros nos cuesta $0 (lo llevamos nosotros).
  const calc = mayoristaPct
    ? totales(cotizacion.subtotal, envio, a.medioPago, { ...cfg, descuentoTransferenciaPct: 0 }, mayoristaPct, propia)
    : totales(cotizacion.subtotal, envio, a.medioPago, cfg, 0, propia, cotizacion.subtotalTransferible);
  const { envioCobrado, comisionPago } = calc;
  const charla = await prisma.$queryRaw<{ anuncioTitulo: string | null; prospecto: string | null }[]>`SELECT "anuncioTitulo", "prospecto" FROM "WhatsappConversacion" WHERE "telefono" = ${a.telefono}`;
  // 26/11 noche (Santiago: «subilo de precio al Trío a $30.000 en la web»): a quien vino por un anuncio de $24.000 o ya
  // se le cotizó el Trío a $24.000 en la charla, se le respeta: el pedido sale al precio que se le dijo.
  const trioLinea = cotizacion.lineas.find((l) => l.tipo === "combo" && l.id === "trio-de-frutos-secos");
  let respetoTrio = 0;
  // 25/12 (Santiago, base en Córdoba): el Trío pasa a $29.900 y el envío a Córdoba a $5.000 (34.900 a la puerta, igual
  // que antes). En Capital no hay nada que respetar; afuera se respeta el $24.000 dicho antes del cambio.
  const CAMBIO_TRIO_29900 = new Date("2026-12-25T18:00:00Z");
  if (trioLinea && trioLinea.precioUnitario > 24000 && !capital) {
    const anuncio24 = /24[.,]?000/.test(charla[0]?.anuncioTitulo ?? "") && Date.now() < CAMBIO_TRIO_29900.getTime() + 14 * 86_400_000;
    const dicho24 = anuncio24 || (await prisma.whatsappMensaje.count({ where: { telefono: a.telefono, de: { in: ["bot", "persona"] }, fecha: { gte: new Date(Date.now() - 14 * 86_400_000), lt: CAMBIO_TRIO_29900 }, texto: { contains: "24.000" } } }).catch(() => 0)) > 0;
    // 27/12 (Silvia, AS-00392): le habíamos dicho $24.000 el 8/12, pero hoy le cotizamos $29.900 + envío y aceptó: vale lo
    // último que le dijimos. Solo se respeta el $24.000 si después del cambio nadie le pasó el precio nuevo.
    const dicho29 = dicho24 && (await prisma.whatsappMensaje.count({ where: { telefono: a.telefono, de: { in: ["bot", "persona"] }, fecha: { gte: CAMBIO_TRIO_29900 }, texto: { contains: "29.900" } } }).catch(() => 0)) > 0;
    if (dicho24 && !dicho29) respetoTrio = (trioLinea.precioUnitario - 24000) * trioLinea.cantidad;
  }
  // 1/12: promo por cantidad (pistachos: medio kilo $24.000, el kilo $45.000), ver precio-chat.ts.
  for (const l of cotizacion.lineas) {
    if (l.tipo !== "producto") continue;
    const promo = precioPromoCantidad(l.id, l.cantidad, l.precioUnitario);
    if (promo !== null && promo < l.precioUnitario * l.cantidad) respetoTrio += l.precioUnitario * l.cantidad - promo;
  }
  const descuento = redondear2(calc.descuento + respetoTrio);
  const total = redondear2(calc.total - respetoTrio);
  // Si vino de la web con un link con utm (consultorio, alianza) y tocó «Pedir por WhatsApp», el mensaje trae «Vengo de: …».
  const campania = charla[0]?.prospecto || charla[0]?.anuncioTitulo ? null : campaniaEnMensajes(
    (await prisma.whatsappMensaje.findMany({ where: { telefono: a.telefono, de: "cliente", fecha: { gte: new Date(Date.now() - 14 * 86_400_000) }, texto: { contains: MARCA } }, orderBy: { fecha: "desc" }, take: 5, select: { texto: true } }).catch(() => [])).map((m: { texto: string }) => m.texto),
  );
  const origen = charla[0]?.prospecto ? `whatsapp · prospección: ${charla[0].prospecto}` : charla[0]?.anuncioTitulo ? `whatsapp · anuncio: ${charla[0].anuncioTitulo}` : campania ? `whatsapp · web: ${campania}` : "whatsapp";
  const pedido = await prisma.order.create({
    data: {
      token: randomBytes(18).toString("base64url"),
      medioPago: a.medioPago,
      nombre: a.nombre.slice(0, 120) || "Cliente de WhatsApp",
      email: "",
      telefono: a.telefono,
      calle: A_CONFIRMAR,
      ciudad: a.envio.lugar.slice(0, 100),
      provincia: "Córdoba",
      cp: "",
      notas: mayoristaPct ? `Venta por WhatsApp · precio mayorista −${mayoristaPct}%` : "Venta por WhatsApp",
      subtotal: cotizacion.subtotal,
      descuento,
      envioCobrado,
      total,
      costoProductos: redondear2(renglones.reduce((s, r) => s + r.costoUnitario * r.cantidad, 0)),
      costoEnvioReal: propia ? 0 : envio,
      comisionPago,
      costoPackaging: redondear2(cfg.costoPackaging),
      envioOpcionId: propia ? "propia" : "whatsapp",
      envioNombre: retiro ? "Retira en el punto de encuentro" : propia ? (envio === 0 ? "Entrega propia sin cargo" : "Entrega propia") : "Envío a coordinar",
      envioPlazo: propia ? cfg.plazoEntregaPropia : null,
      envioOrigen: propia ? "propia" : "tabla",
      pesoTotalG: bultos.reduce((s, b) => s + b.pesoG, 0),
      bultos: bultos.length,
      items: { create: renglones.map(aItemDePedido) },
      eventos: { create: { estado: "PENDIENTE_PAGO", nota: `Venta por WhatsApp · ${NOMBRE_MEDIO[a.medioPago]}` } },
    },
    include: { items: true },
  });
  await guardarOrigen(pedido.id, origen.slice(0, 200));
  await avisarVenta(pedido, "Nueva venta por WhatsApp");
  return pedido;
}

/** Completa nombre, dirección y horario cuando la persona los pasa en la charla. */
/** ¿Ya hay una dirección para ir? («A confirmar por WhatsApp» no cuenta.) */
const conDireccion = (calle: string | null | undefined) => Boolean(calle && calle.trim().length > 4 && !/a confirmar|sin direcci|retira/i.test(calle));

/**
 * 22/11: AS-152 y AS-155 (Bialet Massé) y AS-154 (Tanti) quedaron «sin cargo» a $24.000: el pedido se crea con
 * «Villa Carlos Paz» y la calle llega después. Cuando llega la calle y nombra una vecina con cargo, se suma el envío.
 */
export async function ajustarEnvioVecina(orderId: number): Promise<void> {
  const o = await prisma.order.findUnique({ where: { id: orderId } });
  if (!o || o.envioOpcionId !== "propia" || Number(o.envioCobrado) > 0 || !o.calle) return;
  // La calle suele terminar en «, Villa Carlos Paz» (lo agrega el pedido): eso no cuenta como estar en Carlos Paz.
  const cargo = cargoVecinaPorLugar(o.calle.replace(/(,\s*(villa )?carlos paz)+\s*$/i, ""));
  if (cargo <= 0) return;
  await prisma.$transaction([
    prisma.order.update({ where: { id: o.id }, data: { envioCobrado: cargo, total: Number(o.total) + cargo, envioNombre: "Entrega propia" } }),
    prisma.orderEvent.create({ data: { orderId: o.id, estado: o.estado, nota: `Envío a la localidad: $${cargo} (la dirección es fuera de Carlos Paz)` } }),
  ]);
}

export async function completarEntrega(orderId: number, d: { nombre?: string; direccion?: string; horario?: string; referencia?: string }): Promise<Order | null> {
  const pedido = await prisma.order.findUnique({ where: { id: orderId } });
  if (!pedido) return null;
  const notas = unirNotas(pedido.notas, d.horario, d.referencia);
  // 11/12 (AS-00268): la dirección que pasa la IA viene «como lo escribió», con el saludo adelante. Se limpia igual
  // que en el alta del Kit (soloDireccion), así el reparto ve la calle y no «Buen día Nico !!».
  if (d.direccion) {
    const { soloDireccion } = await import("./whatsapp-interactivo");
    d = { ...d, direccion: soloDireccion(d.direccion) };
  }
  const actualizado = await prisma.order.update({
    where: { id: orderId },
    data: {
      ...(d.nombre ? { nombre: d.nombre.slice(0, 120) } : {}),
      ...(d.direccion ? { calle: d.direccion.slice(0, 160) } : {}),
      notas,
    },
  });
  // Un solo aviso: cuando aparece la dirección. Los retoques (horario, referencia, «Calle …») no avisan:
  // el 26/10 llegaron 9 avisos iguales por un pedido. Todo junto llega igual en el reparto de la mañana.
  // Si la dirección vino en el mismo momento que la venta, ya está en el aviso de «Nueva venta» o llega en el reparto.
  if (d.direccion) await ajustarEnvioVecina(orderId);
  const recien = Date.now() - pedido.createdAt.getTime() < 2 * 60_000;
  if (!recien && !conDireccion(pedido.calle) && conDireccion(actualizado.calle)) await avisarVenta(actualizado, "Datos de entrega");
  return actualizado;
}

/** Aviso a Santiago con todo lo de la venta en limpio. */
export async function avisarVenta(pedido: Order, titulo: string): Promise<void> {
  const items = await prisma.orderItem.findMany({ where: { orderId: pedido.id } });
  const productos = items.map((i) => `• ${i.cantidad} × ${i.producto} ${i.presentacion}`).join("\n");
  const texto = [
    `🛒 ${titulo} · ${numeroPedido(pedido.id)}`,
    `${pedido.nombre} · ${pedido.telefono}`,
    `${pedido.calle}, ${pedido.ciudad}`,
    pedido.notas ?? "",
    `${NOMBRE_MEDIO[pedido.medioPago]} · ${pesos(Number(pedido.total))} · ${pedido.envioNombre}`,
    productos,
    `${urlSitio()}/admin/pedidos/${pedido.id}`,
  ]
    .filter(Boolean)
    .join("\n");
  const { avisarSantiago } = await import("./avisos");
  await avisarSantiago(`${titulo} ${numeroPedido(pedido.id)} · ${pesos(Number(pedido.total))}`, texto);
}

// ---------- Compra a Distrimay ----------

/**
 * Los pedidos cuya mercadería todavía hay que comprar: pagados, o por transferencia / al recibir
 * (ya son ventas), y que no se marcaron como comprados. Con «Ya lo compré» salen de la lista.
 */
export async function pedidosPorComprar() {
  const sinComprar = await prisma.$queryRaw<{ id: number }[]>`
    SELECT "id" FROM "Order"
    WHERE "compradoAt" IS NULL
      AND ("estado" = 'PAGADO' OR ("estado" = 'PENDIENTE_PAGO' AND "medioPago" IN ('TRANSFERENCIA', 'AL_RECIBIR')))
  `;
  if (!sinComprar.length) return [];
  return prisma.order.findMany({ where: { id: { in: sinComprar.map((f) => f.id) } }, include: { items: true }, orderBy: { createdAt: "asc" } });
}

/** Marca como comprados: salen de la lista; los pagados pasan a «En compra al proveedor». */
export async function marcarComprados(ids: number[]): Promise<number> {
  if (!ids.length) return 0;
  const pedidos = await prisma.order.findMany({ where: { id: { in: ids } } });
  for (const p of pedidos) {
    await prisma.$executeRaw`UPDATE "Order" SET "compradoAt" = now() WHERE "id" = ${p.id}`;
    if (p.estado === "PAGADO") await prisma.order.update({ where: { id: p.id }, data: { estado: "EN_COMPRA" } });
    await prisma.orderEvent.create({ data: { orderId: p.id, estado: p.estado === "PAGADO" ? "EN_COMPRA" : p.estado, nota: "Mercadería comprada" } });
  }
  return pedidos.length;
}

/**
 * Cambia un producto del pedido por otro (porque el de Distrimay se quedó sin stock). El cliente
 * paga lo mismo: cambia lo que se compra y su costo, no el precio que ya aceptó.
 */
export async function reemplazarProducto(orderId: number, codigoViejo: string, codigoNuevo: string): Promise<string> {
  const nuevo = await prisma.product.findUnique({ where: { codigo: codigoNuevo } });
  if (!nuevo) throw new ErrorPedido(`No existe el código ${codigoNuevo}`);
  const items = await prisma.orderItem.findMany({ where: { orderId, codigo: codigoViejo } });
  if (!items.length) throw new ErrorPedido(`El pedido no tiene el código ${codigoViejo}`);
  await prisma.$transaction([
    prisma.orderItem.updateMany({ where: { orderId, codigo: codigoViejo }, data: { codigo: nuevo.codigo, producto: nuevo.producto, presentacion: nuevo.presentacion, costoUnitario: nuevo.costo } }),
    prisma.orderEvent.create({ data: { orderId, estado: (await prisma.order.findUniqueOrThrow({ where: { id: orderId } })).estado, nota: `Reemplazo: ${items[0].producto} (${codigoViejo}) → ${nuevo.producto} (${nuevo.codigo})` } }),
  ]);
  const todos = await prisma.orderItem.findMany({ where: { orderId } });
  await prisma.order.update({ where: { id: orderId }, data: { costoProductos: redondear2(todos.reduce((s, i) => s + Number(i.costoUnitario) * i.cantidad, 0)) } });
  return `${items[0].producto} → ${nuevo.producto}`;
}

/** La compra partida por proveedor: a quién se le compra cada renglón, con su total. */
export async function compraPorProveedor(items: Parameters<typeof listaDeCompra>[0]) {
  const { renglones } = listaDeCompra(items);
  const marcas = new Map(
    (await prisma.product.findMany({ where: { codigo: { in: renglones.map((r) => r.codigo) } }, select: { codigo: true, marca: true } })).map((p) => [p.codigo, p.marca]),
  );
  return ORDEN_PROVEEDORES.map((id) => {
    const suyos = renglones.filter((r) => proveedorDe({ producto: r.producto, marca: marcas.get(r.codigo), codigo: r.codigo }) === id);
    return { proveedor: PROVEEDORES[id], renglones: suyos, total: redondear2(suyos.reduce((s, r) => s + r.total, 0)) };
  }).filter((g) => g.renglones.length);
}

/**
 * 26/11 (María Ilda, AS-180): dijo «Te confirmo 2 tríos, uno para mí y otro para mi hijo», el bot contestó «Quedan 2 Tríos,
 * total $51.000» y el pedido siguió con uno: se le entregó uno solo. Lo que el cliente suma con el pedido ya tomado
 * (y todavía sin salir) entra al MISMO pedido: mismos ítems, total nuevo, sin envío extra (va en el mismo viaje).
 * Devuelve el total nuevo, o null si no se pudo (el pedido salió, se canceló o no hay nada que sumar).
 */
export async function sumarAOrden(orderId: number, lineas: { tipo: "producto" | "combo"; id: string; cantidad: number }[]): Promise<{ total: number; agregado: string } | null> {
  const o = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  // 27/11 (seguridad): a un pedido ya cobrado no se le suma nada solo (lo agregado saldría como pagado sin cobrarse).
  if (!o || !puedeSumarAOrden(o)) return null;
  const cfg = await leerConfig();
  const [cot, renglones] = await Promise.all([cotizarCarrito(lineas), expandirCarrito(lineas, cfg)]);
  if (!renglones.length || !cot.subtotal) return null;
  const parte = totales(cot.subtotal, 0, o.medioPago, cfg, 0, true, cot.subtotalTransferible);
  const subtotal = redondear2(Number(o.subtotal) + cot.subtotal);
  const descuento = redondear2(Number(o.descuento) + parte.descuento);
  const total = redondear2(Number(o.total) + parte.total);
  const costo = redondear2(Number(o.costoProductos) + renglones.reduce((s, r) => s + r.costoUnitario * r.cantidad, 0));
  const agregado = cot.lineas.map((l) => `${l.cantidad > 1 ? `${l.cantidad} × ` : ""}${l.nombre}`).join(", ");
  // 9/12 (Olga, AS-00257): si lo mismo se sumó hace un momento, es la charla re-explicándose: no se suma dos veces.
  const recientes = await prisma.orderEvent.findMany({ where: { orderId, fecha: { gte: new Date(Date.now() - 5 * 60_000) } }, select: { nota: true, fecha: true } });
  if (yaSumadoRecien(recientes, agregado)) return { total: Number(o.total), agregado };
  await prisma.order.update({
    where: { id: orderId },
    data: {
      subtotal, descuento, total, costoProductos: costo,
      notas: [o.notas, `Sumó por WhatsApp: ${agregado}`].filter(Boolean).join(" · ").slice(0, 500),
      items: { create: renglones.map(aItemDePedido) },
      eventos: { create: { estado: o.estado, nota: `Sumó por WhatsApp: ${agregado} (+${pesos(parte.total)}). Total nuevo ${pesos(total)}` } },
    },
  });
  const { avisarSantiago } = await import("./avisos");
  await avisarSantiago(`Pedido ${numeroPedido(orderId)} cambió`, `✏️ ${numeroPedido(orderId)} (${o.nombre}): sumó ${agregado}. Total nuevo ${pesos(total)}.`, { mail: false }).catch(() => false);
  return { total, agregado };
}

/**
 * 19/12 (Ana, AS-00328): el cliente CAMBIA lo que lleva («en vez de 3 Tríos, 2»). Los productos se arman de nuevo con
 * las líneas que quedan y el envío que ya se le cobró se mantiene. Solo a un pedido sin cobrar, como sumarAOrden.
 */
export async function reemplazarOrden(orderId: number, lineas: { tipo: "producto" | "combo"; id: string; cantidad: number }[]): Promise<{ total: number; agregado: string } | null> {
  const o = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o || !puedeSumarAOrden(o)) return null;
  const cfg = await leerConfig();
  const [cot, renglones] = await Promise.all([cotizarCarrito(lineas), expandirCarrito(lineas, cfg)]);
  if (!renglones.length || !cot.subtotal) return null;
  const t = totales(cot.subtotal, Number(o.envioCobrado), o.medioPago, cfg, 0, true, cot.subtotalTransferible);
  const agregado = cot.lineas.map((l) => `${l.cantidad > 1 ? `${l.cantidad} × ` : ""}${l.nombre}`).join(", ");
  const costo = redondear2(renglones.reduce((s, r) => s + r.costoUnitario * r.cantidad, 0));
  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { orderId } }),
    prisma.order.update({
      where: { id: orderId },
      data: {
        subtotal: cot.subtotal, descuento: t.descuento, total: t.total, costoProductos: costo,
        notas: [o.notas, `Cambió por WhatsApp: ahora lleva ${agregado}`].filter(Boolean).join(" · ").slice(0, 500),
        items: { create: renglones.map(aItemDePedido) },
        eventos: { create: { estado: o.estado, nota: `Cambió por WhatsApp: ahora lleva ${agregado}. Total nuevo ${pesos(t.total)} (antes ${pesos(Number(o.total))})` } },
      },
    }),
  ]);
  const { avisarSantiago } = await import("./avisos");
  await avisarSantiago(`Pedido ${numeroPedido(orderId)} cambió`, `✏️ ${numeroPedido(orderId)} (${o.nombre}): ahora lleva ${agregado}. Total nuevo ${pesos(t.total)}.`, { mail: false }).catch(() => false);
  return { total: t.total, agregado };
}

/** El Kit Regalo que ese teléfono ya tiene pedido y sin entregar (últimos 3 días), si hay. */
export async function kitAbierto(telefono: string): Promise<Order | null> {
  const fin = telefonoFin(telefono);
  const abiertos = await prisma.order.findMany({ where: { estado: { notIn: ["CANCELADO", "ENTREGADO"] }, createdAt: { gte: new Date(Date.now() - 3 * 86_400_000) }, items: { some: { codigo: "KIT-REGALO" } } }, orderBy: { id: "desc" }, take: 40 });
  return abiertos.find((o) => telefonoFin(o.telefono) === fin) ?? null;
}

/** 15/12: si ese teléfono ya compró el Kit Regalo (cualquier estado menos cancelado, últimos 60 días). */
export async function comproKit(telefono: string): Promise<boolean> {
  const fin = telefonoFin(telefono);
  const kits = await prisma.order.findMany({ where: { estado: { not: "CANCELADO" }, createdAt: { gte: new Date(Date.now() - 60 * 86_400_000) }, items: { some: { codigo: "KIT-REGALO" } } }, orderBy: { id: "desc" }, take: 200, select: { telefono: true } });
  return kits.some((o) => telefonoFin(o.telefono) === fin);
}

/**
 * 3/12 (campaña del Kit Regalo publicada): el kit no es un producto del catálogo (lleva balanza y packaging), así que el
 * pedido se crea acá, con un solo renglón y lo que hay que armar en las notas. Se paga al recibir, en Carlos Paz y zona
 * o en Córdoba (el kit no espera el viaje de martes y viernes: va el mismo día o al siguiente). Si la dirección nombra una localidad vecina con cargo, el envío es el de esa localidad.
 */
export async function crearPedidoKit(a: { telefono: string; nombre: string | null; direccion: string; zona: "vcp" | "cba"; caja: boolean; lugar?: string; elegido?: number | null }): Promise<{ pedido: Order; repetido: boolean }> {
  const { CODIGO_KIT, LUGAR_KIT, PESO_KIT_G, cuentasKitChat, entregaKit, notasKit } = await import("./kit-chat");
  // Doble toque o un mensaje repetido: si ya tiene un kit abierto de los últimos 3 días, es ese.
  const igual = await kitAbierto(a.telefono);
  if (igual) return { pedido: igual, repetido: true };
  // El envío de la localidad que ya se le cotizó en la charla o la que nombra la dirección (Tanti, Bialet…): el mayor.
  const c = cuentasKitChat({ zona: a.zona, caja: a.caja }, a.lugar ?? "");
  const envio = Math.max(c.envio, cuentasKitChat({ zona: a.zona, caja: a.caja }, a.direccion).envio);
  const charla = await prisma.$queryRaw<{ anuncioTitulo: string | null }[]>`SELECT "anuncioTitulo" FROM "WhatsappConversacion" WHERE "telefono" = ${a.telefono}`.catch(() => []);
  const pedido = await prisma.order.create({
    data: {
      token: randomBytes(18).toString("base64url"),
      medioPago: "AL_RECIBIR",
      nombre: (a.nombre ?? "").slice(0, 120) || "Cliente de WhatsApp",
      email: "",
      telefono: a.telefono,
      calle: a.direccion.slice(0, 160) || A_CONFIRMAR,
      ciudad: LUGAR_KIT[a.zona],
      provincia: "Córdoba",
      cp: "",
      notas: notasKit({ zona: a.zona, caja: a.caja }, Date.now(), a.elegido ?? null).slice(0, 900),
      subtotal: c.subtotal,
      descuento: 0,
      envioCobrado: envio,
      total: c.subtotal + envio,
      costoProductos: c.costo,
      costoEnvioReal: 0,
      comisionPago: 0,
      costoPackaging: 0,
      envioOpcionId: "propia",
      envioNombre: "Entrega propia",
      envioPlazo: entregaKit(a.zona, Date.now(), a.elegido ?? null).corta,
      envioOrigen: "propia",
      pesoTotalG: PESO_KIT_G,
      bultos: 1,
      items: { create: [{ codigo: CODIGO_KIT, producto: "Kit Regalo de Navidad", presentacion: a.caja ? "10 kg + balanza, en caja de regalo" : "10 kg + balanza", cantidad: 1, precioUnitario: c.subtotal, costoUnitario: c.costo }] },
      eventos: { create: { estado: "PENDIENTE_PAGO", nota: "Venta por WhatsApp · Kit Regalo · al recibir" } },
    },
  });
  await guardarOrigen(pedido.id, (charla[0]?.anuncioTitulo ? `whatsapp · anuncio: ${charla[0].anuncioTitulo}` : "whatsapp · kit regalo").slice(0, 200));
  await avisarVenta(pedido, "Nueva venta por WhatsApp · KIT REGALO").catch((e) => console.error("aviso de venta del kit", e));
  return { pedido, repetido: false };
}
