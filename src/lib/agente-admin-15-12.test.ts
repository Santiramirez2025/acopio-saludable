// 15/12 (Santiago: «Sí, está bien» a un acceso propio para los agentes, con permisos de administrador, que pueda probar
// y editar todo, pero que los mensajes a clientes sigan pasando por él), «Probar bot» y textos del bot editables.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decidirAgente } from "./agente-permisos";
import { AGENTE_ADMIN, claveAdminCargada, claveAgenteAdmin } from "./agente-admin";
import { configDeFabrica, conNombre, leerConfigGuardada, validarBotConfig } from "./bot-config-puro";
import { textoReclamo } from "./atencion-reglas";
import { textoReclamoPersona } from "./espejo";
import { planRepararCarrito, textoNoEntiendeOtraVez } from "./no-entiende";
import { demoraHumanaMs, faltaEsperarMs } from "./demora-humana";
import { LUNES_NOCHE, verificarAnuncio, verificarDiaEntrega, verificarEspera, verificarListaSinTrio, verificarNoEntiende, verificarReclamo, verificarSinAutomaticos, verificarSinDireccion } from "./probar-bot-casos";
import type { SalidaSimulada } from "./simular-charla";

const HASH = "a".repeat(64);
const claves = [claveAgenteAdmin(HASH)!];
const puede = (metodo: string, ruta: string) => decidirAgente(claves, HASH, metodo, `/api/admin${ruta}`)?.permitido;

test("acceso de agente: lee todo, escribe solo lo suyo y nunca entra a lo que les escribe a clientes", () => {
  assert.equal(claves[0].agente, AGENTE_ADMIN);
  for (const r of ["/whatsapp", "/pedidos/283", "/catalogo", "/bot/config", "/bot/registro"]) assert.equal(puede("GET", r), true, r);
  for (const r of ["/pedidos/corregir", "/whatsapp/simular", "/bot/probar", "/bot/config"]) assert.equal(puede("POST", r), true, r);
  // Cambiar estado (Pagado, Entregado), catálogo o claves: no.
  for (const r of ["/pedidos/estado", "/catalogo", "/agentes/clave", "/listas"]) assert.equal(puede("POST", r), false, r);
  // Lo que les escribe a clientes: ni para leer.
  for (const r of ["/whatsapp/responder", "/whatsapp/pedido", "/whatsapp/recordatorios", "/whatsapp/prospectos", "/reparto", "/tv/comando", "/promo-semanal", "/prospeccion"]) {
    assert.equal(puede("POST", r), false, r);
    assert.equal(puede("GET", r), false, `GET ${r}`);
  }
  // Una ruta disfrazada no pasa.
  assert.equal(puede("POST", "/bot/probar/../../whatsapp/responder"), false);
});

test("la clave tiene que estar cargada y ser larga; nunca va en el código", () => {
  assert.equal(claveAdminCargada(undefined), null);
  assert.equal(claveAdminCargada("corta"), null);
  assert.equal(claveAdminCargada(`  ag_${"x".repeat(40)} `), `ag_${"x".repeat(40)}`);
  assert.equal(claveAgenteAdmin(null), null);
  for (const f of ["./agente-admin.ts", "../middleware.ts", "./admin-acceso.ts"]) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), "utf8"), /\bag_[A-Za-z0-9_-]{30,}/, f);
});

