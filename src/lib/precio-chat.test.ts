// 29/11 noche (Fernando, Silvia, Carlos AS-00198): el texto decía Trío $24.000 y el resumen del carrito debajo, $30.000.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lineasConPrecioChat, precioEnChat } from "./precio-chat";

const trio = { tipo: "combo" as const, id: "trio-de-frutos-secos", cantidad: 1, precioUnitario: 30000, subtotal: 30000, nombre: "Trío" };
const pasas = { tipo: "producto" as const, id: "LG-1", cantidad: 2, precioUnitario: 5900, subtotal: 11800, nombre: "Pasas" };

test("el Trío en el resumen del chat sale a $24.000 y el total baja lo mismo", () => {
  const r = lineasConPrecioChat([trio, pasas]);
  assert.equal(r.rebaja, 6000);
  assert.equal(r.lineas[0].subtotal, 24000);
  assert.equal(r.lineas[0].precioUnitario, 24000);
  assert.deepEqual(r.lineas[1], pasas);
});

test("dos Tríos: $48.000", () => {
  const r = lineasConPrecioChat([{ ...trio, cantidad: 2, subtotal: 60000 }]);
  assert.equal(r.lineas[0].subtotal, 48000);
  assert.equal(r.rebaja, 12000);
});

test("nunca sube un precio ni toca productos con el mismo id", () => {
  assert.equal(lineasConPrecioChat([{ ...trio, precioUnitario: 22000, subtotal: 22000 }]).rebaja, 0);
  assert.equal(lineasConPrecioChat([{ ...pasas, id: "trio-de-frutos-secos" }]).rebaja, 0);
});

test("precioEnChat: Trío $24.000, el resto su precio redondeado", () => {
  assert.equal(precioEnChat("trio-de-frutos-secos", 30000), 24000);
  assert.equal(precioEnChat("despensa-4-kilos", 30500.4), 30500);
});
