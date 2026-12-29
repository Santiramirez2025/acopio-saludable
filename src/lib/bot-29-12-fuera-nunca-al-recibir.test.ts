import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { nombraOtraProvincia, textoCiudadSinIA } from "./ciudad-sin-ia";
import { cierreTrioPorDireccion } from "./direccion-sin-ia";

const pesos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
const envioPropia = () => 5000;

test("29/12 (AS-00416): la dirección que nombra otra provincia se reconoce; las calles con nombre de provincia, no", () => {
  const afuera: [string, string][] = [
    ["Quiero comprar el trío dé dátiles,pasas,y el mik, Soy dé berisso provincia de Buenos Aires calle 29 y 165 número 4106 c/p 1923 para el 11de1asi tengo el dinero", "Buenos Aires"],
    ["Mitre 2394 piso 2 dta A / Rosario es una esquina mitre y viamonte", "Santa Fe"],
    ["Carlos Calvo 1741, depto 1D, timbre 12, CABA", "Buenos Aires"],
    ["Belgrano 450, Salta capital", "Salta"],
  ];
  for (const [t, p] of afuera) assert.equal(nombraOtraProvincia(t), p, t);
  for (const t of ["Santa Fe 450, barrio Centro", "Entre Ríos 85", "La Rioja 1500 B° Alberdi", "Rosario de Santa Fe 450", "Av. La Rioja y Tucumán", "Buenos Aires 1200 Nueva Córdoba", "San Juan 120 Córdoba", "Tucumán 300 Carlos Paz", "Paysandú 1056 barrio Residencial América", "Colón y Tucumán"]) {
    assert.equal(nombraOtraProvincia(t), null, t);
  }
});

test("29/12: cerrarVenta no crea al recibir con dirección de otra provincia", () => {
  const s = fs.readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  const f = s.slice(s.indexOf("async function cerrarVenta("), s.indexOf("async function cerrarVenta(") + 1800);
  assert.match(f, /medio === "AL_RECIBIR" && direccion \? nombraOtraProvincia\(direccion\) : null/);
  assert.ok(f.indexOf("if (afuera)") < f.indexOf("leerConfig()"));
});

test("29/12: una calle con nombre de provincia sí cierra el Trío; Rosario no", () => {
  const bot = "¡Genial! Ahí te lo llevamos nosotros. Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?";
  const h = [{ de: "acopio", texto: "El Trío… ¿De qué ciudad sos? Tocá tu zona 👇" }, { de: "yo", texto: "Córdoba Capital" }, { de: "acopio", texto: bot }];
  assert.ok(cierreTrioPorDireccion("Santa Fe 450 barrio Alberdi", h, envioPropia));
  assert.equal(cierreTrioPorDireccion("Mitre 2394 piso 2 dta A Rosario", h, envioPropia), null);
});

test("29/12 (Alejandro, Elsa, Ana María): la ciudad después de la lista por kilo no cotiza el Trío; «Otra ciudad» y «voy en febrero»", () => {
  const trio = { de: "acopio", texto: "¡Hola! El Trío de frutos secos trae…: $ 29.900.\n¿De qué ciudad sos? Tocá tu zona 👇" };
  const kilo = { de: "acopio", texto: "¡Hola! Te paso precios por kilo de hoy: • Nuez mariposa $ 24.500 … Así te digo el envío: ¿de qué barrio o ciudad sos?" };
  const t = textoCiudadSinIA({ texto: "Córdoba ciudad", historial: [trio, { de: "yo", texto: "precio de un kilo de nueces" }, kilo], nombre: "Alejandro", envioPropia, pesos })!;
  assert.match(t, /el envío son \$5\.000 y lo pagás cuando te llega\. ¿Qué querés llevar\?$/);
  assert.doesNotMatch(t, /29\.900|calle, número/);
  // «Otra ciudad» después de la lista por kilo («¿de qué barrio o ciudad sos?») ya no recibe la espera.
  assert.match(textoCiudadSinIA({ texto: "Otra ciudad", historial: [kilo], nombre: null, envioPropia, pesos })!, /Vía Cargo o Correo Argentino/);
  assert.equal(textoCiudadSinIA({ texto: "A Carlos paz voy en febrero", historial: [trio], nombre: null, envioPropia, pesos }), null);
  assert.match(textoCiudadSinIA({ texto: "Carlos Paz", historial: [trio], nombre: null, envioPropia, pesos })!, /Son \$29\.900 \+ \$5\.000 de envío = \$34\.900/);
});

test("29/12 (Elsa, Stella): preguntar el precio del Trío no dispara la lista por kilo", async () => {
  const { pidePreciosPorKilo } = await import("./whatsapp-interactivo");
  for (const t of ["¡Hola! Quiero el Trío de 3 kilos cual es el precio  final?", "Hola el trio de 3 kilos precio"]) assert.equal(pidePreciosPorKilo(t), false, t);
  for (const t of ["Quiero precios de frutos secos por kilo", "pasame la lista de precios", "cuanto sale el kilo de nuez"]) assert.equal(pidePreciosPorKilo(t), true, t);
});

test("29/12 (Ana, Berisso; Jose, Jujuy): al pasar el alias no se promete reparto si la ciudad no es Córdoba ni la zona", () => {
  const s = fs.readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(s, /nombraOtraProvincia\(orden\.ciudad \?\? ""\) \|\| !\(recibeEnZonaPropia\(orden\.ciudad \?\? ""\) \|\| esCapital\(orden\.ciudad \?\? ""\)\) \? "lo despachamos apenas se acredite/);
  assert.equal(nombraOtraProvincia("Berisso (Buenos Aires)"), "Buenos Aires");
});
