import { test } from "node:test";
import assert from "node:assert/strict";
import { envioPedidoWhatsapp, esRetiro } from "./envio-whatsapp";

test("AS-202: retiro en la YPF de Carlos Paz no suma el envío de la zona", () => {
  const r = envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 3000, costo: 0, medioPago: "AL_RECIBIR", retiro: true });
  assert.deepEqual(r, { envio: 0, propia: true, retiro: true });
});

test("un 0 viejo del bot en la zona no regala el envío: se cobra el de la zona", () => {
  const r = envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 3000, costo: 0, medioPago: "AL_RECIBIR" });
  assert.equal(r.envio, 3000);
  assert.equal(r.retiro, false);
});

test("Córdoba: $10.900 pague como pague (8/12); un $9.000 ya cotizado se respeta; correo: lo que se cotizó", () => {
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 10900, medioPago: "TRANSFERENCIA" }).envio, 10900);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 10900, medioPago: "AL_RECIBIR" }).envio, 10900);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 9000, medioPago: "AL_RECIBIR" }).envio, 9000);
  const correo = envioPedidoWhatsapp({ zonaPropia: false, capital: false, envioZona: 0, costo: 15500, medioPago: "TRANSFERENCIA" });
  assert.deepEqual(correo, { envio: 15500, propia: false, retiro: false });
});

test("esRetiro: explícito, o 0 a mano con «retira»/«YPF»; un 0 solo no", () => {
  assert.equal(esRetiro({ retiro: true }), true);
  assert.equal(esRetiro({ costoEnvio: 0, lugar: "Villa Carlos Paz", direccion: "Retira en la YPF del centro de Carlos Paz (vive en La Falda)" }), true);
  assert.equal(esRetiro({ costoEnvio: "0", lugar: "YPF centro" }), true);
  assert.equal(esRetiro({ costoEnvio: 0, lugar: "Villa Carlos Paz" }), false);
  assert.equal(esRetiro({ costoEnvio: 3000, direccion: "Retira en la YPF" }), false);
});

test("9/12: un costo imposible no se usa (AS-00255 envío = total; AS-00254 Córdoba con $5.000 de Carlos Paz)", () => {
  assert.equal(envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 10000, costo: 91200, medioPago: "AL_RECIBIR" }).envio, 10000);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 5000, costo: 13000, medioPago: "AL_RECIBIR" }).envio, 13000);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 5000, medioPago: "AL_RECIBIR" }).envio, 10900);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 109900, medioPago: "AL_RECIBIR" }).envio, 10900);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: null, medioPago: "AL_RECIBIR" }).envio, 10900);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: false, capital: true, envioZona: 0, costo: 6000, medioPago: "TRANSFERENCIA" }).envio, 6000);
});