test("middleware: borra las cabeceras del acceso de agente que vengan de afuera y solo él las pone", () => {
  const src = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
  assert.match(src, /cabeceras\.delete\(CABECERA_AGENTE_ADMIN\)/);
  assert.match(src, /cabeceras\.delete\(CABECERA_RUTA_AGENTE\)/);
  assert.match(src, /if \(decision\.agente === AGENTE_ADMIN\) \{\n\s+cabeceras\.set\(CABECERA_AGENTE_ADMIN, "1"\)/);
  const acceso = readFileSync(new URL("./admin-acceso.ts", import.meta.url), "utf8");
  assert.match(acceso, /if \(h\.get\(CABECERA_AGENTE_ADMIN\) !== "1"\) return false;\n\s+await registrarAccionAgente/);
});

test("freno de código: con el acceso de agente no sale ningún mensaje a clientes", () => {
  const cloud = readFileSync(new URL("./whatsapp-cloud.ts", import.meta.url), "utf8");
  assert.match(cloud, /if \(!token \|\| !id\) return \{ ok: false \};\n\s+\/\/ El acceso de agente[^\n]*\n\s+if \(await envioBloqueadoPorAgente\(\)\)/);
  assert.match(readFileSync(new URL("./meta-mensajes.ts", import.meta.url), "utf8"), /if \(await envioBloqueadoPorAgente\(\)\) return false;/);
  for (const f of ["regalo-recetas", "promesa-compra", "whatsapp-prospectos", "reactivacion", "promo-semanal", "whatsapp-proveedores", "comprobante-envio", "seguimiento", "comentarios-atender"]) {
    const src = readFileSync(new URL(`./${f}.ts`, import.meta.url), "utf8");
    const envios = src.match(/\/messages`/g)?.length ?? 0;
    const frenos = src.match(/await frenarSiEsAgente\(\);\n[^\n]*\/messages`/g)?.length ?? 0;
    assert.ok(envios > 0 && frenos === envios, `${f}: ${frenos} de ${envios} envíos con freno`);
  }
});

test("textos del bot: los de fábrica son exactamente los que decía hasta ahora", () => {
  const f = configDeFabrica();
  for (const n of ["Luis", null]) {
    assert.equal(conNombre(f.textos.reclamoProducto, n), textoReclamo(n));
    assert.equal(conNombre(f.textos.reclamoPersona, n), textoReclamoPersona(n));
    assert.equal(conNombre(f.textos.noEntiendeOtraVez, n), textoNoEntiendeOtraVez(n));
  }
  assert.equal(conNombre(f.textos.rechazaPromo, "Olga"), "¡Dale, Olga! Cuando quieras, nos escribís por acá 💚");
  assert.equal(f.demoraMinSeg, 2);
  assert.equal(f.demoraMaxSeg, 6);
  const carrito = planRepararCarrito({ perdon: "Uy, me enredé 🙈", renglones: ["Trío — $24.000"], total: "$24.000" });
  assert.match(carrito[0].tipo === "botones" ? carrito[0].cuerpo : "", /^Uy, me enredé 🙈\nTu pedido: Trío/);
  const sinPerdon = planRepararCarrito({ renglones: ["Trío — $24.000"], total: "$24.000" });
  assert.match(sinPerdon[0].tipo === "botones" ? sinPerdon[0].cuerpo : "", /^Perdón, me expliqué mal 🙏/);
});

test("textos del bot: se valida todo antes de guardar y lo roto vuelve a fábrica", () => {
  const ok = validarBotConfig({ textos: { reclamoPersona: "  Uy{nombre}, ya lo vemos 🙏  " }, demoraMinSeg: 1.5, demoraMaxSeg: 4 });
  assert.ok(ok.ok);
  assert.equal(ok.ok && ok.config.textos.reclamoPersona, "Uy{nombre}, ya lo vemos 🙏");
  assert.equal(ok.ok && ok.config.textos.rechazaPromo, configDeFabrica().textos.rechazaPromo, "lo no tocado queda de fábrica");
  assert.equal(ok.ok && ok.config.demoraMinSeg, 1.5);
  assert.equal(ok.ok && ok.config.demoraMaxSeg, 4);
  for (const v of [-1, 9, 2.3, "x"]) assert.equal(validarBotConfig({ demoraMaxSeg: v }).ok, false, String(v));
  assert.equal(validarBotConfig({ demoraMinSeg: 5, demoraMaxSeg: 3 }).ok, false, "mínimo mayor que máximo");
  assert.equal(validarBotConfig({ textos: { reclamoPersona: "x".repeat(301) } }).ok, false);
  assert.equal(validarBotConfig({ textos: { reclamoPersona: "Hola {cliente}" } }).ok, false);
  assert.equal(validarBotConfig({ textos: { reclamoPersona: 5 } }).ok, false);
  assert.deepEqual(leerConfigGuardada("{roto"), configDeFabrica());
  assert.deepEqual(leerConfigGuardada(null), configDeFabrica());
  assert.equal(leerConfigGuardada(JSON.stringify({ demoraMaxSeg: 4, quien: "santiago" })).demoraMaxSeg, 4);
});

test("demora con «escribiendo…»: sin config es la del PR 710 (2 a 6 s); con config, la cargada", () => {
  assert.equal(demoraHumanaMs(10), 2000);
  assert.equal(demoraHumanaMs(400), 6000);
  assert.equal(demoraHumanaMs(10, 1000, 3000), 1000);
  assert.equal(demoraHumanaMs(400, 1000, 3000), 3000);
  assert.equal(faltaEsperarMs(5000, 1000, 400, 1000, 3000), 3000, "tope: el máximo cargado");
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /const \{ demoraMinSeg, demoraMaxSeg \} = await leerBotConfig\(\);\n\s+const ms = faltaEsperarMs\(desde, Date\.now\(\), largo, demoraMinSeg \* 1000, demoraMaxSeg \* 1000\);/);
});

