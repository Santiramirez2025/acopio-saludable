// Asistente de la tienda: responde con reglas y con datos reales de la configuración y del catálogo.
// No usa un modelo de lenguaje: así nunca inventa precios, plazos ni propiedades de un producto.

export type Intencion = "saludo" | "envio" | "pago" | "minimo" | "domingo" | "cambios" | "congelados" | "sintacc" | "negocio" | "combos" | "humano" | "pedido" | "salud" | "gracias" | "buscar";

export function normalizar(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ").trim();
}

// El orden importa: salud va primero para no contestar nunca una consulta médica con un producto.
const REGLAS: [Intencion, RegExp][] = [
  // "sirve para" solo cuenta si lo que sigue es del cuerpo: "me sirve para casa" es una compra,
  // no una consulta de salud, y contestarle "consultá a tu médico" es perder la venta.
  ["salud", /\b(cura|curar|dolor|dolores|enfermedad|diabet|presion|colesterol|ansiedad|insomnio|dormir|adelgaz|bajar de peso|engorda|embaraz|dosis|cuanto tomo|como se toma|como tomar|contraindic|efectos secundarios|efecto secundario|medic|artritis|calambre|estrenimiento|depres|tiroides|cancer|inflama|corazon|higado|rinon|intestin|digest|defensas|inmun|hormon|glucemia|azucar en sangre|(sirve|sirven|es bueno|son buenos|es buena|son buenas) para (el|la|los|las|mi|tu|su)? ?(salud|cuerpo|piel|pelo|cabello|huesos|articulac|muscul|cerebro|memoria|vista|sangre|estomago|panza|energia|rendimiento|recuperar))/],
  ["humano", /\b(humano|persona|asesor|vendedor|alguien|hablar con|whatsapp|wasap|telefono|llamar|contacto|contactar|mail|correo)/],
  ["pedido", /\b(mi pedido|mi compra|seguimiento|donde esta|estado del pedido|numero de pedido|ya pague|no me llego|no llego)/],
  ["domingo", /\b(domingo|domingos|feriado|feriados|fin de semana|sabado|sabados|horario|horarios|atienden|abren)/],
  ["congelados", /\b(congelad|frio|freezer|cadena de frio)/],
  ["cambios", /\b(devol|devuelv|cambio|cambiar|arrepent|reembolso|reclamo|vino roto|vino mal|vencid|garantia)/],
  ["minimo", /\b(minimo|minima|monto minimo|compra minima|cuanto tengo que comprar|puedo comprar poco|una unidad|por unidad|por menor)/],
  ["pago", /\b(pago|pagar|pagos|tarjeta|credito|debito|cuotas|transferencia|transferir|efectivo|mercado pago|mercadopago|alias|cbu|descuento|factura)/],
  ["envio", /\b(envio|envios|enviar|envian|entrega|entregan|entregas|llega|llegan|llevan|demora|demoran|tarda|tardan|cuanto sale el envio|costo de envio|correo|retiro|retirar|reparto|zona|zonas|codigo postal|interior|todo el pais|carlos paz|cordoba|punilla)/],
  ["sintacc", /\b(sin tacc|celiac|celiaco|celiaca|gluten|sin gluten)/],
  ["negocio", /\b(negocio|hotel|hoteles|cabana|cabanas|gimnasio|kiosco|almacen|cafeteria|panaderia|rotiseria|reventa|revender|mayorista|por mayor|emprendimiento)/],
  ["combos", /\b(combo|combos|pack|packs|promo|promos|promocion|oferta|ofertas)/],
  ["gracias", /^(gracias|muchas gracias|genial|perfecto|listo|ok|oka|dale|buenisimo)\b/],
  ["saludo", /^(hola|holis|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|hey)\b/],
];

/**
 * Pide hablar con una persona, dicho de verdad. Más estricto que la intención «humano» de la web:
 * en WhatsApp «te escribo por whatsapp», «sos vendedor?» o «mandame el contacto» no son pedir una persona,
 * y derivar ahí deja la venta tirada.
 */
/** 16/12 (Sebas R): «Asesor», así, solo. No se le pregunta de nuevo qué necesita: pasa al equipo a la primera. */
export function pideAsesorSeco(texto: string): boolean {
  return /^(un |una |con (un |una )?|quiero (un |una )?|pasame con (un |una )?)?(asesor|asesora|vendedor|vendedora|operador|operadora|humano|persona|atencion)[\s.!¡]*$/.test(normalizar(texto ?? "").trim());
}

export function pidePersona(texto: string): boolean {
  return /\b(humano|una persona|persona real|persona de verdad|una maquina|un robot|no (quiero|me gusta) (hablar|que me conteste) con (un|una) (bot|robot|maquina)|no i ?a\b|un asesor|una asesora|hablar con|atencion personalizada|llamame|me llaman|me podes llamar|quiero que me llamen)\b/.test(normalizar(texto));
}

