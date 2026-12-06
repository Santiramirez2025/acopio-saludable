// 6/12 (Adriana, AS-00223, Córdoba Capital): tocó «Sí, transfiero», después pasó el barrio y el pedido salió
// al recibir con $9.000. Lo último que eligió el cliente sobre el pago decide.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ultimaEleccionPago } from "./whatsapp-interactivo";

test("«Sí, transfiero» y después el barrio: eligió transferencia", () => {
  const hist = [
    { de: "acopio", texto: "Los $6.000 son si transferís antes del viaje, y los $9.000 si pagás cuando te llega. ¿Pagás por transferencia?" },
    { de: "yo", texto: "Sí, transfiero" },
    { de: "acopio", texto: "¿De qué barrio o ciudad sos?" },
    { de: "yo", texto: "Córdoba capital. Barrio Los Olmos, pegada a circunvalación" },
  ];
  assert.equal(ultimaEleccionPago(hist), "transferencia");
});

test("si después cambió a pagar al recibir, manda lo último", () => {
  assert.equal(ultimaEleccionPago([{ de: "yo", texto: "Sí, transfiero" }, { de: "yo", texto: "Mejor pago al recibir" }]), "al_recibir");
});

test("nuestros mensajes no cuentan como elección del cliente", () => {
  assert.equal(ultimaEleccionPago([{ de: "acopio", texto: "¿Pagás por transferencia? Si te transfiero…" }, { de: "yo", texto: "Barrio Talleres, Puerto Rico 2449" }]), null);
});

test("«ya te transferí» no es elegir (es comprobante)", () => {
  assert.equal(ultimaEleccionPago([{ de: "yo", texto: "ya te transferí" }]), null);
});
