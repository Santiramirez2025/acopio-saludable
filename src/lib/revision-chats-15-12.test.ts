// Un test por cada falla del bot nuevo que encontró la revisión de chats del 14/12 a la noche (PR #707 ya en producción).
// Santiago, 15/12 (por voz): «el bot nuevo… ya tuvo un error… tenés que hacer todo bien, sin que yo haga nada».
import { test } from "node:test";
import assert from "node:assert/strict";
import { diaPedidoPorCliente, entregaCortaPedida, notaDiaPedido, textoSalidaReparto, textoSalidaRepartoPedida } from "./salida-reparto";
import { textoViajeCordoba, textoViajeCordobaPedido } from "./cordoba-viaje";
import { automaticoActivo } from "./automaticos";
import { esReclamoParaPersona, textoReclamoPersona } from "./espejo";
import { nombraOtroProducto, primerMensajeKit, tocaPresentarKit } from "./kit-chat";
import { postergaCompra } from "./whatsapp-interactivo";

// Lunes 14/12/2026 a las 20 h de Argentina (23 h UTC): ya pasó el corte de las 15.
const LUNES_NOCHE = Date.parse("2026-12-14T23:00:00Z");
// Lunes 14/12 a las 10 h de Argentina: todavía sale hoy.
const LUNES_MANANA = Date.parse("2026-12-14T13:00:00Z");

test("1. «Sale mañana martes» aunque pidió el jueves: manda el día que pidió el cliente", () => {
  assert.equal(textoSalidaReparto(LUNES_NOCHE), "sale mañana martes en el reparto del mediodía");
  const pidio = diaPedidoPorCliente(["Hola", "me lo podés traer el jueves?"], LUNES_NOCHE);
  assert.equal(pidio, 3);
  assert.equal(textoSalidaRepartoPedida(LUNES_NOCHE, pidio), "sale el jueves 17/12 en el reparto del mediodía");
  assert.doesNotMatch(textoSalidaRepartoPedida(LUNES_NOCHE, pidio), /mañana|martes/);
  // El recibo en imagen dice el mismo día.
  assert.equal(entregaCortaPedida(LUNES_NOCHE, pidio), "Jueves 17/12, desde el mediodía");
  assert.equal(entregaCortaPedida(LUNES_NOCHE, null), null);
});

test("1b. Sin día pedido queda el de siempre; un día imposible pasa al primero real, con fecha", () => {
  assert.equal(diaPedidoPorCliente(["quiero el trío", "soy de Carlos Paz"], LUNES_NOCHE), null);
  assert.equal(textoSalidaRepartoPedida(LUNES_NOCHE, null), textoSalidaReparto(LUNES_NOCHE));
  // Pidió «hoy» a las 20 h: no hay más reparto hoy → mañana martes, con fecha.
  assert.equal(textoSalidaRepartoPedida(LUNES_NOCHE, diaPedidoPorCliente(["lo necesito para hoy"], LUNES_NOCHE)), "sale mañana martes 15/12 en el reparto del mediodía");
  // Pidió el domingo: no hay reparto → lunes 21/12.
  assert.equal(textoSalidaRepartoPedida(LUNES_NOCHE, diaPedidoPorCliente(["mejor el domingo"], LUNES_NOCHE)), "sale el lunes 21/12 en el reparto del mediodía");
  // «Pasado mañana» el lunes a la mañana → miércoles 16/12.
  assert.equal(textoSalidaRepartoPedida(LUNES_MANANA, diaPedidoPorCliente(["pasado mañana está bien"], LUNES_MANANA)), "sale el miércoles 16/12 en el reparto del mediodía");
  // «la semana que viene… el viernes» → el viernes 25/12, no el 18.
  assert.equal(diaPedidoPorCliente(["la semana que viene", "el viernes"], LUNES_NOCHE), 11);
});

