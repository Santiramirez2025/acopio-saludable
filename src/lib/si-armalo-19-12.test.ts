import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { esTengoUnaDuda } from "./pedido-charla";

test("19/12: «Tengo una duda» → se pregunta la duda, sin pedido ni web", () => {
  assert.ok(esTengoUnaDuda("Tengo una duda"));
  assert.ok(!esTengoUnaDuda("Tengo una duda, ¿llega el lunes?"));
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /esTengoUnaDuda\(texto\)\) \{\n    await responder\(e\.clave, "Dale, contame tu duda 🙂"\);\n    return;/);
});

test("19/12 (Luis Fernando, Kuka): «Sí, dejalo listo» en la zona del reparto arma el pedido aunque no se haya dicho «lo pagás al recibir»", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /\|\| \(zonaReparto && confirmaPedido\(texto\)\)\)/);
});
