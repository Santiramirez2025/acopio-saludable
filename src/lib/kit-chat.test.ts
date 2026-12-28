import { test } from "node:test";
import assert from "node:assert/strict";
import { anuncioDelKit, cuentasKitChat, entregaKit, guardadoKit, leerGuardadoKit, leerToqueKit, nombraElKit, notasKit, planOtraCiudadKit, provinciaCorreoKit, hablaDeOtroProducto, planPresentaKit, planPresupuestoKit, planTraeKit, textoPideDireccionKit, tocaPresentarKit, MARCA_PRESENTACION, quiereElKit, zonaKitDeTexto, zonaKitDelHistorial, planPreguntaZonaKit, CONTENIDO_CORTO } from "./kit-chat";
import { cuerpoGraph, type Saliente } from "./whatsapp-interactivo";
import { KIT_REGALO } from "./punto-acopio";

const ms = (iso: string) => new Date(iso).getTime();

test("kit: reconoce el mensaje del anuncio, el de la portada y lo que escribe la gente", () => {
  for (const t of ["Hola, quiero el Kit Regalo de Navidad", "Hola, quiero el Kit Regalo de Navidad ($ 99.000). ¿Cómo lo pido? #kit-regalo", "info del kit de navidad", "el kit regalo cuanto sale", "quiero regalarle su primer negocio"]) assert.ok(nombraElKit(t), t);
  for (const t of ["Hola", "quiero el trío", "kit semanal", "precio de las almendras", "Kit por correo"]) assert.ok(!nombraElKit(t), t);
});

test("kit: los tres anuncios de la campaña se reconocen", () => {
  assert.ok(anuncioDelKit({ titulo: "Kit Regalo: 10 kg + balanza · $99.000" }));
  assert.ok(anuncioDelKit({ titulo: "El regalo que se paga solo · $99.000" }));
  assert.ok(anuncioDelKit({ titulo: "Regalá un negocio · Kit $99.000" }));
  assert.ok(anuncioDelKit({ titulo: null, texto: "🎄 ¿Otra remera para Navidad? Este año regalá algo que le sirva." }));
  assert.ok(!anuncioDelKit({ titulo: "3 kilos por $24.000" }));
  assert.ok(!anuncioDelKit(null));
});

test("kit: se presenta una sola vez", () => {
  const anuncio = { titulo: "El regalo que se paga solo · $99.000" };
  assert.ok(tocaPresentarKit({ texto: "Hola, quiero el Kit Regalo de Navidad", historial: [] }));
  assert.ok(tocaPresentarKit({ texto: "info", anuncio, historial: [] }));
  // Cliente de antes que llega por el anuncio con «hola»: lo sigue el vendedor.
  assert.ok(!tocaPresentarKit({ texto: "hola", anuncio, historial: [{ de: "acopio", texto: "Tu pedido AS-00100" }] }));
  // …pero si nombra el kit, se le presenta.
  assert.ok(tocaPresentarKit({ texto: "quiero el kit regalo", anuncio, historial: [{ de: "acopio", texto: "Tu pedido AS-00100" }] }));
  // Ya presentado: no se repite aunque lo vuelva a nombrar.
  assert.ok(!tocaPresentarKit({ texto: "el kit regalo trae nuez?", anuncio, historial: [{ de: "acopio", texto: `🎄 ¡Hola! … ${MARCA_PRESENTACION}` }] }));
});

test("kit: botones y estado van y vuelven", () => {
  assert.deepEqual(leerToqueKit("kit|zona|vcp"), { paso: "zona", zona: "vcp" });
  assert.deepEqual(leerToqueKit("kit|zona|otra"), { paso: "zona", zona: "otra" });
  assert.deepEqual(leerToqueKit("kit|quiero|cba|1"), { paso: "quiero", zona: "cba", caja: true });
  assert.deepEqual(leerToqueKit("kit|quiero|vcp|0"), { paso: "quiero", zona: "vcp", caja: false });
  assert.deepEqual(leerToqueKit("kit|trae|vcp"), { paso: "trae", zona: "vcp" });
  assert.equal(leerToqueKit("quiero|c|trio"), null);
  assert.equal(leerToqueKit("kit|quiero|otra|0"), null);
  assert.deepEqual(leerGuardadoKit(guardadoKit({ zona: "cba", caja: true })), { zona: "cba", caja: true });
  assert.equal(leerGuardadoKit("/carrito?p=c-trio*1"), null);
  assert.equal(leerGuardadoKit("orden:12"), null);
});

