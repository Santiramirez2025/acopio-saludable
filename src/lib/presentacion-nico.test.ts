import { test } from "node:test";
import assert from "node:assert/strict";
import { conFirma, conPresentacion, saludoPara, SALUDOS } from "./whatsapp-saludo";
import { preguntaSiEsHumano, RESPUESTA_NO_SOY_HUMANO } from "./asistente";
import { readFileSync } from "node:fs";

test("presentación 18/12: el saludo nuevo no nombra asistente, bot ni IA, y varía entre charlas", () => {
  const t = conPresentacion("El Trío sale $24.000. ¿De qué ciudad sos?", "5493512345678");
  assert.doesNotMatch(t, /asistente|🤖|\bbot\b|\bIA\b|inteligencia artificial/i);
  assert.ok(SALUDOS.some((s) => t.startsWith(s)), t);
  const vistos = new Set(["5493511111111", "5493512222222", "5493513333333", "5493514444444", "5493515555555", "5493516666666"].map(saludoPara));
  assert.ok(vistos.size >= 3, [...vistos].join(" | "));
  assert.equal(saludoPara("5493512345678"), saludoPara("5493512345678")); // el mismo cliente, el mismo saludo
  // Una respuesta vieja que traía la presentación sale limpia.
  assert.doesNotMatch(conPresentacion("¡Hola! Te habla el asistente de Acopio 🤖. Son 3 kilos.", "x"), /asistente/);
});

test("presentación 18/12: el cierre del pedido va firmado «Nico»", () => {
  assert.equal(conFirma("Si tenés un horario que te quede mejor, decime y lo anoto."), "Si tenés un horario que te quede mejor, decime y lo anoto.\nNico");
  assert.equal(conFirma("Listo.\nNico"), "Listo.\nNico");
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /conFirma\(medio === "TRANSFERENCIA" && cfg\.transferenciaDatos/);
});

test("presentación 18/12: «¿sos un bot?» → no dice que es humano, contesta corto y la charla pasa a una persona", () => {
  assert.ok(preguntaSiEsHumano("¿sos un bot?"));
  assert.ok(preguntaSiEsHumano("me atiende una persona o una máquina?"));
  assert.equal(RESPUESTA_NO_SOY_HUMANO, "Te responde el sistema de Acopio. Si querés, te paso con alguien del equipo 🙌");
  assert.doesNotMatch(RESPUESTA_NO_SOY_HUMANO, /soy (una persona|humano|nico)/i);
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /await responder\(e\.clave, RESPUESTA_NO_SOY_HUMANO\);\n    await cambiarEstado\(e\.clave, "persona"\);/);
  // Las reglas del modelo dicen lo mismo y ya no prohíben firmar «Nico».
  const cerrador = readFileSync(new URL("./cerrador.ts", import.meta.url), "utf8");
  assert.doesNotMatch(cerrador, /nunca firmes como Nico/);
  assert.match(cerrador, /NUNCA digas que sos una persona/);
});
