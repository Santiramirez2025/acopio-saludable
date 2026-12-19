import { test } from "node:test";
import assert from "node:assert/strict";
import { esCambioDeCantidad, conTotalReal } from "./sumar-pedido";
import { zonaDeLugar } from "./envio-zona";
import { readFileSync } from "node:fs";

test("19/12 (Ana AS-00328): cambiar la cantidad reemplaza el pedido, no suma", () => {
  assert.ok(esCambioDeCantidad("Sí, 2 Tríos", "Claro que no es molestia, Ana. ¿Querés dejar 2 Tríos en vez de los 3 del pedido?"));
  assert.ok(esCambioDeCantidad("hola va haber un cambio voy a querer dos combos"));
  assert.ok(esCambioDeCantidad("mejor que sean 2"));
  assert.ok(esCambioDeCantidad("en vez de 3 quiero 2"));
  assert.ok(!esCambioDeCantidad("sumame 2 tríos más"));
  assert.ok(!esCambioDeCantidad("quiero también 1 kg de nuez"));
  assert.ok(!esCambioDeCantidad("sí, dale", "¿Te sumo 1 kg de nuez?"));
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /reemplaza \? reemplazarOrden\(ordenId, nuevas\) : sumarAOrden\(ordenId, nuevas\)/);
});

test("19/12 (Ana): el texto dice el total real con el envío", () => {
  assert.equal(conTotalReal("Listo, Ana: quedan 2 Tríos, $48.000 en total, con dátiles.", 58900), "Listo, Ana: quedan 2 Tríos, con dátiles. Con el envío, el total queda en $58.900.");
  assert.equal(conTotalReal("Listo: son $58.900 con el envío.", 58900), "Listo: son $58.900 con el envío.");
});

test("19/12: barrios de Córdoba que quedaban «A confirmar»", () => {
  for (const b of ["Pedro Vella 420, Colinas de Vélez Sarsfield", "Esposos Curie 2189, B° Sarmiento", "Pje. José Angulo 1580, B° Pueyrredón", "Gil de Oscariz 1767, Parque Montecristo", "Garzón Agulla 478, barrio Juniors", "Juan de Morales 635, Villa Alberdi"])
    assert.deepEqual(zonaDeLugar(b), { tipo: "capital" }, b);
  assert.deepEqual(zonaDeLugar("Av. San Martín 500, Carlos Paz"), { tipo: "propia" });
  assert.equal(zonaDeLugar("Sarmiento 300"), null); // calle sola: no se adivina
});
