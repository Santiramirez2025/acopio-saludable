import { SIN_STOCK_HOY } from "./stock-dia";
// 13/11: fuera de Carlos Paz y la zona el bot decía «envío $15.000» sin el mínimo de $60.000 y mandaba
// el video «si pagás antes de las 15, hoy lo tenés» a clientes de Córdoba Capital (Luis, Graciela).
import { test } from "node:test";
import assert from "node:assert/strict";
import { conMinimoFueraDeZona, hablaDeFueraDeZona, instruccionCostoEnvio } from "./envio-zona";
import { notaPlazoEntrega } from "./atencion-reglas";
import { fotosOportunas } from "./galeria";

const capital = { lugar: "Urca", costo: 15000, propia: true, detalle: "Envío a Urca: $ 15.000, te lo llevamos nosotros." };

test("Córdoba Capital debajo del mínimo: el costo va con el mínimo y lo que falta", () => {
  const e = conMinimoFueraDeZona(capital, 60000, 28500);
  assert.equal(e.faltaMinimo, 31500);
  assert.match(e.detalle.replace(/\s/g, " "), /compra mínima es \$ 60\.000: a este pedido le faltan \$ 31\.500/);
  const t = instruccionCostoEnvio(e);
  assert.match(t, /Y la compra mínima/);
  assert.doesNotMatch(t, /abajo le quedan los botones/);
  assert.match(t, /No le digas «sale hoy»/);
});

test("Córdoba Capital sin pedido todavía: se dice la regla del mínimo", () => {
  const e = conMinimoFueraDeZona(capital, 60000, 0);
  assert.match(e.detalle, /compra mínima es/);
  assert.equal(e.faltaMinimo, 60000);
});

test("Córdoba Capital que ya llega: sin nota de mínimo, con botones", () => {
  const e = conMinimoFueraDeZona(capital, 60000, 64800);
  assert.equal(e.faltaMinimo, 0);
  assert.doesNotMatch(e.detalle, /mínima/);
  assert.match(instruccionCostoEnvio(e), /abajo le quedan los botones/);
});

test("Zona propia: no se toca (sin mínimo)", () => {
  const propia = { lugar: "Carlos Paz", costo: 0, propia: true, zonaPropia: true, detalle: "Envío a Carlos Paz: sin cargo." };
  assert.equal(conMinimoFueraDeZona(propia, 60000, 15000), propia);
  assert.match(instruccionCostoEnvio(propia), /no hay compra mínima/);
});

test("hablaDeFueraDeZona", () => {
  assert.ok(hablaDeFueraDeZona("Córdoba Capital (correo)"));
  assert.ok(hablaDeFueraDeZona("Envío a Urca: $15.000"));
  assert.ok(hablaDeFueraDeZona("Santa María de Punilla, va por correo"));
  assert.ok(!hablaDeFueraDeZona("Villa Carlos Paz"));
  assert.ok(!hablaDeFueraDeZona("cuándo llega?"));
});

test("notaPlazoEntrega: pedido de Córdoba Capital sin «antes de las 15»", () => {
  const n = notaPlazoEntrega("PENDIENTE_PAGO", "Córdoba Capital (correo)");
  assert.match(n, /24 a 48 h hábiles/);
  assert.doesNotMatch(n, /sale ese mismo día/);
  assert.match(notaPlazoEntrega("PENDIENTE_PAGO", "Villa Carlos Paz"), /antes de las 15, sale ese mismo día/);
});

test("el video del reparto en el día no sale si el envío es a Córdoba Capital", () => {
  const vacio: never[] = [];
  const fuera = fotosOportunas({ entrante: "cuánto sale el envío a Córdoba capital?", respuesta: "Envío a Córdoba Capital: $15.000", historial: vacio });
  assert.ok(!fuera.some((f) => f.url.includes("repartimos-cada-dia")));
  const zona = fotosOportunas({ entrante: "cuánto sale el envío a Carlos Paz?", respuesta: "Envío a Carlos Paz: sin cargo desde $20.000", historial: vacio, ahoraMs: new Date("2026-11-13T12:00:00-03:00").getTime() });
  assert.ok(!zona.some((f) => f.url.includes("repartimos-cada-dia"))); // 21/11: el video se dio de baja
});

test("domingo o pasadas las 15 no sale el video «si pagás antes de las 15, hoy lo tenés» (15/11, Nanci)", () => {
  const vacio: never[] = [];
  const pregunta = { entrante: "cuándo me llega?", respuesta: "Te lo llevamos sin cargo", historial: vacio };
  const domingo = fotosOportunas({ ...pregunta, ahoraMs: new Date("2026-11-15T11:00:00-03:00").getTime() });
  assert.ok(!domingo.some((f) => f.url.includes("repartimos-cada-dia")));
  const tarde = fotosOportunas({ ...pregunta, ahoraMs: new Date("2026-11-16T17:00:00-03:00").getTime() });
  assert.ok(!tarde.some((f) => f.url.includes("repartimos-cada-dia")));
  const manana = fotosOportunas({ ...pregunta, ahoraMs: new Date("2026-11-16T11:00:00-03:00").getTime() });
  assert.ok(!manana.some((f) => f.url.includes("repartimos-cada-dia"))); // 21/11: el video se dio de baja
  // 21/11: una imagen por respuesta, nunca la misma dos veces.
  const primera = fotosOportunas({ entrante: "cuánto sale el mix?", respuesta: "El mix sale $10.500", historial: vacio });
  if (primera[0]) {
    const otra = fotosOportunas({ entrante: "cuánto sale el mix?", respuesta: "El mix sale $10.500", historial: [{ de: "acopio", texto: `[${primera[0].url.endsWith(".mp4") ? "Video" : "Foto"}] ${primera[0].pie}` }] as never });
    assert.ok(!otra.some((f) => f.url === primera[0].url));
  }
  assert.ok(fotosOportunas({ entrante: "cuánto sale el mix?", respuesta: "El mix sale $10.500", historial: vacio }).length <= 1);
});

