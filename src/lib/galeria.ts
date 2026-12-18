// Galería de imágenes con diseño propio (1080×1350, logo de Acopio de marca de agua), en public/img/galeria.
// Es lo que manda el vendedor por WhatsApp: una imagen vende más que un texto.
// Se generan con scripts/galeria (plantilla HTML + fotos de producto y fotos reales del reel).
//
// Puro (sin base): se prueba sin gastar nada.

import { nombraLoNegado } from "./negacion";
import { pideTrioDeMixes, TRIO_MIXES_SLUG } from "./trio-mixes";
import { hablaDeFueraDeZona } from "./envio-zona";
import { avisoReparto } from "./salida-reparto";
import { SIN_STOCK_HOY } from "./stock-dia";

const BASE = "/img/galeria";

/** Combos con imagen propia (por slug). */
const COMBOS: Record<string, string> = {
  "despensa-4-kilos": "combo-despensa-4-kilos",
  "despensa-chica": "combo-despensa-chica",
  "alacena-de-frutos-secos": "combo-alacena-de-frutos-secos",
  "desayuno-30-dias": "combo-desayuno-30-dias",
  "mixes-del-mes": "combo-mixes-del-mes",
  "arranque-gym": "combo-arranque-gym",
  "trio-del-desayuno": "combo-trio-del-desayuno",
  "trio-de-frutos-secos": "combo-trio-de-frutos-secos",
  "trio-de-la-manana": "combo-trio-de-la-manana",
  "pan-dulce-casero": "combo-pan-dulce-casero",
};

/** Productos con imagen propia (por código). */
const PRODUCTOS: Record<string, string> = {
  "TG-NUEZ": "producto-nuez",
  "LG-ALMNP": "producto-almendras",
  "LG-ALMNP-500": "producto-almendras",
  "TG-ALMGUARA": "producto-almendras",
  "TG-CAJU": "producto-caju",
  "TG-MIXCG": "producto-mix-clasico",
  "TG-MIXCG-500": "producto-mix-clasico",
  "TG-MIXC": "producto-mix-clasico",
  "TG-MIXGIR": "producto-mix-clasico",
  "LG-DATIL": "producto-datiles",
  "LG-DATIL-500": "producto-datiles",
  "TG-PASAS": "producto-pasas",
  "TG-PASAS-500": "producto-pasas",
  "LG-PASASRUBIAS": "producto-pasas",
  "LG-MIXSEM": "producto-mix-semillas",
  "LG-MIXSEM-500": "producto-mix-semillas",
  "TG-QUINOAPOP": "producto-quinoa-pop",
};

/** Video corto (30 s) de cómo armamos el pedido, para el «¿cómo llega?» y la desconfianza. */
export const VIDEO_ARMAMOS = { url: "/video/asi-armamos-tu-pedido.mp4", pie: "Así armamos tu pedido: guantes, balanza y bolsa kraft, el mismo día que sale" };

/** Fotos reales de la mercadería en la mesa de fraccionado (public/img/reales), por producto. */
const REALES_PRODUCTO: [RegExp, string, string][] = [
  [/semilla/i, "real-semillas", "Mix de semillas 1 kg (lino, chía y sésamo)"],
  [/mix.*500|500.*mix/i, "real-mix-500", "Mix clásico 500 g, recién fraccionado"],
  [/\bmix\b/i, "real-mix", "Mix clásico 1 kg, armado en el día"],
  [/almendra.*500|500.*almendra/i, "real-almendras-500", "Almendras Non Pareil 500 g"],
  [/almendra/i, "real-almendras", "Almendras Non Pareil 1 kg"],
  [/caj[uú]|casta[ñn]a/i, "real-caju", "Castañas de cajú 1 kg"],
  [/\bnuez|\bnueces/i, "real-nuez", "Nuez mariposa light 1 kg"],
  [/d[aá]til/i, "real-datiles-v2", "Dátiles con carozo 1 kg"],
  [/\bpasas?\b/i, "real-pasas", "Pasas de uva"],
  [/banana/i, "real-banana", "Banana chips 1 kg"],
  [/girasol/i, "real-girasol", "Girasol pelado 1 kg"],
  [/granola.*prote|prote.*granola/i, "real-granola-proteica", "Granola proteica 1 kg"],
  [/granola/i, "real-granola", "Granola tradicional 1 kg"],
  [/\bmiel\b/i, "real-miel", "Miel pura Los Dos Zánganos"],
];

/** La foto real del producto que se nombra (la primera que coincide), o null. */
export function fotoRealDe(texto: string): { url: string; pie: string } | null {
  const r = REALES_PRODUCTO.find(([re]) => re.test(texto));
  return r ? { url: `/img/reales/${r[1]}.jpg`, pie: r[2] } : null;
}

/**
 * Foto real de la mesa de fraccionado para la ficha de un producto (14/11, Santiago: «mejoramos las imágenes»).
 * Va como segunda foto de la galería («así te llega»); en la miel va primera, porque la ilustración
 * mostraba pasta de maní y la foto real es el frasco que llevamos. Por código, para no confundir
 * «semillas de girasol» con el mix de semillas.
 */
