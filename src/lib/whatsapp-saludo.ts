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

/** La primera respuesta de la charla avisa, en media frase, que atiende una IA y que puede preguntar lo que quiera. */
// 17/11 (Santiago: «sin molestar con tanto texto»): media línea, no una frase entera.
export const PRESENTACION_IA = "Te habla el asistente de Acopio 🤖.";

export function conPresentacion(texto: string): string {
  const t = texto.trim();
  if (!t || t.includes("asistente con IA") || t.includes("asistente de Acopio")) return t;
  // El saludo es solo «Hola» y el nombre: corta en «!», «,» o un punto que no sea parte de un precio.
  // Antes cortaba en el primer punto y partía «$28.500» en «$28. Soy el asistente… 500».
  // 5/12 (Nelly, Liliana): «¡Hola, Nelly! Son…» cortaba en la coma y quedaba «…🤖. Nelly! Son…»; la coma
  // seguida de un nombre y «!» es parte del saludo.
  const saludo =
    t.match(/^¡?hola,\s*[A-Za-zÁÉÍÓÚÑáéíóúñü][^!?,.\n\d$]{0,30}!\s*/i)?.[0] ??
    t.match(/^¡?hola\b[^!?,.\n\d$]{0,40}(?:[!,]|\.(?!\d))?\s*/i)?.[0];
  if (saludo) {
    const resto = t.slice(saludo.length).trim();
    const cabeza = saludo.trim().replace(/,$/, "!").replace(/^(¡?hola),\s*/i, "$1 ");
    return `${cabeza} ${PRESENTACION_IA} ${resto.charAt(0).toUpperCase()}${resto.slice(1)}`.trim();
  }
  return `¡Hola! ${PRESENTACION_IA} ${t}`;
}
