import { test } from "node:test";
import assert from "node:assert/strict";
import { gramosDe, precioBolson, preciosMayoristas } from "./mayorista-precios";

const margen = (precio: number, costo: number) => ((precio - costo) / precio) * 100;

test("gramos de la presentación", () => {
  assert.equal(gramosDe("x 1 kg"), 1000);
  assert.equal(gramosDe("x 500 g"), 500);
  assert.equal(gramosDe("x 22,68 kg"), 22680);
  assert.equal(gramosDe("unidad"), null);
});

test("dátiles: gancho a −25% desde 10 kg, vendelo a +40% y por 250 g", () => {
  const p = preciosMayoristas(14000, 6169, "Dátiles con carozo", "x 1 kg");
  assert.equal(p.gancho, true);
  assert.equal(p.desde5.precio, 12600);
  assert.equal(p.desde10.precio, 10500);
  assert.equal(p.reventa, 14700);
  assert.equal(p.reventa250, 3700);
  assert.ok(margen(p.desde10.precio, 6169) > 40);
});

test("los dátiles premium no son gancho", () => {
  assert.equal(preciosMayoristas(19300, 11921, "Dátiles con carozo premium", "x 1 kg").gancho, false);
});

test("maní repelado: gancho aunque antes iba a −10% fijo", () => {
  const p = preciosMayoristas(4900, 2618, "Maní repelado sin sal", "x 1 kg");
  assert.equal(p.desde10.pct, 25);
  assert.ok(margen(p.desde10.precio, 2618) >= 20);
});

test("los justos van a precio fijo: pasas, almendras 1 kg y cajú", () => {
  for (const [precio, costo, nombre] of [[5900, 4050, "Pasas de uva negras sin semilla"], [46000, 32093, "Almendras Non Pareil"], [25000, 17488, "Castañas de cajú W4"]] as const) {
    const p = preciosMayoristas(precio, costo, nombre, "x 1 kg");
    assert.equal(p.fijo, true, nombre);
    assert.equal(p.desde10.precio, precio, nombre);
  }
});

test("un producto con buen margen sigue con la escalera", () => {
  const p = preciosMayoristas(9400, 5440, "Semillas de chía", "x 1 kg");
  assert.equal(p.fijo, false);
  assert.equal(p.desde10.precio, 8000);
});

test("ningún precio baja del piso de 20% de margen, gancho incluido", () => {
  const p = preciosMayoristas(5000, 3900, "Avena arrollada fina", "x 1 kg");
  assert.ok(margen(p.desde10.precio, 3900) >= 20 - 0.01);
});

test("bolsón de 10 kg con los precios reales del 15/12", () => {
  const b = precioBolson([
    { producto: "Dátiles con carozo", presentacion: "x 1 kg", precio: 14000, costo: 6169 },
    { producto: "Maní repelado sin sal", presentacion: "x 1 kg", precio: 4900, costo: 2618 },
    { producto: "Avena arrollada fina", presentacion: "x 1 kg", precio: 4600, costo: 2427 },
    { producto: "Semillas de chía", presentacion: "x 1 kg", precio: 9400, costo: 5440 },
  ]);
  assert.ok(b);
  assert.ok(margen(b.total, b.costo) > 30);
  assert.ok(b.reventa > b.total);
  assert.equal(precioBolson([]), null);
});
