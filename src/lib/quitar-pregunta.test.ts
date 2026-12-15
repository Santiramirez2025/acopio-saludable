import { test } from "node:test";
import assert from "node:assert/strict";
import { quitarPregunta } from "./quitar-pregunta";

const PREG_LUGAR = /\s*¿[^?]*\b(de qu[eé] (barrio|ciudad|zona|localidad)|en qu[eé] (barrio|ciudad|zona)|sos de (villa )?carlos paz|de d[oó]nde (sos|son|me escrib))[^?]*\?/gi;
const PREG_CIERRE = /\s*¿[^?]*\b(te lo (dejo|dejamos) (listo|armado|as[ií])|te lo armo|te lo armamos)[^?]*\?/gi;

test("saca la pregunta repetida cuando es una pregunta entera", () => {
  assert.equal(quitarPregunta("El Trío sale $24.000. ¿De qué ciudad sos?", PREG_LUGAR), "El Trío sale $24.000.");
  assert.equal(quitarPregunta("Listo. ¿Te lo armamos?", PREG_CIERRE), "Listo.");
});

test("no se come media frase: el caso de Marizol (15/12)", () => {
  const t = "El Trío trae 1 kg de mix, 1 kg de dátiles y 1 kg de pasas: $24.000. ¿Te lo mando con envío a tu ciudad (sos de Carlos Paz? $15.500) son $39.500, se paga antes de despachar.";
  assert.equal(quitarPregunta(t, PREG_LUGAR), t);
});

test("no cruza de una oración a otra", () => {
  const t = "¿Lo querés para hoy. Te cuento que de qué ciudad sos depende el envío?";
  assert.equal(quitarPregunta(t, PREG_LUGAR), t);
});

test("los precios con punto de miles no cuentan como fin de oración", () => {
  assert.equal(quitarPregunta("Son $39.500. ¿Te lo armamos con el envío de $15.500?", PREG_CIERRE), "Son $39.500.");
});
