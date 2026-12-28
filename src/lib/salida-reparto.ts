import { proximoViajeCordoba as proximoViajeCordobaFecha, SIN_VIAJE_CORDOBA, viajeTrasHoyTexto } from "./cordoba-viaje";

// Reparto propio en Carlos Paz y la zona (regla de Santiago, 12/11): sale todos los días a las 16,
// salvo domingo. Lo que se paga antes de las 15 sale ese mismo día; lo que se paga después, en el reparto siguiente.
// Es la misma regla que usa el vendedor de WhatsApp (notaPlazoEntrega): la web y el bot dicen lo mismo.

export const HORA_LIMITE_PAGO = 11; // 27/12 (Santiago): el reparto sale desde el mediodía; lo cerrado antes de las 11 entra hoy
export const HORA_REPARTO = 12;
const AR_MS = 3 * 3_600_000; // Argentina, UTC−3 sin horario de verano

export type AvisoReparto = {
  /** "hoy" | "mañana" | "el lunes" … (día en que sale el reparto). */
  dia: string;
  /** Si sale hoy: milisegundos que quedan para pagar a tiempo. */
  restaMs: number | null;
};

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** Días sin reparto además de los domingos (AAAA-MM-DD, hora de Argentina). 23/11/2026: feriado, el proveedor no abrió
 *  y Santiago pasó los 21 pedidos al martes. */
export const SIN_REPARTO = new Set<string>(["2026-11-23", "2026-12-24", "2026-12-25"]); // 23/12: Santiago corta la venta por Navidad

function hayReparto(ahoraMs: number, salto: number): boolean {
  const d = new Date(ahoraMs - AR_MS + salto * 86_400_000);
  return d.getUTCDay() !== 0 && !SIN_REPARTO.has(d.toISOString().slice(0, 10));
}

export function avisoReparto(ahoraMs: number): AvisoReparto {
  const local = new Date(ahoraMs - AR_MS);
  const diaSemana = local.getUTCDay();
  const limiteHoy = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), HORA_LIMITE_PAGO) + AR_MS;
  if (hayReparto(ahoraMs, 0) && ahoraMs < limiteHoy) return { dia: "hoy", restaMs: limiteHoy - ahoraMs };
  // Próximo día con reparto (domingos y días de SIN_REPARTO no hay).
  let salto = 1;
  while (!hayReparto(ahoraMs, salto)) salto++;
  return { dia: salto === 1 ? "mañana" : `el ${DIAS[(diaSemana + salto) % 7]}`, restaMs: null };
}

/** Primer día con reparto después de hoy (salto ≥ 1), sin domingos ni días de SIN_REPARTO. */
function saltoSiguienteReparto(ahoraMs: number): number {
  let salto = 1;
  while (!hayReparto(ahoraMs, salto)) salto++;
  return salto;
}

/** «mañana miércoles 16/12» o «el lunes 21/12»: el reparto que va si el de hoy no entra. Puro. */
export function siguienteRepartoTexto(ahoraMs: number): string {
  const salto = saltoSiguienteReparto(ahoraMs);
  return `${salto === 1 ? "mañana" : "el"} ${fechaCorta(ahoraMs, salto)}`;
}

/**
 * 15/12 (Santiago: «Terminamos, cerramos la venta… intentamos que vaya en el pedido de hoy, pero si no va a ir mañana,
 * decirle»): ya no se promete «sale hoy» seguro. Se dice en la misma charla, al cerrar, sin mensajes aparte.
 */
export function textoHoySiEntra(ahoraMs: number): string {
  return `intentamos que vaya en el reparto de hoy del mediodía; si no, sale ${siguienteRepartoTexto(ahoraMs)}`;
}

/**
 * 15/12: si el cierre de hoy cae en el reparto de hoy, el pedido se agenda para el siguiente («mañana miércoles 16/12»)
 * y el de hoy queda como intento. null si el pedido ya iba otro día. Puro.
 */
export function respaldoReparto(ahoraMs: number, pedido: number | null): string | null {
  const salto = pedido === null ? (avisoReparto(ahoraMs).dia === "hoy" ? 0 : 1) : saltoRepartoPedido(ahoraMs, pedido);
  return salto === 0 ? siguienteRepartoTexto(ahoraMs) : null;
}

/** Día del próximo reparto DESPUÉS de hoy (lo por encargo llega de La Granja de un día para el otro):
 *  «mañana» de lunes a viernes, «el lunes» el sábado (domingo no hay reparto). */
