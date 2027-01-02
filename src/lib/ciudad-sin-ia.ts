// 28/12 (Santiago: «necesitamos que el bot venda igual pero sin la API… que se sienta como un supermercado»).
// Hoy la IA estuvo sin crédito desde las 14:44 y el bot contestó 176 veces «En un rato te escribimos»: en la muestra,
// 20 de 24 eran la respuesta a «¿De qué ciudad sos?» o «¿de dónde son / hacen envíos?». Esa respuesta no necesita IA:
// con la ciudad se sabe si lo llevamos nosotros (y cuánto sale el envío) o si va por Vía Cargo con pago antes.
// Puro: se prueba sin base.
import { textoEnvioCorreo } from "./costo-correo";
import { ciudadDeAfuera, cpEscrito, provinciaDeCp } from "./ciudades-afuera";
import { zonaDeLugar } from "./envio-zona";
import { envioCordobaPara } from "./cordoba-viaje";
import { PRECIO_CHAT } from "./precio-chat";

const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,;:!¡¿?()\/]/g, " ").replace(/\s+/g, " ").trim().replace(/\bc a b a\b/g, "caba"); // 29/12 (Cristina): «C.A.B.A»

const OTRA_PROVINCIA: [RegExp, string][] = [
  [/\b(bs ?as|buenos aires|caba|capital federal|gba|conurbano|la plata|mar del plata|pilar|moron|ituzaingo|quilmes|lanus|tigre)\b/, "Buenos Aires"],
  [/\b(santa fe|rosario|rafaela|san lorenzo)\b/, "Santa Fe"],
  [/\b(mendoza|san rafael|godoy cruz|malargue|general alvear)\b/, "Mendoza"],
  [/\b(san luis|villa mercedes|merlo)\b/, "San Luis"],
  [/\b(san juan)\b/, "San Juan"],
  [/\b(la rioja|chilecito)\b/, "La Rioja"],
  [/\b(catamarca|belen|fiambala)\b/, "Catamarca"],
  [/\b(tucuman)\b/, "Tucumán"],
  [/\b(salta)\b/, "Salta"],
  [/\b(jujuy)\b/, "Jujuy"],
  [/\b(santiago del estero)\b/, "Santiago del Estero"],
  [/\b(chaco|resistencia)\b/, "Chaco"],
  [/\b(corrientes)\b/, "Corrientes"],
  [/\b(misiones|posadas)\b/, "Misiones"],
  [/\b(formosa)\b/, "Formosa"],
  [/\b(entre rios|parana|concordia)\b/, "Entre Ríos"],
  [/\b(la pampa|santa rosa)\b/, "La Pampa"],
  [/\b(neuquen|nqn|plottier|zapala|cutral co|centenario|villa la angostura|san martin de los andes)\b/, "Neuquén"],
  [/\b(rio negro|bariloche|cipolletti|general roca|viedma)\b/, "Río Negro"],
  [/\b(chubut|esquel|trelew|comodoro|puerto madryn)\b/, "Chubut"],
  [/\b(santa cruz|rio gallegos|calafate)\b/, "Santa Cruz"],
  [/\b(tierra del fuego|ushuaia|rio grande)\b/, "Tierra del Fuego"],
];

const INTERIOR_LEJOS = /\b(capilla del monte|la cumbre|los cocos|san esteban|san marcos sierras?|san francisco|villa general belgrano|santa rosa de calamuchita|mina clavero|nono|(villa )?cura brochero|embalse|almafuerte|hernando|rio primero|general deheza|general cabrera|villa del totoral|villa de soto|jovita|oliva|tancacha|berrotaran|balnearia|brinkmann|las perdices|simbolar|las pe[nñ]as|villa tulumba|san jose de la dormida|quilino|san francisco del chanar|sebastian elcano|(norte|sur|este|oeste) (cordobes|de cordoba)|interior (cordobes|de cordoba))\b/;

export type CiudadSinIA = { tipo: "propia" | "capital"; envio: number } | { tipo: "correo"; provincia: string } | null;

