import { test } from "node:test";
import assert from "node:assert/strict";
import { ciudadDicha, textoCiudadSinIA } from "./ciudad-sin-ia";

const pesos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
const envioPropia = () => 5000;
const hist = [{ de: "acopio", texto: "¡Hola! El Trío de frutos secos trae…: $ 29.900.\nLo dejás pedido acá 👉 https://x/carrito?p=c-trio-de-frutos-secos*1\n¿De qué ciudad sos?" }];

test("28/12: lo que contestaron de verdad a «¿De qué ciudad sos?» mientras la IA estaba caída", () => {
  const correo: [string, string][] = [
    ["Villa la Angostura Neuquen", "Neuquén"], ["La Rioja. Capital", "La Rioja"], ["Catamarca capital", "Catamarca"],
    ["Soy de Esquel. Provincia de Chubut", "Chubut"], ["Vivo en bs as", "Buenos Aires"], ["Soy de san martin, buenos aires..", "Buenos Aires"],
    ["Villa Mercedes San luis", "San Luis"], ["Soy dd provincia de Buenos Aires", "Buenos Aires"], ["Buenas tardes, soy de Capital buenos aires", "Buenos Aires"],
    ["Vivo en Belén Catamarca", "Catamarca"], ["estoy en San Lorenzo provincia de Santa fe.", "Santa Fe"], ["Somos de San Carlos de Bariloche rio negro", "Río Negro"],
    ["Yo de Ituzaingo", "Buenos Aires"], ["Pilar Manzanares!", "Buenos Aires"],
  ];
  for (const [t, prov] of correo) assert.deepEqual(ciudadDicha(t, envioPropia), { tipo: "correo", provincia: prov }, t);
  for (const t of ["Cba capital", "Cordoba capital", "soy de Cba,Cptal", "Córdoba", "Soy de Cordoba capital"]) assert.equal(ciudadDicha(t, envioPropia)?.tipo, "capital", t);
  assert.deepEqual(ciudadDicha("Alta gracia Córdoba", envioPropia), { tipo: "capital", envio: 20000 });
  assert.equal(ciudadDicha("Carlos Paz", envioPropia)?.tipo, "propia");
  assert.equal(ciudadDicha("Cuánto sale el envío?", envioPropia), null);
  assert.equal(ciudadDicha("Ok gracias", envioPropia), null);
});

test("28/12: Córdoba Capital recibe el total y el pedido de dirección en un solo mensaje", () => {
  const t = textoCiudadSinIA({ texto: "Cba capital", historial: hist, nombre: "Elsa", envioPropia, pesos })!;
  assert.match(t, /\$29\.900 \+ \$5\.000 de envío = \$34\.900/);
  assert.match(t, /lo pagás cuando te llega/);
  assert.match(t, /calle, número y barrio/);
  assert.doesNotMatch(t, /\n/);
});

test("28/12: otra provincia recibe Vía Cargo con pago antes y la opción de vacaciones, nunca «al recibir» a secas", () => {
  const t = textoCiudadSinIA({ texto: "Catamarca capital", historial: hist, nombre: null, envioPropia, pesos })!;
  assert.match(t, /Vía Cargo o Correo Argentino: el Trío sale \$29\.900/);
  assert.match(t, /el envío va a tu cargo/);
  assert.match(t, /antes de despachar/);
  assert.match(t, /vacaciones por Córdoba o Carlos Paz/);
});

test("28/12: sin pregunta de ciudad antes, no se mete", () => {
  assert.equal(textoCiudadSinIA({ texto: "Cba capital", historial: [{ de: "acopio", texto: "¡Gracias!" }], nombre: null, envioPropia, pesos }), null);
});
