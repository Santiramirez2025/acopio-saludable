import { test } from "node:test";
import assert from "node:assert/strict";
import { baseTransferencia, esPrecioFijo } from "./precio-fijo";
import { sinFrasePago, soloDireccion, tieneDireccion, noPorAhora } from "./whatsapp-interactivo";
import { cargoVecinaPorLugar } from "./envios/vecinas";
import { esMensajeDeOferta } from "./promo-semanal";
import { separarFaltantes, textoFaltaHoy, comboConFaltante } from "./faltante-web";

const SIN_DATILES = [{ etiqueta: "Dátiles" }];

test("28/11 Noelia AS-190: el Trío de la mañana no lleva precio por transferencia ($24.000 con cualquier medio)", () => {
  assert.ok(esPrecioFijo("trio-de-la-manana"));
  assert.ok(esPrecioFijo("trio-de-frutos-secos"));
  assert.ok(!esPrecioFijo("alacena-de-frutos-secos"));
  // Trío de la mañana en renglones con decimales: no queda nada con descuento.
  const renglones = [
    { comboSlug: "trio-de-la-manana", importe: 9188.12 },
    { comboSlug: "trio-de-la-manana", importe: 7406.4 },
    { comboSlug: "trio-de-la-manana", importe: 7405.48 },
  ];
  assert.equal(baseTransferencia(renglones), 0);
  assert.equal(baseTransferencia([...renglones, { comboSlug: null, importe: 5900 }]), 5900);
});

test("28/11 Carlos AS-193: «Si, lo pago cuando llegue, calle el aromo 47 Cabalango» guarda la dirección, no «Si, lo»", () => {
  const texto = "Si, lo pago cuando llegue,  calle el aromo 47 Cabalango";
  assert.ok(tieneDireccion(texto));
  const dir = soloDireccion(sinFrasePago(texto));
  assert.equal(dir, "calle el aromo 47 Cabalango");
  // Con la dirección sola (sin «Villa Carlos Paz» por defecto delante) sale el cargo de Cabalango.
  assert.equal(cargoVecinaPorLugar(dir), 4000);
  assert.equal(cargoVecinaPorLugar(`Villa Carlos Paz ${dir}`), 0);
});

test("sinFrasePago no come la dirección en los casos de siempre", () => {
  assert.equal(soloDireccion(sinFrasePago("Alemania 249, lo pago en efectivo")), "Alemania 249");
  assert.equal(soloDireccion(sinFrasePago("Dale, Saavedra 165. Pago al recibir")), "Saavedra 165");
  assert.equal(soloDireccion(sinFrasePago("Pago al recibir. Río Salado 451 B° El Fantasio")), "Río Salado 451 B° El Fantasio");
});

test("28/11 Olga: «Ahora no» a la promo semanal o a la recompra se cierra sin hablar del pedido", () => {
  const promo = "[Promo semanal] ¡Hola Olga! Te escribimos de Acopio Saludable: esta semana tenemos el kit para alfajores sin TACC a $18.700 [Botones: Sí, quiero · Ahora no · No me manden promos]";
  assert.ok(esMensajeDeOferta(promo));
  assert.ok(noPorAhora("Ahora no"));
  assert.ok(esMensajeDeOferta("Hola Marta, ¿te armamos lo mismo? [Botones: Sí, lo mismo · Quiero cambiar algo · Ahora no]"));
  assert.ok(!esMensajeDeOferta("Dale, Carlos, lo pagás cuando lo recibís. Te lo llevamos el lunes."));
  assert.ok(!esMensajeDeOferta(undefined));
});

test("28/11 C.F.G.G.: con dátiles sin stock, buscar productos no trae su precio", () => {
  const ps = [
    { codigo: "LG-DATIL", producto: "Dátiles con carozo", precio: 14000 },
    { codigo: "TG-MIXCG", producto: "Mix Clásico con cajú y girasol", precio: 10500 },
  ];
  const { hay, faltan } = separarFaltantes(ps, SIN_DATILES);
  assert.deepEqual(hay.map((p) => p.codigo), ["TG-MIXCG"]);
  assert.deepEqual(faltan.map((p) => p.codigo), ["LG-DATIL"]);
  const t = textoFaltaHoy("dátiles", faltan);
  assert.match(t, /SE NOS TERMINARON/);
  assert.doesNotMatch(t, /14\.000/);
  assert.ok(comboConFaltante({ items: [{ producto: { producto: "Dátiles con carozo" } }] }, SIN_DATILES));
  // Sin faltantes, todo vuelve solo.
  assert.equal(separarFaltantes(ps, []).hay.length, 2);
});
