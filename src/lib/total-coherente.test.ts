import { test } from "node:test";
import assert from "node:assert/strict";
import { pedidoIncompleto, totalDicho } from "./total-coherente";
import { zonaDeLugar } from "./envio-zona";

test("Sara (AS-00318): se habló de $129.400 y el carrito tenía $11.900 → no se confirma solo", () => {
  const dicho = totalDicho(["Sara, acá va tu lista… Total: $117.500. Con el envío a Mayu Sumaj ($7.000) son $124.500", "Con la quinoa pop ($4.900) el total es $129.400, y lo pagás cuando te llega. Pasame calle y número"]);
  assert.equal(dicho, 129400);
  assert.equal(pedidoIncompleto(dicho, 11900), true);
  assert.equal(pedidoIncompleto(dicho, 129400), false);
});

test("Alejandra (AS-00320): $79.550 hablados y $10.800 en el carrito → no se confirma solo", () => {
  const dicho = totalDicho(["Con el kilo mezclado de nuez y almendras, cajú, pasas, coco y pasta, el total es $79.550. ¿Lo cargo así?", "Tu kilo mezclado sale $31.750 y ya supera el mínimo."]);
  assert.equal(dicho, 31750); // lo último que le dijimos; igual el carrito ($10.800) no llega a la mitad
  assert.equal(pedidoIncompleto(dicho, 10800), true);
});

test("no frena una venta normal: el Trío, o quien pidió precio de dos y lleva uno", () => {
  assert.equal(pedidoIncompleto(totalDicho(["Son $34.900 en total con el envío a tu casa. ¿Te lo dejo listo?"]), 34900), false);
  assert.equal(pedidoIncompleto(totalDicho(["Dos Tríos son $48.000 y el envío $10.900, así que en total son $58.900."]), 34900), false);
  assert.equal(pedidoIncompleto(null, 34900), false);
  assert.equal(pedidoIncompleto(totalDicho(["[Foto] Trío de frutos secos · total $ 24.000"]), 5000), false);
});

test("Jacqueline (AS-00304): Villa Allende y los alrededores van en el viaje a Córdoba, con su envío", () => {
  for (const l of ["Villa Allende", "villa allende, chacabuco 134", "Río Ceballos", "Mendiolaza", "Unquillo", "Saldán", "La Calera"]) assert.deepEqual(zonaDeLugar(l), { tipo: "capital" }, l);
});

test("revisión 18/12: vio el Kit ($109.900) y después eligió el Trío ($34.900) → no se frena", () => {
  const dicho = totalDicho(["Kit Regalo: $ 99.000 · Envío a Córdoba: $ 10.900 · Total: $ 109.900", "Dale, el Trío te queda $34.900 con el envío a tu casa. ¿Te lo dejo listo?"]);
  assert.equal(dicho, 34900);
  assert.equal(pedidoIncompleto(dicho, 34900), false);
});
