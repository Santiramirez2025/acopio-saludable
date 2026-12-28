import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoReparto, horaSalidaPactada, notaPedidoEnCamino, notaRepartoDeHoy, proximoRepartoTrasHoy, textoResta, textoSalidaReparto } from "./salida-reparto";

// Horas en Argentina (UTC−3) → instante.
const ar = (iso: string) => new Date(`${iso}-03:00`).getTime();

test("pagado antes de las 11 sale hoy, con la cuenta hasta las 11 (vie 13/11 08:50)", () => {
  const a = avisoReparto(ar("2026-11-13T08:50:00"));
  assert.equal(a.dia, "hoy");
  assert.equal(textoResta(a.restaMs!), "2 h 10 min");
});

test("después de las 15 sale mañana, sin cuenta regresiva", () => {
  assert.deepEqual(avisoReparto(ar("2026-11-13T15:00:00")), { dia: "mañana", restaMs: null });
  assert.deepEqual(avisoReparto(ar("2026-11-12T22:30:00")), { dia: "mañana", restaMs: null });
});

test("domingo no hay reparto: sábado a la tarde sale el lunes", () => {
  assert.equal(avisoReparto(ar("2026-11-14T16:00:00")).dia, "el lunes");
  assert.equal(avisoReparto(ar("2026-11-15T10:00:00")).dia, "mañana"); // domingo → el lunes es mañana
  assert.equal(avisoReparto(ar("2026-11-14T09:00:00")).dia, "hoy");
});

test("pasada la medianoche (UTC ya es otro día) se usa la hora de Argentina", () => {
  // Jueves 23:30 AR = viernes 02:30 UTC → sale mañana (viernes), no «hoy».
  assert.equal(avisoReparto(ar("2026-11-12T23:30:00")).dia, "mañana");
});

test("domingo: la nota del bot dice que hoy no hay reparto y que sale mañana lunes (15/11, Miryam y Atilio)", () => {
  const n = notaRepartoDeHoy(ar("2026-11-15T13:27:00"));
  assert.match(n, /hoy es domingo, son las 13:27 y los domingos no hay reparto/);
  assert.match(n, /Lo próximo sale mañana lunes desde el mediodía/);
  assert.match(n, /No digas «hoy lo tenés», «sale hoy»/);
  assert.equal(textoSalidaReparto(ar("2026-11-15T13:27:00")), "sale mañana lunes en el reparto del mediodía");
});

test("sábado después de las 15 sale el lunes; día hábil antes de las 11 sale hoy", () => {
  assert.match(notaRepartoDeHoy(ar("2026-11-14T16:00:00")), /ya pasaron las 15\. Lo próximo sale el lunes desde el mediodía/);
  assert.equal(textoSalidaReparto(ar("2026-11-14T16:00:00")), "sale el lunes en el reparto del mediodía");
  const habil = notaRepartoDeHoy(ar("2026-11-16T10:05:00"));
  assert.match(habil, /hoy es lunes, son las 10:05\. Lo que se cierra antes de las 11 lo intentamos llevar en el reparto de hoy del mediodía; si no entra, sale mañana martes 17\/11/);
  assert.match(habil, /intentamos que vaya en el reparto de hoy; si no, te lo llevo mañana martes 17\/11/);
  assert.doesNotMatch(habil, /No digas/);
  // 15/12 (Santiago): «intentamos que vaya en el pedido de hoy, pero si no va a ir mañana».
  assert.equal(textoSalidaReparto(ar("2026-11-16T10:05:00")), "intentamos que vaya en el reparto de hoy del mediodía; si no, sale mañana martes 17/11");
  assert.match(notaRepartoDeHoy(ar("2026-11-17T18:00:00")), /mañana miércoles desde el mediodía/);
});

test("lo por encargo llega en el próximo reparto después de hoy: el sábado es el lunes, no «mañana»", () => {
  assert.equal(proximoRepartoTrasHoy(ar("2026-11-14T10:00:00")), "el lunes");
  assert.equal(proximoRepartoTrasHoy(ar("2026-11-15T10:00:00")), "mañana");
  assert.equal(proximoRepartoTrasHoy(ar("2026-11-13T10:00:00")), "mañana");
});