const REAL_POR_CODIGO: [RegExp, string][] = [
  [/^TG-NUEZ/, "real-nuez"],
  [/^LG-ALMNP-500$/, "real-almendras-500"],
  [/^LG-ALMNP/, "real-almendras"],
  [/^TG-CAJU$/, "real-caju"],
  [/^TG-BANANA/, "real-banana"],
  [/^LG-DATIL/, "real-datiles-v2"],
  [/^TG-GIRASOL/, "real-girasol"],
  [/^(LG|TG)-GPROTE/, "real-granola-proteica"],
  [/^(LG|TG)-GTRAD/, "real-granola"],
  [/^LG-MIEL/, "real-miel"],
  [/^TG-MIX(C|CG)-500$/, "real-mix-500"],
  [/^TG-MIX(C|CG)$/, "real-mix"],
  [/^TG-PASAS/, "real-pasas"],
  [/^LG-MIXSEM/, "real-semillas"],
];

export function fotoRealProducto(codigo: string): string | null {
  const r = REAL_POR_CODIGO.find(([re]) => re.test(codigo));
  return r ? `/img/reales/${r[1]}.jpg` : null;
}

/**
 * Foto real primero solo donde se pide explícito. 19/11 se pusieron primeras todas las reales y el 20/11 Santiago
 * las bajó: «no me gustan las imágenes medio crudas, mi mano agarrando un paquete de 500 de dátiles; que no parezca
 * todo tan casero». La foto principal es la de producto (prolija y con el mismo estilo); la real queda en la galería.
 */
export const REAL_PRIMERO = new Set<string>([]);

/** Video real del producto en la galería de la ficha (22/11: los dátiles egipcios en la caja, tomados por Santiago). */
// 22/11: tomas crudas del celular de Santiago (IMG_86xx, IMG_91xx), cortadas al producto, con música alegre propia.
const VIDEO_POR_CODIGO: Record<string, string> = {
  "LG-DATIL": "/video/productos/lg-datil.mp4",
  "LG-DATIL-500": "/video/productos/lg-datil.mp4",
  "LG-DATIL-5KG": "/video/productos/lg-datil.mp4",
  "TG-MIXCG": "/video/productos/tg-mixcg.mp4",
  "TG-MIXCG-500": "/video/productos/tg-mixcg.mp4",
  "TG-MIXC": "/video/productos/tg-mixc.mp4",
  "TG-MIXC-500": "/video/productos/tg-mixc.mp4",
  "TG-CAJU": "/video/productos/tg-caju.mp4",
  "TG-NUEZ": "/video/productos/tg-nuez.mp4",
};
export function videoProducto(codigo: string): string | null {
  return VIDEO_POR_CODIGO[codigo] ?? null;
}

/** Fotos reales: cómo armamos y cómo llega el pedido. Para la desconfianza y el «¿cómo llega?». */
export const REALES = [
  { archivo: "real-asi-llega", pie: "Así llega tu pedido: en bolsa kraft, fraccionado y con una nota para vos" },
  { archivo: "real-armamos-tu-pedido", pie: "Así armamos tu despensa, el mismo día que sale" },
  { archivo: "real-datiles-v2", pie: "Dátiles con carozo recién fraccionados" },
];

const url = (archivo: string) => `${BASE}/${archivo}.jpg`;

// 27/11 (Cerrador, Noelia AS-190): sin dátiles, el bot le mandó la foto del «Trío de frutos secos: mix con cajú,
// dátiles y pasas $24.000», la de la «Despensa 4 kg con dátiles» y el video de los dátiles. Lo que falta hoy
// (stock-dia.ts, la misma lista del bot y de la web) no sale en ninguna foto ni video, ni los combos que lo traen.
// Cuando se vacía SIN_STOCK_HOY, todo vuelve solo.
const COMBOS_QUE_TRAEN: Record<string, string[]> = {
  datil: ["trio-de-frutos-secos", "trio-del-desayuno", "pan-dulce-casero", "despensa-4-kilos"],
};
const sinTildesMin = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const raiz = (etiqueta: string) => sinTildesMin(etiqueta).replace(/(es|s)$/, "");
/** La foto o video muestra algo que hoy falta (por el pie, por el archivo o por el combo que nombra). Puro. */
export function muestraFaltante(f: { url: string; pie: string }, faltantes: { etiqueta: string }[] = SIN_STOCK_HOY): boolean {
  const pie = sinTildesMin(`${f.pie} ${f.url}`);
  const combo = /\{combo:([a-z0-9-]+)\}/.exec(f.pie)?.[1] ?? Object.entries(COMBOS).find(([, archivo]) => f.url.includes(`/${archivo}.`))?.[0];
  return faltantes.some((x) => {
    const r = raiz(x.etiqueta);
    return r.length >= 3 && (pie.includes(r) || Boolean(combo && COMBOS_QUE_TRAEN[r]?.includes(combo)));
  });
}

