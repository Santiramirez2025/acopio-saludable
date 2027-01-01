// 29/12 (Santiago: bot gratis que convierta más). Prueba de punta a punta con el simulador: el primer mensaje y la zona
// andaban, pero lo que se pregunta justo antes de comprar («¿cómo pago?», «¿cuándo llega?», «es caro», «quiero 2»)
// recibía «En un rato te escribimos». Respuestas fijas y cortas, que terminan en el paso siguiente de la venta.
// Solo cosas ciertas y vigentes: pago al recibir en Córdoba y Carlos Paz, pago antes afuera, reparto lunes a sábado.

import { ciudadDicha, nombraOtraProvincia } from "./ciudad-sin-ia";
import { textoCorreo5kg, textoEnvioCorreo } from "./costo-correo";
import { PRECIO_CHAT } from "./precio-chat";
import type { Boton } from "./whatsapp-interactivo";

type Turno = { de: string; texto: string };

const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,;:!¡¿?()"]/g, " ").replace(/\s+/g, " ").trim();

// Ojo: pesos() escribe «$ 29.900» con espacio duro (U+00A0). Por eso \s y no un espacio: con « ?» no se reconocía nunca.
/** Lo que dice el bot al cotizar con reparto propio. Con cantidad si son más de uno. Lo lee direccion-sin-ia.ts. */
export const COTIZO = /Son (?:(\d+) Tríos: )?\$\s?[\d.]+ \+ \$\s?([\d.]+) de envío = \$\s?[\d.]+, y lo pagás cuando te llega\. ¿Me pasás calle, número y barrio\?/;
/** Cierre de estas respuestas cuando ya se cotizó: vuelve a pedir la dirección, y la dirección crea el pedido. */
export const SIGUE_DIRECCION = "Para dejártelo agendado, ¿me pasás calle, número y barrio?";

const AFUERA = /te lo mandamos por Vía Cargo o Correo Argentino/;

export type Etapa = { tipo: "local"; costo: number; cantidad: number } | { tipo: "afuera"; lugar: string } | { tipo: "sin-ciudad" };

export function etapaDeVenta(historial: Turno[]): Etapa {
  for (let i = historial.length - 1; i >= Math.max(0, historial.length - 12); i--) {
    const h = historial[i];
    if (h.de !== "acopio") continue;
    const m = h.texto.match(COTIZO);
    if (m) return { tipo: "local", costo: Number(m[2].replace(/\./g, "")), cantidad: Number(m[1] ?? 1) };
    if (AFUERA.test(h.texto)) {
      const dijo = [...historial.slice(0, i)].reverse().find((x) => x.de === "yo")?.texto ?? "";
      return { tipo: "afuera", lugar: dijo.replace(/[~|\n]/g, " ").trim().slice(0, 60) || "A confirmar" };
    }
  }
  return { tipo: "sin-ciudad" };
}

/** Sale de la tarifa de MiCorreo (ver costo-correo.ts). */
export const ENVIO_AFUERA_APROX = `El envío va a tu cargo: ${textoCorreo5kg()}. Es por paquete, así que conviene juntar varias cosas.`;

/** «Aceptás Mercado Pago», «Trabajás con transferencia», «Abono cuando lo recibo?». */
const PAGO = /\b(acept\w*|trabaj\w*|tom(as|an)|reciben|pag\w*|abon\w*)\b.*\b(mercado ?pago|m ?p|transferencias?|tarjetas?|efectivo|debito|credito|cuotas|al recibir|(cuando|al) (me |lo )?(llega|llegue|recib\w*|entreg\w*))\b|\b(formas?|medios?) de pago\b/;

