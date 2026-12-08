import { test } from "node:test";
import assert from "node:assert/strict";
import { vecinaQueDijoElCliente } from "./pedido-charla";
import { montoPagandoAntes } from "./transferencia-zona";
import { vecinaNombrada } from "./envios/vecinas";

// 8/12 (Gloria, AS-00241): la charla real, recortada.
const charla: { de: "yo" | "acopio"; texto: string }[] = [
  { de: "acopio", texto: "Dale, Gloria. Te dejé el maní sin sal de 1 kg y el Trío de 3 kg. Son $28.900 en total. ¿De qué ciudad sos?" },
  { de: "yo", texto: "Carlos Paz y zona" },
  { de: "acopio", texto: "¡Buenísimo! Envío a Carlos Paz: $ 3.000 con cualquier pedido, y lo pagás al recibir." },
  { de: "yo", texto: "Bialet Masse" },
  { de: "acopio", texto: "Gracias, Gloria. A Bialet Massé el envío son $7.000, así que el total queda en $33.900. ¿Me pasás calle y número?" },
];

test("8/12 Gloria AS-00241: después del botón «Carlos Paz y zona», «Bialet Masse» es lo que vale ($10.000)", () => {
  assert.deepEqual(vecinaQueDijoElCliente(charla, "Carcano 201 esquina 27 de abril"), { lugar: "Bialet Massé", cargo: 10000 });
});

test("8/12: si lo último que nombró es Carlos Paz, no hay vecina (manda Carlos Paz)", () => {
  const h = [...charla, { de: "yo" as const, texto: "no perdón, es en Villa Carlos Paz, barrio Centro" }];
  assert.equal(vecinaQueDijoElCliente(h, "San Martín 450"), null);
  assert.equal(vecinaQueDijoElCliente([{ de: "yo", texto: "Carlos Paz y zona" }], "Carcano 201"), null);
});

test("8/12: una calle con nombre de vecina no es la localidad; Tala Huasi y Cabalango van a $7.000", () => {
  assert.equal(vecinaQueDijoElCliente([], "esquina Tanti 450"), null);
  assert.deepEqual(vecinaQueDijoElCliente([{ de: "yo", texto: "soy de tala huasi" }]), { lugar: "Tala Huasi", cargo: 7000 });
  assert.deepEqual(vecinaNombrada("Cabalango"), { lugar: "Cabalango", cargo: 7000 });
  assert.equal(vecinaNombrada("Villa Carlos Paz"), null);
});

test("8/12 Gloria AS-00241: «pagando antes» sale sobre el pedido real y nunca más caro que al recibir", () => {
  // Pedido real: subtotal de lista $34.900 (Trío a $30.000 web) − $6.000 de respeto del Trío + $3.000 = $31.900.
  // Solo el maní ($4.900) lleva descuento: $4.500 transfiriendo → $31.500 (antes decía $37.500).
  assert.equal(montoPagandoAntes({ subtotal: 34900, base: 4900, baseConDescuento: 4500, envio: 3000, descuento: 6000, total: 31900 }), 31500);
  // Solo el Trío (precio único): no hay «pagando antes».
  assert.equal(montoPagandoAntes({ subtotal: 30000, base: 0, baseConDescuento: 0, envio: 3000, descuento: 6000, total: 27000 }), null);
  // Sin descuento configurado: nada.
  assert.equal(montoPagandoAntes({ subtotal: 10000, base: 10000, baseConDescuento: 10000, envio: 3000, descuento: 0, total: 13000 }), null);
  // Pedido normal sin Trío: 8% sobre $20.000 → $18.400 + $3.000.
  assert.equal(montoPagandoAntes({ subtotal: 20000, base: 20000, baseConDescuento: 18400, envio: 3000, descuento: 0, total: 23000 }), 21400);
});
