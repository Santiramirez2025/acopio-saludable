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

test("28/12: el primer mensaje sin link, y sus tres botones siguen solos (Córdoba, Carlos Paz, otra ciudad)", async () => {
  const { textoComboSinIA, BOTONES_ZONA_SIN_IA } = await import("./whatsapp-interactivo");
  const trio = { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos", precio: 29900, items: [] };
  const primero = textoComboSinIA({ combo: trio, conTransferencia: null, nombre: "Alfredo", sinCargoDesde: 0, envioZona: 5000, sitio: "https://x", pesos })!;
  assert.doesNotMatch(primero, /https?:|carrito/);
  assert.match(primero, /En Córdoba y Carlos Paz te lo llevamos nosotros \(envío \$5\.000\) y lo pagás cuando te llega\./);
  const h = [{ de: "acopio", texto: `${primero}\n[Botones: Córdoba Capital · Carlos Paz y zona · Otra ciudad]` }];
  const toca = (id: string) => textoCiudadSinIA({ texto: id.replace(/^op\|/, ""), historial: h, nombre: null, envioPropia, pesos });
  assert.deepEqual(BOTONES_ZONA_SIN_IA.map((b) => b.titulo), ["Córdoba Capital", "Carlos Paz y zona", "Otra ciudad"]);
  assert.match(toca(BOTONES_ZONA_SIN_IA[0].id)!, /Son \$29\.900 \+ \$5\.000 de envío = \$34\.900, y lo pagás cuando te llega\. ¿Me pasás calle, número y barrio\?/);
  assert.match(toca(BOTONES_ZONA_SIN_IA[1].id)!, /¿Me pasás calle, número y barrio\?/);
  assert.match(toca(BOTONES_ZONA_SIN_IA[2].id)!, /Vía Cargo o Correo Argentino.*\n¿De qué ciudad y provincia sos\?/);
  // Después de «Otra ciudad», la provincia que diga sigue el camino de pago antes.
  const h2 = [...h, { de: "yo", texto: "Otra ciudad" }, { de: "acopio", texto: toca(BOTONES_ZONA_SIN_IA[2].id)! }];
  assert.match(textoCiudadSinIA({ texto: "Olta, La Rioja", historial: h2, nombre: null, envioPropia, pesos })!, /A La Rioja te lo mandamos/);
});
