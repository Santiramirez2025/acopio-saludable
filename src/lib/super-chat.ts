// El «súper» por WhatsApp (Santiago, 12/12): comprar tocando, como en un supermercado saludable. Góndolas en una
// lista → productos con su precio → elige la presentación → se suma al pedido, que se ve en cada paso → «Terminar»
// → zona → el cierre de siempre (envío, total y pagar al recibir). Sin modelo: cada toque se resuelve acá.
//
// Por qué: de 300 charlas, 69 se fueron cuando hubo que escribir nombre y dirección, 54 en la pregunta de la zona y
// 24 después de la lista de precios en texto. Menos leer y menos escribir. Además, cada toque no gasta IA.
//
// Acá va lo puro (qué se muestra y qué significa cada toque). Los datos y el envío los pone atencion.ts.
// Entra solo quien toca un botón del súper o escribe «súper» / «góndolas»: los anuncios de hoy siguen igual.

import { pesos } from "./precios";
import { urlSitio } from "./sitio";
import { SIN_STOCK_HOY } from "./stock-dia";
import { corte, ID, type Fila, type Saliente } from "./whatsapp-interactivo";

export const ID_SUPER = "sup|";
/** Marca en el historial: así el vendedor sabe que la persona está comprando por el súper. */
export const MARCA_SUPER = "Elegí una góndola";

const sinAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type Gondola = { slug: string; titulo: string; descripcion: string; categorias: string[]; solo?: RegExp; sin?: RegExp };

const DULCE = /chocolate|garrapi|crocante|bombon|licorcito|marroc|confitad/;

// Hasta 10 filas por lista (tope de Meta). El orden es el de lo que más piden en los chats.
export const GONDOLAS: Gondola[] = [
  { slug: "frutos", titulo: "Frutos secos y mix", descripcion: "Mix con cajú, nuez, almendras, maní", categorias: ["Frutos secos y mix"], sin: DULCE },
  { slug: "frutas", titulo: "Frutas desecadas", descripcion: "Pasas, ciruelas, higos, banana", categorias: ["Frutas desecadas"], sin: DULCE },
  { slug: "ricas", titulo: "Cosas ricas 🍫", descripcion: "Maní con chocolate, garrapiñada", categorias: ["Frutos secos y mix", "Frutas desecadas", "Repostería"], solo: DULCE },
  { slug: "semillas", titulo: "Semillas", descripcion: "Chía, lino, girasol, mix de semillas", categorias: ["Semillas y granos"] },
  { slug: "cereales", titulo: "Cereales y granolas", descripcion: "Granola, avena, quinoa pop", categorias: ["Cereales y granolas"] },
  { slug: "legumbres", titulo: "Legumbres", descripcion: "Lentejas, garbanzos, porotos", categorias: ["Legumbres"] },
];

export const gondolaDe = (slug: string) => GONDOLAS.find((g) => g.slug === slug) ?? null;

export type ZonaSuper = "cba" | "vcp";
export const LUGAR_SUPER: Record<ZonaSuper, string> = { cba: "Córdoba Capital", vcp: "Villa Carlos Paz" };

/**
 * Regalos del súper: APAGADOS (Santiago, 17/12). El «desde $30.000 te regalamos maní con chocolate» hizo que una clienta
 * que ya había recibido su pedido lo reclamara. No se promete ningún regalo: la lista queda vacía y nada lo nombra.
 * Para volver a prenderlo hay que cargar escalones acá y decidir a quién le corre.
 */
export const REGALOS: readonly { desde: number; regalo: string }[] = [];
export const regaloDe = (subtotal: number) => REGALOS.find((r) => subtotal >= r.desde) ?? null;
/** La línea del regalo en el pedido. Sin escalones cargados no dice nada. */
export function lineaRegalo(subtotal: number): string {
  if (!REGALOS.length) return "";
  const tiene = regaloDe(subtotal);
  const sigue = [...REGALOS].reverse().find((r) => subtotal < r.desde);
  const falta = sigue ? `Sumá ${pesos(sigue.desde - subtotal)} más y te llevás de regalo ${sigue.regalo}.` : "";
  return tiene ? `🎁 Te llevás de regalo ${tiene.regalo}.${falta ? ` ${falta}` : ""}` : falta ? `🎁 ${falta}` : "";
}

