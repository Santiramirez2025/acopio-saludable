import { test } from "node:test";
import assert from "node:assert/strict";
import { conRespaldo } from "./lista-palabras";
import { planWhatsapp } from "./whatsapp-interactivo";
import { PRESENTACION_IA } from "./whatsapp-saludo";
import { fotosOportunas } from "./galeria";
import { textoTrioMixes } from "./trio-mixes";
import { readFileSync } from "node:fs";

test("revisión 18/12: «fruta mixta» y «harina de maní» no se buscan por palabra suelta (salían Bombón de fruta y Harina de arroz)", () => {
  assert.equal(conRespaldo("fruta mixta"), false);
  assert.equal(conRespaldo("harina de maní"), false);
  assert.equal(conRespaldo("Yo compro todos los años para el pan dulce nueces y pasas"), true);
});

test("revisión 18/12: Córdoba Capital paga al recibir — sin «armado en la web» ni «pagando antes por transferencia»", () => {
  const pedido = {
    camino: "/carrito?p=c-trio-de-frutos-secos*1",
    renglones: ["Trío de frutos secos — $ 24.000"],
    total: "$ 24.000",
    conTransferencia: "$ 22.000",
    falta: null,
    envio: { lugar: "Córdoba Capital", costo: 10900, propia: true, zonaPropia: false, detalle: "Envío a Córdoba Capital $10.900", totalConEnvio: "$ 34.900", transferenciaConEnvio: "$ 32.900" },
  };
  const s = JSON.stringify(planWhatsapp({ texto: "Son $34.900 con el envío y lo pagás cuando te llega." } as never, pedido as never));
  assert.doesNotMatch(s, /armado en la web|Pagando antes por transferencia|8% menos/);
  assert.match(s, /Lo pagás cuando te lo llevamos/);
});

test("revisión 18/12: el bot se presenta como el asistente, nunca como Nico (regla de honestidad del cerrador)", () => {
  assert.equal(PRESENTACION_IA, "Te habla el asistente de Acopio 🤖.");
});

test("revisión 18/12: pedir «mix con cajú y girasol» no manda la foto de las castañas de cajú", () => {
  const f = fotosOportunas({ entrante: "quiero 5 kg de mix con cajú y girasol", respuesta: "Mix 5 kg $57.500", historial: [{ de: "acopio", texto: "hola" }] });
  assert.ok(!f.some((x) => /Castañas de cajú/.test(x.pie)), JSON.stringify(f));
});

test("revisión 18/12: «¿qué tienen sin TACC?» no recibe la lista de combos del mes", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /quiereVer\(c\.texto\) && !BUSCA_UN_TIPO\.test\(c\.texto\)/);
  assert.match("Qué tienen sin TACC?", /tacc/i);
});

test("revisión 18/12: Trío de Mixes inactivo sin faltantes → «hoy no lo tenemos y vuelve en unos días»", () => {
  const t = textoTrioMixes({ estado: { activo: false, disponible: false, faltan: [] }, zona: null, precioTrio: 24000 });
  assert.match(t, /^El Trío de Mixes hoy no lo tenemos y vuelve en unos días\./);
  assert.match(t, /Trío de frutos secos .*\$24\.000/);
});

test("18/12 (Santiago): el video de los dátiles no dice «carnosos» (se lee en doble sentido)", async () => {
  const { VIDEO_DATILES_TRIO } = await import("./galeria");
  assert.doesNotMatch(VIDEO_DATILES_TRIO.pie, /carnos/i);
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /Nunca sale una imagen sin texto/);
});

test("revisión 18/12: lo negado vale para toda la charla, no solo para el último mensaje", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /c\.historial\.filter\(\(h\) => h\.de === "yo"\)\.slice\(-4\)\.map\(\(h\) => h\.texto\)\]\.some\(\(x\) => nombraLoNegado\(t, x\)\)/);
});
