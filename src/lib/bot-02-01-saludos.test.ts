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

import { textoCiudadSinIA } from "./ciudad-sin-ia";
test("la oferta de los tres kilos en Carlos Paz, y el que avisa cuando vuelva", () => {
  const c = (texto: string, antes: string) => textoCiudadSinIA({ texto, historial: [{ de: "acopio", texto: antes }], nombre: null, envioPropia: () => 5000, pesos });
  assert.match(c("Hola buen día \nTe puedo pedir la oferta de los tres Kilos para llevar en Carlos Paz?", "¿De qué ciudad sos?") ?? "", /34900/);
  assert.equal(c("Bueno cuando esté en Córdoba te escribo así me lo llevas estoy de vacaciones", "El Trío: ¿De qué ciudad sos?"), null);
  assert.match(c("estoy de vacaciones en Carlos Paz", "El Trío: ¿De qué ciudad sos?") ?? "", /34900/);
});

import { textoSiEntraHoy } from "./respuestas-sin-ia";
test("hasta el mediodía entra hoy", () => {
  assert.match(textoSiEntraHoy(new Date("2027-01-02T14:50:00Z")), /hoy; si no/);
  assert.match(textoSiEntraHoy(new Date("2027-01-02T17:10:00Z")), /antes de las 16.*hoy/);
  assert.match(textoSiEntraHoy(new Date("2027-01-02T19:10:00Z")), /lunes/);
  assert.match(textoSiEntraHoy(new Date("2027-01-09T15:10:00Z")), /lunes/);
  assert.match(textoSiEntraHoy(new Date("2027-01-03T13:00:00Z")), /lunes/);
  assert.match(textoSiEntraHoy(new Date("2027-01-05T18:00:00Z")), /próximo/);
});

test("el mix frutal es el tropical", () => {
  const f = ["Mix Clásico con cajú", "Mix tropical", "Granola tradicional"].map((producto) => ({ producto, precio: 1000, encargo: false }) as any);
  assert.equal(productosNombrados("Hola cuanto sale el mix frutal y granola", f)[0]?.producto, "Mix tropical");
});

import { leerRespuesta } from "./posventa-chat";
test("postventa con un pero no es «todo bien»", () => {
  assert.equal(leerRespuesta("Si llego bien pero me cobraron mucho por traerme .", "postventa"), "mal-detalle");
  assert.equal(leerRespuesta("Todo bien", "postventa"), "bien");
  assert.equal(leerRespuesta("Chiquitos pero ricos, todo bien", "postventa"), "bien");
});

test("confirma el envío de afuera", () => {
  const h = [...trio, { de: "yo" as const, texto: "Dean Funes" }, { de: "acopio" as const, texto: "¡Genial! Al interior de Córdoba te lo mandamos por Vía Cargo o Correo Argentino: el Trío sale $ 29.900. Se paga por transferencia antes de despachar y el envío va a tu cargo: unos $ 16.400 si lo retirás en la sucursal del Correo, o $ 19.700 a tu casa.\n¿Cómo preferís?" }];
  assert.match(r("16.400 el envío?", h), /^Sí\. .*16\.400/);
});

test("cambiar los dátiles por mix: se ofrece suelto", () => {
  const h = [...trio, { de: "yo" as const, texto: "Córdoba Capital" }, { de: "acopio" as const, texto: "Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?" }];
  assert.match(r("No conozco los dátiles me lo podes cambiar por mix clásico??", h), /33900/);
  assert.match(r("me podés cambiar las pasas por nueces?", h), /viene armado/);
});

test("tocó sin querer", () => {
  assert.match(r("perdón toque sin querer ,,no por el momento,,,", trio), /No hay problema/);
});

test("«Otra ciudad» cuando ya la había dicho", () => {
  const c = (h: any[]) => textoCiudadSinIA({ texto: "Otra ciudad", historial: h, nombre: null, envioPropia: () => 5000, pesos }) ?? "";
  const of = { de: "acopio", texto: "El Trío: ¿De qué ciudad sos? Tocá tu zona" };
  assert.match(c([{ de: "yo", texto: "Soy de villa María,hacen envios ?" }, of]), /16\.400.*¿Te lo preparo/);
  assert.match(c([{ de: "yo", texto: "¡Hola! Quiero el Trío de 3 kilos" }, of]), /De qué ciudad y provincia/);
});

test("«yo compro en Chilecito» no es dónde vive; «¿cuándo vendrían?»", () => {
  const h = [...trio, { de: "yo" as const, texto: "Córdoba Capital" }, { de: "acopio" as const, texto: "Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?" }];
  assert.equal(textoCiudadSinIA({ texto: ". Si tiene fecha d vencimiento y son útiles si, yo compro en Chilecito", historial: h, nombre: null, envioPropia: () => 5000, pesos }), null);
  assert.match(r("Cuando vendrían?", h), /lunes a sábado/);
});
