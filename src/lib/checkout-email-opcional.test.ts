// 8/12 (orden de Martín 6/12): en el checkout el email es opcional; solo Mercado Pago lo pide.
import { test } from "node:test";
import assert from "node:assert/strict";
import { emailObligatorio, validarCliente } from "./pedido-calculos";
import { datosCompletos } from "./embudo-checkout";

const ok = { nombre: "Ana Pérez", email: "", telefono: "3541 555555", calle: "San Martín 123", ciudad: "Villa Carlos Paz", provincia: "Córdoba", cp: "5152", notas: "" };

test("checkout: sin email el pedido es válido (nombre, WhatsApp y dirección)", () => {
  const c = validarCliente(ok);
  assert.equal(c.email, "");
  assert.equal(validarCliente({ ...ok, email: undefined }).email, "");
});

test("checkout: si escribe un email, tiene que ser válido", () => {
  assert.throws(() => validarCliente({ ...ok, email: "ana@" }), /email/);
  assert.equal(validarCliente({ ...ok, email: " Ana@Mail.com " }).email, "ana@mail.com");
});

test("checkout: el email solo es obligatorio con Mercado Pago", () => {
  assert.equal(emailObligatorio("MERCADOPAGO"), true);
  assert.equal(emailObligatorio("AL_RECIBIR"), false);
  assert.equal(emailObligatorio("TRANSFERENCIA"), false);
});

test("embudo: el paso «datos» se completa con nombre y WhatsApp, sin email", () => {
  assert.equal(datosCompletos("Ana Pérez", "", "3541 51-9630"), true);
  assert.equal(datosCompletos("Ana Pérez", "ana@mail", "3541519630"), false);
  assert.equal(datosCompletos("Ana Pérez", "", "1234"), false);
});
