import { test } from "node:test";
import assert from "node:assert/strict";
import { pidePreciosPorKilo } from "./whatsapp-interactivo";
import { vuelveAComprar } from "./vuelve-a-comprar";

test("30/12 (Eva): con el pedido entregado, preguntar por un producto es una compra nueva", () => {
  for (const t of ["Quisiera saber si tienen nueces mariposa y el precio", "Buenos días\nQuisiera saber si tienen nueces mariposa y el precio", "¡Hola! Quiero el Trío de 3 kilos", "Cuánto salen las almendras?"]) assert.ok(vuelveAComprar(t, "ENTREGADO"), t);
});
test("con el pedido en camino, o con un reclamo o un comentario, sigue como antes", () => {
  assert.ok(!vuelveAComprar("Cuánto salen las almendras?", "PENDIENTE_PAGO"));
  assert.ok(!vuelveAComprar("Cuánto salen las almendras?", null));
  for (const t of ["Gracias por los frutos. Muy buena calidad todo. Y muy buen precio", "Las nueces llegaron rotas", "Me faltó el maní", "Muchas gracias"]) assert.ok(!vuelveAComprar(t, "ENTREGADO"), t);
});

test("30/12 (Nancy): el kilo de un producto se contesta con ese producto, no con la lista", () => {
  assert.ok(!pidePreciosPorKilo("Quisiera saber cuánto está el kg de harina de almendras"));
  assert.ok(vuelveAComprar("Quisiera saber cuánto está el kg de harina de almendras", "ENTREGADO"));
  assert.ok(pidePreciosPorKilo("Quiero precios de frutos secos por kilo"));
  assert.ok(pidePreciosPorKilo("Precio por kg de frutos secos"));
});