export function proximoRepartoTrasHoy(ahoraMs: number): string {
  const diaSemana = new Date(ahoraMs - AR_MS).getUTCDay();
  let salto = 1;
  while ((diaSemana + salto) % 7 === 0) salto++;
  return salto === 1 ? "mañana" : `el ${DIAS[(diaSemana + salto) % 7]}`;
}

/**
 * Nota con el día real del reparto para el vendedor de WhatsApp (15/11, Nico y Laura: el domingo el bot le dijo a
 * Miryam «lo llevamos en el reparto de las 16», a María Teresa y a Atilio «sale hoy», y a Nanci le mandó el video
 * «si pagás antes de las 15, hoy lo tenés»). Las instrucciones dicen la regla, pero el modelo no sabe qué día ni qué
 * hora es: esta nota se la dice en cada mensaje.
 */
/** Próximo viaje a Córdoba (de lunes a sábado, el día siguiente), siempre después de hoy: «el viernes 4/12». Puro. */
export function proximoViajeCordoba(ahoraMs: number): string {
  // 8/12: mismo cálculo que el resto (cordoba-viaje.ts), con los días extra y su corte.
  const v = proximoViajeCordobaFecha(new Date(ahoraMs));
  const hoyAr = new Date(ahoraMs - AR_MS);
  const dias = Math.round((Date.UTC(v.fecha.getUTCFullYear(), v.fecha.getUTCMonth(), v.fecha.getUTCDate()) - Date.UTC(hoyAr.getUTCFullYear(), hoyAr.getUTCMonth(), hoyAr.getUTCDate())) / 86_400_000);
  const pre = dias === 0 ? "hoy" : dias === 1 ? "mañana" : "el";
  return `${pre} ${DIAS[v.fecha.getUTCDay()]} ${v.fecha.getUTCDate()}/${v.fecha.getUTCMonth() + 1}`;
}

/** Feriados sin viaje en los próximos 7 días: «El martes 8/12 es feriado: ese día NO hay viaje a Córdoba.» */
function feriadosViaje(ahoraMs: number): string {
  const hoy = new Date(ahoraMs - AR_MS).toISOString().slice(0, 10);
  const limite = new Date(ahoraMs - AR_MS + 7 * 86_400_000).toISOString().slice(0, 10);
  return [...SIN_VIAJE_CORDOBA]
    .filter((f) => f > hoy && f <= limite)
    .map((f) => {
      const d = new Date(`${f}T00:00:00Z`);
      return ` El ${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1} es feriado: ese día NO hay viaje a Córdoba; no lo ofrezcas ni lo nombres como próximo viaje.`;
    })
    .join("");
}

/** 1/12 (Señor Guía, Yofre Norte): el bot le prometió «mañana miércoles» a Córdoba capital. Córdoba va en el viaje. */
export function notaViajeCordoba(ahoraMs: number): string {
  return `(CÓRDOBA CAPITAL y alrededores —cualquier barrio de Córdoba, Malagueño, La Calera, Villa Allende, Saldán, Mendiolaza, Unquillo, Río Ceballos—: NO van en el reparto diario. Van en el viaje a Córdoba (de lunes a sábado; lo que se cierra antes de las 12 lo intentamos llevar ese mismo día a la tarde y, si no entra, va al día siguiente; lo de después va al día siguiente; domingo no hay); el próximo es ${proximoViajeCordoba(ahoraMs)}.${proximoViajeCordoba(ahoraMs).startsWith("hoy") ? ` No prometas «hoy» seguro: al cerrar decí «intentamos que vaya en el viaje de hoy; si no, va ${viajeTrasHoyTexto(new Date(ahoraMs))}», en el mismo mensaje y sin avisos aparte.` : ""}${feriadosViaje(ahoraMs)} A un cliente de esa zona nunca le digas «mañana» ni «hoy» salvo que ese sea el día del viaje. EXCEPCIÓN, EL KIT REGALO: NO va en el viaje; lo llevamos aparte, de lunes a sábado, a Córdoba y a Carlos Paz. Si ya tiene su pedido del kit, el día es el que dice el pedido o el que le confirmó el sistema en la charla: nunca lo cambies ni le hables del viaje del martes o del viernes. Si pregunta por otro día, decile que se lo llevamos el día que le quede cómodo de lunes a sábado y que el equipo se lo confirma.)`;
}

