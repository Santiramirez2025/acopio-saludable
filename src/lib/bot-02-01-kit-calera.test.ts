import test from "node:test";
import assert from "node:assert/strict";
import { tocaPresentarKit } from "./kit-chat";
import { ciudadDelPrimerMensaje } from "./respuestas-sin-ia";
import { textoCiudadSinIA } from "./ciudad-sin-ia";
const promo = [{ de: "acopio", texto: "[Promo semanal] ¡Hola! esta semana tenemos el Kit Regalo de Navidad a $99.000. ¿Te guardo uno?" }];
test("quien pide el Trío no recibe el kit por una promo vieja", () => {
  assert.equal(tocaPresentarKit({ texto: "¡Hola! Quiero el Trío de 3 kilos", historial: promo }), false);
  assert.equal(tocaPresentarKit({ texto: "Sí, quiero", historial: promo }), true);
});
const en = (texto: string) => textoCiudadSinIA({ texto, historial: [{ de: "acopio", texto: "Trío. ¿De qué ciudad sos?" }], nombre: null, envioPropia: () => 5000, pesos: (n) => `$ ${n}` });
test("nombra el lugar después del verbo en el primer mensaje", () => {
  assert.match(ciudadDelPrimerMensaje("¡Hola! Quiero el Trío de 3 kilos...llegan a LA CALERA HAY COSTO ADICIONAL ?? GRACIAS", en) ?? "", /\$ 10000 de envío = \$ 39900/);
  assert.match(ciudadDelPrimerMensaje("¡Hola! Quiero el Trío de 3 kilos. hacen envíos a Rosario?", en) ?? "", /Santa Fe/);
  assert.match(ciudadDelPrimerMensaje("Soy de Rosario, hacen envío?", en) ?? "", /Santa Fe/);
  assert.equal(ciudadDelPrimerMensaje("¡Hola! Quiero el Trío de 3 kilos", en), null);
  assert.equal(ciudadDelPrimerMensaje("hacen envíos a domicilio?", en), null);
});

import { tieneDireccion } from "./whatsapp-interactivo";
test("cuánta gente son no es una dirección", () => {
  assert.equal(tieneDireccion("Bueno somos 2 jubilados"), false);
  assert.equal(tieneDireccion("tengo 3 hijos"), false);
  assert.equal(tieneDireccion("somos 2, vivo en Escolástico Magán 175"), true);
  assert.equal(tieneDireccion("Vivo en Ecolstico Magán número 175"), true);
  assert.equal(tieneDireccion("9 de Julio 850"), true);
});

import { cierreTrioPorDireccion } from "./direccion-sin-ia";
const cot = (e: string, t: string) => `Son $ 29.900 + $ ${e} de envío = $ ${t}, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?`;
test("dirección y otro mensaje en el mismo minuto: crea el pedido", () => {
  const h = [
    { de: "yo", texto: "¡Hola! Quiero el Trío de 3 kilos.\nVivo en Patricios oeste." },
    { de: "acopio", texto: cot("5.000", "34.900") },
    { de: "yo", texto: "Gral Guillermo Miller 3723." },
    { de: "yo", texto: "Está bien hoy" },
  ];
  const c = cierreTrioPorDireccion("Gral Guillermo Miller 3723.", h, () => 5000);
  assert.equal(c?.direccion, "Gral Guillermo Miller 3723");
  assert.equal(c?.lugar, "Córdoba Capital");
  assert.equal(cierreTrioPorDireccion("Está bien hoy", h, () => 5000), null);
});
test("La Calera en el primer mensaje queda como ciudad del pedido", () => {
  const c = cierreTrioPorDireccion("Los Álamos 200", [{ de: "yo", texto: "¡Hola! Quiero el Trío de 3 kilos...llegan a LA CALERA HAY COSTO ADICIONAL ?? GRACIAS" }, { de: "acopio", texto: cot("10.000", "39.900") }], () => 5000);
  assert.equal(c?.lugar, "La Calera");
  assert.equal(c?.costo, 10000);
});

