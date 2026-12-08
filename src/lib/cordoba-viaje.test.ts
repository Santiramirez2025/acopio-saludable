import { test } from "node:test";
import assert from "node:assert/strict";
import { proximoViajeCordoba, detalleEnvioCordoba } from "./cordoba-viaje";

test("8/12 20:40 (Santiago): lo que entra esta noche de Córdoba va mañana miércoles 9/12", () => {
  const v = proximoViajeCordoba(new Date("2026-12-09T00:10:00Z")); // 8/12 21:10 en Argentina
  assert.equal(v.dia, "miércoles");
  assert.equal(v.fecha.getUTCDate(), 9);
  assert.match(detalleEnvioCordoba("Córdoba Capital", new Date("2026-12-09T00:10:00Z")), /miércoles 9\/12/);
});

test("9/12: hasta las 14 se ofrece el miércoles; después, el viernes", () => {
  assert.equal(proximoViajeCordoba(new Date("2026-12-09T16:30:00Z")).dia, "miércoles"); // 13:30 AR
  assert.equal(proximoViajeCordoba(new Date("2026-12-09T17:30:00Z")).dia, "viernes"); // 14:30 AR
});
