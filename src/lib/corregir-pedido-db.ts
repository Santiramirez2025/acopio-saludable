// Aplica en la base la corrección que arma planCorreccion (corregir-pedido.ts). La usan el formulario
// «Corregir pedido» del panel y POST /api/admin/pedidos/corregir (agentes con la clave).
// No le escribe al cliente: ni WhatsApp ni email, y no cambia el estado del pedido.
import { prisma } from "./prisma";
import { leerConfig } from "./config";
import { precioVenta } from "./precios";
import { alRecibirBloqueo } from "./cobro-permiso";
import { zonaDeLugar } from "./envio-zona";
import { planCorreccion, type Correccion, type RenglonNuevo } from "./corregir-pedido";

export type AgregarEntrada = { codigo?: string; producto?: string; presentacion?: string; cantidad: number; precio?: number; costo?: number };

export type EntradaCorreccion = Omit<Correccion, "agregar"> & { agregar?: AgregarEntrada[] };

export class ErrorCorreccion extends Error {}

/** Un producto del catálogo por su código, con el precio de venta de hoy; o un renglón a mano (producto + precio). */
async function renglonesNuevos(entradas: AgregarEntrada[]): Promise<RenglonNuevo[]> {
  if (!entradas.length) return [];
  const cfg = await leerConfig();
  const out: RenglonNuevo[] = [];
  for (const e of entradas) {
    const codigo = e.codigo?.trim();
    if (codigo) {
      const p = await prisma.product.findUnique({ where: { codigo } });
      if (!p) throw new ErrorCorreccion(`No existe el código ${codigo}`);
      out.push({
        codigo: p.codigo,
        producto: p.producto,
        presentacion: p.presentacion,
        cantidad: e.cantidad,
        precioUnitario: e.precio && e.precio > 0 ? e.precio : precioVenta(Number(p.precioPublico), cfg.recargoPrecioPct),
        costoUnitario: Number(p.costo),
      });
    } else {
      out.push({ codigo: "MANUAL", producto: e.producto ?? "", presentacion: e.presentacion ?? "", cantidad: e.cantidad, precioUnitario: Number(e.precio) || 0, costoUnitario: Number(e.costo) || 0 });
    }
  }
  return out;
}

/**
 * Corrige un pedido sin entregar. `sesion` = lo hace Santiago con su sesión del panel; con la clave de agentes,
 * pasar a cobrar al recibir sigue la misma regla que /pedidos/entrega (solo en zona de reparto propio).
 */
export async function corregirPedido(id: number, entrada: EntradaCorreccion, quien: { sesion: boolean }): Promise<{ total: number; nota: string }> {
  const o = await prisma.order.findUnique({ where: { id }, include: { items: { orderBy: { id: "asc" } } } });
  if (!o) throw new ErrorCorreccion("No existe ese pedido");
  const agregar = await renglonesNuevos(entrada.agregar ?? []);
  const r = planCorreccion(
    {
      estado: o.estado,
      pagadoAt: o.pagadoAt,
      medioPago: o.medioPago,
      subtotal: Number(o.subtotal),
      descuento: Number(o.descuento),
      envioCobrado: Number(o.envioCobrado),
      total: Number(o.total),
      costoProductos: Number(o.costoProductos),
      calle: o.calle,
      ciudad: o.ciudad,
      provincia: o.provincia,
      notas: o.notas,
      items: o.items.map((i) => ({ id: i.id, codigo: i.codigo, producto: i.producto, presentacion: i.presentacion, cantidad: i.cantidad, precioUnitario: Number(i.precioUnitario), costoUnitario: Number(i.costoUnitario) })),
    },
    { ...entrada, agregar },
  );
  if (!r.ok) throw new ErrorCorreccion(r.error);
  const { plan } = r;
  if (plan.data.medioPago === "AL_RECIBIR" && !quien.sesion) {
    const ciudad = plan.data.ciudad ?? o.ciudad;
    const motivo = alRecibirBloqueo({ estado: o.estado, medioPago: o.medioPago, pagado: !!o.pagadoAt }, zonaDeLugar(ciudad, plan.data.provincia ?? o.provincia)?.tipo ?? null);
    if (motivo) throw new ErrorCorreccion(`No se pasa a cobrar al entregar: ${motivo}`);
  }
  await prisma.$transaction([
    ...plan.borrar.map((itemId) => prisma.orderItem.delete({ where: { id: itemId } })),
    ...plan.actualizar.map((u) => prisma.orderItem.update({ where: { id: u.id }, data: { cantidad: u.cantidad, precioUnitario: u.precioUnitario } })),
    ...plan.crear.map((n) => prisma.orderItem.create({ data: { orderId: id, ...n } })),
    prisma.order.update({ where: { id }, data: plan.data }),
    prisma.orderEvent.create({ data: { orderId: id, estado: o.estado, nota: `${plan.nota} (${quien.sesion ? "Santiago" : "agente"})` } }),
  ]);
  return { total: plan.data.total ?? Number(o.total), nota: plan.nota };
}