/** 1/1: la gente que se despide recibía «Ya te contesto por acá» y quedaba esperando. Un cierre amable y nada más. */
export function despedida(texto: string): boolean {
  const t = limpio(texto);
  if (!t || t.length > 140 || /[?¿]/.test(texto) || /\b(cargo|soy|somos|vivo|estoy (en|de))\b/.test(t)) return false;
  return (
    /^(no (quiero nada|compro|por ahora|gracias)|ah?h? no|ha no|dejalo|dejelo|dejala|nada|adios|chau|sera en otro momento|en otro momento|otra vez sera|me encantaria pero no+|por ahora no)\b.*$/.test(t) && !/\b(pero|quiero (el|la|un|una|los|las))\b(?! no+\b)/.test(t) ||
    /\b(te|le|les) agradezco\b.*\b(no|menor|menos|mas barat\w*|precio)\b|\bgracias\b.*\b(no me (con|com)(viene|bine)|no me sirve|mas barato)\b|\b(consigo|consegui|compro|sale|salen) (a |mas |por )?(menor|menos|mas barat\w*|mas car\w*)\b.*|^(uh*|huy|uy)?\s*(uhuh )?lejisimos$/.test(t) && !/\b(cuanto|quiero)\b/.test(t)
  );
}

export type RespuestaSinIA = { texto: string; botones?: Boton[]; persona?: boolean };

