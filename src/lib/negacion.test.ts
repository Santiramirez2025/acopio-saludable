import { test } from "node:test";
import assert from "node:assert/strict";
import { niegaProducto, nombraLoNegado, productosNegados } from "./negacion";
import { contestaEste, esperaRafagaMs } from "./espera-rafaga";

test("negación: «no quiero dátiles» y «sin pasas» son rechazos; «sin sal» y «sin TACC» describen el producto", () => {
  assert.deepEqual(productosNegados("No quiero dátiles"), ["datil"]);
  assert.deepEqual(productosNegados("El mix de frutos secos pero sin pasas"), ["pasa"]);
  assert.deepEqual(productosNegados("que no traiga maní ni pasas"), ["mani", "pasa"]);
  assert.ok(niegaProducto("el trío pero en vez de dátiles otra cosa"));
  for (const t of ["maní sin sal", "pasas sin semilla", "tenés algo sin TACC?", "granola sin azúcar", "quiero dátiles", "sin apuro", "no, gracias"]) assert.equal(niegaProducto(t), false, t);
});

test("negación: no se muestra la foto de lo que dijo que no quiere", () => {
  assert.equal(nombraLoNegado("Pasas de uva · $5.900 el kilo", "El mix de frutos secos pero sin pasas"), true);
  assert.equal(nombraLoNegado("Así son los dátiles del Trío: carnosos y con carozo", "no quiero datiles"), true);
  assert.equal(nombraLoNegado("Mix clásico con cajú y girasol", "El mix de frutos secos pero sin pasas"), true); // trae pasas
  assert.equal(nombraLoNegado("Nuez mariposa", "El mix de frutos secos pero sin pasas"), false);
  assert.equal(nombraLoNegado("Pasas de uva · $5.900 el kilo", "quiero pasas"), false);
});

test("ráfaga: tres mensajes seguidos del cliente → contesta uno solo, el último", () => {
  const ids = ["m1", "m2", "m3"];
  const ultimo = ids[ids.length - 1]; // lo que devuelve ultimoDelCliente cuando termina la espera de cada uno
  assert.deepEqual(ids.filter((id) => contestaEste(id, ultimo)), ["m3"]);
  assert.equal(contestaEste("m1", null), true); // si no se pudo leer el último, no se queda callado
});

test("ráfaga: se espera más en lo que casi siempre sigue (dirección, corto sin pregunta, saludo)", () => {
  assert.equal(esperaRafagaMs("Francisco N de Laprida 470 3 B"), 16000);
  assert.equal(esperaRafagaMs("Tengo una duda"), 16000);
  assert.equal(esperaRafagaMs("Hola"), 18000);
  assert.equal(esperaRafagaMs("¿Cuánto sale el envío a Bialet Massé?"), 9000);
});

test("revisión 18/12: «sin maní» no muestra el mix clásico (trae maní) y «trío sin dátiles» no muestra el Trío", () => {
  assert.equal(nombraLoNegado("Mix clásico con cajú · $14.000 el kilo", "Tenés mix de frutos secos sin maní?"), true);
  assert.equal(nombraLoNegado("Así armamos tu mix de frutos secos, a mano · Mix clásico con cajú y girasol", "un mix sin pasas"), true);
  assert.equal(nombraLoNegado("Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)", "quiero el trío pero sin dátiles"), true);
  assert.equal(nombraLoNegado("Nuez mariposa · $24.500 el kilo", "mix sin maní"), false);
});

import { notaDeCambios } from "./negacion";
test("revisión 18/12: «el trío pero sin dátiles» queda anotado en el pedido; «sin sal» no", () => {
  assert.match(notaDeCambios(["Hola quiero el trío pero sin dátiles", "Córdoba Capital", "Más mix"]) ?? "", /SIN DATIL/);
  assert.equal(notaDeCambios(["quiero maní sin sal", "Córdoba"]), null);
});
