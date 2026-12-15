import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoMayorista, elegirCostoReal, MARGEN_MINIMO_MAYORISTA, revisarMayorista } from "./mayorista-control";

test("costo real: el mayor entre el cargado y el pendiente de aprobar", () => {
  assert.equal(elegirCostoReal(6767, [13574]), 13574);
  assert.equal(elegirCostoReal(5000, []), 5000);
  assert.equal(elegirCostoReal(5000, [4800]), 5000);
  assert.equal(elegirCostoReal(5000, [NaN, 0]), 5000);
});

test("el piso deja 20% de margen sobre el precio", () => {
  assert.ok(Math.abs(MARGEN_MINIMO_MAYORISTA - 20) < 0.001);
});

test("coco en cubos 15/12: con el costo nuevo la lista no baja del piso y avisa que el costo espera aprobación", () => {
  const p = revisarMayorista([{ producto: "Coco en cubos", presentacion: "x 500 g", precio: 19400, costoCargado: 6767, costoReal: 13574 }]);
  assert.equal(p.length, 1);
  assert.equal(p[0].motivo, "costo-viejo");
  assert.ok(p[0].margen15 >= 19.9);
  assert.match(avisoMayorista(p) ?? "", /Coco en cubos x 500 g/);
});

test("si el precio de góndola no alcanza el piso, avisa margen bajo", () => {
  const p = revisarMayorista([{ producto: "Coco en cubos", presentacion: "x 500 g", precio: 11700, costoCargado: 13574, costoReal: 13574 }]);
  assert.equal(p[0].motivo, "margen-bajo");
  assert.match(avisoMayorista(p) ?? "", /margen bajo/);
});

test("todo en orden: sin aviso", () => {
  assert.equal(avisoMayorista(revisarMayorista([{ producto: "Dátiles con carozo", presentacion: "x 1 kg", precio: 14000, costoCargado: 8000, costoReal: 8000 }])), null);
});
