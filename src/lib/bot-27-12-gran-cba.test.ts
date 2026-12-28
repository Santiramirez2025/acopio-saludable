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
test("28/12 AS-00399: «Te envío la ubicación donde voy a estar…» no es una dirección", () => {
  assert.equal(tieneDireccion("Te envío la ubicación donde voy a estar a 2  de la ruta 38"), false);
  assert.equal(tieneDireccion("Ruta 38 km 2, Estancia Vieja"), true);
});
test("28/12 AS-00404: un «gracias, averiguo y te aviso» no es una dirección", () => {
  assert.equal(tieneDireccion("Muchas gracias . Averiguo en Vía Cargo el valor y te aviso. Tengo la agencia en l esquina de mi casa."), false);
  assert.equal(tieneDireccion("Gracias! Es en San Martín 1327"), true);
});
test("28/12 AS-00386: «San Fernando» solo (celular 11) no es Córdoba; con «Córdoba» sí", () => {
  assert.notDeepEqual(zonaDeLugar("Si quiero cuado puede ver San fernando"), { tipo: "capital" });
  assert.deepEqual(zonaDeLugar("barrio San Fernando, Córdoba"), { tipo: "capital" });
  assert.deepEqual(zonaDeLugar("Villa Adela"), { tipo: "capital" });
});
