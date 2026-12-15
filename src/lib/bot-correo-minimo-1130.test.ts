import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// 30/11 (Cerrador): en correo el bot decía «con compra mínima de $20.000 cumplida» y a Alicia (Zárate)
// le cerró el mensaje sin pregunta. vendedor.ts carga Prisma: se lee el texto de las reglas del archivo.
const fuente = readFileSync(join(__dirname, "vendedor.ts"), "utf8");
const prompt = fuente.slice(fuente.indexOf("function instrucciones("), fuente.indexOf("function cantidadCombo("));
const correo = prompt.split("\n").find((l) => l.includes("RESTO DEL PAÍS POR VÍA CARGO")) ?? "";

test("en correo no se nombra la compra mínima si el pedido ya llega", () => {
  assert.match(correo, /Si el pedido ya llega a \$20\.000, NO nombres la compra mínima/);
});

test("todo mensaje de correo cierra con una pregunta que pide un sí", () => {
  assert.match(correo, /termina con UNA pregunta de cierre/);
  assert.match(correo, /nunca cierres con una afirmación sola/);
});

test("el pago por correo sigue siendo antes de despachar y sin mandar al carrito", () => {
  assert.match(correo, /se paga antes de despachar/);
  assert.doesNotMatch(correo, /link de Mercado Pago/);
});
