import { test } from "node:test";
import assert from "node:assert/strict";
import { equipoDijoQueVa, notaEquipoDijoQueVa, notaPedidoQueSalio } from "./atencion-reglas";
import { nombreProductoValido } from "./nombre-producto";
import { PRODUCTOS_ENCARGO } from "./catalogo-encargo";

test("5/12 Estela: «va hoy» del equipo antes de las 16 no se convierte en «va en camino»", () => {
  const dicho = "Hola Estela, hoy te lo llevamos en el viaje a Córdoba";
  assert.ok(equipoDijoQueVa(dicho));
  const n = notaEquipoDijoQueVa(dicho, "ENVIADO", 12.8, 16);
  assert.match(n, /VA HOY/);
  assert.match(n, /sale desde las 16/);
  assert.match(n, /no digas «ya salió», «va en camino»/);
  assert.doesNotMatch(n, /decile que va en camino/);
  // Pedido sin ENVIADO, aunque sean más de las 16: tampoco.
  assert.doesNotMatch(notaEquipoDijoQueVa(dicho, "PENDIENTE_PAGO", 17, 16), /decile que va en camino/);
  // Hora pactada en las notas (19:30).
  assert.match(notaEquipoDijoQueVa(dicho, "ENVIADO", 17, 19.5), /sale desde las 19:30/);
});

test("5/12: ENVIADO y pasada la hora de salida, o el equipo dijo «en camino»: va en camino", () => {
  assert.match(notaEquipoDijoQueVa("hoy te lo llevamos", "ENVIADO", 16.5, 16), /decile que va en camino/);
  assert.match(notaEquipoDijoQueVa("el cadete ya va para allá con tu pedido", "PAGADO", 11, 16), /decile que va en camino/);
  assert.match(notaEquipoDijoQueVa("Estoy afuera", null, 10, 16), /decile que va en camino/);
});

test("5/12: la nota de ENVIADO no le hace decir «ya salió»", () => {
  const n = notaPedidoQueSalio("ENVIADO");
  assert.doesNotMatch(n, /ya salió y puede/);
  assert.match(n, /que ya salió ni que va en camino/);
});

test("5/12 Laura: los dátiles no se nombran Deglet Nour ni Argelia", () => {
  assert.equal(nombreProductoValido("Dátiles con carozo premium"), null);
  assert.ok(nombreProductoValido("Argelia"));
  assert.ok(nombreProductoValido("Datiles Deglet Nour C/Carozo"));
  assert.ok(nombreProductoValido("ab"));
  for (const p of PRODUCTOS_ENCARGO) assert.doesNotMatch(`${p.producto} ${p.marca}`, /deglet|argelia/i, p.codigo);
});