test("fotos: cuando el cliente se entusiasma se le muestra un kit que no vio, con el precio en el pie", () => {
  const f = fotosOportunas({ faltantes: [], entrante: "Me gustó todooooo", respuesta: "¡Qué bueno, Patricia!", historial: [] as never });
  assert.equal(f.length, 1);
  assert.match(f[0].url, /combo-trio-de-frutos-secos/);
  assert.match(f[0].pie, /\{combo:trio-de-frutos-secos\}/);
  const p = fotosOportunas({ entrante: "cuánto sale la nuez?", respuesta: "La nuez sale $24.500", historial: [{ de: "acopio", texto: "[Video] Así armamos tu mix de frutos secos" }] as never });
  assert.match(p[0].pie, /Nuez mariposa · \{precio:TG-NUEZ\} el kilo/);
});

test("fotos: a quien pidió el Trío, en la respuesta siguiente le va el video mudo de los dátiles, una sola vez", () => {
  const h = [{ de: "yo", texto: "Hola, quiero el Trío con las 3 recetas" }, { de: "acopio", texto: "[Foto] Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg): $ 24.000" }, { de: "acopio", texto: "¿De qué ciudad sos?" }];
  const f = fotosOportunas({ faltantes: [],  entrante: "De Carlos Paz", respuesta: "Dale, el envío es $3.000. ¿Me pasás calle y número?", historial: h as never });
  assert.equal(f.length, 1);
  assert.match(f[0].url, /lg-datil-mudo\.mp4$/);
  const otra = fotosOportunas({ faltantes: [],  entrante: "San Martín 100", respuesta: "Anotado.", historial: [...h, { de: "acopio", texto: `[Video] ${f[0].pie}` }] as never });
  assert.ok(!otra.some((x) => /lg-datil/.test(x.url)));
  const no = fotosOportunas({ faltantes: [],  entrante: "No me sirve gracias", respuesta: "Dale, gracias.", historial: h as never });
  assert.equal(no.length, 0);
});

