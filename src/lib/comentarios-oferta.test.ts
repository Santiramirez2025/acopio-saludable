import { test } from "node:test";
import assert from "node:assert/strict";
import { ofertaTrioComentario, TRIO_COMENTARIOS } from "./comentarios-oferta";

const it = (producto: string) => ({ cantidad: 1, producto: { producto, contenido: 1, unidad: "kg" } });
const manana = { slug: "trio-de-la-manana", precio: 24000, items: [it("Mix clásico con cajú y girasol"), it("Avena"), it("Granola")] };

test("3/12: la respuesta a comentarios cotiza el Trío de la mañana a $24.000, una sola cifra", () => {
  assert.equal(TRIO_COMENTARIOS, "trio-de-la-manana");
  const t = ofertaTrioComentario(manana)!;
  assert.match(t, /\$\s?24\.000/);
  assert.doesNotMatch(t, /30\.000/);
  assert.doesNotMatch(t, /transferencia|pagando antes/i);
  assert.match(t, /\$3\.000 de envío/);
  assert.match(t, /pagás al recibir/);
});

test("3/12: nunca cotiza el Trío con dátiles ni inventa precio si falta el combo", () => {
  assert.equal(ofertaTrioComentario({ ...manana, slug: "trio-de-frutos-secos", precio: 30000 }), null);
  assert.equal(ofertaTrioComentario(undefined), null);
  assert.equal(ofertaTrioComentario({ ...manana, precio: 0 }), null);
});

test("7/12: a quien comenta desde otra ciudad no le queda solo «al recibir»: fuera de la zona, correo y pago antes", () => {
  const t = ofertaTrioComentario(manana)!;
  assert.match(t, /otras ciudades va por correo y se paga antes/);
});
