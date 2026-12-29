import { test } from "node:test";
import assert from "node:assert/strict";
import { preguntaCuandoLlega, respuestaCuandoLlega } from "./cuando-llega";

test("reconoce la pregunta por la hora y no confunde pedidos", () => {
  for (const t of ["Me podes decir a q hora llega", "A qué hora vienen?", "cuando llega mi pedido", "Falta mucho?", "Los estoy esperando", "Todavía no llegó", "vienen hoy?", "Lo traen hoy??", "Me lo entregan hoy?"]) assert.ok(preguntaCuandoLlega(t), t);
  for (const t of ["Ok", "Gracias los espero", "Quiero otro Trío, cuando llega?", "Cancelalo", "Cuánto sale?", "De 14hs a 18hs"]) assert.ok(!preguntaCuandoLlega(t), t);
});

test("la demora se explica con lo que pasa de verdad", () => {
  const b = { texto: "a qué hora llega?", dia: "hoy" as const, hora: 14, esCordoba: false, quedanEnCordoba: 3 };
  assert.match(respuestaCuandoLlega(b)!, /primero por Córdoba.*5 minutos antes/);
  assert.doesNotMatch(respuestaCuandoLlega({ ...b, quedanEnCordoba: 0 })!, /Córdoba/);
  assert.doesNotMatch(respuestaCuandoLlega({ ...b, esCordoba: true })!, /primero por Córdoba/);
  assert.match(respuestaCuandoLlega({ ...b, hora: 10 })!, /desde el mediodía/);
  assert.match(respuestaCuandoLlega({ ...b, dia: "manana" })!, /mañana/);
  assert.equal(respuestaCuandoLlega({ ...b, dia: "otro" }), null);
  assert.equal(respuestaCuandoLlega({ ...b, hora: 21 }), null);
});
