// Kit Regalo de Navidad por WhatsApp, con botones e imágenes y sin modelo (Santiago, 3/12 a la noche, con la campaña
// ya publicada: «el chat quiero que sea más con botones e imágenes, no tanto texto… atentos a no tener errores y ser
// prácticos con la gente»).
//
// El camino entero son cuatro toques: llega del anuncio → foto del kit y «¿a dónde te lo llevamos?» → presupuesto en
// imagen con el total y el día → «Lo quiero» → pasa la dirección y queda el pedido creado (AS-…) con su recibo.
// Los precios, el envío y el día salen de acá, nunca del modelo. Lo que se sale del camino (una duda escrita, otra
// provincia) lo sigue el vendedor, que conoce el kit (vendedor.ts, KIT REGALO DE NAVIDAD).

import { KIT_REGALO, PRODUCTOS_PUNTO, guiaReventaKit } from "./punto-acopio";
import { ENVIO_CORDOBA_AL_RECIBIR } from "./cordoba-viaje";
import { SIN_REPARTO } from "./salida-reparto";
import { cargoVecinaPorLugar } from "./envios/vecinas";
import { zonaDeLugar } from "./envio-zona";
import { fechaLarga } from "./presupuesto-imagen";
import { urlComprobanteSync } from "./presupuesto-firma";
import { pesos } from "./precios";
import { urlSitio } from "./sitio";
import type { Saliente } from "./whatsapp-interactivo";

export const ID_KIT = "kit|";
export const CODIGO_KIT = "KIT-REGALO";
export const ENVIO_KIT_VCP = 5000;
/** Lo que pesa armado: 10 kg de mercadería, la balanza y el packaging. */
export const PESO_KIT_G = 12000;

export type ZonaKit = "vcp" | "cba";
export type EstadoKit = { zona: ZonaKit; caja: boolean };

const AR_MS = 3 * 3_600_000;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const sinAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const LUGAR_KIT: Record<ZonaKit, string> = { vcp: "Villa Carlos Paz", cba: "Córdoba Capital" };

// ---------- Estado: va en el campo «pedido» de la charla, como el carrito ----------

export const guardadoKit = (e: EstadoKit) => `kit:${e.zona}:${e.caja ? 1 : 0}`;

export function leerGuardadoKit(g: string | null | undefined): EstadoKit | null {
  const m = /^kit:(vcp|cba):([01])$/.exec(g ?? "");
  return m ? { zona: m[1] as ZonaKit, caja: m[2] === "1" } : null;
}

// ---------- Qué tocó ----------

export type ToqueKit =
  | { paso: "zona"; zona: ZonaKit | "otra"; lugar?: string }
  | { paso: "quiero"; zona: ZonaKit; caja: boolean }
  | { paso: "trae"; zona: ZonaKit | null }
  | null;

export function leerToqueKit(id: string | null | undefined): ToqueKit {
  if (!id?.startsWith(ID_KIT)) return null;
  const [, paso, a, b] = id.split("|");
  if (paso === "zona" && (a === "vcp" || a === "cba" || a === "otra")) return { paso, zona: a };
  if (paso === "zona" && a === "cosquin") return { paso, zona: "vcp", lugar: "Cosquín" };
  if (paso === "quiero" && (a === "vcp" || a === "cba")) return { paso, zona: a, caja: b === "1" };
  if (paso === "trae") return { paso, zona: a === "vcp" || a === "cba" ? a : null };
  return null;
}

// ---------- Cuándo arranca ----------

/** El mensaje nombra el kit: el texto que deja escrito el anuncio, el de la portada («#kit-regalo») o lo que escriba. */
export function nombraElKit(texto: string): boolean {
  const t = sinAcento(texto);
  return /#kit-regalo|\bkit\s+(de\s+)?(regalo|navid)|\bkit\b.*\b99(\.|\s)?000|\bregal\w*\s+(su|tu|un)\s+(primer\s+)?negocio/.test(t);
}