export function notaRepartoDeHoy(ahoraMs: number): string {
  const local = new Date(ahoraMs - AR_MS);
  const hoy = DIAS[local.getUTCDay()];
  const hora = `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`;
  const a = avisoReparto(ahoraMs);
  if (a.dia === "hoy")
    return `(REPARTO, solo Carlos Paz y la zona: hoy es ${hoy}, son las ${hora}. Lo que se cierra antes de las 11 lo intentamos llevar en el reparto de hoy del mediodía; si no entra, sale ${siguienteRepartoTexto(ahoraMs)}. No prometas «hoy» seguro ni «hoy lo tenés»: al cerrar decí «intentamos que vaya en el reparto de hoy; si no, te lo llevo ${siguienteRepartoTexto(ahoraMs)}», en el mismo mensaje y sin avisos aparte.)`;
  const nombre = DIAS[(local.getUTCDay() + (a.dia === "mañana" ? 1 : 2)) % 7];
  const motivo = local.getUTCDay() === 0 ? "los domingos no hay reparto" : !hayReparto(ahoraMs, 0) ? "hoy no hay reparto (feriado)" : "ya pasaron las 15";
  return `(REPARTO, solo Carlos Paz y la zona: hoy es ${hoy}, son las ${hora} y ${motivo}. Lo próximo sale ${a.dia === "mañana" ? `mañana ${nombre}` : a.dia} desde el mediodía. No digas «hoy lo tenés», «sale hoy», «en el reparto de hoy» ni «si pagás antes de las 11»: decí «te lo llevo ${a.dia === "mañana" ? `mañana ${nombre}` : a.dia} desde el mediodía».${motivo === "ya pasaron las 15" ? " ESTO VALE SOLO PARA PEDIDOS NUEVOS: si en la charla ya le avisamos HOY que su pedido (código AS) sale en el reparto de hoy, o el cadete le escribió que está llegando, NO le cambies el día ni digas «mañana»: su pedido sale HOY, el cadete está repartiendo y le escribe antes de llegar." : ""})`;
}

/** Cierre del mensaje con el alias (Carlos Paz y la zona): «sale hoy en el reparto de las 16» o «sale mañana lunes desde las 16». */
export function textoSalidaReparto(ahoraMs: number): string {
  const a = avisoReparto(ahoraMs);
  if (a.dia === "hoy") return textoHoySiEntra(ahoraMs);
  const dia = new Date(ahoraMs - AR_MS).getUTCDay();
  return `sale ${a.dia === "mañana" ? `mañana ${DIAS[(dia + 1) % 7]}` : a.dia} en el reparto del mediodía`;
}

/**
 * 15/12 (revisión de chats): el cierre decía «sale mañana martes en el reparto de las 16» aunque el cliente había
 * pedido el jueves. Lee los últimos mensajes del CLIENTE y devuelve cuántos días desde hoy pidió («el jueves»,
 * «pasado mañana», «mañana», «hoy», «el lunes de la semana que viene»), o null si no pidió ninguno. Puro.
 */
