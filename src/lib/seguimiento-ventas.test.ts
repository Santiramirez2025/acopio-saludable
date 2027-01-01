import { test } from "node:test";
import assert from "node:assert/strict";
import { cierreTrioPorDireccion } from "./direccion-sin-ia";
import { diceQueSi, respuestaSinIA } from "./respuestas-sin-ia";
import { planSeguimiento, nombreParaSaludo } from "./seguimiento-ventas";

const ahora = new Date("2027-01-05T13:20:00Z");
const hace = (h: number) => new Date(ahora.getTime() - h * 3_600_000);
const TRIO = "¡Hola! El Trío de frutos secos trae 1 kg de dátiles con carozo…: $ 29.900.\n\nEn Córdoba y Carlos Paz te lo llevamos nosotros (envío $ 5.000) y lo pagás cuando te llega.\n\n¿De qué ciudad sos? Tocá tu zona 👇";
const COTIZA = "¡Genial, Ana! Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?";
const plan = (mensajes: [string, string, number][], telefono = "5493515550000", nombre: string | null = "Ana") =>
  planSeguimiento({ telefono, nombre, total: 34900, ahora, mensajes: mensajes.map(([de, texto, h]) => ({ de, texto, fecha: hace(h) })) });

test("vio el total y no pasó la dirección: se la pide, sin prometer el día", () => {
  const d = plan([["cliente", "¡Hola! Quiero el Trío", 16], ["bot", TRIO, 16], ["cliente", "Córdoba Capital", 15.9], ["bot", COTIZA, 15.9]]);
  assert.ok("plan" in d);
  assert.equal(d.plan.motivo, "falta-direccion");
  assert.match(d.plan.texto, /\$34\.900 con el envío incluido/);
  assert.match(d.plan.texto, /calle, número y barrio/);
  assert.doesNotMatch(d.plan.texto, /\bhoy\b|mañana|tarde|Santiago|http|58\.900/i);
});
test("no dijo la ciudad y es de la zona: botones de zona", () => {
  const d = plan([["cliente", "¡Hola! Quiero el Trío", 16], ["bot", TRIO, 16]]);
  assert.ok("plan" in d && d.plan.zonas && d.plan.motivo === "falta-ciudad");
});
test("a quién no", () => {
  const base: [string, string, number][] = [["cliente", "¡Hola! Quiero el Trío", 16], ["bot", TRIO, 16]];
  const no = (m: [string, string, number][], tel?: string) => assert.ok("no" in plan(m, tel), JSON.stringify(m.slice(-2)));
  no(base, "5491155550000"); // no dijo de dónde es y no es de acá
  no([...base, ["cliente", "Otra ciudad", 15], ["bot", "Al resto del país lo mandamos por Vía Cargo…\n¿De qué ciudad y provincia sos?", 15]]);
  no([...base, ["cliente", "Córdoba Capital", 15], ["bot", COTIZA, 15], ["cliente", "Después te aviso", 14], ["bot", "¡Dale! Cuando quieras nos escribís por acá 🙌", 14]]);
  no([...base, ["cliente", "Muy caro, gracias", 14], ["bot", "¡Gracias por escribirnos! Cualquier cosa, acá estamos.", 14]]);
  no([...base, ["persona", "¡Hola! Te escribe Nico, de Acopio.", 5]]);
  no([...base, ["cliente", "tenés arándanos?", 14], ["bot", "¡Dale! Ya te contesto por acá.", 14]]);
  no([...base, ["cliente", "y las nueces?", 3]]); // espera respuesta
  no([["cliente", "hola", 1], ["bot", TRIO, 1]]); // hace poco
  no([["cliente", "hola", 23.5], ["bot", TRIO, 23.5]]); // se cierra la ventana
});
test("«vi el aviso» no es un «te aviso»", () => {
  assert.ok("plan" in plan([["cliente", "Hola, vi el aviso del Trío", 16], ["bot", TRIO, 16]]));
});
test("el nombre, solo si es un nombre", () => {
  assert.equal(nombreParaSaludo("maria elena"), "Maria");
  for (const n of ["🎲", "Los Tres", "www.x.com", "Jo", null]) assert.equal(nombreParaSaludo(n), null);
});

test("si contesta al seguimiento, la venta sigue sola", () => {
  const d = plan([["cliente", "¡Hola! Quiero el Trío", 16], ["bot", TRIO, 16], ["cliente", "Córdoba Capital", 15.9], ["bot", COTIZA, 15.9]]);
  assert.ok("plan" in d);
  const historial = [{ de: "yo", texto: "¡Hola! Quiero el Trío" }, { de: "acopio", texto: TRIO }, { de: "yo", texto: "Córdoba Capital" }, { de: "acopio", texto: COTIZA }, { de: "acopio", texto: d.plan.texto }];
  const cierre = cierreTrioPorDireccion("Belgrano 1250, barrio Güemes", historial, () => 5000);
  assert.ok(cierre && cierre.cantidad === 1 && cierre.costo === 5000);
  const pesos = (n: number) => `$ ${n.toLocaleString("es-AR")}`;
  for (const t of ["Si, lo quiero", "Dale", "Cuando me lo traerían?"]) assert.match(respuestaSinIA({ texto: t, historial, pesos })?.texto ?? "", /calle, número y barrio/, t);
  for (const t of ["ok", "gracias", "ok gracias", "si pero sin pasas", "no quiero"]) assert.equal(diceQueSi(t), false, t);
});

