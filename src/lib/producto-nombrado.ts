// La clienta nombra un producto o un precio y va directo a ese producto (Santiago, 14/12, por voz: «los clientes solamente
// te mandan un texto chiquito y nosotros le mandamos un texto gigante… tenemos que hablar el idioma de ellos. Menos
// texto y más conversión»). Caso real: un audio transcripto «quería el mix con pasas, almendras, cajú y girasol que
// estaba a 12.500 más los 3.000 del envío, 15.500», y el bot le volvió a mandar la lista por kilo sin entender.
// Ahora: foto del mix y el botón con su precio para sumarlo, sin modelo y sin texto de más.
//
// Acá va lo puro (qué producto nombró y cuándo conviene ir directo). Los datos los pone atencion.ts.

type Producto = { codigo: string; producto: string; presentacion: string; categoria: string; precio: number; fotoUrl: string | null; encargo?: boolean; queTrae?: string | null };

const sinAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Palabras que no distinguen un producto de otro.
const VACIAS = new Set(
  [
    "a al con de del el en la las lo los y x o u e que q mas me te le se mi tu su es son esta estaba este eso ese",
    "kg kilo kilos g gr grs gramo gramos medio un una uno unos unas por para fruto frutos seco secos natural naturales tipo",
    // Lo que rodea el pedido («hola, quería saber el precio del…»): no nombra ningún producto.
    "hola buen buena buenas dia dias tarde noche gracias gracia dale okay listo bueno porfa favor quiero queria quisiera necesito busco",
    "tene tenes tienen hay precio cuanto sale salen vale valen saber consulta consultar envio mando audio dice ahi aca bien",
    // 2/1/2027 (Wigberto): «Nueces peladas» daba «Avellanas peladas», $ 53.500, por la palabra repetida.
    "pelado pelada pelados peladas",
  ].join(" ").split(" "),
);

/** Una palabra en su forma de diccionario, para comparar: «nueces» → «nuez», «almendras» → «almendra», «castañas» → «castana». */
export function raiz(palabra: string): string {
  const p = sinAcento(palabra);
  if (p === "nueces") return "nuez";
  // 2/1/2027 (Eli): «el mix frutal» es el Mix Tropical.
  if (/^(frutal(es)?|tropicales)$/.test(p)) return "tropical";
  if (p === "datil" || p === "datiles") return "datil";
  if (p === "maices") return "maiz";
  if (p.length > 4 && /[^aeiou]es$/.test(p) && !/(ces)$/.test(p)) return p.slice(0, -2);
  if (p.length > 3 && p.endsWith("s")) return p.slice(0, -1);
  return p;
}

/** Las palabras que importan, con «sin maní» como una sola («sin_mani»), porque no es lo mismo con que sin. */
export function palabras(texto: string): string[] {
  const t = sinAcento(texto)
    .replace(/\bx?\s*\d+([.,]\d+)?\s*(kg|g|gr|grs|kilos?|cc|ml|l)\b/g, " ")
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\bsin\s+([a-zñ]+)/g, "sin_$1");
  return t
    .split(/\s+/)
    .filter((w) => w && !/^\d+$/.test(w) && !VACIAS.has(w))
    .map((w) => (w.startsWith("sin_") ? `sin_${raiz(w.slice(4))}` : raiz(w)))
    .filter((w) => w.length >= 3 && !VACIAS.has(w));
}

/** Los precios que escribió: «12.500», «12500», «$ 12,500», «12 mil». Solo montos de $1.000 para arriba. */
export function preciosNombrados(texto: string): number[] {
  const t = sinAcento(texto);
  const sale = new Set<number>();
  for (const m of t.matchAll(/\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d{4,6})\b/g)) {
    const n = Number(m[1].replace(/[.,]/g, ""));
    if (n >= 1000 && n <= 500000) sale.add(n);
  }
  for (const m of t.matchAll(/\b(\d{1,3})\s*mil\b/g)) sale.add(Number(m[1]) * 1000);
  return [...sale];
}

const claveProducto = (p: Producto) => sinAcento(p.producto).replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

/**
 * Los productos que nombró, del más parecido al menos. Cuenta las palabras del nombre que escribió (la mitad o más),
 * suma un poco por los ingredientes de un mix que nombró y mucho por el precio exacto que dijo. Si dijo «mix», solo
 * mixes. Un producto por nombre (la presentación se elige después), solo los que se pueden vender hoy (`vende`).
 */
