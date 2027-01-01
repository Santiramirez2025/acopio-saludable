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

/**
 * Reclamo que pasa a una persona (15/12, revisión de chats: a Luis Carlos, «qué pasó que no trajeron el pedido», la IA
 * le mandó un video y le repitió que llegaba ese día). Más estricto que esReclamo: no cuenta «falta un…» suelto, ni
 * «no llego con la plata», ni «todavía no me decidí». Puro.
 */
export function esReclamoParaPersona(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
  if (/\bno (me )?(llego|llegamos|alcanza|alcanzo)\b[^.?!]{0,25}\b(monto|plata|precio|presupuesto|dinero|pagar|tanto|bolsillo)\b/.test(t)) return false;
  // 29/12: «¿Es confiable? me da miedo que sea estafa» es una duda antes de comprar, no un reclamo.
  if (/\bestafa/.test(t) && /\b(miedo|confiable|desconfi\w*|no (sera|es|sea)|sera|que sea|es una estafa o)\b/.test(t) && !/\b(me estafaron|son unos|pague|pedido|transferi)\b/.test(t)) return false;
  // 1/1/2027: «¿Es una estafa?» pregunta antes de comprar: recibía «Uy, perdón, ya lo veo con el equipo».
  if (texto.includes("?") && /^(hola |che |pero )*(esto |no )?(es|sera|sea) (una |la )?estafa\b/.test(t.replace(/[^a-z ]/g, "").trim()) && !/\b(me|pague|pedido|transferi)\b/.test(t)) return false;
  // 29/12 (Buenos Aires): «Yo no paga ante. se paga al momento. por la estafa»: no quiere pagar antes, no reclama.
  if (/\bestafas?\b/.test(t) && /\b(no pag\w*|pag\w*) (ante|antes|al momento|al recib\w*|cuando)|\bse pag\w* (al|cuando)\b/.test(t) && !/\b(ustedes|son unos|mi pedido|transferi|pague)\b/.test(t)) return false;
  // 29/12 (Jorge, El Bolsón): «me estafaron tantas veces que solo compro si lo pago cuando llega» habla de otros, no de nosotros.
  if (/\bestafaron\b/.test(t) && /\b(veces|una vez|otra vez|antes|ya me|solo compro|por internet|otros?)\b/.test(t) && !/\b(son unos|ustedes|mi pedido|transferi)\b/.test(t)) return false;
  return (
    /\bque paso (con|que)\b[^.?!]{0,40}\b(pedido|cadete|envio|repartidor|no)\b/.test(t) ||
    /\bno (me )?(lo |la )?(llego|llegaron|vino|vinieron|trajeron|trajo|aparecio|aparecieron|entregaron)\b[^.?!]{0,20}\b(pedido|cadete|repartidor|nadie|nada|el kit|la caja|mi compra)\b/.test(t) ||
    /\bno (me )?(lo |la )?(trajeron|entregaron)\b/.test(t) ||
    /\bnunca (me )?(llego|vino|trajeron|aparecio)\b|\bme dejaron plantad|\btodavia no (me )?(llego|llegaron|vino|trajeron)\b/.test(t) ||
    /\b(un|hacer el|hacer un|quiero hacer un|tengo un) reclamo\b|\bquiero reclamar\b|\bestafa|\bme cobraron (de mas|mal|dos veces)\b|\bno es lo que (pedi|compre)\b|\bme mandaron (mal|otra cosa)\b/.test(t) ||
    /\buna verguenza\b|\bque desastre\b|\bpesim[oa]\b|\bmalisim[oa]\b|\bnadie (me )?contesta|\bno me contestan\b/.test(t)
  );
}

/** Lo que se le contesta a un reclamo: corto, sin fotos, sin videos y sin prometer día (15/12). */
export const textoReclamoPersona = (nombre: string | null) => `Uy, perdón${nombre ? `, ${nombre}` : ""} 🙏 Ya lo estoy viendo con el equipo y te escribimos por acá.`;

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
