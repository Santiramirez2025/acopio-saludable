import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 12/12 (calidad: Noemí, Bialet Massé, AS-00278): el bot le escribió «$24.000 más $3.000 de envío, $27.000»
// mientras el resumen decía $10.000. Desde el 8/12 Carlos Paz es $5.000: el prompt no puede traer el $3.000
// como precio vigente (solo como historia: «antes $3.000», «se le quiso cobrar $3.000»).
test("12/12: el prompt del vendedor no da $3.000 de envío como precio de hoy", () => {
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  assert.ok(!/\(\$3\.000 en Carlos Paz\)/.test(src));
  assert.ok(!/env[ií]o (es|son|de) \$3\.000/i.test(src));
});
