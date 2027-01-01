import { test } from "node:test";
import assert from "node:assert/strict";
import { nombraElTrio, anuncioDelTrio, textoComboSinIA, preguntaQueTraeElCombo, textoQueTraeSinIA } from "./whatsapp-interactivo";

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;
const trio = {
  slug: "trio-de-frutos-secos",
  nombre: "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)",
  precio: 29900,
  items: [
    { producto: { producto: "Mix Clásico con cajú y girasol", presentacion: "x 1 kg" }, cantidad: 1 },
    { producto: { producto: "Dátiles con carozo", presentacion: "x 1 kg" }, cantidad: 1 },
    { producto: { producto: "Pasas de uva negras sin semilla", presentacion: "x 1 kg" }, cantidad: 1 },
  ],
};

test("el texto precargado del anuncio nombra el Trío", () => {
  assert.equal(nombraElTrio("Hola, vi el video del Trío y lo quiero"), true);
  assert.equal(nombraElTrio("quiero el trio"), true);
  assert.equal(nombraElTrio("Hola, quiero precios"), false);
  assert.equal(nombraElTrio("triología"), false);
});

test("sin IA, el Trío sale con un solo precio, sin link (28/12) y la ciudad con botones", () => {
  const t = textoComboSinIA({ combo: trio, conTransferencia: 22000, nombre: "Elizabeth", sinCargoDesde: 20000, sitio: "https://www.acopiosaludable.com", pesos })!;
  assert.match(t, /^¡Hola Elizabeth! El Trío de frutos secos trae 1 kg de mix Clásico con cajú y girasol, 1 kg de (dátiles con carozo|granola tradicional, en lugar de los dátiles esta semana) y 1 kg de pasas de uva negras sin semilla: \$29\.900\./);
  assert.doesNotMatch(t, /https?:|carrito/);
  assert.match(t, /En Córdoba y Carlos Paz te lo llevamos nosotros y lo pagás cuando te llega\./);
  assert.match(t, /¿De qué ciudad sos\? Tocá tu zona 👇$/);
  assert.doesNotMatch(t, /perfecto|antes de pagar|Santiago/i);
});

test("un combo chico no promete envío sin cargo, y sin precio no hay texto", () => {
  const chico = { ...trio, slug: "combo-chico", precio: 15000 };
  const t = textoComboSinIA({ combo: chico, conTransferencia: null, nombre: null, sinCargoDesde: 20000, sitio: "https://x", pesos })!;
  assert.match(t, /^¡Hola! /);
  assert.doesNotMatch(t, /sin cargo|transferencia/);
  assert.equal(textoComboSinIA({ combo: { ...trio, precio: 0 }, conTransferencia: null, nombre: null, sinCargoDesde: 20000, sitio: "https://x", pesos }), null);
});

test("trío: «el acopio x 3» y parecidos nombran el Trío; «3 kilos de nuez» no", () => {
  for (const t of ["Me interesó el aviso por facebook, el acopio x 3", "quiero el de 3", "los 3 kilos", "el combo por 3", "vi lo de 3 kilos, 3 recetas"]) assert.equal(nombraElTrio(t), true, t);
  for (const t of ["quiero 3 kilos de nuez", "x 3 kg de pasas", "somos 3", "a las 3", "se puede pagar x 3 cuotas?", "son 30 mil?"]) assert.equal(nombraElTrio(t), false, t);
});

test("vendedor: lo que se vio en el aviso nunca es «no lo tenemos»", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  assert.match(src, /LO DEL AVISO EXISTE/);
});

