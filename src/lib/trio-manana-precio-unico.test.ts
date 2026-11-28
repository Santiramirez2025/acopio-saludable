import { test } from "node:test";
import assert from "node:assert/strict";
import { baseTransferencia, esPrecioFijo } from "./precio-fijo";

test("28/11: el Trío de la mañana vale $24.000 con cualquier medio (sin descuento por transferencia)", () => {
  assert.ok(esPrecioFijo("trio-de-la-manana"));
  assert.ok(esPrecioFijo("trio-de-frutos-secos"));
  assert.ok(!esPrecioFijo("alacena-de-frutos-secos"));
  const trio = [
    { comboSlug: "trio-de-la-manana", importe: 9188.12 },
    { comboSlug: "trio-de-la-manana", importe: 7406.4 },
    { comboSlug: "trio-de-la-manana", importe: 7405.48 },
  ];
  assert.equal(baseTransferencia(trio), 0);
  assert.equal(baseTransferencia([...trio, { comboSlug: null, importe: 5900 }]), 5900);
});