/** Lo que queda guardado mientras se espera la dirección: `sup:cba|10900|/carrito?p=…`. */
export type EstadoSuper = { zona: ZonaSuper; costo: number; camino: string };
export const guardadoSuper = (e: EstadoSuper) => `sup:${e.zona}|${e.costo}|${e.camino}`;
export function leerGuardadoSuper(g: string | null | undefined): EstadoSuper | null {
  const m = g?.match(/^sup:(cba|vcp)\|(\d+)\|(\/carrito\?p=.+)$/);
  return m ? { zona: m[1] as ZonaSuper, costo: Number(m[2]), camino: m[3] } : null;
}

export type ToqueSuper =
  | { paso: "menu" }
  | { paso: "gondola"; slug: string }
  | { paso: "elige"; codigo: string }
  | { paso: "suma"; codigo: string }
  | { paso: "ver" }
  | { paso: "vaciar" }
  | { paso: "fin" }
  | { paso: "zona"; zona: ZonaSuper }
  | { paso: "misma" }
  | { paso: "otra" }
  | null;

export function leerToqueSuper(id: string | null | undefined): ToqueSuper {
  if (!id?.startsWith(ID_SUPER)) return null;
  const [paso, ...resto] = id.slice(ID_SUPER.length).split("|");
  const dato = resto.join("|");
  if (paso === "menu" || paso === "ver" || paso === "vaciar" || paso === "fin") return { paso };
  if (paso === "z" && (dato === "cba" || dato === "vcp")) return { paso: "zona", zona: dato };
  if (paso === "dir") return { paso: "misma" };
  if (paso === "otra") return { paso: "otra" };
  if (paso === "g" && gondolaDe(dato)) return { paso: "gondola", slug: dato };
  if ((paso === "e" || paso === "p") && /^[\w.-]{1,60}$/.test(dato)) return { paso: paso === "e" ? "elige" : "suma", codigo: dato };
  return null;
}

/**
 * ¿Pide entrar al súper? Solo el mensaje entero y corto: «súper», «quiero ver el súper», «góndolas», y el texto que
 * trae escrito el anuncio. «En el súper están carísimos» no entra: es una charla, la sigue el vendedor.
 */
export function abreSuper(texto: string | null | undefined): boolean {
  const t = sinAcento(texto ?? "").replace(/[¡!¿?.,]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 60) return false;
  // 29/12 (Cris): «Buenas tardes, ¿tienen algún catálogo disponible?» recibía solo la oferta del Trío. El catálogo son las góndolas.
  // 29/12 (Jorge): «Pásame góndola así vemos bien», «espero que me pases el ver las góndolas»: esperó 25 minutos.
  if (/\b(termino|sigo|estoy|ya) (de )?(ver|viendo|vi|mire|mirando)\b|\bte aviso\b/.test(t)) return false; // 1/1: «ahí termino de ver el catálogo y te aviso» volvía a abrirlo
  if (/\bgondolas?\b/.test(t)) return true;
  if (/\bcatalogos?\b/.test(t) && !/\b(mayorista|por mayor|revend\w*)\b/.test(t)) return true;
  return /^(hola )?(buenas )?(buen dia )?(quiero |quisiera |me gustaria )?(ver |entrar a(l)? |comprar en )?(el |las |al )?(super( saludable)?|gondolas?)( de acopio)?( por favor)?$/.test(t);
}

/**
 * Alguien que nos escribe por primera vez sin venir de un anuncio (un recomendado, alguien que agendó el número):
 * «hola», «buenas, me pasaron tu número», «hola, quiero info / precios / qué venden». Se lo recibe con el súper.
 * Si ya nombra un producto («hola, quiero el trío», «tenés nueces?») no entra: eso lo contesta el vendedor.
 */
export function saludoDeNuevo(texto: string | null | undefined): boolean {
  const t = sinAcento(texto ?? "").replace(/[¡!¿?.,]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 90) return false;
  if (!/^(hola|holi|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal)\b/.test(t)) return false;
  const resto = t.replace(/\b(hola|holi|buenas|buen dia|buenos dias|tardes|noches|que tal|como (estas|andas|va)|todo bien|te (escribo|hablo|consulto)|me (pasaron|pasaron tu|dieron|recomendaron|recomendo|paso)|tu|su|el|un|una|numero|contacto|recomendaron|amiga|amigo|vecina|vecino|quiero|queria|quisiera|necesito|info|informacion|saber|consultar|consulta|precios?|lista|catalogo|que (venden|vendes|tienen|tenes|productos)|productos|por favor|gracias|de|la|los|las|y|a|me|por|con|sobre)\b/g, " ").replace(/\s+/g, " ").trim();
  return resto.length === 0;
}

