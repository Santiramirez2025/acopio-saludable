// Experimento B (28/11): «pagás cuando te llega» en el checkout web, solo con reparto propio.
import { test } from "node:test";
import assert from "node:assert/strict";
import { AL_RECIBIR_MAX_ABIERTOS_POR_TEL, envioQueSeCobra, ErrorPedido, medioPagoWeb } from "./pedido-calculos";

test("al recibir vale con reparto propio", () => {
  assert.equal(medioPagoWeb("AL_RECIBIR", "propia", true), "AL_RECIBIR");
  assert.equal(medioPagoWeb("AL_RECIBIR", "propia", false), "AL_RECIBIR");
});

test("al recibir por correo se rechaza en el servidor", () => {
  assert.throws(() => medioPagoWeb("AL_RECIBIR", "domicilio", true), ErrorPedido);
  assert.throws(() => medioPagoWeb("AL_RECIBIR", "sucursal", true), ErrorPedido);
  assert.throws(() => medioPagoWeb("AL_RECIBIR", undefined, true), ErrorPedido);
});

test("los otros medios siguen igual", () => {
  assert.equal(medioPagoWeb("MERCADOPAGO", "domicilio", true), "MERCADOPAGO");
  assert.equal(medioPagoWeb("TRANSFERENCIA", "domicilio", false), "TRANSFERENCIA");
  assert.throws(() => medioPagoWeb("MERCADOPAGO", "propia", false), ErrorPedido);
  assert.throws(() => medioPagoWeb("EFECTIVO", "propia", true), ErrorPedido);
  assert.throws(() => medioPagoWeb(undefined, "propia", true), ErrorPedido);
});

test("al recibir paga el envío propio fijo, sin comisión de tarjeta", () => {
  assert.equal(envioQueSeCobra(3_000, "AL_RECIBIR", 8, true), 3_000);
  assert.equal(envioQueSeCobra(9_000, "AL_RECIBIR", 8, true), 9_000);
});

test("tope de pedidos al recibir por teléfono", () => {
  assert.equal(AL_RECIBIR_MAX_ABIERTOS_POR_TEL, 2);
});
