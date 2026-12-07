import { test } from "node:test";
import assert from "node:assert/strict";
import { cotizamosViajeCordoba, ultimoEnvioFuePorCorreo } from "./pedido-charla";
import { planSinApuro } from "./whatsapp-interactivo";

test("7/12 Beatriz: después de cotizar el viaje a Córdoba, el «sin apuro» no dice «por correo»", () => {
  const historial: { de: "yo" | "acopio"; texto: string }[] = [
    { de: "yo", texto: "Holaa!, q pena mañana me voy a cordoba" },
    { de: "acopio", texto: "Dale, Beatriz, sin problema. Te lo llevamos el día que estés en casa, de lunes a sábado, y lo pagás cuando llega. ¿Cuándo volvés?" },
    { de: "yo", texto: "Van a cordoba?" },
    { de: "acopio", texto: "Sí, vamos a Córdoba. El próximo viaje es el viernes 11/12. El Trío sale $24.000 más el envío: $6.000 si transferís antes, o $9.000 si pagás cuando te llega. ¿Te lo llevamos ahí?" },
  ];
  assert.equal(ultimoEnvioFuePorCorreo(historial), false);
  assert.equal(cotizamosViajeCordoba(historial), true);
  const [s] = planSinApuro("Beatriz", "https://x.com", "capital");
  assert.ok(s.tipo === "texto" && /Córdoba/.test(s.texto) && !/correo/.test(s.texto));
});
