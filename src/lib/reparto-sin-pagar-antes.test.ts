import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { plazoZonaPropia } from "./salida-reparto";

// 10/12 (Tomi): en Carlos Paz y la zona se paga al recibir. El aviso de la ficha, el carrito y el plazo del
// checkout decían «si lo pagás antes de las 15» y le hacían creer al cliente que tenía que pagar antes.
const ar = (iso: string) => new Date(`${iso}-03:00`).getTime();

test("plazo de la zona en el checkout: habla de pedir antes de las 15, no de pagar", () => {
  const t = plazoZonaPropia("", ar("2026-12-10T11:00:00"));
  assert.match(t, /si se pide antes de las 15/);
  assert.doesNotMatch(t, /pag/i);
});

test("aviso del reparto (ficha y carrito): no le pide al cliente que pague antes", () => {
  const src = readFileSync(new URL("../components/AvisoReparto.tsx", import.meta.url), "utf8");
  const jsx = src.slice(src.indexOf("return ("));
  assert.doesNotMatch(jsx, /pag[aá]s/i);
  assert.match(jsx, /si lo pedís/);
});
