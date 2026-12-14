import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { faltaHoy } from "./stock-dia";

// 5/12: llegaron los dátiles, pero la regla fija «SIN DÁTILES ESTA SEMANA» seguía en el prompt
// y el bot le dijo a Marcela y a Pochi que el Trío «va con granola en lugar de dátiles».
test("5/12: la regla «sin dátiles» del vendedor solo entra mientras falten dátiles", () => {
  const fuente = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  const linea = fuente.split("\n").find((l) => l.includes("SIN DÁTILES ESTA SEMANA"));
  assert.ok(linea, "la regla existe para cuando vuelvan a faltar");
  assert.match(linea!, /faltaHoy\("Dátiles"\)\s*\?/);
});


test("14/12: hoy hay dátiles (el Trío vuelve a ir con dátiles, sin granola)", () => {
  assert.equal(faltaHoy("Dátiles"), false);
});
