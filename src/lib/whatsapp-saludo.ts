// El mensaje que llega escrito cuando alguien toca «WhatsApp» en la web.
//
// «Hola! Tengo una consulta sobre Acopio Saludable» no le dice nada al vendedor: arranca con
// «¿en qué te ayudo?» y la charla pierde un paso. Si en cambio llega con lo que estaba mirando,
// el vendedor arranca vendiendo: da el precio y ofrece separarlo.

export const SALUDO_GENERAL = "Hola! Quiero hacer un pedido 🛒";

/** Arma el mensaje según la página y el título que la persona tenía delante. */
export function mensajeSegun(ruta: string, titulo: string | null | undefined): string {
  const t = (titulo ?? "").replace(/\s+/g, " ").trim().slice(0, 90);
  if (ruta.startsWith("/producto/") && t) return `Hola! Quiero ${t}. ¿Me ayudás con el pedido?`;
  if (ruta.startsWith("/combos/") && t) return `Hola! Me interesa el ${/^combo/i.test(t) ? t : `combo ${t}`}. ¿Me lo separás?`;
  if (ruta.startsWith("/nichos/") && t) return `Hola! Tengo un negocio y me interesa el pedido para ${t.replace(/^pedido (sugerido )?para /i, "")}.`;
  if (ruta.startsWith("/carrito") || ruta.startsWith("/checkout")) return "Hola! Tengo el pedido armado en la web, ¿me ayudás a cerrarlo?";
  if (ruta.startsWith("/combos")) return "Hola! Quiero ver qué combo me conviene 🛒";
  if (ruta.startsWith("/ofertas")) return "Hola! Quiero aprovechar las ofertas 🛒";
  return SALUDO_GENERAL;
}

/** Cambia el texto de un link de wa.me sin tocar el número. Con %20 y no «+»: WhatsApp no siempre lee el «+» como espacio. */
export function conMensaje(href: string, mensaje: string): string {
  const base = href.split("?")[0];
  return `${base}?text=${encodeURIComponent(mensaje)}`;
}

// 18/12 (Santiago): el bot ya no se presenta como asistente ni nombra bot o IA: contesta directo, como cualquier
// mensaje de Acopio, y lo que va firmado se firma «Nico». Si el cliente pregunta derecho si es un bot o una persona,
// nunca dice que es humano: «Te responde el sistema de Acopio…» y la charla pasa a una persona (asistente.ts).
// El saludo de la primera respuesta varía entre charlas para que no sea siempre la misma frase.
export const SALUDOS = ["¡Hola!", "¡Hola, qué tal!", "¡Buenas!", "¡Hola! ¿Cómo estás?", "¡Hola! Gracias por escribirnos."] as const;
export const FIRMA = "Nico";

/** Un saludo por charla, siempre el mismo para el mismo cliente (así no cambia a mitad de charla). Puro. */
export function saludoPara(semilla: string | null | undefined): string {
  const s = semilla ?? "";
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SALUDOS[h % SALUDOS.length];
}

/** La primera respuesta: si el texto no saluda, se le pone el saludo de esta charla. Sin presentarse como asistente. */
export function conPresentacion(texto: string, semilla?: string | null): string {
  const t = texto.trim().replace(/\s*Te habla el asistente de Acopio 🤖\.?\s*/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return t;
  if (/^¡?(hola|buenas|buen d[ií]a|buenas (tardes|noches))\b/i.test(t)) return t;
  return `${saludoPara(semilla)} ${t.charAt(0).toUpperCase()}${t.slice(1)}`;
}

/** Firma de los cierres (pedido confirmado). */
export const conFirma = (texto: string): string => (/\bNico\s*$/.test(texto.trim()) ? texto : `${texto.trim()}\n${FIRMA}`);
