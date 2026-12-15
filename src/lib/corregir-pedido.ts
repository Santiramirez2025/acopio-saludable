// 15/12 (Santiago, tras cruzar 300 chats con los pedidos): 5 pedidos sin entregar quedaron distintos de lo que se
// acordó por WhatsApp (una nuez de más, granola en vez de dátiles, envío por correo cobrado como Carlos Paz, forma de
// pago al revés) y el panel no dejaba corregirlos: solo cambiaba estado y notas. Esto arma la corrección completa
// (renglones, envío, total, forma de pago, dirección y día de entrega) sin tocar la base, para probarla sola.
// Corregir un pedido NUNCA le escribe al cliente: ni WhatsApp ni email.
import { redondear2 } from "./precios";

export type MedioCorregible = "TRANSFERENCIA" | "AL_RECIBIR";

export type PedidoParaCorregir = {
  estado: string;
  pagadoAt: Date | null;
  medioPago: string;
  subtotal: number;
  descuento: number;
  envioCobrado: number;
  total: number;
  costoProductos: number;
  calle: string;
  ciudad: string;
  provincia: string;
  notas: string | null;
  items: { id: number; codigo: string; producto: string; presentacion: string; cantidad: number; precioUnitario: number; costoUnitario: number }[];
};

export type RenglonNuevo = { codigo: string; producto: string; presentacion: string; cantidad: number; precioUnitario: number; costoUnitario: number };

export type Correccion = {
  /** id del renglón → cantidad nueva (0 lo saca). */
  cantidades?: Record<number, number>;
  /** id del renglón → precio unitario nuevo. */
  precios?: Record<number, number>;
  agregar?: RenglonNuevo[];
  envioCobrado?: number;
  /** Total final acordado. Sin total, se recalcula: productos − descuento + envío. */
  total?: number;
  medioPago?: MedioCorregible;
  calle?: string;
  ciudad?: string;
  provincia?: string;
  /** Día y horario de entrega: va como «Horario: …» en las notas, que es lo que lee la hoja de reparto. */
  entrega?: string;
  motivo: string;
};

export type PlanCorreccion = {
  borrar: number[];
  actualizar: { id: number; cantidad: number; precioUnitario: number }[];
  crear: RenglonNuevo[];
  data: {
    subtotal?: number;
    descuento?: number;
    envioCobrado?: number;
    total?: number;
    costoProductos?: number;
    medioPago?: MedioCorregible;
    calle?: string;
    ciudad?: string;
    provincia?: string;
    notas?: string;
  };
  /** Lo que queda en el historial del pedido. */
  nota: string;
  cambios: string[];
};

const p$ = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;

/** Pone (o reemplaza) el «Horario: …» de las notas, que la hoja de reparto usa para saber qué día va. */
export function notasConHorario(notas: string | null, entrega: string): string {
  const partes = (notas ?? "").split(" · ").map((x) => x.trim()).filter(Boolean).filter((x) => !/^horario:/i.test(x));
  return [`Horario: ${entrega.trim()}`, ...partes].join(" · ").slice(0, 1000);
}

function horarioDe(notas: string | null): string {
  return (notas ?? "").split(" · ").map((x) => x.trim()).find((x) => /^horario:/i.test(x))?.replace(/^horario:\s*/i, "") ?? "";
}