test("sin IA, «¿qué frutos secos están en esos 3 kg?» se contesta con lo que trae el Trío (Rocío 20/11)", () => {
  const ofrecido = [{ de: "acopio", texto: "El Trío trae…: $29.900 👉 https://x/carrito?p=c-trio-de-frutos-secos*1" }];
  assert.equal(preguntaQueTraeElCombo("¿Qué frutos secos están en esos 3 kg?", []), true);
  assert.equal(preguntaQueTraeElCombo("que trae el trio?", []), true);
  assert.equal(preguntaQueTraeElCombo("y que viene?", ofrecido), true);
  assert.equal(preguntaQueTraeElCombo("y que viene?", []), false);
  assert.equal(preguntaQueTraeElCombo("¿Qué precio tiene la nuez?", ofrecido), false);
  assert.equal(preguntaQueTraeElCombo("Hola, vi el video del Trío y lo quiero", []), false);
  const t = textoQueTraeSinIA({ combo: trio, nombre: "Rocío", pesos })!;
  // Mientras faltan los dátiles (SIN_STOCK_HOY) va la granola en su lugar.
  assert.match(t, /^Rocío, el Trío de frutos secos trae 1 kg de mix Clásico con cajú y girasol, 1 kg de (dátiles con carozo|granola tradicional, en lugar de los dátiles esta semana) y 1 kg de pasas de uva negras sin semilla: \$29\.900 en total\. ¿Te lo dejamos listo\?$/);
  assert.doesNotMatch(t, /transferencia|perfecto|Santiago/i);
});

test("sin IA, los anuncios de 3 kilos a $29.900 son el Trío (Cris y María Claudia 5/12)", () => {
  assert.equal(anuncioDelTrio("3 kilos por $29.900"), true);
  assert.equal(anuncioDelTrio("$29.900 = 3 kilos"), true);
  assert.equal(anuncioDelTrio("3 kilos, 3 recetas: la semana resuelta"), true);
  assert.equal(anuncioDelTrio("Mismos $29.900, 3 kilos"), true);
  assert.equal(anuncioDelTrio("Kit Regalo: 10 kg + balanza · $99.000"), false);
  assert.equal(anuncioDelTrio("Regalá un negocio · Kit $99.000"), false);
  assert.equal(anuncioDelTrio("Despensa de 4 kilos a $35.268"), false);
  assert.equal(anuncioDelTrio("La ves antes de pagar · Carlos Paz"), false);
  assert.equal(anuncioDelTrio(""), false);
});

test("8/12: sin IA el Trío sale al precio del anuncio ($29.900) aunque la web diga $30.000", () => {
  const web = { ...trio, precio: 30000 };
  const t = textoComboSinIA({ combo: web, conTransferencia: null, nombre: "Silvia", sinCargoDesde: 20000, envioZona: 3000, sitio: "https://www.acopiosaludable.com", pesos })!;
  assert.match(t, /: \$29\.900\./);
  assert.doesNotMatch(t, /30\.000/);
  assert.match(t, /envío \$3\.000/);
  const q = textoQueTraeSinIA({ combo: web, nombre: null, pesos })!;
  assert.match(q, /\$29\.900 en total/);
});

test("9/12: los anuncios nuevos del Trío sin «$29.900» también son el Trío", () => {
  assert.equal(anuncioDelTrio("3 kilos para todo el mes, en la puerta de tu casa 🏠"), true);
  assert.equal(anuncioDelTrio("3 kilos a tu casa: $34.900"), true);
  assert.equal(anuncioDelTrio("Kit Regalo 10 kg + balanza · $109.900 con envío"), false);
  assert.equal(anuncioDelTrio("Trío de la mañana: 3 kilos para todo el mes con avena y granola"), true); // nombra «trío»: lo decide comboDelAnuncio antes
  assert.equal(anuncioDelTrio("3 kilos para el desayuno de todo el mes"), false);
});

test("1/1/2027: los dos anuncios de la campaña del 2/1 se reconocen como el Trío", () => {
  assert.equal(anuncioDelTrio("Dátiles, mix y pasas: 3 kilos a tu casa — Para el desayuno, el mate o picar en casa 🧉 Te llevamos 1 kg de dátiles, 1 kg de mix con cajú y 1 kg de pasas: $29.900 + $5.000 de envío a tu casa en Córdoba o Carlos Paz."), true);
  assert.equal(anuncioDelTrio("Dátiles, mix y pasas: 3 kilos a tu casa"), true);
  assert.equal(anuncioDelTrio("3 kilos a tu casa: $34.900 — Mix con cajú 1 kg + Dátiles 1 kg + Pasas 1 kg"), true);
});
