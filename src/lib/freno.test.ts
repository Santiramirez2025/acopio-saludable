import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { _reiniciarFreno, admiteFreno, admiteMedicion, decidirLogin, igualesSeguro, ipDe, LOGIN_AVISO_TOTAL, LOGIN_MAX_POR_IP, LOGIN_MAX_TOTAL, MEDICION_MAX_MINUTO } from "./freno";

test("medición: tope global por minuto contado en la base", () => {
  assert.equal(admiteMedicion(0), true);
  assert.equal(admiteMedicion(MEDICION_MAX_MINUTO - 1), true);
  assert.equal(admiteMedicion(MEDICION_MAX_MINUTO), false);
  assert.equal(admiteMedicion(MEDICION_MAX_MINUTO + 500), false);
});

beforeEach(() => _reiniciarFreno());

test("freno: deja pasar hasta el tope y frena el siguiente dentro de la ventana", () => {
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(admiteFreno("ip:1.2.3.4", 3, 60_000, t0 + i), true);
  assert.equal(admiteFreno("ip:1.2.3.4", 3, 60_000, t0 + 10), false);
  assert.equal(admiteFreno("ip:1.2.3.4", 3, 60_000, t0 + 59_999), false);
});

test("freno: cada origen tiene su propio cupo y la ventana vuelve a abrir cuando vence", () => {
  const t0 = 1_000_000;
  assert.equal(admiteFreno("a", 1, 60_000, t0), true);
  assert.equal(admiteFreno("a", 1, 60_000, t0 + 1), false);
  assert.equal(admiteFreno("b", 1, 60_000, t0 + 1), true);
  assert.equal(admiteFreno("a", 1, 60_000, t0 + 60_000), true);
});

test("freno: no crece sin tope con miles de orígenes distintos", () => {
  const t0 = 1_000_000;
  for (let i = 0; i < 12_000; i++) admiteFreno(`ip:${i}`, 5, 60_000, t0);
  // Después de la limpieza sigue frenando y sigue contando bien al que viene.
  assert.equal(admiteFreno("nuevo", 1, 60_000, t0), true);
  assert.equal(admiteFreno("nuevo", 1, 60_000, t0 + 1), false);
});

test("ipDe: toma la primera IP de x-forwarded-for y no revienta sin headers", () => {
  assert.equal(ipDe(new Request("https://x/", { headers: { "x-forwarded-for": "190.1.2.3, 10.0.0.1" } })), "190.1.2.3");
  assert.equal(ipDe(new Request("https://x/", { headers: { "x-real-ip": "190.1.2.4" } })), "190.1.2.4");
  assert.equal(ipDe(new Request("https://x/")), "desconocida");
});

test("igualesSeguro: solo vale la firma exacta, no una parcial, de otro largo ni vacía", () => {
  const f = "AbCdEfGh12345678";
  assert.equal(igualesSeguro(f, f), true);
  assert.equal(igualesSeguro(f.slice(0, 15), f), false);
  assert.equal(igualesSeguro(f + "x", f), false);
  assert.equal(igualesSeguro(f.slice(0, 15) + "9", f), false);
  assert.equal(igualesSeguro("", ""), false);
  assert.equal(igualesSeguro("", f), false);
});

test("login: frena por IP sin afectar a otra IP, y frena todo al llegar al tope global", () => {
  assert.equal(decidirLogin({ total: 0, ip: 0 }).admite, true);
  assert.equal(decidirLogin({ total: LOGIN_MAX_POR_IP - 1, ip: LOGIN_MAX_POR_IP - 1 }).admite, true);
  assert.equal(decidirLogin({ total: LOGIN_MAX_POR_IP, ip: LOGIN_MAX_POR_IP }).admite, false);
  assert.equal(decidirLogin({ total: LOGIN_MAX_POR_IP, ip: 0 }).admite, true); // otra máquina sigue entrando
  assert.equal(decidirLogin({ total: LOGIN_MAX_TOTAL, ip: 0 }).admite, false);
});

test("login: avisa una sola vez, con el fallo que llega al umbral", () => {
  const avisos = Array.from({ length: LOGIN_MAX_TOTAL }, (_, total) => decidirLogin({ total, ip: 0 }).avisar).filter(Boolean);
  assert.equal(avisos.length, 1);
  assert.equal(decidirLogin({ total: LOGIN_AVISO_TOTAL - 1, ip: 0 }).avisar, true);
});

