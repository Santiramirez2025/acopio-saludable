import { test } from "node:test";
import assert from "node:assert/strict";
import { fotosOportunas, DESPEDIDA_A_FUTURO } from "./galeria";
import { readFileSync } from "node:fs";

test("5/12 Mariza y Claudio: la despedida «cuando tengas la plata… lo dejamos agendado» no manda la foto de cómo llega", () => {
  const h = [{ de: "acopio", texto: "🎁 ¡Hola! El Kit Regalo ($ 99.000) trae 4 kg de mix…" }];
  for (const [entrante, respuesta] of [
    ["Genial!!!", "¡Dale! Cuando tengas la plata juntada, escribinos y lo dejamos agendado. ¡Éxitos con la juntada! 🙌"],
    ["Gracias igual", "Dale, gracias por escribirnos. Cuando quieras lo dejamos agendado."],
  ]) {
    const f = fotosOportunas({ entrante, respuesta, historial: h as never });
    assert.ok(!f.some((x) => /real-asi-llega/.test(x.url)), entrante);
  }
  assert.ok(DESPEDIDA_A_FUTURO.test("Cuando cobres nos escribís y te lo armamos"));
});

test("5/12: cuando el pedido de verdad queda agendado, la foto de cómo llega sigue saliendo", () => {
  const f = fotosOportunas({ entrante: "Rivadavia 364", respuesta: "Listo, queda agendado: te lo llevamos el viernes 11/12 desde el mediodía.", historial: [] as never });
  assert.ok(f.some((x) => /real-asi-llega/.test(x.url)));
});

test("5/12: en la zona, a «espero cobrar» se le ofrece agendar para el día que cobra (una vez, sin seña); por correo, reserva 7 días", () => {
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  assert.match(src, /ESPERA COBRAR/);
  assert.match(src, /UNA sola vez agendarlo para ese día/);
  assert.match(src, /sin seña/);
  assert.match(src, /reservado a este precio por 7 días/);
});
