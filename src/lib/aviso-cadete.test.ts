import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sinFraseColgada } from "./envio-pausado";

test("19/12 (Claudia AS-00339): una respuesta cortada no sale colgada", () => {
  assert.equal(sinFraseColgada("Dale, Claudia, se lo anotamos al cadete: te escribe antes de llegar. Como es departamento,"), "Dale, Claudia, se lo anotamos al cadete: te escribe antes de llegar.");
  assert.equal(sinFraseColgada("Son $34.900 con envío. ¿Te lo dejo listo?"), "Son $34.900 con envío. ¿Te lo dejo listo?");
  assert.equal(sinFraseColgada("Te lo llevamos el sábado y"), "Te lo llevamos el sábado y"); // sin frase completa: queda igual
});
test("19/12: si piden que les avisen antes, el cadete avisa unos 20 minutos antes, sin más", () => {
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  assert.match(src, /el cadete te avisa unos 20 minutos antes de llegar 🙌» y nada más/);
});
