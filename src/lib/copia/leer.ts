// Lee de la base todo lo que va a la copia. Solo lectura.
import { prisma } from "@/lib/prisma";
import { leerConfig } from "@/lib/config";
import { precioVenta } from "@/lib/precios";
import { combosTienda, estaPublicado } from "@/lib/tienda";
import type { DatosCopia } from "./armar";

const TANDA = 5000;

/** Trae una tabla por tandas, así una base grande no entra entera en una sola respuesta. */
export async function porTandas<T, C>(traer: (desde: C | undefined) => Promise<T[]>, cursor: (x: T) => C): Promise<T[]> {
  const todo: T[] = [];
  for (let desde: C | undefined; ; ) {
    const t = await traer(desde);
    for (const x of t) todo.push(x);
    if (t.length < TANDA) return todo;
    desde = cursor(t[t.length - 1]);
  }
}

export async function leerCopia(): Promise<{ datos: DatosCopia; crudo: unknown }> {
  const fecha = new Date();
  const cfg = await leerConfig();
  const pedidos = await porTandas((c: number | undefined) => prisma.order.findMany({ include: { items: true, eventos: true }, orderBy: { id: "asc" }, take: TANDA, where: c === undefined ? {} : { id: { gt: c } } }), (o) => o.id);
  const charlas = await porTandas((c: string | undefined) => prisma.whatsappConversacion.findMany({ orderBy: { telefono: "asc" }, take: TANDA, where: c === undefined ? {} : { telefono: { gt: c } } }), (w) => w.telefono);
  const mensajes = await porTandas((c: string | undefined) => prisma.whatsappMensaje.findMany({ orderBy: { id: "asc" }, take: TANDA, where: c === undefined ? {} : { id: { gt: c } } }), (m) => m.id);
  const productos = await prisma.product.findMany({ orderBy: [{ producto: "asc" }, { precioPublico: "asc" }] });
  const combos = await prisma.combo.findMany({ include: { items: true }, orderBy: { id: "asc" } });
  const enVenta = (await combosTienda()).filter((c) => c.disponible);
  // De la configuración va todo menos la clave de sincronización; el usuario y la contraseña del panel no se copian.
  const setting = await prisma.setting.findUnique({ where: { id: 1 }, omit: { syncTokenHash: true } });
  const datos: DatosCopia = {
    fecha,
    pedidos: pedidos.map((o) => ({ ...o, total: Number(o.total), envioCobrado: Number(o.envioCobrado), items: o.items.map((i) => ({ ...i, precioUnitario: Number(i.precioUnitario) })) })),
    charlas,
    mensajes,
    precios: [
      ...enVenta.map((c) => ({ codigo: "COMBO", producto: c.nombre, presentacion: "", precio: c.precio, enVenta: true })),
      ...productos.map((p) => ({ codigo: p.codigo, producto: p.producto, presentacion: p.presentacion, precio: precioVenta(Number(p.precioPublico), cfg.recargoPrecioPct), enVenta: estaPublicado(p, cfg.margenMinimoPct) })),
    ],
  };
  return { datos, crudo: { version: 1, fecha, Order: pedidos, WhatsappConversacion: charlas, WhatsappMensaje: mensajes, Product: productos, Combo: combos, Setting: setting } };
}
