// 5/12 (Hilda AS-00217 «Va a es Puerto Rico 2449…», Cristina AS-00219 «Va a Te lo transfiero el 14…»):
// el texto del cliente se repetía tal cual. Se saca el «la dirección es» y, si no parece una dirección, no se repite.
export function direccionParaMostrar(direccion: string): string {
  const d = direccion
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:(?:la|mi)\s+)?direcci[oó]n\s*(?:es\s*)?:?\s*/i, "")
    .replace(/^(?:es|en)\s+/i, "")
    .trim();
  if (!d || /\b(transfier\w*|transfer\w*|traes|traés|llev[aá]s|pago|pag[oá]s|cuando|semana)\b/i.test(d)) return "la dirección que nos pasaste";
  return d.slice(0, 120);
}