/** Un texto (o los combos de un carrito) trae algo que hoy falta. Para el presupuesto y el recibo en imagen. Puro. */
export function traeFaltante(texto: string, combos: string[] = [], faltantes: { etiqueta: string }[] = SIN_STOCK_HOY): boolean {
  const t = sinTildesMin(texto);
  return faltantes.some((x) => {
    const r = raiz(x.etiqueta);
    return r.length >= 3 && (t.includes(r) || combos.some((c) => COMBOS_QUE_TRAEN[r]?.includes(c)));
  });
}

export function imagenCombo(slug: string): string | null {
  return COMBOS[slug] ? url(COMBOS[slug]) : null;
}

/**
 * 8/12 (calidad: Elena, Guadi, Silvia, Roxii, Gringa, Elizabeth, Mauricio, Norma): sin IA, el primer mensaje del Trío
 * salía solo en texto, sin la foto del combo que Santiago pidió delante. La foto va primero, una sola vez por charla,
 * y nunca si lo que trae falta hoy.
 */
export function fotoComboSinIA(a: { slug: string; nombre: string; precioTexto: string; historial: Turno[]; faltantes?: { etiqueta: string }[] }): FotoOportuna | null {
  const archivo = COMBOS[a.slug];
  if (!archivo || traeFaltante("", [a.slug], a.faltantes)) return null;
  const nombre = nombreDePie(a.nombre);
  if (a.historial.some((h) => h.de === "acopio" && /^\[(Foto|Video)\]/.test(h.texto) && nombreDePie(h.texto.replace(/^\[(Foto|Video)\]\s*/, "")) === nombre)) return null;
  return { url: url(archivo), pie: `${a.nombre}: ${a.precioTexto}` };
}

export function imagenProducto(codigo: string): string | null {
  return PRODUCTOS[codigo] ? url(PRODUCTOS[codigo]) : null;
}

/** ¿Pide ver cómo llega, cómo lo arman o el empaque? */
export function pideFotosReales(consulta: string): boolean {
  return /c[oó]mo (llega|viene|lo arman|lo mandan|lo env[ií]an)|empaque|embalaje|paquete|bolsa|env[ií]o|pedido armado|reales?|de verdad/i.test(consulta);
}

export function fotosReales(): { url: string; pie: string }[] {
  return [VIDEO_ARMAMOS, ...REALES.slice(0, 1).map((r) => ({ url: url(r.archivo), pie: r.pie }))];
}

// ---------- Imágenes en el momento justo ----------
//
// Un vendedor experto muestra la foto cuando suma, no en cada mensaje. Reglas:
// · una imagen automática por respuesta, como mucho 3 por charla, y nunca la misma dos veces;
// · duda o desconfianza → la foto real de cómo llega el pedido;
// · nombra un combo → la imagen del combo;
// · pregunta por un producto que tiene imagen → la del producto;
// · se agenda el pedido → «así llega tu pedido», una vez, para cerrar con confianza.

type Turno = { de: "yo" | "acopio"; texto: string };
export type FotoOportuna = { url: string; pie: string };

