// 15/12: tablero de lectura rápida (qué día va cada pedido, cuánto se le dijo al cliente, en qué está cada charla).
import { test } from "node:test";
import assert from "node:assert/strict";
import { diaAR, diaDeHorario, diaDelMes, grupoReparto, enQueEsta, esPreguntaDeCierre, fechaAR, horaAR, leerNotas, lineaTexto, textoLleva, ultimoMontoDicho } from "./tablero";

test("la hora y el día salen en hora de Córdoba", () => {
  assert.equal(horaAR("2026-12-15T16:04:00Z"), "13:04");
  assert.equal(fechaAR("2026-12-16T01:30:00Z"), "15/12 22:30");
  assert.equal(diaAR(new Date("2026-12-16T01:30:00Z")), "martes");
  assert.equal(diaAR(new Date("2026-12-15T17:00:00Z"), 1), "miércoles");
});

test("el día de entrega se lee del horario como en la hoja de Reparto", () => {
  const n = leerNotas("Horario: Miércoles 16/12 desde el mediodía · Venta por WhatsApp · Avisar al llegar, no anda el portero");
  assert.equal(n.horario, "Miércoles 16/12 desde el mediodía");
  assert.deepEqual(n.resto, ["Avisar al llegar, no anda el portero"]);
  assert.equal(diaDeHorario(n.horario, "martes"), "miércoles");
  assert.equal(diaDeHorario("hoy a la tarde", "martes"), "martes");
  assert.equal(diaDeHorario("", "martes"), "");
});

test("cuánto le dijimos: el último mensaje nuestro con un monto (Silvio 15/12)", () => {
  const ms = [
    { de: "bot", texto: "Son $37.000 en total. ¿Lo dejamos así?", fecha: "2026-12-15T16:04:00Z" },
    { de: "bot", texto: "[Video] Mix clásico $11.500 el kilo", fecha: "2026-12-15T16:04:10Z" },
    { de: "bot", texto: "Con el envío a Córdoba Capital ($10.900) son $47.900. ¿Lo dejamos así?", fecha: "2026-12-15T16:04:30Z" },
    { de: "cliente", texto: "Sí, dejalo así", fecha: "2026-12-15T16:04:50Z" },
    { de: "bot", texto: "Dale, va mañana. Si querés sumar 1 kg de avena por $4.600, va en el mismo envío.", fecha: "2026-12-15T16:04:55Z" },
    { de: "bot", texto: "Listo, Silvio.", fecha: "2026-12-15T16:07:00Z" },
  ];
  assert.deepEqual(ultimoMontoDicho(ms), { texto: "Con el envío a Córdoba Capital ($10.900) son $47.900. ¿Lo dejamos así?", hora: "15/12 13:04" });
  assert.equal(ultimoMontoDicho([{ de: "cliente", texto: "¿cuánto sale? $5", fecha: "2026-12-15T16:00:00Z" }]), null);
});

test("en qué está la charla: una reacción del cliente no cuenta como pregunta", () => {
  assert.equal(enQueEsta([{ de: "bot", texto: "¿Te lo dejo listo?", fecha: "x" }]), "espera-cliente");
  assert.equal(enQueEsta([{ de: "bot", texto: "¿Te lo dejo listo?", fecha: "x" }, { de: "cliente", texto: "[reacción 👍]", fecha: "y" }]), "espera-cliente");
  assert.equal(enQueEsta([{ de: "bot", texto: "Hola", fecha: "x" }, { de: "cliente", texto: "¿Llegan a Malagueño?", fecha: "y" }]), "espera-nosotros");
  assert.equal(enQueEsta([]), "sin-mensajes");
});

test("una pregunta de cierre se reconoce; un saludo no", () => {
  assert.ok(esPreguntaDeCierre("$29.000 y lo pagás cuando te llega. ¿Te lo dejo listo para el próximo reparto?"));
  assert.ok(esPreguntaDeCierre("Con 2 kilos son $49.500. ¿Lo armamos de 2 kilos?"));
  assert.ok(!esPreguntaDeCierre("¡Gracias, Beatriz! Felices fiestas."));
});

test("la línea de un pedido trae número, cliente, total, lo que lleva y la dirección", () => {
  const lleva = textoLleva([
    { producto: "Mix Clásico con cajú y girasol", presentacion: "x 1 kg", cantidad: 2 },
    { producto: "Dátiles con carozo", presentacion: "x 1 kg", cantidad: 1 },
  ]);
  assert.equal(lleva, "Mix Clásico con cajú y girasol x 1 kg ×2 · Dátiles con carozo x 1 kg ×1");
  const l = lineaTexto({ numero: 291, cliente: "Silvio", dia: "miércoles", horario: "Miércoles 16/12 desde el mediodía", lleva, total: 47900, envio: 10900, cobro: "al recibir", direccion: "Santiago del Estero 38, 2° A, Córdoba", mapa: null, panel: "", whatsapp: "https://wa.me/5493515320069?text=x", nota: "Avisar al llegar" });
  assert.match(l, /📲 https:\/\/wa\.me\/5493515320069/);
  assert.match(l, /^291 Silvio · \$47\.900 al recibir · Mix/);
  assert.match(l, /Santiago del Estero 38/);
});

test("una fecha en el horario manda sobre el nombre del día (Sonia 229: «Martes 22» no es hoy martes 15)", () => {
  const ahora = new Date("2026-12-15T18:00:00Z");
  assert.equal(diaDelMes("Martes 22 desde el mediodía (cobra el 21)"), 22);
  assert.equal(diaDelMes("Miércoles 16/12 desde el mediodía"), 16);
  assert.equal(diaDelMes("a la tarde"), null);
  assert.equal(grupoReparto("Martes 22 desde el mediodía", ahora), "otro");
  assert.equal(grupoReparto("Miércoles 16/12 desde el mediodía", ahora), "manana");
  assert.equal(grupoReparto("hoy a la tarde", ahora), "hoy");
  assert.equal(grupoReparto("martes 15/12, de 14 a 18", ahora), "hoy");
  assert.equal(grupoReparto("", ahora), "sin-dia");
});

test("el día sale del primer día nombrado y de toda la nota (Juana 286, Cristina 279, Norma 284)", () => {
  const ahora = new Date("2026-12-15T18:00:00Z");
  assert.equal(grupoReparto("miércoles desde el mediodía (mañana martes no está)", ahora), "manana");
  assert.equal(grupoReparto("Entregar el día que pidió la clienta (de lunes a sábado), desde el mediodía", ahora), "sin-dia");
  assert.equal(grupoReparto("", ahora, "KIT REGALO · armar: 4 kg · Martes 15/12, a la tarde"), "hoy");
  assert.equal(grupoReparto("Lunes 14/12, puede recibir a cualquier hora", ahora), "otro");
  assert.equal(grupoReparto("Cualquier horario", ahora, "Venta por WhatsApp"), "sin-dia");
});
