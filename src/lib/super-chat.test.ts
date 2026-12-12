import { test } from "node:test";
import assert from "node:assert/strict";
import { abreSuper, gondolaDe, leerToqueSuper, planGondola, planMenuSuper, planPresentaciones, planSumado, planTerminar, planVerPedido, presentacionesDe, productosDeGondola, sumarAlCamino, GONDOLAS } from "./super-chat";

const P = (codigo: string, producto: string, presentacion: string, precio: number, categoria = "Frutos secos y mix", extra: object = {}) => ({ codigo, producto, presentacion, categoria, precio, fotoUrl: "https://x/f.jpg", ...extra });
const filas = [
  P("1", "Mix Clásico con cajú", "x 1 kg", 14000),
  P("2", "Mix Clásico con cajú", "x 500 g", 7500),
  P("3", "Maní con chocolate", "x 1 kg", 22000),
  P("4", "Dátiles con carozo", "x 1 kg", 14000, "Frutas desecadas"),
  P("5", "Pasas de uva negras sin semilla", "x 1 kg", 5900, "Frutas desecadas"),
  P("6", "Castañas de cajú W4 · bolsa cerrada", "x 5 kg", 117000),
  P("7", "Nuez Mariposa", "x 1 kg", 24500, "Frutos secos y mix", { encargo: true }),
];

test("súper: entra solo con el mensaje corto, no con una charla que nombra el súper", () => {
  for (const t of ["súper", "Super", "¡Hola! Quiero ver el súper", "góndolas", "quiero ver el super saludable"]) assert.equal(abreSuper(t), true, t);
  for (const t of ["en el súper están carísimos", "hola", "quiero el trío", "es súper rico el mix", ""]) assert.equal(abreSuper(t), false, t);
});

test("súper: cada toque se lee y lo que no es del súper no", () => {
  assert.deepEqual(leerToqueSuper("sup|menu"), { paso: "menu" });
  assert.deepEqual(leerToqueSuper("sup|g|frutos"), { paso: "gondola", slug: "frutos" });
  assert.equal(leerToqueSuper("sup|g|inventada"), null);
  assert.deepEqual(leerToqueSuper("sup|e|LG-123"), { paso: "elige", codigo: "LG-123" });
  assert.deepEqual(leerToqueSuper("sup|p|3622"), { paso: "suma", codigo: "3622" });
  assert.equal(leerToqueSuper("zona|Carlos Paz"), null);
  assert.equal(leerToqueSuper(null), null);
});

test("súper: la góndola no promete lo que no hay (dátiles sin stock, encargo, bolsa cerrada) ni mezcla lo dulce", () => {
  const frutos = productosDeGondola(gondolaDe("frutos")!, filas).map((p) => p.codigo);
  assert.deepEqual(frutos, ["1"]); // un mix (sin repetir presentación), sin chocolate, sin bolsa cerrada ni encargo
  assert.deepEqual(productosDeGondola(gondolaDe("ricas")!, filas).map((p) => p.codigo), ["3"]);
  assert.deepEqual(productosDeGondola(gondolaDe("frutas")!, filas).map((p) => p.codigo), ["5"]); // sin dátiles hasta el lunes
});

test("súper: los mensajes respetan los topes de WhatsApp", () => {
  const menu = planMenuSuper("Ana")[0];
  assert.equal(menu.tipo, "lista");
  if (menu.tipo !== "lista") return;
  assert.ok(menu.boton.length <= 20);
  assert.equal(menu.secciones[0].filas.length, GONDOLAS.length);
  assert.ok(GONDOLAS.length <= 10);
  for (const f of menu.secciones[0].filas) assert.ok(f.titulo.length <= 24 && (f.descripcion ?? "").length <= 72, f.titulo);
  const g = planGondola(gondolaDe("frutas")!, [P("9", "Pasas de uva negras sin semilla seleccionadas", "x 1 kg", 5900)])[0];
  if (g.tipo !== "lista") return assert.fail("la góndola es una lista");
  assert.ok(g.secciones[0].filas[0].titulo.length <= 24);
  assert.match(g.secciones[0].filas[0].descripcion!, /1 kg · \$\s?5\.900/);
});

test("súper: con 500 g y 1 kg pregunta cuánto, con el precio en cada botón", () => {
  const ops = presentacionesDe(filas[0], filas);
  assert.deepEqual(ops.map((o) => o.codigo), ["2", "1"]);
  const plan = planPresentaciones(filas[0], ops);
  assert.equal(plan[0].tipo, "imagen");
  const b = plan[1];
  if (b.tipo !== "botones") return assert.fail("van botones");
  assert.deepEqual(b.botones.map((x) => x.id), ["sup|p|2", "sup|p|1"]);
  for (const x of b.botones) assert.ok(x.titulo.length <= 20, x.titulo);
});

test("súper: el pedido se ve en cada paso y terminar lleva a la zona de siempre", () => {
  const carrito = { renglones: ["Mix Clásico con cajú x 1 kg — $ 14.000"], total: "$ 14.000" };
  const s = planSumado(filas[0], carrito)[0];
  if (s.tipo !== "botones") return assert.fail("van botones");
  assert.match(s.cuerpo, /Sumé Mix Clásico con cajú 1 kg/);
  assert.match(s.cuerpo, /Total: \$ 14\.000/);
  assert.deepEqual(s.botones.map((b) => b.id), ["sup|menu", "sup|fin"]);
  const f = planTerminar(carrito)[0];
  if (f.tipo !== "botones") return assert.fail("van botones");
  assert.deepEqual(f.botones.map((b) => b.id), ["zona|Córdoba Capital", "zona|Carlos Paz", "op|Otra ciudad"]);
  assert.equal(planTerminar(null)[0].tipo, "lista"); // sin nada, vuelve a las góndolas
  assert.equal(planVerPedido(carrito)[0].tipo, "botones");
});

test("súper: sumar dos veces el mismo sube la cantidad, no duplica el renglón", () => {
  const uno = sumarAlCamino([], "3622");
  assert.deepEqual(sumarAlCamino(uno, "3622"), [{ tipo: "producto", id: "3622", cantidad: 2 }]);
  assert.equal(sumarAlCamino(uno, "77").length, 2);
});
