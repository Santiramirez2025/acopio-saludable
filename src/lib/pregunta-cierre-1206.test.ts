// 6/12 (Roberto, Kit Regalo, AS-00228): con la dirección ya dada, el bot le pidió «calle y número» tres veces.
import { test } from "node:test";
import assert from "node:assert/strict";
import { preguntaDeCierre } from "./atencion-reglas";
import { tieneDireccion } from "./whatsapp-interactivo";
import { quiereElKit } from "./kit-chat";

test("6/12: la dirección de Roberto cuenta como dirección; «Ya te pase dire» y «Alta Cordoba» no", () => {
  assert.equal(tieneDireccion("General Paz 2401, Alta Córdoba"), true);
  assert.equal(tieneDireccion("Ya te pase dire"), false);
  assert.equal(tieneDireccion("No"), false);
});

test("6/12: con la dirección ya dada no se la vuelve a pedir", () => {
  assert.equal(preguntaDeCierre({ sabeLugar: true, yaDioDireccion: true, hablaDelKit: true }), "¿Te lo dejo agendado?");
  assert.equal(preguntaDeCierre({ sabeLugar: false, yaDioDireccion: true, hablaDelKit: true }), "¿Te lo dejo agendado?");
  assert.equal(preguntaDeCierre({ sabeLugar: true, yaDioDireccion: true, hablaDelKit: false }), "¿Te lo dejo listo?");
  assert.doesNotMatch(preguntaDeCierre({ sabeLugar: true, yaDioDireccion: true, hablaDelKit: false }), /calle y n[uú]mero/);
});

test("6/12: sin dirección, la pregunta de siempre", () => {
  assert.equal(preguntaDeCierre({ sabeLugar: true, yaDioDireccion: false, hablaDelKit: true }), "¿Me pasás calle y número así te lo dejo listo?");
  assert.equal(preguntaDeCierre({ sabeLugar: false, yaDioDireccion: false, hablaDelKit: false }), "¿De qué barrio o ciudad sos? Así te digo cuándo te llega.");
});

test("6/12: el «sí» a «¿Te lo dejo agendado?» es un sí al kit (crea el pedido con la dirección que ya dio)", () => {
  assert.equal(quiereElKit("Sí"), true);
  assert.equal(quiereElKit("Dale"), true);
  assert.equal(quiereElKit("Ya te pase dire"), false);
});