// --- 1/1/2027: simulacro de la campaña del 2/1 ---
import { pideProductoSuelto, preguntaDelTrio, respuestaPrimera } from "./respuestas-sin-ia";
import { trioCotizado } from "./direccion-sin-ia";
import { esReclamoParaPersona } from "./espejo";
const PES = (n: number) => `$ ${n.toLocaleString("es-AR")}`;
const LOCAL = [{ de: "yo", texto: "¡Hola! Quiero el Trío" }, { de: "acopio", texto: TRIO }, { de: "yo", texto: "Córdoba Capital" }, { de: "acopio", texto: COTIZA }];

test("después del total, las preguntas comunes se contestan y vuelven a pedir la dirección", () => {
  const casos: [string, RegExp][] = [
    ["hoy puede ser?", /lunes a sábado/], ["Me lo podes traer mañana?", /lunes a sábado/], ["El lunes puede ser?", /qué día te queda mejor/], ["El domingo pueden?", /domingos no/],
    ["y si no estoy en casa?", /otra persona/], ["barrio General Paz", /Ahí llegamos/], ["vienen en bolsas separadas?", /tres bolsas/], ["de cuántos gramos es cada uno?", /1 kilo/],
    ["mi mamá es diabética puede comer?", /médico/], ["estoy de vacaciones en un hotel", /donde te alojás/], ["No entiendo", /pagás recién/], ["Son medjool?", /No, no son/], ["Es para regalo, pueden entregarlo en otra dirección?", /dirección que nos digas/],
  ];
  for (const [t, re] of casos) {
    const f = respuestaSinIA({ texto: t, historial: LOCAL, pesos: PES });
    assert.match(f?.texto ?? "", re, t);
    assert.match(f?.texto ?? "", /calle, número y barrio\?$/, t);
  }
  assert.match(respuestaSinIA({ texto: "Quiero 2", historial: LOCAL, pesos: PES })?.texto ?? "", /2 Tríos.*64\.800/);
});
test("ninguna respuesta promete el día", () => {
  for (const t of ["hoy puede ser?", "mañana me lo traen?", "el lunes puede ser?"]) assert.doesNotMatch(respuestaSinIA({ texto: t, historial: LOCAL, pesos: PES })?.texto ?? "", /\bhoy\b|mañana/i, t);
});
test("dirección con ciudad en la respuesta a la oferta: pedido directo; con otra zona, no", () => {
  const h = LOCAL.slice(0, 1).concat({ de: "acopio", texto: TRIO.replace("(envío $ 5.000)", "(envío $ 5.000)") });
  const c = cierreTrioPorDireccion("Soy de cordoba barrio alberdi, duarte quiros 1500", h, () => 5000);
  assert.equal(c?.lugar, "Córdoba Capital"); assert.equal(c?.costo, 5000);
  for (const t of ["La Calera, Los Álamos 200", "Soy de Rosario, San Martín 450", "Córdoba", "Vivo en Alta Gracia, Belgrano 20, Córdoba"]) assert.equal(cierreTrioPorDireccion(t, h, () => 5000), null, t);
});
test("el Trío cotizado no se pierde al sumar otro producto", () => {
  assert.deepEqual(trioCotizado(LOCAL, () => 5000), { cantidad: 1, costo: 5000, zona: "cba" });
  assert.equal(trioCotizado(LOCAL.slice(0, 2), () => 5000), null);
});
test("un producto suelto, y lo que es pregunta del Trío", () => {
  assert.equal(pideProductoSuelto("Sumame 1 kg de nueces"), "Tenés nueces?");
  assert.equal(pideProductoSuelto("Puedo llevar solo los dátiles?"), "Tenés datiles?");
  for (const t of ["Quiero el Trío", "¿Solo efectivo?", "Córdoba"]) assert.equal(pideProductoSuelto(t), null, t);
  assert.ok(preguntaDelTrio("El mix tiene maní?")); assert.ok(!preguntaDelTrio("Tenés nueces?"));
});
test("primer mensaje con pregunta: se contesta arriba de la oferta", () => {
  assert.match(respuestaPrimera("Los dátiles son con carozo?", PES) ?? "", /carozo/);
  assert.match(respuestaPrimera("Aceptan tarjeta?", PES) ?? "", /tarjeta/);
  for (const t of ["Hola", "Precio", "¡Hola! Quiero el Trío de 3 kilos"]) assert.equal(respuestaPrimera(t, PES), null, t);
  assert.equal(esReclamoParaPersona("Es una estafa?"), false);
});
