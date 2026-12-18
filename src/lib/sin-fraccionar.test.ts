// 18/12 (Santiago): «paso a comprar solo paquete». La web y el bot no dicen que fraccionamos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVISO_SIN_TACC } from "./filtros-producto";

const PUBLICOS = [
  "src/app/(tienda)/layout.tsx",
  "src/app/(tienda)/page.tsx",
  "src/app/(tienda)/producto/[codigo]/page.tsx",
  "src/app/(tienda)/recetas/[slug]/page.tsx",
  "src/app/(tienda)/nosotros/page.tsx",
  "src/app/(tienda)/mayorista/page.tsx",
  "src/app/(tienda)/cambios-y-devoluciones/page.tsx",
  "src/app/(tienda)/sin-tacc-carlos-paz/page.tsx",
  "src/app/api/presupuesto-imagen/route.tsx",
  "src/lib/lista-precios-imagen.ts",
  "src/lib/super-chat.ts",
  "src/lib/ficha-viva.ts",
  "src/lib/ficha-editorial.ts",
  "src/lib/galeria.ts",
  "src/lib/whatsapp-plantillas.ts",
];
const PROHIBIDO = /fraccionamos|fraccionad[oa]s? en el d[ií]a|reci[eé]n fraccionad|lo fracciona|fraccionado fresco/i;

test("18/12: ningún texto al cliente dice que fraccionamos", () => {
  for (const f of PUBLICOS) {
    const lineas = readFileSync(f, "utf-8").split("\n").filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.includes("{/*"));
    const mal = lineas.filter((l) => PROHIBIDO.test(l));
    assert.deepEqual(mal, [], f);
  }
});

test("18/12: el aviso sin TACC sigue y depende del rótulo del envase original", () => {
  assert.match(AVISO_SIN_TACC, /rotulados sin TACC o sin gluten por su fabricante/);
  assert.match(AVISO_SIN_TACC, /envase original/);
  assert.doesNotMatch(AVISO_SIN_TACC, /fraccion/i);
});

test("18/12: el bot tiene prohibido decir que fraccionamos y no ofrece mezclas a medida", () => {
  const v = readFileSync("src/lib/vendedor.ts", "utf-8");
  assert.match(v, /FRACCIONADO \(Santiago, 18\/12\): nunca digas que fraccionamos/);
  assert.doesNotMatch(v, /Nosotros fraccionamos/);
  assert.doesNotMatch(v, /fraccionado y rotulado en el momento|sale \$X el kilo, fraccionada/);
});
