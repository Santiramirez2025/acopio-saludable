import { test } from "node:test";
import assert from "node:assert/strict";
import { aceptaComboOfrecido, preguntaDondeEstan, tieneDireccion, textoDondeEstanSinIA, textoPideDireccionSinIA } from "./whatsapp-interactivo";

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;
const ofertaTrio = { de: "acopio", texto: "¡Hola Mary! El Trío ... $24.000, o $22.000 por transferencia. Acá lo armás: https://www.acopiosaludable.com/carrito?p=c-trio-de-frutos-secos*1" };

test("las charlas reales del 14/11 que preguntan dónde estamos", () => {
  assert.equal(preguntaDondeEstan("Donde están? Estamos en Cabalango y vamos a buscarlo"), true);
  assert.equal(preguntaDondeEstan("Dónde están uds en Carlos Paz? Voy personalmente."), true);
  assert.equal(preguntaDondeEstan("Dame tu dirección."), true);
  assert.equal(preguntaDondeEstan("¿Tienen local?"), true);
  assert.equal(preguntaDondeEstan("¿Puedo retirarlo?"), true);
  assert.equal(preguntaDondeEstan("Hola, vi el video del Trío y lo quiero"), false);
  assert.equal(preguntaDondeEstan("Calle San Martín 123, barrio Centro"), false);
});

test("sin IA, dónde estamos: sin local, sin dirección, pide calle y número", () => {
  const t = textoDondeEstanSinIA({ nombre: "Carlos", sinCargoDesde: 20000, pesos });
  assert.match(t, /^¡Hola Carlos! Somos de Villa Carlos Paz y el reparto lo hacemos nosotros/);
  assert.doesNotMatch(t, /no tenemos local|trabajamos online/i);
  assert.match(t, /sin cargo desde \$20\.000/);
  assert.match(t, /calle, número y barrio/);
  assert.doesNotMatch(t, /perfecto|al recibir|antes de pagar|Santiago/i);
});

test("acepta el combo que le acabamos de ofrecer con link", () => {
  assert.equal(aceptaComboOfrecido("El de 22.000", [ofertaTrio]), true);
  assert.equal(aceptaComboOfrecido("Siii", [ofertaTrio]), true);
  assert.equal(aceptaComboOfrecido("Dale!", [ofertaTrio]), true);
  assert.equal(aceptaComboOfrecido("lo quiero", [ofertaTrio]), true);
  assert.equal(aceptaComboOfrecido("No, gracias", [ofertaTrio]), false);
  assert.equal(aceptaComboOfrecido("Sí, ¿pero tienen almendras y nueces también para sumar al pedido?", [ofertaTrio]), false);
  assert.equal(aceptaComboOfrecido("Siii", [{ de: "acopio", texto: "¡Hola! ¿De qué ciudad sos?" }]), false);
  assert.equal(aceptaComboOfrecido("El de 22.000", []), false);
});

test("el pedido de dirección no promete pago al recibir ni nombra a Santiago", () => {
  const t = textoPideDireccionSinIA("Mary");
  assert.match(t, /^¡Genial Mary! ¿Me pasás calle, número y barrio\?/);
  assert.doesNotMatch(t, /perfecto|al recibir|antes de pagar|Santiago/i);
});

test("15/11 (Norma, AS-90): pedir NUESTRA dirección no es dar la suya", async () => {
  const { tieneDireccion } = await import("./whatsapp-interactivo");
  for (const t of ["Pásame la dirección y voy yo a comprar.", "Me pasás la dirección. Soy de Carlos Paz", "Cuál es la dirección?", "Mandame la ubicación y voy"]) {
    assert.equal(preguntaDondeEstan(t), true, t);
    assert.equal(tieneDireccion(t), false, t);
  }
  // Las direcciones reales se siguen reconociendo.
  for (const t of ["Saavedra 165, avisame y bajo", "El Tordo 382, Barrio Villa Victoria, Tanti", "La dirección es Cartago 100", "Te paso la dirección: Los Tulipanes 197"]) {
    assert.equal(tieneDireccion(t), true, t);
    assert.equal(preguntaDondeEstan(t), false, t);
  }
});

test("16/11 (Martín): quieren pasar a buscarlo, con otras palabras", async () => {
  const { tieneDireccion } = await import("./whatsapp-interactivo");
  for (const t of ["PUEDE TRANSFERIR Y DESPUÉS PASAR A BUSCAR LA MERCADERÍA?", "Dirección para buscarlo mañana", "SOY DE CALERA MAÑANA PASO POR EL NEGOCIO..", "Yo puedo retirar en su domicilio"]) {
    assert.equal(preguntaDondeEstan(t), true, t);
    assert.equal(tieneDireccion(t), false, t);
  }
  for (const t of ["Hola, vi el video del Trío y lo quiero", "San Martín 1720, al lado de la ferretería", "Pago cuando llega"]) {
    assert.equal(preguntaDondeEstan(t), false, t);
  }
});

test("16/11: al que viene a Carlos Paz se le ofrece llevárselo acá, pagando antes, sin dar dirección nuestra", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  const regla = src.split("\n").find((l) => l.includes("ES DE OTRA CIUDAD PERO VIENE A CARLOS PAZ")) ?? "";
  assert.ok(regla, "falta la regla");
  assert.match(regla, /se paga antes por transferencia o Mercado Pago/);
  assert.match(regla, /Nunca des una dirección nuestra/);
  assert.doesNotMatch(regla, /perfecto|antes de pagar/i);
});

test("22/11: pedir NUESTRA dirección no es dar un domicilio (AS-162)", async () => {
  const { tieneDireccion } = await import("./whatsapp-interactivo");
  for (const x of ["Hola, quiero la dirección. Gracias", "Quiero la dirección. Yo no pedí nada todavía", "Quiero la dirección para ver si quiero verlo personalmente", "Dirección x favor", "necesito la ubicación"]) {
    assert.equal(preguntaDondeEstan(x), true, x);
    assert.equal(tieneDireccion(x), false, x);
  }
  for (const x of ["La dirección es Cartago 100", "Mi dirección es Los Cerezos s/n, Colinas", "Dirección: Morandini 271 dpto 3"]) {
    assert.equal(tieneDireccion(x), true, x);
    assert.equal(preguntaDondeEstan(x), false, x);
  }
  assert.equal(tieneDireccion("la dirección"), false);
});

test("el mensaje del anuncio no es un domicilio (AS-169, 23/11)", () => {
  assert.equal(tieneDireccion("Hola, quiero el Trío con las 3 recetas"), false);
  assert.equal(tieneDireccion("Morandini 271 Dpto 3"), true);
});

test("27/11: «¿de dónde son?» se contesta con hechos, no con «no tenemos local»", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  const local = src.split("\n").find((l) => l.includes("LOCAL (Santiago, 19/11)")) ?? "";
  assert.match(local, /NO arranques por «no tenemos local»/);
  assert.match(local, /«Somos de Villa Carlos Paz y el reparto lo hacemos nosotros, de lunes a sábado desde las 16/);
  assert.match(local, /Nunca ofrezcas la YPF/);
  assert.doesNotMatch(src, /«Todavía no tenemos local, el reparto/);
  assert.doesNotMatch(src, /trabajamos online desde Villa Carlos Paz, sin local a la calle/);
  const retira = textoDondeEstanSinIA({ nombre: "Ana", sinCargoDesde: 0, envioZona: 3000, pesos, texto: "Me pasás la dirección que paso a buscarlo" });
  assert.match(retira, /^¡Hola Ana! Somos de Villa Carlos Paz/);
  assert.doesNotMatch(retira, /YPF/);
});