test("kit: las cuentas no pierden plata", () => {
  const vcp = cuentasKitChat({ zona: "vcp", caja: false });
  assert.deepEqual([vcp.subtotal, vcp.envio, vcp.total], [99000, 5000, 104000]);
  const cba = cuentasKitChat({ zona: "cba", caja: true });
  assert.deepEqual([cba.subtotal, cba.envio, cba.total], [104000, 5000, 109000]);
  assert.ok(vcp.costo > 65000 && vcp.costo < 80000, String(vcp.costo));
  assert.ok(vcp.subtotal - vcp.costo > 20000);
  assert.ok(cba.costo - vcp.costo < 5000); // la caja deja margen
});

test("kit: llega el mismo día o al siguiente, también a Córdoba (4/12)", () => {
  // Viernes 4/12 a las 10:20 → hoy.
  assert.match(entregaKit("cba", ms("2026-12-04T13:20:00Z")).frase, /^hoy viernes 4\/12 a la tarde$/);
  assert.match(entregaKit("vcp", ms("2026-12-04T13:20:00Z")).frase, /^hoy viernes 4\/12 desde el mediodía$/);
  // Viernes a las 15 → mañana sábado (el viernes 11, con el sábado libre).
  assert.match(entregaKit("cba", ms("2026-12-11T18:00:00Z")).frase, /^mañana sábado 12\/12 a la tarde$/);
  // El sábado 5/12 está completo (4/12): un kit nuevo del viernes a la tarde pasa al lunes 7.
  assert.match(entregaKit("cba", ms("2026-12-04T18:00:00Z")).frase, /^el lunes 7\/12 a la tarde$/);
  // Sábado a las 15 → domingo no hay → lunes.
  assert.match(entregaKit("cba", ms("2026-12-05T18:00:00Z")).frase, /^el lunes 7\/12 a la tarde$/);
  // Domingo a la mañana → lunes.
  assert.match(entregaKit("vcp", ms("2026-12-06T13:00:00Z")).frase, /^mañana lunes 7\/12 desde el mediodía$/);
  // Jueves a las 23:30 → mañana viernes.
  assert.match(entregaKit("cba", ms("2026-12-04T02:30:00Z")).frase, /^mañana viernes 4\/12/);
  // Nunca nombra el viaje de martes y viernes.
  assert.ok(!/viaje/i.test(JSON.stringify(planPresupuestoKit("cba", ms("2026-12-04T18:00:00Z")))));
});

test("kit: todo lo que sale respeta los topes de WhatsApp", () => {
  const todos: Saliente[] = [...planPresentaKit("Ana María"), ...planPresupuestoKit("vcp"), ...planPresupuestoKit("cba"), ...planTraeKit("vcp"), ...planTraeKit(null), ...planOtraCiudadKit()];
  for (const s of todos) {
    if (s.tipo !== "botones") continue;
    assert.ok(s.cuerpo.length <= 1024);
    assert.ok(s.botones.length >= 1 && s.botones.length <= 3);
    for (const b of s.botones) {
      assert.ok(b.titulo.length <= 20, `${b.titulo} (${b.titulo.length})`);
      assert.ok(b.id.length <= 200);
    }
    assert.equal(new Set(s.botones.map((b) => b.id)).size, s.botones.length);
    assert.ok(cuerpoGraph(s, "5493541000000"));
  }
});