test("1c. Córdoba Capital y la IA también usan el día pedido", () => {
  assert.equal(textoViajeCordobaPedido(new Date(LUNES_NOCHE), null), textoViajeCordoba(new Date(LUNES_NOCHE)));
  assert.equal(textoViajeCordobaPedido(new Date(LUNES_NOCHE), 3), "va en el viaje a Córdoba del jueves 17/12");
  assert.equal(notaDiaPedido(LUNES_NOCHE, null), "");
  assert.match(notaDiaPedido(LUNES_NOCHE, 3), /jueves 17\/12/);
});

test("2. «Te guardamos tu pedido» ya no sale solo: de fábrica, nada automático a quien no compró", () => {
  for (const n of ["seguimiento", "recordatorio", "reactivacion", "grafica-dia", "rescate-mudas", "aviso-despacho"] as const) assert.equal(automaticoActivo(n, {}), false, n);
  // Lo único que queda solo es la postventa y la venta en frío (sus palabras del 14/12), y «todos» lo apaga todo.
  for (const n of ["recompra", "vueltas", "promo-semanal", "organico"] as const) assert.equal(automaticoActivo(n, {}), true, n);
  assert.equal(automaticoActivo("recompra", { AUTOMATICOS_APAGAR: "todos" }), false);
});

test("3. Reclamo (Luis Carlos, «qué pasó que no trajeron el pedido»): pasa a una persona, corto, sin video ni día", () => {
  for (const t of ["Qué pasó que no trajeron el pedido", "nunca me llegó nada", "me dejaron plantada toda la tarde", "nadie me contesta", "me cobraron dos veces", "quiero hacer un reclamo", "una vergüenza"])
    assert.equal(esReclamoParaPersona(t), true, t);
  for (const t of ["no llego con la plata este mes", "todavía no me decidí", "falta un poco para que cobre", "¿qué pasó con la promo?", "hola, quiero el trío", "¿cuánto sale el kit?"])
    assert.equal(esReclamoParaPersona(t), false, t);
  const r = textoReclamoPersona("Luis");
  assert.ok(r.length < 90, r);
  assert.doesNotMatch(r, /\b(hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|reparto|16)\b/i);
});

test("4. Primer mensaje del anuncio del kit: contesta lo que escribió", () => {
  assert.deepEqual(primerMensajeKit("Hola! soy de Tanti, cuánto sale con envío?"), { zona: "vcp" });
  assert.deepEqual(primerMensajeKit("Buenas, a Córdoba capital lo traen?"), { zona: "cba" });
  assert.deepEqual(primerMensajeKit("qué trae el kit?"), { trae: true });
  assert.equal(primerMensajeKit("Hola, quiero más info"), null);
  // Nombra otro producto desde el anuncio del kit: no se le presenta el kit.
  const anuncio = { titulo: "Kit Regalo", texto: "Regalale su primer negocio" };
  assert.equal(nombraOtroProducto("quiero el trío de 3 kilos"), true);
  assert.equal(tocaPresentarKit({ texto: "quiero el trío de 3 kilos", anuncio, historial: [] }), false);
  assert.equal(tocaPresentarKit({ texto: "info", anuncio, historial: [] }), true);
  assert.equal(tocaPresentarKit({ texto: "info del kit y del trío", anuncio, historial: [] }), true);
});

test("4b. Pregunta el precio sin signo de pregunta (Norma J.): no es «lo veo después»", () => {
  assert.equal(postergaCompra("nuez pasas y datiles como en la propaganda cuanto sale"), false);
  assert.equal(postergaCompra("decime el precio y te paso la direccion"), false);
  assert.equal(postergaCompra("lo veo tranquila y te escribo"), true);
});

test("un martes, «el martes» es hoy y no dentro de una semana (Noemí 278 y Liliana 288: les dijimos «martes 22/12»)", () => {
  const MARTES_MEDIODIA = Date.parse("2026-12-15T15:00:00Z"); // martes 15/12, 12:00 en Córdoba
  assert.equal(diaPedidoPorCliente(["lo quiero para el martes"], MARTES_MEDIODIA), 0);
  assert.equal(diaPedidoPorCliente(["el martes de la semana que viene"], MARTES_MEDIODIA), 7);
  assert.equal(diaPedidoPorCliente(["el jueves"], MARTES_MEDIODIA), 2);
});
