// Un test por cada error de la revisión de 300 chats del 14/12 (/mnt/project-files/acopio/errores-bot-chats-2026-12-14.md).
// Santiago, 14/12 (por voz): «¿cómo va a arreglar el sistema si no revisaste mensaje por mensaje?».
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planOtraCiudadKit, planPresentaKit, MARCA_PRESENTACION } from "./kit-chat";
import { planWhatsapp, planTrae, preguntaLaCiudad } from "./whatsapp-interactivo";
import { esReclamo, juntarListaConRespuesta, sinMediaSiReclama } from "./espejo";
import { planListaDePrecios } from "./lista-precios";

const prompt = readFileSync(new URL("./vendedor.ts", import.meta.url), "utf8");
const tarjetaTrio = { href: "/combos/trio-de-frutos-secos", nombre: "Trío de frutos secos", detalle: "3 kg", precio: "$24.000", foto: "https://www.acopiosaludable.com/img/trio.jpg" };

test("1. Primer mensaje largo que da por hecho Córdoba (~85 chats): dos líneas y pregunta a dónde", () => {
  const b = planPresentaKit(null, "Hola, quiero más info del kit").find((s) => s.tipo === "botones");
  assert.ok(b && b.tipo === "botones");
  assert.equal(b.cuerpo.split("\n").length, 2);
  assert.doesNotMatch(b.cuerpo, /con envío a tu casa en Córdoba/);
  assert.ok(b.cuerpo.includes(MARCA_PRESENTACION));
  assert.deepEqual(b.botones.map((x) => x.titulo), ["Córdoba Capital", "Carlos Paz y zona", "Otra ciudad"]);
});

test("3a. Un solo «Lo quiero 🛒» debajo de «¿Es para Córdoba Capital?» (Eva, Vivi, Rossana…): van los botones de la ciudad", () => {
  for (const texto of ["El Trío trae 1 kg de mix, 1 de dátiles y 1 de pasas: $24.000. ¿Es para Córdoba Capital?", "Son 3 kilos por $24.000. ¿De qué ciudad sos?"]) {
    assert.ok(preguntaLaCiudad(texto), texto);
    const s = planWhatsapp({ texto, fichas: [tarjetaTrio] }, null);
    const b = s.find((x) => x.tipo === "botones");
    assert.ok(b && b.tipo === "botones", texto);
    assert.deepEqual(b.botones.map((x) => x.titulo), ["Carlos Paz y zona", "Córdoba Capital", "Otra ciudad"]);
    assert.ok(b.botones.every((x) => x.id.startsWith("op|") && x.titulo.length <= 20));
  }
  // Si pide cerrar, sigue «Lo quiero».
  const cierre = planWhatsapp({ texto: "Son 3 kilos por $24.000 con envío. ¿Te lo dejo listo?", fichas: [tarjetaTrio] }, null).find((x) => x.tipo === "botones");
  assert.ok(cierre && cierre.tipo === "botones" && cierre.botones.length === 1 && /Lo quiero/.test(cierre.botones[0].titulo));
  // «¿Lo querés así o a tu gusto?»: un botón para cada respuesta.
  const trae = planTrae({ slug: "trio-de-frutos-secos", nombre: "Trío", precio: "$24.000", argumento: "", renglones: ["1 kg de mix"] })[0];
  assert.ok(trae.tipo === "botones" && trae.botones.length === 2);
});

test("3b. Video del mix ante un reclamo (Luis Carlos, AS-00280): sin fotos ni videos", () => {
  const salientes = [
    { tipo: "video" as const, url: "https://x/mix.mp4" },
    { tipo: "texto" as const, texto: "Perdón, ya lo veo con el reparto." },
  ];
  assert.ok(esReclamo("qué pasó que no trajeron el pedido"));
  assert.ok(esReclamo("Sigo esperando mi pedido"));
  assert.ok(!esReclamo("quiero el mix con pasas"));
  assert.deepEqual(sinMediaSiReclama(salientes, "qué pasó que no trajeron el pedido").map((x) => x.tipo), ["texto"]);
  assert.equal(sinMediaSiReclama(salientes, "precio del mix?").length, 2);
});

test("3c. Cuatro mensajes juntos ante «pasame la lista» (Guillermo y otros): quedan tres, con el link adentro", () => {
  const respuesta = [{ tipo: "botones" as const, cuerpo: "Decime qué te gustó y te lo armo. ¿De qué ciudad sos?", botones: [{ id: "op|Carlos Paz", titulo: "Carlos Paz" }] }];
  const salida = juntarListaConRespuesta(planListaDePrecios(), respuesta);
  assert.equal(salida.length, 3);
  assert.deepEqual(salida.map((x) => x.tipo), ["imagen", "imagen", "botones"]);
  const b = salida[2];
  assert.ok(b.tipo === "botones" && /\/catalogo/.test(b.cuerpo) && b.cuerpo.length <= 1024);
});

test("4. Datos que se contradicen: sin «granola en lugar de dátiles» fijo y el envío del kit sale de la tabla", () => {
  assert.doesNotMatch(prompt, /como está\.",/); // la frase ya no va siempre
  assert.match(prompt, /faltaHoy\("Dátiles"\) \? " La granola en lugar de los dátiles/);
  assert.doesNotMatch(prompt, /el envío sale unos \$37\.000/);
  assert.match(prompt, /el Kit Regalo 12/);
  // 15/12: fuera de la zona va por Vía Cargo a cargo del cliente, sin monto de envío.
  assert.doesNotMatch(JSON.stringify(planOtraCiudadKit("Formosa", 36500)), /36\.500|37\.000/);
});

test("5. Se olvida la ciudad: «Otra ciudad» ya no contesta «A Cosquín te lo llevamos» y el prompt pide no volver a preguntarla", () => {
  const txt = JSON.stringify(planOtraCiudadKit());
  assert.doesNotMatch(txt, /Cosqu[ií]n/);
  assert.doesNotMatch(JSON.stringify(planOtraCiudadKit("Río Negro", 40000)), /Cosqu[ií]n|De dónde sos/);
  assert.match(prompt, /SU CIUDAD Y UN SOLO ENVÍO/);
});
