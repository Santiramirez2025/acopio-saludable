import { test } from "node:test";
import assert from "node:assert/strict";
import { anuncioDeMixes, instruccionTrioMixes, pideTrioDeMixes, textoTrioMixes, trioMixesSeVende } from "./trio-mixes";
import { anuncioDelTrio, nombraElTrio } from "./whatsapp-interactivo";
import { PRECIO_CHAT } from "./precio-chat";
import { esPrecioFijo } from "./precio-fijo";

const HAY = { activo: true, disponible: true, faltan: [] };
const SIN_ENERGIZANTE = { activo: true, disponible: false, faltan: ["Mix energizante"] };
const ANUNCIO = "Tres bolsitas en el súper y no llegás ni a medio kilo. Con nosotros, 3 kilos. — Trío de Mixes: tropical, energizante y cervecero";

test("Trío de Mixes · cliente de Córdoba: $39.900 con el envío, lo que trae y la invitación a sumar", () => {
  const t = textoTrioMixes({ estado: HAY, zona: "capital", envio: 10900, nombre: "Ana" });
  assert.match(t, /\$39\.900 con el envío a tu casa en Córdoba Capital/);
  assert.match(t, /1 kg de Mix tropical, 1 kg de Mix energizante y 1 kg de Mix cervecero/);
  assert.doesNotMatch(t, /al recibir|cuando te llega/); // 18/12: el Trío de Mixes no ofrece pagar al recibir
  assert.match(t, /sumar algo más/);
  assert.doesNotMatch(t, /d[aá]tiles con carozo|\$24\.000|\$34\.900/);
  assert.match(instruccionTrioMixes({ estado: HAY, cordoba351: true }), /\$39\.900 con envío a tu casa en Córdoba/);
});

test("Trío de Mixes · cliente de Carlos Paz: $29.000 más el envío de la zona, con el total", () => {
  const t = textoTrioMixes({ estado: HAY, zona: "propia", envio: 5000, lugar: "Carlos Paz" });
  assert.match(t, /\$29\.000 más \$5\.000 de envío: \$34\.000 en total a Carlos Paz/);
  assert.doesNotMatch(t, /\$39\.900/);
  // Sin saber la ciudad no se inventa el envío: precio y pregunta.
  assert.match(textoTrioMixes({ estado: HAY, zona: null }), /\$29\.000 más el envío\. ¿De qué ciudad sos/);
  assert.match(instruccionTrioMixes({ estado: HAY }), /sumá SIEMPRE el envío de esa zona/);
});

test("Trío de Mixes · sin Mix energizante: no se vende, vuelve en unos días y se ofrece el Trío", () => {
  assert.equal(trioMixesSeVende(SIN_ENERGIZANTE), false);
  const t = textoTrioMixes({ estado: SIN_ENERGIZANTE, zona: "capital", envio: 10900, precioTrio: 24000 });
  assert.match(t, /nos falta Mix energizante y vuelve en unos días/);
  assert.match(t, /Trío de frutos secos .*\$24\.000/);
  assert.doesNotMatch(t, /\$29\.000|\$39\.900/);
  assert.match(instruccionTrioMixes({ estado: SIN_ENERGIZANTE, precioTrio: 24000 }), /HOY NO SE VENDE.*Trío de frutos secos/);
  // Inactivo en el panel tampoco se ofrece.
  assert.equal(trioMixesSeVende({ activo: false, disponible: true, faltan: [] }), false);
});

test("Trío de Mixes: el anuncio de mixes no es el anuncio del Trío de dátiles", () => {
  assert.equal(anuncioDeMixes(ANUNCIO), true);
  assert.equal(anuncioDeMixes("Tres bolsitas en el súper y no llegás ni a medio kilo. Con nosotros, 3 kilos."), true);
  assert.equal(anuncioDelTrio(ANUNCIO), false);
  assert.equal(nombraElTrio("quiero el trío de mixes"), false);
  assert.equal(nombraElTrio("quiero el trío"), true);
  assert.equal(pideTrioDeMixes("el del tropical y el cervecero"), true);
  assert.equal(pideTrioDeMixes("tenés mix tropical?"), false);
  assert.equal(anuncioDeMixes("3 kilos a tu casa: $34.900"), false);
  assert.equal(PRECIO_CHAT["trio-de-mixes-3-kg"], 29000);
  assert.equal(esPrecioFijo("trio-de-mixes-3-kg"), true);
});
