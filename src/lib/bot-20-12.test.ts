import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aceptaPresupuesto, cierraPresupuestoAlRecibir } from "./presupuesto-aceptado";
import { envioSegunDireccion, localidadDeDireccion } from "./localidad";
import { planWhatsapp, soloDireccion } from "./whatsapp-interactivo";
import { paraReintentar, MAX_INTENTOS } from "./cola-webhook-reglas";

type H = { de: "yo" | "acopio"; texto: string };
const GABRIEL: H[] = [
  { de: "yo", texto: "Hola. ¿Puedo obtener más información sobre esto? Un pack para Valle Escondido" },
  { de: "acopio", texto: "[Foto] Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg): $ 24.000" },
  { de: "acopio", texto: "¡Hola Gabriel! A Valle Escondido queda $34.900 con el envío a tu puerta (Trío $24.000 + envío $10.900). ¿Te lo dejo listo? [Botones: Lo quiero 🛒]" },
  { de: "yo", texto: "Lo quiero 🛒" },
  { de: "acopio", texto: "Listo, Gabriel, el Trío ya está en tu pedido. ¿Me pasás calle y número en Valle Escondido?" },
  { de: "yo", texto: "MZA F Lote 30 Los Cielos" },
  { de: "acopio", texto: "Listo, Gabriel. Te lo llevamos mañana lunes 21/12 y lo pagás cuando llega: $34.900 con el envío. ¿Te sumo 1 kg de avena por $4.600? [Botones: Sí, sumala · No, así está bien]" },
  { de: "yo", texto: "No, así está bien" },
  { de: "acopio", texto: "Listo, Gabriel. Pagás $34.900 cuando lo recibís, con el envío incluido. ¿Te lo dejo listo?" },
];

test("20/12 (Gabriel, Valle Escondido): aceptó el Trío a $34.900 al recibir con la dirección dada → se crea el pedido (Córdoba)", () => {
  assert.deepEqual(cierraPresupuestoAlRecibir(GABRIEL, "Listo , lo espero , buenas noches"), { crear: true, capital: true });
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /const dec = cierraPresupuestoAlRecibir\(h20, texto\);/);
  assert.match(src, /return cerrarVenta\(e\.clave, e\.nombre, "AL_RECIBIR", carrito, \{ costo: ENVIO_CORDOBA_AL_RECIBIR, lugar: "Córdoba Capital" \}/);
});

test("20/12: lo que NO cierra un pedido", () => {
  // Sin dirección todavía.
  assert.equal(cierraPresupuestoAlRecibir(GABRIEL.filter((h) => !/MZA F/.test(h.texto)), "Listo , lo espero").crear, false);
  // Un «Listo» a «¿Te sumo avena?» no es aceptar el pedido.
  assert.equal(aceptaPresupuesto("Listo", "¿Te sumo 1 kg de avena por $4.600?"), false);
  // Duda o «después te aviso».
  assert.equal(aceptaPresupuesto("Listo pero te aviso", "¿Te lo dejo listo?"), false);
  assert.equal(aceptaPresupuesto("¿y si es el martes?", "¿Te lo dejo listo?"), false);
  // Fuera de la zona y sin viaje cotizado: no hay pago al recibir.
  const cosquin: H[] = [{ de: "yo", texto: "Soy de Cosquín" }, { de: "acopio", texto: "A Cosquín va por Vía Cargo y se paga antes. ¿Te lo dejo listo?" }, { de: "yo", texto: "Belgrano 300" }];
  assert.equal(cierraPresupuestoAlRecibir(cosquin, "Sí, dejalo listo").crear, false);
});

test("20/12: después del presupuesto sale UN solo mensaje (la foto con el texto)", () => {
  const plan = planWhatsapp({ texto: "Listo, te lo armé." }, { camino: "/carrito?p=c-trio-de-frutos-secos*1", renglones: ["Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg) — $ 24.000"], total: "$ 24.000", conTransferencia: null, falta: null, envio: { lugar: "Córdoba Capital", costo: 10900, detalle: "x", propia: true, totalConEnvio: "$ 34.900", transferenciaConEnvio: null } });
  assert.equal(plan.length, 1, JSON.stringify(plan));
  if (plan[0].tipo === "imagen") assert.match(plan[0].pie ?? "", /Total con envío: \$ 34\.900[\s\S]*Pasame calle y número/);
  else assert.equal(plan[0].tipo, "texto");
});

