import { SIN_STOCK_HOY } from "./stock-dia";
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
  const faltanDatiles = SIN_STOCK_HOY.some((x) => x.etiqueta === "Dátiles");
  assert.deepEqual(sale.map((x) => x.codigo), faltanDatiles ? ["1", "6"] : ["1", "3", "6"]);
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

test("lista: solo la URL del bot arma la placa; un v inventado o un parámetro extra van a la de esta hora (seguridad, 5/12)", async () => {
  const { canonicaLista, selloLista } = await import("./lista-precios");
  const ahora = Date.UTC(2026, 11, 5, 10, 30);
  const v = selloLista(ahora);
  const p = (q: string) => new URLSearchParams(q);
  // La que manda el bot, y la de la hora anterior o siguiente (cambio de hora entre el envío y la descarga de Meta).
  assert.equal(canonicaLista(p(`g=frutos&v=${v}`), ahora), null);
  assert.equal(canonicaLista(p(`g=semillas&v=${selloLista(ahora - 3_600_000)}`), ahora), null);
  assert.equal(canonicaLista(p(`g=semillas&v=${selloLista(ahora + 3_600_000)}`), ahora), null);
  // Grupo desconocido: no redirige, la ruta contesta 404.
  assert.equal(canonicaLista(p("g=otra&v=x"), ahora), null);
  // Variantes que salteaban la caché: todas van a la URL de esta hora.
  const buena = `/api/lista-precios?g=frutos&v=${v}`;
  for (const q of ["g=frutos", "g=frutos&v=zzzz", `g=frutos&v=${selloLista(ahora - 3 * 3_600_000)}`, `g=frutos&v=${v}&x=1`, `g=frutos&v=${v}&v=otro`, `g=frutos&g=frutos&v=${v}`]) {
    assert.equal(canonicaLista(p(q), ahora), buena, q);
  }
  // Lo que arma urlLista pasa tal cual.
  const u = new URL(urlLista("semillas", ahora));
  assert.equal(canonicaLista(u.searchParams, ahora), null);
});

test("freno: la lista de precios corta a una IP en bucle sin tocar a las demás", async () => {
  const { admiteFreno, _reiniciarFreno, LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS } = await import("./freno");
  _reiniciarFreno();
  const t = 1_000_000;
  for (let i = 0; i < LISTA_PRECIOS_MAX_POR_IP; i++) assert.ok(admiteFreno("lista-precios:1.1.1.1", LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t));
  assert.ok(!admiteFreno("lista-precios:1.1.1.1", LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t));
  assert.ok(admiteFreno("lista-precios:2.2.2.2", LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t));
  assert.ok(admiteFreno("lista-precios:1.1.1.1", LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t + VENTANA_PUBLICA_MS + 1));
  _reiniciarFreno();
});
