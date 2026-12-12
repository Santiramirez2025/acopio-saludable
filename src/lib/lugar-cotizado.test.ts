import { test } from "node:test";
import assert from "node:assert/strict";
import { lugarCotizado } from "./lugar-cotizado";
import { lugarDelHistorial } from "./pedido-charla";
import { detalleEnvioCordoba } from "./cordoba-viaje";

const AS277 = "¡Buenísimo! Envío a Córdoba Capital $10.900. Te lo llevamos el lunes 14/12 y lo pagás cuando te llega. Te dejo el resumen 👇\n\n• Trío de frutos secos (mix, pasas y granola) — $ 24.000\n• Maní repelado con sal — $ 4.900\nTotal: $ 28.900\nEnvío: $ 10.900\nTotal con envío: $ 39.800";

test("AS-00277: el envío a Córdoba sin «:» da solo el lugar", () => {
  assert.equal(lugarCotizado(AS277), "Córdoba Capital");
  assert.equal(lugarDelHistorial([{ de: "acopio", texto: AS277 }]), "Córdoba Capital");
});

test("el texto real del viaje a Córdoba da el lugar", () => {
  assert.equal(lugarCotizado(detalleEnvioCordoba("La Calera", new Date("2026-12-12T13:00:00Z"))), "La Calera");
});

test("los textos con «:» siguen igual", () => {
  assert.equal(lugarCotizado("Envío a Tanti: $ 10.000 con cualquier pedido"), "Tanti");
  assert.equal(lugarCotizado("Envío a Villa Carlos Paz: $ 5.000 con cualquier pedido, y lo pagás al recibir."), "Villa Carlos Paz");
  assert.equal(lugarCotizado("Envío a Baradero: por correo, aprox. $ 9.600"), "Baradero");
});

test("sin cotización no inventa lugar", () => {
  assert.equal(lugarCotizado("Total: $ 24.000"), null);
  assert.equal(lugarCotizado(""), null);
  assert.equal(lugarCotizado(undefined), null);
});