type Producto = { codigo: string; producto: string; presentacion: string; categoria: string; precio: number; fotoUrl: string | null; encargo?: boolean };

const faltaHoy = (nombre: string) => {
  const n = sinAcento(nombre);
  return SIN_STOCK_HOY.some((s) => {
    const x = sinAcento(s.etiqueta).replace(/e?s$/, "");
    return x.length >= 3 && n.includes(x);
  });
};

/** Lo que se puede prometer hoy: con precio, en stock y que no sea por encargo ni bolsa cerrada de mayorista. */
export const vendibleEnSuper = (p: Producto) => p.precio > 0 && !p.encargo && !faltaHoy(p.producto) && !/bolsa cerrada/i.test(`${p.producto} ${p.presentacion}`);

const claveProducto = (p: Producto) => sinAcento(p.producto).replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

/** Los productos de una góndola, uno por producto (la presentación se elige después), hasta 10. */
export function productosDeGondola<T extends Producto>(g: Gondola, filas: T[], tope = 10): T[] {
  const vistos = new Set<string>();
  const sale: T[] = [];
  for (const f of filas) {
    if (!g.categorias.includes(f.categoria) || !vendibleEnSuper(f)) continue;
    const n = sinAcento(f.producto);
    if (g.solo && !g.solo.test(n)) continue;
    if (g.sin && g.sin.test(n)) continue;
    const k = claveProducto(f);
    if (vistos.has(k)) continue;
    vistos.add(k);
    sale.push(f);
    if (sale.length >= tope) break;
  }
  return sale;
}

/** Las presentaciones del mismo producto (500 g, 1 kg), de la más chica a la más cara. Hasta 3: son botones. */
export function presentacionesDe<T extends Producto>(p: Producto, filas: T[]): T[] {
  const k = claveProducto(p);
  return filas.filter((f) => claveProducto(f) === k && vendibleEnSuper(f)).sort((a, b) => a.precio - b.precio).slice(0, 3);
}

export type Carrito = { renglones: string[]; total: string; falta?: string | null; subtotal?: number } | null;

const resumen = (c: Carrito) => (c && c.renglones.length ? ["🛒 Tu pedido:", ...c.renglones.map((r) => `• ${r}`), `Total: ${c.total}`, ...(c.falta ? [`Te faltan ${c.falta} para la compra mínima.`] : []), ...(typeof c.subtotal === "number" ? [lineaRegalo(c.subtotal)] : [])].filter(Boolean).join("\n") : "");

/** La entrada: las góndolas en una lista. Con algo en el pedido, se lo recuerda arriba. */
export function planMenuSuper(nombre: string | null, carrito: Carrito = null): Saliente[] {
  const saludo = carrito?.renglones.length ? `${resumen(carrito)}\n\n¿Qué más te sumo? ${MARCA_SUPER} 👇` : `${nombre ? `¡Hola, ${nombre}! ` : "¡Hola! "}Bienvenido al súper de Acopio 🥜\n${MARCA_SUPER}, tocá lo que quieras y te lo llevamos a tu casa. Lo pagás cuando te llega.`;
  const filas: Fila[] = GONDOLAS.map((g) => ({ id: `${ID_SUPER}g|${g.slug}`, titulo: corte(g.titulo, 24), descripcion: corte(g.descripcion, 72) }));
  return [{ tipo: "lista", cuerpo: corte(saludo, 1024), boton: "Ver góndolas", secciones: [{ titulo: "Góndolas", filas }] }];
}

/** Una góndola: cada producto con su precio. Tocar uno lo suma (o pregunta 500 g / 1 kg si hay más de una). */
export function planGondola(g: Gondola, productos: Producto[]): Saliente[] {
  if (!productos.length) return [{ tipo: "botones", cuerpo: `Hoy no me queda nada en ${g.titulo}. ¿Miramos otra góndola?`, botones: [{ id: `${ID_SUPER}menu`, titulo: "Ver góndolas" }] }];
  const filas: Fila[] = productos.slice(0, 10).map((p) => ({ id: `${ID_SUPER}e|${p.codigo}`, titulo: corte(p.producto, 24), descripcion: corte(`${p.presentacion} — ${pesos(p.precio)}`, 72) }));
  return [{ tipo: "lista", cuerpo: `${g.titulo}: tocá «Ver productos» y elegí. Se suma solo a tu pedido.`, boton: "Ver productos", secciones: [{ titulo: corte(g.titulo, 24), filas }] }];
}

