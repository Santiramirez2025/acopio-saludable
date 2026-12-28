// Reglas puras de la atención por WhatsApp (sin base ni red), separadas para poder probarlas.

import { hablaDeFueraDeZona, PLAZO_CORREO, zonaDeLugar } from "./envio-zona";

/**
 * Un mensaje sin texto (foto, audio, archivo) solo pasa al vendedor si ya sabemos qué es.
 * La foto que parece comprobante tiene que llegar con su instrucción: el 2/11 Yol (AS-00042) mandó el
 * suyo y, como no entraba en esta lista, le contestamos «Contame en un mensajito qué estás buscando».
 */
export function llegaAlVendedor(texto: string): boolean {
  if (!texto.startsWith("[")) return true;
  return (
    texto.startsWith("[Mandó una foto:") ||
    texto.startsWith("[Mandó una foto que parece el comprobante") ||
    texto.startsWith("[Mandó un audio que dice:") ||
    texto.startsWith("[Mandó un archivo") ||
    /^\[Mandó (el|un) comprobante/.test(texto)
  );
}

/** Para que el vendedor no le prometa un día equivocado: el 2/11, lunes, le dijo a Daniel «Santiago te escribe el lunes». */
export function hoyEnArgentina(ahora: Date = new Date()): string {
  return ahora.toLocaleDateString("es-AR", { timeZone: "America/Argentina/Cordoba", weekday: "long", day: "numeric", month: "numeric" });
}

/**
 * En qué anda el pedido sin pagar. Se cobra antes de entregar: al que debe no se le dice que va en el
 * reparto (el 2/11 se lo dijimos a Sara, AS-00036, y el 3/11 contestó «no sabía que era primero la transferencia»).
 * Los pedidos viejos «al recibir» se respetan: a esos no se les pide pagar antes.
 */
export function notaPedidoSinPagar(medioPago: string | null | undefined, yaMandoComprobante = false): string {
  if (medioPago === "AL_RECIBIR") return " Es un pedido acordado para pagar al recibir: se respeta, no le pidas que pague antes.";
  // AS-00043 (5/11): mandó el comprobante 17:24 y le preguntamos tres veces si ya había transferido.
  if (yaMandoComprobante) return " YA MANDÓ EL COMPROBANTE, falta que veamos la acreditación. No le preguntes si transfirió ni si lo mandó, no le pidas nada, no pongas botones y no preguntes «¿algo más?». Si da un horario o un dato, guardalo y cerrá solo con: «Anotado. Ya tenemos tu comprobante: apenas veamos la acreditación te confirmamos por acá.». No digas que está pagado.";
  return " TODAVÍA NO PAGÓ: el pedido sale recién con el pago acreditado. No digas que va en el reparto ni que le confirmamos el horario; si pregunta cuándo llega, decile que se coordina apenas se acredite el pago. Si dice que paga más tarde, no insistas.";
}

/**
 * 21/11 (Miguel, AS-00139): pagó por transferencia el 19/11 y mandó el PDF del comprobante, pero el pedido seguía
 * «al recibir» y el sábado el bot le dijo dos veces «lo pagás al recibirlo». Si en la charla hay un comprobante del
 * cliente (archivo o foto que dice comprobante) o le contestamos que lo recibimos, ya pagó: nunca se le cobra de nuevo.
 */
export function charlaTieneComprobante(historial: { de: string; texto: string }[]): boolean {
  return historial.some((h) =>
    h.de === "acopio"
      ? /recibimos (el|tu) comprobante|ya tenemos tu comprobante|gracias por el comprobante/i.test(h.texto)
      : /^\[(archivo|foto|imagen|documento)[^\]]*\].*comprobante|comprobante.*\.(pdf|jpe?g|png)/i.test(h.texto),
  );
}

/** El historial del pedido dice que llegó un comprobante (lo anota notaComprobante; no significa cobrado). */
export function yaMandoComprobante(notasDelPedido: (string | null | undefined)[]): boolean {
  return notasDelPedido.some((n) => /^Mandó comprobante/.test(n ?? ""));
}

/**
 * Pedido que ya salió. ENVIADO no quiere decir «hoy»: AS-00042 estaba ENVIADO desde el 3/11 y el 6/11 esta
 * nota le hizo decir a Yol que los dátiles salían «en el reparto de hoy». No había reparto.
 */
