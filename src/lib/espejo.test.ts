import { test } from "node:test";
import assert from "node:assert/strict";
import { espejarLargo, topePalabras } from "./espejo";

test("espejo: a un mensaje chiquito, una respuesta chiquita con el precio y la pregunta", () => {
  const largo =
    "¡Hola! La nuez mariposa está $24.500 el kilo, fraccionada en el día. Es la que más sale para picar y para cocinar, muy fresca y clarita. También tenemos la nuez con cáscara, que rinde menos. En Carlos Paz te la llevamos con $5.000 de envío. ¿Te la sumo?";
  const corto = espejarLargo(largo, "precio nuez?");
  assert.ok(corto.split(/\s+/).length < largo.split(/\s+/).length);
  assert.ok(corto.includes("$24.500"));
  assert.ok(corto.endsWith("¿Te la sumo?"));
  assert.ok(!corto.includes("rinde menos"));
});

test("espejo: no toca lo que ya es corto, las listas pedidas ni los datos para pagar", () => {
  assert.equal(espejarLargo("La nuez está $24.500 el kilo. ¿Te la sumo?", "nuez"), "La nuez está $24.500 el kilo. ¿Te la sumo?");
  const lista = "Te paso precios por kilo de hoy:\n• Nuez mariposa $24.500\n• Almendras $19.000\n• Pasas de uva $5.900\n¿Cuál te sumo?";
  assert.equal(espejarLargo(lista, "precios"), lista);
  const pago = "Perfecto, el total es $29.000. Podés transferir al alias acopio.saludable a nombre de Santiago. Cuando lo mandes, pasame el comprobante. Te lo llevamos hoy a la tarde. ¿Te queda bien?";
  assert.equal(espejarLargo(pago, "ok"), pago);
});

test("espejo: el tope crece con lo que escribió la persona", () => {
  assert.ok(topePalabras("nuez") < topePalabras("hola buenas tardes quería saber el precio de la nuez mariposa y si llegan a mi barrio"));
});
