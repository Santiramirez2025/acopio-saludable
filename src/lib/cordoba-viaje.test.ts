import { test } from "node:test";
import assert from "node:assert/strict";
import { proximoViajeCordoba, detalleEnvioCordoba } from "./cordoba-viaje";

test("8/12 20:40 (Santiago): lo que entra esta noche de Córdoba va mañana miércoles 9/12", () => {
  const v = proximoViajeCordoba(new Date("2026-12-09T00:10:00Z")); // 8/12 21:10 en Argentina
  assert.equal(v.dia, "miércoles");
  assert.equal(v.fecha.getUTCDate(), 9);
  assert.match(detalleEnvioCordoba("Córdoba Capital", new Date("2026-12-09T00:10:00Z")), /miércoles 9\/12/);
});


test("10/12: a Córdoba se va al día siguiente, de lunes a sábado; el domingo no", () => {
  const at = (iso: string) => new Date(iso);
  // jueves 10/12 23:30 → viernes 11/12
  assert.equal(proximoViajeCordoba(at("2026-12-11T02:30:00Z")).fecha.toISOString().slice(0, 10), "2026-12-11");
  // viernes 11/12 13:00 → sábado 12/12
  assert.equal(proximoViajeCordoba(at("2026-12-11T16:00:00Z")).fecha.toISOString().slice(0, 10), "2026-12-12");
  // sábado 12/12 → lunes 14/12 (domingo no hay)
  assert.equal(proximoViajeCordoba(at("2026-12-12T15:00:00Z")).fecha.toISOString().slice(0, 10), "2026-12-14");
  assert.equal(proximoViajeCordoba(at("2026-12-12T15:00:00Z")).dia, "lunes");
});

test("13/12: lo que se cierra antes de las 12 sale ese mismo día; el domingo y después de las 12, al día siguiente", () => {
  const at = (iso: string) => new Date(iso);
  // domingo 13/12 20:20 → lunes 14/12
  assert.equal(proximoViajeCordoba(at("2026-12-13T23:20:00Z")).fecha.toISOString().slice(0, 10), "2026-12-14");
  // domingo 13/12 10:00 → lunes (domingo no hay viaje)
  assert.equal(proximoViajeCordoba(at("2026-12-13T13:00:00Z")).fecha.toISOString().slice(0, 10), "2026-12-14");
  // lunes 14/12 11:59 → hoy lunes
  assert.equal(proximoViajeCordoba(at("2026-12-14T14:59:00Z")).fecha.toISOString().slice(0, 10), "2026-12-14");
  assert.match(detalleEnvioCordoba("Córdoba Capital", at("2026-12-14T14:59:00Z")), /hoy lunes 14\/12 a la tarde/);
  // lunes 14/12 12:00 → martes 15/12
  assert.equal(proximoViajeCordoba(at("2026-12-14T15:00:00Z")).fecha.toISOString().slice(0, 10), "2026-12-15");
  assert.match(detalleEnvioCordoba("Córdoba Capital", at("2026-12-14T15:00:00Z")), /mañana martes 15\/12/);
});
