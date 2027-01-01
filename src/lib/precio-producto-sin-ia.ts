// 28/12 (Fany, Salta): con la IA sin crédito, «El kilo de nuez cuánto está», «Fruta abrillantada», «Y mijo también
// tienen?» recibían «En un rato te escribimos». El precio de un producto de la lista se contesta fijo, sin IA.
// Si el producto no está en la lista, no se inventa: devuelve null y la charla sigue el camino de espera.

export type ProductoLista = { producto: string; presentacion: string; precio: number; contenido: number | null; unidad: string | null; categoria?: string };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
const raiz = (p: string) => (p.length > 4 && p.endsWith("ces") ? `${p.slice(0, -3)}z` : p.length > 4 && p.endsWith("es") ? p.slice(0, -2) : p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p);

// Palabras que no nombran un producto.
const VACIAS = new Set(
  "a al algo aca ahi ahora alguna alguno ademas bien buenas bueno buen dia dias tardes noches hola che como con cual cuanto cuanta cuantos cuesta cuestan cada da de del desde dos el ella en es esa ese eso esta estan este esto estoy gracias hay kg kilo kilos kilogramo la las le lo los me medio mi muy no nos o para pero por porfa favor precio precios puede pueden que queria quiero quisiera sale salen saber se si sin son su tambien te tenes tienen tiene tendran tendrias tenen tu un una uno unos unas vale valen vende venden vendes vendas vendan venderan vos manejas manejan trabajas trabajan ofreces ofrecen preguntar preguntarte pregunto interesa interesan gustaria encargar pedir comprar llevar cuales alguno algun tambien consigo consigue y ya yo x gramos gr cuarto pasame decime saben consulta consultar averiguar necesito busco ando buscando producto productos promo promos otro otra otros otras total reaccion audio sticker dale listado informacion duda cada distintos solo solamente".split(" "),
);
// De esto se ocupan otras reglas (combo, envío, pago, ubicación): acá no se contesta.
const AJENO = /\b(trio|kit|combo|despensa|envio|envios|enviar|mandan|llega|llegaria|demora|tarda|pago|pagar|transferencia|efectivo|tarjeta|alias|direccion|donde|ubicad|sucursal|local|horario|pedido|comprobante|factura|mayorista|por mayor|lista)\b/;

/** 29/12 (Dioni: «Precio de dactiles?»): cómo escribe la gente los productos que más piden. */
const comoSeEscribe = (t: string) =>
  t.replace(/\bda(c|p|t)?til(es|ez)?\b|\bdatile\b/g, "datiles").replace(/\b(nuese[sz]|nuezes|nueses|nuece|nueses)\b/g, "nueces").replace(/\b(almendra[sz]|armendras|almendas)\b/g, "almendras").replace(/\b(castaña[sz]|castania[sz]?)\b/g, "castañas").replace(/\b(paza[sz]|pasaz)\b/g, "pasas");

/** Las palabras del producto por el que preguntan, o null si el mensaje no es una pregunta de precio o de «¿tienen?». */
export function productoPreguntado(texto: string, historial: { de: string; texto: string }[] = []): string[] | null {
  const t = comoSeEscribe(norm(texto)).replace(/\b(me|nos) pas(as|an|a|arias)\b/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 90 || AJENO.test(t)) return null;
  const pregunta = /\b(cuanto|cuantos|precio|precios|sale|salen|cuesta|cuestan|vale|valen|tienen|tenes|tiene|tendran|tendras|tendria|tendrias|venden|vende|vendes|manejas|manejan|trabajas|trabajan|ofreces|ofrecen|hay|quiero|quisiera|queria|busco|necesito|preguntar|interesan?|gustaria|comprar)\b/.test(t);
  // 29/12 (Rosa): «Nueces ?» es la pregunta entera.
  const suelta = /\?\s*$/.test(texto) && t.split(" ").length <= 3;
  // «Fruta abrillantada» suelto vale solo si el cliente venía preguntando precios (uno de sus dos mensajes anteriores).
  const venia = historial.filter((h) => h.de === "yo").slice(-2).some((h) => productoPreguntado(h.texto) !== null);
  // 31/12 (Silvestre: «hongos de pino»): le preguntamos «¿Qué querés llevar?» y el producto suelto quedó en espera.
  const lePreguntamos = /(¿Qué querés llevar\?|qué estás buscando|Decime qué querés llevar)/.test([...historial].reverse().find((h) => h.de === "acopio")?.texto ?? "");
  const palabras = t.split(" ").filter((p) => p.length > 2 && !VACIAS.has(p) && !/^\d+$/.test(p));
  if (!palabras.length || palabras.length > 4) return null;
  if (!pregunta && !suelta && !lePreguntamos && !(venia && t.split(" ").length <= 4)) return null;
  return palabras.map(raiz);
}

