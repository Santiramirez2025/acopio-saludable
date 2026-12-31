import assert from "node:assert/strict";
import { test } from "node:test";
import { correo5kg, textoCorreo5kg } from "./costo-correo";
import { conEmbalaje } from "./envios/bultos";
import { cotizarEnvio } from "./envios/cotizar";
import { TABLA_EJEMPLO } from "./envios/tabla";

const cfg = { cpOrigen: "5152", entregaPropiaActiva: true, cpEntregaPropia: "5152", envioGratisDesde: null, tabla: TABLA_EJEMPLO };
const kilos = (g: number) => [{ pesoG: g, unidades: 1, excedido: false }];

test("31/12: el Trío (3 kg) paga el escalón de 5 kg, y el de 2,7 kg el de 3", async () => {
  assert.equal(conEmbalaje(kilos(3000))[0].pesoG, 3300);
  const [trio] = await cotizarEnvio(cfg, { cpDestino: "1425", provincia: "Ciudad Autónoma de Buenos Aires", bultos: kilos(3000), subtotal: 29900 }, []);
  assert.equal(trio.costo, 14893);
  assert.match(trio.nombre, /Correo Argentino/);
  const [chico] = await cotizarEnvio(cfg, { cpDestino: "1425", provincia: "Ciudad Autónoma de Buenos Aires", bultos: kilos(2700), subtotal: 26900 }, []);
  assert.equal(chico.costo, 9294);
});

test("31/12: el bot dice lo mismo que cobra el carrito", async () => {
  const [s, d] = await cotizarEnvio(cfg, { cpDestino: "5500", provincia: "Mendoza", bultos: kilos(3000), subtotal: 29900 }, []);
  assert.deepEqual(correo5kg("norte"), { sucursal: s.precio, domicilio: d.precio });
  assert.match(textoCorreo5kg("Mendoza"), /sucursal, o \$ 22\.000 a tu casa/);
  assert.match(textoCorreo5kg(), /según la provincia/);
  assert.doesNotMatch(textoCorreo5kg(), /34\.000/);
});

test("31/12: un bulto lleno no pasa el límite del correo por la caja", () => {
  assert.equal(conEmbalaje(kilos(25000))[0].pesoG, 25000);
});
