import { test } from "node:test";
import assert from "node:assert/strict";
import { esDeNuestraCuentaMl, recursoNotificacionMl, urlApiMl } from "./mercadolibre-reglas";

test("ML: un resource con otro host no pasa (el token no sale de api.mercadolibre.com)", () => {
  for (const r of [".otro.example/orders/1", "@otro.example/orders/1", "//otro.example/orders/1", "https://otro.example/orders/1", "/orders/1/../../x", "/orders/1?x=1", "/orders/abc", "", null, 123]) {
    assert.equal(recursoNotificacionMl("orders_v2", r), null, String(r));
    assert.equal(recursoNotificacionMl("questions", r), null, String(r));
  }
});

test("ML: pasan las notificaciones con la forma que manda ML", () => {
  assert.deepEqual(recursoNotificacionMl("orders_v2", "/orders/2000001234567890"), { tipo: "venta", id: "2000001234567890" });
  assert.deepEqual(recursoNotificacionMl("orders", "/orders/12"), { tipo: "venta", id: "12" });
  assert.deepEqual(recursoNotificacionMl("questions", "/questions/987"), { tipo: "pregunta", id: "987" });
  assert.equal(recursoNotificacionMl("questions", "/orders/12"), null);
  assert.equal(recursoNotificacionMl("items", "/items/MLA1"), null);
});

test("ML: solo nuestra cuenta de vendedor", () => {
  assert.equal(esDeNuestraCuentaMl(555, 555), true);
  assert.equal(esDeNuestraCuentaMl("555", 555), true);
  assert.equal(esDeNuestraCuentaMl(556, 555), false);
  assert.equal(esDeNuestraCuentaMl(undefined, 555), false);
  assert.equal(esDeNuestraCuentaMl(0, 0), false);
});

test("ML: urlApiMl corta cualquier ruta que cambie el host", () => {
  assert.equal(urlApiMl("/orders/1"), "https://api.mercadolibre.com/orders/1");
  assert.equal(urlApiMl("/users/1/items/search?status=active&limit=50"), "https://api.mercadolibre.com/users/1/items/search?status=active&limit=50");
  for (const r of [".otro.example/x", "@otro.example/x", "//otro.example/x", "otro", ":8080/x"]) assert.throws(() => urlApiMl(r), String(r));
});