export function respuestaSinIA(c: { texto: string; historial: Turno[]; pesos: (n: number) => string }): RespuestaSinIA | null {
  const t = limpio(c.texto);
  if (!t || t.length > 220) return null;
  // «Mandame también el kilo de avena… ¿cuándo llega?»: es un pedido, no una pregunta suelta.
  if (/\b(tambien|sumame|agregame|sumale|agregale)\b/.test(t)) return null;

  // Valen en cualquier momento.
  if (/\b(numero|nro|codigo) de (guia|seguimiento)\b|\bseguimiento del (envio|pedido)\b/.test(t)) return { texto: "Ya lo busco y te lo paso por acá.", persona: true };
  if (/\b(hablar|atienda|atender|comunicar\w*) (con )?(una persona|alguien|un humano|un asesor|una asesora|un vendedor)\b|\bsos un (robot|bot)\b/.test(t)) return { texto: "Dale, te escribe una persona del equipo por acá.", persona: true };

  // 29/12 (Arminda, Tucumán): «Ok gracias, no hago transferencias, gracias x su tiempo» recibía «En un rato te escribimos con los precios».
  if (!/[?¿]/.test(c.texto) && (/\bgracias\b.*\b(por|x) (su|tu|el) (tiempo|atencion)\b/.test(t) || /\bno (hago|uso|manejo|tengo) transferencias?\b.*\bgracias\b|\bgracias\b.*\bno (hago|uso|manejo|tengo) transferencias?\b/.test(t)))
    return { texto: "¡Gracias por escribirnos! Cualquier cosa, acá estamos." };

  // 29/12 (Cristina): «Ok. FELIZ AÑO NUEVO» recibía una espera.
  if (/\b(feliz (ano|navidad)|felices fiestas|feliz 2027|buen ano|prospero ano)\b/.test(t) && t.length < 80 && !/[?¿\d]/.test(c.texto.replace(/2027/g, ""))) return { texto: "¡Gracias, muy felices fiestas para vos también! 🥂" };
  // 29/12 (Dani, Río Tercero): «¿Cobran envío?» sin nada antes.
  if (!c.historial.some((h) => h.de === "acopio") && /\b(cobran|cuanto (sale|cuesta|es|cobran)|cuanto) (el |de |por )?(envios?|flete)\b/.test(t)) return { texto: `En Córdoba y Carlos Paz el envío son $ 5.000 y pagás cuando te llega. Al resto del país, ${textoCorreo5kg()}. ¿De qué ciudad sos?` };

  if (despedida(c.texto)) return { texto: "¡Gracias por escribirnos! Cualquier cosa, acá estamos." };
  const nuestros = c.historial.filter((h) => h.de === "acopio").slice(-8);
  // 1/1: cómo se paga y cuánto sale el envío se contesta aunque no se haya hablado del Trío («Aceptas mercado pago?» quedó mudo).
  if (nuestros.length && !nuestros.some((h) => /\bTr[ií]o\b/.test(h.texto))) {
    const suya = nombraOtraProvincia(c.texto);
    if (suya && (PAGO.test(t) || /\b(envios?|enviar|flete|mandan?)\b/.test(t))) return { texto: `A ${suya} te lo mandamos por Vía Cargo o Correo Argentino, y se paga por transferencia antes de despachar. El envío va a tu cargo: ${textoEnvioCorreo(suya)}, hasta 5 kg. ¿Qué te gustaría llevar?` };
    if (PAGO.test(t)) return { texto: "En Córdoba y Carlos Paz lo pagás cuando te llega, en efectivo o por transferencia (también desde Mercado Pago). Al resto del país, por transferencia antes de despachar. ¿De qué ciudad sos?" };
    if (/\b(cuanto|cuesta|sale|precio|costo|valor|cobran)\b/.test(t) && /\b(envios?|flete)\b/.test(t)) return { texto: `En Córdoba y Carlos Paz el envío son $ 5.000. Al resto del país, ${textoCorreo5kg()}. ¿De qué ciudad sos?` };
  }
  // El resto, solo si ya le ofrecimos el Trío: al primer mensaje le contesta la oferta con foto y botones.
  if (!nuestros.some((h) => /\bTr[ií]o\b/.test(h.texto))) return null;
  // Si lo último fue una lista por kilo, se habla de otra cosa.
  if (/precios por kilo|^Sí, tenemos:/i.test(nuestros[nuestros.length - 1]?.texto ?? "")) return null;

  const e = etapaDeVenta(c.historial);
  const precio = PRECIO_CHAT["trio-de-frutos-secos"] ?? 0;
  if (!precio) return null;
  // Si ya dijo de dónde es, el precio de su provincia y no el rango del país.
  const dicha = e.tipo === "afuera" ? ciudadDicha(e.lugar, () => 0) : null;
  const AFUERA_APROX = dicha?.tipo === "correo" ? `El envío va a tu cargo: por Correo Argentino, ${textoEnvioCorreo(dicha.provincia)}. Es por paquete, así que conviene juntar varias cosas.` : ENVIO_AFUERA_APROX;
  const sigue = e.tipo === "local" ? SIGUE_DIRECCION : e.tipo === "afuera" ? "¿Te lo preparo?" : "¿De qué ciudad sos?";
  const datos: Boton[] | undefined =
    e.tipo === "afuera" ? [{ id: `transf|/carrito?p=c-trio-de-frutos-secos*1~~${e.lugar}`, titulo: "Quiero, pasame datos" }] : undefined;
  const r = (texto: string): RespuestaSinIA => ({ texto: `${texto} ${sigue}`, ...(datos ? { botones: datos } : {}) });

  // «Muy caro, gracias»: se despidió. No se le insiste.
  if (/\bgracias\w*$/.test(t) && /\bcar[oa]\b/.test(t)) return { texto: "¡Gracias por escribirnos! Cualquier cosa, acá estamos." };

  // 29/12 (Bautista): «Los dátiles de dónde son» recibía «Somos de Córdoba…». Sin nombrar variedad ni país (política de Santiago).
  if (/\bdatil(es)?\b/.test(t) && /\b(de )?donde (son|vienen|los traen|salen)\b|\bque (origen|procedencia)\b|\bimportados?\b/.test(t)) return r("Los dátiles son importados, y el origen cambia según la partida.");
  // «El envío cuánto estará hasta aquí»: afuera, el valor aproximado, para que decida sabiendo.
  // 29/12 (Chichina, General Deheza): «Ah no, a mi cargo no», «No sé lo que me cobrarían para enviarlos»: el bot quedó mudo.
  // 29/12 (Armando, San Luis): «tenés idea del flete, cuánto sale?» antes de tocar la zona quedaba esperando.
  if (e.tipo !== "local" && /\bfletes?\b/.test(t) && /\b(cuanto|sale|cuesta|precio|costo|valor|idea)\b/.test(t)) return r(e.tipo === "afuera" ? AFUERA_APROX : `En Córdoba y Carlos Paz son $ 5.000. Fuera de ahí, ${textoCorreo5kg()}.`);
  if (e.tipo === "afuera" && (/\b(no\b.*\ba?h? ?mi cargo|a?h? ?mi cargo no)\b/.test(t) || /\b(cobr(an|arian|aran|a|aria)|sal(e|dria)|cuesta|costaria)\b.*\b(envi(ar|arlos?|arlas?|armelos?|o)|mandar(los?|las?|melos?)?|flete)\b/.test(t))) return r(AFUERA_APROX);
  if (e.tipo === "afuera" && /\benvio\b/.test(t) && /\b(cuanto|cuesta|sale|precio|costo|valor|estara|seria)\b/.test(t) && !/\bcar[oa]\b/.test(t)) return r(AFUERA_APROX);
  // «Estoy de viaje, llego y me comunico», «me fijo y te aviso».
  if (/\b(me comunico|(te|les|los) (aviso|escribo|confirmo|hablo|llamo)|me fijo y|lo pienso|lo voy a pensar)\b/.test(t) && !/[?¿]/.test(c.texto)) return { texto: "¡Dale! Cuando quieras nos escribís por acá 🙌" };

  // Salud primero: nunca se vende por encima de una alergia.
  if (/\balergi\w*|\bcaen? mal\b|\bceliac\w*|\bsin tacc\b|\bgluten\b/.test(t)) {
    return /celiac|tacc|gluten/.test(t)
      ? { texto: "El Trío no tiene certificación sin TACC, así que si es para una persona celíaca no te lo recomendamos." }
      : { texto: "Ojo: el mix del Trío lleva maní y castañas de cajú, y no podemos asegurar que los dátiles y las pasas estén libres de trazas. Si hay alergia, no te lo recomendamos." };
  }
  if (/\b(lleva|tiene|trae|viene con) mani\b/.test(t)) return r("Sí, el mix lleva maní, además de castañas de cajú y girasol. Los dátiles y las pasas vienen aparte, cada uno en su bolsa.");

  // 1/1: con el total ya dicho, «Sí, lo quiero» recibía «Ya te contesto por acá» y la venta quedaba esperando.
  if (e.tipo === "local" && diceQueSi(c.texto)) return r("¡Genial! Lo pagás cuando te llega.");

  const cant = t.match(/^(?:hola )?(?:quiero|quisiera|dame|mandame|serian|son|me llevo|llevo)? ?(2|3|4|5|dos|tres|cuatro|cinco) (?:trios?|combos?|promos?)\b/);
  if (cant) {
    const n = ({ dos: 2, tres: 3, cuatro: 4, cinco: 5 } as Record<string, number>)[cant[1]] ?? Number(cant[1]);
    if (e.tipo === "local") return { texto: `¡Genial! Son ${n} Tríos: ${c.pesos(precio * n)} + ${c.pesos(e.costo)} de envío = ${c.pesos(precio * n + e.costo)}, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?` };
    if (e.tipo === "afuera") {
      return { texto: `¡Genial! ${n} Tríos son ${c.pesos(precio * n)} por transferencia, y el envío va a tu cargo. ¿Te los preparo?`, botones: [{ id: `transf|/carrito?p=c-trio-de-frutos-secos*${n}~~${e.lugar}`, titulo: "Quiero, pasame datos" }] };
    }
    return { texto: `¡Genial! ${n} Tríos son ${c.pesos(precio * n)}. ¿De qué ciudad sos, así te digo el envío?` };
  }

  // 29/12 (Juan, Chajarí: «Cuando me llege»; Jorge, El Bolsón: «solo compro si lo pago cuando llega»): afuera no se puede, dicho claro y sin insistir.
  if (e.tipo === "afuera" && ((!/[?¿]/.test(c.texto) && /^((prefiero |pago |quiero |lo pago |pagar |abono )+cuando (me |lo )?lleg\w*|(prefiero |pago |quiero |lo pago |pagar |abono )*(al (recib|entreg)\w*|cuando (me |lo )(lleg|recib|entreg)\w*|cuando (llegue|llege|reciba|recibo)))$/.test(t)) || /\bsolo (compro|pago)\b.*\b(cuando|al) (me |lo )?(lleg|recib|entreg)/.test(t)))
    return { texto: "Te entiendo. Pagar al recibir solo podemos hacerlo en Córdoba y Carlos Paz, porque lo llevamos nosotros. Al resto del país va por transporte: se paga antes y te pasamos el número de guía para que lo sigas. ¿Te sirve así?" };
  if (/\b(estafa\w*|confiable|confianza|desconfi\w*|seguro que (llega|mandan)|es verdad|es real)\b|\bme da miedo\b/.test(t)) {
    if (e.tipo === "local") return r("Te entiendo. No pagás nada por adelantado: te lo llevamos a tu casa, lo ves y recién ahí pagás.");
    if (e.tipo === "afuera") return r("Te entiendo. Somos una dietética online de Córdoba. Cuando despachamos te pasamos el número de guía, así lo seguís vos.");
    return r("Te entiendo. En Córdoba y Carlos Paz no pagás nada por adelantado: te lo llevamos, lo ves y recién ahí pagás.");
  }
  // 29/12 (Eduardo, Neuquén): «Lo pago contra entrega» justo después de «Otra ciudad» quedaba en espera.
  if (e.tipo !== "local" && /\bcontra ?(re)?(embolso|entrega)\b/.test(t) && /al resto del pa[ií]s lo mandamos/i.test(nuestros[nuestros.length - 1]?.texto ?? "")) return { texto: "Contra entrega solo podemos en Córdoba y Carlos Paz, donde lo llevamos nosotros. Afuera va por correo y se paga antes por transferencia. ¿De qué ciudad sos? Así te digo cuánto sale." };
  if (/\bno (quiero|voy a|puedo|me gusta) (pagar|transferir|depositar)\b.*\b(antes|adelantado|anticipad\w*)?|\bcontra ?(re)?(embolso|entrega)\b/.test(t) && e.tipo === "afuera") {
    return { texto: "Te entiendo. Fuera de Córdoba solo podemos despachar con el pago antes. Si algún día venís para Córdoba o Carlos Paz, te lo llevamos donde estés y lo pagás al recibir." };
  }
  if (/\b(como|donde|cuando) (se |lo |te )?(pago|paga|pagar|abono|abona)\b|\b(pagar|pago|abonar|aceptan|acepta|tienen|reciben) (con |por |en )?(transferencia|efectivo|tarjeta|debito|credito|mercado ?pago|cuotas)\b|\b(medios?|formas?) de pago\b|\b(pago|abono|pagaria|abonaria|pagar)\b.*\b(cuando|al) (me )?(llega|llegue|recib\w*|entreg\w*)\b/.test(t)) {
    const tarjeta = /tarjeta|debito|credito|cuotas/.test(t) ? "Con tarjeta no trabajamos en la entrega. " : "";
    if (e.tipo === "afuera") return r("Se paga por transferencia antes de despachar, y el envío va a tu cargo.");
    if (e.tipo === "local") return r(`${tarjeta}Lo pagás cuando te llega, en efectivo o por transferencia.`);
    return r(`${tarjeta}En Córdoba y Carlos Paz lo pagás cuando te llega, en efectivo o por transferencia. Al resto del país, por transferencia antes de despachar.`);
  }
  if (/\benvio\b.*\bcaro\b|\bcaro\b.*\benvio\b|\bmucho (el |de )?envio\b/.test(t)) {
    if (e.tipo === "local") return r(`El envío es uno solo por todo el pedido, hasta tu puerta: si sumás otro Trío, seguís pagando los mismos ${c.pesos(e.costo)}.`);
    if (e.tipo === "afuera") return r("El envío lo cobra el transporte. Si llevás más kilos en el mismo paquete, te rinde más.");
  }
  if (/\b(es|esta|son|muy|re|medio|mas) (muy |re |medio |un poco )?(caro|cara)\b|^caro$|\bmucha plata\b/.test(t)) {
    return r(`Son 3 kilos: te queda a menos de ${c.pesos(Math.ceil(precio / 3 / 1000) * 1000)} el kilo, y tenés frutos secos para varias semanas.`);
  }
  if (/\b(cuando|cuanto (tarda|demora)|en cuanto(s)? dias?|que dia|que horario|en que horario|a que hora|que hora)\b/.test(t) && /\b(llega|llegaria|tarda|demora|entregan?|entregarian|pasan?|tra(en?|erian?|eran?)|lleva(n|rian?)|mandan?|envian?|reparten|horario|hora|dias?)\b/.test(t)) {
    if (e.tipo === "afuera") return r("Lo despachamos apenas se acredita la transferencia y te pasamos el número de guía. Los días de viaje dependen del transporte.");
    if (e.tipo === "local") return r("Repartimos de lunes a sábado desde el mediodía. Si nos pasás la dirección antes de las 11, intentamos llevártelo hoy; si no, el próximo día de reparto. El cadete te avisa cuando va llegando.");
    return r("En Córdoba y Carlos Paz repartimos de lunes a sábado desde el mediodía. Al resto del país despachamos apenas se acredita la transferencia.");
  }
  if (/\b(cambiar|cambiarme|cambias|reemplazar|en vez de|en lugar de|sacar|sin las|sin los)\b/.test(t) && /\b(pasas|datiles|mix|caju|nuez|nueces|almendras?|girasol|mani|trio)\b/.test(t)) {
    return r("El Trío viene armado y no le podemos cambiar los productos, por eso sale este precio. Si querés sumar otro producto aparte, decime cuál y te paso el precio.");
  }
  if (/\b(solo|nada mas|unicamente)\b.*\b(tenes|tienen|tienes|venden)\b|^(y )?(solo|nada mas) (esos?|eso)$/.test(t)) return { texto: "Tenemos mucho más: semillas, cereales, granolas, harinas y legumbres. Decime qué estás buscando y te paso el precio." };
  if (/\b(hasta cuando|cuanto tiempo|cuando (termina|vence))\b/.test(t)) return r(`La oferta no tiene fecha de cierre: hoy el Trío está ${c.pesos(precio)}.`);
  if (/\b(estamos|estoy|queda|es|son|muy) (muy |re )?lejos\b|^(no gracias|gracias igual|gracias igualmente|olvidalo)\b|\b(igual gracias|mas cerca)\b|^no me conviene\b/.test(t)) return { texto: "¡Gracias por escribirnos! Cualquier cosa, acá estamos." };
  if (/\b(pasame|mandame|me pasas|pasas) (el |los |un |tu )?(alias|cbu|cvu|datos)\b/.test(t) || (/^(si|dale|quiero|lo quiero|dale lo quiero|si quiero|si dale|preparalo|si preparalo|lo compro)( gracias| por favor)?$/.test(t) && e.tipo === "afuera")) {
    if (e.tipo === "afuera") return { texto: `¡Genial! Son ${c.pesos(precio)} por transferencia, y el envío va a tu cargo. ${/alias|cbu|cvu|datos/.test(t) ? "Tocá acá y te llega el alias 👇" : "Tocá el botón y te paso los datos 👇"}`, botones: datos };
    if (e.tipo === "local") return r("No hace falta que transfieras ahora: lo pagás cuando te llega, y el cadete te pasa el alias ahí.");
  }
  return null;
}