/** Los productos de la lista que tienen todas las palabras en el nombre; primero los de 1 kg, después por precio. */
export function productosQueCoinciden<T extends ProductoLista>(palabras: string[], productos: T[]): T[] {
  const esKilo = (p: ProductoLista) => (p.unidad === "kg" && p.contenido === 1) || (p.unidad === "g" && p.contenido === 1000) || /\b1 ?kg\b/i.test(p.presentacion);
  const empieza = (p: ProductoLista) => raiz(norm(p.producto).split(" ")[0] ?? "") === palabras[0];
  const todos = productos
    .filter((p) => p.precio > 0)
    .filter((p) => {
      const nombre = norm(p.producto).split(" ").map(raiz);
      return palabras.every((w) => nombre.some((n) => n === w || (w.length >= 5 && n.startsWith(w))));
    })
    .sort((a, b) => Number(empieza(b)) - Number(empieza(a)) || Number(esKilo(b)) - Number(esKilo(a)) || a.precio - b.precio);
  // «Almendras» es la almendra, no la harina de almendras ni las galletas: si alguno empieza con la palabra, van solo esos,
  // y del mismo rubro que el primero (la nuez no trae la nuez moscada).
  const directos = todos.some(empieza) ? todos.filter(empieza) : todos;
  const rubro = directos[0]?.categoria;
  return rubro ? directos.filter((p) => p.categoria === rubro) : directos;
}

/** «¿Cuáles tienen?», «¿precio?», «¿cuánto sale?»: pregunta por algo que nombró antes. */
export const preguntaCorta = (texto: string): boolean => /^(y )?(cuales|cual|que|cuanto|cuantos|precio|precios)( (tienen|tenes|tiene|hay|vale|valen|sale|salen|cuesta|cuestan|son|es))?( por favor| x favor)?$/.test(norm(texto));

/** El producto que nombró en sus mensajes seguidos, desde nuestra última respuesta (o antes de una espera). */
export function productoPendiente(historial: { de: string; texto: string }[], actual: string): string[] | null {
  for (const h of [...historial].reverse().slice(0, 5)) {
    if (h.de === "yo") {
      if (h.texto.trim() === actual.trim()) continue;
      const p = productoPreguntado(h.texto);
      if (p) return p;
    } else if (!/En un rato te escribimos|Ya te contesto por acá/.test(h.texto)) return null;
  }
  return null;
}

/** 1/1: «¿Tenés cítricos deshidratados?», «Nuez de Brasil. Tenés»: no está en la lista. Se dice, sin inventar, y se lo lleva a las góndolas. */
export const NO_LO_ENCONTRE = "Ese no lo encontré en nuestra lista. Si querés, mirá lo que tenemos, o decímelo de otra forma y lo busco.";
const GENERICAS = new Set(["otro", "otra", "fruto", "fruta", "seco", "seca", "producto", "cosa", "variedad", "tipo", "oferta", "promo", "promocion", "ese", "esa", "eso", "fina", "mix"]);
export function productoQueNoEsta(texto: string, historial: { de: string; texto: string }[], productos: ProductoLista[]): boolean {
  const n = norm(texto);
  if (!/\b(tenes|tienen?|tendra\w*|venden|vendes|precio (de|del)|busco|necesito)\b/.test(n)) return false;
  // «Y si no las tenés para hoy», «si hay alguien más»: no preguntan por un producto.
  if (/\b(si|que) no (la|lo|las|los) |\b(hoy|manana|semana|tiempo|alguien|codigo|postal|total|negocio|problema|apuro|idea|numero|telefono|cambio|vuelto|oferta|tarjeta|gente|turno|lugar)\b/.test(n)) return false;
  const p = productoPreguntado(texto, historial);
  if (!p || p.every((w) => GENERICAS.has(w))) return false;
  // Alcanza con que una palabra coincida para no decir que no: puede ser el mismo producto dicho de otra manera.
  const fuertes = p.filter((w) => !GENERICAS.has(w));
  return productosQueCoinciden(p, productos).length === 0 && !fuertes.some((w) => w.length >= 4 && productosQueCoinciden([w], productos).length > 0);
}

export function textoPrecioProductoSinIA(o: {
  texto: string;
  historial: { de: string; texto: string }[];
  productos: ProductoLista[];
  pesos: (n: number) => string;
}): string | null {
  // 29/12 (Noe): «Quiero preguntar por los dátiles» y enseguida «¿Cuáles tienen?»: vale el producto del mensaje anterior,
  // si todavía no se lo contestamos.
  const palabras = productoPreguntado(o.texto, o.historial) ?? (preguntaCorta(o.texto) ? productoPendiente(o.historial, o.texto) : null);
  if (!palabras) return null;
  let hallados = productosQueCoinciden(palabras, o.productos).slice(0, 3);
  // 29/12 (Pedro): «Nueces y almendras también venden». Son dos productos, no uno que tenga las dos palabras.
  if (!hallados.length && palabras.length > 1 && /,|\sy\s|\so\s/i.test(o.texto)) {
    const porUno = palabras.map((w) => productosQueCoinciden([w], o.productos)[0]);
    if (porUno.every(Boolean)) hallados = porUno.filter((p, i) => porUno.indexOf(p) === i);
  }
  if (!hallados.length) return null;
  const renglon = (p: ProductoLista) => `• ${p.producto}${p.presentacion && !norm(p.producto).includes(norm(p.presentacion)) ? ` ${p.presentacion}` : ""}: ${o.pesos(p.precio)}`;
  // 29/12: sin ciudad dicha, «¿te lo sumo?» no llevaba a ningún lado («Córdoba capital» recibía la espera).
  const cotizado = o.historial.slice(-8).some((h) => h.de === "acopio" && /de envío|el envío son|Vía Cargo o Correo/.test(h.texto) && !/Tocá tu zona/.test(h.texto));
  return `Sí, tenemos:\n${hallados.map(renglon).join("\n")}\n${cotizado ? "¿Te lo sumo al pedido?" : "¿De qué ciudad sos, así te digo el envío?"}`;
}