/**
 * Pregunta si del otro lado hay una persona o un robot («¿sos humano?», «no sos un asistente humano, verdad?»,
 * «te pregunté si sos humano o no»). No es pedir una persona: se le contesta la verdad en una línea (15/12, Leoncito:
 * lo preguntó dos veces y el bot le dijo «le paso tu mensaje al equipo»).
 */
/**
 * 16/12 (Esther 299: «No suspendelo» → el bot le contestó «¿Te sirve ese día?»; José María 287: «suspende el pedido»).
 * Santiago: «si te dicen suspenderlo, lo suspendemos, no le damos vuelta». Ojo: «cancelo en efectivo» es pagar,
 * por eso «cancelar» solo cuenta con el pedido como objeto.
 */
export function pideSuspender(texto: string): boolean {
  const t = normalizar(texto ?? "");
  if (!t || t.length > 200) return false;
  if (/\bno (lo |la |me lo )?(suspendas|canceles|anules|suspendan|cancelen|anulen)\b|\bno quiero (suspender|cancelar|anular)/.test(t)) return false;
  if (/\bsuspend\w+/.test(t)) return true;
  if (/\b(cancel|anul)(alo|ala|enlo|enla|arlo|arla|a el pedido|ar el pedido|o el pedido|en el pedido|a mi pedido|ar mi pedido|o mi pedido|a la compra|ar la compra|o la compra)\b/.test(t)) return true;
  return /\b(ya no lo quiero|no lo quiero mas|dejalo sin efecto|dalo de baja)\b/.test(t);
}

export function preguntaSiEsHumano(texto: string): boolean {
  const t = normalizar(texto ?? "");
  if (!t || t.length > 140) return false;
  if (/\b(quiero|prefiero|necesito|pasame|comunicame) (hablar )?(con )?(una persona|un humano|alguien|un asesor)/.test(t)) return false;
  return /\b(sos|eres|hablo con|estoy hablando con|hablaba con|me atiende|me contesta|me responde)\b.{0,40}\b(humano|humana|robot|bot|maquina|persona|ia|inteligencia artificial)\b/.test(t);
}
export const RESPUESTA_NO_SOY_HUMANO = "Soy un asistente automático de Acopio 🤖, no una persona. Si preferís que te escriba alguien del equipo, decime y te escriben por acá.";

/**
 * Una respuesta automática de otro negocio («soy el asistente virtual de…», «en breve te respondemos»).
 * Si el vendedor le contesta, los dos bots se hablan en bucle: para WhatsApp eso es spam.
 */
export function esRespuestaAutomatica(texto: string): boolean {
  return /\b(asistente virtual|respuesta automatica|mensaje automatico|soy (el|la|un|una) (asistente|bot)|gracias por comunicarte|motivo de (tu|su) consulta|antes de coordinar (tu|su) consulta|no estare atendiendo|respondere todos los mensajes|te responderemos|en cuanto pueda (te )?respond|apenas se desocupe|redacta un mensaje breve|actualmente estoy en consulta|gracias por (tu|su) mensaje|(te|le|les) (responderemos|respondemos|contestamos|contestaremos) (a la brevedad|lo antes posible|en breve|pronto|apenas podamos)|(a la brevedad|lo antes posible|en breve|apenas podamos) (te|le|nos) (respondemos|responderemos|contactamos|comunicamos|contestamos|pondremos en contacto)|en breve (te|le|nos) (responde|contesta|comunica)|a la brevedad (te|le) (responde|contesta)|fuera (del|de) horario|nuestro horario de atencion es|este es un mensaje automatico|no respondas? a este|canal de notificaciones|este (numero|canal) no (recibe|acepta|responde)|no (recibimos|leemos) (mensajes|respuestas) (en|por) este)/.test(normalizar(texto));
}

/**
 * Instagram y Messenger (30/11, Martín: @elbajobar y @elverraco.vcp): los negocios que prospectamos tienen
 * su propia respuesta automática («reservas únicamente por…») y la repiten cada vez que les escribimos.
 * Si el vendedor les contesta, es bot contra bot. Es autorespuesta si lo dice el texto, o si es el mismo
 * mensaje que ya mandaron en las últimas 24 h (`anteriores`). Solo para redes: en WhatsApp un cliente que
 * repite «hola» o «precio» es una persona y se lo atiende.
 */
