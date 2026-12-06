import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCTOS_PUNTO, OPCIONALES_PUNTO, RECARGAS, KITS_PUNTO, KIT_REGALO, MARGEN_MINIMO, cuentasKit, cuentasPaquete } from "./punto-acopio";

// Pablo (compras), 6/12: nada del Punto de Acopio se vende con menos del 25% de ganancia sobre el precio.
test("precio mayorista por kilo deja al menos 25%", () => {
  for (const p of [...PRODUCTOS_PUNTO, ...OPCIONALES_PUNTO]) {
    assert.ok((p.mayorista - p.costoNuestro) / p.mayorista >= MARGEN_MINIMO, `${p.codigo}: ${p.mayorista} con costo ${p.costoNuestro}`);
    assert.ok(p.sugerido > p.mayorista, `${p.codigo}: el Punto tiene que ganar`);
  }
});

test("recargas dejan al menos 25% y la de 20 kg es más barata que dos de 10", () => {
  for (const r of RECARGAS) {
    const c = cuentasPaquete(r.kilos, r.precio);
    assert.ok(c.gananciaNuestra / r.precio >= MARGEN_MINIMO, `${r.slug}: ${r.precio}`);
  }
  const diez = RECARGAS.find((r) => r.slug === "recarga-10")!, veinte = RECARGAS.find((r) => r.slug === "recarga-20")!;
  assert.ok(veinte.precio < 2 * diez.precio, "la de 20 kg es más barata que dos de 10");
});

test("kits del Punto y Kit Regalo dejan al menos 25%", () => {
  for (const k of KITS_PUNTO) {
    const c = cuentasKit(k);
    assert.ok(c.gananciaNuestra / c.precio >= MARGEN_MINIMO, `${k.slug}: ${c.precio}`);
  }
  const r = cuentasPaquete(KIT_REGALO.kilos, KIT_REGALO.precio, KIT_REGALO.balanza.costo + KIT_REGALO.packagingCosto);
  assert.ok(r.gananciaNuestra / KIT_REGALO.precio >= MARGEN_MINIMO, `Kit Regalo ${r.gananciaNuestra}`);
});
