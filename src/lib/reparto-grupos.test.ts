import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaAgendada, grupoReparto, numeroDeGuia } from "./reparto-grupos";

const ahora = new Date("2027-01-01T22:00:00Z");
const p = (notas: string, mas: Partial<{ estado: string; medioPago: string; createdAt: Date }> = {}) => grupoReparto({ estado: "PENDIENTE_PAGO", medioPago: "AL_RECIBIR", createdAt: new Date("2026-12-30T12:00:00Z"), notas, ...mas }, ahora);

test("cada pedido en su grupo", () => {
  assert.equal(p("Venta por WhatsApp"), "ahora");
  assert.equal(p("ENTREGAR EL 20/01/2027 (vuelve a Córdoba) · Dirección…", { createdAt: new Date("2026-12-21T12:00:00Z") }), "programado");
  assert.equal(p("SEMANA DEL 4/1 · confirmado"), "programado");
  assert.equal(p("PAGADO $48.000. DESPACHADO 30/12 por Vía Cargo: GUÍA 999041339290, remito 9115", { medioPago: "TRANSFERENCIA" }), "despachado");
  assert.equal(p("YA LO RECIBIÓ el 30/12: falta marcarlo entregado"), "por-cerrar");
  assert.equal(p("Venta por WhatsApp", { createdAt: new Date("2026-12-10T12:00:00Z") }), "viejo");
  assert.equal(p("Venta por WhatsApp", { medioPago: "TRANSFERENCIA", createdAt: new Date("2026-12-27T12:00:00Z") }), "viejo");
});
test("lo agendado pasa solo a «ahora» cuando llega el día, aunque sea viejo", () => {
  const o = { estado: "PENDIENTE_PAGO", medioPago: "AL_RECIBIR", createdAt: new Date("2026-12-21T12:00:00Z"), notas: "ENTREGAR EL 20/01/2027" };
  assert.equal(grupoReparto(o, new Date("2027-01-19T20:00:00Z")), "programado");
  assert.equal(grupoReparto(o, new Date("2027-01-20T12:00:00Z")), "ahora");
  assert.equal(grupoReparto(o, new Date("2027-01-22T12:00:00Z")), "ahora");
});
test("fechas sin año y guía", () => {
  assert.equal(fechaAgendada("SEMANA DEL 4/1", new Date("2026-12-30T12:00:00Z"))?.toISOString().slice(0, 10), "2027-01-04");
  assert.equal(fechaAgendada("va el 28/12", ahora)?.toISOString().slice(0, 10), "2026-12-28");
  assert.equal(fechaAgendada("San Martín 850"), null);
  assert.equal(numeroDeGuia("GUÍA 999041339290, remito"), "999041339290");
});
