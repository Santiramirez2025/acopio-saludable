import { test } from "node:test";
import assert from "node:assert/strict";
import { demoraHumanaMs, DEMORA_MIN_MS } from "./demora-humana";
import { ordenarYPartir, pausasDeTanda, partirTexto, PAUSA_MIN_MS, PAUSA_MAX_MS, PAUSAS_TOPE_MS } from "./envio-pausado";
import { esperaRafagaMs, contestaEste } from "./espera-rafaga";
import type { Saliente } from "./whatsapp-interactivo";

test("timing 18/12: un mensaje corto no sale en menos de 3 s, ni a un «hola», y no se parte", () => {
  assert.equal(DEMORA_MIN_MS, 3000);
  assert.ok(demoraHumanaMs("¡Hola! ¿De qué ciudad sos?".length) >= 3000);
  const t = ordenarYPartir([{ tipo: "texto", texto: "¡Hola! ¿De qué ciudad sos?" }]);
  assert.equal(t.length, 1);
  assert.deepEqual(pausasDeTanda(t), [0]);
});

test("timing 18/12: una respuesta larga sale en 2 o 3 mensajes, con 2 a 4 s entre uno y otro, y la foto y los botones al final", () => {
  const largo = [
    "¡Hola, Marta! El Trío trae 1 kg de mix con cajú y girasol, 1 kg de dátiles y 1 kg de pasas negras: 3 kilos en total, recién fraccionados.",
    "En Córdoba Capital son $34.900 con el envío a tu casa. Repartimos nosotros, así que te avisamos antes de llegar y lo coordinamos con vos.",
    "Si querés sumar algo más, el envío es uno solo: por ejemplo 1 kg de nuez son $24.500 y 1 kg de almendras $39.000.",
  ].join("\n\n");
  const tanda: Saliente[] = [
    { tipo: "imagen", url: "https://x/trio.jpg", pie: "El Trío" },
    { tipo: "texto", texto: largo },
    { tipo: "botones", cuerpo: "¿Te lo dejo listo?", botones: [{ id: "si", titulo: "Sí, dejalo listo" }] },
  ];
  const out = ordenarYPartir(tanda);
  const textos = out.filter((m) => m.tipo === "texto");
  assert.ok(textos.length >= 2 && textos.length <= 3, String(textos.length));
  assert.equal(textos.map((m) => (m as { texto: string }).texto).join("\n\n"), largo); // no se pierde nada
  assert.deepEqual(out.map((m) => m.tipo), [...textos.map(() => "texto"), "imagen", "botones"]);
  const p = pausasDeTanda(out);
  assert.equal(p[0], 0);
  for (const x of p.slice(1)) assert.ok(x >= PAUSA_MIN_MS && x <= PAUSA_MAX_MS, String(x));
  assert.ok(p.reduce((a, b) => a + b, 0) <= PAUSAS_TOPE_MS);
  assert.ok(partirTexto(largo).length <= 3);
  // Un texto largo de un solo párrafo no se corta a la mitad de una frase.
  assert.equal(partirTexto("a".repeat(500)).length, 1);
});

test("timing 18/12: un cuerpo largo de botones manda el texto antes y deja la pregunta con los botones", () => {
  const cuerpo = `${"Te anoté el pedido AS-00400: 2 Tríos, $58.900 con el envío. ".repeat(6)}\n\n¿Lo confirmamos?`;
  const out = ordenarYPartir([{ tipo: "botones", cuerpo, botones: [{ id: "ok", titulo: "Confirmar" }] }]);
  assert.equal(out[out.length - 1].tipo, "botones");
  assert.equal((out[out.length - 1] as { cuerpo: string }).cuerpo, "¿Lo confirmamos?");
  assert.equal(out[0].tipo, "texto");
});

test("timing 18/12: ráfaga de 3 mensajes (saludo, dirección, pregunta) → una sola respuesta, con la espera de siempre (9 a 18 s)", () => {
  const rafaga = [
    { id: "m1", texto: "Hola buenas" },
    { id: "m2", texto: "Av. Colón 1234, Alberdi" },
    { id: "m3", texto: "¿cuánto sale el envío?" },
  ];
  for (const m of rafaga) {
    const ms = esperaRafagaMs(m.texto);
    assert.ok(ms >= 9000 && ms <= 18000, `${m.texto}: ${ms}`);
  }
  // Después de la espera, solo contesta el mensaje que sigue siendo el último del cliente.
  const ultimo = "m3";
  assert.deepEqual(rafaga.filter((m) => contestaEste(m.id, ultimo)).map((m) => m.id), ["m3"]);
});
