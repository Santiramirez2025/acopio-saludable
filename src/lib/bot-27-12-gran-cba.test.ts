import { test } from "node:test";
import assert from "node:assert/strict";
import { zonaDeLugar } from "./envio-zona";
import { tieneDireccion } from "./whatsapp-interactivo";

test("27/12: Alta Gracia y Jesús María son viaje de Córdoba, no Vía Cargo", () => {
  assert.deepEqual(zonaDeLugar("llegan a Alta Gracia?"), { tipo: "capital" });
  assert.deepEqual(zonaDeLugar("Jesús María"), { tipo: "capital" });
});
test("27/12 AS-00395: una consulta por el kit no es una dirección", () => {
  assert.equal(tieneDireccion("Me interesa  el que tiene balanza es para separar y regalar o vender que frutas secas traen la oferta y que otras ofertas tienen me interesa puedo vender como micro emprendimiento cuanto debo pagar X el flete de 100 000 pesos contado"), false);
  assert.equal(tieneDireccion("Colón 350 barrio centro"), true);
});
