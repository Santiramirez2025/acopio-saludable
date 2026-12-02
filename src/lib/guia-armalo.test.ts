import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIAS, rindeArmalo } from "./guias";

const pan = GUIAS.find((g) => g.slug === "cuanto-relleno-lleva-el-pan-dulce-casero")!;

test("2/12: la guía del pan dulce tiene cómo armarlo con sueltos (nuez y pasas por kilo, chips opcionales)", () => {
  assert.ok(pan.armalo);
  assert.deepEqual(pan.armalo!.items.filter((i) => !i.opcional).map((i) => i.codigo), ["TG-NUEZ", "TG-PASAS"]);
});

test("rinde: 1 kg de nuez y 1 kg de pasas a 70 g por pan → 14 panes; los chips opcionales no limitan", () => {
  const ps = [{ codigo: "TG-NUEZ", contenido: 1000 }, { codigo: "TG-PASAS", contenido: 1000 }, { codigo: "LG-GOTAS-250", contenido: 250 }];
  assert.equal(rindeArmalo(pan.armalo!, ps), 14);
});

test("el que menos rinde manda", () => {
  const ps = [{ codigo: "TG-NUEZ", contenido: 250 }, { codigo: "TG-PASAS", contenido: 1000 }];
  assert.equal(rindeArmalo(pan.armalo!, ps), 3);
});

test("si falta un obligatorio (no publicado o sin stock) o no tiene peso, no se muestra (0)", () => {
  assert.equal(rindeArmalo(pan.armalo!, [{ codigo: "TG-NUEZ", contenido: 1000 }]), 0);
  assert.equal(rindeArmalo(pan.armalo!, [{ codigo: "TG-NUEZ", contenido: null }, { codigo: "TG-PASAS", contenido: 1000 }]), 0);
});