const SI_FALTA_ALGO = " Si dice que no le llegó o que le falta algo: preguntá qué falta si no lo dijo y usá pasar_a_whatsapp. No prometas salida, día ni hora.";
export function notaPedidoQueSalio(estado: string | null | undefined): string {
  if (estado === "ENTREGADO") return ` YA LO RECIBIÓ: si agradece o comenta, agradecé corto y cálido y nada más. No digas que está agendado, no ofrezcas avisar cuando salga y no mandes fotos de cómo llega.${SI_FALTA_ALGO} Si ahora pide algo de nuevo, es un PEDIDO NUEVO que todavía no existe: nunca digas «ya está cargado» ni nombres el código del pedido anterior (22/11, Olga: pidió dátiles y le dijeron «ya está cargado (AS-00034)», su compra de octubre).`;
  if (estado === "ENVIADO") return ` Figura ENVIADO (despachado). Puede que ya lo tenga. No sabés cuándo ni en qué reparto: no digas que sale hoy, que está en el reparto, que ya salió ni que va en camino, salvo que una nota PEDIDO EN CAMINO de este mensaje lo diga (esa nota sabe la hora).${SI_FALTA_ALGO} Si quiere sumar algo es un pedido nuevo, no va «en el mismo reparto».`;
  return "";
}

/** El plazo de entrega es para lo que todavía no salió: a un pedido ENVIADO o ENTREGADO no se le promete. */
export function notaPlazoEntrega(estado: string | null | undefined, ciudad?: string | null, medioPago?: string | null): string {
  if (estado === "ENVIADO" || estado === "ENTREGADO") return "";
  // 20/11 (Claudia, AS-00086 al recibir): «Hoy espero el pedido, confirmen que vienen» y el bot le contestó
  // «si lo pagás antes de las 15, sale con el reparto de hoy». Un pedido al recibir no espera ningún pago.
  if (medioPago === "AL_RECIBIR" && !(ciudad && hablaDeFueraDeZona(ciudad)))
    return " Es al recibir: sale en el reparto del mediodía del día acordado y lo paga cuando lo recibe. Si pregunta si viene, confirmale el día y que el cadete le escribe al llegar. Nunca le hables de pagar antes ni de «antes de las 11».";
  // 13/11: con el pedido de Córdoba Capital la regla de la zona («antes de las 15 sale hoy») no corre.
  if (ciudad && hablaDeFueraDeZona(ciudad))
    return zonaDeLugar(ciudad, null)?.tipo === "capital"
      ? " Este pedido es fuera de Carlos Paz y la zona: sale en 24 a 48 h hábiles, en el viaje a Córdoba. No le digas «sale hoy» ni «si pagás antes de las 11»."
      : ` Este pedido es fuera de Carlos Paz y la zona. No le digas «sale hoy» ni «si pagás antes de las 11».${PLAZO_CORREO}`;
  // 13/11 (Martín): antes decía solo «24 a 48 h, no prometas día ni hora» también a los PENDIENTE_PAGO, y eso
  // contradecía la regla de cobro del 12/11 («pagado antes de las 15, sale hoy a las 16»), justo en la etapa
  // donde esa certeza es lo que hace pagar. Ahora el pedido sin pagar recibe la regla del reparto.
  const correo = ` Fuera de Carlos Paz y la zona (por correo):${PLAZO_CORREO}`;
  if (estado === "PENDIENTE_PAGO")
    return ` Si pregunta cuándo se lo llevan (Carlos Paz y la zona): el reparto sale de lunes a sábado desde el mediodía (los domingos no hay reparto); si lo paga antes de las 11, sale ese mismo día, y si paga después, al día siguiente de reparto desde el mediodía. Nunca digas «todos los días». Podés decirlo para cerrar el pago («si lo pagás antes de las 11, hoy a la tarde lo tenés»). No prometas una hora exacta de llegada: el chico del reparto le escribe para coordinar.${correo}`;
  return ` Si pregunta cuándo se lo llevan (Carlos Paz y la zona): sale en el reparto del mediodía, de lunes a sábado (los domingos no hay reparto; nunca digas «todos los días»); el día del reparto le avisamos y el chico del reparto le escribe para coordinar el horario. No prometas una hora exacta de llegada.${correo}`;
}

/**
 * Solo dietéticas y kioscos revenden. A Be Fruit (cafetería), Posada de los Pájaros (desayuno) y C&W (cabañas)
 * les dijimos «la revendés a...» y Leo los corrigió a mano (informe de Nico, 5/11).
 */
