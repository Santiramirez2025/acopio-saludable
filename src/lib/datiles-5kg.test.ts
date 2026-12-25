import { test } from "node:test";
import assert from "node:assert/strict";
import { anuncioDatiles5kg, instruccionDatiles5kg, DATILES_5KG } from "./datiles-5kg";
import { anuncioDelTrio } from "./whatsapp-interactivo";
import { precioDe, PRODUCTOS_PROVEEDORES } from "./catalogo-proveedores";
import { precioVenta } from "./precios";
import { NO_PAUSAR_SOLO } from "./granja-web";

test("el anuncio de dátiles 5 kg se reconoce y no es el Trío", () => {
  for (const t of ["¿No encontrás dátiles? 5 kilos a $47.500", "En el súper te venden una cajita. Acá, 5 kilos de dátiles", "5 kg de dátiles a $47.500 — para las fiestas"]) {
    assert.ok(anuncioDatiles5kg(t), t);
    assert.equal(anuncioDelTrio(t), false, t);
  }
  assert.equal(anuncioDatiles5kg("3 kilos a $24.000: mix, dátiles y pasas"), false);
  assert.equal(anuncioDatiles5kg(""), false);
});

test("precio de la bolsa de 5 kg alineado con el anuncio y no se pausa sola", () => {
  const p = PRODUCTOS_PROVEEDORES.find((x) => x.codigo === "LG-DATIL-5KG")!;
  assert.equal(precioDe(p), 43_800);
  for (const r of [8, 8.5, 9]) assert.equal(precioVenta(precioDe(p), r), DATILES_5KG.precio);
  assert.equal(DATILES_5KG.precio, 47_500);
  assert.ok(NO_PAUSAR_SOLO.has("LG-DATIL-5KG"));
});

test("la instrucción da los totales a la puerta", () => {
  const t = instruccionDatiles5kg(true);
  assert.match(t, /\$47\.500/); assert.match(t, /\$52\.500/); assert.match(t, /\$52\.500/); assert.match(t, /no el Trío/);
});
