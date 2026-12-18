import { test } from "node:test";
import assert from "node:assert/strict";
import { notaPedidoEnCamino } from "./salida-reparto";

const H = 3600_000;
const hoy11 = Date.parse("2026-12-18T14:00:00Z"); // 18/12 11:00 en Córdoba
test("18/12 (Móni AS-00178): un ENVIADO de otro día no dice «en el reparto de hoy» ni promete día", () => {
  const n = notaPedidoEnCamino("ENVIADO", "AS-00178", hoy11, null, Date.parse("2026-11-25T18:00:00Z"));
  assert.match(n, /PEDIDO PENDIENTE SIN DÍA/);
  assert.match(n, /NO le digas que está en el reparto de hoy/);
});
test("18/12: un ENVIADO de hoy sigue diciendo el reparto de hoy", () => {
  assert.match(notaPedidoEnCamino("ENVIADO", "AS-00320", hoy11, null, hoy11 - 2 * H), /PEDIDO EN EL REPARTO DE HOY/);
  assert.match(notaPedidoEnCamino("ENVIADO", "AS-00320", hoy11), /PEDIDO EN EL REPARTO DE HOY/); // sin fecha, como antes
});
