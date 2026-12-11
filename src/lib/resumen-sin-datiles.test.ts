import { test } from "node:test";
import assert from "node:assert/strict";
import { planWhatsapp } from "./whatsapp-interactivo";
import { REEMPLAZO_HOY } from "./stock-dia";

// 11/12 (Kiki, Malagueño): con el Trío yendo con granola, el resumen de texto decía
// «Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)». Tiene que salir con el nombre de hoy.
test("11/12: mientras el Trío va con granola, el resumen del pedido no nombra los dátiles", () => {
  const pedido = {
    camino: "/carrito?p=c-trio-de-frutos-secos*1",
    renglones: ["Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg) — $ 24.000"],
    total: "$ 24.000",
    conTransferencia: null,
    falta: null,
    envio: { costo: 10900, lugar: "Malagueño", propia: true, totalConEnvio: "$ 34.900", transferenciaConEnvio: null },
  };
  const plan = planWhatsapp({ texto: "Dale, a Malagueño el envío son $10.900. ¿Te lo dejo listo?" }, pedido as never);
  const cuerpo = plan.map((m) => ("cuerpo" in m ? m.cuerpo : "texto" in m ? m.texto : "")).join("\n");
  assert.match(cuerpo, /Trío de frutos secos/);
  if (REEMPLAZO_HOY["trio-de-frutos-secos"]) {
    assert.doesNotMatch(cuerpo, /dátiles/i);
    assert.match(cuerpo, /mix, pasas y granola/);
  }
});