test("kit: el presupuesto dice el total y el día; nunca un nombre propio ni proveedor", () => {
  const b = planPresupuestoKit("vcp", ms("2026-12-04T02:30:00Z")).find((s) => s.tipo === "botones");
  assert.ok(b && b.tipo === "botones");
  assert.match(b.cuerpo, /Total: \$\s?104\.000/);
  assert.match(b.cuerpo, /mañana viernes 4\/12 desde el mediodía/);
  const todo = [...planPresentaKit(null), ...planPresupuestoKit("cba"), ...planTraeKit(null), ...planOtraCiudadKit()].map((s) => JSON.stringify(s)).join(" ") + textoPideDireccionKit({ zona: "cba", caja: true }) + notasKit({ zona: "vcp", caja: false });
  assert.ok(!/santiago|granja|marcilli|nico\b/i.test(todo));
  assert.match(textoPideDireccionKit({ zona: "cba", caja: true }), /109\.000/);
});

test("kit: si escribe la zona en vez de tocar el botón, se entiende igual", () => {
  assert.equal(zonaKitDeTexto("soy de carlos paz"), "vcp");
  assert.equal(zonaKitDeTexto("Tanti"), "vcp");
  assert.equal(zonaKitDeTexto("Córdoba capital"), "cba");
  assert.equal(zonaKitDeTexto("soy de Rosario, Santa Fe"), "otra");
  assert.equal(zonaKitDeTexto("otra ciudad"), "otra");
  assert.equal(zonaKitDeTexto("cuanto pesa?"), null);
  // Vecina con cargo: el presupuesto dice su envío y su nombre.
  const b = planPresupuestoKit("vcp", Date.now(), "soy de Tanti").find((s) => s.tipo === "botones");
  assert.ok(b && b.tipo === "botones");
  assert.match(b.cuerpo, /Envío a Tanti: \$\s?10\.000/);
  assert.match(b.cuerpo, /Total: \$\s?109\.000/);
  assert.equal(cuentasKitChat({ zona: "vcp", caja: false }, "Los Aromos 12, Bialet Massé").envio, 10000);
  assert.equal(cuentasKitChat({ zona: "cba", caja: false }, "Tanti").envio, 5000);
});

test("kit: la zona ya cotizada se lee de la charla", () => {
  const h = [
    { de: "acopio", texto: "🎄 ¡Hola! El Kit Regalo trae… ¿A dónde te lo llevamos?\n[Botones: Carlos Paz y zona · Córdoba Capital · Otra ciudad]" },
    { de: "yo", texto: "Córdoba Capital" },
    { de: "acopio", texto: "[Foto] Tu presupuesto: $108.000" },
    { de: "acopio", texto: "Kit Regalo: $99.000\nEnvío a Córdoba: $9.000\nTotal: $108.000\n\nLo armamos…\n[Botones: Lo quiero 🎁 · Con caja +$5.000 · ¿Qué trae?]" },
  ];
  assert.deepEqual(zonaKitDelHistorial(h), { zona: "cba", lugar: "Córdoba" });
  assert.equal(zonaKitDelHistorial(h.slice(0, 2)), null);
  assert.deepEqual(zonaKitDelHistorial([{ de: "acopio", texto: "Kit Regalo: $99.000\nEnvío a Tanti: $5.000" }]), { zona: "vcp", lugar: "Tanti" });
  // Un envío de otra charla (el Trío) no cuenta.
  assert.equal(zonaKitDelHistorial([{ de: "acopio", texto: "Envío a Córdoba Capital: $6.000" }]), null);
});

test("kit: «lo quiero» escrito cuenta; una duda no", () => {
  for (const t of ["Lo quiero", "lo quiero 🎁", "Sí", "dale", "si lo quiero con caja", "Sí, cerrémoslo", "quiero el kit"]) assert.ok(quiereElKit(t), t);
  for (const t of ["si pero tengo una duda", "¿trae almendras?", "no gracias", "cuanto sale el envio a tanti", "lo quiero pero mas adelante, ahora no"]) assert.ok(!quiereElKit(t), t);
  const z = planPreguntaZonaKit()[0];
  assert.ok(z.tipo === "botones" && z.cuerpo.includes(MARCA_PRESENTACION) && z.botones.length === 3);
});

