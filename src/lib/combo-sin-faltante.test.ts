import { test } from "node:test";
import assert from "node:assert/strict";
import { combosParaOfrecer, primeroTrioDeLaManana } from "./faltante-web";
import { temaDe } from "./combos-tema";

const it = (...ps: string[]) => ps.map((producto) => ({ producto: { producto } }));
const datiles = [{ etiqueta: "Dátiles" }];
const desayuno = { slug: "trio-del-desayuno", disponible: true, items: it("Mix de semillas x 1 kg", "Dátiles con carozo x 1 kg", "Pasas de uva x 1 kg") };
const frutos = { slug: "trio-de-frutos-secos", disponible: true, items: it("Mix clásico con cajú y girasol x 1 kg", "Dátiles con carozo x 1 kg", "Pasas de uva x 1 kg") };
const manana = { slug: "trio-de-la-manana", disponible: true, items: it("Mix clásico con cajú y girasol x 1 kg", "Avena x 1 kg", "Granola x 1 kg") };
const alacena = { slug: "alacena-de-frutos-secos", disponible: true, items: it("Nuez mariposa x 1 kg", "Pasas de uva x 1 kg") };

test("29/11 María: sin dátiles, el Trío del desayuno y el de frutos secos no se ofrecen", () => {
  const r = combosParaOfrecer([desayuno, frutos, manana, alacena, { ...alacena, slug: "x", disponible: false }], datiles, {});
  assert.deepEqual(r.map((c) => c.slug), ["trio-de-la-manana", "alacena-de-frutos-secos"]);
});

test("con dátiles de vuelta, todo vuelve solo", () => {
  assert.equal(combosParaOfrecer([desayuno, frutos, manana], []).length, 3);
});

test("piden el Trío sin dátiles: va primero el Trío de la mañana", () => {
  const ofrecibles = combosParaOfrecer([desayuno, frutos, manana, alacena], datiles, {});
  assert.deepEqual(primeroTrioDeLaManana(true, ofrecibles, [alacena]).map((c) => c.slug), ["trio-de-la-manana", "alacena-de-frutos-secos"]);
  assert.deepEqual(primeroTrioDeLaManana(false, ofrecibles, [alacena]).map((c) => c.slug), ["alacena-de-frutos-secos"]);
});

test("con el Trío de frutos secos ofrecible, no se reemplaza", () => {
  const ofrecibles = combosParaOfrecer([frutos, manana], []);
  assert.deepEqual(primeroTrioDeLaManana(true, ofrecibles, [frutos]).map((c) => c.slug), ["trio-de-frutos-secos"]);
});

test("desayuno: sin dátiles, el primero que queda es el Trío de la mañana", () => {
  const slugs = temaDe("algo para el desayuno")?.slugs ?? [];
  const ofrecibles = combosParaOfrecer([desayuno, manana], datiles);
  assert.equal(slugs.map((s) => ofrecibles.find((c) => c.slug === s)).find(Boolean)?.slug, "trio-de-la-manana");
});