export function rubroRevende(nicho: string): boolean {
  return nicho === "dieteticas" || nicho === "kioscos";
}

export function instruccionPedidoNegocio(nicho: string): string {
  return rubroRevende(nicho)
    ? "Mostrale 3 o 4 de estos productos EN EL MENSAJE, cada uno en su renglón con precio y cuánto gana revendiéndolo, y cerrá con UNA pregunta («¿Te armo este pedido?» o «¿Qué le sumarías?»). No mandes links ni la página del rubro. Si dice que sí, usá agregar_al_pedido con esos códigos."
    : "Este negocio USA la mercadería, no la revende: mostrale 3 o 4 de estos productos EN EL MENSAJE con precio por kilo, sin hablar de reventa ni de ganancia, y preguntá UNA cosa: «¿A cuánto estás pagando hoy el kilo de [uno de estos productos]?». No mandes links ni la página del rubro. Si dice que quiere pedir, usá agregar_al_pedido con esos códigos.";
}

/** Pie de la foto de un combo: que el precio llegue aunque el texto que sigue no salga (AS-00043, 5/11). */
export function pieFotoCombo(nombre: string, precio: string, transferencia: string | null): string {
  // 10/12 (Santiago: «todo tiene que estar alineado, no puede decir un precio en un lado y otro en el otro»): un solo precio.
  void transferencia;
  return `${nombre}: ${precio}`;
}

/**
 * Nota del historial cuando Santiago marca Entregado sin pago registrado (regla del 29/10: Entregado = cobrado).
 * AS-00043 pagó por transferencia y el evento decía «Cobrado al entregar», que confunde el control de cobro.
 */
export function notaCobroAlMarcarEntregado(medioPago: string | null | undefined): string {
  if (medioPago === "TRANSFERENCIA") return "Marcado Entregado = cobrado, por transferencia (la acreditación no se verifica en este paso)";
  if (medioPago === "MERCADOPAGO") return "Marcado Entregado = cobrado, por Mercado Pago (la acreditación no se verifica en este paso)";
  return "Cobrado al entregar";
}

/**
 * Duda de confianza: «el tema es la fiabilidad de la entrega, ¿tienen local?» (…6653, 7/11). Esa vez el bot
 * contestó con el resumen del pedido y los botones de pago, y la clienta no pagó. A una duda así se le contesta
 * la duda, sin botones de pago en ese mensaje.
 */
export function esDudaDeConfianza(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return (
    /\bfiab|\bconfiabl|\bconfianza\b|\bestafa|\btrucho|\bchanta|\bes (un )?(lugar |sitio |negocio )?seguro\b|\bson (de )?verdad\b|\bson reales\b|\bson confiables\b/.test(t) ||
    /como (se|sabes|se yo|puedo saber) que (me )?(llega|lo traen|lo entregan|es real|no es)/.test(t) ||
    /\bmiedo (a|de) (pagar|que no)|\bdesconf/.test(t)
  );
}

// 19/11 (Sandra): mandó la foto del comprobante («monto sin leer», sin evento) y escribió «Ya te transferí» y
// «Ya lo pagué», y el bot le preguntó tres veces más si había transferido y le cambió el día. Lo que dice
// el cliente sobre su pago vale como comprobante: no se le vuelve a pedir.
const DICE_QUE_PAGO = /\b(ya (te |le |les )?(lo |la )?(transf[ei]r[ií]|pagu[eé]|pag[oó]|abon[eé]|deposit[eé])|ac[aá] (est[aá]|va|te paso) (la |el )?(trans?ferencia|comprobante)|te (mand[eé]|pas[eé]) (el )?comprobante|trans?ferencia (hecha|realizada|lista))/i;
export function clienteDiceQuePago(textos: string[]): boolean {
  return textos.some((t) => DICE_QUE_PAGO.test(t) || /parece comprobante/i.test(t));
}

// 19/11 (Sandra, Marina): el equipo le escribió «el cadete va para allá» y una hora después el bot le dijo
// «si lo pagás ahora, te lo llevamos mañana». Si el equipo dijo que va en camino o que llega hoy, las reglas
// del reparto y del pago no corren: se habla solo de eso.
export function equipoDijoQueVa(texto: string | null | undefined): boolean {
  return /(^|[^a-z])(va para all[aá]|va en camino|en camino|llegando|de llegar|a \d+ minutos|estoy afuera|estoy en la ubicaci[oó]n|estoy en la puerta|ya sale|sale hoy|hoy (sale|pasa|te lo llev(o|amos|a)?)|(el )?cadete (ya )?(pasa|va|llega))(?![a-z])/i.test(texto ?? "");
}