/** El anuncio por el que llegó es el del kit. */
export function anuncioDelKit(a: { titulo?: string | null; texto?: string | null } | null | undefined): boolean {
  const t = sinAcento(`${a?.titulo ?? ""} ${a?.texto ?? ""}`);
  return /kit regalo|regal\w* (su|un) (primer )?negocio|se paga solo|otra remera/.test(t);
}

/** Frase fija de la presentación: con ella en la charla, el kit ya se mostró y no se vuelve a presentar. */
export const MARCA_PRESENTACION = "¿A dónde te lo llevamos?";

/**
 * ¿Hay que presentar el kit ahora? Cuando lo nombra o llega por su anuncio, y todavía no se lo presentamos en esta
 * charla. Si ya se presentó, lo que escriba lo sigue el vendedor (o los botones).
 */
export function tocaPresentarKit(c: { texto: string; anuncio?: { titulo?: string | null; texto?: string | null } | null; historial: { de: string; texto: string }[] }): boolean {
  if (c.historial.some((h) => h.de !== "yo" && h.texto.includes(MARCA_PRESENTACION))) return false;
  if (nombraElKit(c.texto)) return true;
  // 5/12 (Santiago: «el lunes salimos fuerte con el kit a todos los clientes»): contestó la promo de la semana del kit
  // («Sí, quiero» o cualquier cosa que no sea un no): foto, precio y «¿A dónde te lo llevamos?».
  const ultimoNuestro = [...c.historial].reverse().find((h) => h.de !== "yo")?.texto ?? "";
  // 2/1/2027 (Alfredo): tenía la promo del kit del 11/12, llegó por el anuncio del Trío, pidió «el Trío de 3 kilos» y recibió el kit de $ 99.000.
  if (/^\[Promo semanal\]/.test(ultimoNuestro) && /kit regalo/i.test(ultimoNuestro)) {
    return !/\b(ahora no|no gracias|no, gracias|no me manden|no quiero|no me interesa)\b/i.test(sinAcento(c.texto)) && !/^\s*no\b/i.test(c.texto) && !nombraOtroProducto(c.texto);
  }
  // Del anuncio del kit con cualquier primer mensaje («info», «precio», «hola»). 15/12: si nombra otro producto
  // («quiero el trío»), no se le contesta el kit: lo atiende el vendedor con lo que pidió.
  return anuncioDelKit(c.anuncio) && !c.historial.some((h) => h.de !== "yo") && !nombraOtroProducto(c.texto);
}

/** El cliente nombra un producto que no es el kit (15/12: el primer mensaje del anuncio contesta lo que pidió). Puro. */
/** 15/12: quien ya compró el Kit pregunta cómo venderlo, a cuánto, cómo publicarlo o fraccionarlo. */
export function preguntaReventaKit(texto: string | null | undefined): boolean {
  const t = sinAcento(texto ?? "");
  return /a cuanto (lo |los |las |la )?(vend|cobr|pong)|como (lo |los |las |la )?(vend|public|promocion|ofrec|fraccion|arm)|precios? de venta|que (le )?(ofrezco|ofrecer)|armar (los |el )?precios?|vender mas|fraccion|cuanto (le )?cobro|como hago para vender|como publico/.test(t);
}

export const MARCA_GUIA_REVENTA = "Precios que te sugerimos:";

/** La respuesta a esa pregunta: solo lo que trae el Kit, en bolsas de 500 g y 1 kg, y cómo publicarlo. Nunca el costo. */
export function planGuiaReventaKit(historial: { de: string; texto: string }[]): string {
  const ya = historial.some((h) => h.de === "acopio" && h.texto.includes(MARCA_GUIA_REVENTA));
  const publicar = "Para publicarlo: sacale una foto con buena luz a las bolsas cerradas con el moño y subila a tu estado de WhatsApp, a Facebook y a tus grupos. Ofrecelo como regalo para las fiestas. Cuando se te termine, reponé en nuestro WhatsApp: ahí tenés el supermercado con todo.";
  if (ya) return `${publicar}\n\nSi querés, te ayudamos a armar la publicación.`;
  const g = guiaReventaKit();
  return [
    `¡Te paso cómo venderlo! Tu Kit trae ${g.trae}.`,
    "",
    MARCA_GUIA_REVENTA,
    ...g.precios.map((p) => `• ${p}`),
    `Vendiendo todo juntás unos $${g.total.toLocaleString("es-AR")} y la balanza te queda.`,
    "",
    publicar,
  ].join("\n");
}

