import { test } from "node:test";
import assert from "node:assert/strict";
import { avisarCambioNoCargado, puedeSumarAOrden } from "./sumar-pedido";

test("se suma al mismo pedido solo si está sin cobrar", () => {
  assert.equal(puedeSumarAOrden({ estado: "PENDIENTE_PAGO", pagadoAt: null }), true);
  assert.equal(puedeSumarAOrden({ estado: "PENDIENTE_PAGO" }), true);
});

test("a un pedido cobrado no se le suma nada solo (saldría como pagado sin cobrarse)", () => {
  assert.equal(puedeSumarAOrden({ estado: "PAGADO", pagadoAt: new Date() }), false);
  assert.equal(puedeSumarAOrden({ estado: "PAGADO", pagadoAt: null }), false);
  // Estado raro: pendiente pero con pagadoAt (confirmado a mano) → tampoco.
  assert.equal(puedeSumarAOrden({ estado: "PENDIENTE_PAGO", pagadoAt: "2026-11-27T10:00:00Z" }), false);
});

test("pedido que ya salió, entregado o cancelado: nada", () => {
  for (const estado of ["ENVIADO", "ENTREGADO", "CANCELADO"]) assert.equal(puedeSumarAOrden({ estado, pagadoAt: null }), false);
});

test("el aviso a Santiago cubre pendiente y cobrado, no lo que ya salió", () => {
  assert.equal(avisarCambioNoCargado("PENDIENTE_PAGO"), true);
  assert.equal(avisarCambioNoCargado("PAGADO"), true);
  assert.equal(avisarCambioNoCargado("ENVIADO"), false);
  assert.equal(avisarCambioNoCargado(null), false);
});

test("lo mismo sumado hace menos de 5 minutos no se vuelve a sumar (Olga, AS-00257: nuez x2)", async () => {
  const { yaSumadoRecien } = await import("./sumar-pedido");
  const ahora = Date.parse("2026-12-09T20:19:40Z");
  const ev = [{ nota: "Sumó por WhatsApp: Nuez Mariposa blanca light (+$ 24.500). Total nuevo $ 59.400", fecha: "2026-12-09T20:18:06Z" }];
  assert.equal(yaSumadoRecien(ev, "Nuez Mariposa blanca light", ahora), true);
  // Otro producto, o el mismo media hora después (pide otro kilo de verdad): se suma.
  assert.equal(yaSumadoRecien(ev, "Almendras Guara", ahora), false);
  assert.equal(yaSumadoRecien(ev, "Nuez Mariposa blanca light", ahora + 30 * 60_000), false);
  assert.equal(yaSumadoRecien([], "Nuez Mariposa blanca light", ahora), false);
});

test("ya sumado al pedido: el texto no la manda a tocar un botón que no existe (Olga, AS-00257)", async () => {
  const { textoTrasSumar } = await import("./sumar-pedido");
  const olga = "Dale, Olga. Te dejé 1 kg de nuez mariposa para sumar: $24.500, y va en el mismo viaje del viernes 11/12 sin costo de envío extra. Con eso el total queda en $59.400, y lo pagás cuando te llega. Tocá el botón para confirmarlo.";
  const r = textoTrasSumar(olga, 59400);
  assert.doesNotMatch(r, /bot[oó]n|toc[aá] el/i);
  assert.match(r, /\$59\.400/);
  assert.match(r, /Ya quedó sumado a tu pedido, no tenés que tocar nada\.$/);
  const r2 = textoTrasSumar("Perdón, Olga, te compliqué con lo del botón. Ahí abajo te quedó un botón para sumar el kilo de nuez mariposa ($24.500). Tocalo una vez y queda en el mismo viaje del viernes. Con eso el total es $59.400.", 59400);
  assert.doesNotMatch(r2, /bot[oó]n|tocalo/i);
  assert.match(r2, /total es \$59\.400/);
});

test("ya sumado: si el texto no habla de botones queda igual; si quedó vacío, dice el total", async () => {
  const { textoTrasSumar } = await import("./sumar-pedido");
  const bien = "Listo, Olga, ya te sumé 1 kg de nuez. Total $59.400 al recibir.";
  assert.equal(textoTrasSumar(bien, 59400), bien);
  assert.equal(textoTrasSumar("Tocá el botón.", 59400), "Ya quedó sumado a tu pedido: el total queda en $59.400, no tenés que tocar nada.");
});
