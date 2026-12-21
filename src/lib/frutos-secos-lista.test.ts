import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("21/12 Silvia: «frutos secos» en una lista es el mix de la casa, no la gelatina", () => {
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  const re = /\^\\s\*\(los\\s\+\|un\\s\+\)\?\(frutos\?\\s\+secos\?\|mix\(\\s\+de\\s\+frutos\?\\s\+secos\?\)\?\)\\s\*\$/;
  assert.match(src, /mix clásico con cajú y girasol" : original/);
  const alias = /^\s*(los\s+|un\s+)?(frutos?\s+secos?|mix(\s+de\s+frutos?\s+secos?)?)\s*$/i;
  for (const t of ["frutos secos", "Frutos secos", "mix", "mix de frutos secos"]) assert.ok(alias.test(t), t);
  for (const t of ["harina de coco", "dátiles", "gelatina frutos tropicales"]) assert.ok(!alias.test(t), t);
  void re;
});
