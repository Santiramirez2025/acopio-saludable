import { test } from "node:test";
import assert from "node:assert/strict";
import { linkWaListo, plantillasWa, primerNombre } from "./wa-listo";

test("primer nombre limpio", () => {
  assert.equal(primerNombre("NORMA del carmen"), "Norma");
  assert.equal(primerNombre("   "), "");
  assert.equal(primerNombre("raul123@gmail"), "");
});

test("plantillas con nombre y cobro del pedido", () => {
  const p = plantillasWa({ nombre: "Silvio", total: 47900, pagado: false, alRecibir: true });
  const llego = p.find((x) => x.id === "llego15")!;
  assert.match(llego.texto, /^Hola Silvio, soy el repartidor de Acopio\. Llego en 15 minutos con tu pedido\./);
  assert.match(llego.texto, /\$47\.900 y los pagás al recibir/);
  const pagado = plantillasWa({ nombre: "Liliana", total: 24000, pagado: true, alRecibir: false });
  assert.match(pagado[0].texto, /Ya está pago/);
  assert.doesNotMatch(pagado[0].texto, /\$24/);
});

test("el link abre WhatsApp con el número del cliente y el texto, sin mandar nada", () => {
  const l = linkWaListo("0351 15 532-0069", "Hola, llego en 15");
  assert.equal(l, "https://wa.me/5493515320069?text=Hola%2C%20llego%20en%2015");
  assert.equal(linkWaListo("123", "x"), null);
});

test("15/12: el Kit trae la guía para vender, firmada por Nico; lo demás no", async () => {
  const { guiaKit, traeKit } = await import("./wa-listo");
  assert.equal(traeKit([{ producto: "Kit Regalo de Navidad 10 kg + balanza" }]), true);
  assert.equal(traeKit([{ producto: "Mix Clásico con cajú" }]), false);
  const g = guiaKit("NORMA");
  assert.match(g.texto, /^¡Hola Norma! Soy Nico, de Acopio Saludable/);
  assert.doesNotMatch(g.texto, /fraccion|pes[aá] con la balanza|bolsitas/i);
  assert.match(g.texto, /estado de WhatsApp, a Facebook/);
  assert.match(g.texto, /supermercado/);
  assert.match(g.texto, /\nNico$/);
  assert.ok(plantillasWa({ nombre: "Norma", total: 109900, pagado: false, alRecibir: true, kit: true }).some((p) => p.id === "guiaKit"));
  assert.ok(!plantillasWa({ nombre: "Silvio", total: 47900, pagado: false, alRecibir: true }).some((p) => p.id === "guiaKit"));
});
