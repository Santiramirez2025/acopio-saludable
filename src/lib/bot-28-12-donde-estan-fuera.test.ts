import { test } from "node:test";
import assert from "node:assert/strict";
import { textoDondeEstanSinIA, celularFueraDeCordoba } from "./whatsapp-interactivo";

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;

test("28/12 Blanca (11): «Presio donde están» desde Buenos Aires no recibe el texto del reparto de Carlos Paz", () => {
  assert.equal(celularFueraDeCordoba("5491132874462"), true);
  assert.equal(celularFueraDeCordoba("5493512686758"), false);
  assert.equal(celularFueraDeCordoba("5493541636834"), false);
  assert.equal(celularFueraDeCordoba("fb.40872601912387534"), false);
  const t = textoDondeEstanSinIA({ nombre: "Blanca", sinCargoDesde: 0, envioZona: 5000, pesos, texto: "Presio donde están", telefono: "5491132874462" });
  assert.match(t, /Vía Cargo/);
  assert.match(t, /se paga antes/);
  assert.doesNotMatch(t, /al recibir|Carlos Paz el envío/);
});

test("28/12: dónde están desde Córdoba pregunta la ciudad y nombra Córdoba Capital", () => {
  const t = textoDondeEstanSinIA({ nombre: null, sinCargoDesde: 0, envioZona: 5000, pesos, texto: "donde estan?", telefono: "5493513991138" });
  assert.match(t, /Córdoba Capital y Carlos Paz/);
  assert.match(t, /¿De qué ciudad sos\?/);
  assert.match(t, /calle, número y barrio/);
});