test("freno de rutas públicas: pedidos y asistente tienen cupos separados por IP y por ruta", async () => {
  const { PEDIDOS_MAX_POR_IP, ASISTENTE_IA_MAX_POR_IP, VENTANA_PUBLICA_MS } = await import("./freno");
  const t0 = 1_000_000;
  for (let i = 0; i < PEDIDOS_MAX_POR_IP; i++) assert.equal(admiteFreno("pedidos:9.9.9.9", PEDIDOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + i), true);
  assert.equal(admiteFreno("pedidos:9.9.9.9", PEDIDOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + 100), false);
  // Otra IP y la misma IP en el asistente no se ven afectadas.
  assert.equal(admiteFreno("pedidos:8.8.8.8", PEDIDOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + 100), true);
  assert.equal(admiteFreno("asistente:9.9.9.9", ASISTENTE_IA_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + 100), true);
  // Pasada la ventana vuelve a admitir.
  assert.equal(admiteFreno("pedidos:9.9.9.9", PEDIDOS_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + VENTANA_PUBLICA_MS + 1), true);
  // Los topes no frenan a una persona normal: un pedido con algún reintento y una charla larga.
  assert.ok(PEDIDOS_MAX_POR_IP >= 5 && ASISTENTE_IA_MAX_POR_IP >= 25);
});

test("recomendación: 20 consultas por IP en 10 min; la 21 contesta «sin beneficio» sin tocar la base", async () => {
  const { RECOMENDACION_MAX_POR_IP, respuestaRecomendacion, SIN_BENEFICIO, VENTANA_PUBLICA_MS } = await import("./freno");
  const t0 = 5_000_000;
  let consultas = 0;
  const calcular = async () => {
    consultas += 1;
    return { pct: 5, texto: "Premio por recomendar (5%)", tipo: "premio" };
  };
  for (let i = 0; i < RECOMENDACION_MAX_POR_IP; i++) {
    const r = await respuestaRecomendacion(admiteFreno("recomendacion:9.9.9.9", RECOMENDACION_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + i), calcular);
    assert.equal(r.pct, 5);
  }
  const frenada = await respuestaRecomendacion(admiteFreno("recomendacion:9.9.9.9", RECOMENDACION_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + 100), calcular);
  assert.deepEqual(frenada, SIN_BENEFICIO);
  assert.equal(consultas, RECOMENDACION_MAX_POR_IP); // la frenada no consultó
  // Otra IP (otro cliente) no se ve afectada, y pasada la ventana vuelve a tener cupo.
  assert.equal((await respuestaRecomendacion(admiteFreno("recomendacion:1.1.1.1", RECOMENDACION_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + 100), calcular)).pct, 5);
  assert.equal((await respuestaRecomendacion(admiteFreno("recomendacion:9.9.9.9", RECOMENDACION_MAX_POR_IP, VENTANA_PUBLICA_MS, t0 + VENTANA_PUBLICA_MS + 1), calcular)).pct, 5);
});

test("acceso al panel: 2 pedidos por IP cada 15 min, sin tocar a otra IP; vuelve a abrir al vencer", async () => {
  const { ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS } = await import("./freno");
  const t0 = 9_000_000;
  assert.equal(admiteFreno("acceso:7.7.7.7", ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS, t0), true);
  assert.equal(admiteFreno("acceso:7.7.7.7", ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS, t0 + 1), true);
  assert.equal(admiteFreno("acceso:7.7.7.7", ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS, t0 + 2), false);
  // Otra máquina (Santiago) todavía puede pedir aunque la primera agotó su cupo.
  assert.equal(admiteFreno("acceso:1.2.3.4", ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS, t0 + 3), true);
  // Por debajo del tope global de lib/acceso (5), así una sola IP no lo agota.
  assert.ok(ACCESO_MAX_POR_IP < 5);
  assert.equal(admiteFreno("acceso:7.7.7.7", ACCESO_MAX_POR_IP, ACCESO_VENTANA_MS, t0 + ACCESO_VENTANA_MS), true);
});
