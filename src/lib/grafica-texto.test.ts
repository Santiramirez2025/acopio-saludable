import { test } from "node:test";
import assert from "node:assert/strict";
import { textoTrioGrafica, zonaDeLoDicho, textoPromoGrafica } from "./grafica-texto";

const REEMPLAZO = "esta semana va con 1 kg de granola en lugar de los dátiles, mismo precio";

test("sin dátiles, el Trío se ofrece con granola y no nombra los dátiles como incluidos", () => {
  const t = textoTrioGrafica("Ana", { tipo: "propia" }, REEMPLAZO);
  assert.match(t, /granola/);
  assert.doesNotMatch(t, /1 de dátiles/);
  assert.match(t, /\$29\.900/);
});

test("con dátiles, vuelve el texto de siempre", () => {
  assert.match(textoTrioGrafica("", { tipo: "propia" }, undefined), /1 de dátiles y 1 de pasas/);
});

test("de otra provincia: correo, sin «Carlos Paz» ni pago al recibir", () => {
  const z = zonaDeLoDicho("hola | soy de Paraná, Entre Ríos | cuánto sale?");
  assert.equal(z?.tipo, "correo");
  const t = textoTrioGrafica("Silvia", z, REEMPLAZO);
  assert.doesNotMatch(t, /Carlos Paz|cuando te llega/);
  assert.match(t, /Vía Cargo/);
  assert.match(t, /Correo Argentino y el envío va a tu cargo/);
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

test("«Córdoba» solo es la ciudad: va en el viaje, no por correo (2/12)", () => {
  for (const dicho of ["Hola. ¿Puedo obtener más información sobre esto? | Reparto en Córdoba?", "Holaa!!! Soy d Córdoba", "cordoba"]) {
    const z = zonaDeLoDicho(dicho);
    assert.equal(z?.tipo, "capital", dicho);
    assert.doesNotMatch(textoPromoGrafica("", "pistachos", z), /correo/);
  }
});

test("otra localidad de la provincia de Córdoba sigue yendo por correo", () => {
  assert.equal(zonaDeLoDicho("soy de Villa María, Córdoba")?.tipo, "correo");
  assert.equal(zonaDeLoDicho("Río Cuarto Córdoba")?.tipo, "correo");
});

import { brazoGrafica } from "./grafica-texto";

const KIT = "Kit Regalo de Navidad: 10 kg de frutos secos + balanza, para regalar o para emprender, a $99.000";

test("8/12: quien vino del anuncio del Kit no vuelve a recibir el Kit: va el Trío", () => {
  assert.equal(brazoGrafica("5493511234561", "Regalá un negocio · Kit $99.000", KIT), "trio-kit");
  assert.equal(brazoGrafica("5493511234563", "El regalo que se paga solo · $99.000", KIT), "trio-kit");
  assert.equal(brazoGrafica("5493511234565", "Kit Regalo: 10 kg + balanza · $99.000", KIT), "trio-kit");
});

test("8/12: el resto se reparte por el último dígito del teléfono (par Trío, impar promo)", () => {
  assert.equal(brazoGrafica("5493541519630", "$29.900 = 3 kilos", KIT), "trio");
  assert.equal(brazoGrafica("5493541519631", "3 kilos por $29.900", KIT), "promo");
  assert.equal(brazoGrafica("5493541519638", null, KIT), "trio");
  assert.equal(brazoGrafica("5493541519637", null, KIT), "promo");
});

test("8/12: sin promo vigente va el Trío; si la promo no es el Kit, el anuncio del Kit no decide", () => {
  assert.equal(brazoGrafica("5493541519631", "Regalá un negocio · Kit $99.000", null), "trio");
  assert.equal(brazoGrafica("5493541519631", "Regalá un negocio · Kit $99.000", "pistachos tostados a $45.000 el kilo"), "promo");
});
