import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cierreTrioPorDireccion } from "./direccion-sin-ia";
import { textoCiudadSinIA } from "./ciudad-sin-ia";

const pesos = (n: number) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
const envioPropia = () => 5000;
const primero = { de: "acopio", texto: "¡Hola! El Trío de frutos secos trae…: $ 29.900.\nLo dejás pedido acá 👉 https://x/carrito?p=c-trio-de-frutos-secos*1\n¿De qué ciudad sos?" };
const charla = (ciudad: string) => {
  const h = [primero, { de: "yo", texto: ciudad }];
  const bot = textoCiudadSinIA({ texto: ciudad, historial: [primero], nombre: null, envioPropia, pesos });
  assert.ok(bot, ciudad);
  return [...h, { de: "acopio", texto: bot }];
};

test("28/12: ciudad → dirección → pedido, con el mensaje que de verdad manda el bot sin IA", () => {
  const c = cierreTrioPorDireccion("Paysandú 1056 barrio Residencial América", charla("Cba capital"), envioPropia);
  assert.deepEqual(c, { direccion: "Paysandú 1056 barrio Residencial América", costo: 5000, lugar: "Córdoba Capital", cantidad: 1 });
  const vcp = cierreTrioPorDireccion("Alem 1012", charla("Carlos Paz"), envioPropia);
  assert.equal(vcp?.lugar, "Carlos Paz");
  assert.equal(vcp?.costo, 5000);
  // Alta Gracia: el envío que se le dijo es el que se cobra.
  assert.equal(cierreTrioPorDireccion("Piedra Luna 33", charla("Alta gracia Córdoba"), envioPropia)?.costo, 20000);
  // El mensaje ya guardado como último del historial no confunde.
  const h = charla("Cordoba capital");
  assert.ok(cierreTrioPorDireccion("Santa Clara 486 B° Cáceres", [...h, { de: "yo", texto: "Santa Clara 486 B° Cáceres" }], envioPropia));
});

test("28/12: lo que no es una dirección, o no viene después de la pregunta del bot, no crea pedido", () => {
  const h = charla("Cba capital");
  for (const t of ["Ok gracias", "Mañana te paso", "Cuánto sale el envío?", "Dónde están ubicados?", "Te envío la ubicación donde voy a estar", "Soy de Rosario, San Martín 450"]) {
    assert.equal(cierreTrioPorDireccion(t, h, envioPropia), null, t);
  }
  // Lo que escribió una persona («¿Me pasás calle, número y barrio?» a mano) no dispara pedidos.
  const mano = [primero, { de: "yo", texto: "Cba capital" }, { de: "acopio", texto: "Te lo llevamos. ¿Me pasás calle, número y barrio?" }];
  assert.equal(cierreTrioPorDireccion("Paysandú 1056", mano, envioPropia), null);
  // Fuera de Córdoba nunca se pide dirección: no hay pedido al recibir.
  const afuera = [primero, { de: "yo", texto: "Soy de Salta" }, { de: "acopio", texto: textoCiudadSinIA({ texto: "Soy de Salta", historial: [primero], nombre: null, envioPropia, pesos })! }];
  assert.equal(cierreTrioPorDireccion("Belgrano 450", afuera, envioPropia), null);
});

test("28/12: atencion.ts cierra la venta por dirección antes de pensar, y no con un pedido ya creado", () => {
  const s = fs.readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(s, /await atenderDireccionTrioSinIA\(e, texto\)\)\) return;/);
  const f = s.slice(s.indexOf("async function atenderDireccionTrioSinIA"));
  assert.match(f.slice(0, 2000), /startsWith\("orden:"\)[\s\S]{0,300}PEDIDO_CERRADO\.includes[\s\S]{0,40}return false/);
  assert.match(f.slice(0, 2000), /cerrarVenta\(e\.clave, e\.nombre, "AL_RECIBIR", caminoTrio\(c.cantidad\)/);
});