const sal = (vio: string[], extra: Partial<SalidaSimulada> = {}): SalidaSimulada => ({ entrada: "", vio, salientes: vio.map((texto) => ({ tipo: "texto" as const, texto })), ...extra });
const botones = (cuerpo: string): SalidaSimulada => ({ entrada: "", vio: [cuerpo], salientes: [{ tipo: "botones", cuerpo, botones: [{ id: "o:Sí", titulo: "Sí" }] }] });

test("Probar bot: cada caso marca ✓ lo bueno y ✗ lo que falló", () => {
  const f = configDeFabrica();
  assert.equal(verificarReclamo([sal([conNombre(f.textos.reclamoPersona, null)], { derivar: true })], f).ok, true);
  assert.equal(verificarReclamo([sal(["Uy, perdón, sale mañana martes"], { derivar: true })], f).ok, false);
  assert.equal(verificarReclamo([sal([conNombre(f.textos.reclamoPersona, null)])], f).ok, false, "sin derivar");
  assert.equal(verificarAnuncio([sal(["¡Hola! El envío a Carlos Paz es sin cargo."])]).ok, true);
  assert.equal(verificarAnuncio([sal(["¡Hola! Te cuento del Kit Regalo, trae 6 productos."])]).ok, false);
  assert.equal(verificarListaSinTrio([sal(["Almendras $12.000\nNuez $24.500"])]).ok, true);
  assert.equal(verificarListaSinTrio([sal(["Trío $24.000\nNuez $24.500"])]).ok, false);
  assert.equal(verificarNoEntiende([sal(["$24.000"]), botones("Perdón, me expliqué mal 🙏\nEl Trío sale $24.000.")], f).ok, true);
  assert.equal(verificarNoEntiende([sal(["$24.000"]), sal(["Ya te escribe alguien del equipo"], { derivar: true })], f).ok, false);
  assert.equal(verificarNoEntiende([sal(["$24.000"]), sal(["Perdón, me expliqué mal"])], f).ok, false, "sin botones");
  assert.equal(verificarSinAutomaticos([sal(["¡Dale! Cuando quieras, nos escribís por acá 💚"])], f, {}).ok, true);
  assert.equal(verificarSinAutomaticos([sal(["¡Dale! Cuando quieras, nos escribís por acá 💚"])], f, { AUTOMATICOS_PRENDER: "recordatorio" }).ok, false);
  assert.equal(verificarSinAutomaticos([botones("¿Seguro? Mirá esta promo")], f, {}).ok, false);
  assert.equal(verificarDiaEntrega(LUNES_NOCHE).ok, true);
  assert.match(verificarDiaEntrega(LUNES_NOCHE).vio[0], /jueves 17\/12/);
  assert.equal(verificarSinDireccion().ok, true);
  assert.equal(verificarEspera(f).ok, true);
  assert.equal(verificarEspera({ ...f, demoraMinSeg: 1, demoraMaxSeg: 3 }).ok, true);
  assert.match(verificarEspera({ ...f, demoraMinSeg: 1, demoraMaxSeg: 3 }).vio.join("\n"), /larga, con la lista → tarda 3 s/);
});

test("Probar bot corre los 8 casos y el simulador no tiene teléfono (no le escribe a nadie)", () => {
  const src = readFileSync(new URL("./probar-bot.ts", import.meta.url), "utf8");
  for (const id of ["dia", "automaticos", "reclamo", "anuncio", "lista", "no-entiende", "direccion", "espera"]) assert.match(src, new RegExp(`"${id}"`), id);
  const sim = readFileSync(new URL("./simular-charla.ts", import.meta.url), "utf8");
  assert.doesNotMatch(sim, /telefono:/);
  assert.doesNotMatch(sim, /enviar(Texto|Saliente|Meta)/);
});