test("kit: el primer mensaje son dos líneas, sin dar por hecho Córdoba (revisión de chats 14/12, ~85 de otras provincias)", () => {
  const cuerpo = (texto: string) => {
    const b = planPresentaKit("Lucy", texto).find((s) => s.tipo === "botones");
    assert.ok(b && b.tipo === "botones");
    return b.cuerpo;
  };
  const base = cuerpo("Hola, quiero el Kit Regalo de Navidad");
  assert.equal(base.split("\n").length, 2, base);
  assert.match(base, /\$\s?99\.000 más el envío/);
  assert.match(base, /a Córdoba Capital queda \$\s?104\.000/);
  assert.doesNotMatch(base, /con envío a tu casa en Córdoba/);
  assert.ok(base.includes(MARCA_PRESENTACION));
  assert.ok(base.split(/\s+/).length <= 45, base);
  assert.ok(!/santiago|granja|marcilli/i.test(base));
  // La foto no dice «con envío a Córdoba».
  const foto = planPresentaKit("Lucy", "hola")[0];
  assert.ok(foto.tipo === "imagen" && !/Córdoba/.test(foto.pie ?? ""));
  // Pregunta dónde están: la respuesta va primero.
  assert.match(cuerpo("Hola ,adónde están domiciliados ?"), /^🎄 ¡Hola, Lucy! Estamos en Villa Carlos Paz/);
  assert.match(cuerpo("De dónde son???"), /Estamos en Villa Carlos Paz/);
  // Los kilos de la línea corta son los del kit (10 kg).
  const kg = [...CONTENIDO_CORTO.matchAll(/([\d,½]+) kg/g)].map((m) => (m[1] === "½" ? 0.5 : Number(m[1].replace(",", "."))));
  assert.equal(kg.reduce((a, b) => a + b, 0), Object.values(KIT_REGALO.kilos).reduce((a, b) => a + b, 0));
});

test("kit: una despedida no es un sí", () => {
  for (const t of ["Okey gracias. Excelente día.", "ok gracias", "dale, gracias!", "Listo, buenas noches"]) assert.ok(!quiereElKit(t), t);
  for (const t of ["lo quiero, gracias", "dale lo quiero"]) assert.ok(quiereElKit(t), t);
});

test("kit: Cosquín va en reparto propio a $13.000 (5/12, Pochi; 8/12 sube)", () => {
  assert.equal(zonaKitDeTexto("Calle cordoba 1428 Alto Mieres cosquin"), "vcp");
  assert.equal(cuentasKitChat({ zona: "vcp", caja: false }, "Cosquín").envio, 13000);
  assert.equal(cuentasKitChat({ zona: "vcp", caja: false }, "Cosquín").total, 112000);
  assert.deepEqual(leerToqueKit("kit|zona|cosquin"), { paso: "zona", zona: "vcp", lugar: "Cosquín" });
  const b = planPresupuestoKit("vcp", Date.now(), "Cosquín").find((x) => x.tipo === "botones");
  assert.ok(b && b.tipo === "botones" && /Envío a Cosquín: \$\s?13\.000/.test(b.cuerpo) && /112\.000/.test(b.cuerpo));
  assert.deepEqual(zonaKitDelHistorial([{ de: "acopio", texto: "Kit Regalo: $99.000\nEnvío a Cosquín: $10.000" }]), { zona: "vcp", lugar: "Cosquín" });
  // 14/12 (revisión de chats): «Otra ciudad» ya no habla de Cosquín; pide la ciudad (ver el test de abajo).
});