test("20/12: en el pago una sola opción (al recibir es al recibir) y el envío según la dirección", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /void antes;\n  const ahorroAntes = "";/);
  assert.doesNotMatch(src, /Si preferís pagarlo antes por transferencia, te queda en/);
  assert.match(src, /envio = envioSegunDireccion\(envio, direccion\);/);
  assert.deepEqual(envioSegunDireccion({ costo: 0, lugar: "Villa Carlos Paz" }, "Belgrano 25, B° María Cristina, Río Ceballos"), { lugar: "Río Ceballos", costo: 10900 });
  assert.deepEqual(envioSegunDireccion({ costo: 10900, lugar: "Córdoba Capital" }, "Pradera 49, B° Agua del Peñón, Río Ceballos"), { lugar: "Río Ceballos", costo: 10900 });
  assert.deepEqual(envioSegunDireccion({ costo: 10900, lugar: "Córdoba Capital" }, "MZA F Lote 30, Los Cielos, Valle Escondido"), { lugar: "Córdoba Capital", costo: 10900 });
  assert.ok((envioSegunDireccion({ costo: 0, lugar: "Villa Carlos Paz" }, "Los Álamos 120, Tanti")?.costo ?? 0) > 0);
  assert.deepEqual(envioSegunDireccion({ costo: 5000, lugar: "Villa Carlos Paz" }, "Av. San Martín 500, Carlos Paz"), { costo: 5000, lugar: "Villa Carlos Paz" });
  assert.equal(localidadDeDireccion("San Antonio 450, Carlos Paz"), null);
});

test("20/12 (Chochi, AS-00346): la dirección no guarda la pregunta del cliente", () => {
  assert.equal(soloDireccion("Pradera 49 B° Agua del Peñón.¿ A que hora llega el pedido ?"), "Pradera 49 B° Agua del Peñón");
  assert.equal(soloDireccion("Belgrano 25, Río Ceballos. A qué hora llegan?"), "Belgrano 25, Río Ceballos");
  assert.equal(soloDireccion("Picún Leufú 1899, Cabildo"), "Picún Leufú 1899, Cabildo");
});

test("20/12 (Eva, AS-00232): la postventa no le pregunta «¿qué tal te llegó?» a quien ya escribió después de recibir", () => {
  const src = readFileSync(new URL("./postventa.ts", import.meta.url), "utf8");
  assert.match(src, /m\."de" = 'cliente' AND m\."fecha" > coalesce\(ev\.entregado, o\."updatedAt"\)/);
});

test("20/12 (caída 1:17–11:54): el webhook guarda en la cola antes del 200 y el cron reintenta lo pendiente", () => {
  const ahora = Date.parse("2026-12-20T15:00:00Z");
  const f = (minAtras: number, extra: Partial<{ procesado: Date | null; intentos: number }> = {}) => ({ recibido: new Date(ahora - minAtras * 60_000), procesado: null as Date | null, intentos: 0, ...extra });
  const filas = [f(1), f(10), f(60 * 10), f(20, { procesado: new Date() }), f(20, { intentos: MAX_INTENTOS }), f(60 * 80)];
  assert.deepEqual(paraReintentar(filas, ahora).map((x) => filas.indexOf(x)), [1, 2]);
  const ruta = readFileSync(new URL("../app/api/whatsapp/route.ts", import.meta.url), "utf8");
  assert.ok(ruta.indexOf("await encolar(") < ruta.indexOf("after(async"), "se encola antes de contestar");
  assert.match(ruta, /status: 500/);
  const vercel = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
  assert.ok(vercel.crons.some((c: { path: string }) => c.path === "/api/cron/cola-whatsapp"));
});