/** Hay 500 g y 1 kg: foto (si tiene) y un botón por presentación con su precio. */
export function planPresentaciones(p: Producto, opciones: Producto[]): Saliente[] {
  const botones = opciones.slice(0, 3).map((o) => ({ id: `${ID_SUPER}p|${o.codigo}`, titulo: corte(`${o.presentacion.replace(/^x\s*/i, "")} · ${pesos(o.precio)}`, 20) }));
  const foto: Saliente[] = p.fotoUrl ? [{ tipo: "imagen", url: fotoAbsoluta(p.fotoUrl), pie: p.producto }] : [];
  // 16/12 (Santiago: «mostrar el producto… más que diciendo lo sumo»): el precio a la vista y la pregunta sin apuro.
  const desde = opciones.length ? Math.min(...opciones.map((o) => o.precio)) : p.precio;
  return [...foto, { tipo: "botones", cuerpo: `${p.producto}. ${opciones.length > 1 ? `Desde ${pesos(desde)}` : pesos(desde)}. ¿Cuál preferís?`, botones }];
}

/** Meta solo baja fotos con URL pública completa: las de la tienda a veces vienen como «/img/…» (y no salían). */
export const fotoAbsoluta = (u: string) => (/^https?:\/\//.test(u) ? u : `${urlSitio()}${u.startsWith("/") ? "" : "/"}${u}`);

/** El nombre que entra en una fila de lista (24): «Mix Clásico con cajú y girasol» → «Mix con cajú y girasol». */
export function tituloCorto(nombre: string): string {
  let n = nombre.replace(/\s+/g, " ").trim();
  if (n.length > 24) n = n.replace(/\s+cl[aá]sico\b/i, "");
  if (n.length > 24) n = n.replace(/\s*\([^)]*\)/g, "");
  if (n.length > 24) n = n.replace(/^casta[nñ]as de /i, "");
  return corte(n, 24);
}

/** Nombró algo y hay más de uno que se le parece (nuez mariposa, nuez con cáscara): una lista corta para que toque. */
export function planCualDeEstos(productos: Producto[], conLista = false): Saliente[] {
  const filas: Fila[] = productos.slice(0, 10).map((p) => ({ id: `${ID_SUPER}e|${p.codigo}`, titulo: tituloCorto(p.producto), descripcion: corte(`${p.presentacion.replace(/^x\s*/i, "")} — ${pesos(p.precio)}`, 72) }));
  return [{ tipo: "lista", cuerpo: conLista ? "Esos son los precios de hoy 👆 Si querés que te arme el pedido, tocá «Ver opciones» y elegí. Y si tenés una duda, preguntame." : "Tengo estos, con su precio. Tocá «Ver opciones» y elegí el que quieras.", boton: "Ver opciones", secciones: [{ titulo: "Opciones", filas }] }];
}

/** Después de la lista con fotos, sin producto claro: las góndolas a un toque. */
export function planSeguirPorGondolas(): Saliente[] {
  return [{ tipo: "botones", cuerpo: "Esos son los precios de hoy 👆 Decime qué querés o mirá todo por góndola, como en un súper.", botones: [{ id: `${ID_SUPER}menu`, titulo: "Ver góndolas" }] }];
}

/** Después de sumar: qué entró, el pedido entero con su total y los dos caminos. */
export function planSumado(p: Producto, carrito: Carrito): Saliente[] {
  const cuerpo = [`✅ Sumé ${p.producto} ${p.presentacion.replace(/^x\s*/i, "")}.`, "", resumen(carrito)].join("\n").trim();
  return [
    {
      tipo: "botones",
      cuerpo: corte(cuerpo, 1024),
      botones: [
        { id: `${ID_SUPER}menu`, titulo: "Seguir comprando" },
        { id: `${ID_SUPER}fin`, titulo: "Terminar pedido" },
      ],
    },
  ];
}

export const MARCA_TOTAL_CON_ENVIO = "Total con envío:";
/** 1/1/2027: suma al Trío que ya tenía cotizado. La zona ya la dijo: queda el total final y falta solo la dirección. */
export function planSumadoAlTrio(p: Producto, carrito: NonNullable<Carrito>, envio: number, pesos: (n: number) => string): Saliente[] {
  const cuerpo = [
    `✅ Sumé ${p.producto} ${p.presentacion.replace(/^x\s*/i, "")}.`,
    "",
    ...carrito.renglones,
    `${MARCA_TOTAL_CON_ENVIO} ${pesos((carrito.subtotal ?? 0) + envio)}, y lo pagás cuando te llega.`,
    "",
    "¿Me pasás calle, número y barrio?",
  ].join("\n");
  return [{ tipo: "botones", cuerpo: corte(cuerpo, 1024), botones: [{ id: `${ID_SUPER}menu`, titulo: "Seguir comprando" }] }];
}