import { ciudadDicha } from "./ciudad-sin-ia";
test("Salsipuedes, aunque diga Córdoba capital", () => {
  const e = (t: string) => { const z = ciudadDicha(t, () => 5000); return z && z.tipo !== "correo" ? z.envio : null; };
  assert.equal(e("Soy de salsipuedes Córdoba capital"), 15000);
  assert.equal(e("Villa Allende, Córdoba"), 10000);
  assert.equal(e("Córdoba capital"), 5000);
  assert.equal(e("barrio Villa Allende Parque, Córdoba capital"), 5000);
  assert.match(ciudadDelPrimerMensaje("Buen día que precio y llegas a salsipuedes", en) ?? "", /\$ 15000 de envío/);
});

import { respuestaSinIA } from "./respuestas-sin-ia";
import { preguntaDondeEstan } from "./whatsapp-interactivo";
test("día de entrega según la zona, y «¿dónde compro?»", () => {
  const d = (e: string, t: string, lugar: string) => respuestaSinIA({ texto: "Esto cuando estaría llegando", historial: [{ de: "acopio", texto: "El Trío: ¿De qué ciudad sos?" }, { de: "yo", texto: lugar }, { de: "acopio", texto: cot(e, t) }] as any, pesos: (n) => `$ ${n}` })?.texto ?? "";
  assert.match(d("15.000", "44.900", "Salsipuedes"), /juntando los pedidos/);
  assert.match(d("5.000", "34.900", "Córdoba Capital"), /lunes a sábado/);
  assert.equal(preguntaDondeEstan("Donde compro ?"), true);
});

import { cierreTrioDeLaTanda } from "./direccion-sin-ia";
test("la dirección en el mensaje anterior de la tanda", () => {
  const h = [
    { de: "yo", texto: "Soy de salsipuedes Córdoba capital" },
    { de: "acopio", texto: cot("15.000", "44.900") },
    { de: "yo", texto: "Provincia de Córdoba" },
    { de: "acopio", texto: cot("15.000", "44.900") },
    { de: "yo", texto: "Jonás salk 403 barrio oro verde" },
    { de: "yo", texto: "Salsipuedes" },
  ];
  const c = cierreTrioDeLaTanda("Salsipuedes", h, () => 5000);
  assert.equal(c?.direccion, "Jonás salk 403 barrio oro verde");
  assert.equal(c?.lugar, "Salsipuedes");
  const k = cierreTrioDeLaTanda("Barrio general Savio", [{ de: "yo", texto: "Córdoba Capital" }, { de: "acopio", texto: cot("5.000", "34.900") }, { de: "yo", texto: "Escolástico Magán 175" }, { de: "yo", texto: "Barrio general Savio" }], () => 5000);
  assert.equal(k?.direccion, "Escolástico Magán 175, Barrio general Savio");
  assert.equal(k?.lugar, "Córdoba Capital");
  assert.equal(cierreTrioDeLaTanda("hola", [{ de: "acopio", texto: cot("5.000", "34.900") }, { de: "yo", texto: "hola" }], () => 5000), null);
});

test("«Viajo. Regreso después del 10» no es una dirección", () => {
  assert.equal(tieneDireccion("Viajo.Regreso después del 10..."), false);
  assert.equal(tieneDireccion("me voy de vacaciones, vuelvo el 15"), false);
  assert.equal(tieneDireccion("vuelvo el 15, San Martín 450"), true);
  assert.equal(tieneDireccion("25 de Mayo 450"), true);
});

test("«Ya te contesto» en el medio no corta el pedido", () => {
  const c = cierreTrioDeLaTanda("Edison 1421. Barrio Yofre sud.", [
    { de: "yo", texto: "Córdoba Capital" }, { de: "acopio", texto: cot("5.000", "34.900") },
    { de: "yo", texto: "Puede ser para el lunes?" }, { de: "acopio", texto: "Repartimos de lunes a sábado. Para dejártelo agendado, ¿me pasás calle, número y barrio?" },
    { de: "yo", texto: "Perfecto." }, { de: "acopio", texto: "¡Dale! Ya te contesto por acá." },
    { de: "yo", texto: "Edison 1421. Barrio Yofre sud." }], () => 5000);
  assert.equal(c?.lugar, "Córdoba Capital");
  assert.match(c?.direccion ?? "", /Edison 1421/);
});
