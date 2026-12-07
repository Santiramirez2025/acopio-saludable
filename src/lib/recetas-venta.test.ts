import { test } from "node:test";
import assert from "node:assert/strict";
import { RECETAS, codigosDeReceta, ingredientesEnVenta } from "./recetas";

const barritas = RECETAS.find((r) => r.slug === "barritas-de-amaranto-y-miel")!;

test("7/12 receta con Google: sin amaranto pop se ofrece quinoa pop, y la pasta de maní se puede comprar", () => {
  const ing = ingredientesEnVenta(barritas.ingredientes, new Set(["TG-QUINOAPOP", "LG-MIEL", "TG-MIXCG", "LG-PMANI-NATURAL"]));
  const amaranto = ing.find((i) => i.que === "Amaranto popeado")!;
  assert.deepEqual(amaranto.venta, { codigo: "TG-QUINOAPOP", que: "Quinoa pop", reemplazo: true });
  assert.equal(ing.find((i) => i.que === "Pasta de maní")!.venta?.codigo, "LG-PMANI-NATURAL");
  assert.equal(ing.find((i) => i.que === "Sal")!.venta, undefined);
});

test("7/12 con el principal publicado no se ofrece la alternativa", () => {
  const ing = ingredientesEnVenta(barritas.ingredientes, new Set(["LG-AMARANTOPOP", "TG-QUINOAPOP"]));
  assert.deepEqual(ing.find((i) => i.que === "Amaranto popeado")!.venta, { codigo: "LG-AMARANTOPOP", que: "Amaranto popeado", reemplazo: false });
});

test("7/12 sin principal ni alternativa no se dice que lo tenemos", () => {
  const ing = ingredientesEnVenta(barritas.ingredientes, new Set());
  assert.ok(ing.every((i) => i.venta === undefined));
});

test("7/12 se piden principal y alternativa de una vez, sin repetir", () => {
  const c = codigosDeReceta(barritas);
  assert.ok(c.includes("LG-AMARANTOPOP") && c.includes("TG-QUINOAPOP"));
  assert.equal(c.length, new Set(c).size);
});

test("7/12 ninguna receta usa el código viejo de la granola (TG-GTRAD da 404)", () => {
  assert.ok(RECETAS.every((r) => !codigosDeReceta(r).includes("TG-GTRAD") && !r.productos.includes("TG-GTRAD")));
});
