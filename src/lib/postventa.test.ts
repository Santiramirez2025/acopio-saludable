import { test } from "node:test";
import assert from "node:assert/strict";
import { ofertaPostventa, textoPostventa, esPostventa, VENTANA_POSTVENTA, puedeSalirPostventa } from "./postventa-reglas";
import { automaticoActivo, motivoBloqueo, PREFIJOS_AUTOMATICOS } from "./automaticos";

const mix = { codigo: "LG-MIX", producto: "Mix Clásico con cajú", presentacion: "x 1 kg", cantidad: 1, comboSlug: null };
const trio = { codigo: "t", producto: "Trío de frutos secos", presentacion: "3 kg", cantidad: 1, comboSlug: "trio-de-frutos-secos" };
const regalo = { codigo: "k", producto: "Kit Regalo", presentacion: "", cantidad: 1, comboSlug: "regalo-navideno" };
const dic15 = Date.parse("2026-12-15T15:00:00-03:00");
const ene10 = Date.parse("2027-01-10T15:00:00-03:00");

test("postventa prendida con el sí de Santiago, pero solo sale con la plantilla aprobada por Meta", () => {
  assert.equal(automaticoActivo("postventa", {}), true);
  assert.equal(automaticoActivo("postventa", { AUTOMATICOS_APAGAR: "postventa" }), false);
  assert.equal(automaticoActivo("postventa", { AUTOMATICOS_APAGAR: "todos" }), false);
  assert.equal(puedeSalirPostventa(true, "APPROVED"), true);
  assert.equal(puedeSalirPostventa(true, "PENDING"), false);
  assert.equal(puedeSalirPostventa(true, null), false);
  assert.equal(puedeSalirPostventa(false, "APPROVED"), false);
});

test("la pregunta de postventa cuenta como automático: si no contesta, no sale otro", () => {
  assert.ok(PREFIJOS_AUTOMATICOS.includes("post."));
  assert.ok(esPostventa("post.q1.279.123"));
  assert.equal(motivoBloqueo({ automaticoSinRespuesta: true, enManosDePersona: false, santiagoEscribio: false, pedidoSinEntregar: false, escribioHace24h: false }), "ya le salió un automático y no contestó");
});

test("la oferta sigue a lo que compró y al momento", () => {
  assert.match(ofertaPostventa([mix], dic15), /Kit Regalo/);
  assert.match(ofertaPostventa([regalo], dic15), /dátiles/);
  assert.match(ofertaPostventa([mix], ene10), /Trío/);
  assert.match(ofertaPostventa([trio], ene10), /repetir/);
});

test("1/1: la postventa es una línea, sin lista de productos ni saludo doble", () => {
  const t = textoPostventa({ id: 279, numero: "AS-00279", items: [mix], hoyMs: ene10 });
  assert.match(t, /^\[Postventa pedido AS-00279 \(id 279\)\] ¡Hola! Te escribimos de Acopio por tu pedido AS-00279\. ¿Llegó todo bien\?/);
  const visible = t.replace(/\[[^\]]*\]/g, "").trim();
  assert.ok(visible.length < 90, visible);
  assert.doesNotMatch(t, /\$\s?\d/);
  assert.ok(VENTANA_POSTVENTA.desde < VENTANA_POSTVENTA.hasta && VENTANA_POSTVENTA.hasta < 20);
});