test("fotos: si pide ver qué otro combo hay, van hasta 3 kits juntos con el precio en el pie", () => {
  const f = fotosOportunas({ faltantes: [],  entrante: "Ok . Aparte del trío tenés otro combo", respuesta: "Sí, tenemos la Despensa de 4 kilos a $28.000.", historial: [{ de: "acopio", texto: "[Foto] Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg): $ 24.000" }, { de: "acopio", texto: "[Video] Así son los dátiles del Trío: carnosos y con carozo · recién fraccionados" }] as never });
  assert.equal(f.length, 3);
  assert.match(f[0].url, /combo-despensa-4-kilos/);
  assert.ok(f.every((x) => /\{combo:/.test(x.pie) && !/trio-de-frutos/.test(x.url)));
});

import { postergaCompra as _posterga } from "./whatsapp-interactivo";
test("26/11 Roberto: «Te llamo cuando esté en Carlos Paz» es esperar, no insistir", () => {
  for (const t of ["Te llamo cuando esté en Carlos paz", "Te aviso cuando si voy a la tarde", "Te confirmo el finde", "Después decido"]) assert.equal(_posterga(t), true, t);
  for (const t of ["Lo quiero", "Hola, quiero el Trío con las 3 recetas", "Sí, dejalo listo", "quiero el trio para la semana que viene"]) assert.equal(_posterga(t), false, t);
});

import { pideCambioDePedido } from "./pedido-charla";
test("26/11 María Ilda: «Te confirmo 2 trios» con el pedido tomado es un cambio que no se puede perder", () => {
  for (const t of ["Te confirmo 2 trios, uno para mí ,otro para mí hijo.En el mismo domicilio.", "sumame un kilo de nuez", "agregá la miel", "en vez de pasas, avena"]) assert.equal(pideCambioDePedido(t), true, t);
  for (const t of ["Si te pido 2 combos de 24 mil el envío es gratis ?", "A qué hora es el reparto?", "Gracias", "Montecattini 888"]) assert.equal(pideCambioDePedido(t), false, t);
});

import { asienteAlCierre, confirmaPedido } from "./whatsapp-interactivo";
test("26/11 Bety: «Ok» a «¿Lo dejamos confirmado? [Botones…]» confirma el pedido", () => {
  const prev = "Gracias, Oliva Beatriz. Mañana viernes desde las 16 te llevamos el Trío y lo pagás al recibir: $27.000 con envío. ¿Lo dejamos confirmado? [Botones: Sí, confirmalo · Tengo una duda]";
  assert.equal(asienteAlCierre("Ok", prev), true);
  assert.equal(confirmaPedido("Sí, confirmalo"), true);
  assert.equal(asienteAlCierre("Ok gracias", prev), false);
});

import { clienteNombraFueraDeZona as _fuera } from "./pedido-charla";
test("26/11 Myriam y Su: calles con nombre de provincia no sacan de la zona", () => {
  assert.equal(_fuera([], "La Antartida 598 esq San Luis . Podra ser tipo 17.30 ?"), false);
  assert.equal(_fuera([], "La Antártida 610 (entre San Luis y Mendoza), B° Malvinas"), false);
  assert.equal(_fuera([], "Av. Colón 1234, Córdoba"), true);
  assert.equal(_fuera([], "Soy de Mendoza"), true);
});

import { reemplazarCombos as _rc } from "./trio-sin-stock";
test("sin dátiles, el carrito del Trío pasa al Trío de la mañana (Eduardo 27/11)", () => {
  // 29/11: volvieron los dátiles (COMBO_REEMPLAZO vacío) → el carrito queda igual.
  const sinDatiles = Object.keys((require("./trio-sin-stock") as { COMBO_REEMPLAZO: Record<string, string> }).COMBO_REEMPLAZO).length > 0;
  assert.equal(_rc("/carrito?p=c-trio-de-frutos-secos*1,p-LG-MIEL*1"), sinDatiles ? "/carrito?p=c-trio-de-la-manana*1,p-LG-MIEL*1" : "/carrito?p=c-trio-de-frutos-secos*1,p-LG-MIEL*1");
  assert.equal(_rc("/carrito?p=c-despensa-4-kilos*1"), "/carrito?p=c-despensa-4-kilos*1");
});

import { pideDatosTransferencia as _pdt } from "./whatsapp-interactivo";
test("preguntar el banco es pedir los datos (María Inés 27/11)", () => {
  assert.equal(_pdt("Y para hacer la transferencia c q banco trabajan"), true);
  assert.equal(_pdt("no encuentro ningún carrito por favor decime vos el banco"), true);
  assert.equal(_pdt("ya te transferí"), false);
});

import { tieneDireccion as _td } from "./whatsapp-interactivo";
test("«la promo de 24» o lo que pidió una amiga no es una dirección (Laura AS-192, 27/11)", () => {
  assert.equal(_td("Mi amiga pidió la promo de 24 y todavía la está esperando"), false);
  assert.equal(_td("quiero el de 30 mil"), false);
  assert.equal(_td("la promo de 24 a Saavedra 165"), true);
  assert.equal(_td("Atahualpa 513"), true);
  assert.equal(_td("Pasteur 221 dpto 7"), true);
});

import { rechazaOferta as _ro } from "./atencion-reglas";
import { zonaDeLugar as _zl } from "./envio-zona";
test("«Ahora no» a la promo y «VC Paz» como lugar (Olga, Naty 28/11)", () => {
  assert.equal(_ro("Ahora no"), true);
  assert.equal(_ro("No gracias!"), true);
  assert.equal(_ro("Hola cómo está en un par de semana más te compro gracias"), false);
  assert.equal(_ro("en un par de semanas te compro"), true);
  assert.equal(_ro("no sé, ¿cuánto sale?"), false);
  assert.equal(_zl("VC Paz", null)?.tipo, "propia");
  assert.equal(_zl("C Paz", null)?.tipo, "propia");
});

import { barrioPagoAntes as _bpa, proximoViajeCordoba as _pvc } from "./cordoba-viaje";
test("viaje a Córdoba martes y viernes, corte 20 h del día anterior; barrios de pago antes (29/11)", () => {
  // Domingo 29/11 13:00 AR (16:00 UTC) → martes 1/12
  assert.equal(_pvc(new Date("2026-11-29T16:00:00Z")).dia, "martes");
  // Lunes 30/11 21:00 AR (01/12 00:00 UTC) → pasado el corte → viernes
  assert.equal(_pvc(new Date("2026-12-01T00:00:00Z")).dia, "viernes");
  assert.equal(_bpa("vivo en Barrio Ejemplo, calle 123", ["barrio ejemplo"]), "barrio ejemplo");
  assert.equal(_bpa("Nueva Córdoba 123", ["barrio ejemplo"]), null);
});

test("cortarRazonamiento: no se le manda al cliente el razonamiento del modelo (Noemí 30/11)", async () => {
  const { cortarRazonamiento } = await import("./atencion-reglas");
  assert.equal(
    cortarRazonamiento("Dale, no hay problema. Cuando quieras armar algo, nos escribís por acá y lo vemos. /  / Hmm, wait: the instruction says don't call her by any name"),
    "Dale, no hay problema. Cuando quieras armar algo, nos escribís por acá y lo vemos.",
  );
  assert.equal(cortarRazonamiento("El Trío sale $24.000. ¿De qué barrio sos?"), "El Trío sale $24.000. ¿De qué barrio sos?");
  assert.equal(cortarRazonamiento("Hmm, wait: I should ask"), "");
  assert.equal(cortarRazonamiento("Te lo llevamos el lunes. Note: she said Monday"), "Te lo llevamos el lunes.");
});

test("pulso: solo marca lo que pide una mano (sin respuesta del bot, o sí + dirección sin pedido)", async () => {
  const { accionables } = await import("./pulso-ventas");
  const ahora = Date.parse("2026-11-30T15:00:00Z");
  const t = (min: number) => new Date(ahora - min * 60_000);
  const charlas = [
    { telefono: "1", nombre: "A", anuncio: true, mensajes: [{ de: "bot", texto: "¿De qué barrio sos?", fecha: t(30) }, { de: "cliente", texto: "Las Malvinas", fecha: t(10) }] },
    { telefono: "2", nombre: "B", anuncio: true, mensajes: [{ de: "bot", texto: "¿Te lo armo?", fecha: t(30) }, { de: "cliente", texto: "Si dale", fecha: t(20) }, { de: "cliente", texto: "Salta 410", fecha: t(19) }, { de: "bot", texto: "¿A nombre de quién?", fecha: t(18) }] },
    { telefono: "3", nombre: "C", anuncio: true, mensajes: [{ de: "cliente", texto: "Si", fecha: t(20) }, { de: "cliente", texto: "Salta 410", fecha: t(19) }, { de: "bot", texto: "Listo", fecha: t(18) }] },
    { telefono: "4", nombre: "D", anuncio: true, mensajes: [{ de: "cliente", texto: "Ok, Salta 410", fecha: t(25) }, { de: "cliente", texto: "No gracias, más adelante", fecha: t(20) }, { de: "bot", texto: "Dale", fecha: t(19) }] },
    { telefono: "5", nombre: "E", anuncio: true, mensajes: [{ de: "cliente", texto: "Hola", fecha: t(2) }] },
  ];
  const r = accionables(charlas, new Set(["3"]), ahora);
  assert.deepEqual(r.map((x) => [x.telefono, x.motivo]), [["1", "sin_respuesta"], ["2", "quiere_comprar"]]);
});

test("pulso: «hace 15 años» o «2 kilos» no cuentan como dirección", async () => {
  const { accionables } = await import("./pulso-ventas");
  const ahora = Date.parse("2026-11-30T15:00:00Z");
  const t = (min: number) => new Date(ahora - min * 60_000);
  const charlas = [
    { telefono: "9", nombre: "Ester", anuncio: true, mensajes: [{ de: "cliente", texto: "Si", fecha: t(40) }, { de: "cliente", texto: "entrego a domicilio haga 15,años", fecha: t(30) }, { de: "bot", texto: "¿De qué pueblo sos?", fecha: t(29) }] },
    { telefono: "8", nombre: "X", anuncio: true, mensajes: [{ de: "cliente", texto: "Si quiero 2 kilos", fecha: t(40) }, { de: "bot", texto: "¿Dónde?", fecha: t(39) }] },
  ];
  assert.deepEqual(accionables(charlas, new Set(), ahora), []);
});

test("pulso: un «gracias» al final no es una charla trabada", async () => {
  const { accionables } = await import("./pulso-ventas");
  const ahora = Date.parse("2026-11-30T15:00:00Z");
  const t = (min: number) => new Date(ahora - min * 60_000);
  const cs = ["Gracias!!!", "Bueno gracias", "Ok", "👍"].map((x, i) => ({ telefono: String(i), nombre: null, anuncio: true, mensajes: [{ de: "bot", texto: "Dale", fecha: t(30) }, { de: "cliente", texto: x, fecha: t(20) }] }));
  assert.deepEqual(accionables(cs, new Set(), ahora), []);
  const trabada = [{ telefono: "x", nombre: null, anuncio: true, mensajes: [{ de: "bot", texto: "¿Barrio?", fecha: t(30) }, { de: "cliente", texto: "Gracias, soy de Las Malvinas, ¿cuánto sale el envío?", fecha: t(20) }] }];
  assert.equal(accionables(trabada, new Set(), ahora).length, 1);
});

// 30/11 (Margarita, Liliana): «Ok» a una pregunta nuestra recibía «¡De nada! Cualquier cosa nos escribís por acá».
import { esAgradecimiento } from "./whatsapp-interactivo";

test("«Ok» a una pregunta nuestra es un sí, no un gracias; «gracias» sigue siendo gracias", () => {
  assert.equal(esAgradecimiento(["Ok"], "Dale, Margarita, anoto el cambio: solo mix y pasas. ¿Lo pasamos así al reparto de hoy a las 16?"), false);
  assert.equal(esAgradecimiento(["Ok"], "[Reactivación] Hola Liliana… ¿Te paso los precios por kilo de hoy? [Botones: Sí, pasame precios · No, gracias]"), false);
  assert.equal(esAgradecimiento(["👍"], "¿Te lo dejo armado? [Botones: Sí · Tengo una duda]"), false);
  assert.equal(esAgradecimiento(["Ok gracias"], "¿Lo pasamos así al reparto de hoy?"), true);
  assert.equal(esAgradecimiento(["Ok"], "Listo, queda para hoy desde las 16. El cadete te escribe al llegar."), true);
  assert.equal(esAgradecimiento(["Gracias"], "Te paso el resumen."), true);
  assert.equal(esAgradecimiento(["ok, y el envío?"], "Te paso el resumen."), false);
});

test("30/11 Leonilde: cambiar un producto del pedido no es una lista de precios, y las muletillas no son productos", async () => {
  const { listaDeProductos } = await import("./whatsapp-interactivo");
  assert.deepEqual(listaDeProductos("Hola,son 1kg de Mix ,1kg de Castañas , y ahora se , cambia las nueces x los Dátiles. De  acuerdo..."), []);
  assert.ok(!listaDeProductos("A cuánto las nueces, almendras, pasas, ósea viejas").some((p) => /sea/i.test(p)));
});

test("29/11 Celia: «me mandas lista y precio» pide la lista de precios", async () => {
  const { pidePreciosPorKilo } = await import("./whatsapp-interactivo");
  assert.ok(pidePreciosPorKilo("hola me mandas lista y precio de dónde son"));
  assert.ok(pidePreciosPorKilo("pasame los precios"));
  assert.ok(!pidePreciosPorKilo("precio del trío?"));
});

test("30/11 presupuesto en imagen: firmado, sin dátiles y solo con envío cotizado", { skip: !SIN_STOCK_HOY.some((x) => x.etiqueta === "Dátiles") && "solo mientras faltan dátiles (stock-dia.ts)" }, async () => {
  process.env.COMPROBANTE_SECRETO = "prueba";
  const { imagenPresupuesto } = await import("./presupuesto-firma");
  const { leerComprobante } = await import("./presupuesto-imagen");
  const envio = { costo: 3000, lugar: "Villa Carlos Paz", alRecibir: true, zonaPropia: true, totalConEnvio: "$ 34.000" };
  const ok = imagenPresupuesto({ camino: "/carrito?p=p-1*1", renglones: ["Mix con cajú y girasol x 1 kg — $ 11.500", "Avena x 1 kg — $ 4.500"], total: "$ 16.000", envio });
  assert.ok(ok);
  const u = new URL(ok!.url);
  const c = await leerComprobante(u.searchParams.get("d"), u.searchParams.get("s"));
  assert.equal(c?.total, "$ 34.000");
  assert.equal(c?.items.length, 2);
  assert.equal(await leerComprobante(u.searchParams.get("d"), "falsa"), null);
  assert.equal(imagenPresupuesto({ camino: "/carrito?p=p-2*1", renglones: ["Dátiles con carozo x 1 kg — $ 8.000"], total: "$ 8.000", envio }), null);
  assert.equal(imagenPresupuesto({ camino: "/carrito?p=p-1*1", renglones: ["Mix — $ 11.500"], total: "$ 11.500", envio: { ...envio, costo: null } }), null);
  delete process.env.COMPROBANTE_SECRETO;
});

test("fotos: sin foto del Trío, el video del mix a quien viene del anuncio del Trío no lleva el precio por kilo (30/11)", () => {
  const f = fotosOportunas({ faltantes: [{ etiqueta: "dátiles" }], entrante: "Hola. ¿Puedo obtener más información sobre esto?", respuesta: "¡Hola Bety! El Trío de frutos secos son 3 kilos por $24.000: 1 kg de mix con cajú, 1 kg de pasas y 1 kg de granola esta semana. ¿Es para tu casa?", historial: [] as never });
  assert.ok(!f.some((x) => /d[aá]til/i.test(x.pie)));
  const v = f.find((x) => /asi-armamos/.test(x.url));
  if (v) assert.doesNotMatch(v.pie, /el kilo|\{precio:/);
  const n = fotosOportunas({ faltantes: [], entrante: "cuánto sale el mix?", respuesta: "El mix con cajú y girasol sale $11.500 el kilo", historial: [] as never });
  const vn = n.find((x) => /asi-armamos/.test(x.url));
  if (vn) assert.match(vn.pie, /\{precio:TG-MIXCG\} el kilo/);
});

test("1/12 Noelia y «🥰»: «Son 3 kilos por $24.000» sin decir «Trío» tampoco lleva el video con $11.500 el kilo", () => {
  for (const respuesta of [
    "¡Hola! Son 3 kilos por $24.000: mix con cajú y girasol, pasas y granola esta semana (en lugar de dátiles). ¿De qué ciudad sos?",
    "Hola Noelia. Son 3 kilos (mix con cajú, pasas y granola) por $24.000, más $3.000 de envío en Carlos Paz. ¿Sos de Carlos Paz?",
  ]) {
    const f = fotosOportunas({ faltantes: [{ etiqueta: "dátiles" }], entrante: "Hola. ¿Puedo obtener más información sobre esto?", respuesta, historial: [] as never });
    const v = f.find((x) => /asi-armamos/.test(x.url));
    if (v) assert.doesNotMatch(v.pie, /el kilo|\{precio:/, respuesta);
  }
});

test("30/11 Keka: «¿Qué trae?» no ofrece dátiles mientras faltan, dice la granola", { skip: !SIN_STOCK_HOY.some((x) => x.etiqueta === "Dátiles") && "solo mientras faltan dátiles (stock-dia.ts)" }, async () => {
  const { planTrae } = await import("./whatsapp-interactivo");
  const [s] = planTrae({ slug: "despensa-4-kilos", nombre: "Despensa", precio: "$ 30.500", argumento: "", renglones: ["Avena arrollada fina (1 kg)", "Dátiles con carozo (1 kg)"] });
  const cuerpo = (s as { cuerpo: string }).cuerpo;
  assert.ok(!/Dátiles con carozo/.test(cuerpo), cuerpo);
  assert.ok(/Granola tradicional, en lugar de los dátiles/.test(cuerpo), cuerpo);
});

test("1/12 Myriam: el Trío no se describe con dátiles mientras faltan", async () => {
  const { sinDatilesEnElTrio } = await import("./atencion-reglas");
  assert.equal(
    sinDatilesEnElTrio("El Trío de frutos secos son 3 kilos (mix con cajú, dátiles y pasas) por $24.000.", true),
    "El Trío de frutos secos son 3 kilos (mix con cajú, pasas y granola) por $24.000.",
  );
  assert.equal(
    sinDatilesEnElTrio("El Trío trae 1 kg de mix con cajú y girasol, 1 kg de dátiles y 1 kg de pasas: 3 kilos por $24.000", true),
    "El Trío trae 1 kg de mix con cajú y girasol, 1 kg de pasas y 1 kg de granola: 3 kilos por $24.000",
  );
  const sin = "El Trío esta semana va sin dátiles: mix, pasas y granola.";
  assert.equal(sinDatilesEnElTrio(sin, true), sin);
  assert.equal(sinDatilesEnElTrio("Los dátiles salen $8.000 el kilo", true), "Los dátiles salen $8.000 el kilo");
  assert.equal(sinDatilesEnElTrio("El Trío: mix, dátiles y pasas", false), "El Trío: mix, dátiles y pasas");
});

test("1/12 promo pistachos: medio kilo $24.000, el kilo $45.000, solo hasta el 6/12", async () => {
  const { precioPromoCantidad } = await import("./precio-chat");
  const d = new Date("2026-12-02T12:00:00-03:00");
  assert.equal(precioPromoCantidad("LG-PISTACHO-250", 2, 14600, d), 24000);
  assert.equal(precioPromoCantidad("LG-PISTACHO-250", 4, 14600, d), 45000);
  assert.equal(precioPromoCantidad("LG-PISTACHO-250", 6, 14600, d), 69000);
  assert.equal(precioPromoCantidad("LG-PISTACHO-250", 1, 14600, d), null);
  assert.equal(precioPromoCantidad("LG-PISTACHO-250", 2, 14600, new Date("2026-12-08T12:00:00-03:00")), null);
  assert.equal(precioPromoCantidad("LG-NUEZ", 2, 14600, d), null);
});

test("1/12: el Trío con granola sí va en presupuesto/recibo en imagen, con el nombre de hoy", { skip: !SIN_STOCK_HOY.some((x) => x.etiqueta === "Dátiles") && "solo mientras faltan dátiles (stock-dia.ts)" }, async () => {
  process.env.COMPROBANTE_SECRETO = "prueba";
  const { imagenPresupuesto, renglonDeHoy } = await import("./presupuesto-firma");
  assert.equal(renglonDeHoy("Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg) — $ 24.000"), "Trío de frutos secos (mix, pasas y granola) — $ 24.000");
  const envio = { costo: 3000, lugar: "Villa Carlos Paz", alRecibir: true, zonaPropia: true, totalConEnvio: "$ 27.000" };
  assert.ok(imagenPresupuesto({ camino: "/carrito?p=c-trio-de-frutos-secos*1", renglones: ["Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg) — $ 24.000"], total: "$ 24.000", envio }));
  delete process.env.COMPROBANTE_SECRETO;
});

test("1/12 Señor Guía: el próximo viaje a Córdoba es martes o viernes, nunca el miércoles", async () => {
  const { proximoViajeCordoba } = await import("./salida-reparto");
  assert.equal(proximoViajeCordoba(new Date("2026-12-01T20:00:00-03:00").getTime()), "el viernes 4/12");
  assert.equal(proximoViajeCordoba(new Date("2026-12-03T10:00:00-03:00").getTime()), "mañana viernes 4/12");
  assert.equal(proximoViajeCordoba(new Date("2026-12-12T10:00:00-03:00").getTime()), "el martes 15/12");
});

// 2/12: agente cerrador (botón «Armame el pedido», traba o pedido de persona).
import { disparaCerrador, enModoCerrador, pideHumano, BOTON_CERRADOR } from "./cerrador";
test("cerrador: se dispara con el botón, la duda, la traba o pedir una persona", () => {
  assert.ok(BOTON_CERRADOR.length <= 20);
  assert.ok(disparaCerrador("Armame el pedido 🛒"));
  assert.ok(disparaCerrador("Tengo una duda"));
  assert.ok(disparaCerrador("ya te dije que soy de Tanti"));
  assert.ok(disparaCerrador("quiero hablar con una persona"));
  assert.ok(disparaCerrador("me hacés lío"));
  assert.ok(!disparaCerrador("Soy de Carlos Paz"));
  assert.ok(!disparaCerrador("¿Cuánto sale el Trío?"));
  assert.ok(enModoCerrador("Barrio Centro", ["hola", "Armame el pedido 🛒"]));
  assert.ok(!enModoCerrador("Barrio Centro", ["hola", "cuánto sale"]));
  assert.ok(pideHumano("puedo hablar con el dueño?"));
  assert.ok(!pideHumano("es para una persona mayor? no, para mi"));
});

// 2/12 (calidad: Eva y Virginia): lo dejaron para después y el bot les colgó «¿Me pasás calle y número…?».
import { cierraLaCharla } from "./atencion-reglas";
test("2/12: «después te respondo» / «cuando lo defina te lo digo» no reciben la pregunta de cierre", () => {
  assert.ok(cierraLaCharla("Después  te respondo  querido", "Dale, Eva, tómese su tiempo. Cuando quiera me escribe y lo armamos."));
  assert.ok(cierraLaCharla("Cuando lo defina te lo digo!!!!", "Dale, Virginia, tomate el tiempo que necesites."));
  assert.ok(cierraLaCharla("mañana me estaré comunicando", "Dale."));
  assert.ok(cierraLaCharla("ok", "Dale, tomate el tiempo que necesites."));
  // Una pregunta de venta normal sigue recibiendo la pregunta de cierre.
  assert.ok(!cierraLaCharla("cuánto sale el trío?", "El Trío sale $24.000."));
  assert.ok(!cierraLaCharla("soy de carlos paz", "Son $24.000 más $3.000 de envío."));
});

// 10/12 (calidad): quedaron en pasar la dirección más tarde y el bot les colgó la pregunta de cierre igual.
test("10/12: «apenas hable con ella te paso datos» / «escribinos cuando cobres» no reciben la pregunta de cierre", () => {
  assert.ok(cierraLaCharla("Ahh ok . Bueno apenas hable con ella re paso datos y hacemos la compra .", "Dale, cuando hables con ella me pasás calle y número y lo dejamos listo."));
  assert.ok(cierraLaCharla("Ahí ledigoa mi hija y te paso direccion", "Dale, Ana, tranqui. Cuando hables con tu hija, pasame calle y número y lo anotamos para mañana."));
  assert.ok(cierraLaCharla("Gracias,hijo muchas suerte para Ti tmbn....todo vuelve.", "¡Gracias, Marta, qué lindo mensaje! Cuando cobres el aguinaldo, escribinos y lo coordinamos. 🎄"));
  assert.ok(cierraLaCharla("No tengo problema con los días, soy jubilada", "Qué bueno. Cuando te decidas, escribinos y lo sumamos al próximo viaje."));
  // La venta normal sigue con su pregunta.
  assert.ok(!cierraLaCharla("Córdoba Capital", "Para Córdoba Capital el Trío queda en $34.900 con el envío."));
  assert.ok(!cierraLaCharla("Lo quiero", "Dale, el Trío sale $24.000."));
});

// 3/12: la promo semanal saludó «¡Hola ¿cómo estás?!» a Nancy y el seguimiento no reconocía a «NURIA OCHOA»:
// faltaban nombres de pila comunes en la lista.
test("nombres de pila comunes que faltaban (Nancy, Nuria, Mirtha…)", async () => {
  const { primerNombre } = await import("./whatsapp-interactivo");
  assert.equal(primerNombre("Nancy"), "Nancy");
  assert.equal(primerNombre("NURIA OCHOA"), "Nuria");
  assert.equal(primerNombre("Mirtha Gómez"), "Mirtha");
  assert.equal(primerNombre("Osvaldo"), "Osvaldo");
  // Los alias siguen sin nombre.
  assert.equal(primerNombre("margaritanavarro506"), null);
});

// 4/12 (Revisor de calidad): el aviso de salud a quien cuenta el parte médico de un familiar, y repetido igual.
test("salud: el parte médico de un familiar no es consulta; el aviso no se repite", async () => {
  const { detectar, yaDijoAvisoSalud } = await import("./asistente");
  assert.notEqual(detectar("Más tarde me dan el parte medico"), "salud");
  assert.equal(detectar("las nueces sirven para el colesterol?"), "salud");
  assert.equal(detectar("tengo diabetes, puedo comer dátiles?"), "salud");
  assert.equal(yaDijoAvisoSalud(["Entiendo, y qué bueno que te estés cuidando 💚 Sobre salud no te puedo aconsejar, eso lo ve mejor tu médico"]), true);
  assert.equal(yaDijoAvisoSalud(["¡Hola! El Trío sale $24.000"]), false);
});

// 4/12 (calidad: Mariza 20:29, Marisa 14:46): «Dale, cuando quieras escribinos y lo dejamos agendado» salía cortado
// («…escribinos y») porque el filtro de «pedido dado por hecho» sacaba la promesa a futuro.
import { sinPedidoDadoPorHecho } from "./frases-pedido";
test("una promesa a futuro («cuando quieras… y lo dejamos agendado») no se corta; un «ya lo dejamos cargado» sí", () => {
  assert.equal(sinPedidoDadoPorHecho("Dale, cuando quieras escribinos y lo dejamos agendado.", false), "Dale, cuando quieras escribinos y lo dejamos agendado.");
  assert.equal(sinPedidoDadoPorHecho("Dale, Marisa. Cuando quieras nos escribís y te lo agendamos 🙌", false), "Dale, Marisa. Cuando quieras nos escribís y te lo agendamos 🙌");
  assert.equal(sinPedidoDadoPorHecho("Dale, mañana me escribís y lo dejamos agendado.", false), "Dale, mañana me escribís.");
  assert.equal(sinPedidoDadoPorHecho("Ya lo dejamos cargado: el Trío trae 3 kg.", false), "El Trío trae 3 kg.");
  assert.ok(!/\by\s*$/.test(sinPedidoDadoPorHecho("Perfecto, te escribo y lo dejamos listo", false)));
});

test("5/12 calidad: videos que no venían al caso (ciruelas, fruta mixta, Kit)", () => {
  const trio = { de: "acopio", texto: "[Foto] Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg): $ 24.000" };
  // María Encarnación: «Sin carozo» contestaba el botón de las ciruelas, no la ciudad.
  const ciruelas = fotosOportunas({ faltantes: [], entrante: "Sin carozo", respuesta: "Listo, te dejé las ciruelas sin carozo, $9.700. ¿De qué ciudad sos?", historial: [trio, { de: "yo", texto: "Me interesan las ciruelas pasas" }, { de: "acopio", texto: "Las ciruelas secas las tenemos con carozo y sin carozo. ¿Cuál preferís?" }] as never });
  assert.ok(!ciruelas.some((f) => /d[aá]tiles/i.test(f.pie)), JSON.stringify(ciruelas));
  // Sigue saliendo cuando contesta la ciudad.
  const ciudad = fotosOportunas({ faltantes: [], entrante: "Carlos Paz", respuesta: "¡Buenísimo! Envío $3.000.", historial: [trio, { de: "acopio", texto: "Son 3 kilos por $24.000. ¿De qué ciudad sos?" }] as never });
  assert.ok(ciudad.some((f) => /d[aá]tiles/i.test(f.pie)), JSON.stringify(ciudad));
  // Rosa: «fruta mixta» no es «mix».
  const mixta = fotosOportunas({ faltantes: [], entrante: "Yo vivo en Río Cuarto", respuesta: "A Río Cuarto va por correo: el kilo de fruta mixta son $23.000 y el envío unos $8.700.", historial: [{ de: "acopio", texto: "[Foto] Fruta mixta premium x 1 kg · $ 23.000" }] as never });
  assert.ok(!mixta.some((f) => /asi-armamos/.test(f.url)), JSON.stringify(mixta));
  // Analía: «¿Qué trae?» del Kit Regalo no lleva el video del mix a $11.500 el kilo.
  const kit = fotosOportunas({ faltantes: [], entrante: "Q trae", respuesta: "Trae 10 kg: mix de frutos secos, maní, pasas, granola y nuez, más balanza. Sale $99.000.", historial: [{ de: "acopio", texto: "[Foto] Kit Regalo de Navidad · $ 99.000" }] as never });
  assert.ok(!kit.some((f) => /asi-armamos/.test(f.url)), JSON.stringify(kit));
});

import { notaSaldoPendiente } from "./saldos-pendientes";
test("saldo pendiente de Dora: solo para su teléfono", () => {
  assert.match(notaSaldoPendiente("5493425543257"), /\$4\.000/);
  assert.equal(notaSaldoPendiente("5493541000000"), "");
});

import { tocaPresentarKit as presentaKitPromo } from "./kit-chat";
test("contestó la promo semanal del kit: se le presenta el kit; un «ahora no» no", () => {
  const historial = [{ de: "acopio", texto: "[Promo semanal] ¡Hola Ana! Te escribimos de Acopio Saludable: esta semana tenemos el Kit Regalo de Navidad. [Botones: Sí, quiero · Ahora no · No me manden promos]" }];
  assert.equal(presentaKitPromo({ texto: "Sí, quiero", historial }), true);
  assert.equal(presentaKitPromo({ texto: "Cuánto sale?", historial }), true);
  assert.equal(presentaKitPromo({ texto: "Ahora no", historial }), false);
  assert.equal(presentaKitPromo({ texto: "No me manden promos", historial }), false);
  assert.equal(presentaKitPromo({ texto: "Sí, quiero", historial: [{ de: "acopio", texto: "[Promo semanal] pistachos a $24.000" }] }), false);
});

// 5/12 (Nelly, Liliana): «¡Hola, Nelly! Son…» salía como «¡Hola! Te habla el asistente de Acopio 🤖. Nelly! Son…».
import { conPresentacion } from "./whatsapp-saludo";
test("la presentación del bot no parte «¡Hola, Nombre!» en dos", () => {
  const a = conPresentacion("¡Hola, Nelly! Son 3 kilos por $24.000.");
  assert.ok(a.startsWith("¡Hola Nelly! Te habla el asistente de Acopio 🤖. Son 3 kilos"), a);
  assert.doesNotMatch(a, /🤖\. Nelly!/);
  assert.ok(conPresentacion("Hola, el mix sale $15.400.").startsWith("Hola! Te habla el asistente"));
  assert.ok(conPresentacion("¡Hola Quique! Mirá").startsWith("¡Hola Quique! Te habla el asistente"));
});

// 5/12 (Hilda AS-00217, Cristina AS-00219): la confirmación repetía el texto del cliente como dirección.
import { direccionParaMostrar } from "./direccion-mostrar";
test("la confirmación del pedido no repite como dirección lo que no es una dirección", () => {
  assert.equal(direccionParaMostrar("es Puerto Rico 2449 barrio talleres este"), "Puerto Rico 2449 barrio talleres este");
  assert.equal(direccionParaMostrar("La dirección es Martel de los Ríos 4676"), "Martel de los Ríos 4676");
  assert.equal(direccionParaMostrar("Te lo transfiero el 14 y me lo traes el 15"), "la dirección que nos pasaste");
  assert.equal(direccionParaMostrar("Roque Sáenz Peña 346, dpto 1"), "Roque Sáenz Peña 346, dpto 1");
});

test("pulso: dirección + transferencia o comprobante sin pedido es «quiere_comprar» (Marcela 6/12)", async () => {
  const { accionables } = await import("./pulso-ventas");
  const ahora = Date.parse("2026-12-06T13:45:00Z");
  const t = (min: number) => new Date(ahora - min * 60_000);
  const charlas = [{ telefono: "7", nombre: "Marcela", anuncio: true, mensajes: [
    { de: "cliente", texto: "Jorge Ordóñez 91, barrio las huertillas", fecha: t(25) },
    { de: "cliente", texto: "Quiero hacer la transferencia y no me deja.", fecha: t(18) },
    { de: "cliente", texto: "[foto·123]", fecha: t(10) },
    { de: "agente", texto: "Gracias", fecha: t(8) },
  ] }];
  assert.deepEqual(accionables(charlas, new Set(), ahora).map((x) => x.motivo), ["quiere_comprar"]);
});

test("6/12 calidad (Toti, Tomás): del anuncio del Trío, la primera respuesta lleva la foto del Trío aunque pregunte dónde estamos", () => {
  const trio = { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)" };
  for (const entrante of ["Hola. ¿Puedo obtener más información sobre esto? Donde esran", "Hola dónde venden los productos"]) {
    const f = fotosOportunas({ entrante, respuesta: "Somos de Villa Carlos Paz y el reparto lo hacemos nosotros. ¿De qué barrio o ciudad sos?", historial: [], comboAnuncio: trio, faltantes: [] });
    assert.equal(f.length, 1);
    assert.match(f[0].url, /combo-trio-de-frutos-secos/);
    assert.match(f[0].pie, /^Trío de frutos secos .*\{combo:trio-de-frutos-secos\}$/);
  }
  // Ya le contestamos antes: no se repite.
  const despues = fotosOportunas({ entrante: "Donde esran", respuesta: "Somos de Villa Carlos Paz.", historial: [{ de: "acopio", texto: "[Foto] Trío de frutos secos · $24.000" }], comboAnuncio: trio, faltantes: [] });
  assert.ok(!despues.some((x) => /combo-trio-de-frutos-secos/.test(x.url)));
  // Sin anuncio, como siempre.
  const sinAnuncio = fotosOportunas({ entrante: "Hola dónde venden los productos", respuesta: "Somos de Villa Carlos Paz.", historial: [], faltantes: [] });
  assert.ok(!sinAnuncio.some((x) => /combo-trio/.test(x.url)));
});

test("6/12 calidad 20:37 (Jose AS-00226 Bialet, Moises AS-00225 Tanti): el pedido no baja el envío cotizado a los $3.000 de Carlos Paz", async () => {
  const { envioPedidoWhatsapp } = await import("./envio-whatsapp");
  // Cotizado $5.000 (Bialet/Tanti) con lugar por defecto «Villa Carlos Paz» (zona $3.000): vale lo cotizado.
  assert.equal(envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 3000, costo: 5000, medioPago: "AL_RECIBIR" }).envio, 5000);
  // La zona manda si es mayor que lo que traía (un 0 viejo no regala el envío).
  assert.equal(envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 3000, costo: 0, medioPago: "AL_RECIBIR" }).envio, 3000);
  assert.equal(envioPedidoWhatsapp({ zonaPropia: true, capital: false, envioZona: 5000, costo: null, medioPago: "AL_RECIBIR" }).envio, 5000);
});

