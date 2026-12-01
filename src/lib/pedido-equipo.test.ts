import { test } from "node:test";
import assert from "node:assert/strict";
import { errorNoVendibles, renglonesNoVendibles } from "./pedido-equipo";
import { montoTransferenciaAlRecibir } from "./transferencia-zona";

test("pedido del equipo: fruta escurrida no publicada se nombra en vez de dar 500 (Mari 1/12)", () => {
  const xs = renglonesNoVendibles(
    [{ tipo: "producto", id: "LG-FRUTAESC-500", cantidad: 2 }],
    [{ tipo: "producto", id: "LG-FRUTAESC-500", nombre: "Fruta escurrida", disponible: false }],
  );
  assert.deepEqual(xs, ["Fruta escurrida · LG-FRUTAESC-500 (no está a la venta hoy)"]);
  assert.match(errorNoVendibles(xs), /No se creó el pedido.*Fruta escurrida/);
});

test("pedido del equipo: un renglón perdido en un pedido mixto también frena (no se crea con otro total)", () => {
  const xs = renglonesNoVendibles(
    [
      { tipo: "combo", id: "trio-de-frutos-secos", cantidad: 1 },
      { tipo: "producto", id: "XX-NOEXISTE", cantidad: 1 },
    ],
    [{ tipo: "combo", id: "trio-de-frutos-secos", nombre: "Trío", disponible: true }],
  );
  assert.deepEqual(xs, ["XX-NOEXISTE (no existe ese código)"]);
});

test("pedido del equipo: todo vendible, sin aviso", () => {
  assert.deepEqual(renglonesNoVendibles([{ tipo: "producto", id: "TG-NUEZ", cantidad: 1 }], [{ tipo: "producto", id: "TG-NUEZ", nombre: "Nuez", disponible: true }]), []);
});

test("alias al recibir respeta el precio del anuncio guardado como descuento (AS-00208: $41.600, no $46.400)", () => {
  // Trío de lista $30.000 + chía y semillas $12.000 = $42.000; descuento guardado $6.000 (anuncio a $24.000) + envío $3.000.
  // Sin descuento por transferencia sobre lo que no es el Trío, el monto es el total del pedido.
  const m = montoTransferenciaAlRecibir({ subtotal: 42600, base: 12600, baseConDescuento: 12600, envio: 3000, descuento: 4000, total: 41600 });
  assert.equal(m, 41600);
});

test("alias al recibir: con descuento por transferencia baja, pero nunca pasa el total", () => {
  assert.equal(montoTransferenciaAlRecibir({ subtotal: 20000, base: 20000, baseConDescuento: 18000, envio: 3000, descuento: 0, total: 23000 }), 21000);
  assert.equal(montoTransferenciaAlRecibir({ subtotal: 20000, base: 20000, baseConDescuento: 20000, envio: 3000, descuento: 0, total: 22900 }), 22900);
});
