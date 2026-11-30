import { test } from "node:test";
import assert from "node:assert/strict";
import { textoTrioGrafica, zonaDeLoDicho, textoPromoGrafica } from "./grafica-texto";

const REEMPLAZO = "esta semana va con 1 kg de granola en lugar de los dátiles, mismo precio";

test("sin dátiles, el Trío se ofrece con granola y no nombra los dátiles como incluidos", () => {
  const t = textoTrioGrafica("Ana", { tipo: "propia" }, REEMPLAZO);
  assert.match(t, /granola/);
  assert.doesNotMatch(t, /1 de dátiles/);
  assert.match(t, /\$24\.000/);
});

test("con dátiles, vuelve el texto de siempre", () => {
  assert.match(textoTrioGrafica("", { tipo: "propia" }, undefined), /1 de dátiles y 1 de pasas/);
});

test("de otra provincia: correo, sin «Carlos Paz» ni pago al recibir", () => {
  const z = zonaDeLoDicho("hola | soy de Paraná, Entre Ríos | cuánto sale?");
  assert.equal(z?.tipo, "correo");
  const t = textoTrioGrafica("Silvia", z, REEMPLAZO);
  assert.doesNotMatch(t, /Carlos Paz|cuando te llega/);
  assert.match(t, /correo/);
});

test("Córdoba Capital va en el viaje", () => {
  assert.match(textoTrioGrafica("", zonaDeLoDicho("vivo en nueva cordoba"), REEMPLAZO), /viaje/);
});

test("Tanti es zona propia: pago al recibir", () => {
  assert.match(textoTrioGrafica("", zonaDeLoDicho("precio? | estoy en Tanti"), REEMPLAZO), /cuando te llega/);
});

test("sin zona conocida no promete Carlos Paz ni al recibir: pregunta la ciudad", () => {
  const t = textoTrioGrafica("", zonaDeLoDicho("precio por kilo?"), REEMPLAZO);
  assert.doesNotMatch(t, /Carlos Paz|cuando te llega/);
  assert.match(t, /de qué ciudad sos/);
  assert.doesNotMatch(textoPromoGrafica("", "Navidad dulce", null), /Carlos Paz|cuando te llega/);
});