// 4/12 y 5/12 (Estela, AS-200, 11:39 y 12:48): el equipo le había dicho que su pedido iba HOY y el bot le contestó
// «ya salió y el cadete va en camino» antes de las 16. «Va hoy» no es «va en camino»: eso solo lo dice el equipo
// con todas las letras («en camino», «llegando», «estoy afuera») o el reloj (pedido ENVIADO y pasada la hora de salida).
export function equipoDijoQueEstaLlegando(texto: string | null | undefined): boolean {
  return /(^|[^a-z])(va para all[aá]|va en camino|en camino|llegando|de llegar|a \d+ minutos|estoy afuera|estoy en la ubicaci[oó]n|estoy en la puerta|(el )?cadete (ya )?(llega|va para))(?![a-z])/i.test(texto ?? "");
}

/**
 * Nota para el vendedor cuando el equipo ya dijo que el pedido va (equipoDijoQueVa). «Va en camino» solo si el equipo
 * lo escribió así o si el pedido figura ENVIADO y ya pasó la hora de salida (la pactada en las notas o las 16).
 * Antes, «va hoy en el reparto, sale desde las 16». Pura: la hora entra como parámetro.
 */
export function notaEquipoDijoQueVa(
  texto: string | null | undefined,
  estado: string | null | undefined,
  ahoraH: number,
  horaSalida: number,
): string {
  const sinPago = "no hables de pago, transferencia, alias ni de mañana.";
  const cortesia = "Si solo saluda o agradece, agradecé corto sin preguntar nada.";
  if (equipoDijoQueEstaLlegando(texto) || (estado === "ENVIADO" && ahoraH >= horaSalida)) {
    return ` EL EQUIPO YA LO DESPACHÓ (va en camino o llega hoy): ${sinPago} Si pregunta, decile que va en camino y que el cadete le escribe al llegar. ${cortesia}`;
  }
  const min = Math.round((horaSalida % 1) * 60);
  const hora = min ? `${Math.floor(horaSalida)}:${String(min).padStart(2, "0")}` : String(Math.floor(horaSalida));
  return ` EL EQUIPO YA LE CONFIRMÓ QUE VA HOY: ${sinPago} Si pregunta, decile que va hoy en el reparto, que sale desde las ${hora}, y que el cadete le escribe por acá cuando esté llegando. Todavía NO salió: no digas «ya salió», «va en camino» ni «está llegando». ${cortesia}`;
}

// «Dale», «Si dale», «Bueno dale», «Ok», «👍», «🩷»: acuse de recibo. Después de un mensaje nuestro que no
// pregunta nada, no se contesta (19/11, Móni recibió cuatro «Cualquier cosa nos escribís por acá» seguidos).
export function soloAcuse(texto: string): boolean {
  if (/\?|\d/.test(texto)) return false;
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").replace(/([a-z])\1{2,}/g, "$1").replace(/\s+/g, " ").trim(); // «Buenoooo» = «bueno»
  // 21/11: «Recibido. Gracias.» después del gracias del reparto también es acuse (Miguel recibió otra respuesta).
  return t === "" || /^((si|sii+|bueno|ok|oka|okey|okis|dale|listo|joya|genial|perfecto|barbaro|buenisimo|de una|gracias|muchas|mil|recibido|recibi|llego|lleg[oó]|todo|bien|lo|los|la|te|aca|aqui|espero|esperamos|estare|hermoso|riquisimo|re|lindo|amor|chau|saludos|igualmente)\s?){1,5}$/.test(t);
}

/**
 * 25/11 (Beatriz AS-156: «no venían nueces»; Ricardo AS-153: «no quedé conforme», «las nueces ni con lupa»): un
 * cliente que ya recibió y reclama por la calidad o por algo que faltó. El bot le inventó una explicación («se repone
 * con cajú»), le mandó la lista de precios y le preguntó tres veces «¿Lo dejamos listo?». Un reclamo no se vende:
 * pasa a una persona. Solo mira el texto (el llamador confirma que tiene un pedido recibido). Puro.
 */