const NOMBRES_COMBO: [RegExp, string, string][] = [
  [/tr[ií]o de la ma[ñn]ana|avena y granola|granola y avena/i, "trio-de-la-manana", "Trío de la mañana: mix con cajú, avena y granola"],
  [/tr[ií]o de frutos|tr[ií]o (con|de) mix|3 ?(kg|kilos) (con|de) (mix|frutos)/i, "trio-de-frutos-secos", "Trío de frutos secos: mix con cajú, dátiles y pasas"],
  [/tr[ií]o del desayuno|tr[ií]o (con|de) semillas/i, "trio-del-desayuno", "Trío del desayuno: semillas, dátiles y pasas"],
  // 17/11: a Clau, que pedía el Trío del anuncio (frutos secos), le llegó la foto del Trío del desayuno. «Trío» a secas es el del anuncio.
  // 26/11 noche: sin dátiles, «Trío» a secas es el Trío de la mañana (el principal).
  // 30/11: sin dátiles el Trío se vende igual con granola: «Trío» a secas sigue siendo el de frutos secos y su foto
  // (con dátiles) la frena muestraFaltante. Antes mandaba la foto del Trío de la mañana (avena), que no es lo que se vende.
  [/tr[ií]o/i, "trio-de-frutos-secos", "Trío de frutos secos: mix con cajú, dátiles y pasas"],
  [/pan dulce casero|combo pan dulce/i, "pan-dulce-casero", "Pan dulce casero: pasas y dátiles"],
  [/despensa de 4 kilos|despensa grande/i, "despensa-4-kilos", "Despensa de 4 kilos"],
  [/despensa chica/i, "despensa-chica", "Despensa chica de 2 kilos"],
  [/alacena/i, "alacena-de-frutos-secos", "Alacena de frutos secos"],
  [/desayuno 30/i, "desayuno-30-dias", "Desayuno 30 días"],
  [/mixes del mes/i, "mixes-del-mes", "Mixes del mes"],
  [/pack gym|arranque gym/i, "arranque-gym", "Pack gym del mes"],
];
// El orden importa: «mix de semillas» tiene que caer en semillas, no en el mix de frutos secos
// (12/11: Olga y Graciela recibieron el Trío pensando que el mix era de frutos secos).
const PRODUCTOS_TEXTO: [RegExp, string, string][] = [
  [/semilla/i, "producto-mix-semillas", "Mix de semillas: lino, chía y sésamo (no son frutos secos) · {precio:LG-MIXSEM} el kilo"],
  [/quinoa/i, "producto-quinoa-pop", "Quinoa pop"],
  [/\bnuez|\bnueces/i, "producto-nuez", "Nuez mariposa · {precio:TG-NUEZ} el kilo"],
  [/almendra/i, "producto-almendras", "Almendras · {precio:TG-ALMGUARA} el kilo"],
  [/(?<!con )caj[uú]/i, "producto-caju", "Castañas de cajú · {precio:TG-CAJU} el kilo"],
  [/d[aá]til/i, "producto-datiles", "Dátiles con carozo · {precio:LG-DATIL} el kilo"],
  // «¿me pasas los precios?» es el verbo, no las pasas de uva.
  [/\bpasas? de uva\b|\bpasas\b(?!\s+(el|la|los|las|un|una|tu|precios?|lista|info|alias|cbu|direcci))/i, "producto-pasas", "Pasas de uva · {precio:TG-PASAS} el kilo"],
  [/\bmix\b(?! de semillas)/i, "producto-mix-clasico", "Mix clásico con cajú · {precio:TG-MIXC} el kilo"],
];
// 14/11: «harina de almendras», «pasta de maní crocante» o lo que es por encargo no son la almendra ni el mix
// de la foto: mandar esa imagen (o el video del mix) confunde. En esos casos no va foto de producto.
const DERIVADO = /harina|pasta de|con chocolate|aceite|leche de|bebida|crema de/i;
// 15/11: Graciela pidió «mandame solo el mix» y le llegó la foto de la nuez que estaba sacando. Si saca algo, sin foto.
const SACA = /\bsolo\b|sac[aá](me|lo|la)?\b|sin (la|el|los|las)\b|no quiero|sacamos/i;
const esDerivado = (a: { entrante: string; respuesta: string }) => DERIVADO.test(a.entrante) || SACA.test(a.entrante) || /por encargo|sacamos/i.test(a.respuesta);
/** Hasta cuántas imágenes automáticas por charla (era 4; Santiago 25/11: «todo entra por la vista»). */
const TOPE_CHARLA = 8;
const PIDE_OPCIONES = /otr[oa]s? (combo|kit|promo|opci[oó]n|cosa|producto)|qu[eé] (m[aá]s|otr[oa]s?) (ten[eé]s|tienen|hay|venden|combo|promo)|(m[aá]s|otras) (opciones|promos|combos)|qu[eé] combos|qu[eé] promos|aparte del? /i;
const ENTUSIASMO = /me gust[oó]|me encant|qu[eé] (rico|lindo|bueno|buena pinta)|quiero todo|todo+ (me gusta|rico|lindo)|espectacular|hermos[oa]|buen[ií]simo|riqu[ií]sim/i;
const KITS_PARA_MOSTRAR: [string, string][] = [
  ["trio-de-frutos-secos", "Trío de frutos secos: mix con cajú, dátiles y pasas (3 kg)"], // 29/11: vuelve primero
  ["trio-de-la-manana", "Trío de la mañana: mix con cajú, avena y granola (3 kg)"],
  ["alacena-de-frutos-secos", "Alacena de frutos secos: nuez, mix con cajú y pasas (3 kg)"],
  ["despensa-4-kilos", "Despensa de 4 kilos: mix, dátiles, pasas y semillas"],
  ["trio-de-frutos-secos", "Trío de frutos secos: mix con cajú, dátiles y pasas"],
];
/** «Trío de frutos secos · mix…» y «Trío de frutos secos: mix…» son la misma foto: se compara el nombre (hasta «·» o «:»). */
const nombreDePie = (pie: string) => pie.split(/ · |: /)[0].trim().slice(0, 40).toLowerCase();
/** El video real de los dátiles (el de la ficha de la web), sin sonido, para quien pidió el Trío. */
export const VIDEO_DATILES_TRIO = { url: "/video/productos/lg-datil-mudo.mp4", pie: "Así son los dátiles del Trío, con carozo · recién fraccionados" };
// 26/11 (Laura, por el Cerrador): el video de los dátiles salía en cualquier respuesta después de la foto del Trío
// (Ester: «le voy a mandar la dirección a mi hija»; Teresita: «pasame dirección, lo paso a retirar»; Erica, Adriana,
// Sara, Ale). Va solo si habla del Trío o de los dátiles, o si contesta corto la ciudad/barrio (la charla del anuncio);
// nunca cuando está en otra cosa: dirección, retiro, pago, otra persona, otro producto.
// 26/11 tarde (Nico): «¿De dónde son?» y «¿dónde queda?» son cortas y pasaban como «contesta la ciudad» (Rosa 18:47,
// Cristina 19:09): cualquier «dónde» es pregunta de dirección/ubicación, no la respuesta del barrio.
const TEMA_DATILES = /\b(d[aá]til\w*|tr[ií]o|qu[eé] (trae|viene|tiene|lleva)|c[oó]mo (son|es|vienen)|calidad|fresc[oa]s?|fotos?|video|verl[oa]s?)\b/i;
const OTRA_COSA = /direcci[oó]n|d[oó]nde\b|retir|buscar|paso a|pasar por|ubicaci[oó]n|local|transf|alias|cbu|cvu|pag(o|ar|as|ás)\b|efectivo|hij[oa]|mam[aá]|marido|espos[oa]|semana pasada|ya (te |les )?compr|precio de|cu[aá]nto (sale|cuesta|est[aá]) (el|la|los|las) (?!tr[ií]o|d[aá]til)/i;
// 5/12 (calidad: María Encarnación): eligió «Sin carozo» (botón de las ciruelas) y le llegó el video de los dátiles.
// La respuesta corta vale como «contesta la ciudad» solo si lo último que le preguntamos fue la ciudad o el barrio.
const PREGUNTA_ZONA = /ciudad|barrio|zona|localidad|d[oó]nde (sos|viv|est[aá]s)|a d[oó]nde/i;
export function videoDatilesVieneAlCaso(entrante: string, ultimaPregunta?: string): boolean {
  const t = entrante.trim();
  if (!t || OTRA_COSA.test(t)) return false;
  if (TEMA_DATILES.test(t)) return true;
  if (ultimaPregunta !== undefined && !PREGUNTA_ZONA.test(ultimaPregunta)) return false;
  return t.split(/\s+/).length <= 4 && !/\d/.test(t);
}

