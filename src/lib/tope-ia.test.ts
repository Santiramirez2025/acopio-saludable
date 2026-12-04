import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { superaTopeIA, TOPE_IA_DIA, TOPE_IA_HORA } from "./tope-ia";

test("tope IA: una charla normal sigue con el modelo", () => {
  assert.equal(superaTopeIA({ hora: 0, dia: 0 }), false);
  assert.equal(superaTopeIA({ hora: 12, dia: 30 }), false);
  assert.equal(superaTopeIA({ hora: TOPE_IA_HORA, dia: TOPE_IA_DIA }), false);
});

test("tope IA: una ráfaga en la hora o demasiados mensajes en el día pasan a una persona", () => {
  assert.equal(superaTopeIA({ hora: TOPE_IA_HORA + 1, dia: TOPE_IA_HORA + 1 }), true);
  assert.equal(superaTopeIA({ hora: 5, dia: TOPE_IA_DIA + 1 }), true);
  assert.equal(superaTopeIA({ hora: 500, dia: 500 }), true);
});

test("tope IA: los topes quedan muy por encima de una charla real", () => {
  assert.ok(TOPE_IA_HORA >= 30);
  assert.ok(TOPE_IA_DIA >= 100);
});

test("tope IA: atencion.ts lo controla antes de llamar al modelo y pasa la charla a una persona", () => {
  const s = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  const tope = s.indexOf("superaTopeIA({");
  const llamada = s.indexOf("const p = await pensar({\n    telefono: e.clave,");
  assert.ok(tope > 0 && llamada > 0 && tope < llamada, "el tope va antes de pensar()");
  const bloque = s.slice(tope, llamada);
  assert.match(bloque, /cambiarEstado\(e\.clave, "persona"\)/);
  assert.match(bloque, /primeraVezHoy\(`aviso-tope-ia-/);
  assert.match(bloque, /return;/);
});
