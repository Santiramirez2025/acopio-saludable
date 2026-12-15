import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarPedidos, normalizar, type PedidoBuscable } from "./buscar-pedidos";

const base = { email: "", provincia: "Córdoba", cp: "5152", notas: null, envioNombre: "Envío propio Carlos Paz" };
const pedidos: PedidoBuscable[] = [
  { ...base, id: 279, nombre: "Cristina Peñaloza", telefono: "+54 9 3541 55-1234", calle: "Av. San Martín 1200", ciudad: "Villa Carlos Paz", createdAt: new Date("2026-12-10"), items: [{ producto: "Alacena", presentacion: "con nuez" }] },
  { ...base, id: 283, nombre: "Olga Ramos", telefono: "3541 15 667788", calle: "Los Álamos 45, barrio Playas de Oro", ciudad: "Villa Carlos Paz", createdAt: new Date("2026-12-12"), items: [{ producto: "Dátiles", presentacion: "x 1 kg" }] },
  { ...base, id: 12, nombre: "José María Ángel", telefono: "5493517001122", calle: "Ituzaingó 300", ciudad: "Córdoba", envioNombre: "Moto Córdoba Capital", createdAt: new Date("2026-11-01"), items: [{ producto: "Trío de frutos secos", presentacion: "3 kg" }] },
];
const ids = (q: string) => buscarPedidos(pedidos, q).map((p) => p.id);

test("normaliza tildes, eñes y mayúsculas", () => {
  assert.equal(normalizar("  JOSÉ  Peñaloza "), "jose penaloza");
});

test("busca por nombre parcial, sin tildes ni mayúsculas", () => {
  assert.deepEqual(ids("cris"), [279]);
  assert.deepEqual(ids("PENALOZA"), [279]);
  assert.deepEqual(ids("jose angel"), [12]);
});

test("busca por número de pedido en cualquier forma", () => {
  for (const q of ["AS-00283", "as283", "#283", "283", "00283"]) assert.deepEqual(ids(q), [283], q);
});

test("busca por teléfono con o sin 549, con espacios o el 15", () => {
  assert.deepEqual(ids("3517001122"), [12]);
  assert.deepEqual(ids("5493517001122"), [12]);
  assert.deepEqual(ids("351 700 1122"), [12]);
  assert.deepEqual(ids("1234"), [279]);
  assert.deepEqual(ids("3541667788"), [283]);
});

test("busca por dirección, barrio, ciudad y producto", () => {
  assert.deepEqual(ids("playas de oro"), [283]);
  assert.deepEqual(ids("san martin"), [279]);
  assert.deepEqual(ids("datiles"), [283]);
  assert.deepEqual(ids("nuez"), [279]);
  assert.deepEqual(ids("trio"), [12]);
});

test("todas las palabras tienen que aparecer; vacío devuelve todo; lo más reciente primero", () => {
  assert.deepEqual(ids("olga datiles"), [283]);
  assert.deepEqual(ids("olga trio"), []);
  assert.deepEqual(ids("carlos paz"), [283, 279]);
  assert.equal(ids("").length, 3);
});