/** «Ok muchas gracias», «Gracias!!!!»: solo agradece. Con cualquier otra palabra («gracias, ¿cuánto sale?») ya no. */
export function graciasSuelto(texto: string): boolean {
  const t = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/[?¿\d]/.test(t)) return false;
  return /^(ok|oka|okey|bueno|listo|perfecto|genial|dale|buenisimo|muchas|muchisimas|mil|igual|igualmente|nico|\s)*gracias(\s|nico|igual|igualmente|por (la|tu|toda la|su) (info|informacion|respuesta|atencion)|por todo|por (avisar|responder|contestar))*$/.test(t.replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim());
}

export const RESPUESTA_SALUDO = "¡Hola! Contame qué estás buscando y te paso el precio. Tenemos frutos secos, dátiles, pasas, semillas, granola y combos armados.";
/** 29/12 (Noe): «¡Hola! buenas tardes», sin anuncio ni nada antes, recibía «En un rato te escribimos». Va al final: quien llega por un anuncio recibe su oferta. */
export function saludoSuelto(texto: string): boolean {
  return /^((hola|holis|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|como andan)\s*)+(quiero|quisiera|una consulta|consulta)?$/.test(limpio(texto));
}

/** 29/12 (Armando): volvió a mandar «Quiero el Trío» y después «Quiero hacer un pedido», y quedó esperando. Ya vio la oferta: falta la ciudad. */
export const PIDE_ZONA = "¡Dale! Decime de qué ciudad sos y te paso el total con el envío 👇";
/** «Sí», «Dale, lo quiero», «Sí, mandame»: acepta, y nada más (con otra palabra ya es otra cosa). */
export function diceQueSi(texto: string): boolean {
  return /^(si+|dale|bueno|ok|listo|claro|hola|por favor|gracias|(lo |la )?quiero( (el trio|uno|comprarlo|pedirlo))?|me interesa|mandame(lo)?|mandamelo|envia?melo|traemelo|preparal?o|preparamelo|agendalo|agendame| )+$/.test(limpio(texto)) && /\b(si+|dale|quiero|interesa|mandame\w*|enviamelo|traemelo|prepar\w*|agend\w*)\b/.test(limpio(texto));
}
export function quierePedir(texto: string): boolean {
  const t = limpio(texto).replace(/[^a-z0-9ñ ]/g, "").replace(/\s+/g, " ").trim();
  return /^(hola |buenas |buen dia )*(quiero|quisiera|me gustaria|necesito) (hacer (un|el) pedido|pedir|comprar|encargar|uno|el (trio|combo)( de (3|tres) kilos)?( de frutos secos)?)$/.test(t);
}

// 29/12 (Ariadna, Berta, Edelmira): ya tenían el precio y recibían «En un rato te escribimos con los precios», con link.
/** La espera cuando ninguna regla contesta: si ya le pasamos precios, no se los promete de nuevo ni manda el link. */
export const ES_ESPERA_SIN_IA = /en un rato te escrib|ya te contesto por ac/i;
export function esperaSinIA(historial: Turno[], generica: string): string {
  return historial.slice(-6).some((h) => h.de === "acopio" && /\$\s?\d/.test(h.texto)) ? "¡Dale! Ya te contesto por acá." : generica;
}
/** «Ok», «Bueno», «Ah», «Dale»: no pregunta nada, no se le contesta con una espera. */
export function asentimientoSuelto(texto: string): boolean {
  return /^((ok|oka|okey|okay|okok|bueno|ah?h?|aha|dale|listo|bien|perfecto|genial|vale|buenisimo|barbaro|ya veo|entiendo|entendido|me fijo|espera me fijo|ya consulto|igualmente( para (vos|ustedes|ti))?|gracias( a (ustedes|vos))?|saludos|nico|muy amable( como siempre)?)\s?)+$/.test(texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim()) && !/[?¿]/.test(texto);
}
