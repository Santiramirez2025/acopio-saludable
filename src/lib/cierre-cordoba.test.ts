// 2/12 (AS-00210, Argüello): Capital paga al recibir desde el 22/11; el cierre al recibir no la tiene que
// tratar como «fuera de zona». Vale la última zona que nombró el cliente.
import { test } from "node:test";
import assert from "node:assert/strict";
import { zonaQueDijoElCliente } from "./pedido-charla";
import { proximoViajeCordoba, textoViajeCordoba } from "./cordoba-viaje";

const yo = (texto: string) => ({ de: "yo" as const, texto });
const acopio = (texto: string) => ({ de: "acopio" as const, texto });

test("2/12: una clienta de Argüello es Capital, no «fuera»", () => {
  const hist = [acopio("¿De qué barrio sos?"), yo("Barrio mercantil"), yo("Calle Falsa 123 Arguello Córdoba capital"), yo("Ana Pérez")];
  assert.equal(zonaQueDijoElCliente(hist, "Sí, dejalo listo"), "capital");
  assert.equal(zonaQueDijoElCliente([], "Av. Colón 1234, Córdoba capital"), "capital");
  assert.equal(zonaQueDijoElCliente([], "Rivadavia 55, Malagueño"), "capital");
});

test("2/12: correo y otras provincias siguen siendo «fuera» (no cierran al recibir)", () => {
  assert.equal(zonaQueDijoElCliente([], "mandalo por correo, Belgrano 20"), "fuera");
  assert.equal(zonaQueDijoElCliente([], "San Martín 400, Rosario, Santa Fe"), "fuera");
  assert.equal(zonaQueDijoElCliente([yo("Soy de Luján, Buenos Aires")], "Sí, dejalo listo"), "fuera");
});

test("2/12: la zona propia y las calles con nombre de lugar no cambian", () => {
  assert.equal(zonaQueDijoElCliente([], "Libertad 300, Villa Carlos Paz, Córdoba"), "propia");
  assert.equal(zonaQueDijoElCliente([yo("Tanti")], "Los Algarrobos 12"), "propia");
  assert.equal(zonaQueDijoElCliente([], "La Antartida 598 esq San Luis"), null);
  assert.equal(zonaQueDijoElCliente([], "Saavedra 165, avisame y bajo"), null);
});

test("2/12: manda lo último que dijo (Capital y después Carlos Paz, o al revés)", () => {
  assert.equal(zonaQueDijoElCliente([yo("Soy de Córdoba capital"), yo("El finde estoy en Villa Carlos Paz")], "Sí"), "propia");
  assert.equal(zonaQueDijoElCliente([yo("Soy de Carlos Paz"), yo("Pero mandalo a Nueva Córdoba")], "Sí"), "capital");
  assert.equal(zonaQueDijoElCliente([yo("Córdoba capital"), yo("Mejor por correo a Rosario")], "dale"), "fuera");
});

test("2/12: el texto del viaje dice el próximo martes o viernes", () => {
  const mie = new Date("2026-12-02T15:00:00Z"); // miércoles 12 h AR
  assert.equal(proximoViajeCordoba(mie).dia, "viernes");
  assert.equal(textoViajeCordoba(mie), "va en el viaje a Córdoba del viernes 4/12");
});

test("5/12 (Hilda, AS-00217): sin zona a la vista, lo que le cotizamos (viaje a Córdoba) manda", async () => {
  const { cotizamosViajeCordoba } = await import("./pedido-charla");
  const hist = [
    acopio("Listo, Hilda, te dejé el Trío de 3 kg a $24.000. Sale en el viaje del martes 8/12, con envío de $6.000 si transferís antes o $9.000 si pagás al recibir."),
    yo("Lo pago cuandollegue"),
    acopio("Dale, Hilda, lo pagás cuando te llega: $24.000 del Trío más $9.000 de envío, $33.000 en total."),
    yo("No avena no me hace falta"),
    yo("La direccion es es Puerto Rico 2449 barrio talleres este"),
    acopio("Gracias, Hilda. Te lo llevamos a Puerto Rico 2449, barrio Talleres Este, en el viaje del martes 8/12, desde las 16. Son $33.000 y los pagás cuando llega. ¿Te lo dejo listo?"),
  ];
  assert.equal(zonaQueDijoElCliente(hist, "Sí, dejalo listo"), "capital"); // 10/12: Talleres Este ya se reconoce como Córdoba
  assert.equal(cotizamosViajeCordoba(hist), true);
  // Carlos Paz: el reparto de hoy no es el viaje a Córdoba.
  assert.equal(cotizamosViajeCordoba([acopio("Te lo llevamos hoy en el reparto de las 16, con $3.000 de envío. ¿Te lo dejo listo?")]), false);
  // Lo último que se cotizó vale: antes Córdoba, después Carlos Paz.
  assert.equal(cotizamosViajeCordoba([acopio("Para Córdoba Capital el envío son $9.000."), yo("no, es en Carlos Paz"), acopio("Dale, en Carlos Paz el envío son $3.000.")]), false);
  assert.equal(cotizamosViajeCordoba([]), false);
});

test("10/12 (Elder Cecilia, AS-00262): barrio René Favaloro Sud (zona ruta 20) es Córdoba Capital", () => {
  assert.equal(zonaQueDijoElCliente([], "Rufino Varela Ortiz 3697 esquina Bonn Barrio Rene Favaloro Sud (zona ruta 20)"), "capital");
});
