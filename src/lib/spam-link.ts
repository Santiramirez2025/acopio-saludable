/** Un link que no es nuestro ni de un mapa o una red, junto con una promesa de plata. Puro. */
export function esSpamConLink(texto: string): boolean {
  const links = texto.match(/https?:\/\/[^\s]+/gi) ?? [];
  if (!links.length) return false;
  const propio = /acopiosaludable\.com|google\.|goo\.gl|maps|wa\.me|whatsapp|instagram|facebook|fb\.|mercadolibre|mercadopago|mpago|viacargo|correoargentino|youtu|tiktok/i;
  if (links.some((l) => propio.test(l))) return false;
  return /\b(recib[ií]|gan[eéaá]\w*|cobr[eé]|prob[aá]lo|bono|premio|sorteo|casino|apuest\w*|invert[ií]\w*|pr[eé]stamo)\b|\$\s?\d/i.test(texto);
}
