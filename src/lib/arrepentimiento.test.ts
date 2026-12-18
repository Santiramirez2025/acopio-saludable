import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoArrepentimiento, codigoArrepentimiento, leerSolicitud } from "./arrepentimiento";

test("18/12: el código del arrepentimiento lleva la fecha de Córdoba y el número de solicitud", () => {
  assert.equal(codigoArrepentimiento(12, new Date("2026-12-18T16:30:00Z")), "ARR-261218-12");
  // 1:00 del 19 en UTC todavía es 18 en Córdoba
  assert.equal(codigoArrepentimiento(7, new Date("2026-12-19T01:00:00Z")), "ARR-261218-7");
});

test("18/12: el formulario pide nombre y un WhatsApp o email, nada más (sin registrarse)", () => {
  assert.deepEqual(leerSolicitud({ nombre: "A" , contacto: "3541000000" }), { error: "Poné tu nombre." });
  assert.ok("error" in leerSolicitud({ nombre: "Ana", contacto: "hola" }));
  const ok = leerSolicitud({ nombre: " Ana  Pérez ", contacto: "+54 9 3541 55-1234", pedido: "AS-0290" });
  assert.ok(!("error" in ok));
  if (!("error" in ok)) {
    assert.equal(ok.nombre, "Ana Pérez");
    assert.match(avisoArrepentimiento("ARR-261218-1", ok), /AS-0290/);
  }
  assert.ok(!("error" in leerSolicitud({ nombre: "Ana", contacto: "ana@mail.com" })));
});
