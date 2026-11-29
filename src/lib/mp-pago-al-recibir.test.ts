// 29/11 (Rodri): un pedido «al recibir» pagado con tarjeta desde su página tiene que quedar registrado,
// si no el repartidor lo vuelve a cobrar en la puerta.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decisionPagoMp } from "./pedido-calculos";

const ok = { status: "approved", transaction_amount: 24_000, currency_id: "ARS" };
const pedido = (o: Partial<Parameters<typeof decisionPagoMp>[1] & object> = {}) => ({ medioPago: "AL_RECIBIR" as const, estado: "PENDIENTE_PAGO" as const, total: 24_000, pagadoAt: null, ...o });

test("al recibir pagado por Mercado Pago se confirma (antes se ignoraba)", () => {
  assert.equal(decisionPagoMp(ok, pedido()), "confirmar");
  assert.equal(decisionPagoMp(ok, pedido({ medioPago: "MERCADOPAGO" })), "confirmar");
});

test("pagado con el pedido ya en camino: se registra sin cambiar el estado", () => {
  assert.equal(decisionPagoMp(ok, pedido({ estado: "ENVIADO" })), "registrar");
  assert.equal(decisionPagoMp(ok, pedido({ estado: "PAGADO" as never })), "registrar");
});

test("pago sobre un pedido cancelado: aviso para devolver, no se confirma", () => {
  assert.equal(decisionPagoMp(ok, pedido({ estado: "CANCELADO" })), "avisar-cancelado");
});

test("repetidos, montos, moneda y transferencias", () => {
  assert.equal(decisionPagoMp(ok, pedido({ pagadoAt: new Date() })), "ignorar"); // aviso repetido: idempotente
  assert.equal(decisionPagoMp({ ...ok, transaction_amount: 23_000 }, pedido()), "ignorar");
  assert.equal(decisionPagoMp({ ...ok, currency_id: "USD" }, pedido()), "ignorar");
  assert.equal(decisionPagoMp({ ...ok, status: "pending" }, pedido()), "ignorar");
  assert.equal(decisionPagoMp({ ...ok, status: "in_process" }, pedido()), "ignorar");
  assert.equal(decisionPagoMp(ok, pedido({ medioPago: "TRANSFERENCIA" })), "ignorar");
  assert.equal(decisionPagoMp(ok, null), "ignorar");
});

test("la página del pedido consulta el pago al volver de Mercado Pago también para «al recibir»", () => {
  const pagina = readFileSync(new URL("../app/(tienda)/pedido/[token]/page.tsx", import.meta.url), "utf8");
  assert.match(pagina, /pedido\.medioPago === "MERCADOPAGO" \|\| pedido\.medioPago === "AL_RECIBIR"\) && sp\.payment_id/);
  const lib = readFileSync(new URL("./pedidos.ts", import.meta.url), "utf8");
  assert.match(lib, /decisionPagoMp\(pago/);
});
