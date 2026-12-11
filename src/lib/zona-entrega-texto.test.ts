// Regla del 16/11 (Santiago): sin cargo solo en Villa Carlos Paz, San Antonio de Arredondo y Mayu Sumaj;
// Icho Cruz, Cuesta Blanca y Tala Huasi $ 5.000; Tanti, Cabalango, Bialet Massé y Parque Siquiman $ 7.000.
// Los textos de la tienda salen de la misma tabla que cobra el chat: si cambia un cargo, cambia el texto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cargoVecinaPorLugar, VECINAS_CON_CARGO } from "./envios/vecinas";
import { lineaCompraMinima, textoEntregaZona, textoVecinasConCargo, textoZonaSinMinimo, ZONA_SIN_CARGO } from "./minimo-zona";
import { seoCombo } from "./combo-seo";

const regla = { compraMinima: 60000, compraMinimaPropia: 20000, envioBajoMinimo: 3000, entregaPropiaActiva: true };
const sinEsp = (t: string) => t.replace(/\s/g, " ");

test("zona: cada vecina con cargo de la tienda cobra lo mismo en el chat", () => {
  for (const v of VECINAS_CON_CARGO) for (const l of v.lugares) assert.equal(cargoVecinaPorLugar(l), v.cargo, l);
  for (const l of ["Villa Carlos Paz", "San Antonio de Arredondo"]) assert.equal(cargoVecinaPorLugar(l), 0, l);
});

test("zona: el texto de entrega no promete sin cargo a Icho Cruz ni a Cuesta Blanca", () => {
  const t = sinEsp(textoEntregaZona(regla));
  assert.ok(t.startsWith(`En ${ZONA_SIN_CARGO}, envío $ 3.000 por pedido.`), t);
  assert.match(t, /Mayu Sumaj, Tala Huasi y Cabalango, \$ 7\.000/);
  assert.match(t, /Tanti, Cuesta Blanca, Icho Cruz y Bialet Massé, \$ 10\.000/);
  assert.doesNotMatch(t.split("Al resto de la zona")[0], /Icho Cruz|Cuesta Blanca/);
  assert.equal(sinEsp(textoVecinasConCargo()).split(";").length, 2);
});

test("zona: las frases de compra mínima dicen dónde va sin cargo", () => {
  assert.match(sinEsp(textoZonaSinMinimo(regla)), /En Villa Carlos Paz y San Antonio de Arredondo \(hasta 8 km del centro\) el envío cuesta \$ 3\.000 por pedido/);
  assert.match(sinEsp(textoZonaSinMinimo(regla)), /al resto de la zona, un costo fijo según la localidad/);
  assert.match(sinEsp(lineaCompraMinima(regla)), /el envío en Villa Carlos Paz cuesta \$ 3\.000/);
});

test("zona: la descripción de los combos ya no dice «sin cargo en Carlos Paz y sur de Punilla»", () => {
  const c = { nombre: "Trío de frutos secos", precio: 25000, ahorro: 3300, items: [] };
  const d = seoCombo(c, 20000).description;
  assert.doesNotMatch(d, /sur de Punilla/);
  assert.doesNotMatch(d, /[Ss]in cargo/);
  assert.match(d, /Entrega en Carlos Paz y la zona/);
  assert.doesNotMatch(seoCombo({ ...c, precio: 17000 }, 20000).description, /[Ss]in cargo/);
});

// Mateo 9/12: las páginas de Navidad y locales decían que a Córdoba Capital «el envío se calcula en el carrito».
import { textoCapitalYPais } from "./minimo-zona";

test("Córdoba Capital: las páginas dicen el envío del viaje, que se paga al recibir, y el mínimo de la ruta", () => {
  const t = sinEsp(textoCapitalYPais(regla, { nombre: "Córdoba capital", precio: 10900, plazo: "nuestro próximo viaje a Córdoba" }));
  assert.match(t, /^A Córdoba capital también te lo llevamos nosotros: \$ 10\.900 por pedido/);
  assert.match(t, /de lunes a sábado/);
  assert.match(t, /lo pagás cuando te llega/);
  assert.match(t, /compra mínima \$ 20\.000/);
  assert.match(t, /resto del país va por correo/);
  assert.doesNotMatch(t, /60\.000/);
});

test("Córdoba Capital: sin zona paga configurada, vuelve al texto del correo", () => {
  assert.match(textoCapitalYPais(regla, null), /se calcula en el carrito/);
  assert.match(textoCapitalYPais({ ...regla, entregaPropiaActiva: false }, { nombre: "Córdoba capital", precio: 10900 }), /se calcula en el carrito/);
});