export function nombraOtroProducto(texto: string): boolean {
  const t = sinAcento(texto);
  if (/\bkit\b/.test(t)) return false;
  return /\btrio\b|\bpan dulce\b|\bcombo\b|\blista de precios\b|\b(por|el) kilo\b|\bmix\b|\bgranola\b|\bdatiles\b/.test(t);
}

/**
 * 15/12 (revisión de chats: el primer mensaje del anuncio ignoraba lo que escribió el cliente). Si en el primer
 * mensaje ya dice a dónde va («soy de Tanti», «a Córdoba capital», «estoy en Rosario») o pregunta qué trae, se le
 * contesta eso de entrada, sin volver a preguntarle la ciudad. null: la presentación de siempre. Puro.
 */
export function primerMensajeKit(texto: string): { zona: ZonaKit | "otra" } | { trae: true } | null {
  if (texto.length > 160) return null;
  const t = sinAcento(texto);
  if (/\bque (trae|viene|incluye|tiene|contiene)\b|\bque hay (en|adentro)\b/.test(t)) return { trae: true };
  const z = zonaKitDeTexto(texto);
  return z ? { zona: z } : null;
}

// ---------- Cuentas y fechas ----------

/** `lugar`: la localidad que nombró (o la dirección). En las vecinas con cargo (Tanti, Bialet…) el envío es el de ahí. */
export function cuentasKitChat(e: EstadoKit, lugar = "") {
  const subtotal = KIT_REGALO.precio + (e.caja ? KIT_REGALO.extraCaja : 0);
  const envio = e.zona === "vcp" ? (esPunillaNorte(lugar) ? ENVIO_KIT_PUNILLA_NORTE : esCosquin(lugar) ? ENVIO_KIT_COSQUIN : Math.max(ENVIO_KIT_VCP, cargoVecinaPorLugar(lugar))) : ENVIO_CORDOBA_AL_RECIBIR;
  const mercaderia = Object.entries(KIT_REGALO.kilos).reduce((s, [c, kg]) => s + (PRODUCTOS_PUNTO.find((p) => p.codigo === c)?.costoNuestro ?? 0) * kg, 0);
  const costo = Math.round(mercaderia + KIT_REGALO.balanza.costo + KIT_REGALO.packagingCosto + (e.caja ? KIT_REGALO.cajaCosto : 0));
  return { subtotal, envio, total: subtotal + envio, costo };
}

/** Hasta esta hora (Argentina) el kit confirmado sale el mismo día. */
export const CORTE_KIT_HOY = 13;

/**
 * El día que llega. 4/12 (Santiago, por Lidia, que se enredó entre martes y miércoles): «el kit lo llevo yo: si es a
 * Córdoba lo prometemos el mismo día o el día siguiente. Los viajes de martes y viernes son para los pedidos de Acopio».
 * El kit no espera ningún viaje: confirmado antes de las 13 llega hoy a la tarde; después, mañana (sin domingos ni
 * feriados sin reparto). Vale igual para Carlos Paz, que sale en el reparto de las 16.
 */
/**
 * Días sin lugar para más kits (Santiago, 4/12 a la tarde: el sábado 5 va el de María; «si hay otro pedido, lo pasamos
 * para el lunes»). Un pedido nuevo que caería ahí pasa al día siguiente con lugar.
 */
export const KIT_DIAS_COMPLETOS = new Set<string>(["2026-12-05"]);

/**
 * 8/12 (Nina, AS-00246): dijo «sería para la semana que viene» y eligió «Lunes», y el presupuesto del kit le dijo
 * «mañana miércoles». El día que eligió el cliente manda: devuelve cuántos días faltan (o null si no eligió).
 */