export function esReclamoDeProducto(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
  const PROD = "(?:nuez|nueces|caju|almendras?|pasas|datiles|mani|semillas|girasol|avellanas?|pistachos?|granola|mix|mezcla|mesclas?|producto|bolsa|bolsita|paquete)";
  return (
    new RegExp(`\\bno (?:venian?|vino|traian?|trajo|habian?|tenian?|estaban?)(?: (?:casi|ninguna|ningun|ni una|las|los|el|la|nada de|una|un))* ${PROD}`).test(t) ||
    new RegExp(`\\b${PROD} no (?:habia|venian?|vino|traian?|trajo|tenian?|estaban?|llegaron|llego)\\b`).test(t) ||
    new RegExp(`\\bfalt(?:o|aba|aban|aron)(?: (?:el|la|los|las|un|una))? ${PROD}`).test(t) ||
    /\bno qued(?:e|amos) conforme|\bni con lupa|\b(?:un|hacer el|hacer un|quiero hacer un|tengo un) reclamo\b|\bquiero reclamar|\branci[oa]s?\b|\bmal estado\b|\bpodrid[oa]s?\b|\bcon bichos\b|\bgorgojo|\bmoho\b|\bvencid[oa]s?\b|\b(?:me |nos )?(?:vino|llego|vinieron|llegaron) (?:roto|rota|rotos|abiert[oa]s?|mal|otra cosa|distinto|equivocado|humed[oa]s?)\b/.test(t)
  );
}

export const textoReclamo = (nombre: string | null) => `Uy, perdón${nombre ? `, ${nombre}` : ""}. Lo veo ya con el equipo y te escribo hoy por acá.`;

// «No vino el cadete», «¿viene o no?», «estará lejos?», «sigo esperando»: alguien espera en la puerta.
export function esperaElPedido(texto: string): boolean {
  // 5/12 (Edith, Kit $99.000): «Yo te aviso xq no llego con ese monto» es plata, no el cadete. Le salió «Perdón por la
  // espera, ya le aviso al cadete» y un aviso a Santiago de alguien que no tenía pedido.
  if (noLlegaConElMonto(texto)) return false;
  // 8/12 (Cecilia, objeción de precio): «y si no no importa hacemos que no pasó nada» es una frase hecha, no el
  // cadete. Le salió «Perdón por la espera, ya le aviso al cadete» y un aviso a Santiago sin pedido de por medio.
  texto = texto.replace(/\bno pas(?:[oó]|a) nada\b/gi, " ");
  return /\b(no (vino|lleg[oó]|pas[oó])( (el|ning[uú]n) (cadete|chico|repartidor))?|viene o no|vienen o no|estar[aá] lejos|sigo esperando|estoy esperando|lo estoy esperando|a qu[eé] hora (viene|llega)|cu[aá]nto (falta|tarda))\b/i.test(texto);
}

/**
 * 24/11 (Santiago, por Ricardo AS-153): «cuando ya se cierra una venta no hacemos más preguntas: le decimos gracias y
 * listo; "¿algo más en que te pueda ayudar?" es molesto». Con el pedido ya tomado, se le saca a la respuesta la
 * pregunta de cortesía del final («¿Te queda alguna duda?», «¿Te queda bien ese horario?», «¿Hay algo más…?»).
 * Las preguntas que piden un dato que falta para entregar (calle, horario, quién recibe) no se tocan. Puro.
 */
/** «No llego con ese monto», «no me alcanza», «se me va de presupuesto»: objeción de plata, no de entrega. Puro. */
export function noLlegaConElMonto(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /\bno (me )?(llego|llegamos|alcanzo|alcanza|da|dan|junto)\b[^.?!]{0,25}\b(monto|plata|precio|presupuesto|dinero|guita|pagar|tanto|eso|esa cifra|bolsillo)\b/.test(t)
    || /\bno me (alcanza|da el bolsillo)\b|\b(se me va|se me pasa|me excede|excede) (de|del) (presupuesto|lo que tengo)\b|\bes mucho para mi\b/.test(t);
}