/** «Ver mi pedido»: el detalle y qué hacer. */
export function planVerPedido(carrito: Carrito): Saliente[] {
  if (!carrito?.renglones.length) return planMenuSuper(null);
  return [
    {
      tipo: "botones",
      cuerpo: corte(resumen(carrito), 1024),
      botones: [
        { id: `${ID_SUPER}menu`, titulo: "Seguir comprando" },
        { id: `${ID_SUPER}fin`, titulo: "Terminar pedido" },
        { id: `${ID_SUPER}vaciar`, titulo: "Vaciar pedido" },
      ],
    },
  ];
}

/** «Terminar»: la zona, con los mismos botones del cierre de siempre (de ahí sigue el envío y el pago al recibir). */
export function planTerminar(carrito: Carrito): Saliente[] {
  if (!carrito?.renglones.length) return planMenuSuper(null);
  if (carrito.falta) return [{ tipo: "botones", cuerpo: corte(`${resumen(carrito)}\n\n¿Qué más te sumo?`, 1024), botones: [{ id: `${ID_SUPER}menu`, titulo: "Seguir comprando" }] }];
  return [
    {
      tipo: "botones",
      cuerpo: corte(`${resumen(carrito)}\n\n¿Dónde te lo llevamos?`, 1024),
      botones: [
        { id: `${ID_SUPER}z|cba`, titulo: "Córdoba Capital" },
        { id: `${ID_SUPER}z|vcp`, titulo: "Villa Carlos Paz" },
        { id: `${ID.opcion}Otra ciudad`, titulo: "Otra localidad" },
      ],
    },
  ];
}

/** Ya no está o se quedó sin stock entre que lo vio y lo tocó. */
export const planNoEsta = (): Saliente[] => [{ tipo: "botones", cuerpo: "Ese justo se me terminó hoy. ¿Miramos otra cosa?", botones: [{ id: `${ID_SUPER}menu`, titulo: "Ver góndolas" }] }];

/** Suma una unidad al pedido guardado (`/carrito?p=…`). Un pedido ya cerrado (`orden:`) o el kit no se tocan: arranca uno nuevo. */
export function sumarAlCamino(lineas: { tipo: "producto" | "combo"; id: string; cantidad: number }[], codigo: string) {
  const ya = lineas.find((l) => l.tipo === "producto" && l.id === codigo);
  if (ya) return lineas.map((l) => (l === ya ? { ...l, cantidad: Math.min(20, l.cantidad + 1) } : l));
  return [...lineas, { tipo: "producto" as const, id: codigo, cantidad: 1 }];
}

/**
 * Ya eligió la zona: el envío con su día, el total y el último paso. Si ya le llevamos un pedido a esa zona, un botón
 * con su dirección; si no, la escribe o toca «Enviar ubicación». Nada más: con eso se crea el pedido.
 */
export function planPideDireccion(a: { detalle: string; total: string; subtotal: number; anterior?: string | null }): Saliente[] {
  const regalo = regaloDe(a.subtotal);
  const base = [a.detalle, `Total con envío: ${a.total}.`, ...(regalo ? [`🎁 Va con tu regalo: ${regalo.regalo}.`] : [])].join("\n");
  if (a.anterior) {
    return [{ tipo: "botones", cuerpo: corte(`${base}\n\n¿Te lo llevamos a ${a.anterior}?`, 1024), botones: [{ id: `${ID_SUPER}dir`, titulo: "Sí, a esa dirección" }, { id: `${ID_SUPER}otra`, titulo: "Otra dirección" }] }];
  }
  return [
    { tipo: "texto", texto: `${base}\n\nÚltimo paso: escribime tu dirección (calle, número y barrio) y queda listo.` },
    { tipo: "ubicacion", cuerpo: "O, más fácil, tocá acá y mandame tu ubicación 📍" },
  ];
}

export const planOtraDireccion = (): Saliente[] => [
  { tipo: "texto", texto: "Dale. Escribime la dirección (calle, número y barrio) y queda listo." },
  { tipo: "ubicacion", cuerpo: "O tocá acá y mandame tu ubicación 📍" },
];
