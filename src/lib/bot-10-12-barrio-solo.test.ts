// 10/12 (AS-00263): «Soy de Barrio San Roque» cerró el pedido sin calle ni número, como Carlos Paz y «sale hoy».
import { test } from "node:test";
import assert from "node:assert/strict";
import { tieneDireccion } from "./whatsapp-interactivo";

test("el barrio solo no es un domicilio: no cierra el pedido (AS-00263, 10/12)", () => {
  for (const t of ["Soy de Barrio San Roque", "Barrio mercantil", "barrio Las Malvinas", "B° Centro"]) assert.equal(tieneDireccion(t), false, t);
});

test("barrio con calle y número, manzana o esquina sigue siendo domicilio", () => {
  for (const t of [
    "Atahualpa 513 barrio general Belgrano",
    "Jorge Ordóñez 91, barrio las huertillas",
    "Barrio Las Malvinas manzana 3 lote 5",
    "Barrio Centro, esquina San Martín y Moreno",
    "calle Los Álamos, barrio Villa del Lago",
  ])
    assert.equal(tieneDireccion(t), true, t);
});
