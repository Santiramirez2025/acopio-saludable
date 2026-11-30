import { test } from "node:test";
import assert from "node:assert/strict";
import { pagosParaConciliar, type PagoMp } from "./mercadopago";
import { decisionPagoMp } from "./pedido-calculos";

const pago = (p: Partial<PagoMp>): PagoMp => ({ id: 1, status: "approved", external_reference: "tokenABC123", transaction_amount: 24000, currency_id: "ARS", ...p });

test("conciliación: solo pagos aprobados del mismo pedido", () => {
  const r = pagosParaConciliar([pago({ id: 1 }), pago({ id: 2, status: "pending" }), pago({ id: 3, external_reference: "otroToken999" }), pago({ id: 4, status: "rejected" })], "tokenABC123");
  assert.deepEqual(r.map((p) => p.id), [1]);
});

test("conciliación: respuesta vacía o rara no confirma nada", () => {
  assert.deepEqual(pagosParaConciliar(undefined, "tokenABC123"), []);
  assert.deepEqual(pagosParaConciliar(null, "tokenABC123"), []);
  assert.deepEqual(pagosParaConciliar([pago({})], ""), []);
});

test("conciliación: el pago encontrado pasa por la misma validación que el webhook", () => {
  const pedido = { medioPago: "MERCADOPAGO" as const, estado: "PENDIENTE_PAGO" as const, total: 24000, pagadoAt: null };
  assert.equal(decisionPagoMp(pago({}), pedido), "confirmar");
  assert.equal(decisionPagoMp(pago({ transaction_amount: 100 }), pedido), "ignorar"); // monto menor
  assert.equal(decisionPagoMp(pago({ currency_id: "USD" }), pedido), "ignorar");
  assert.equal(decisionPagoMp(pago({}), { ...pedido, pagadoAt: new Date() }), "ignorar"); // ya pagado: no se confirma dos veces
});
