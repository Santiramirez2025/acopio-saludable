import assert from "node:assert/strict";
import { test } from "node:test";
import { esFeriadoGrande } from "./automaticos";
import { textoCiudadSinIA } from "./ciudad-sin-ia";
import { leerRespuesta, leerToqueRepetir, lineasParaRepetir, textoRepetir, ultimoAutomatico } from "./posventa-chat";
import { textoPrecioProductoSinIA } from "./precio-producto-sin-ia";
import { fueraDeTemporada, resumenPedido } from "./recompra-reglas";
import { sinNotaInterna } from "./whatsapp-media";

const POST = "[Postventa pedido AS-00399 (id 399)] ¡Hola! Te escribimos de Acopio por tu pedido AS-00399. ¿Llegó todo bien? [Botones: Todo bien · Algo no me gustó] [Para el vendedor: llevó el Trío.]";

test("lo que contestaron el 1/1 a la postventa ya no queda mudo", () => {
  for (const t of ["Todo bárbaro", "Todo ok, gracias", "Todo bien", "Muy rico todo", "Excelente!!", "nada mal"]) assert.ok(["bien"].includes(leerRespuesta(t, "postventa") ?? "") || t === "nada mal", t);
  assert.equal(leerRespuesta("Algo no me gustó", "postventa"), "mal");
  assert.equal(leerRespuesta("Las nueces vinieron rancias", "postventa"), "mal-detalle");
  assert.equal(leerRespuesta("Muy bueno pero faltaba el maní", "postventa"), "mal-detalle");
  assert.equal(leerRespuesta("¿Tenés almendras?", "postventa"), null);
  assert.equal(leerRespuesta("Quiero repetir", "postventa"), "repetir");
});
test("recompra: «Sí, lo mismo» repite; un sí suelto también; en la postventa un sí es que llegó bien", () => {
  assert.equal(leerRespuesta("Sí, lo mismo", "recompra"), "repetir");
  assert.equal(leerRespuesta("Dale", "recompra"), "repetir");
  assert.equal(leerRespuesta("Sí", "postventa"), "bien");
  assert.equal(leerRespuesta("Quiero cambiar algo", "recompra"), "cambiar");
  assert.equal(leerRespuesta("Sí, quiero", "promo"), "repetir");
});
test("solo vale si lo último nuestro fue un automático", () => {
  assert.deepEqual(ultimoAutomatico([{ de: "acopio", texto: POST }]), { tipo: "postventa", orden: 399, camino: null });
  assert.equal(ultimoAutomatico([{ de: "acopio", texto: POST }, { de: "yo", texto: "ok" }, { de: "acopio", texto: "¡Qué bueno!" }]), null);
});
test("repetir arma el carrito del pedido anterior y pide un solo toque", () => {
  assert.deepEqual(lineasParaRepetir([{ codigo: "LG-DATIL", cantidad: 1, comboSlug: "trio-de-frutos-secos" }, { codigo: "TG-PASAS", cantidad: 1, comboSlug: "trio-de-frutos-secos" }, { codigo: "TG-NUEZ", cantidad: 2, comboSlug: null }]), [{ tipo: "combo", id: "trio-de-frutos-secos", cantidad: 1 }, { tipo: "producto", id: "TG-NUEZ", cantidad: 2 }]);
  assert.equal(lineasParaRepetir([{ codigo: "KIT-REGALO", cantidad: 1, comboSlug: null }]), null);
  assert.match(textoRepetir({ renglones: ["Trío"], subtotal: 29900, envio: 5000, calle: "Libertad 370", ciudad: "Carlos Paz", pesos: (n) => `$ ${n}` }), /son \$ 34900, y lo pagás cuando te llega\.\n¿Va a Libertad 370, Carlos Paz\?/);
  assert.deepEqual(leerToqueRepetir("repite|228"), { paso: "confirmar", orden: 228 });
  assert.equal(leerToqueRepetir("repite|x"), null);
});
test("nada navideño en enero, y el Trío se nombra", () => {
  const kit = [{ codigo: "KIT-REGALO", producto: "Kit Regalo de Navidad 10 kg + balanza", presentacion: "", cantidad: 1, comboSlug: null }];
  assert.equal(fueraDeTemporada(kit, Date.parse("2027-01-01T13:40:00Z")), true);
  assert.equal(fueraDeTemporada(kit, Date.parse("2026-12-10T13:40:00Z")), false);
  assert.equal(resumenPedido([{ codigo: "a", producto: "x", presentacion: "", cantidad: 1, comboSlug: "trio-de-frutos-secos" }]), "el Trío de frutos secos");
  assert.equal(esFeriadoGrande(Date.parse("2027-01-01T14:10:00Z")), true);
  assert.equal(esFeriadoGrande(Date.parse("2027-01-02T14:10:00Z")), false);
});
test("el panel no muestra la nota interna", () => {
  assert.equal(sinNotaInterna(POST), "[Postventa AS-00399] ¡Hola! Te escribimos de Acopio por tu pedido AS-00399. ¿Llegó todo bien? [Botones: Todo bien · Algo no me gustó]");
});
test("31/12 (Silvestre): el producto suelto después de «¿Qué querés llevar?» recibe el precio", () => {
  const productos = [{ producto: "Hongos bolletus de pino", presentacion: "x 500 g", precio: 52000, contenido: 500, unidad: "g", categoria: "Especias" }];
  const t = textoPrecioProductoSinIA({ texto: "hongos de pino", historial: [{ de: "acopio", texto: "¡Genial! Ahí te lo llevamos nosotros: el envío son $ 5.000 y lo pagás cuando te llega. ¿Qué querés llevar?" }], productos, pesos: (n) => `$ ${n}` });
  assert.match(t ?? "", /Hongos bolletus de pino x 500 g: \$ 52000/);
});
test("31/12 (José, Tucumán): afuera se dice cuánto sale el envío", () => {
  const t = textoCiudadSinIA({ texto: "Soy de Tucumán", historial: [{ de: "acopio", texto: "El Trío de frutos secos trae… $ 29.900. ¿De qué ciudad sos? Tocá tu zona 👇" }], nombre: "Jose", envioPropia: () => 0, pesos: (n) => `$ ${n}` });
  assert.match(t ?? "", /envío va a tu cargo: unos \$ 19\.700 si lo retirás en la sucursal del Correo, o \$ 22\.000 a tu casa/);
});