test("pedido ENVIADO: el bot no lo pasa a mañana ni pregunta si llegó (Graciela AS-85, 16/11)", () => {
  const n = notaPedidoEnCamino("ENVIADO", "AS-00085", ar("2026-11-16T16:01:00"));
  assert.match(n, /AS-00085 de este cliente ya salió en el reparto de hoy/);
  assert.match(n, /no le digas que sale mañana/);
  assert.match(n, /no le preguntes si le llegó/);
  assert.equal(notaPedidoEnCamino("PENDIENTE_PAGO", "AS-00090"), "");
  assert.equal(notaPedidoEnCamino("ENTREGADO", "AS-00089"), "");
  assert.equal(notaPedidoEnCamino(null, "AS-00001"), "");
});

test("ENVIADO a la mañana: está en el reparto de hoy, todavía no va en camino (Lidia AS-92 y Quique AS-105, 17/11)", () => {
  const lidia = notaPedidoEnCamino("ENVIADO", "AS-00092", ar("2026-11-17T08:40:00"), "PAGA AL RECIBIR $22.000/$24.000");
  assert.match(lidia, /está en el reparto de hoy, que sale desde las 12/);
  assert.match(lidia, /Todavía NO va en camino/);
  assert.doesNotMatch(lidia, /Decile que el cadete va en camino/);
  assert.doesNotMatch(lidia, /Santiago/);
  const quique = notaPedidoEnCamino("ENVIADO", "AS-00105", ar("2026-11-17T16:30:00"), "Entrega a las 19. PAGA AL RECIBIR $22.000/$24.000");
  assert.match(quique, /sale desde las 19/);
  assert.match(quique, /Todavía NO va en camino/);
});

test("ENVIADO después de la hora del reparto: va en camino, sin nombrar a Santiago", () => {
  const n = notaPedidoEnCamino("ENVIADO", "AS-00092", ar("2026-11-17T16:30:00"), "PAGA AL RECIBIR $22.000/$24.000");
  assert.match(n, /el cadete va en camino/);
  assert.match(n, /se lo avisás al equipo/);
  assert.doesNotMatch(n, /Santiago/);
  assert.match(notaPedidoEnCamino("ENVIADO", "AS-00105", ar("2026-11-17T19:05:00"), "a las 19"), /PEDIDO EN CAMINO/);
});

test("hora pactada en las notas", () => {
  assert.equal(horaSalidaPactada("Entrega a las 19"), 19);
  assert.equal(horaSalidaPactada("19:30 hs"), 19.5);
  assert.equal(horaSalidaPactada("PAGA AL RECIBIR $22.000/$24.000"), 12);
  assert.equal(horaSalidaPactada(null), 12);
  assert.equal(horaSalidaPactada("a las 3"), 12);
  assert.equal(horaSalidaPactada("Horario: A partir de las 16:30 · Referencia: Al lado"), 16.5);
  assert.equal(horaSalidaPactada("Horario: después de las 18 hs · Venta por WhatsApp"), 18);
  assert.equal(horaSalidaPactada("Horario: Lunes 16/11 desde el mediodía"), 12);
  assert.equal(horaSalidaPactada("Horario: Martes 17, tipo 15:30 hs (preferencia)"), 15.5);
});

test("15/12: cierre de hoy en la zona: intento hoy, agendado el siguiente reparto", async () => {
  const { respaldoReparto, textoSalidaRepartoPedida, entregaCortaPedida } = await import("./salida-reparto");
  const lunes = ar("2026-11-16T10:05:00");
  assert.equal(respaldoReparto(lunes, null), "mañana martes 17/11");
  assert.equal(respaldoReparto(lunes, 0), "mañana martes 17/11");
  assert.equal(respaldoReparto(lunes, 3), null); // pidió el jueves
  assert.equal(respaldoReparto(ar("2026-11-16T16:00:00"), null), null); // después de las 15 ya va mañana
  assert.equal(respaldoReparto(ar("2026-11-14T10:00:00"), null), "el lunes 16/11"); // sábado: domingo no hay
  assert.equal(textoSalidaRepartoPedida(lunes, 0), "intentamos que vaya en el reparto de hoy del mediodía; si no, sale mañana martes 17/11");
  assert.equal(entregaCortaPedida(lunes, 0), "Hoy si entra, si no mañana martes 17/11, desde el mediodía");
});
