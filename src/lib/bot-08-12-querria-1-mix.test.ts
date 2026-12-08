import { test } from "node:test";
import assert from "node:assert/strict";
import { tieneDireccion } from "./whatsapp-interactivo";

test("8/12 (AS-00240): «Querría 1 Mix de $11.500» es una cantidad, no un domicilio", () => {
  assert.equal(tieneDireccion("Noooo.!!!! Esa cantidad no!!! Querría 1 Mix de $ 11.500.-  Mas el envío!  Si se puede, sino,  no hay drama. Gracias 😌"), false);
  assert.equal(tieneDireccion("quisiera 2 pasas"), false);
  assert.equal(tieneDireccion("necesito 2 kilos de nuez"), false);
  assert.equal(tieneDireccion("dame 1 trio"), false);
});

test("8/12: las direcciones reales siguen valiendo", () => {
  assert.equal(tieneDireccion("Carcano 201 esquina 27 de abril"), true);
  assert.equal(tieneDireccion("Rodriguez del Busto 3410. Parque Milénica"), true);
  assert.equal(tieneDireccion("Atahualpa 513"), true);
  assert.equal(tieneDireccion("Alemania 249"), true);
});
