import { test } from "node:test";
import assert from "node:assert/strict";
import { esperaRafagaMs } from "./espera-rafaga";

test("saludo solo espera más", () => {
  assert.equal(esperaRafagaMs("Hola"), 15000);
  assert.equal(esperaRafagaMs("Buenas tardes!"), 15000);
  assert.equal(esperaRafagaMs("Hola, buen día"), 15000);
});
test("mensaje cortado espera más", () => {
  assert.equal(esperaRafagaMs("Quería saber el precio del kit y"), 15000);
  assert.equal(esperaRafagaMs("te paso la dirección:"), 15000);
});
test("corto sin pregunta espera intermedio", () => {
  assert.equal(esperaRafagaMs("vi el anuncio"), 11000);
});
test("pregunta completa espera poco", () => {
  assert.equal(esperaRafagaMs("¿Cuánto sale el kit?"), 7000);
  assert.equal(esperaRafagaMs("Hola, quiero saber cuánto sale el envío a Bialet Massé por favor"), 7000);
});
