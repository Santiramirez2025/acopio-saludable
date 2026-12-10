import { test } from "node:test";
import assert from "node:assert/strict";
import { sinPerfecto, sinPromesaDeLlamada } from "./sin-perfecto";

// 10/12 (Laura): casos reales de 7 días en que el bot prometió una llamada que nadie hizo.
test("no promete llamadas: los cuatro casos reales", () => {
  assert.equal(
    sinPromesaDeLlamada("Dale, Ester. Te llamamos en un rato. Mientras, si querés dejar el kilo de nuez armado, avisame."),
    "Dale, Ester. Una persona del equipo te escribe por acá. Mientras, si querés dejar el kilo de nuez armado, avisame.",
  );
  assert.equal(
    sinPromesaDeLlamada("Listo, Osvaldo, te llamamos al 3616426061 en un rato. Si querés que el Trío salga el viernes, confirmalo."),
    "Listo, Osvaldo, una persona del equipo te escribe por acá. Si querés que el Trío salga el viernes, confirmalo.",
  );
  assert.equal(sinPromesaDeLlamada("Dale, te llamamos en un rato. ¿Te lo dejo listo?"), "Dale, una persona del equipo te escribe por acá. ¿Te lo dejo listo?");
  assert.equal(sinPromesaDeLlamada("Dale, Marta, te llamamos en un rato."), "Dale, Marta, una persona del equipo te escribe por acá.");
  assert.equal(sinPromesaDeLlamada("Te vamos a llamar enseguida."), "Una persona del equipo te escribe por acá.");
});

test("no toca frases que no son promesas de llamada", () => {
  for (const t of [
    "¿Cuál te llamó la atención?",
    "¿Qué te llama la atención del Trío?",
    "Listo, quedó para el martes 10 h. Santiago te llama a este número.",
    "¿Cómo te llamás?",
    "Ojalá te llamen un montón 😄",
  ]) assert.equal(sinPromesaDeLlamada(t), t);
});

test("sinPerfecto también saca la promesa de llamada (es lo que pasa por todo lo saliente)", () => {
  assert.equal(sinPerfecto("Perfecto, te llamamos en un rato."), "Genial, una persona del equipo te escribe por acá.");
});