export function productosNombrados<T extends Producto>(texto: string, filas: T[], vende: (p: T) => boolean = (p) => p.precio > 0 && !p.encargo): T[] {
  const dichas = new Set(palabras(texto));
  if (!dichas.size) return [];
  const precios = preciosNombrados(texto);
  const pideMix = dichas.has("mix");
  const puntaje = new Map<string, { p: T; puntos: number; precio: boolean }>();
  for (const f of filas) {
    if (!vende(f)) continue;
    const nombre = [...new Set(palabras(f.producto))];
    if (!nombre.length) continue;
    if (pideMix && !nombre.includes("mix")) continue;
    const coinciden = nombre.filter((w) => dichas.has(w)).length;
    // «mix» solo no dice cuál: hace falta al menos otra palabra del nombre («quiero el mix» sigue con el vendedor).
    if (!nombre.some((w) => w !== "mix" && dichas.has(w)) || coinciden * 2 < nombre.length) continue;
    const trae = f.queTrae ? [...new Set(palabras(f.queTrae))].filter((w) => !nombre.includes(w) && dichas.has(w)).length : 0;
    const precio = precios.includes(Math.round(f.precio));
    const puntos = coinciden + coinciden / nombre.length + 0.3 * trae + (precio ? 3 : 0);
    const k = claveProducto(f);
    const antes = puntaje.get(k);
    if (!antes || puntos > antes.puntos) puntaje.set(k, { p: f, puntos, precio });
  }
  const orden = [...puntaje.values()].sort((a, b) => b.puntos - a.puntos);
  if (!orden.length) return [];
  // El precio exacto lo decide: es ese.
  if (orden[0].precio) return [orden[0].p];
  // Si uno se despega del resto, es ese; si no, los que empatan arriba, para que elija con un toque.
  const tope = orden[0].puntos;
  const cerca = orden.filter((x) => tope - x.puntos < 0.75);
  return cerca.slice(0, 8).map((x) => x.p);
}

/**
 * ¿Conviene ir directo al producto, sin pasar por el vendedor? Sí cuando el mensaje es corto y pide algo (quiero, tenés,
 * precio, cuánto, un precio escrito), y no habla de otra cosa que solo el vendedor sabe contestar: un reclamo, un combo
 * o el Kit, cantidades de varios kilos, cómo pagar, dónde estamos o cuándo llega.
 */
export function vaDirectoAlProducto(texto: string | null | undefined): boolean {
  const t = sinAcento(texto ?? "").replace(/\s+/g, " ").trim();
  if (!t || t.length > 240) return false;
  if (/\b(trio|kit|combo|despensa|alacena|caja|regalo|navide\w*|canasta|recarga|mayorista|revend\w*|negocio|local)\b/.test(t)) return false;
  if (/\b(reclam\w*|no me lleg\w*|no lleg\w*|llego mal|vino mal|faltaba|falto|roto|devol\w*|cambi\w*|reemplaz\w*|en (lugar|vez) de|cancel\w*)\b/.test(t)) return false;
  // 30/12 (Liliana: «hago pan dulces para vender, necesito bastante nueces y busco precio» → le ofreció un pan dulce):
  // cuenta lo que ella elabora y pide cantidad. Lo contesta una persona, con el precio por cantidad.
  if (/\b(hago|hacemos|elabor\w*|fabric\w*|cocino|para (vender|la venta|producir))\b/.test(t)) return false;
  if (/\b([2-9]|\d{2,}|dos|tres|cuatro|cinco|seis|diez)\s*(kg|kilos?|bolsas?|paquetes?|unidades)\b/.test(t)) return false;
  if (/\b(donde (estan|queda|son)|horario|retir\w*|transfer\w*|alias|mercado ?pago|tarjeta|factura|cuando (llega|me lo|lo trae|pasan)|hacen envios?|envian a|llegan a)\b/.test(t)) return false;
  const pide = /\b(quiero|queria|quisiera|necesito|busco|me (das|das|pasas|mandas|traes|sumas|anotas)|mandame|pasame|anotame|sumame|tenes|tienen|hay|precio|cuanto|sale|vale|esta a|estaba a)\b/.test(t) || preciosNombrados(t).length > 0;
  const cortas = t.split(" ").length <= 4;
  return pide || cortas;
}

/** Lo que dijo la persona, sin el envoltorio del audio transcripto («[Mandó un audio que dice: «…»]»). */
export function dichoPorElCliente(texto: string | null | undefined): string {
  const t = texto ?? "";
  const audio = /\[Mandó un audio que dice: «([\s\S]*)»\]/.exec(t);
  return (audio ? audio[1] : t).trim();
}
