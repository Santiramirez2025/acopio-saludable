import { test } from "node:test";
import assert from "node:assert/strict";
import { cuentasKitChat, esPunillaNorte } from "./kit-chat";
import { PLAZO_CORREO } from "./envio-zona";

test("27/12: Huerta Grande paga $15.000 de envío del kit", () => {
  assert.equal(esPunillaNorte("Paraná 884 huerta grande parque"), true);
  assert.equal(cuentasKitChat({ zona: "vcp", caja: false }, "Carolina de Vega Paraná 884 huerta grande").envio, 15000);
  assert.equal(cuentasKitChat({ zona: "vcp", caja: false }, "Villa Carlos Paz").envio, 5000);
});
test("27/12: a los de otras provincias se les ofrece la entrega donde se alojan", () => {
  assert.match(PLAZO_CORREO, /vacaciones por Carlos Paz o Córdoba/);
});