/** De dónde es, según lo que escribió. null si no se entiende (sigue el camino de siempre). */
export function ciudadDicha(texto: string, envioPropia: (lugar: string) => number): CiudadSinIA {
  const t = limpio(texto);
  if (!t || t.length > 90) return null;
  // «Santa Cruz del Lago» y «Santa Rosa de Calamuchita» son de Córdoba: la zona propia y Córdoba mandan si se nombran.
  const cordoba = /\b(cordoba|cba|cordoba capital|cba capital|cba cptal|cordoba cptal)\b/.test(t);
  const otra = OTRA_PROVINCIA.find(([re]) => re.test(t));
  // «La Rioja. Capital», «Catamarca capital»: la capital es de esa provincia, no Córdoba.
  if (otra && !cordoba && !/\b(carlos paz|santa cruz del lago|calamuchita)\b/.test(t)) return { tipo: "correo", provincia: otra[1] };
  // 29/12 (Carlos, Río Cuarto): el interior de Córdoba lejos de la capital va por transporte, no en el reparto. Con número es una calle.
  if (!/\d/.test(t) && /\b(rio cuarto|villa maria|bell ville|marcos juarez|villa dolores|rio tercero|arroyito|oncativo|cruz del eje|dean funes|laboulaye|la carlota|villa del rosario|las varillas|morteros|huinca renanco|corral de bustos|leones|vicuna mackenna)\b/.test(t)) return { tipo: "correo", provincia: "Córdoba" };
  const sinRelleno = t.replace(/\b(hola|buenas|buen dia|soy|somos|de|del|la|el|vivo|estoy|en|yo|provincia|pcia|ciudad|capital federal|gracias|desde|aca|aqui)\b/g, " ").replace(/\s+/g, " ").trim();
  // 29/12 (Walter): «Soy del norte cordobés, en Simbolar pasando Las Peñas» quedaba esperando.
  if (!/\d/.test(t) && /\b(norte|sur|este|oeste|interior) (cordobes|de (la provincia de )?cordoba)\b/.test(t) && !/\b(zona|barrio|capital)\b/.test(t)) return { tipo: "correo", provincia: "Córdoba" };
  // 2/1/2027 (Viví): «Soy de Salsipuedes Córdoba capital» se cotizó como Capital ($ 5.000) y el envío ahí es de $ 15.000.
  if (!/\d/.test(t) && !/\b(barrio|bo|calle|av|avenida|parque)\b/.test(t) && envioCordobaPara(t) > envioCordobaPara("cordoba capital")) return { tipo: "capital", envio: envioCordobaPara(t) };
  if (/^(cordoba|cba)( capital| cptal| ciudad)?$/.test(sinRelleno) || /\b(cordoba|cba) (capital|cptal|ciudad)\b|\bcapital\b.*\b(cordoba|cba)\b/.test(t)) return { tipo: "capital", envio: envioCordobaPara("cordoba capital") };
  const z = zonaDeLugar(t);
  if (z?.tipo === "propia") return { tipo: "propia", envio: envioPropia(t) };
  if (z?.tipo === "capital") return { tipo: "capital", envio: envioCordobaPara(t) };
  if (z?.tipo === "correo") return { tipo: "correo", provincia: /cordoba|córdoba/i.test(z.provincia) ? "Córdoba" : z.provincia };
  // 29/12 (Pedro, Capilla del Monte): más localidades del interior que quedaban sin respuesta. Las que están a mano
  // (Cosquín, La Falda, Huerta Grande, Valle Hermoso, Río Segundo, Monte Cristo) no van acá: el envío lo decide una persona.
  if (!/\d/.test(t) && INTERIOR_LEJOS.test(t)) return { tipo: "correo", provincia: "Córdoba" };
  // 1/1/2027: «Monte Grande», «soy de la ciudad de Perico», «4600 código postal», «Soi de savedra capital».
  const porCp = cpEscrito(texto);
  const provincia = porCp ? provinciaDeCp(porCp) : /\d/.test(t) ? null : ciudadDeAfuera(t);
  return provincia ? { tipo: "correo", provincia } : null;
}

