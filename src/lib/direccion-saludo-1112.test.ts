import { test } from "node:test";
import assert from "node:assert/strict";
import { soloDireccion } from "./whatsapp-interactivo";

test("11/12 AS-00268: «Buen día Nico !! Sucre 251 piso 3 dpto. B» guarda solo la calle", () => {
  assert.equal(soloDireccion("Buen día Nico !! Sucre 251 piso 3 dpto. B"), "Sucre 251 piso 3 dpto. B");
  assert.equal(soloDireccion("Buenos días, Martina. Bulnes 4188 Yofre Sur"), "Bulnes 4188 Yofre Sur");
  assert.equal(soloDireccion("Hola Juan, Pasteur 221 Villa Suiza"), "Pasteur 221 Villa Suiza");
});

test("el saludo se va pero la calle queda entera", () => {
  assert.equal(soloDireccion("Buenas tardes Belgrano 120"), "Belgrano 120");
  assert.equal(soloDireccion("Buenas, Av. Colón 1200"), "Av. Colón 1200");
  assert.equal(soloDireccion("Hola, Pasteur 221"), "Pasteur 221");
  assert.equal(soloDireccion("Sucre 251 piso 3"), "Sucre 251 piso 3");
  assert.equal(soloDireccion("Hola! Barrio, Los Aromas mz 105 lote 9"), "Barrio, Los Aromas mz 105 lote 9");
});
