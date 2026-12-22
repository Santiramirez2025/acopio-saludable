import { test } from "node:test";
import assert from "node:assert/strict";
import { CUERPO_SIN_STOCK, textoSinStock, BOTONES_SIN_STOCK } from "./sin-stock";
import { planReprogramar } from "./reprogramar";

test("19/12: plantilla de pedido reprogramado por falta de stock", () => {
  assert.equal(textoSinStock("Soledad", "AS-00307", "dátiles", "martes 22/12"),
    "Hola Soledad, te escribimos de Acopio Saludable por tu pedido AS-00307. Nos quedamos sin dátiles y vuelve a entrar el martes 22/12, así que tu pedido pasa para ese día. Si no querés esperar, te lo llevamos antes con un reemplazo, al mismo precio. ¿Qué preferís?");
  assert.equal((CUERPO_SIN_STOCK.match(/\{\{\d\}\}/g) ?? []).length, 4);
  assert.deepEqual(BOTONES_SIN_STOCK, ["Espero", "Quiero el reemplazo"]);
  assert.ok(BOTONES_SIN_STOCK.every((b) => b.length <= 25));
  const plan = planReprogramar([{ telefono: "5493515168736", nombre: "Soledad", pedido: "AS-00307", dia: "martes 22/12" }, { telefono: "5493516147881", nombre: "X", pedido: "AS-1", dia: "martes" }], new Set(["5493516147881"]));
  assert.equal(plan.enviar.length, 1);
  assert.match(plan.salteados["AS-1"], /bloqueado/);
});
