import test from "node:test";
import assert from "node:assert/strict";
import { cargoVecinaPorCp, cargoVecinaPorLugar, envioVecina } from "./envios/vecinas";
import { envioZonaPropia } from "./envio-zona";

test("vecinas 19/11: hasta 8 km sin cargo; 8 a 14 km $5.000; más lejos $7.000 (25/11)", () => {
  assert.equal(cargoVecinaPorLugar("Villa Carlos Paz"), 0);
  assert.equal(cargoVecinaPorLugar("San Antonio 450, Carlos Paz"), 0);
  assert.equal(cargoVecinaPorLugar("San Antonio de Arredondo"), 0);
  assert.equal(cargoVecinaPorLugar("Mayu Sumaj"), 5000);
  assert.equal(cargoVecinaPorLugar("Icho Cruz"), 7000);
  assert.equal(cargoVecinaPorLugar("Bialet Massé"), 7000);
  assert.equal(cargoVecinaPorLugar("Tanti"), 7000);
  assert.equal(cargoVecinaPorLugar("Cuesta Blanca"), 7000);
  assert.equal(cargoVecinaPorCp("5152"), 0);
  assert.equal(cargoVecinaPorCp("X5153"), 0);
  assert.equal(cargoVecinaPorCp("5155"), 7000);
  assert.equal(cargoVecinaPorCp("5158"), 7000);
});

test("vecinas: el cargo se cobra siempre, y el chat cotiza lo mismo", () => {
  assert.equal(envioVecina(5000, 25000), 5000);
  assert.equal(envioVecina(5000, 60000), 5000);
  const cfg = { compraMinimaPropia: 20000, envioBajoMinimo: 3000, plazoEntregaPropia: "hoy desde las 16" };
  assert.equal(envioZonaPropia(cfg as never, "Tanti", 25000).costo, 7000);
  assert.equal(envioZonaPropia(cfg as never, "Tanti", 61000).costo, 7000);
  assert.equal(envioZonaPropia(cfg as never, "Villa Carlos Paz", 25000).costo, 0);
});
