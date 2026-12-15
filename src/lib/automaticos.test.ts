import { test } from "node:test";
import assert from "node:assert/strict";
import { automaticoActivo, motivoBloqueo } from "./automaticos";

const base = { automaticoSinRespuesta: false, enManosDePersona: false, santiagoEscribio: false, pedidoSinEntregar: false, escribioHace24h: false };

test("15/12: de fábrica solo salen postventa y venta en frío; los empujones a quien no compró, apagados", () => {
  for (const n of ["recordatorio", "rescate-mudas", "aviso-despacho", "gracias-entrega", "seguimiento", "reactivacion", "grafica-dia"] as const)
    assert.equal(automaticoActivo(n, {}), false, n);
  for (const n of ["recompra", "promo-semanal", "vueltas", "regalo", "caja-navidad", "organico"] as const) assert.equal(automaticoActivo(n, {}), true, n);
});

test("15/12: «Te guardamos tu pedido» ya no sale solo (seguimiento y recordatorio apagados)", () => {
  assert.equal(automaticoActivo("seguimiento", {}), false);
  assert.equal(automaticoActivo("recordatorio", {}), false);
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
