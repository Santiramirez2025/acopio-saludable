import { test } from "node:test";
import assert from "node:assert/strict";
import { productoPreguntado, textoPrecioProductoSinIA } from "./precio-producto-sin-ia";

const pesos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
const P = (producto: string, presentacion: string, precio: number, contenido: number | null = null, unidad: string | null = null) => ({ producto, presentacion, precio, contenido, unidad });
const productos = [
  P("Nuez mariposa light", "x 250 g", 7400, 250, "g"),
  P("Nuez Mariposa blanca light", "x 1 kg", 24500, 1, "kg"),
  P("Nuez moscada molida económica", "x 100 g", 1850, 100, "g"),
  P("Almendras Non Pareil", "x 1 kg", 21000, 1, "kg"),
  P("Pasas de uva negras sin semilla", "x 1 kg", 6900, 1, "kg"),
];

test("28/12 Fany: «El kilo de nuez cuánto está» recibe el precio de la lista, primero el de 1 kg", () => {
  const t = textoPrecioProductoSinIA({ texto: "El kilo de nuez cuánto está", historial: [], productos, pesos });
  assert.ok(t);
  assert.match(t, /^Sí, tenemos:\n• Nuez Mariposa blanca light x 1 kg: \$24\.500/);
});

test("28/12: plurales y otras formas de preguntar el precio", () => {
  for (const texto of ["Cuánto salen las almendras?", "Precio de almendras", "Tienen almendra?", "Y nueces también tienen ?", "cuanto esta el kilo de nueces"]) {
    assert.ok(textoPrecioProductoSinIA({ texto, historial: [], productos, pesos }), texto);
  }
});

test("28/12: lo que no está en la lista no se inventa (Fany: mijo, fruta abrillantada)", () => {
  assert.equal(textoPrecioProductoSinIA({ texto: "Y mijo también tienen ?", historial: [], productos, pesos }), null);
  const venia = [{ de: "yo", texto: "El kilo de nuez cuánto está" }];
  assert.deepEqual(productoPreguntado("Fruta abrillantados", venia), ["fruta", "abrillantado"]);
  assert.equal(textoPrecioProductoSinIA({ texto: "Fruta abrillantados", historial: venia, productos, pesos }), null);
});

test("28/12: no pisa las otras reglas ni contesta lo que no es una pregunta de producto", () => {
  for (const texto of ["Cuánto sale el envío?", "Quiero el Trío de 3 kilos", "En cuanto días llegaría", "Acá a Mosconi", "Ok gracias", "Soy de Córdoba capital", "Dónde están ubicados?", "Cómo se paga?", "Me encantaría pero nooo", "Almendras"]) {
    assert.equal(textoPrecioProductoSinIA({ texto, historial: [], productos, pesos }), null, texto);
  }
});

test("28/12: el precio va antes del Trío, y una reacción no recibe la espera (Yris, Rosalia)", async () => {
  const fs = await import("node:fs");
  const s = fs.readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  const precio = s.indexOf("textoPrecioProductoSinIA({ texto: c.texto");
  const trio = s.indexOf("// El Trío (o el combo del anuncio) con precio y link");
  assert.ok(precio > 0 && trio > 0 && precio < trio);
  assert.match(s, /\[\(reacci\[oó\]n\|sticker\)/);
  for (const texto of ["Precio de cada producto", "Que otras promos hay?", "[reacción ❤️]"]) assert.equal(productoPreguntado(texto), null, texto);
});
