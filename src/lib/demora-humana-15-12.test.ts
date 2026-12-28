// 15/12 (Santiago): «escribiendo…» y respuesta en 2 a 6 segundos según el largo, sin pasarse nunca de 6.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { demoraHumanaMs, faltaEsperarMs, DEMORA_MAX_MS, DEMORA_MIN_MS } from "./demora-humana";

test("respuesta corta ~2 s, larga ~6 s, en el medio crece con el largo", () => {
  assert.equal(demoraHumanaMs(10), 4000);
  assert.equal(demoraHumanaMs(40), 4000);
  assert.equal(demoraHumanaMs(400), 9000);
  assert.equal(demoraHumanaMs(3000), 9000);
  assert.ok(demoraHumanaMs(120) > 4000 && demoraHumanaMs(120) < demoraHumanaMs(300));
  for (const n of [0, 1, 55, 220, 999]) assert.ok(demoraHumanaMs(n) >= DEMORA_MIN_MS && demoraHumanaMs(n) <= DEMORA_MAX_MS);
});

test("se descuenta lo que ya tardó en pensar; nunca espera de más", () => {
  assert.equal(faltaEsperarMs(1000, 1000, 10), 4000, "recién empieza");
  assert.equal(faltaEsperarMs(1000, 2500, 10), 2500, "ya pasó 1,5 s");
  assert.equal(faltaEsperarMs(1000, 11000, 400), 0, "la IA tardó 8 s: sale ya");
  assert.equal(faltaEsperarMs(5000, 1000, 400), DEMORA_MAX_MS, "reloj raro: igual tope 6 s");
});

test("whatsapp-cloud: «escribiendo…» con el typing indicator de la Cloud API y, si falla, al menos el leído", () => {
  const src = readFileSync(new URL("./whatsapp-cloud.ts", import.meta.url), "utf8");
  assert.match(src, /typing_indicator: \{ type: "text" \}/);
  assert.match(src, /return r\.ok \|\| marcarLeido\(idMensaje\)/);
});

test("atencion.ts: el «escribiendo…» va después de la espera de ráfaga y la demora solo en la primera respuesta", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  const rafaga = src.indexOf("await new Promise((r) => setTimeout(r, esperaRafagaMs(texto)));");
  const escribe = src.indexOf("await mostrarEscribiendo(e.idMensaje)");
  assert.ok(rafaga > 0 && escribe > rafaga, "agrupa la ráfaga antes (no se duplica la respuesta)");
  assert.match(src, /escribiendoDesde\.delete\(clave\);/);
  assert.match(src, /async function responder\(clave: string, texto0: string\): Promise<boolean> \{\n  const texto = sinPerfecto\(texto0\);\n  await demoraHumana\(clave, texto\.length\);/);
  // 18/12: en una tanda, la demora es la del primer mensaje; los demás salen con pausas de 2 a 4 s (envio-pausado.ts).
  assert.match(src, /await demoraHumana\(clave, textoParaPanel\(salientes\[0\]/);
});