export function sinPreguntaDeCortesia(texto: string): string {
  const CORTESIA = /\s*¿[^¿?]*(alguna (otra )?(duda|consulta)|algo m[aá]s|te queda bien|te parece bien|te sirve (ese|el) horario|en qu[eé] (m[aá]s )?te (puedo |podemos )?ayud|necesit[aá]s algo|te gustar[ií]a sumar|quer[eé]s sumar|te avisamos|te aviso (por ac[aá] )?cuando)[^¿?]*\?\s*(\[Botones:[^\]]*\])?\s*$/i;
  let t = texto;
  for (let i = 0; i < 2 && CORTESIA.test(t); i++) t = t.replace(CORTESIA, "").trimEnd();
  return t || texto;
}


/** 28/11: «Ahora no», «No gracias», «Por ahora no», «Más adelante», «En unas semanas te compro» a una oferta nuestra. Puro. */
export function rechazaOferta(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return false;
  return /^(no|nop|no no|ahora no|por ahora no|no por ahora|no gracias|no muchas gracias|gracias no|mas adelante|mas adelantito|en otro momento|otro dia|esta semana no|no esta vez|no me interesa|no necesito)( gracias| por ahora| igual| mil gracias)*$/.test(t)
    || /\b(en (un par de|unas|unos) (semanas|dias)|mas adelante) (te|les) (compro|pido|escribo)\b/.test(t);
}

/**
 * 30/11: a Noemí le llegó «… lo vemos. / Hmm, wait: the instruction says don't call her by any name…»:
 * el modelo pegó su razonamiento (en inglés) al final de la respuesta. Se corta desde la primera
 * marca de razonamiento; si no queda texto útil, se devuelve vacío y el vendedor vuelve a pedir la respuesta.
 */