const NO_QUIERE = /no (me sirve|gracias|quiero|me interesa)|gracias igual|muy caro|lo compro (ac[aá]|en otro)|despu[eé]s (te )?aviso|m[aá]s adelante/i;
/** Respuesta que deja la compra para otro momento («cuando quieras/cobres/tengas la plata nos escribís»). */
export const DESPEDIDA_A_FUTURO = /cuando (quieras|puedas|cobres|tengas|est[eé]s)|m[aá]s adelante|sin apuro|nos escrib[ií]s|escribinos/i;
const DUDA = /estafa|confi[aá]|confiable|es seguro|son de verdad|existen|tienen local|d[oó]nde est[aá]n|ver antes|c[oó]mo (llega|viene)|empaque|calidad|fresc/i;

function fotosBase(a: { entrante: string; respuesta: string; combos?: string[]; historial: Turno[]; mixClasicoDisponible?: boolean; faltantes?: { etiqueta: string }[] }): FotoOportuna[] {
  // 12/11: con el Mix clásico sin stock, la foto de «el más pedido» mostraba algo que no se podía vender (Elvira).
  const masPedido = (): FotoOportuna | null =>
    a.mixClasicoDisponible === false ? candidata("combo-trio-del-desayuno", "Trío del desayuno: semillas, dátiles y pasas") : candidata("combo-trio-de-frutos-secos", "Trío de frutos secos: mix con cajú, dátiles y pasas · el más pedido") ?? candidata("producto-mix-clasico", "Mix clásico con cajú · el más pedido");
  const nuestros = a.historial.filter((t) => t.de === "acopio").map((t) => t.texto);
  const yaMandadas = nuestros.filter((t) => t.startsWith("[Foto]"));
  // 12/11 (Santiago): «todas las ventas con imágenes, entra por los ojos». Hasta 4 fotos por charla, nunca repetida.
  if (yaMandadas.length >= TOPE_CHARLA) return [];
  const yaSalio = (pie: string) => yaMandadas.some((t) => t.toLowerCase().includes(nombreDePie(pie)));
  const candidata = (archivo: string, pie: string): FotoOportuna | null => (yaSalio(pie) || muestraFaltante({ url: url(archivo), pie }, a.faltantes) ? null : { url: url(archivo), pie });
  const real = REALES[0];

  // 1. Duda o desconfianza: la foto real convence más que cualquier texto.
  if (DUDA.test(a.entrante)) {
    const f = candidata(real.archivo, real.pie);
    if (f) return [f];
  }
  // 2. Se cierra el pedido: «así llega», una vez. 4-5/12 (Mariza «Genial!!!», Claudio «gracias igual»): la despedida
  // «cuando tengas la plata escribinos y lo dejamos agendado» no cierra nada; la foto ahí sonaba a insistir.
  if (/agendad|queda confirmad|tu pedido es el/i.test(a.respuesta) && !DESPEDIDA_A_FUTURO.test(a.respuesta) && !NO_QUIERE.test(a.entrante)) {
    const f = candidata(real.archivo, real.pie);
    return f ? [f] : [];
  }
  // 3a. 25/11 (María Ilda: «Aparte del trío tenés otro combo» → le fue un párrafo y una sola foto). Pide ver opciones:
  // van las gráficas de los kits que el vendedor nombró y, si faltan, los que más salen. El precio, en el pie.
  if (PIDE_OPCIONES.test(a.entrante)) {
    const nombrados = NOMBRES_COMBO.filter(([re]) => re.test(a.respuesta)).map(([, slug, nombre]) => [slug, nombre] as [string, string]);
    const vistos = new Set<string>();
    const kits = [...nombrados, ...KITS_PARA_MOSTRAR, ["pan-dulce-casero", "Pan dulce casero: pasas y dátiles"] as [string, string]]
      .filter(([slug]) => COMBOS[slug] && !vistos.has(slug) && vistos.add(slug))
      .map(([slug, nombre]) => candidata(COMBOS[slug], `${nombre} · {combo:${slug}}`))
      .filter((f): f is FotoOportuna => f !== null);
    if (kits.length) return kits.slice(0, 3);
  }
  // 3. Un combo que la persona nombró o eligió (no uno que el vendedor ofreció por su cuenta).
  const hablaDeCombos = /combo|despensa|alacena|kit|bolsa|caja|mesa|regalo|recomend|conviene|aconsej/i.test(a.entrante);
  const conPrecio = /\$\s?\d/.test(a.respuesta);
  for (const [re, slug, nombre] of NOMBRES_COMBO) {
    // 12/11: también cuando el vendedor ofrece el combo con precio: que vea qué trae antes de pagar.
    if (re.test(a.entrante) || (conPrecio && re.test(a.respuesta)) || (hablaDeCombos && (re.test(a.respuesta) || a.combos?.includes(slug)))) {
      const f = candidata(COMBOS[slug], `${nombre} · {combo:${slug}}`);
      if (f) return [f];
    }
  }
  // 3b. 25/11 (Santiago, por Patricia: «Me gustó todooooo»): «todo entra por la vista». Cuando se entusiasma, se le muestra
  // un kit que todavía no vio, con el precio del día en el pie (la gráfica nunca lleva precio impreso).
  if (ENTUSIASMO.test(a.entrante)) {
    for (const [slug, nombre] of KITS_PARA_MOSTRAR) {
      const f = candidata(COMBOS[slug], `${nombre} · {combo:${slug}}`);
      if (f) return [f];
    }
  }
  // 4. Preguntó por un producto con imagen y le contestamos el precio.
  // 27/11 (Nico: Rosa, Carlos, Mab): con la lista de precios o la explicación del mix salía la foto de la «Nuez
  // mariposa», porque la nuez es la primera de la tabla que aparece en el texto. La foto va del producto que pidió
  // la persona; por lo que dice la respuesta, solo si nombra un único producto. Si no, ninguna.
  if (/\$\s?\d/.test(a.respuesta) && !esDerivado(a)) {
    const pedido = PRODUCTOS_TEXTO.find(([re]) => re.test(a.entrante));
    const enRespuesta = PRODUCTOS_TEXTO.filter(([re]) => re.test(a.respuesta));
    const elegido = pedido ?? (enRespuesta.length === 1 ? enRespuesta[0] : undefined);
    if (elegido) {
      const f = candidata(elegido[1], elegido[2]);
      if (f) return [f];
    }
  }
  // 4b. Vuelve por la reactivación o un seguimiento («Sí, pasame precios») y le contestamos con precios: entra por los ojos.
  if (/pasame precios|pasame los precios|agendalo/i.test(a.entrante) && /\$\s?\d/.test(a.respuesta)) {
    const f = masPedido();
    if (f) return [f];
  }
  // 5. Primera respuesta a un pedido de precios en general (el «precios por kilo» del anuncio): lo más pedido.
  // Si pidió un producto puntual (una granola, una harina), no: la foto del mix no tiene nada que ver.
  const preciosEnGeneral = /precio|lista|por kilo|cat[aá]logo|qu[eé] (tienen|venden|hay)/i.test(a.entrante);
  if (!nuestros.length && preciosEnGeneral && /\$\s?\d/.test(a.respuesta)) {
    const f = masPedido();
    if (f) return [f];
  }
  return [];
}

