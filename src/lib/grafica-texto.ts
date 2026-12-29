// Texto de la gráfica del día siguiente (puro: se prueba sin base).
// 30/11 (Cerrador 13:14): el envío de las 11:20 le ofreció a ~25 charlas el Trío «con 1 de dátiles» (no hay dátiles
// esta semana) y «En Carlos Paz te lo llevamos por $3.000 y lo pagás cuando te llega» a gente de otras provincias,
// que por correo paga antes. Ahora la composición sale de REEMPLAZO_HOY y la entrega, de la zona que la persona dijo.

import { zonaDeLugar, type Zona } from "./envio-zona";

// 2/12 (Nico, gráfica de las 11:20): a quien preguntó «Reparto en Córdoba?» le salió «Te lo mandamos por correo»,
// porque «Córdoba» solo matcheaba la provincia. En el chat, «soy de Córdoba» es la ciudad (el bot ya le había
// ofrecido el viaje del viernes). Solo cuando el mensaje no nombra otra localidad: «Villa María, Córdoba» sigue
// siendo correo.
const RELLENO = new Set(["hola", "buenas", "buen", "dia", "dias", "soy", "yo", "vivo", "estoy", "d", "de", "del", "desde", "en", "a", "al", "para", "la", "el", "reparto", "reparten", "repartis", "envio", "envios", "envian", "hacen", "llegan", "llegas", "llevan", "mandan", "y", "ciudad", "aca", "aqui", "si", "ok", "gracias", "tambien", "hasta"]);

function esCordobaSola(texto: string): boolean {
  const palabras = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-zñ]+/).filter(Boolean);
  if (!palabras.includes("cordoba")) return false;
  return palabras.every((w) => w === "cordoba" || RELLENO.has(w) || /^hola+$/.test(w));
}

/** La zona de la última localidad que nombró la persona (mensajes separados por « | », del más viejo al más nuevo). */
export function zonaDeLoDicho(dicho: string | null | undefined): Zona {
  const partes = (dicho ?? "").split(" | ").reverse();
  for (const t of partes) {
    const z = zonaDeLugar(t, null);
    if (z?.tipo === "correo" && esCordobaSola(t)) return { tipo: "capital" };
    if (z) return z;
  }
  return null;
}

/** Cómo le llega, según la zona. Sin zona conocida no se nombra Carlos Paz ni el pago al recibir: se pregunta. */
export function entregaSegunZona(zona: Zona): string {
  if (zona?.tipo === "propia") return "Te lo llevamos nosotros a tu casa y lo pagás cuando te llega.";
  if (zona?.tipo === "capital") return "A Córdoba te lo llevamos nosotros en el viaje y lo pagás cuando te llega.";
  if (zona?.tipo === "correo") return "Te lo mandamos por Vía Cargo o Correo Argentino y el envío va a tu cargo.";
  return "Contame de qué ciudad sos y te paso el envío.";
}

export function textoTrioGrafica(nombre: string, zona: Zona, reemplazo: string | undefined): string {
  const trae = reemplazo
    ? "1 kg de mix con cajú y girasol, 1 de pasas y 1 de granola (esta semana va con granola en lugar de dátiles)"
    : "1 kg de mix con cajú y girasol, 1 de dátiles y 1 de pasas";
  const cierre = zona ? "¿Te lo anoto?" : "";
  return `¡Hola${nombre ? ` ${nombre}` : ""}! Te escribe Nico, de Acopio 🙂 El más pedido de la semana es el Trío: ${trae}, $29.900. ${entregaSegunZona(zona)}${cierre ? ` ${cierre}` : ""}`;
}

export function textoPromoGrafica(nombre: string, titulo: string, zona: Zona): string {
  return `¡Hola${nombre ? ` ${nombre}` : ""}! Te escribe Nico, de Acopio 🙂 Te dejo la promo de la semana: ${titulo}. ${entregaSegunZona(zona)}${zona ? " ¿Te guardo uno?" : ""}`;
}

// 8/12 (Martín): en 7 días la gráfica salió 110 veces con la promo de la semana (el Kit Regalo de $99.000): 20
// contestaron y 0 compraron. 63 de esas 110 personas venían de un anuncio del Trío de $24.000 (saltar a un producto
// 4 veces más caro) y 40 de un anuncio del mismo Kit (se les repetía lo que ya no compraron). Con el Trío salió 7
// veces y contestaron las 7. Prueba controlada, una sola variable (qué pieza va):
// - Quien vino de un anuncio del Kit y la promo es el Kit: va el Trío (no se le repite lo que ya no compró).
// - El resto se reparte por el último dígito del teléfono: par → Trío, impar → promo de la semana.
// El brazo queda en el id del mensaje (graf.<tel>.<ts>.<brazo>) para medir respuestas y compras a 72 h.
const ES_KIT = /\bkit\b|99\.000|regal[aá] un negocio|se paga solo/i;

export type Brazo = "trio" | "promo" | "trio-kit";

export function brazoGrafica(telefono: string, anuncio: string | null | undefined, tituloPromo: string | null | undefined): Brazo {
  if (!tituloPromo) return "trio";
  if (ES_KIT.test(anuncio ?? "") && ES_KIT.test(tituloPromo)) return "trio-kit";
  const ultimo = Number((telefono.match(/\d(?=\D*$)/) ?? ["1"])[0]);
  return ultimo % 2 === 0 ? "trio" : "promo";
}
