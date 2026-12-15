// 15/12 (Santiago, por Elvira y Ernesto): cuando el cliente dice que no entiende, el bot repara; no lo pasa a una
// persona la primera vez. Frases reales de los chats.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { noEntiende, yaNoEntendioAntes, planRepararCarrito, textoNoEntiendeOtraVez, NOTA_NO_ENTIENDE, OPCIONES_NO_ENTIENDE } from "./no-entiende";

test("no entiende: frases reales (Elvira, Ernesto) y las de todos los días", () => {
  for (const t of [
    "Quiero hablar con alguien del equipo porque no te entiendo", // Elvira, 15/12
    "No te entiendo", // Ernesto, 14/12, después del video sin texto
    "no entiendo nada",
    "No entendí",
    "¿Qué?",
    "Como?",
    "me confundí",
    "Estoy confundida",
    "no me queda claro cuánto es",
    "Perdón no comprendo",
    "explicame mejor",
    "no sé qué me estás diciendo",
  ]) assert.ok(noEntiende(t), t);
});

test("no entiende: lo que no es eso", () => {
  for (const t of [
    "Entiendo, gracias",
    "Sí, entiendo",
    "Que rico!",
    "Qué precio tiene el trío?",
    "Cómo pago?",
    "Me perdí la promo de ayer",
    "Quiero hablar con alguien del equipo",
    "Hola",
    "",
  ]) assert.ok(!noEntiende(t), t);
});

test("la segunda vez que no entiende, ya lo dijo antes (va a Santiago)", () => {
  const historial = [
    { de: "acopio", texto: "Te paso el resumen…" },
    { de: "yo", texto: "No te entiendo" },
    { de: "acopio", texto: "Perdón, me expliqué mal 🙏" },
  ];
  assert.ok(yaNoEntendioAntes(historial));
  assert.ok(!yaNoEntendioAntes([{ de: "yo", texto: "Hola, precio del trío?" }, { de: "acopio", texto: "Sale $24.000" }]));
  // Lo que dijo el bot no cuenta como del cliente.
  assert.ok(!yaNoEntendioAntes([{ de: "acopio", texto: "No te entiendo bien, ¿me decís de nuevo?" }]));
  assert.match(textoNoEntiendeOtraVez("Elvira"), /^Perdón, Elvira 🙏 .*equipo/);
});

test("con carrito y envío cotizado: perdón en una línea, qué lleva, el total con envío y tres botones", () => {
  const [m] = planRepararCarrito({ renglones: ["2 x Trío — $48.000"], total: "$48.000", totalConEnvio: "$53.000", lugar: "Córdoba Capital" });
  assert.equal(m.tipo, "botones");
  if (m.tipo !== "botones") return;
  const [perdon, resto] = m.cuerpo.split("\n");
  assert.equal(perdon, "Perdón, me expliqué mal 🙏");
  assert.match(resto, /2 x Trío\. Total con envío a Córdoba Capital: \$53\.000\./);
  assert.ok(m.cuerpo.length < 160, "corto");
  assert.equal(m.botones.length, 3);
  for (const b of m.botones) assert.ok(b.titulo.length <= 20, b.titulo);
  assert.ok(m.botones.every((b) => b.id.startsWith("op|")));
});

test("con carrito y envío sin cargo: el total es el del pedido", () => {
  const [m] = planRepararCarrito({ renglones: ["Trío — $24.000"], total: "$24.000", totalConEnvio: null, envioGratis: true, lugar: "Villa Carlos Paz" });
  assert.ok(m.tipo === "botones" && /Total con envío gratis a Villa Carlos Paz: \$24\.000/.test(m.cuerpo));
});

test("con carrito sin zona: el total y los botones de zona del resumen", () => {
  const [m] = planRepararCarrito({ renglones: ["Trío — $24.000", "Alacena — $18.500"], total: "$42.500" });
  assert.equal(m.tipo, "botones");
  if (m.tipo !== "botones") return;
  assert.match(m.cuerpo, /Trío, Alacena\. Son \$42\.500 más el envío\. ¿Para dónde es\?/);
  assert.deepEqual(m.botones.map((b) => b.id), ["zona|Carlos Paz", "zona|Córdoba Capital", "op|Otra ciudad"]);
});

test("sin carrito: la nota a la IA pide perdón, lo simple con el total y opciones, y no derivar", () => {
  assert.match(NOTA_NO_ENTIENDE, /NO lo pases a una persona/);
  assert.match(NOTA_NO_ENTIENDE, /precio TOTAL/);
  assert.match(NOTA_NO_ENTIENDE, /OPCIONES:/);
  assert.match(NOTA_NO_ENTIENDE, /Sin fotos, sin videos/);
  assert.ok(OPCIONES_NO_ENTIENDE.length >= 2 && OPCIONES_NO_ENTIENDE.length <= 3);
  assert.ok(OPCIONES_NO_ENTIENDE.every((o) => o.length <= 20));
});

test("atencion.ts: no deriva la primera vez y sí avisa en el panel la segunda", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /const derivar = !noEntiendeAhora && \(/);
  assert.match(src, /noEntiendeAhora && yaNoEntendioAntes\(c\.historial\)/);
  assert.match(src, /"Un cliente no entiende al bot"/);
  // Sin fotos ni videos en la respuesta que repara.
  assert.match(src, /fotos: undefined, fichas: undefined/);
});