/** Videos de venta (Santiago, 12/11: «vendemos con precio y video, y logo para que nos reconozcan»).
 *  El pie lleva {precio:CODIGO} y atencion.ts lo reemplaza por el precio del día. Uno por tema y por charla. */
const VIDEOS: [RegExp, string, string][] = [
  [/semilla|tr[ií]o del desayuno/i, "/video/reels/reel-2026-11-12-semillas-no-frutos-secos.mp4", "Mix de semillas (lino, chía y sésamo) vs. mix de frutos secos: los dos fraccionados en el día"],
  // 5/12 (calidad: Rosa): «fruta mixta» pegaba con «mix» y salía el video del mix con su precio por kilo. \bmix\b.
  [/\bmix\b|frutos secos|despensa|alacena|nuez|caj[uú]|almendra|man[ií]\b/i, "/video/reels/reel-2026-11-12-asi-armamos-tu-mix.mp4", "Así armamos tu mix de frutos secos, a mano y el mismo día · Mix clásico con cajú y girasol {precio:TG-MIXCG} el kilo"],
  // 21/11: fuera «Repartimos todos los días a las 16: si pagás antes de las 15, hoy lo tenés». Empuja a pagar antes
  // (CONFIANZA PRIMERO) y salía junto con foto y texto: tres mensajes por una pregunta (Norberto).
];