test("6/12 calidad 20:37 (Moises, Tanti): «cobrar el 14» es una fecha, no calle y número", async () => {
  const { tieneDireccion } = await import("./whatsapp-interactivo");
  assert.equal(tieneDireccion("Entonces te aviso Yo creo cobrar el 14 Cuando tenga la plata Te hago un mensaje Gracias"), false);
  assert.equal(tieneDireccion("te pido el dia 20"), false);
  // Las direcciones de verdad siguen contando.
  assert.equal(tieneDireccion("Luis Huergo 277 biale masse"), true);
  assert.equal(tieneDireccion("calle el aromo 47 Cabalango"), true);
  assert.equal(tieneDireccion("General Paz 2401, Alta Córdoba"), true);
  assert.equal(tieneDireccion("25 de Mayo 450"), true);
});

test("6/12 calidad 20:37 (GASPAR, Graciela): sin combo nombrado, el anuncio «3 kilos por $24.000» da la foto del Trío en la primera", async () => {
  const { anuncioDelTrio } = await import("./whatsapp-interactivo");
  assert.ok(anuncioDelTrio("3 kilos por $24.000"));
  assert.ok(anuncioDelTrio("$24.000 = 3 kilos"));
  assert.ok(!anuncioDelTrio("Kit Regalo: 10 kg + balanza · $99.000"));
  const trio = { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)" };
  const f = fotosOportunas({ entrante: "Hola De dónde son", respuesta: "Somos de Villa Carlos Paz. ¿De qué barrio o ciudad sos?", historial: [], comboAnuncio: trio, faltantes: [] });
  assert.match(f[0].url, /combo-trio-de-frutos-secos/);
});

