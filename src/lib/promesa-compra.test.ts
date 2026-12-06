import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaVuelta } from "./promesa-compra";

const en = (iso: string) => Date.parse(iso);

test("vuelta: «cuando cobre» en diciembre antes del 18 va el 19/12 (aguinaldo y jubilados)", () => {
  assert.equal(fechaVuelta("Cuando cobré compraré", en("2026-12-06T15:29:00Z")), "2026-12-19");
  assert.equal(fechaVuelta("cuando cobre te aviso", en("2026-11-12T15:00:00Z")), "2026-12-02");
  assert.equal(fechaVuelta("cuando cobre", en("2026-11-02T15:00:00Z")), "2026-11-05");
});

test("vuelta: «cobro el 10» va ese día; si ya pasó, el mes que viene", () => {
  assert.equal(fechaVuelta("yo cobro el 10, ahí te pido", en("2026-12-06T15:00:00Z")), "2026-12-10");
  assert.equal(fechaVuelta("cobro el 3", en("2026-12-06T15:00:00Z")), "2027-01-04"); // 3/1 es domingo → lunes
});

test("vuelta: «te aviso el lunes» → martes; «la semana que viene» → martes siguiente", () => {
  assert.equal(fechaVuelta("Te aviso el lunes", en("2026-12-05T23:22:00Z")), "2026-12-08");
  assert.equal(fechaVuelta("la semana que viene lo pido", en("2026-12-02T15:00:00Z")), "2026-12-08");
});

test("vuelta: aguinaldo, principio de mes, enero", () => {
  assert.equal(fechaVuelta("cuando cobre el aguinaldo", en("2026-12-06T15:00:00Z")), "2026-12-19");
  assert.equal(fechaVuelta("a principio de mes te compro", en("2026-12-06T15:00:00Z")), "2027-01-02");
  assert.equal(fechaVuelta("después de las fiestas", en("2026-12-06T15:00:00Z")), "2027-01-05");
});

test("vuelta: sin promesa o demasiado pronto, nada", () => {
  assert.equal(fechaVuelta("Ok gracias", en("2026-12-06T15:00:00Z")), null);
  assert.equal(fechaVuelta("no gracias", en("2026-12-06T15:00:00Z")), null);
  assert.equal(fechaVuelta("Te aviso el lunes", en("2026-12-06T15:00:00Z")), "2026-12-08");
  assert.equal(fechaVuelta("2 kilos el 5", en("2026-12-04T15:00:00Z")), null);
});