/** ¿Le acabamos de preguntar la ciudad (o de ofrecer el Trío con el link)? */
export function esperaCiudad(historial: { de: string; texto: string }[], texto = ""): boolean {
  // 29/12 (Dani): «Hola soy de Río Tercero» como primer mensaje: ya dijo la ciudad, no hace falta habérsela preguntado.
  if (!historial.some((h) => h.de === "acopio") && /^(hola |buenas |buen dia |buenas tardes |buenas noches )*(yo )?(soy|somos|vivo|estoy) (de|en) /.test(limpio(texto))) return true;
  return historial.slice(-6).some((h) => h.de === "acopio" && /de que (barrio|ciudad|localidad|provincia)( o (barrio|ciudad|localidad|provincia))? sos|carrito\?p=c-/i.test(h.texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
}

// 29/12 (Alejandro): pidió nueces, castañas y miel por kilo, recibió la lista por kilo, dijo «Córdoba ciudad» y el bot le
// cotizó el Trío y le pidió la dirección. El Trío vale solo si es lo último que se le ofreció (no después de la lista por kilo).
const ofrecioTrio = (historial: { de: string; texto: string }[]) => {
  const ult = historial.slice(-8).filter((h) => h.de === "acopio");
  const iTrio = ult.map((h) => /c-trio-de-frutos-secos|\bTr[ií]o\b/.test(h.texto) && !/precios por kilo/i.test(h.texto)).lastIndexOf(true);
  const iKilo = ult.map((h) => /precios por kilo|lista de precios/i.test(h.texto)).lastIndexOf(true);
  return iTrio >= 0 && iTrio > iKilo;
};

/**
 * 29/12 (Ana, Berisso, AS-00416): «Soy de berisso provincia de Buenos Aires calle 29 y 165 número 4106… pago en efectivo al
 * recibir» creó un pedido al recibir. Si el texto nombra otra provincia o una ciudad de afuera, no hay reparto ni pago al recibir.
 * «Santa Fe 450», «Entre Ríos 85», «Rosario de Santa Fe 450», «Av. La Rioja»: son calles, no provincias.
 */
export function nombraOtraProvincia(texto: string): string | null {
  const t = limpio(texto);
  if (!t) return null;
  if (/\b(carlos paz|cordoba|cba)\b/.test(t) && !/\bprovincia de (?!cordoba)|\bpcia\.? (de )?(?!cordoba)/.test(t)) return null;
  for (const [re, provincia] of OTRA_PROVINCIA) {
    const g = new RegExp(re.source, "g");
    for (let m = g.exec(t); m; m = g.exec(t)) {
      const antes = t.slice(0, m.index);
      const despues = t.slice(m.index + m[0].length);
      if (/^\s*\d/.test(despues)) continue; // «Santa Fe 450»
      if (/\b(calle|av|avda|avenida|bv|bulevar|boulevard|pasaje|pje|esquina|esq|y)\s*$/.test(antes)) continue; // «Av. La Rioja», «Colón y Tucumán»
      if (m[0] === "rosario" && /^\s+de santa fe\b/.test(despues)) continue; // la calle Rosario de Santa Fe
      return provincia;
    }
  }
  return null;
}

/**
 * La respuesta sin IA cuando el cliente dice de dónde es. Un solo mensaje, con el total y la pregunta siguiente.
 * Fuera de Córdoba: Vía Cargo con pago antes, dicho de entrada (28/12, Santiago: «si es de otro lado, paga antes sí o sí»).
 */
export function textoCiudadSinIA(c: {
  texto: string;
  historial: { de: string; texto: string }[];
  nombre: string | null;
  envioPropia: (lugar: string) => number;
  pesos: (n: number) => string;
}): string | null {
  if (!esperaCiudad(c.historial, c.texto)) return null;
  // 28/12: el botón «Otra ciudad» del primer mensaje. Se dice cómo se manda y se pregunta cuál, una sola vez.
  if (/^\s*otra (ciudad|localidad|provincia)\s*$/i.test(c.texto)) {
    // 2/1/2027 (Kary): ya había dicho «soy de Villa María» y, al tocar el botón, se le volvía a preguntar.
    const dijo = c.historial.slice(-6).filter((h) => h.de === "yo" && !/otra (ciudad|localidad|provincia)/i.test(h.texto)).reverse().map((h) => ({ t: h.texto, z: ciudadDicha(h.texto.replace(/,?\s*(hacen|tienen|mandan)\b.*$/is, ""), c.envioPropia) })).find((x) => x.z?.tipo === "correo");
    if (dijo) {
      const p = dijo.z as { tipo: "correo"; provincia: string };
      return `Entonces te lo mandamos por Correo Argentino o Vía Cargo: el Trío sale ${c.pesos(PRECIO_CHAT["trio-de-frutos-secos"] ?? 0)} y el envío va a tu cargo, ${textoEnvioCorreo(p.provincia)}. Se paga por transferencia antes de despachar. ¿Te lo preparo?`;
    }
    return "Al resto del país lo mandamos por Vía Cargo o Correo Argentino: se paga por transferencia antes de despachar y el envío va a tu cargo.\n¿De qué ciudad y provincia sos?";
  }
  // 1/1 (Daniel): «En qué parte de Córdoba están» pregunta por nosotros; se le contestaba como si él fuera del interior.
  if (/\b(que|cual) (parte|lugar|zona|barrio|lado)\b.*\b(estan|son|quedan?|se encuentran|es)\b/.test(limpio(c.texto))) return null;
  // 29/12 (Ana María, Rosario): «A Carlos Paz voy en febrero» no es decir dónde está: se le pidió la dirección como si viviera ahí.
  if (/\bvoy (en|el|para|a fin|recien)\b|\b(en|para) (enero|febrero|marzo|abril)\b|\bel mes que viene\b/.test(limpio(c.texto))) return null;
  // 2/1/2027 (Teresa): «yo compro en Chilecito», con la dirección de Córdoba ya pedida, se tomó como que vive ahí.
  if (/\b(compro|compraba|compre|venden|conseguia|consigo|traigo|traia) (siempre )?(en|de|desde)\b/.test(limpio(c.texto)) && !/\b(soy|vivo|estoy)\b/.test(limpio(c.texto))) return null;
  // 2/1/2027 (Marcos): «cuando esté en Córdoba te escribo, estoy de vacaciones» recibió además el precio por Vía Cargo.
  if (/\bcuando (este|vuelva|vaya|regrese|llegue) (a|en|de|por)\b|\bde vacaciones\b.*\b(te )?(escribo|aviso|hablo)\b/.test(limpio(c.texto))) return null;
  // 1/1/2027: «5000» después de «¿De qué ciudad sos?» es el código postal.
  const cp = /^\s*(?:cp\s*)?(\d{4})\s*$/i.exec(c.texto)?.[1];
  const delCp = cp ? (Number(cp) >= 5000 && Number(cp) <= 5023 ? "Córdoba Capital" : cp === "5152" ? "Carlos Paz" : `código postal ${cp}`) : null;
  const z = ciudadDicha(delCp ?? c.texto, c.envioPropia);
  // 29/12 (Gra Esmeralda, celular de Buenos Aires): «A no soy de capital». Puede ser cualquiera de las dos: se pregunta.
  if (!z && !/\d/.test(c.texto) && /\b(de|en|a) (la )?capital$|^capital$/.test(limpio(c.texto))) return "¿De cuál Capital sos: Córdoba Capital o Capital Federal?";
  if (!z) return null;
  // 2/1/2027 (Cristina): «la oferta de los tres Kilos para llevar en Carlos Paz» recibió «¿Qué querés llevar?».
  const trio = ofrecioTrio(c.historial) || /\btrio\b|\b(3|tres) ?(kilos?|kg)\b/.test(limpio(c.texto)) ? (PRECIO_CHAT["trio-de-frutos-secos"] ?? 0) : 0;
  const hola = c.nombre ? `${c.nombre}, ` : "";
  if (z.tipo === "correo") {
    return [
      // 28/12 (Santiago): también despachamos por Correo Argentino; el envío, siempre a cargo del cliente (Irene, Olta: «Vía Cargo no llega acá»).
      `${hola ? `¡Genial, ${c.nombre}!` : "¡Genial!"} ${z.provincia === "Córdoba" ? "Al interior de Córdoba" : `A ${z.provincia}`} te lo mandamos por Vía Cargo o Correo Argentino${trio ? `: el Trío sale ${c.pesos(trio)}` : ""}. Se paga por transferencia antes de despachar y el envío va a tu cargo: ${textoEnvioCorreo(z.provincia)}.`,
      `Si estás de vacaciones por Córdoba o Carlos Paz, te lo llevamos a donde te alojás y lo pagás cuando te llega. ¿Cómo preferís?`,
    ].join("\n");
  }
  if (!trio) return `${hola ? `¡Genial, ${c.nombre}!` : "¡Genial!"} Ahí te lo llevamos nosotros: el envío son ${c.pesos(z.envio)} y lo pagás cuando te llega. ¿Qué querés llevar?`;
  return `${hola ? `¡Genial, ${c.nombre}!` : "¡Genial!"} Ahí te lo llevamos nosotros. Son ${c.pesos(trio)} + ${c.pesos(z.envio)} de envío = ${c.pesos(trio + z.envio)}, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?`;
}