const MARCA_RAZONAMIENTO =
  /(^|\n|\s)(hmm\b|wait[,:]|actually[,:]|let me\b|i should\b|i need to\b|i'll\b|i will\b|the instruction|the user\b|the customer\b|note:|\(note|reasoning:|thinking:)/i;
export function cortarRazonamiento(texto: string): string {
  const m = MARCA_RAZONAMIENTO.exec(texto);
  if (!m) return texto;
  return texto.slice(0, m.index).replace(/[\s/·-]+$/, "").trim();
}

/**
 * 1/12 (Myriam): con los dátiles en falta, el modelo igual copió el aviso («mix con cajú, dátiles y pasas»).
 * Mientras falten, el Trío se nombra con la granola que va en su lugar. Puro: recibe si faltan.
 */
export function sinDatilesEnElTrio(texto: string, faltanDatiles: boolean): string {
  if (!faltanDatiles || !/d[aá]til/i.test(texto) || !/tr[ií]o/i.test(texto) || /sin d[aá]tiles|en lugar de los d[aá]tiles/i.test(texto)) return texto;
  return texto
    .replace(/,?\s*(1 kg de |1 de )?d[aá]tiles( con carozo)?( \(1 kg\))?\s*y\s*(1 kg de |1 de )?pasas( de uva)?/gi, (_m, a, _b, _c, d, e) => `, ${d ?? a ?? ""}pasas${e ?? ""} y ${a || d ? "1 kg de " : ""}granola`)
    .replace(/(1 kg de |1 de )d[aá]tiles( con carozo)?/gi, "$1granola");
}

/**
 * 1/12 (Laura Olmos): «no consumimos pasas» → el bot ofreció «higos negros o nuez mariposa» y cerró «la nuez va en
 * lugar de las pasas, y el precio queda en $24.000». Pasas $5.900/kg contra nuez $24.500/kg: el Trío se vendía
 * abajo del costo (costo del Trío $17.509 + ~$14.100 de diferencia). Detecta un cambio de algo barato por algo caro
 * que no nombra ninguna diferencia de precio. Puro: el vendedor, si da true, pide la respuesta de nuevo.
 */
const CARO = "(nuez|nueces|almendras?|casta[ñn]as? de caj[uú]|caj[uú] w4|(?<!mix con )(?<!mix tropical con )caj[uú]|pistachos?|higos?|avellanas?|macadamias?)";
const BARATO = "(pasas|granola|avena|semillas|girasol|man[ií]|d[aá]tiles)";
const CAMBIO_CARO = [
  new RegExp(`${CARO}[^.?!\\n]{0,40}\\b(en lugar de|en vez de|reemplaz\\w*)\\b[^.?!\\n]{0,25}${BARATO}`, "i"),
  new RegExp(`\\b(cambi\\w*|reemplaz\\w*)\\s+(las|la|el|los)?\\s*${BARATO}[^.?!\\n]{0,15}\\bpor\\b[^.?!\\n]{0,40}${CARO}`, "i"),
  // 2/12 (confirmación de un agente a Laura: «el trío con mix con cajú, nuez mariposa y granola… $27.000»): el Trío
  // descripto con algo caro adentro, sin decir «en lugar de».
  new RegExp(`\\btr[ií]o\\b[^.?!\\n]{0,40}\\bcon\\b[^.?!\\n]{0,60}(?<!mix con )(?<!mix clásico con )(?<!mix clasico con )${CARO}`, "i"),
];
export function cambioCaroSinDiferencia(texto: string): boolean {
  if (!CAMBIO_CARO.some((r) => r.test(texto))) return false;
  // 2/12 (Ana, finanzas): el Trío con nuez o cajú a $38.000 deja 12-21% y con la diferencia por kilo ($42.600) 17%,
  // debajo del piso del 25%. Solo deja de ser el error si el total que se dice ya es el de la Alacena ($44.000) o más
  // (por ejemplo, el Trío más 1 kg de nuez suelta a precio de lista, $48.500).
  const montos = [...texto.matchAll(/\$\s?(\d{1,3}(?:\.\d{3})+|\d{4,})/g)].map((m) => Number(m[1].replace(/\./g, "")));
  return !montos.some((n) => n >= 44000);
}
export const NOTA_CAMBIO_CARO =
  "(Ojo: cambiaste algo barato del combo por algo más caro sin cobrar la diferencia. El combo mantiene su precio solo si lo que entra vale lo mismo o menos por kilo que lo que sale. Por algo que vale más (nuez, cajú, almendras, pistachos, higos) no se cambia dentro del combo: el Trío con nuez a $38.000 o a $42.600 queda debajo del 25% (Ana, 2/12). Si quiere nuez, ofrecé la Alacena de frutos secos ($44.000: nuez, mix con cajú y pasas, 1 kg de cada uno) o el combo como está más el kilo suelto a precio de lista, con buscar_productos. Si no quiere algo, ofrecé otro combo que no lo traiga (por ejemplo el Trío de la mañana). Reescribí la respuesta al cliente: corta, con el número correcto y una pregunta.)";

/** La charla queda para después o la respuesta ya es una despedida: no se le cuelga «¿Me pasás calle y número…?». */
export function cierraLaCharla(entrante: string, respuesta: string): boolean {
  return yaPideElDato(respuesta) || /\b(chau|por ahora no|m[aá]s adelante|despu[eé]s (te|le) (escribo|aviso|llamo)|te aviso|le aviso|te escribo|ya no me interesa|no me interesa|no[\s.,!]+gracias|otra oportunidad|otro momento|por ahora nada|ahora no|solo los? agend[eé]|despu[eé]s me comunico|consulto y (te )?contesto|cuando vaya|otro d[ií]a|lo pienso|lo charlo|le pregunto|te confirmo|prefiero (pasar|ir|comprar|retirar)|pas(o|ar) (a buscar|por)|ir a comprar|me gusta ir|(que|cuando) cobre|dame unos d[ií]as)\b/i.test(entrante)
    // 23/11: Monica («prefiero pasar a buscar yo») recibió dos veces la despedida del bot + «¿Me pasás calle y número…?». Si la respuesta ya es una despedida, no se le cuelga la pregunta.
    || /\b(cuando (quieras|quieran|necesites|puedas|llegues|lo combines)|si m[aá]s adelante|gracias por (escribir|la charla)|no pasa nada|que tengas? (una )?(linda|buena)|que disfrutes|gracias por (la|tu) compra|buen viaje|buenas noches)\b/i.test(respuesta)
    // 25/11 noche: Romina («Gracias a vos!!! Saludos!!») y Roberto («Te llamo cuando esté en Carlos Paz») recibieron la despedida + la pregunta de cierre pegada.
    || /\b(te llamo|los? llamo|saludos|gracias a (vos|ustedes)|ya (lo )?combino|te aviso|les aviso|vemos (el|y)|hasta (luego|ma[ñn]ana|pronto))\b/i.test(entrante)
    // 27/11 (Bety: «Buen finde para ustedes también» / «Bendiciones») → le llegó «¿De qué barrio o ciudad sos?» pegado a la despedida.
    || /\b(bendicion(es)?|buen (finde|fin de semana|d[ií]a)|igualmente|un abrazo|besos|nos hablamos|cuando me organice)\b/i.test(entrante)
    || /\b(nos escrib[ií]s|cuando te organices|buen finde|igual para vos)\b/i.test(respuesta)
    // 2/12 (calidad: Eva «Después te respondo», Virginia «Cuando lo defina te lo digo»): les llegó «¿Me pasás calle y número…?»
    // pegado a «tomate el tiempo». Lo deja para después o la respuesta ya lo despide → sin pregunta de cierre.
    || /\b(despu[eé]s (te|le|les) (respondo|contesto|digo|confirmo)|te lo digo|cuando lo (defina|decida|piense)|(me|nos) (estar[eé] |estaremos )?comunic(o|amos|ando|ar[eé])|lo veo y te|m[aá]s tarde te)\b/i.test(entrante)
    || /\b(t[oó]mate (el|tu)|t[oó]mese (el|su)|cuando quiera|cuando lo tengas)\b/i.test(respuesta)
    // 10/12 (calidad: Claudia «apenas hable con ella te paso datos», Ana «le digo a mi hija y te paso dirección», Marta
    // «suerte para vos», Yo «la semana próxima me contacto»): el bot ya les decía «cuando hables con ella / escribinos»
    // y además les colgaba «¿Me pasás calle y número…?» o «¿De qué barrio o ciudad sos?».
    || /\b((te|le|les) (paso|mando) (los |la |mis )?(datos|direcci[oó]n|dire)|apenas (hable|pueda|sepa)|le (digo|pregunto) a|me contacto|suerte)\b/i.test(entrante)
    || /\b(escribinos|escr[ií]banos|cuando (te decidas|hables|cobres|puedas)|cuando la tengas)\b/i.test(respuesta);
}

/**
 * 6/12 (Roberto, Kit Regalo, AS-00228): pasó «General Paz 2401, Alta Córdoba», el bot le contestó «Te llevamos el kit
 * el jueves a General Paz 2401…» y le pegó «¿Me pasás calle y número así te lo dejo listo?» tres veces seguidas
 * («Ya te pase dire»). El pedido lo tuvo que crear Nico a mano. Si el cliente ya pasó su dirección, la pregunta de
 * cierre no se la vuelve a pedir: le pregunta si lo dejamos agendado (kit) o listo (lo demás), que es lo que el
 * sistema necesita para crear el pedido con la dirección que ya dio. Puro.
 */
export function preguntaDeCierre(o: { sabeLugar: boolean; yaDioDireccion: boolean; hablaDelKit: boolean }): string {
  if (o.yaDioDireccion) return o.hablaDelKit ? "¿Te lo dejo agendado?" : "¿Te lo dejo listo?";
  return o.sabeLugar ? "¿Me pasás calle y número así te lo dejo listo?" : "¿De qué barrio o ciudad sos? Así te digo cuándo te llega.";
}

/**
 * 11/12 (calidad: Carmelot «Ahora decime de qué ciudad sos y te digo el envío exacto. ¿De qué barrio o ciudad sos? Así te
 * digo cuándo te llega.», Mariela «Contame de qué ciudad sos… ¿De qué barrio o ciudad sos?…»): la respuesta ya pedía
 * la ciudad o la dirección sin signo de pregunta y se le colgaba la misma pregunta otra vez. Puro.
 */
export function yaPideElDato(respuesta: string): boolean {
  return /\b(decime|dec[ií]me|contame|cont[aá]me|pasame|p[aá]same|escribime|me dec[ií]s|me cont[aá]s|me pas[aá]s)\b[^.?!\n]{0,40}\b(ciudad|barrio|localidad|zona|calle|direcci[oó]n|de d[oó]nde)\b/i.test(respuesta);
}

/** ¿Ya le mandamos un mensaje con esta frase? (lo nuestro del historial reciente). Puro. */
export function yaLeDijimos(historial: { de: string; texto: string }[], frase: string): boolean {
  return historial.slice(-12).some((h) => h.de === "acopio" && h.texto.includes(frase));
}


/** 27/12 (Josecito, AS-00383): en los últimos mensajes le dijimos que va por Vía Cargo / correo o que se paga antes de despachar. */
export function yaLeDijimosQueVaPorCorreo(historial: { de: string; texto: string }[]): boolean {
  return historial
    .slice(-12)
    .some((h) => h.de === "acopio" && /v[ií]a cargo|por correo|se paga antes de despachar|antes de despacharlo/i.test(h.texto));
}