export function esAutorespuestaEnRedes(texto: string, anteriores: string[] = []): boolean {
  if (esRespuestaAutomatica(texto)) return true;
  const t = normalizar(texto).replace(/\s+/g, " ").trim();
  if (/\b(reservas?|pedidos|turnos|consultas) (unicamente|solamente|solo|exclusivamente) (por|al|a traves|via|en)\b|\b(unicamente|solamente|exclusivamente) (por|al|via) (whatsapp|wpp|wsp|telefono|llamada|mail|correo|dm|privado|web)\b|\b(no (tomamos|aceptamos|respondemos)|no se (toman|aceptan|responden)) (reservas|pedidos|consultas|mensajes) (por|en) (aca|este medio|instagram|ig|dm|mensaje)|\bpara (reservas|pedidos|consultas)[ ,]+(comunicate|comuniquese|escribinos|escribenos|llamanos|contactanos)\b/.test(t)) return true;
  if (t.length < 12) return false; // «hola», «precio?»: dos veces seguidas lo dice una persona
  return anteriores.some((a) => normalizar(a).replace(/\s+/g, " ").trim() === t);
}

/**
 * Lugares de Córdoba cuyo nombre contiene una palabra de salud. 15/11: Atilio, del anuncio del Trío,
 * mandó su dirección («Avenida Cura Brochero 728, San Antonio de Arredondo») y el bot le contestó
 * «sobre salud no te puedo aconsejar»: una venta lista frenada por el nombre de una calle.
 * Se sacan antes de buscar la intención; una consulta de salud de verdad sigue detectándose.
 */
const LUGARES_CON_PALABRA_DE_SALUD = /\b(cura brochero|villa cura brochero|villa dolores|sagrado corazon|barrio corazon de maria)\b/g;

/**
 * 4/12 (Revisor de calidad): Sandra escribió «más tarde me dan el parte médico» (su mamá está en terapia) y el bot le
 * contestó «qué bueno que te estés cuidando… consultá a tu médico» con el aviso de suplementos. El parte médico de un
 * familiar es una novedad, no una consulta de salud: se saca antes de buscar la intención.
 */
const NOVEDAD_MEDICA_DE_OTRO = /\b(el )?parte (del )?medico\b/g;

/** El aviso de salud ya salió en esta charla: no se repite igual (4/12: a Mario le llegó dos veces seguidas). */
export function yaDijoAvisoSalud(textosDelBot: string[]): boolean {
  return textosDelBot.some((t) => /sobre salud no te puedo aconsejar/i.test(t));
}

export function detectar(texto: string): Intencion {
  const t = normalizar(texto).replace(LUGARES_CON_PALABRA_DE_SALUD, " ").replace(NOVEDAD_MEDICA_DE_OTRO, " ").replace(/\s+/g, " ").trim();
  for (const [intencion, re] of REGLAS) if (re.test(t)) return intencion;
  return "buscar";
}

const VACIAS = new Set("a al algo algun alguna busco buscando con cual cuales cuanto cuesta cuestan dame de del el ella en es esta este hay la las le lo los me mi necesito para por precio precios que quiero quisiera se si son su tenes tienen tiene un una unas unos vende venden vendes y o sale salen comprar compro kilo kilos kg gramos gr medio".split(" "));

/** Palabras con las que buscar en el catálogo, con su forma en singular. */
/**
 * Cómo escribe la gente lo que sí tenemos. 11/11: Daniel pidió «nuez maní cagu» y el vendedor le dijo
 * «no tenemos cajú solo», con el cajú W4 publicado a $23.500. Se perdió la venta por una letra.
 */
const MAL_ESCRITAS: Record<string, string> = { cagu: "caju", cayu: "caju", kaju: "caju", cashu: "caju", cajus: "caju", cagus: "caju", nues: "nuez", almendr: "almendra", almendas: "almendras", dactiles: "datiles" };

/**
 * 2/12 (Eduardo, La Calera, cliente que ya compró): «necesito pasas de higos» → «No tenemos pasas de higos», con los
 * higos negros secos publicados ($22.500 el kilo). «Pasa(s) de X» se buscaba como «pasa» Y «higo»: ningún producto trae
 * las dos palabras y en el respaldo las pasas de uva llenaban los resultados. Para el cliente, «pasa de higo» es el higo
 * seco (igual con ciruela, damasco o arándano): se busca la fruta. «Pasas de uva» queda como está.
 */
const PASA_DE_FRUTA = /\bpasas? de (higos?|ciruelas?|damascos?|arandanos?|duraznos?)\b/g;

export function palabrasClave(texto: string): string[][] {
  return normalizar(texto)
    .replace(PASA_DE_FRUTA, "$1")
    .split(" ")
    .map((p) => MAL_ESCRITAS[p] ?? p)
    .filter((p) => p.length > 2 && !VACIAS.has(p))
    .slice(0, 4)
    .map((p) => [...new Set([p, p.replace(/ces$/, "z"), p.replace(/(es|s)$/, ""), p.replace(/s$/, "")])].filter((v) => v.length > 2));
}
