import { test } from "node:test";
import assert from "node:assert/strict";
import { detalleEnvioCordoba, proximoViajeCordoba, textoViajeCordoba } from "./cordoba-viaje";
import { notaViajeCordoba, proximoViajeCordoba as proximoViajeTexto } from "./salida-reparto";

// 7/12: el martes 8/12 es feriado y Santiago pasó ese viaje al lunes 7 y al viernes 11. A las 12:46 el bot le seguía
// diciendo a Ana María «sale en el viaje de mañana martes 8/12», y de madrugada a Isabel, Patricia, Adberto y Segundo;
// Graciela quedó cargada para el martes (AS-00230) y Nico tuvo que reprogramarla.
const ar = (iso: string) => new Date(`${iso}-03:00`);

test("lunes 7/12: el próximo viaje a Córdoba es el viernes 11/12, no el martes feriado", () => {
  const lunes = ar("2026-12-07T12:46:00");
  const v = proximoViajeCordoba(lunes);
  assert.equal(v.dia, "viernes");
  assert.equal(v.fecha.getUTCDate(), 11);
  assert.match(textoViajeCordoba(lunes), /viernes 11\/12/);
  assert.match(detalleEnvioCordoba("Córdoba Capital", lunes), /viernes 11\/12/);
  assert.doesNotMatch(detalleEnvioCordoba("Córdoba Capital", lunes), /martes 8\/12/);
  assert.equal(proximoViajeTexto(lunes.getTime()), "el viernes 11/12");
});

test("sábado 5/12 y domingo 6/12 tampoco ofrecen el martes 8/12", () => {
  assert.equal(proximoViajeTexto(ar("2026-12-05T10:00:00").getTime()), "el viernes 11/12");
  assert.equal(proximoViajeCordoba(ar("2026-12-06T21:00:00")).dia, "viernes");
});

test("la nota del vendedor avisa que el martes 8/12 es feriado y lo saca como próximo viaje", () => {
  const nota = notaViajeCordoba(ar("2026-12-07T09:00:00").getTime());
  assert.match(nota, /el próximo es el viernes 11\/12/);
  assert.match(nota, /martes 8\/12 es feriado: ese día NO hay viaje/);
  assert.doesNotMatch(nota, /próximo es mañana martes/);
});

test("pasado el feriado vuelve la regla de siempre: martes 15/12 y sin aviso de feriado", () => {
  const vie = ar("2026-12-11T21:00:00");
  assert.equal(proximoViajeTexto(vie.getTime()), "el martes 15/12");
  assert.equal(proximoViajeCordoba(vie).dia, "martes");
  assert.doesNotMatch(notaViajeCordoba(vie.getTime()), /feriado/);
});
