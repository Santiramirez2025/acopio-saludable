import test from "node:test";
import assert from "node:assert/strict";
import { palabrasClave } from "./asistente";

test("búsqueda 2/12 (Eduardo): «pasas de higos» busca el higo, no «pasa» + «higo»", () => {
  const g = palabrasClave("Hola amigo necesito pasas de higos");
  assert.ok(g.some((v) => v.includes("higo")), JSON.stringify(g));
  assert.ok(!g.some((v) => v.includes("pasa")), JSON.stringify(g));
  assert.ok(!palabrasClave("pasa de ciruela").flat().includes("pasa"));
});

test("búsqueda: «pasas de uva» sigue buscando pasas", () => {
  const g = palabrasClave("pasas de uva negras");
  assert.ok(g.some((v) => v.includes("pasa")), JSON.stringify(g));
});
