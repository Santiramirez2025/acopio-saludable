import test from "node:test";
import assert from "node:assert/strict";
import { respuestaSinIA } from "./respuestas-sin-ia";
const pesos = (n: number) => `$ ${n}`;
const trio = [{ de: "acopio" as const, texto: "El Trío de frutos secos: $ 29.900. ¿De qué ciudad sos?" }];
const r = (texto: string, historial: any[] = []) => respuestaSinIA({ texto, historial, pesos })?.texto ?? "";
test("tarjeta de año nuevo larga con foto", () => {
  assert.match(r("[foto·1684095102553080] ✨ ¡FELIZ AÑO NUEVO!\nQueremos agradecerles por acompañarnos un año más, por la confianza y por ser parte de este proyecto que crece gracias a ustedes. Deseamos que este nuevo año llegue con abundancia, salud, trabajo, buenos proyectos y grandes cosechas. Que nunca nos falten las ganas."), /felices fiestas/);
  assert.doesNotMatch(r("Feliz año! Quiero el trío", trio), /felices fiestas/);
});
test("tamaño de los dátiles", () => {
  assert.match(r("Y tengo otra pregunta los datile son como en el vídeo o son las seca chiquita", trio), /importados con carozo/);
  assert.match(r("los dátiles son grandes?", trio), /Medjool/);
});

import { ciudadDicha } from "./ciudad-sin-ia";
test("Patricios oeste es Córdoba Capital", () => {
  assert.equal(ciudadDicha("¡Hola! Quiero el Trío de 3 kilos.\nVivo en Patricios oeste.", () => 5000)?.tipo, "capital");
  assert.equal(ciudadDicha("Patricios", () => 5000), null);
});

test("nueces peladas", () => {
  assert.match(r("Peladas", [...trio, { de: "acopio" as const, texto: "Nuez Mariposa blanca light. $ 24.500. ¿Cuál preferís?" }]), /sin cáscara.*ciudad/);
  assert.equal(/sin cáscara/.test(r("vienen con cáscara?", [...trio, { de: "acopio" as const, texto: "Pistachos tostados. $ 14.600" }])), false);
});

import { productosNombrados } from "./producto-nombrado";
test("«nueces peladas» es la nuez, no la avellana", () => {
  const f = ["Avellanas peladas", "Nuez Mariposa blanca light", "Semillas de girasol peladas", "Nuez moscada en grano tamaño surtido"].map((producto) => ({ producto, precio: 1000, encargo: false }) as any);
  assert.deepEqual(productosNombrados("Nueces peladas", f).map((p: any) => p.producto), productosNombrados("nueces", f).map((p: any) => p.producto));
  assert.equal(productosNombrados("avellanas", f)[0].producto, "Avellanas peladas");
  assert.equal(productosNombrados("girasol pelado", f)[0].producto, "Semillas de girasol peladas");
  assert.equal(productosNombrados("Peladas", f).length, 0);
});

import { pideListaDePrecios } from "./lista-precios";
test("lista para reventa", () => {
  const t = "¿ Me pasan por favor unos lista de precios para la reventa ?. ¿ Dónde están ubicados ?.Gracias.";
  assert.equal(pideListaDePrecios(t), false);
  assert.match(r(t, trio), /60\.000/);
  assert.equal(pideListaDePrecios("me pasas lista de precios"), true);
});
