// 11/12 (José, AS-00266): el bot cotizó Córdoba con el envío vigente ($10.900, $34.900 el Trío a la puerta), el cliente
// dijo «Ok» y el pedido salió como Villa Carlos Paz con $5.000. El cierre tiene que reconocer el envío del viaje vigente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cotizamosViajeCordoba } from "./pedido-charla";

const yo = (texto: string) => ({ de: "yo" as const, texto });
const acopio = (texto: string) => ({ de: "acopio" as const, texto });

test("11/12 AS-00266: «$24.000 más $10.900 de envío, $34.900» es el viaje a Córdoba", () => {
  const hist = [
    yo("para el día lunes quiero esa oferta . Calle Domingo de Irala 1713 entre Río Negro y Laspiur (kiosko gaspar)"),
    acopio("[Foto] Tu presupuesto: $ 34.900"),
    acopio(
      "Hola José! Te habla el asistente de Acopio 🤖. Dale. El Trío trae 1 kg de mix con cajú y girasol, 1 kg de dátiles y 1 kg de pasas. Son $24.000 más $10.900 de envío a tu casa, $34.900 en total, y lo pagás cuando te llega.\n\n¿Te lo dejo listo?",
    ),
  ];
  assert.equal(cotizamosViajeCordoba(hist), true);
});

test("25/12: $34.900 a la puerta ya no dice Córdoba (Carlos Paz paga lo mismo); «Córdoba Capital» sí", () => {
  assert.equal(cotizamosViajeCordoba([acopio("Te queda en $34.900 a la puerta y lo pagás cuando te llega. ¿Te lo dejo listo?")]), false);
  assert.equal(cotizamosViajeCordoba([acopio("Envío a Córdoba Capital $5.000. Te lo llevamos mañana y lo pagás cuando te llega.")]), true);
});

test("11/12: el envío viejo de $9.000 se sigue reconociendo (charlas de antes del 8/12)", () => {
  assert.equal(cotizamosViajeCordoba([acopio("Son $24.000 más $9.000 de envío, $33.000 al recibir")]), true);
});

test("11/12: Carlos Paz y las vecinas no se confunden con Córdoba", () => {
  assert.equal(cotizamosViajeCordoba([acopio("Envío a Villa Carlos Paz: $5.000 con cualquier pedido, y lo pagás al recibir.")]), false);
  assert.equal(cotizamosViajeCordoba([acopio("Envío a Icho Cruz: $10.000 con cualquier pedido. Son $34.000 en total.")]), false);
  assert.equal(cotizamosViajeCordoba([acopio("Son $24.000 más $5.000 de envío, $29.000 en total.")]), false);
});
