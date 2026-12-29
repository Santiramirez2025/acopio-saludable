import { test } from "node:test";
import assert from "node:assert/strict";
import { preguntaDondeEstan } from "./whatsapp-interactivo";

test("28/12: las formas reales de preguntar de dónde somos, que recibían la espera genérica", () => {
  for (const t of ["Hola de donde son?", "D donde son", "De donde son", "De que provincia", "Adonde estan ustedes", "Hola tenes un lugar físico", "Dónde están ubicados?", "Datiles mix de frutos de donde son"]) assert.equal(preguntaDondeEstan(t), true, t);
  for (const t of ["Soy de Córdoba capital", "Paysandú 1056 barrio América", "Quiero el Trío de 3 kilos", "Ok gracias", "De Santiago del Estero"]) assert.equal(preguntaDondeEstan(t), false, t);
});
