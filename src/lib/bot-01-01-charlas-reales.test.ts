import assert from "node:assert/strict";
import { test } from "node:test";
import { ciudadDicha, textoCiudadSinIA } from "./ciudad-sin-ia";
import { cpEscrito, provinciaDeCp } from "./ciudades-afuera";
import { cierreTrioPorDireccion } from "./direccion-sin-ia";
import { pideListaDePrecios } from "./lista-precios";
import { NO_LO_ENCONTRE, productoQueNoEsta } from "./precio-producto-sin-ia";
import { asentimientoSuelto, despedida, respuestaSinIA } from "./respuestas-sin-ia";
import { esSpamConLink } from "./spam-link";
import { preguntaDondeEstan } from "./whatsapp-interactivo";

const prov = (t: string) => { const z = ciudadDicha(t, () => 5000); return z?.tipo === "correo" ? z.provincia : (z?.tipo ?? null); };
test("ciudades que la gente escribió y no se entendían", () => {
  for (const [t, p] of [["Monte Grande", "Buenos Aires"], ["Bien soy de la ciudad de perico", "Jujuy"], ["Soi de savedra capital", "Buenos Aires"], ["Stoy en isidro casanova", "Buenos Aires"], ["soy de gral Mosconi al interior de salta", "Salta"], ["Soy de berisso", "Buenos Aires"], ["4600 código postal", "Jujuy"], ["Costo envio ,c/p2300", "Santa Fe"], ["Mi codigo postal es 5986", "Córdoba"], ["Uhhh de Sgo del Estero", "Santiago del Estero"], ["San Martín de los Andes", "Neuquén"], ["Junín de los Andes", "Neuquén"], ["Luján de Cuyo", "Mendoza"]] as const) assert.equal(prov(t), p, t);
});
test("lo de acá sigue siendo de acá", () => {
  assert.equal(prov("Carlos Paz"), "propia");
  assert.equal(prov("Córdoba capital"), "capital");
  assert.equal(prov("Villa General Belgrano"), "Córdoba");
  assert.equal(prov("Villa Dolores"), "Córdoba");
  assert.equal(prov("San Martin 1327"), null);
  assert.equal(cpEscrito("Mitre 2394 piso 2"), null);
  assert.equal(provinciaDeCp(5152), null);
});
test("«En qué parte de Córdoba están» pregunta por nosotros", () => {
  assert.equal(textoCiudadSinIA({ texto: "En qué parte de Córdoba estan", historial: [{ de: "acopio", texto: "¿De qué ciudad sos?" }], nombre: null, envioPropia: () => 5000, pesos: String }), null);
  assert.equal(preguntaDondeEstan("En qué parte de Córdoba estan"), true);
});
test("despedidas y «ok»: nadie queda esperando", () => {
  for (const t of ["No quiero nada gracias", "Me encantaría pero nooo", "No compro. Gracias", "Déjelo gracias", "Será en otro momento, muchas gracias", "Te agradezco Compare los precios y consigo a menor valor", "No gracias por ahora", "Adiós , Gracias,felicidades", "Gracias pero no me combine"]) assert.equal(despedida(t), true, t);
  for (const t of ["No, quiero el de 5 kilos", "Quiero el Trío", "No tengo efectivo, ¿aceptan transferencia?", "No soy de acá", "No, soy de Rosario"]) assert.equal(despedida(t), false, t);
  for (const t of ["okok", "¡Vale!", "Buenísimo! Me fijo", "Igualmente para vos", "Dale gracias ,muy amable como siempre!!!", "Bien Nico"]) assert.equal(asentimientoSuelto(t), true, t);
});
test("pago y envío también sin haber hablado del Trío, y afuera con el precio de su provincia", () => {
  const h = [{ de: "acopio", texto: "¡Dale! Ya te contesto por acá." }];
  assert.match(respuestaSinIA({ texto: "Aceptas mercado pago?", historial: h, pesos: String })?.texto ?? "", /Mercado Pago/);
  assert.match(respuestaSinIA({ texto: "Cuanto sale el envio", historial: h, pesos: String })?.texto ?? "", /5\.000/);
  const afuera = [{ de: "acopio", texto: "El Trío sale $ 29.900. ¿De qué ciudad sos?" }, { de: "yo", texto: "Soy de Neuquén" }, { de: "acopio", texto: "¡Genial! A Neuquén te lo mandamos por Vía Cargo o Correo Argentino: el Trío sale $ 29.900." }];
  const r = respuestaSinIA({ texto: "El envío cuánto sale?", historial: afuera, pesos: String })?.texto ?? "";
  assert.match(r, /19\.700/); assert.doesNotMatch(r, /según la provincia/);
});
test("lo que no está en la lista se dice; lo que puede estar, no se niega", () => {
  const P = [{ producto: "Nuez Mariposa blanca", presentacion: "x 1 kg", precio: 1, contenido: 1, unidad: "kg" }, { producto: "Almendras", presentacion: "x 1 kg", precio: 1, contenido: 1, unidad: "kg" }];
  assert.equal(productoQueNoEsta("Hola buen día. Tendrás cítricos deshidratados?", [], P), true);
  assert.equal(productoQueNoEsta("Nuez de Brasil. Tenes", [], P), false);
  assert.equal(productoQueNoEsta("¿Tienen almendras?", [], P), false);
  assert.equal(productoQueNoEsta("Qué otros frutos tienen?", [], P), false);
  assert.ok(NO_LO_ENCONTRE.length < 130);
  assert.equal(pideListaDePrecios("Qué otros frutos tienen?"), true);
  assert.equal(pideListaDePrecios("Precio de cada producto"), true);
});
test("turista: la localidad del pedido es Carlos Paz, no toda la frase", () => {
  const h = [{ de: "acopio", texto: "El Trío sale $ 29.900. ¿De qué ciudad sos?" }, { de: "yo", texto: "Soy de Rosario pero estoy de vacaciones en Carlos Paz" }, { de: "acopio", texto: "¡Genial! Ahí te lo llevamos nosotros. Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?" }];
  assert.equal(cierreTrioPorDireccion("Los Eucaliptus 500", h, () => 5000)?.lugar, "Carlos Paz");
});
test("spam con link", () => {
  assert.equal(esSpamConLink("Ya recibí $150.000, es verdad, ¡probalo!  https://oegqf.buzz/QiZcTwKQ/ar-es?1"), true);
  assert.equal(esSpamConLink("Te pago $29.900, mirá https://maps.google.com/x"), false);
  assert.equal(esSpamConLink("https://www.acopiosaludable.com/pedido/x"), false);
});

test("ajustes de la segunda pasada", () => {
  for (const t of ["Y si no las tenés para hoy", "Bueno Pero pregunto si hay alguien más que quiera comprar", "Cuánto seria", "Por cuánto tiempo es la oferta?????", "Mi codigo postal es 5986...cuanto seria el total"]) assert.equal(productoQueNoEsta(t, [], []), false, t);
  assert.equal(despedida("A no soy de capital"), false);
  const r = respuestaSinIA({ texto: "Hola soy de Nogoyá, entre ríos, quería saber qué costo tiene el envío", historial: [{ de: "acopio", texto: "Ahí te llegó el catálogo" }], pesos: String })?.texto ?? "";
  assert.match(r, /A Entre Ríos te lo mandamos.*16\.400/); assert.doesNotMatch(r, /De qué ciudad/);
});
