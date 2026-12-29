// 28/12 (Santiago: «necesitamos que el bot venda igual pero sin la API… que se sienta como un supermercado»).
// Hoy la IA estuvo sin crédito desde las 14:44 y el bot contestó 176 veces «En un rato te escribimos»: en la muestra,
// 20 de 24 eran la respuesta a «¿De qué ciudad sos?» o «¿de dónde son / hacen envíos?». Esa respuesta no necesita IA:
// con la ciudad se sabe si lo llevamos nosotros (y cuánto sale el envío) o si va por Vía Cargo con pago antes.
// Puro: se prueba sin base.
import { zonaDeLugar } from "./envio-zona";
import { envioCordobaPara } from "./cordoba-viaje";
import { PRECIO_CHAT } from "./precio-chat";

const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,;:!¡¿?()]/g, " ").replace(/\s+/g, " ").trim();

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
  [/\b(neuquen|villa la angostura|san martin de los andes)\b/, "Neuquén"],
  [/\b(rio negro|bariloche|cipolletti|general roca|viedma)\b/, "Río Negro"],
  [/\b(chubut|esquel|trelew|comodoro|puerto madryn)\b/, "Chubut"],
  [/\b(santa cruz|rio gallegos|calafate)\b/, "Santa Cruz"],
  [/\b(tierra del fuego|ushuaia|rio grande)\b/, "Tierra del Fuego"],
];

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
  const sinRelleno = t.replace(/\b(hola|buenas|buen dia|soy|somos|de|del|la|el|vivo|estoy|en|yo|provincia|pcia|ciudad|capital federal|gracias|desde|aca|aqui)\b/g, " ").replace(/\s+/g, " ").trim();
  if (/^(cordoba|cba)( capital| cptal| ciudad)?$/.test(sinRelleno) || /\b(cordoba|cba) (capital|cptal|ciudad)\b|\bcapital\b.*\b(cordoba|cba)\b/.test(t)) return { tipo: "capital", envio: envioCordobaPara("cordoba capital") };
  const z = zonaDeLugar(t);
  if (z?.tipo === "propia") return { tipo: "propia", envio: envioPropia(t) };
  if (z?.tipo === "capital") return { tipo: "capital", envio: envioCordobaPara(t) };
  if (z?.tipo === "correo") return /cordoba/i.test(z.provincia) ? null : { tipo: "correo", provincia: z.provincia };
  return null;
}

/** ¿Le acabamos de preguntar la ciudad (o de ofrecer el Trío con el link)? */
export function esperaCiudad(historial: { de: string; texto: string }[]): boolean {
  return historial.slice(-6).some((h) => h.de === "acopio" && /de que (ciudad|localidad|provincia) sos|carrito\?p=c-/i.test(h.texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
}

const ofrecioTrio = (historial: { de: string; texto: string }[]) => historial.slice(-8).some((h) => h.de === "acopio" && /c-trio-de-frutos-secos|\bTr[ií]o\b/.test(h.texto));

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
  if (!esperaCiudad(c.historial)) return null;
  // 28/12: el botón «Otra ciudad» del primer mensaje. Se dice cómo se manda y se pregunta cuál, una sola vez.
  if (/^\s*otra (ciudad|localidad|provincia)\s*$/i.test(c.texto)) {
    return "Al resto del país lo mandamos por Vía Cargo o Correo Argentino: se paga por transferencia antes de despachar y el envío va a tu cargo.\n¿De qué ciudad y provincia sos?";
  }
  const z = ciudadDicha(c.texto, c.envioPropia);
  if (!z) return null;
  const trio = ofrecioTrio(c.historial) ? (PRECIO_CHAT["trio-de-frutos-secos"] ?? 0) : 0;
  const hola = c.nombre ? `${c.nombre}, ` : "";
  if (z.tipo === "correo") {
    return [
      // 28/12 (Santiago): también despachamos por Correo Argentino; el envío, siempre a cargo del cliente (Irene, Olta: «Vía Cargo no llega acá»).
      `${hola ? `¡Genial, ${c.nombre}!` : "¡Genial!"} A ${z.provincia} te lo mandamos por Vía Cargo o Correo Argentino${trio ? `: el Trío sale ${c.pesos(trio)}` : ""}. Se paga por transferencia antes de despachar y el envío va a tu cargo.`,
      `Si estás de vacaciones por Córdoba o Carlos Paz, te lo llevamos a donde te alojás y lo pagás cuando te llega. ¿Cómo preferís?`,
    ].join("\n");
  }
  const total = trio ? ` Son ${c.pesos(trio)} + ${c.pesos(z.envio)} de envío = ${c.pesos(trio + z.envio)}` : ` El envío son ${c.pesos(z.envio)}`;
  return `${hola ? `¡Genial, ${c.nombre}!` : "¡Genial!"} Ahí te lo llevamos nosotros.${total}, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?`;
}
