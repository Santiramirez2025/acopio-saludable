import { test } from "node:test";
import assert from "node:assert/strict";
import { elegirParaLista, pideListaDePrecios, planListaDePrecios, urlLista } from "./lista-precios";
import { cuerpoGraph } from "./whatsapp-interactivo";

test("lista: se reconoce el pedido de lista de precios y el «qué más tienen»", () => {
  for (const t of [
    "Tenés lista de precios de los otros productos? Y como es después el tema pedido? El envío tiene costo?",
    "me pasas la lista de precios",
    "Hola quiero la lista",
    "que mas tienen?",
    "qué otros productos venden",
    "tienen catálogo?",
    "precios de todos los productos",
    "mandame lista y precios",
    "Hola! Quiero precios por kilo",
  ]) assert.ok(pideListaDePrecios(t), t);
  for (const t of ["Hola, quiero el Kit Regalo de Navidad", "precio de las almendras?", "cuanto sale el envio", "lo quiero", "estoy lista para recibirlo", "Carlos Paz y zona"]) assert.ok(!pideListaDePrecios(t), t);
});

test("lista: solo con foto, en stock y sin repetir presentaciones", () => {
  const f = (codigo: string, producto: string, extra: Partial<{ fotoUrl: string | null; encargo: boolean; precio: number }> = {}) => ({ codigo, producto, presentacion: "x 1 kg", precio: 1000, fotoUrl: "/a.webp", ...extra });
  const sale = elegirParaLista([
    f("1", "Mix Clásico con cajú y girasol"),
    f("2", "Mix Clásico con cajú y girasol x 500 g"),
    f("3", "Dátiles con carozo"),
    f("4", "Nuez Mariposa blanca light", { fotoUrl: null }),
    f("5", "Almendras Non Pareil", { encargo: true }),
    f("6", "Pasas de uva negras sin semilla"),
    f("7", "Maní tostado", { precio: 0 }),
  ]);
  assert.deepEqual(sale.map((x) => x.codigo), ["1", "6"]);
  assert.equal(elegirParaLista(Array.from({ length: 30 }, (_, i) => f(String(i), `Producto ${"abcdefghijklmnopqrstuvwxyzabcd"[i]}${i}`))).length, 10);
});

test("lista: dos placas con foto y el botón al catálogo, dentro de los topes de WhatsApp", () => {
  const plan = planListaDePrecios(Date.UTC(2026, 11, 4, 13));
  assert.deepEqual(plan.map((s) => s.tipo), ["imagen", "imagen", "cta"]);
  for (const s of plan) assert.ok(cuerpoGraph(s, "5493541000000"));
  const cta = plan[2];
  assert.ok(cta.tipo === "cta" && cta.texto.length <= 20 && cta.url.endsWith("/catalogo"));
  assert.match(urlLista("frutos", 0), /\/api\/lista-precios\?g=frutos&v=/);
  assert.notEqual(urlLista("frutos", 0), urlLista("frutos", 3_600_000));
});
