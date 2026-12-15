// 15/12 (Santiago, por Cristina): él tomó la charla, le pidió la ubicación y se la devolvió al bot. Cuando ella la
// manda, el bot la carga en el pedido ya tomado y lo confirma, sin pedirla de nuevo y sin mensajes automáticos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { direccionParaCargar, lePedimosDireccion, textoDireccionCargada } from "./falta-direccion";
import { sinFrasePago, soloDireccion } from "./whatsapp-interactivo";

const limpiar = (t: string) => soloDireccion(sinFrasePago(t));
const sin = { pideProductos: false, limpiar };

test("la ubicación de WhatsApp y la calle escrita cuentan como dirección para el pedido", () => {
  assert.equal(direccionParaCargar("Te mando mi ubicación: Av. San Martín 1234, Carlos Paz (-31.42, -64.49)", sin), "Av. San Martín 1234, Carlos Paz");
  assert.equal(direccionParaCargar("Te mando mi ubicación: sin dirección (-31.42, -64.49)", sin), "-31.42,-64.49");
  const d = direccionParaCargar("Hola! Mi dirección es Belgrano 120, barrio Centro", sin);
  assert.ok(d && /Belgrano 120/.test(d) && !/Hola/.test(d), d ?? "null");
});

test("una pregunta, un pedido de productos o un texto sin calle no se cargan como dirección", () => {
  assert.equal(direccionParaCargar("¿Llegan a Belgrano 120?", sin), null);
  assert.equal(direccionParaCargar("quiero 1 kg de almendras, vivo en Belgrano 120", { ...sin, pideProductos: true }), null);
  assert.equal(direccionParaCargar("ok gracias", sin), null);
  assert.equal(direccionParaCargar("Si quiero.1 k de dátiles.1 de pasas que son 24.000", sin), null);
});

test("se nota que le pedimos la dirección, la haya pedido el bot o Santiago a mano", () => {
  assert.ok(lePedimosDireccion("Para confirmarlo me falta tu dirección…\n[Botón: Enviar ubicación]"));
  assert.ok(lePedimosDireccion("Hola Cristina! ¿me mandás tu ubicación 📍 o calle, número y barrio?"));
  assert.ok(!lePedimosDireccion("¡Gracias por tu compra!"));
});

test("la confirmación es una línea con el número del pedido", () => {
  assert.equal(textoDireccionCargada({ nombre: "Cristina", numero: "AS-00279" }), "¡Listo, Cristina! Ya tengo tu dirección 📍 Tu pedido AS-00279 queda confirmado ✅");
  assert.ok(!textoDireccionCargada({ nombre: null, numero: "AS-1" }).includes("undefined"));
});

test("en el bot: va después de la ráfaga, antes del modelo, solo con un pedido tomado o sin carrito, y responde al cliente", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  const i = src.indexOf("dirección cargada en el pedido");
  assert.ok(i > 0);
  assert.ok(src.indexOf("llegó otro después, contesta ese") < i, "después de esperar la ráfaga");
  assert.ok(i < src.indexOf("Botones que no necesitan al modelo"), "antes de los botones y del modelo");
  const bloque = src.slice(src.lastIndexOf("15/12 (Santiago, por Cristina)", i), i + 200);
  assert.match(bloque, /!g \|\| g\.startsWith\("orden:"\)/);
  assert.match(bloque, /completarDireccion\(e\.clave, dir\)/);
  assert.match(bloque, /await responder\(e\.clave, textoDireccionCargada/);
  assert.match(bloque, /g \|\| lePedimosDireccion\(ultimoNuestro\)/);
  assert.match(src, /const ubicCargada = ubic \? await completarDireccion\(e\.clave, ubic\)/);
});
