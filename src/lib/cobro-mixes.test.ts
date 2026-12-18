import { test } from "node:test";
import assert from "node:assert/strict";
import { cobraAntes, instruccionTrioMixes, medioDeCierre, pidioPagarAlRecibir, textoTrioMixes } from "./trio-mixes";
import { textoDescuentoTransferencia } from "./cobro";
import { decidirComprobante } from "./comprobante";
import { planWhatsapp } from "./whatsapp-interactivo";

const MIXES = "/carrito?p=c-trio-de-mixes-3-kg*1";
const HAY = { activo: true, disponible: true, faltan: [] };
const pedidoCba = {
  camino: MIXES, renglones: ["Trío de Mixes (3 kg) — $ 29.000"], total: "$ 29.000", conTransferencia: null, falta: null,
  envio: { lugar: "Córdoba Capital", costo: 10900, propia: true, zonaPropia: false, detalle: "Envío a Córdoba Capital $10.900", totalConEnvio: "$ 39.900", transferenciaConEnvio: null },
};

test("cobro Trío de Mixes · paga por transferencia: no se ofrece al recibir; al cerrar, datos para pagar y sin descuento inventado", () => {
  for (const zona of ["capital", "propia"] as const) {
    assert.doesNotMatch(textoTrioMixes({ estado: HAY, zona, envio: zona === "capital" ? 10900 : 5000 }), /al recibir|cuando te llega|efectivo/i);
  }
  assert.match(instruccionTrioMixes({ estado: HAY }), /NO ofrezcas pagar al recibir/);
  assert.equal(medioDeCierre("AL_RECIBIR", MIXES, ["Hola info", "Córdoba Capital", "Sí, dejalo listo"]), "TRANSFERENCIA");
  const resumen = JSON.stringify(planWhatsapp({ texto: "Son $39.900 con el envío." } as never, pedidoCba as never));
  assert.doesNotMatch(resumen, /Lo pagás cuando te lo llevamos|al recibir/i);
  assert.match(resumen, /transferencia o Mercado Pago/);
  assert.equal(textoDescuentoTransferencia(8, 0), ""); // solo combos de precio único: sin «8% de descuento»
  assert.match(textoDescuentoTransferencia(8, 12000), /8% de descuento/);
});

test("cobro Trío de Mixes · pide pagar al recibir: se acepta sin insistir", () => {
  assert.equal(pidioPagarAlRecibir(["¿Puedo pagar cuando me llega?"]), true);
  assert.equal(pidioPagarAlRecibir(["pago en efectivo al cadete"]), true);
  assert.equal(medioDeCierre("AL_RECIBIR", MIXES, ["Córdoba", "lo pago al recibir"]), "AL_RECIBIR");
  assert.match(instruccionTrioMixes({ estado: HAY }), /pide pagar al recibir, decí que sí sin insistir/);
  // El Trío de dátiles no cambia: sigue al recibir.
  assert.equal(cobraAntes("/carrito?p=c-trio-de-frutos-secos*1"), false);
  assert.equal(medioDeCierre("AL_RECIBIR", "/carrito?p=c-trio-de-frutos-secos*1", ["sí"]), "AL_RECIBIR");
});

test("cobro Trío de Mixes · manda el comprobante: se anota en su pedido sin marcarlo pagado", () => {
  const pedido = { id: 400, estado: "PENDIENTE_PAGO", total: 39900, notas: "Venta por WhatsApp" };
  const ok = decidirComprobante([pedido], { esComprobante: true, monto: 39900, fecha: "18/12", destinatario: "Acopio", operacion: "123" });
  assert.equal(ok.tipo, "coincide");
  assert.match(ok.nota ?? "", /SIN VERIFICAR/);
  const mal = decidirComprobante([pedido], { esComprobante: true, monto: 29000, fecha: "18/12", destinatario: "Acopio", operacion: "124" });
  assert.equal(mal.tipo, "revisar");
});
