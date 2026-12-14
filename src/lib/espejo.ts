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
