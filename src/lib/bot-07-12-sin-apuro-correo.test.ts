import { test } from "node:test";
import assert from "node:assert/strict";
import { ultimoEnvioFuePorCorreo } from "./pedido-charla";
import { planSinApuro } from "./whatsapp-interactivo";

test("7/12 Osmar (Alta Gracia): después de cotizar por correo, el «sin apuro» no promete pagar al recibir", () => {
  const historial: { de: "yo" | "acopio"; texto: string }[] = [
    { de: "acopio", texto: "Para Alta Gracia el envío va por correo, unos $15.500, y la compra mínima es $20.000." },
    { de: "yo", texto: "1kg de nuez cuanto sale como me la envian aca" },
    { de: "acopio", texto: "La nuez mariposa x 1 kg sale $24.500. A Alta Gracia va por correo, con unos $8.700 de envío: $33.200 en total. Se paga antes de despacharlo. Sale en 24 a 48 h hábiles y el correo tarda de 2 a 7 días hábiles." },
  ];
  assert.equal(ultimoEnvioFuePorCorreo(historial), true);
  const [s] = planSinApuro("Osmar", "https://x.com", ultimoEnvioFuePorCorreo(historial) ? "correo" : "propia");
  assert.ok(s.tipo === "texto" && !/cuando te llega|al recibir|Carlos Paz/.test(s.texto), s.tipo === "texto" ? s.texto : "");
});

test("7/12: si lo último que cotizamos fue el reparto propio, no se toma como correo", () => {
  assert.equal(ultimoEnvioFuePorCorreo([{ de: "acopio", texto: "Envío a Carlos Paz: $3.000 con cualquier pedido, y lo pagás al recibir." }]), false);
  assert.equal(ultimoEnvioFuePorCorreo([
    { de: "acopio", texto: "A Jesús María va por correo." },
    { de: "acopio", texto: "Envío a Carlos Paz: $3.000, te lo llevamos nosotros." },
  ]), false);
  assert.equal(ultimoEnvioFuePorCorreo([]), false);
});

test("15/12: lo último cotizado por Vía Cargo cuenta como envío fuera de la zona", () => {
  assert.equal(ultimoEnvioFuePorCorreo([{ de: "acopio", texto: "A Formosa el Kit Regalo ($ 99.000) te lo mandamos por Vía Cargo: el envío lo abonás vos al retirarlo." }]), true);
  assert.equal(ultimoEnvioFuePorCorreo([{ de: "acopio", texto: "A Alta Gracia va por correo. Se paga antes de despacharlo." }]), true);
});
