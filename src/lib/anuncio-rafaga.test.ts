import { test } from "node:test";
import assert from "node:assert/strict";
import { anuncioDeLaRafaga } from "./anuncio-rafaga";
import { anuncioDelTrio } from "./whatsapp-interactivo";

const clic = new Date("2026-12-09T17:59:13Z");
const ahora = new Date("2026-12-09T17:59:50Z").getTime();
const titulo = "3 kilos para todo el mes, en la puerta de tu casa 🏠";

test("Lia 9/12: el último mensaje de la ráfaga hereda el anuncio del Trío si no le contestamos", () => {
  const a = anuncioDeLaRafaga({ titulo, fecha: clic }, null, ahora);
  assert.deepEqual(a, { titulo, texto: null });
  assert.ok(anuncioDelTrio(a!.titulo));
});

test("si ya le contestamos después del clic, no se pega el anuncio otra vez", () => {
  assert.equal(anuncioDeLaRafaga({ titulo, fecha: clic }, new Date("2026-12-09T18:00:07Z"), ahora), null);
});

test("una respuesta vieja (antes del clic) no lo impide: volvió por un anuncio nuevo", () => {
  assert.deepEqual(anuncioDeLaRafaga({ titulo, fecha: clic }, new Date("2026-12-08T10:00:00Z"), ahora), { titulo, texto: null });
});

test("un clic de hace más de 6 horas sin respuesta no cuenta", () => {
  assert.equal(anuncioDeLaRafaga({ titulo, fecha: clic }, null, clic.getTime() + 7 * 3_600_000), null);
});

test("sin anuncio guardado, nada", () => {
  assert.equal(anuncioDeLaRafaga(null, null, ahora), null);
  assert.equal(anuncioDeLaRafaga({ titulo: null, fecha: clic }, null, ahora), null);
  assert.equal(anuncioDeLaRafaga({ titulo, fecha: null }, null, ahora), null);
});
