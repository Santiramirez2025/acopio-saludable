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

import { fotosOportunas } from "./galeria";
test("8/12 (Nina): en la charla del Kit no sale la foto de la bolsa kraft", () => {
  const historial = [
    { de: "acopio" as const, texto: "Kit Regalo: $ 99.000 Envío a Córdoba: $ 10.900 Total: $ 109.900" },
    { de: "yo" as const, texto: "Con caja +$ 5.000" },
  ];
  const f = fotosOportunas({ entrante: "Rio primero 1467 barrio Altamira, ¿dónde entregan?", respuesta: "Te llevamos el Kit", historial });
  assert.ok(!f.some((x) => /bolsa kraft/i.test(x.pie)), JSON.stringify(f));
});

import { textoDeRafaga } from "./espera-rafaga";
test("8/12 (Nina): la dirección y el nombre en dos mensajes van juntos", () => {
  const h = [
    { de: "acopio" as const, texto: "Pasame en un mensaje nombre y apellido, calle y número y barrio" },
    { de: "yo" as const, texto: "Rio primero 1467 barrio Altamira" },
    { de: "yo" as const, texto: "Gallo Maria de los Angeles" },
  ];
  assert.equal(textoDeRafaga(h, "Gallo Maria de los Angeles"), "Rio primero 1467 barrio Altamira\nGallo Maria de los Angeles");
  assert.equal(textoDeRafaga(h.slice(0, 2), "Rio primero 1467 barrio Altamira"), "Rio primero 1467 barrio Altamira");
});
