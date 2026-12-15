import type { Saliente } from "./whatsapp-interactivo";

// Contestar del largo de lo que escribió la persona (Santiago, 14/12, por voz: «los clientes solamente te mandan un
// texto chiquito y nosotros le mandamos un texto gigante, o sea, no tiene relación con lo que manda el cliente,
// tenemos que hablar el idioma de ellos»). El prompt ya lo pide (ESPEJO), pero el modelo a veces se estira: acá se
// recorta lo que sobra, sin tocar precios, la pregunta final ni las listas que pidió.

const cuantas = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Cuántas palabras puede tener la respuesta según lo que mandó: a un «precio nuez?» no se le contesta un párrafo. */
export function topePalabras(cliente: string): number {
  const n = cuantas(cliente);
  if (n <= 4) return 22;
  if (n <= 12) return 30;
  if (n <= 30) return 40;
  return 55;
}

/**
 * Si la respuesta se pasa del tope, queda la primera frase, las que llevan un precio (dos como mucho) y la pregunta
 * del final, en su orden. No se toca si es corta, si trae una lista (renglones con viñeta o número), un link o datos
 * para pagar: eso se pidió y cortarlo deja a la persona sin lo que necesita.
 */
export function espejarLargo(texto: string, cliente: string): string {
  const t = (texto ?? "").trim();
  if (!t) return texto;
  if (/\n\s*([•\-*]|\d+[.)])\s/.test(t) || /^\s*([•\-*]|\d+[.)])\s/.test(t)) return texto;
  if (/https?:\/\/|\balias\b|\bcbu\b|\bcvu\b|\bAS-\d/i.test(t)) return texto;
  const tope = topePalabras(cliente);
  if (cuantas(t) <= tope) return texto;
  const frases = t.split(/(?<=[.!?])\s+|\n+/).map((f) => f.trim()).filter(Boolean);
  if (frases.length <= 2) return texto;
  const quedan = new Set<number>([0]);
  let conPrecio = 0;
  frases.forEach((f, i) => {
    if (i > 0 && conPrecio < 2 && /\$\s?\d/.test(f) && !quedan.has(i)) {
      quedan.add(i);
      conPrecio++;
    }
  });
  const ultima = frases.length - 1;
  if (/\?\s*$/.test(frases[ultima])) quedan.add(ultima);
  const sale = frases.filter((_, i) => quedan.has(i)).join(" ");
  return sale.length < t.length ? sale : texto;
}

/**
 * Reclama por un pedido o por cómo lo atendieron. 14/12 (revisión de chats): a Luis Carlos (AS-00280), que escribió
 * «qué pasó que no trajeron el pedido», le llegó un video del mix. Ante un reclamo no van fotos ni videos.
 */
export function esReclamo(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  return /\b(que paso (con|que)|no (me )?(llego|llegaron|vino|vinieron|trajeron|trajo|lo trajeron|aparecio)|nunca (llego|vino)|sigo esperando|estoy esperando (el|mi)|todavia no (llego|vino|me)|me dejaron plantad|reclamo|estafa|me cobraron (de mas|mal|dos veces)|mal estado|vencid|rancio|podrid|con bichos|gusano|no es lo que (pedi|compre)|me mandaron (mal|otra cosa)|falta(ba)? (un|una|el|la) |una verguenza|que desastre|pesimo|malisim|nadie (me )?contesta|no me contestan)/.test(t);
}

/** Saca fotos y videos si el cliente reclama; el texto queda. Si solo había media, no se saca nada (algo tiene que salir). */
export function sinMediaSiReclama(salientes: Saliente[], cliente: string): Saliente[] {
  if (!esReclamo(cliente)) return salientes;
  const sin = salientes.filter((s) => s.tipo !== "imagen" && s.tipo !== "video");
  return sin.length ? sin : salientes;
}

/**
 * Lista de precios + respuesta: 14/12 (revisión de chats, Guillermo y otros: «pidió catálogo → 4 mensajes juntos»).
 * Salían las dos placas, el botón del catálogo y aparte el texto del vendedor. Si el vendedor contestó un solo mensaje
 * de texto o con botones, el link del catálogo va adentro de ese mensaje y el botón aparte no sale: quedan 3.
 */
export function juntarListaConRespuesta(lista: Saliente[], respuesta: Saliente[]): Saliente[] {
  const sinMedia = respuesta.filter((x) => x.tipo !== "imagen" && x.tipo !== "video");
  const cta = lista.find((x) => x.tipo === "cta");
  const resto = lista.filter((x) => x.tipo !== "cta");
  const unico = sinMedia.length === 1 ? sinMedia[0] : null;
  if (!cta || cta.tipo !== "cta" || !unico) return [...lista, ...sinMedia];
  const link = `\n\nTodo el catálogo con foto y precio: ${cta.url}`;
  if (unico.tipo === "texto") return [...resto, { ...unico, texto: unico.texto + link }];
  if (unico.tipo === "botones" && unico.cuerpo.length + link.length <= 1024) return [...resto, { ...unico, cuerpo: unico.cuerpo + link }];
  return [...lista, ...sinMedia];
}