// 7/12 (Ana María, AS-00233): «1 de pasas» es una cantidad, no calle y número. El bot le dijo «Va a Si quiero.1 k de dátiles…».
test("7/12 Ana María: pedir «1 k de dátiles.1 de pasas y 1 de mix» no es un domicilio", async () => {
  const { tieneDireccion } = await import("./whatsapp-interactivo");
  assert.equal(tieneDireccion("Si quiero.1 k de dátiles.1 de pasas y 1 de mix qué son 24.000 más envio"), false);
  assert.equal(tieneDireccion("Quiero 2 de nuez y 1 de almendras"), false);
  assert.equal(tieneDireccion("Salta 360"), true);
  assert.equal(tieneDireccion("José Ingenieros 239. La casa del fondo"), true);
});

import { costoUso } from "./ia-gasto";
test("gasto IA: Sonnet con caché leído es barato; Opus cuesta el doble", () => {
  const u = { input_tokens: 3000, output_tokens: 200, cache_read_input_tokens: 20000 };
  assert.equal(+costoUso("claude-sonnet-5-5", u).toFixed(4), 0.012);
  assert.equal(+costoUso("claude-opus-5-5", u).toFixed(4), 0.024);
});

// 8/12 (calidad): sin IA el primer mensaje del Trío iba sin la foto (Elena, Guadi, Silvia, Roxii, Gringa, Elizabeth, Mauricio, Norma).
import { fotoComboSinIA } from "./galeria";
test("sin IA: la foto del Trío va primero, una sola vez por charla", () => {
  const base = { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)", precioTexto: "$ 24.000", faltantes: [] };
  const f = fotoComboSinIA({ ...base, historial: [{ de: "yo", texto: "Hola. ¿Puedo obtener más información sobre esto?" }] });
  assert.ok(f);
  assert.match(f!.url, /^\/img\/galeria\/.+\.jpg$/);
  assert.equal(f!.pie, "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg): $ 24.000");
  const ya = fotoComboSinIA({ ...base, historial: [{ de: "acopio", texto: "[Foto] Trío de frutos secos: mix con cajú, dátiles y pasas · $24.000" }] });
  assert.equal(ya, null);
  assert.equal(fotoComboSinIA({ ...base, slug: "no-existe", historial: [] }), null);
});