export function diaElegidoKit(historial: { de: string; texto: string }[], ahoraMs = Date.now()): number | null {
  const suyos = historial.filter((h) => h.de === "yo").slice(-8).map((h) => h.texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
  const semanaQueViene = suyos.some((t) => /semana que viene|proxima semana|la otra semana/.test(t));
  const NOMBRES = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
  for (let i = suyos.length - 1; i >= 0; i--) {
    const m = /\b(lunes|martes|miercoles|jueves|viernes|sabado)\b/.exec(suyos[i]);
    if (!m) continue;
    const objetivo = NOMBRES.indexOf(m[1]);
    const hoy = new Date(ahoraMs - AR_MS).getUTCDay();
    let salto = (objetivo - hoy + 7) % 7 || 7;
    const hastaLunes = (1 - hoy + 7) % 7 || 7;
    if (semanaQueViene && salto < hastaLunes) salto += 7;
    return salto;
  }
  return null;
}

export function entregaKit(zona: ZonaKit, ahoraMs = Date.now(), elegido: number | null = null): { corta: string; frase: string; hoy: boolean } {
  const local = new Date(ahoraMs - AR_MS);
  let salto = local.getUTCHours() < CORTE_KIT_HOY ? 0 : 1;
  if (elegido !== null && elegido > salto) salto = elegido;
  const dia = () => new Date(ahoraMs - AR_MS + salto * 86_400_000);
  const clave = () => dia().toISOString().slice(0, 10);
  while (dia().getUTCDay() === 0 || SIN_REPARTO.has(clave()) || KIT_DIAS_COMPLETOS.has(clave())) salto++;
  const d = dia();
  const f = `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
  const cuando = salto === 0 ? `hoy ${f}` : salto === 1 ? `mañana ${f}` : `el ${f}`;
  const hora = zona === "vcp" ? "desde el mediodía" : "a la tarde";
  return { corta: `${f.charAt(0).toUpperCase()}${f.slice(1)}, ${zona === "vcp" ? "desde el mediodía" : "a la tarde"}`, frase: `${cuando} ${hora}`, hoy: salto === 0 };
}

/**
 * 5/12 (Santiago, por Pochi: el bot le cerró el kit con $10.000 de envío y después «se corrigió» a correo y perdió la
 * venta): a Cosquín el kit va en reparto propio, $13.000 de envío desde el 8/12 (antes $10.000), y se paga al recibir. Lo demás a Cosquín sigue
 * por correo, cotizado solo.
 */
export const ENVIO_KIT_COSQUIN = 13_000;
/** 27/12 (Santiago, Carolina AS-00389, Huerta Grande): más allá de Cosquín, el kit va a $15.000 de envío. */
export const ENVIO_KIT_PUNILLA_NORTE = 15_000;
export function esPunillaNorte(texto: string): boolean {
  return /\b(huerta grande|valle hermoso|la falda|villa giardino|la cumbre|casa grande|san esteban|capilla del monte|los cocos)\b/i.test(texto.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}
export const esCosquin = (t: string) => /\bcosquin\b/.test(sinAcento(t ?? ""));

const VECINAS = ["Cosquín", "Tanti", "Cuesta Blanca", "Parque Siquiman", "Icho Cruz", "Bialet Massé", "Mayu Sumaj", "Tala Huasi", "Cabalango"];
const nombreVecina = (lugar: string) => VECINAS.find((v) => sinAcento(lugar).includes(sinAcento(v).replace(" masse", ""))) ?? null;

/** Escribió de dónde es en vez de tocar el botón: «soy de Carlos Paz», «Córdoba capital», «de Rosario». */
export function zonaKitDeTexto(texto: string): ZonaKit | "otra" | null {
  if (esCosquin(texto)) return "vcp";
  const z = zonaDeLugar(texto, null);
  if (!z) return /\b(otra ciudad|otra provincia|otro lado|por correo|via cargo|del interior)\b/.test(sinAcento(texto)) ? "otra" : null;
  return z.tipo === "propia" ? "vcp" : z.tipo === "capital" ? "cba" : "otra";
}

/** La zona y la localidad que ya le cotizamos en la charla («Envío a Tanti: $5.000»), para no volver a preguntar. */
export function zonaKitDelHistorial(historial: { de: string; texto: string }[]): { zona: ZonaKit; lugar: string } | null {
  for (const h of [...historial].reverse()) {
    if (h.de === "yo" || !/Kit Regalo/.test(h.texto)) continue;
    const m = /Env[ií]o a ([^:\n]+):/.exec(h.texto);
    if (m) return { zona: /c[oó]rdoba/i.test(m[1]) ? "cba" : "vcp", lugar: m[1].trim() };
  }
  return null;
}

/**
 * El último mensaje nuestro cotiza otra cosa (un carrito, el Trío, el Kit Pan Dulce) y no el Kit Regalo. Mari (10/12)
 * pidió el Kit Pan Dulce, escribió «Córdoba capital» sobre los botones de zona del carrito y le llegó el presupuesto
 * del Kit Regalo ($109.900).
 */
export function hablaDeOtroProducto(texto: string): boolean {
  if (/Kit Regalo/i.test(texto ?? "")) return false;
  return /Total: \$|•[^\n]*\$|\bTr[ií]o\b|Pan [Dd]ulce/.test(texto ?? "");
}

/** Botones de zona solos, para cuando dijo que lo quiere y todavía no sabemos a dónde va. */
export function planPreguntaZonaKit(): Saliente[] {
  return [{ tipo: "botones", cuerpo: `¡Dale! 🎁 ${MARCA_PRESENTACION}`, botones: botonesZona }];
}

/** «Lo quiero», «sí, dale», «quiero el kit»: dice que lo lleva. */
export function quiereElKit(texto: string): boolean {
  const t = sinAcento(texto).trim();
  if (t.length > 45 || /\?|\b(duda|pero|pregunta|consulta|no)\b/.test(t)) return false;
  // Una despedida («Okey gracias. Excelente día») no es un sí: le pegábamos «¿A dónde te lo llevamos?» (Lili, 4/12).
  const loPide = /\blo quiero\b|\bquiero (el|un|ese) kit\b|\b(me )?lo llevo\b/.test(t);
  if (!loPide && /\b(gracias|excelente|saludos|chau|bendicion\w*|buen(a|o)s? (dia|tarde|noche)s?)\b/.test(t)) return false;
  return /\blo quiero\b|\bquiero (el|un|ese) kit\b|\b(me )?lo llevo\b|\bcerremoslo\b|\bagendalo\b|\breservalo\b|\bseparalo\b|^(si|dale|listo|ok|okey|bueno|de una)\b/.test(t);
}

const nombreItem = (caja: boolean) => `Kit Regalo de Navidad · 10 kg + balanza${caja ? " · en caja de regalo" : ""}`;

// ---------- Lo que se manda ----------

const botonesZona = [
  { id: `${ID_KIT}zona|vcp`, titulo: "Carlos Paz y zona" },
  { id: `${ID_KIT}zona|cba`, titulo: "Córdoba Capital" },
  { id: `${ID_KIT}zona|otra`, titulo: "Otra ciudad" },
];

export const fotoKit = (): Saliente => ({ tipo: "imagen", url: `${urlSitio()}/img/kit/kit-regalo-navidad.jpg?v=3`, pie: `Kit Regalo · ${pesos(KIT_REGALO.precio)}` });

/**
 * Primer mensaje: la foto del kit y una sola pregunta, con sus tres botones. Contesta de entrada las dos preguntas
 * que más llegan del anuncio (4/12: «¿qué trae?» y «¿de dónde son?»): antes respondía el mismo pitch a todos, el botón
 * «¿Qué trae?» aparecía recién después de elegir la zona y 20 de 29 charlas quedaron en este mensaje.
 */
export function planPresentaKit(nombre: string | null, texto = "", ahoraMs = Date.now()): Saliente[] {
  void ahoraMs;
  const t = sinAcento(texto);
  // 14/12 (revisión de 300 chats, Santiago: «los clientes te mandan un texto chiquito y nosotros un texto gigante»):
  // el primer mensaje eran 6 líneas que daban por hecho Córdoba Capital, y le llegaban igual a ~85 personas de otras
  // provincias (Celia de Frías, Claudia de Cutral Có, María de Bs. As.). Ahora son dos líneas: qué es y el precio, y
  // la pregunta de dónde es. El total con envío sale cuando toca su zona (planPresupuestoKit). Lo que trae, en la foto.
  const cba = cuentasKitChat({ zona: "cba", caja: false }, "");
  const preguntaDonde = /\b(donde|domicili\w*|direccion|ubicad\w*|de que (ciudad|lugar))\b/.test(t);
  const cuerpo = [
    `🎁 ¡Hola${nombre ? `, ${nombre}` : ""}! ${preguntaDonde ? "Estamos en Villa Carlos Paz, Córdoba. " : ""}El Kit Regalo (10 kg de frutos secos + balanza) sale ${pesos(KIT_REGALO.precio)} más el envío; a Córdoba Capital queda ${pesos(cba.total)} y lo pagás al recibir.`,
    `${MARCA_PRESENTACION} Así te digo el envío y el día.`,
  ].join("\n");
  return [{ tipo: "imagen", url: `${urlSitio()}/img/kit/kit-regalo-navidad.jpg?v=3`, pie: `Kit Regalo · ${pesos(KIT_REGALO.precio)} + envío` }, { tipo: "botones", cuerpo, botones: [botonesZona[1], botonesZona[0], botonesZona[2]] }];
}

/** Lo que trae, en una línea (la lista larga está en planTraeKit). */
export const CONTENIDO_CORTO = "4 kg de mix de frutos secos, 2 kg de maní, 2 kg de pasas, 1,5 kg de granola, ½ kg de nuez, balanza con bowl, 30 bolsas con precintos y moño con tarjeta";

/** Eligió la zona: presupuesto en imagen y el total con el día, a un toque de cerrarlo. */
export function planPresupuestoKit(zona: ZonaKit, ahoraMs = Date.now(), lugar = "", elegido: number | null = null): Saliente[] {
  const c = cuentasKitChat({ zona, caja: false }, lugar);
  const vecina = zona === "vcp" && c.envio > ENVIO_KIT_VCP ? nombreVecina(lugar) : null;
  const e = entregaKit(zona, ahoraMs, elegido);
  const url = urlComprobanteSync({
    t: "p",
    fecha: fechaLarga(ahoraMs),
    items: [[nombreItem(false), pesos(c.subtotal)]],
    envio: pesos(c.envio),
    total: pesos(c.total),
    entrega: e.corta,
    pago: "Al recibir, efectivo o transferencia",
  });
  const cuerpo = [
    `Kit Regalo: ${pesos(c.subtotal)}`,
    `Envío a ${vecina ?? (zona === "vcp" ? "Carlos Paz" : "Córdoba")}: ${pesos(c.envio)}`,
    `Total: ${pesos(c.total)}`,
    "",
    `Te lo llevamos ${e.frase} y lo pagás cuando te llega 🙌`,
  ].join("\n");
  return [
    ...(url ? [{ tipo: "imagen" as const, url, pie: `Tu presupuesto: ${pesos(c.total)}` }] : []),
    {
      tipo: "botones",
      cuerpo,
      botones: [
        { id: `${ID_KIT}quiero|${zona}|0`, titulo: "Lo quiero 🎁" },
        { id: `${ID_KIT}quiero|${zona}|1`, titulo: `Con caja +${pesos(KIT_REGALO.extraCaja)}` },
        { id: `${ID_KIT}trae|${zona}`, titulo: "¿Qué trae?" },
      ],
    },
  ];
}

/** «¿Qué trae?»: la lista entera, corta, y de vuelta a un toque de cerrar (o de decir la zona). */
export function planTraeKit(zona: ZonaKit | null): Saliente[] {
  const cuerpo = [
    "El Kit Regalo trae:",
    "• 4 kg de mix de frutos secos",
    "• 2 kg de maní tostado",
    "• 2 kg de pasas de uva",
    "• 1,5 kg de granola",
    "• ½ kg de nuez mariposa",
    "• Balanza de cocina con bowl",
    "• 30 bolsas y 30 precintos",
    "• Moño, tarjeta y bolsas rojas de regalo (o caja, +$5.000)",
    "",
    "Vendiéndolo se recupera lo pagado y la balanza queda.",
  ].join("\n");
  return [
    {
      tipo: "botones",
      cuerpo,
      botones: zona
        ? [
            { id: `${ID_KIT}quiero|${zona}|0`, titulo: "Lo quiero 🎁" },
            { id: `${ID_KIT}quiero|${zona}|1`, titulo: `Con caja +${pesos(KIT_REGALO.extraCaja)}` },
          ]
        : botonesZona,
    },
  ];
}

/**
 * Escribió una provincia de lejos («Jujuy», «soy de corrientes»): ya sabemos que va por correo. Córdoba no cuenta
 * (un pueblo de Córdoba que no reconocemos puede ser reparto propio).
 */
export function provinciaCorreoKit(texto: string): string | null {
  if (esCosquin(texto)) return null;
  const z = zonaDeLugar(texto, null);
  return z?.tipo === "correo" && !/^c[oó]rdoba$/i.test(z.provincia) ? z.provincia : null;
}

/**
 * Otra ciudad: la verdad del envío de entrada, y dos salidas a un toque (las atiende el vendedor).
 * 10/12 (Ino, Jujuy; 🤣, Corrientes): si ya dijo la provincia, no se le habla de Cosquín ni se le vuelve a preguntar
 * «¿De dónde sos?»: se le dice el correo a su provincia.
 */
export function planOtraCiudadKit(provincia: string | null = null, envioCorreo: number | null = null): Saliente[] {
  // 14/12 (revisión de chats): el monto fijo «unos $37.000» chocaba con lo que cotizaba la tabla del correo ($36.500,
  // $53.500 a Villa Traful) en el mismo chat. Si hay cotización de su provincia va esa; si no, ningún número inventado.
  // 15/12 (Santiago): va por Vía Cargo y el envío lo paga el cliente al retirarlo: no se le dice ningún monto de envío.
  void envioCorreo;
  if (provincia) {
    return [
      {
        tipo: "botones",
        cuerpo: `A ${provincia} el Kit Regalo ($ 99.000) te lo mandamos por Vía Cargo o Correo Argentino: el Kit se paga antes de despachar y el envío va a tu cargo.\n\nSi preferís algo más liviano, el Trío de 3 kg viaja mucho más barato. ¿Cuál preferís?`,
        botones: [
          { id: "op|Quiero el Kit Regalo por correo, soy de otra ciudad", titulo: "Kit por Vía Cargo" },
          { id: "op|Quiero ver el Trío de frutos secos", titulo: "Ver el Trío 3 kg" },
        ],
      },
    ];
  }
  // 14/12 (revisión de chats, ~20 casos: Río Negro, Catamarca, Misiones, Corrientes, Salta…): tocaban «Otra ciudad» y
  // les llegaba «A Cosquín te lo llevamos nosotros». Ahora solo se le pide la ciudad; la marca de la presentación
  // hace que la ciudad que escribe se cotice sola (zonaKitDeTexto / provinciaCorreoKit).
  return [{ tipo: "texto", texto: `Dale. ${MARCA_PRESENTACION} Escribime tu ciudad y te digo el envío exacto.` }];
}

/**
 * Pasó la dirección con el presupuesto a la vista, sin decir que lo quiere (Javier, 4/12: «estoy en Alto Alberdi,
 * Duarte Quirós 3800», y después «no, yo te aviso»). Una dirección no es un sí: se le confirma a dónde y cuándo iría,
 * y el pedido se crea recién cuando toca «Lo quiero».
 */
export function planConfirmaDireccionKit(zona: ZonaKit, direccion: string, lugar = "", ahoraMs = Date.now(), elegido: number | null = null): Saliente[] {
  const c = cuentasKitChat({ zona, caja: false }, `${lugar} ${direccion}`);
  return [
    {
      tipo: "botones",
      cuerpo: `Te lo llevamos ${entregaKit(zona, ahoraMs, elegido).frase} a ${direccion.slice(0, 100)}: ${pesos(c.total)} con envío, y lo pagás cuando te llega.\n\n¿Te lo dejo agendado?`,
      botones: [
        { id: `${ID_KIT}quiero|${zona}|0`, titulo: "Lo quiero 🎁" },
        { id: `${ID_KIT}quiero|${zona}|1`, titulo: `Con caja +${pesos(KIT_REGALO.extraCaja)}` },
        { id: "op|Tengo una duda", titulo: "Tengo una duda" },
      ],
    },
  ];
}

/** Tocó «Lo quiero»: una sola cosa por pedir. */
export function textoPideDireccionKit(e: EstadoKit, lugar = ""): string {
  const c = cuentasKitChat(e, lugar);
  return `¡Genial! 🎁 Kit Regalo${e.caja ? " en caja de regalo" : ""}: ${pesos(c.total)} con envío.\n\nPasame en un mensaje nombre y apellido, calle y número y barrio, y queda agendado.`;
}

/** Con el pedido creado: el recibo en imagen y la confirmación. */
export function planConfirmaKit(p: { numero: string; nombre: string | null; direccion: string; estado: EstadoKit; total: number; envio: number; elegido?: number | null }, ahoraMs = Date.now()): Saliente[] {
  const e = entregaKit(p.estado.zona, ahoraMs, p.elegido ?? null);
  const url = urlComprobanteSync({
    t: "r",
    nro: p.numero,
    para: p.nombre ?? undefined,
    fecha: fechaLarga(ahoraMs),
    items: [[nombreItem(p.estado.caja), pesos(p.total - p.envio)]],
    envio: pesos(p.envio),
    total: pesos(p.total),
    entrega: e.corta,
    pago: "Al recibir, efectivo o transferencia",
  });
  return [
    ...(url ? [{ tipo: "imagen" as const, url, pie: `Tu pedido ${p.numero}` }] : []),
    {
      tipo: "texto",
      texto: `¡Listo${p.nombre ? `, ${p.nombre}` : ""}! Tu Kit Regalo es el pedido ${p.numero}: ${pesos(p.total)} con envío. Te llega ${e.frase} a ${p.direccion.slice(0, 120)} y lo pagás ahí, en efectivo o transferencia 🙌\n\nSi querés la tarjeta con un nombre, decime para quién es.`,
    },
  ];
}

/** Lo que el equipo ve en el pedido para armarlo. */
export function notasKit(e: EstadoKit, ahoraMs = Date.now(), elegido: number | null = null): string {
  const kilos = Object.entries(KIT_REGALO.kilos)
    .map(([c, kg]) => `${String(kg).replace(".", ",")} kg ${PRODUCTOS_PUNTO.find((p) => p.codigo === c)?.nombre ?? c}`)
    .join(" · ");
  // 4/12 (Santiago): cómo se arma, igual para todos los kits. La mercadería va en bolsas grandes 30×40 con precinto, una
  // por producto (el mix en dos de 2 kg); aparte, las 30 vacías para que fraccione. Sin caja, el kit se entrega en 3
  // bolsas rojas; con caja (+$5.000), en la caja.
  const entrega = e.caja ? "CAJA de regalo con moño y tarjeta" : "3 BOLSAS ROJAS con moño y tarjeta";
  return `Venta por WhatsApp · KIT REGALO${e.caja ? " EN CAJA" : ""} · armar: ${kilos} · mercadería en bolsas 30×40 con precinto, una por producto (mix en 2 de 2 kg), etiquetadas · balanza Ultracomb con bowl · aparte con gomita: 20 bolsas de 500 g (20×30) + 10 de 1 kg (30×40) + 30 precintos · entrega: ${entrega} · ${entregaKit(e.zona, ahoraMs, elegido).corta}`;
}
