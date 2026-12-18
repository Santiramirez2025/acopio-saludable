// 17/12 (Maru: «el mix de frutos secos pero sin pasas» → le salió la foto de las pasas; otro cliente: «no quiero
// dátiles» → la ficha de los dátiles). Cuando el cliente dice que NO quiere algo, no se le muestra eso: ni la ficha
// con botón ni la foto. Lo atiende el vendedor, que entiende la negación y ofrece otra cosa.

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** «Sin sal», «sin semilla», «sin TACC» describen el producto que sí quiere: no son un rechazo. */
const ATRIBUTO = /^(sal|semillas?|tacc|azucar|gluten|carozo|cascara|pelar|tostar|cargo|apuro|problemas?|envio|costo|minimo|compromiso|conservantes?|aditivos?|lactosa|endulzar|dudas?|stock|nada)$/;
const VACIAS = new Set(["los", "las", "el", "la", "de", "del", "con", "que", "un", "una", "unos", "unas", "mas", "nada", "eso", "esos", "esas", "ese", "esa", "lo", "le", "me", "te", "y", "ni", "o", "por", "favor", "gracias", "pero", "si", "es", "son", "ya"]);
const NIEGA = /\b(?:sin|no (?:quiero|queria|quisiera|me gustan?|como|consumo|puedo comer|llevo|me pongas|le pongas)|que no (?:tenga|traiga|lleve|venga con|incluya)|sac(?:a|ar)(?:le|me|les)?|quit(?:a|ar)(?:le|me|les)?|en (?:vez|lugar) de|menos)\b((?:\s+[a-zñ]+){1,4})/g;

/** Lo que el cliente dijo que no quiere, en singular y sin tildes: «no quiero dátiles ni pasas» → ["datil", "pasa"]. */
export function productosNegados(texto: string): string[] {
  const t = plano(texto);
  const fuera: string[] = [];
  for (const m of t.matchAll(NIEGA)) {
    for (const w of m[1].trim().split(/\s+/)) {
      if (VACIAS.has(w)) continue;
      if (ATRIBUTO.test(w)) break;
      if (w.length < 4) continue;
      fuera.push(w.replace(/(es|s)$/, (f) => (f === "es" && /[lrnz]es$/.test(w) ? "" : f === "s" ? "" : f)));
    }
  }
  return [...new Set(fuera)];
}

export const niegaProducto = (texto: string): boolean => productosNegados(texto).length > 0;

/** ¿Este texto (el pie de una foto, el nombre de un producto) nombra algo que el cliente dijo que no quiere? */
export function nombraLoNegado(pie: string, entrante: string): boolean {
  const p = plano(pie);
  // 18/12 (revisión): «sin maní» → salía la foto del Mix clásico, que trae maní. Lo que trae cada foto, aunque no lo nombre.
  const trae = TRAE.filter(([re]) => re.test(p)).flatMap(([, xs]) => xs);
  return productosNegados(entrante).some((w) => p.includes(w) || trae.includes(w));
}

/** Lo que trae lo que muestra una foto aunque el pie no lo diga. */
const TRAE: [RegExp, string[]][] = [
  [/mix clasico|mix de frutos secos|armamos tu mix/, ["mani", "pasa", "girasol"]],
  [/trio de frutos/, ["datil", "pasa", "mani"]],
];

/**
 * 18/12 (revisión): «quiero el trío pero sin dátiles» → el vendedor le cambió los dátiles por más mix al mismo precio,
 * pero el pedido quedó como el Trío de siempre y se iba a armar con dátiles. Lo que pidió sacar en la charla va
 * anotado en el pedido, arriba, para armar la bolsa bien. Mira los últimos mensajes del cliente.
 */
export function notaDeCambios(mensajesCliente: string[]): string | null {
  const fuera = [...new Set(mensajesCliente.slice(-10).flatMap((t) => productosNegados(t)))];
  return fuera.length ? `⚠️ CAMBIO PEDIDO POR EL CLIENTE: SIN ${fuera.join(", ").toUpperCase()}. Mirá la charla para ver con qué se reemplazó.` : null;
}
