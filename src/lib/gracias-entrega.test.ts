import { test } from "node:test";
import assert from "node:assert/strict";
import { automaticoActivo } from "./automaticos";
import { graciasAunVale, mensajesGracias } from "./despacho-texto";

const ahora = Date.parse("2026-12-15T18:00:00-03:00");

test("15/12: el gracias al entregar está prendido y se apaga por variable", () => {
  assert.equal(automaticoActivo("gracias-entrega", {}), true);
  assert.equal(automaticoActivo("gracias-entrega", { AUTOMATICOS_APAGAR: "gracias-entrega" }), false);
  assert.equal(automaticoActivo("gracias-entrega", { AUTOMATICOS_APAGAR: "todos" }), false);
});

test("solo para lo entregado de ahora en adelante: lo de antes no recibe nada", () => {
  assert.equal(graciasAunVale(new Date(ahora - 60_000), ahora), true);
  assert.equal(graciasAunVale(new Date(ahora - 3 * 3600_000), ahora), false);
  assert.equal(graciasAunVale(new Date(Date.parse("2026-12-15T17:52:00-03:00") - 24 * 3600_000), ahora), false);
  assert.equal(graciasAunVale(null, ahora), false);
});

test("el gracias habla del súper y no ofrece el 5%", () => {
  const [t] = mensajesGracias({ id: 1, nombre: "Olga Limandri", token: "x" });
  assert.match(t, /^¡Gracias, Olga! 💚 Que lo disfrutes\./);
  assert.match(t, /como en un súper/);
  assert.doesNotMatch(t, /5 ?%|etiquet/i);
});