/** La charla es del Kit Regalo (lo nombramos o lo pidió). */
export function charlaDelKit(historial: Turno[], entrante = ""): boolean {
  return [...historial.slice(-12).map((t) => t.texto), entrante].some((t) => /kit regalo|\bkit\b/i.test(t));
}

export function fotosOportunas(a: { entrante: string; respuesta: string; combos?: string[]; historial: Turno[]; mixClasicoDisponible?: boolean; ahoraMs?: number; faltantes?: { etiqueta: string }[]; comboAnuncio?: { slug: string; nombre: string } | null }): FotoOportuna[] {
  // 6/12 (calidad: Toti «Donde esran», Tomás «dónde venden los productos»): venían del anuncio del Trío, el vendedor
  // contestó solo dónde estamos y la primera respuesta salió sin la foto del Trío. A quien llega por el anuncio de un
  // combo, la primera respuesta lleva siempre la gráfica de ese combo (con el precio del día en el pie), y después el texto.
  const primeraRespuesta = !a.historial.some((t) => t.de === "acopio");
  if (primeraRespuesta && a.comboAnuncio && COMBOS[a.comboAnuncio.slug] && !NO_QUIERE.test(a.entrante)) {
    const f = { url: url(COMBOS[a.comboAnuncio.slug]), pie: `${a.comboAnuncio.nombre} · {combo:${a.comboAnuncio.slug}}` };
    if (!muestraFaltante(f, a.faltantes) && !nombraLoNegado(f.pie, a.entrante)) return [f];
  }
  // 21/11 (Santiago): «Enviar fotos es clave. La foto es lo que más vende, no puede faltar», pero sin saturar:
  // Norberto recibió la MISMA foto del Trío dos veces y un video en 3 minutos; Leila, foto + video + texto.
  // Reglas: una imagen por respuesta (nunca foto + video juntos), nunca la misma imagen dos veces en la charla,
  // un solo video por charla y como mucho 4 imágenes en toda la charla (si pide más, va por ver_fotos).
  const nuestras = a.historial.filter((t) => t.de === "acopio" && /^\[(Foto|Video)\]/.test(t.texto)).map((t) => t.texto);
  if (nuestras.length >= TOPE_CHARLA) return [];
  const yaVideo = nuestras.some((t) => t.startsWith("[Video]"));
  // «Trío de frutos secos · mix…» y «Trío de frutos secos: mix…» son la misma foto: se compara el nombre (hasta «·» o «:»).
  const yaSalio = (f: FotoOportuna) => nuestras.some((t) => t.toLowerCase().includes(nombreDePie(f.pie)));
  return fotosOportunasSinTope(a)
    // 8/12 (Nina, AS-00246): pidió el Kit con caja y le salió «Así llega tu pedido: en bolsa kraft». En una charla del
    // Kit no van las fotos ni el video de cómo llega un pedido común (bolsa kraft): el kit va en caja o bolsas rojas.
    .filter((f) => !(charlaDelKit(a.historial, a.entrante) && /bolsa kraft/i.test(f.pie)))
    .filter((f) => !yaSalio(f) && !(yaVideo && /\.mp4$/i.test(f.url)) && !muestraFaltante(f, a.faltantes))
    // 17/12 (Maru: «el mix pero sin pasas» → foto de las pasas): lo que dijo que no quiere no se le muestra.
    .filter((f) => !nombraLoNegado(f.pie, a.entrante))
    // 18/12: en la charla del Trío de Mixes no va la foto del Trío de dátiles, el video de los dátiles ni la del mix clásico.
    .filter((f) => !(charlaDeMixes(a) && /tr[ií]o de frutos|d[aá]til|mix cl[aá]sico/i.test(f.pie)))
    // 25/11 (Santiago, por María Ilda: «más imágenes, no tanto texto»): si pide ver qué más hay, van hasta 3 kits juntos.
    .slice(0, PIDE_OPCIONES.test(a.entrante) ? Math.min(3, TOPE_CHARLA - nuestras.length) : 1);
}

