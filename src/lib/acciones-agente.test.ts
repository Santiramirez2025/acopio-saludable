// 9/12 (Rodri): la clave de agentes no crea kits ni escribe a teléfonos sin charla, y los cambios de envío quedan registrados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { motivoRechazoKit, registroCambioEnvios } from "./acciones-agente";

test("kit por API: sin charla previa se rechaza", () => {
  assert.match(motivoRechazoKit({ telefono: "5493541000000", charlaExiste: false }) ?? "", /no tiene charla/);
});

test("kit por API: con charla previa se crea", () => {
  assert.equal(motivoRechazoKit({ telefono: "5493541000000", charlaExiste: true }), null);
});

test("kit por API: teléfono corto o con letras se rechaza", () => {
  assert.ok(motivoRechazoKit({ telefono: "12345", charlaExiste: true }));
  assert.ok(motivoRechazoKit({ telefono: "", charlaExiste: true }));
});

test("envíos: registra antes, después y quién", () => {
  assert.equal(registroCambioEnvios({ carlosPaz: 3000, cordoba: 9000 }, { carlosPaz: 5000, cordoba: 9000 }, "agente"), "agente: carlosPaz 3000→5000");
  assert.equal(registroCambioEnvios({ carlosPaz: 5000, cordoba: 9000 }, { carlosPaz: 5000, cordoba: 10900 }, "santiago"), "santiago: cordoba 9000→10900");
});

test("envíos: sin cambios no registra nada", () => {
  assert.equal(registroCambioEnvios({ carlosPaz: 5000, cordoba: 10900 }, { carlosPaz: 5000, cordoba: 10900 }, "agente"), null);
});
