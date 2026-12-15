import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dichoPorElCliente, preciosNombrados, productosNombrados, vaDirectoAlProducto } from "./producto-nombrado";
import { listaDeProductos, mixNombradoPorLoQueTrae } from "./whatsapp-interactivo";
import { planCualDeEstos, planPresentaciones, presentacionesDe, tituloCorto, vendibleEnSuper } from "./super-chat";

// Fixtures con la forma de la tienda (los precios son de prueba, no los de hoy).
const P = (codigo: string, producto: string, precio: number, presentacion = "x 1 kg", queTrae: string | null = null) => ({ codigo, producto, presentacion, categoria: "Frutos secos y mix", precio, fotoUrl: "https://x/f.jpg", queTrae });
const TIENDA = [
  P("M1", "Mix Clásico con cajú", 12500, "x 1 kg", "Nueces, almendras, castañas de cajú, maní y pasas de uva."),
  P("M1M", "Mix Clásico con cajú", 6500, "x 500 g", "Nueces, almendras, castañas de cajú, maní y pasas de uva."),
  P("M2", "Mix Clásico con cajú y girasol", 11900, "x 1 kg", "Almendras, castañas de cajú, maní, pasas de uva y semillas de girasol."),
  P("M3", "Mix Tropical con girasol", 9800),
  P("M4", "Mix de frutos secos premium sin maní", 21000),
  P("A1", "Almendras", 19000),
  P("C1", "Castañas de cajú", 18500),
  P("N1", "Nuez mariposa", 24500),
  P("N2", "Nuez con cáscara", 9000),
  P("PA", "Pasas de uva", 5900),
  P("S1", "Mix de semillas", 7000),
];
const nombrados = (t: string) => productosNombrados(dichoPorElCliente(t), TIENDA, vendibleEnSuper).map((p) => p.codigo);

// El caso de la clienta (14/12, audio transcripto): pidió el mix por lo que trae y por el precio que vio.
const AUDIO = "[Mandó un audio que dice: «quería el mix con pasas, almendras, cajú y girasol que estaba a 12.500 más los 3.000 del envío, 15.500»]";

test("la clienta del mix a $12.500: va directo a ese mix, no a la lista por kilo", () => {
  const dicho = dichoPorElCliente(AUDIO);
  assert.ok(vaDirectoAlProducto(dicho));
  assert.deepEqual(preciosNombrados(dicho).sort((a, b) => a - b), [3000, 12500, 15500]);
  // El precio que dijo decide: es el mix de $12.500, uno solo.
  assert.deepEqual(nombrados(AUDIO), ["M1"]);
  // Con foto y un botón por presentación con su precio, para sumarlo tocando.
  const p = TIENDA.find((x) => x.codigo === "M1")!;
  const plan = planPresentaciones(p, presentacionesDe(p, TIENDA));
  assert.equal(plan[0].tipo, "imagen");
  const botones = plan[1].tipo === "botones" ? plan[1].botones : [];
  assert.deepEqual(botones.map((b) => b.id), ["sup|p|M1M", "sup|p|M1"]);
  assert.ok(botones.every((b) => b.titulo.length <= 20 && b.titulo.includes("$")));
});

test("el mismo pedido escrito, sin precio: el mix que trae lo que nombró (con girasol)", () => {
  assert.deepEqual(nombrados("quería el mix con pasas, almendras, cajú y girasol"), ["M2"]);
});

test("un mix nombrado por lo que trae no es una lista de 4 productos para cotizar", () => {
  const t = "quería el mix con pasas, almendras, cajú y girasol que estaba a 12.500 más los 3.000 del envío, 15.500";
  assert.ok(mixNombradoPorLoQueTrae(t));
  assert.deepEqual(listaDeProductos(t), []);
  // Una lista de verdad sigue siendo lista.
  assert.equal(mixNombradoPorLoQueTrae("precio de: mix con cajú, harina de coco, cacao y chía"), false);
  assert.ok(listaDeProductos("precio de: mix con cajú, harina de coco, cacao y chía").length >= 3);
  assert.ok(listaDeProductos("precio de nueces, almendras, cajú y pasas").length >= 3);
});

test("nombra un producto corto: ese producto; si se parecen dos, los dos para elegir", () => {
  assert.deepEqual(nombrados("precio de las almendras"), ["A1"]);
  assert.deepEqual(nombrados("cuanto sale el kilo de castañas de caju"), ["C1"]);
  assert.deepEqual(nombrados("tenés nuez?").sort(), ["N1", "N2"]);
  assert.deepEqual(nombrados("mix sin maní"), ["M4"]);
  const lista = planCualDeEstos(TIENDA.filter((x) => x.codigo === "N1" || x.codigo === "N2"));
  assert.equal(lista[0].tipo, "lista");
  const filas = lista[0].tipo === "lista" ? lista[0].secciones[0].filas : [];
  assert.deepEqual(filas.map((f) => f.id), ["sup|e|N1", "sup|e|N2"]);
});

test("sin un producto claro sigue el vendedor: saludo, «el mix», la lista del anuncio", () => {
  assert.deepEqual(nombrados("Hola"), []);
  assert.deepEqual(nombrados("quiero el mix"), []);
  assert.deepEqual(nombrados("Quiero precios de frutos secos por kilo"), []);
});

test("no va directo cuando hay otra cosa que contestar: combos, reclamos, varios kilos, pagos, dónde estamos", () => {
  for (const t of ["quiero el trío", "me interesa el kit regalo", "me llegó mal la nuez", "quiero 2 kilos de nuez", "hacen envíos a Córdoba?", "les transfiero por la nuez?", "cambiame las pasas por almendras"]) {
    assert.equal(vaDirectoAlProducto(t), false, t);
  }
  for (const t of ["tenés nuez?", "precio almendras", "nuez", "quería el mix con cajú que estaba a 12.500"]) assert.ok(vaDirectoAlProducto(t), t);
});

test("lo que no se vende hoy no aparece aunque lo nombre", () => {
  const sinPrecio = [P("Z1", "Almendras", 0)];
  assert.deepEqual(productosNombrados("precio almendras", sinPrecio, vendibleEnSuper), []);
});

test("los títulos de la lista entran en 24 sin confundir un mix con otro", () => {
  assert.equal(tituloCorto("Mix Clásico con cajú y girasol"), "Mix con cajú y girasol");
  assert.ok(tituloCorto("Mix Tropical con cajú (sin maní)").length <= 24);
});

test("la foto del súper sale con URL completa (Meta no baja «/img/…»)", () => {
  const p = { ...TIENDA[0], fotoUrl: "/img/productos/mix.jpg" };
  const plan = planPresentaciones(p, [p]);
  assert.ok(plan[0].tipo === "imagen" && /^https?:\/\//.test(plan[0].url));
});

test("vendedor: la lista de precios va sin combos ni el Trío, y contesta del largo de la clienta", () => {
  const txt = readFileSync("src/lib/vendedor.ts", "utf8");
  assert.ok(txt.includes("SIN COMBOS EN LA LISTA"));
  assert.ok(!txt.includes("4 precios por kilo de hoy + el Trío"));
  assert.ok(txt.includes("- ESPEJO"));
  assert.ok(!txt.includes("Una pregunta por mensaje, charlando, sin botones"));
  const nota = readFileSync("src/lib/lista-precios.ts", "utf8");
  assert.ok(nota.includes("No nombres combos, el Trío ni el Kit"));
});