test("8/12 (Nina): «la semana que viene» + «Lunes» → el lunes 14/12, no mañana", async () => {
  const { diaElegidoKit, entregaKit } = await import("./kit-chat");
  const ahora = new Date("2026-12-09T00:23:00Z").getTime(); // martes 8/12 21:23 AR
  const h = [
    { de: "yo", texto: "Sería para la semana q viene" },
    { de: "acopio", texto: "¿Qué día de la semana que viene te viene bien?" },
    { de: "yo", texto: "Lunes" },
  ];
  const d = diaElegidoKit(h, ahora);
  assert.equal(d, 6);
  assert.match(entregaKit("cba", ahora, d).frase, /lunes 14\/12/);
  assert.equal(diaElegidoKit([{ de: "yo", texto: "Córdoba Capital" }], ahora), null);
  assert.match(entregaKit("cba", ahora, null).frase, /mañana miércoles 9\/12/);
});

test("Kit, otra ciudad con la provincia dicha (Ino, Jujuy; 🤣, Corrientes 10/12): correo a su provincia, sin Cosquín", () => {
  assert.equal(provinciaCorreoKit("Jujuy"), "Jujuy");
  assert.equal(provinciaCorreoKit("Soy de corrientes"), "Corrientes");
  assert.equal(provinciaCorreoKit("Calle cordoba 1428 Alto Mieres cosquin"), null);
  assert.equal(provinciaCorreoKit("otra ciudad"), null);
  const txt = JSON.stringify(planOtraCiudadKit(provinciaCorreoKit("Jujuy")));
  assert.match(txt, /A Jujuy el Kit Regalo .* por Vía Cargo/);
  assert.match(txt, /el envío lo abonás vos al retirarlo/);
  assert.doesNotMatch(txt, /Cosqu[ií]n|De dónde sos/);
});

test("Kit, tocó «Otra ciudad» (revisión de chats 14/12: Río Negro, Catamarca, Misiones… recibían «A Cosquín te lo llevamos»)", () => {
  const o = planOtraCiudadKit();
  assert.equal(o.length, 1);
  assert.ok(o[0].tipo === "texto");
  const txt = JSON.stringify(o);
  assert.doesNotMatch(txt, /Cosqu[ií]n|37\.000/);
  // Lleva la marca: la ciudad que escriba se cotiza sola.
  assert.ok(o[0].tipo === "texto" && o[0].texto.includes(MARCA_PRESENTACION));
});

test("Kit fuera de la zona: Vía Cargo con el envío a cargo del cliente, sin ningún monto de envío (Santiago, 15/12)", () => {
  for (const envio of [36500, null]) {
    const o = planOtraCiudadKit("Misiones", envio);
    const t = o[0].tipo === "botones" ? o[0].cuerpo + o[0].botones.map((b) => b.titulo).join(" ") : "";
    assert.match(t, /Vía Cargo/);
    assert.match(t, /el envío lo abonás vos al retirarlo/);
    assert.doesNotMatch(t, /3[67]\.[05]00|correo/);
  }
});

test("Kit: los botones de zona de un carrito de otra cosa no disparan el presupuesto del Kit Regalo (Mari, 10/12)", () => {
  assert.equal(hablaDeOtroProducto("Dale, ya te dejé el Kit Pan Dulce ($22.000) para sumar.\n\n• Pan dulce casero · pasas y dátiles — $ 22.000\nTotal: $ 46.000\n[Botones: Carlos Paz y zona · Córdoba Capital · Otra ciudad]"), true);
  assert.equal(hablaDeOtroProducto("El Trío trae 1 kg de mix… ¿De qué ciudad sos? [Botones: Carlos Paz y zona · Córdoba Capital · Otra ciudad]"), true);
  assert.equal(hablaDeOtroProducto("🎄 El Kit Regalo ($ 99.000) trae… ¿A dónde te lo llevamos? [Botones: Carlos Paz y zona · Córdoba Capital · Otra ciudad]"), false);
  assert.equal(hablaDeOtroProducto("Dale. ¿De qué ciudad sos? [Botones: Carlos Paz y zona · Córdoba Capital · Otra ciudad]"), false);
});
