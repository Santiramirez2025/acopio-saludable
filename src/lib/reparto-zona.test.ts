import { test } from "node:test";
import assert from "node:assert/strict";
import { vaAlReparto } from "./reparto-zona";
const o = (x: Partial<Parameters<typeof vaAlReparto>[0]>) => ({ estado: "PENDIENTE_PAGO", medioPago: "AL_RECIBIR", pagadoAt: null, ciudad: "Córdoba Capital", provincia: "Córdoba", calle: "Galeotti 971", ...x });
test("al reparto va solo lo de la zona", () => {
  for (const x of [{}, { ciudad: "Saldán", calle: "Calle Saldan Inchin 451, Saldán" }, { ciudad: "Estancia Vieja", calle: "Calle 146 manz 267" }, { ciudad: "Alta Gracia", calle: "Piedra Luna 33" }, { ciudad: "Carlos Paz", calle: "Berni 317", medioPago: "TRANSFERENCIA" }, { ciudad: "Huerta Grande", calle: "Paraná 884" }, { calle: "Entre Ríos 85" }])
    assert.ok(vaAlReparto(o(x)), JSON.stringify(x));
  for (const x of [{ ciudad: "Berisso", provincia: "Buenos Aires", calle: "Calle 29 y 165 n.º 4106, CP 1923, Berisso, Buenos Aires" }, { ciudad: "A confirmar", medioPago: "TRANSFERENCIA", calle: "Cañaveral 65" }, { ciudad: "Rosario", provincia: "Santa Fe", calle: "Mitre 2394" }])
    assert.ok(!vaAlReparto(o(x)), JSON.stringify(x));
});