export function diaPedidoPorCliente(textosCliente: string[], ahoraMs: number): number | null {
  const suyos = textosCliente.slice(-8).map((t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
  const semanaQueViene = suyos.some((t) => /semana que viene|proxima semana|la otra semana/.test(t));
  const NOMBRES = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
  const hoy = new Date(ahoraMs - AR_MS).getUTCDay();
  for (let i = suyos.length - 1; i >= 0; i--) {
    const t = suyos[i];
    // 16/12 (Clara, AS-00310): «¿Puede ser para el viernes?» y después «Porque mañana no hay nadie en casa»: ese
    // «mañana» es el día que NO puede. Se saltea y vale el viernes (el pedido había salido para el jueves).
    if (/\bmanana (no|nadie|tampoco)\b|\bno (estoy|estamos|hay nadie|puedo|voy a estar) manana\b/.test(t)) continue;
    if (/pasado manana/.test(t)) return 2;
    const m = /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/.exec(t);
    if (m) {
      // 15/12 (Noemí 278, Liliana 288): un martes, «el martes» es hoy, no dentro de una semana (les dijimos «martes
      // 22/12» con el pedido para hoy). Solo salta 7 días si dijo «la semana que viene».
      let salto = (NOMBRES.indexOf(m[1]) - hoy + 7) % 7;
      if (salto === 0 && semanaQueViene) salto = 7;
      const hastaLunes = (1 - hoy + 7) % 7 || 7;
      if (semanaQueViene && salto > 0 && salto < hastaLunes) salto += 7;
      return salto;
    }
    if (/\bmanana\b/.test(t) && !/\bde manana\b|\bpor la manana\b|\bla manana\b/.test(t)) return 1;
    if (/\b(para hoy|hoy mismo|hoy lo|hoy me|llega hoy|sale hoy)\b/.test(t)) return 0;
  }
  return null;
}

/** «jueves 17/12». */
function fechaCorta(ahoraMs: number, salto: number): string {
  const d = new Date(ahoraMs - AR_MS + salto * 86_400_000);
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

/**
 * Cierre del pedido de la zona con el día que pidió el cliente (15/12). Sin día pedido, el de siempre
 * (textoSalidaReparto). Con un día posible (hay reparto y no es antes del primero que llega), ese día con su fecha:
 * «sale el jueves 17/12 en el reparto de las 16». Si pidió un día que no llega o sin reparto (hoy después de las 15,
 * domingo, feriado), el primero real después de ese, con su fecha, nunca «mañana» suelto.
 */
function saltoRepartoPedido(ahoraMs: number, pedido: number): number {
  const a = avisoReparto(ahoraMs);
  let primero = 0;
  if (a.dia !== "hoy") {
    primero = 1;
    while (!hayReparto(ahoraMs, primero)) primero++;
  }
  let salto = Math.max(pedido, primero);
  while (!hayReparto(ahoraMs, salto)) salto++;
  return salto;
}

/** Recibo (15/12): «Hoy si entra, si no mañana miércoles 16/12, desde las 16 h». */
export function entregaHoySiEntra(ahoraMs: number): string {
  return `Hoy si entra, si no ${siguienteRepartoTexto(ahoraMs)}, desde el mediodía`;
}

/** Para el recibo en imagen (15/12): «Jueves 17/12, desde las 16 h» con el día pedido; null sin día pedido. */
export function entregaCortaPedida(ahoraMs: number, pedido: number | null): string | null {
  if (pedido === null) return null;
  const salto = saltoRepartoPedido(ahoraMs, pedido);
  if (salto === 0) return entregaHoySiEntra(ahoraMs);
  const f = fechaCorta(ahoraMs, salto);
  return `${salto === 1 ? "Mañana " : ""}${salto === 1 ? f : f.charAt(0).toUpperCase() + f.slice(1)}, desde el mediodía`;
}

export function textoSalidaRepartoPedida(ahoraMs: number, pedido: number | null): string {
  if (pedido === null) return textoSalidaReparto(ahoraMs);
  const salto = saltoRepartoPedido(ahoraMs, pedido);
  if (salto === 0) return textoHoySiEntra(ahoraMs);
  const cuando = salto === 1 ? `mañana ${fechaCorta(ahoraMs, 1)}` : `el ${fechaCorta(ahoraMs, salto)}`;
  return `sale ${cuando} en el reparto del mediodía`;
}

/** Nota para el vendedor (IA) con el día que pidió el cliente: manda sobre la nota del reparto de hoy (15/12). */
export function notaDiaPedido(ahoraMs: number, pedido: number | null): string {
  if (pedido === null) return "";
  return `(DÍA QUE PIDIÓ EL CLIENTE: pidió que se lo lleven otro día. Si es de Carlos Paz y la zona, ${textoSalidaRepartoPedida(ahoraMs, pedido)}. Usá ese día y no le digas «mañana» ni otro día distinto. Si es de Córdoba Capital, el viaje es de lunes a sábado: decile que se lo llevamos ese día.)`;
}

/**
 * Plazo de la zona propia para el checkout y el bot (Laura y Nico, 16/11): el plazo guardado por defecto
 * («24 a 48 hs hábiles») contradecía el reparto diario de las 16 que dice la ficha. Si el plazo guardado es el de
 * por defecto (o está vacío), se dice el día real; si Santiago escribió otro en el panel, manda el suyo.
 */
export function plazoZonaPropia(guardado: string | undefined, ahoraMs: number): string {
  if (guardado && !/24\s*a\s*48|reparto del mediodía/i.test(guardado)) return guardado;
  const a = avisoReparto(ahoraMs);
  const dia = new Date(ahoraMs - AR_MS).getUTCDay();
  const nombre = (salto: number) => DIAS[(dia + salto) % 7];
  if (a.dia === "hoy") {
    const sig = proximoRepartoTrasHoy(ahoraMs);
    return `el reparto de hoy al mediodía si se pide antes de las 11 (si no, ${sig === "mañana" ? `mañana ${nombre(1)}` : sig} desde el mediodía)`;
  }
  return `el reparto de ${a.dia === "mañana" ? `mañana ${nombre(1)}` : a.dia} desde el mediodía`;
}

/** «2 h 10 min», «45 min». */
export function textoResta(ms: number): string {
  const horas = Math.floor(ms / 3_600_000);
  const minutos = Math.max(1, Math.floor((ms % 3_600_000) / 60_000));
  return `${horas > 0 ? `${horas} h ` : ""}${minutos} min`;
}

/** Hora pactada en las notas del pedido («a las 19», «19 hs», «19:30»); si no hay, la del reparto (16). */
export function horaSalidaPactada(notas: string | null | undefined): number {
  const m = (notas ?? "").match(/\b(?:a\s+partir\s+de\s+las|a\s+las|desde\s+las|tipo)\s+(\d{1,2})(?:[:.](\d{2}))?|\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:h|hs|horas)\b/i);
  if (!m) return HORA_REPARTO;
  const h = Number(m[1] ?? m[3]);
  const min = Number(m[2] ?? m[4] ?? 0);
  return h >= 8 && h <= 22 ? h + min / 60 : HORA_REPARTO;
}

function textoHora(h: number): string {
  const min = Math.round((h % 1) * 60);
  return min ? `${Math.floor(h)}:${String(min).padStart(2, "0")}` : String(Math.floor(h));
}

/**
 * Pedido que ya salió en el reparto (Nico, 16/11): con AS-85 en la camioneta, a las 16:01 el bot le dijo a Graciela
 * «como ya pasaron las 15, tu pedido sale mañana martes» y después «¿te llegó todo bien?»; ella entendió que no iba
 * y lo canceló. A Viki (AS-88, esperando en Tanti) le preguntó «¿te llegó todo bien?» antes de la entrega.
 * La nota del día del reparto vale para pedidos nuevos; uno ENVIADO ya va en camino y manda sobre esa nota.
 *
 * Laura, 17/11: Gonza pasa a ENVIADO a las 8:15 los pedidos del reparto de la TARDE, y a las 8:41 el bot le dijo a
 * Quique (AS-105, entrega a las 19) y a Lidia (AS-92, espera en un cruce desde las 16) «el cadete va en camino».
 * Antes de la hora del reparto (o de la pactada en las notas) se dice que está en el reparto de hoy y a qué hora sale;
 * «va en camino» solo después. Y no se nombra a Santiago (regla del 16/11): «el equipo».
 */
export function notaPedidoEnCamino(
  estado: string | null | undefined,
  codigo: string,
  ahoraMs: number = Date.now(),
  notas?: string | null,
  actualizadoMs?: number | null,
): string {
  if (estado !== "ENVIADO") return "";
  const local = new Date(ahoraMs - AR_MS);
  // 18/12: Móni (AS-00178, Bialet Massé) quedó ENVIADO desde el 25/11 sin entregarse, y el bot le dijo el 15/12 y el
  // 17/12 «tu pedido está en el reparto de hoy». ENVIADO vale solo el día en que se pasó a ese estado.
  if (actualizadoMs != null && new Date(actualizadoMs - AR_MS).toISOString().slice(0, 10) !== local.toISOString().slice(0, 10)) {
    return `(PEDIDO PENDIENTE SIN DÍA: el pedido ${codigo} de este cliente todavía no se entregó y no tiene día confirmado. NO le digas que está en el reparto de hoy ni que va en camino, y no le prometas día ni horario. Pedile disculpas si reclama, decile que lo confirmás con el equipo y le avisás por acá.)`;
  }
  const ahoraH = local.getUTCHours() + local.getUTCMinutes() / 60;
  const salida = horaSalidaPactada(notas);
  const comun = `Esto manda sobre la nota del reparto: no le digas que sale mañana ni otro día, no le cambies el día y no le preguntes si le llegó.`;
  const cambios = `Si quiere cancelar, cambiar la dirección o no va a estar, decile que se lo avisás al equipo ya mismo.`;
  if (ahoraH < salida) {
    const hora = textoHora(salida);
    return `(PEDIDO EN EL REPARTO DE HOY: el pedido ${codigo} de este cliente está en el reparto de hoy, que sale desde las ${hora}. ${comun} Todavía NO va en camino: no digas «va en camino», «ya salió» ni «está llegando», y no le pidas que espere afuera. Decile que su pedido está en el reparto de hoy, sale desde las ${hora} y el cadete le escribe por acá cuando esté llegando. ${cambios})`;
  }
  return `(PEDIDO EN CAMINO: el pedido ${codigo} de este cliente ya salió en el reparto de hoy y el cadete lo está llevando. ${comun} Decile que el cadete va en camino con su pedido y le escribe por acá cuando esté llegando. ${cambios})`;
}