export function planCorreccion(p: PedidoParaCorregir, c: Correccion): { ok: true; plan: PlanCorreccion } | { ok: false; error: string } {
  if (p.estado === "ENTREGADO" || p.estado === "CANCELADO") return { ok: false, error: "Solo se corrigen pedidos sin entregar ni cancelar" };
  const motivo = (c.motivo ?? "").trim();
  if (!motivo) return { ok: false, error: "Falta el motivo (qué se acordó y dónde)" };

  const cambios: string[] = [];
  const borrar: number[] = [];
  const actualizar: PlanCorreccion["actualizar"] = [];
  const quedan: { cantidad: number; precioUnitario: number; costoUnitario: number }[] = [];

  for (const it of p.items) {
    const cantRaw = c.cantidades?.[it.id];
    const precioRaw = c.precios?.[it.id];
    const cantidad = cantRaw === undefined ? it.cantidad : Math.round(Number(cantRaw));
    const precio = precioRaw === undefined ? it.precioUnitario : redondear2(Number(precioRaw));
    if (!Number.isFinite(cantidad) || cantidad < 0 || cantidad > 999) return { ok: false, error: `Cantidad inválida para ${it.producto}` };
    if (!Number.isFinite(precio) || precio <= 0) return { ok: false, error: `Precio inválido para ${it.producto}` };
    if (cantidad === 0) {
      borrar.push(it.id);
      cambios.push(`sale ${it.cantidad}× ${it.producto}`);
      continue;
    }
    if (cantidad !== it.cantidad || precio !== it.precioUnitario) {
      actualizar.push({ id: it.id, cantidad, precioUnitario: precio });
      cambios.push(`${it.producto}: ${it.cantidad}× ${p$(it.precioUnitario)} → ${cantidad}× ${p$(precio)}`);
    }
    quedan.push({ cantidad, precioUnitario: precio, costoUnitario: it.costoUnitario });
  }

  const crear: RenglonNuevo[] = [];
  for (const n of c.agregar ?? []) {
    const cantidad = Math.round(Number(n.cantidad));
    const precio = redondear2(Number(n.precioUnitario));
    if (!n.producto?.trim()) return { ok: false, error: "Falta el producto a agregar" };
    if (!Number.isFinite(cantidad) || cantidad < 1 || cantidad > 999) return { ok: false, error: `Cantidad inválida para ${n.producto}` };
    if (!Number.isFinite(precio) || precio <= 0) return { ok: false, error: `Precio inválido para ${n.producto}` };
    const r = { ...n, producto: n.producto.trim().slice(0, 120), presentacion: (n.presentacion ?? "").slice(0, 60), cantidad, precioUnitario: precio, costoUnitario: redondear2(Number(n.costoUnitario) || 0) };
    crear.push(r);
    quedan.push(r);
    cambios.push(`entra ${cantidad}× ${r.producto} ${p$(precio * cantidad)}`);
  }
  if (!quedan.length) return { ok: false, error: "El pedido no puede quedar sin productos: si no va, cancelalo" };

  const tocaRenglones = borrar.length + actualizar.length + crear.length > 0;
  const envio = c.envioCobrado === undefined ? p.envioCobrado : redondear2(Number(c.envioCobrado));
  if (!Number.isFinite(envio) || envio < 0 || envio > 100_000) return { ok: false, error: "Envío inválido" };
  const tocaEnvio = envio !== p.envioCobrado;
  if (tocaEnvio) cambios.push(`envío ${p$(p.envioCobrado)} → ${p$(envio)}`);

  const subtotal = redondear2(quedan.reduce((s, r) => s + r.precioUnitario * r.cantidad, 0));
  let total = p.total;
  let descuento = p.descuento;
  if (c.total !== undefined) {
    total = redondear2(Number(c.total));
    if (!Number.isFinite(total) || total <= 0) return { ok: false, error: "Total inválido" };
    descuento = redondear2(subtotal + envio - total);
  } else if (tocaRenglones || tocaEnvio) {
    total = redondear2(subtotal - descuento + envio);
    if (total <= 0) return { ok: false, error: "El total quedaría en cero o menos" };
  }
  const tocaTotal = total !== p.total;
  if (tocaTotal) cambios.push(`total ${p$(p.total)} → ${p$(total)}`);

  const medio = c.medioPago && c.medioPago !== p.medioPago ? c.medioPago : undefined;
  if (c.medioPago && c.medioPago !== "TRANSFERENCIA" && c.medioPago !== "AL_RECIBIR") return { ok: false, error: "Forma de pago: TRANSFERENCIA o AL_RECIBIR" };
  if (medio) cambios.push(`pago ${p.medioPago === "AL_RECIBIR" ? "al recibir" : p.medioPago.toLowerCase()} → ${medio === "AL_RECIBIR" ? "al recibir" : "transferencia"}`);

  // Lo que mueve plata no se toca en un pedido ya cobrado: el pago registrado quedaría distinto del pedido.
  if (p.pagadoAt && (tocaRenglones || tocaEnvio || tocaTotal || medio)) return { ok: false, error: "El pedido ya está cobrado: montos, productos y forma de pago no se cambian" };

  const data: PlanCorreccion["data"] = {};
  if (tocaRenglones || tocaEnvio || tocaTotal) {
    data.subtotal = subtotal;
    data.descuento = descuento;
    data.envioCobrado = envio;
    data.total = total;
  }
  if (tocaRenglones) data.costoProductos = redondear2(quedan.reduce((s, r) => s + r.costoUnitario * r.cantidad, 0));
  if (medio) data.medioPago = medio;

  for (const campo of ["calle", "ciudad", "provincia"] as const) {
    const v = c[campo]?.trim();
    if (v && v !== p[campo]) {
      data[campo] = v.slice(0, campo === "calle" ? 160 : 80);
      cambios.push(`${campo} «${p[campo]}» → «${data[campo]}»`);
    }
  }
  const entrega = c.entrega?.trim();
  if (entrega && entrega !== horarioDe(p.notas)) {
    data.notas = notasConHorario(p.notas, entrega.slice(0, 120));
    cambios.push(`entrega: ${entrega.slice(0, 120)}`);
  }

  if (!cambios.length) return { ok: false, error: "Nada para cambiar: todo está igual que en el pedido" };
  const nota = `Corregido: ${cambios.join("; ")}. Motivo: ${motivo.slice(0, 300)}`.slice(0, 1000);
  return { ok: true, plan: { borrar, actualizar, crear, data, nota, cambios } };
}
