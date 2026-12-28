import { test } from "node:test";
import assert from "node:assert/strict";
import { asienteAlCierre } from "./whatsapp-interactivo";
import { yaLeDijimosQueVaPorCorreo } from "./atencion-reglas";

test("27/12 Josecito: «Ok» a «Cuando quieras avisame y lo dejamos listo» no confirma", () => {
  assert.equal(asienteAlCierre("Ok", "De nada. Cuando quieras avisame y lo dejamos listo para Ushuaia, sin apuro."), false);
});
test("27/12: la pregunta de cierre normal sigue confirmando", () => {
  assert.equal(asienteAlCierre("Ok", "Son $34.900 y lo pagás cuando te llega. ¿Lo dejamos listo?"), true);
});
test("27/12: si le dijimos Vía Cargo, es fuera de zona", () => {
  assert.equal(yaLeDijimosQueVaPorCorreo([{ de: "yo", texto: "Soy de ishuaia tdf." }, { de: "acopio", texto: "Dale, a Ushuaia va por Vía Cargo. El Trío sale $29.900" }]), true);
  assert.equal(yaLeDijimosQueVaPorCorreo([{ de: "acopio", texto: "Te lo llevamos mañana en el reparto del mediodía" }]), false);
});
