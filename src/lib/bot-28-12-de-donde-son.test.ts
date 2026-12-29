import { test } from "node:test";
import assert from "node:assert/strict";
import { preguntaDondeEstan } from "./whatsapp-interactivo";

test("28/12: las formas reales de preguntar de dónde somos, que recibían la espera genérica", () => {
  for (const t of ["Hola de donde son?", "D donde son", "De donde son", "De que provincia", "Adonde estan ustedes", "Hola tenes un lugar físico", "Dónde están ubicados?", "Datiles mix de frutos de donde son"]) assert.equal(preguntaDondeEstan(t), true, t);
  for (const t of ["Soy de Córdoba capital", "Paysandú 1056 barrio América", "Quiero el Trío de 3 kilos", "Ok gracias", "De Santiago del Estero"]) assert.equal(preguntaDondeEstan(t), false, t);
});

test("28/12: si en el primer mensaje pregunta dónde estamos o quiere retirar, el Trío se lo contesta ahí mismo", async () => {
  const { textoComboSinIA } = await import("./whatsapp-interactivo");
  const pesos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  const base = { combo: { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos", precio: 29900, items: [] }, conTransferencia: null, nombre: null, sinCargoDesde: 0, envioZona: 5000, sitio: "https://x", pesos };
  for (const texto of ["Para retirar  dónde están?", "¡Hola! Quiero el Trío de 3 kilos. De dónde son?"]) {
    assert.match(textoComboSinIA({ ...base, texto })!, /Somos de Córdoba y no tenemos local para retirar: en Córdoba y Carlos Paz te lo llevamos nosotros \(envío \$5\.000\)/, texto);
  }
  assert.doesNotMatch(textoComboSinIA({ ...base, texto: "¡Hola! Quiero el Trío de 3 kilos" })!, /no tenemos local/);
});
