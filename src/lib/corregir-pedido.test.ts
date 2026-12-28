// 15/12: corregir un pedido sin entregar desde el panel o los agentes (los 5 pedidos que no coincidían con su chat).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { notasConHorario, planCorreccion, type PedidoParaCorregir } from "./corregir-pedido";

const base = (o: Partial<PedidoParaCorregir> = {}): PedidoParaCorregir => ({
  estado: "PENDIENTE_PAGO",
  pagadoAt: null,
  medioPago: "AL_RECIBIR",
  subtotal: 68_500,
  descuento: 0,
  envioCobrado: 10_900,
  total: 79_400,
  costoProductos: 50_000,
  calle: "A confirmar",
  ciudad: "Córdoba Capital",
  provincia: "Córdoba",
  notas: "Horario: lunes 14/12 desde el mediodía · Venta por WhatsApp",
  items: [
    { id: 1, codigo: "ALACENA", producto: "Alacena", presentacion: "", cantidad: 1, precioUnitario: 44_000, costoUnitario: 32_000 },
    { id: 2, codigo: "TG-NUEZ", producto: "Nuez", presentacion: "1 kg", cantidad: 1, precioUnitario: 24_500, costoUnitario: 18_000 },
  ],
  ...o,
});

test("sacar un renglón recalcula subtotal, costo y total (Cristina, AS-279)", () => {
  const r = planCorreccion(base(), { cantidades: { 2: 0 }, motivo: "la nuez se cambió por la Alacena" });
  assert.ok(r.ok);
  assert.deepEqual(r.plan.borrar, [2]);
  assert.equal(r.plan.data.subtotal, 44_000);
  assert.equal(r.plan.data.costoProductos, 32_000);
  assert.equal(r.plan.data.total, 54_900);
  assert.match(r.plan.nota, /sale 1× Nuez/);
  assert.match(r.plan.nota, /Motivo: la nuez/);
});

test("un total acordado se respeta y la diferencia queda como descuento", () => {
  const r = planCorreccion(base(), { cantidades: { 2: 0 }, envioCobrado: 6_000, total: 33_000, motivo: "lo acordado con Nico" });
  assert.ok(r.ok);
  assert.equal(r.plan.data.total, 33_000);
  assert.equal(r.plan.data.envioCobrado, 6_000);
  assert.equal(r.plan.data.descuento, 44_000 + 6_000 - 33_000);
});

test("agregar un producto suma al total y al costo (granola en vez de dátiles, AS-280)", () => {
  const r = planCorreccion(base(), {
    cantidades: { 2: 0 },
    agregar: [{ codigo: "LG-GRANOLA", producto: "Granola", presentacion: "1 kg", cantidad: 1, precioUnitario: 9_000, costoUnitario: 6_000 }],
    motivo: "pidió granola",
  });
  assert.ok(r.ok);
  assert.equal(r.plan.crear.length, 1);
  assert.equal(r.plan.data.subtotal, 53_000);
  assert.equal(r.plan.data.costoProductos, 38_000);
  assert.equal(r.plan.data.total, 63_900);
});

test("ciudad, envío y forma de pago (Norma por correo, AS-282)", () => {
  const r = planCorreccion(base(), { ciudad: "Monte Grande", provincia: "Buenos Aires", envioCobrado: 15_500, medioPago: "TRANSFERENCIA", motivo: "va por correo" });
  assert.ok(r.ok);
  assert.equal(r.plan.data.ciudad, "Monte Grande");
  assert.equal(r.plan.data.provincia, "Buenos Aires");
  assert.equal(r.plan.data.medioPago, "TRANSFERENCIA");
  assert.equal(r.plan.data.total, 68_500 + 15_500);
});

test("el día de entrega reemplaza el Horario de las notas, que es lo que lee la hoja de reparto", () => {
  const r = planCorreccion(base(), { entrega: "martes 15/12 desde el mediodía", motivo: "no salió el lunes" });
  assert.ok(r.ok);
  assert.equal(r.plan.data.notas, "Horario: martes 15/12 desde el mediodía · Venta por WhatsApp");
  assert.equal(r.plan.data.total, undefined, "cambiar el día no toca la plata");
  assert.equal(notasConHorario(null, "jueves"), "Horario: jueves");
});

test("lo que queda igual no es una corrección", () => {
  const p = base();
  const r = planCorreccion(p, { cantidades: { 1: 1, 2: 1 }, precios: { 1: 44_000 }, envioCobrado: 10_900, ciudad: p.ciudad, entrega: "lunes 14/12 desde el mediodía", medioPago: "AL_RECIBIR", motivo: "nada" });
  assert.equal(r.ok, false);
});

test("pide motivo y no toca pedidos entregados, cancelados ni montos ya cobrados", () => {
  assert.equal(planCorreccion(base(), { cantidades: { 2: 0 }, motivo: " " }).ok, false);
  assert.equal(planCorreccion(base({ estado: "ENTREGADO" }), { cantidades: { 2: 0 }, motivo: "x" }).ok, false);
  assert.equal(planCorreccion(base({ estado: "CANCELADO" }), { entrega: "martes", motivo: "x" }).ok, false);
  const cobrado = base({ pagadoAt: new Date() });
  assert.equal(planCorreccion(cobrado, { total: 50_000, motivo: "x" }).ok, false);
  assert.equal(planCorreccion(cobrado, { medioPago: "TRANSFERENCIA", motivo: "x" }).ok, false);
  assert.ok(planCorreccion(cobrado, { calle: "San Martín 123", motivo: "pasó la dirección" }).ok, "la dirección sí se corrige aunque esté cobrado");
});

test("no deja un pedido sin productos ni con valores inválidos", () => {
  assert.equal(planCorreccion(base(), { cantidades: { 1: 0, 2: 0 }, motivo: "x" }).ok, false);
  assert.equal(planCorreccion(base(), { precios: { 1: 0 }, motivo: "x" }).ok, false);
  assert.equal(planCorreccion(base(), { total: -5, motivo: "x" }).ok, false);
  assert.equal(planCorreccion(base(), { envioCobrado: -1, motivo: "x" }).ok, false);
});

test("corregir un pedido nunca le escribe al cliente ni cambia su estado", () => {
  for (const f of ["src/lib/corregir-pedido.ts", "src/lib/corregir-pedido-db.ts", "src/app/api/admin/pedidos/corregir/route.ts"]) {
    const src = readFileSync(f, "utf8");
    assert.doesNotMatch(src, /import[^;]*\b(responder\w*|enviar\w*|avisar\w*|mandar\w*|aplicarEstadoPedido)\b/, `${f} importa algo que escribe al cliente o cambia el estado`);
    assert.doesNotMatch(src, /from ["'][^"']*(whatsapp|atencion|aviso|email|pedido-estado)[^"']*["']/, `${f} importa un módulo de mensajes`);
  }
});
