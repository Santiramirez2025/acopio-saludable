import { test } from "node:test";
import assert from "node:assert/strict";
import { tieneDireccion } from "./whatsapp-interactivo";
import { yaLeDijimos } from "./atencion-reglas";

test("23/12 Mariela: «Aa dale de 10» no es una dirección", () => {
  for (const t of ["Aa dale de 10", "dale de 10", "si a las 10", "ok listo 5"]) assert.equal(tieneDireccion(t), false, t);
  for (const t of ["Tupungato 553", "Alem 1012 esquina Los Gigantes", "Berni 317 Sol y Río"]) assert.equal(tieneDireccion(t), true, t);
});

test("23/12 Mariela: no se repite «Ya le aviso al cadete»", () => {
  const h = [{ de: "yo", texto: "los estoy esperando" }, { de: "acopio", texto: "¡Perdón por la espera, Mariela! Ya le aviso al cadete y te escribimos enseguida por acá 🙏" }];
  assert.equal(yaLeDijimos(h, "Ya le aviso al cadete"), true);
  assert.equal(yaLeDijimos([{ de: "yo", texto: "hola" }], "Ya le aviso al cadete"), false);
});
