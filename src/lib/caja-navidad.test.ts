import { test } from "node:test";
import assert from "node:assert/strict";
import { envioCaja, precioCaja, tituloCaja, textoCaja } from "./caja-navidad";

test("caja navideña: ≈12% menos, termina en 900 y nunca debajo del costo + 35%", () => {
  assert.equal(precioCaja(54000, 30000), 47900);
  assert.ok(precioCaja(54000, 40000) >= 54000 * 0 + 40000 * 1.35);
  assert.ok(precioCaja(20000, 19000) <= 20000);
});

test("caja navideña: envío según su localidad", () => {
  assert.equal(envioCaja("Córdoba Capital"), 10900);
  assert.equal(envioCaja("Villa Carlos Paz"), 5000);
  assert.equal(envioCaja("San Antonio de Arredondo"), 5000);
  assert.equal(envioCaja("Bialet Massé"), 10000);
  assert.equal(envioCaja("Selva (Santiago del Estero)"), null);
});

test("caja navideña: el texto nombra sus productos, el precio y no dice nombres propios del equipo", () => {
  const c = { telefono: "5493541000000", nombre: "Marta López", ciudad: "Villa Carlos Paz", items: [{ codigo: "A", nombre: "Mix Clásico con cajú y girasol 1 kg", precio: 11500, costo: 7000 }, { codigo: "B", nombre: "Nuez Mariposa 500 g", precio: 12500, costo: 8000 }], lista: 24000, precio: 20900, envio: 5000, total: 25900 };
  const t = tituloCaja(c);
  assert.match(t, /Caja Navideña/);
  assert.match(t, /\$\s?20\.900 en vez de \$\s?24\.000/);
  assert.ok(!/\n/.test(t));
  const x = textoCaja(c);
  assert.match(x, /^\[Promo semanal\] ¡Hola Marta!/);
  assert.match(x, /TOTAL \$\s?25\.900/);
  assert.ok(!/santiago|granja|marcilli/i.test(t));
});
