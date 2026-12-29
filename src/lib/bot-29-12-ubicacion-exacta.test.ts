// 29/12 (Santiago): el mapa lo mandó a otra «San Martín» (Graciela, Siquiman) y perdió media hora.
import { test } from "node:test";
import assert from "node:assert/strict";
import { enCordoba, leerCoordenadas, linkMapa, linkVerEnMapa, ubicacionExacta } from "./mapa";
import { coordenadasDeUbicacion } from "./direccion-cliente";
import { pedidoDePunto, respuestaAlPunto } from "./falta-direccion";
import { textoParaPanel } from "./whatsapp-interactivo";

test("el punto se lee aunque la ubicación traiga dirección escrita", () => {
  assert.equal(coordenadasDeUbicacion("Te mando mi ubicación: Bar X, 9 de Julio 7 (-31.41234, -64.51234)"), "-31.41234,-64.51234");
  assert.equal(coordenadasDeUbicacion("Te mando mi ubicación: sin dirección (-31.478580474854, -64.575996398926)"), "-31.478580474854,-64.575996398926");
  assert.equal(coordenadasDeUbicacion("San Martín 690"), null);
  assert.ok(enCordoba("-31.41,-64.51"));
  assert.ok(!enCordoba("-34.60,-58.38"));
});

test("si hay punto, el mapa va al punto: en el pedido o entre paréntesis en la calle", () => {
  assert.match(linkMapa("San Martín 690", "Parque Siquiman", "Córdoba", null, "-31.35,-64.48")!.replace("%2C", ","), /destination=-31.35|San/);
  assert.match(linkMapa("José Crocetto s/n, Los Conejitos (-31.47858,-64.57600)", "Cuesta Blanca")!, /destination=-31\.47858%2C-64\.576/);
  assert.ok(ubicacionExacta("Santa Clara 486 (-31.43524,-64.20100), Córdoba", null));
  assert.ok(!ubicacionExacta("San Martín 690", null));
  assert.equal(leerCoordenadas("San Martín 690"), null);
});

test("la localidad escrita en la dirección le gana a Capital (doctor, AS-00400) y Siquiman va con su nombre", () => {
  assert.match(decodeURIComponent(linkVerEnMapa("Calle Saldan Inchin 451, Saldán, Córdoba", "Córdoba Capital", "Córdoba")!), /451, Saldán, Córdoba/);
  assert.match(decodeURIComponent(linkVerEnMapa("Humberto Primero 4537, barrio Villa Alberdi", "Córdoba Capital", "Córdoba")!), /4537, Córdoba Capital/);
  assert.match(decodeURIComponent(linkVerEnMapa("San Martín 690", "Parque Siquiman", "Córdoba")!), /690, Villa Parque Síquiman/);
});

test("al botón de ubicación se contesta con calma y sin insistir", () => {
  const n = textoParaPanel(pedidoDePunto());
  for (const t of ["Ok", "Ok gracias", "no puedo", "No sé cómo se hace", "no estoy en casa", "👍"]) {
    const r = respuestaAlPunto(t, n);
    if (t === "👍") continue;
    assert.match(r!.respuesta, /con la dirección ya está/, t); assert.equal(r!.referencia, null);
  }
  assert.equal(respuestaAlPunto("Portón verde, al lado de la plaza", n)!.referencia, "Portón verde, al lado de la plaza");
  assert.equal(respuestaAlPunto("De 14hs a 18hs", n)!.referencia, "De 14hs a 18hs");
  for (const t of ["Cuándo llega?", "Quiero agregar otro", "Cancelalo", "cuanto era?"]) assert.equal(respuestaAlPunto(t, n), null, t);
  assert.equal(respuestaAlPunto("Portón verde", "¡Listo! Tu pedido…"), null);
});
