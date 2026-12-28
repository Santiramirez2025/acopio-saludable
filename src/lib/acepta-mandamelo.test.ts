import { test } from "node:test";
import assert from "node:assert/strict";
import { aceptaPresupuesto, cierraPresupuestoAlRecibir } from "./presupuesto-aceptado";

const previo = "Dale, te lo llevamos mañana lunes desde el mediodía. Son $34.900 y lo pagás cuando te llega.";

test("«Mándame lo porfavor» es un sí", () => {
  assert.equal(aceptaPresupuesto("Mándame lo porfavor", previo), true);
  assert.equal(aceptaPresupuesto("traémelo", previo), true);
  assert.equal(aceptaPresupuesto("Lo quiero", previo), true);
});

test("negativos siguen siendo no", () => {
  assert.equal(aceptaPresupuesto("no lo quiero", previo), false);
  assert.equal(aceptaPresupuesto("mandamelo después", previo), false);
  assert.equal(aceptaPresupuesto("¿me lo mandás mañana?", previo), false);
});

test("caso Paula 20/12: dirección + «Mándame lo» crea el pedido en Capital", () => {
  const hist = [
    { de: "yo" as const, texto: "Hola. ¿Puedo obtener más información sobre esto?" },
    { de: "acopio" as const, texto: "Es el Trío: 1 kg de mix con cajú y girasol, 1 kg de dátiles y 1 kg de pasas. Te dura todo el mes y sale $24.000. Con el envío a Córdoba son $34.900, y lo pagás cuando te llega. ¿Querés que lo dejemos listo?" },
    { de: "yo" as const, texto: "Mí dirección es gra. Alvear 335 .piso 6 depto A" },
    { de: "acopio" as const, texto: "¡Gracias! Son $34.900 y lo pagás cuando te llega 🙌" },
  ];
  const r = cierraPresupuestoAlRecibir(hist as never, "Mándame lo porfavor");
  assert.equal(r.crear, true);
});
