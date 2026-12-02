// 1/12 (Laura Olmos): el bot cambió 1 kg de pasas ($5.900) por 1 kg de nuez ($24.500) y dejó el Trío en $24.000.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cambioCaroSinDiferencia } from "./atencion-reglas";

test("1/12 Laura: nuez en lugar de pasas al mismo precio se detecta", () => {
  assert.ok(cambioCaroSinDiferencia("Dale, Laura. La nuez mariposa va en lugar de las pasas, y el precio queda en $24.000. ¿De qué barrio sos así te digo el envío?"));
  assert.ok(cambioCaroSinDiferencia("Dale, Laura. Podemos cambiar las pasas por higos negros o nuez mariposa, así no llevás uvas. ¿Cuál te sirve más?"));
  assert.ok(cambioCaroSinDiferencia("Te pongo almendras en vez de los dátiles, mismo precio. ¿Te lo dejo listo?"));
});

test("cambios correctos o de Santiago no se tocan", () => {
  // La granola en lugar de los dátiles es la regla de la semana.
  assert.ok(!cambioCaroSinDiferencia("Esta semana el Trío va con 1 kg de mix con cajú y girasol, 1 kg de pasas y 1 kg de granola en lugar de dátiles. Sale $24.000."));
  // Con la diferencia dicha, está bien.
  assert.ok(!cambioCaroSinDiferencia("Con nuez en lugar de pasas queda en $42.600, más $3.000 de envío. ¿Te sirve?"));
  assert.ok(!cambioCaroSinDiferencia("Se puede cambiar las pasas por nuez, se suma la diferencia: $18.600. ¿Te sirve?"));
  // El Trío con su mix con cajú no es un cambio.
  assert.ok(!cambioCaroSinDiferencia("El Trío trae 1 kg de mix con cajú y girasol, 1 kg de pasas y 1 kg de granola: $24.000. ¿De qué barrio sos?"));
  // Más barato por más caro no aplica al revés (pasas en lugar de nuez baja el costo).
  assert.ok(!cambioCaroSinDiferencia("Van pasas en lugar de la nuez, mismo precio."));
});

test("1/12 Ana: nuez o cajú en el Trío suma $14.000 (Trío $38.000) y no se marca", () => {
  assert.ok(!cambioCaroSinDiferencia("Con nuez en lugar de pasas el Trío queda en $38.000, más $3.000 de envío. ¿Te lo dejo listo?"));
  assert.ok(!cambioCaroSinDiferencia("Se puede: cajú en lugar de la granola suma $14.000, el Trío queda en $38.000. ¿Te sirve?"));
  // Al mismo precio sigue siendo el error.
  assert.ok(cambioCaroSinDiferencia("Te pongo cajú en lugar de la granola y queda en $24.000. ¿Te sirve?"));
});

test("1/12 Ana: la regla del Trío está en el prompt y en la nota", async () => {
  const { NOTA_CAMBIO_CARO } = await import("./atencion-reglas");
  assert.match(NOTA_CAMBIO_CARO, /\$14\.000/);
  assert.match(NOTA_CAMBIO_CARO, /\$38\.000/);
  const { readFileSync } = await import("node:fs");
  const prompt = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
  assert.match(prompt, /el Trío queda en \$38\.000/);
});

test("cambio caro: confirmación de un agente que describe el Trío con nuez al precio de siempre", () => {
  assert.ok(cambioCaroSinDiferencia("¡Listo, Laura! Te escribe Nico, de Acopio 🙂 Tu pedido es el AS-00205: el trío con mix con cajú, nuez mariposa y granola a Malvinas Argentinas 510, San Antonio, hoy en el reparto de la tarde (desde las 16). Son $27.000 con el envío y lo pagás cuando te llega."));
  assert.ok(!cambioCaroSinDiferencia("Tu pedido AS-00206: 2 Tríos con mix con cajú y girasol, pasas y granola. Son $53.000 con el envío."));
  assert.ok(!cambioCaroSinDiferencia("El Trío con mix con cajú y girasol, pasas y granola sale $24.000."));
});