function fotosOportunasSinTope(a: { entrante: string; respuesta: string; combos?: string[]; historial: Turno[]; mixClasicoDisponible?: boolean; ahoraMs?: number; faltantes?: { etiqueta: string }[] }): FotoOportuna[] {
  const fotos = fotosBase(a);
  const nuestros = a.historial.filter((t) => t.de === "acopio").map((t) => t.texto);
  // 25/11 (Santiago): «mandarle video de los dátiles cuando piden el Trío, sin música, como el de la web».
  // Va en la respuesta siguiente a la foto del Trío (nunca foto + video juntos), una vez por charla, y no si dijo que no.
  const vioElTrio = nuestros.some((t) => /^\[Foto\] Tr[ií]o de frutos secos/i.test(t));
  // 18/12: el pie cambió («carnosos» se leía en doble sentido); los videos viejos también cuentan.
  const yaDatiles = nuestros.some((t) => t.startsWith("[Video] Así son los dátiles del Trío"));
  const ultimaPregunta = [...nuestros].reverse().find((t) => !/^\[(Foto|Video)\]/.test(t)) ?? "";
  if (vioElTrio && !yaDatiles && !fotos.length && !NO_QUIERE.test(a.entrante) && videoDatilesVieneAlCaso(a.entrante, ultimaPregunta)) return [VIDEO_DATILES_TRIO];
  const videosYa = nuestros.filter((t) => t.startsWith("[Video]"));
  if (videosYa.length >= 2) return fotos;
  // Pidió ver opciones y hay varias gráficas: van las gráficas, sin video en el medio.
  if (fotos.length > 1) return fotos;
  // 26/11 (Santiago: «vende más con imágenes»): la primera respuesta de la charla nunca va sola. Noemí («¿dónde es la
  // entrega?») y Mabel («¿están en Córdoba?») recibieron solo texto. Si nada más pidió foto, va la de cómo llega el pedido.
  if (!fotos.length && !nuestros.some((t) => /^\[(Foto|Video)\]/.test(t)) && !NO_QUIERE.test(a.entrante) && /entrega|env[ií]o|d[oó]nde (est|son|qued|entreg)|est[aá]n en|llevan|reparto|retir|de d[oó]nde/i.test(a.entrante)) {
    const real = REALES[0];
    return [{ url: url(real.archivo), pie: real.pie }];
  }
  const conPrecio = /\$\s?\d/.test(a.respuesta);
  for (const [re, archivo, pie] of VIDEOS) {
    const yaSalio = videosYa.some((t) => t.includes(pie.split(" · ")[0].slice(0, 30)));
    if (yaSalio) continue;
    if (archivo.includes("asi-armamos") && (a.mixClasicoDisponible === false || esDerivado(a))) continue;
    // 5/12 (calidad: Analía, «¿Qué trae?» del Kit Regalo): le llegó «Mix clásico… $11.500 el kilo» en la charla del Kit de $99.000.
    // El Kit tiene su foto; el video del mix con otro precio confunde.
    if (archivo.includes("asi-armamos") && /\bkit\b|\$\s?99\.000|\b10 ?(kg|kilos)\b/i.test(`${a.entrante} ${a.respuesta}`)) continue;
    // 13/11: a Graciela (Córdoba Capital) le llegó «si pagás antes de las 15, hoy lo tenés» con el costo del envío. Es solo para la zona.
    if (archivo.includes("repartimos-cada-dia") && hablaDeFueraDeZona(`${a.entrante} ${a.respuesta}`)) continue;
    // 15/11: el domingo a Nanci le llegó «si pagás antes de las 15, hoy lo tenés». Solo sale cuando es verdad: hoy hay reparto y faltan las 15.
    if (archivo.includes("repartimos-cada-dia") && avisoReparto(a.ahoraMs ?? Date.now()).dia !== "hoy") continue;
    // 30/11 (revisión de calidad: Alejandro, Claudio, Alicia, Bety, Liliana): sin dátiles la foto del Trío no sale y a quien
    // viene del anuncio «$24.000 = 3 kilos» le llegaba primero «Mix clásico… $11.500 el kilo»: otro precio antes del Trío.
    // Si la respuesta habla del Trío, el video va sin el precio por kilo.
    // 1/12 (calidad: Noelia, «🥰»): «Son 3 kilos por $24.000: mix, pasas y granola» no dice «Trío» y el video salía con
    // «$11.500 el kilo». «3 kilos» o «$24.000» también es hablar del Trío.
    const hablaDelTrio = /\btr[ií]o\b|\b3 ?(kg|kilos)\b|\$\s?24\.000/i.test(a.respuesta);
    const pieFinal = archivo.includes("asi-armamos") && hablaDelTrio ? pie.split(" · ")[0] : pie;
    if (re.test(a.entrante) || (conPrecio && re.test(a.respuesta))) return fotos.length ? [fotos[0], { url: archivo, pie: pieFinal }] : [{ url: archivo, pie: pieFinal }];
  }
  return fotos;
}

/** La charla es del Trío de Mixes: el anuncio, lo que dijo el cliente o lo que le contestamos. */
function charlaDeMixes(a: { entrante: string; respuesta: string; historial: Turno[]; comboAnuncio?: { slug: string } | null }): boolean {
  return a.comboAnuncio?.slug === TRIO_MIXES_SLUG || pideTrioDeMixes(a.entrante) || pideTrioDeMixes(a.respuesta) || a.historial.slice(-6).some((t) => pideTrioDeMixes(t.texto));
}
