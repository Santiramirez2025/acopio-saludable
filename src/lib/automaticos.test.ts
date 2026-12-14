import { test } from "node:test";
import assert from "node:assert/strict";
import { automaticoActivo, motivoBloqueo } from "./automaticos";

const base = { automaticoSinRespuesta: false, enManosDePersona: false, santiagoEscribio: false, pedidoSinEntregar: false, escribioHace24h: false };

test("14/12: lo que no vende queda apagado de fábrica; lo que vende, prendido", () => {
  for (const n of ["recordatorio", "rescate-mudas", "aviso-despacho", "gracias-entrega"] as const) assert.equal(automaticoActivo(n, {}), false, n);
  for (const n of ["recompra", "promo-semanal", "vueltas", "reactivacion", "grafica-dia", "seguimiento", "organico"] as const) assert.equal(automaticoActivo(n, {}), true, n);
});

test("se prende y se apaga por variable, y «todos» apaga todo", () => {
  assert.equal(automaticoActivo("recordatorio", { AUTOMATICOS_PRENDER: "recordatorio" }), true);
  assert.equal(automaticoActivo("recompra", { AUTOMATICOS_APAGAR: "recompra" }), false);
  assert.equal(automaticoActivo("promo-semanal", { AUTOMATICOS_APAGAR: "todos", AUTOMATICOS_PRENDER: "promo-semanal" }), false);
});

test("un automático sin respuesta y no sale otro (Santiago, 14/12)", () => {
  assert.equal(motivoBloqueo(base), null);
  assert.match(motivoBloqueo({ ...base, automaticoSinRespuesta: true }) ?? "", /no contestó/);
});

test("nunca encima de Santiago ni con un pedido sin entregar", () => {
  assert.match(motivoBloqueo({ ...base, santiagoEscribio: true }) ?? "", /Santiago/);
  assert.match(motivoBloqueo({ ...base, enManosDePersona: true }) ?? "", /persona/);
  assert.match(motivoBloqueo({ ...base, pedidoSinEntregar: true }) ?? "", /pedido/);
});
