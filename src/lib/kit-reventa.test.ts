import { test } from "node:test";
import assert from "node:assert/strict";
import { planGuiaReventaKit, preguntaReventaKit, MARCA_GUIA_REVENTA } from "./kit-chat";
import { guiaReventaKit } from "./punto-acopio";
import { guiaKit } from "./wa-listo";

// 15/12 (Santiago, Norma 284): el bot le contestó «cómo vender el kit» con pasas rubias, bolsitas de 250 g y lo que nos
// cuesta a nosotros. Las preguntas reales de Norma tienen que caer en la guía fija.
test("Kit: las preguntas de Norma 284 sobre cómo venderlo se reconocen", () => {
  for (const t of [
    "Hola deseo saber a cuanto vender",
    "Deseo sugerencias de que ofrecer,como armarlos precios y como publicarlo para vender más gracias",
    "Como publicar para vender mas",
    "¿Cómo lo fracciono?",
    "a cuánto lo vendo el mix?",
  ]) assert.ok(preguntaReventaKit(t), t);
  for (const t of ["Bueno frente a la verduleria así te ubicas", "Quiero el kit", "Hola, cuánto sale el kit?", "Mix de frutos secos"]) assert.ok(!preguntaReventaKit(t), t);
});

test("Kit: la guía solo nombra lo que trae, en bolsas de 500 g y 1 kg, y nunca el costo", () => {
  const g = guiaReventaKit();
  assert.equal(g.trae, "4 kg de mix de frutos secos, 2 kg de maní tostado, 2 kg de pasas de uva, 1,5 kg de granola y ½ kg de nuez mariposa");
  assert.equal(g.total, 101700);
  const t = planGuiaReventaKit([]);
  assert.ok(t.includes(MARCA_GUIA_REVENTA));
  assert.match(t, /500 g/);
  assert.match(t, /Mix de frutos secos: \$5\.500 la de 500 g, \$10\.000 el kilo/);
  assert.match(t, /Nuez mariposa: \$13\.500 la de 500 g, \$26\.000 el kilo/);
  assert.match(t, /101\.700/);
  assert.match(t, /estado de WhatsApp/);
  assert.doesNotMatch(t, /rubia|250 g|nos sale|nos cuesta|d[aá]til|almendra/i);
});

test("Kit: si la guía ya salió, la segunda pregunta recibe solo cómo publicarlo", () => {
  const t = planGuiaReventaKit([{ de: "acopio", texto: planGuiaReventaKit([]) }]);
  assert.ok(!t.includes(MARCA_GUIA_REVENTA));
  assert.match(t, /Facebook/);
});

test("Kit: el botón de la guía del panel trae lo mismo que el kit", () => {
  const { texto } = guiaKit("Norma");
  assert.match(texto, /Tu Kit trae 4 kg de mix de frutos secos/);
  assert.match(texto, /Pasas de uva: \$4\.000 la de 500 g/);
  assert.doesNotMatch(texto, /rubia|250 g|nos sale/i);
  assert.match(texto, /\nNico$/);
});
