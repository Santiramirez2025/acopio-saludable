// Viaje a Córdoba Capital (Santiago, 29/11): «en Córdoba vamos a vender más; tenemos que intentar cobrar antes,
// pero también contra entrega, salvo lugares que no son lindos para ir a cobrar». Decisiones:
//  · envío $9.000 pagando al recibir, $6.000 si transfiere antes del viaje (el Trío no cambia de precio);
//  · el viaje es martes y viernes; lo que se cierra hasta las 20 del día anterior sale en ese viaje;
//  · en los barrios de BARRIOS_PAGO_ANTES no se cobra en la puerta: se pide la transferencia antes. Puro.

// 8/12 (Santiago: «la campaña va 100% a Córdoba; lo que paga ahora, intentamos un poco más»): de los pedidos de Capital,
// 11 eligieron $9.000 al recibir y 5 los $6.000 transfiriendo: manda pagar al recibir. Un solo envío, $10.900, pague
// como pague (Trío $24.000 + $10.900 = $34.900 a la puerta; Kit $99.000 + $10.900 = $109.900).
// 25/12 (Santiago): nos mudamos a Córdoba; el envío a Capital pasa a $5.000 (el Trío sube a $29.900: $34.900 a la puerta).
export const ENVIO_CORDOBA_AL_RECIBIR = 5000;
export const ENVIO_CORDOBA_TRANSFERENCIA = 5000;

// 25/12 (Santiago: «Gran Córdoba de 10 mil a 20 mil, manejalo»): por distancia desde Capital.
const GRAN_CORDOBA: [RegExp, number][] = [
  [/\b(la calera|saldan|villa allende|mendiolaza|malague[nñ]o|villa rivera indarte|el diquecito)\b/, 10000],
  [/\b(unquillo|rio ceballos|salsipuedes|agua de oro)\b/, 15000],
  [/\b(alta gracia|jesus maria|colonia caroya|despenaderos|anisacate)\b/, 20000],
];
const sinTildesCba = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** El envío desde Córdoba a ese lugar: $5.000 en Capital y Carlos Paz; Gran Córdoba, $10.000 a $20.000. Puro. */
export function envioCordobaPara(lugar: string | null | undefined): number {
  const t = sinTildesCba(lugar ?? "");
  if (/\b(villa )?carlos paz\b|\bvcp\b/.test(t)) return ENVIO_CORDOBA_AL_RECIBIR;
  return GRAN_CORDOBA.find(([re]) => re.test(t))?.[1] ?? ENVIO_CORDOBA_AL_RECIBIR;
}
const milesAr = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
// 10/12 23:29 (Santiago: «si tenemos más pedidos podemos viajar más seguido a Córdoba… siempre lo podemos entregar el
// día siguiente, menos el domingo»): viaje de lunes a sábado, lo que se cierra hoy va mañana.
export const DIAS_VIAJE_CORDOBA = "de lunes a sábado";
/** 13/12 (Santiago: «hasta el mediodía pueden agregar pedidos para esa misma tarde»): antes de esta hora, sale hoy. */
export const CORTE_MISMO_DIA_CORDOBA = 12;
/** Días con otro corte. 2/1/2027 (Santiago sale a las 14 con mercadería de más y suma pedidos mientras maneja): hasta las 16. */
const CORTE_ESPECIAL: Record<string, number> = { "2027-01-02": 16 };
export const corteMismoDia = (ahora = new Date()): number => CORTE_ESPECIAL[new Date(ahora.getTime() - 3 * 3600_000).toISOString().slice(0, 10)] ?? CORTE_MISMO_DIA_CORDOBA;

/**
 * Martes o viernes SIN viaje a Córdoba (AAAA-MM-DD, hora de Argentina). 8/12/2026: feriado; Santiago pasó los pedidos de
 * ese viaje al lunes 7 y al viernes 11, pero el bot siguió prometiendo «mañana martes 8/12» a cada lead de Capital
 * (Ana María, Isabel, Patricia, Adberto, Segundo, Graciela AS-00230: 7/12). El próximo viaje salta estas fechas.
 */
export const SIN_VIAJE_CORDOBA = new Set<string>(["2026-12-08", "2026-12-24", "2026-12-25"]);

/**
 * Días EXTRA con viaje a Córdoba (AAAA-MM-DD). 8/12 20:39 (Santiago, campaña nueva en Córdoba): «todo lo que entre esta
 * noche puede ir para mañana; para cerrar ventas prometemos, después lo arreglamos si no podemos ir por un solo envío;
 * la prioridad es cerrar». En estos días el corte es a las 14 del mismo día («los que contesten que lo quieren mañana tienen hasta las 14»).
 */
/** día → desde cuándo se ofrece (los pedidos anteriores ya tenían su día). */
export const VIAJE_EXTRA_CORDOBA: Record<string, string> = { "2026-12-09": "2026-12-08T23:30:00Z" };

const extraVigente = (dia: string, ahora: Date) => !!VIAJE_EXTRA_CORDOBA[dia] && ahora.getTime() >= Date.parse(VIAJE_EXTRA_CORDOBA[dia]);

/** Hay viaje a Córdoba ese día (fecha con la hora de Argentina en campos UTC). */
export function hayViajeCordoba(f: Date, ahora = new Date()): boolean {
  const dow = f.getUTCDay();
  const dia = f.toISOString().slice(0, 10);
  if (extraVigente(dia, ahora)) return true;
  return dow !== 0 && !SIN_VIAJE_CORDOBA.has(dia);
}

/**
 * Barrios de Córdoba donde se pide transferencia antes (no se va a cobrar en la puerta). La carga Santiago;
 * en minúscula y sin tildes. Vacía = en todo Córdoba se puede pagar al recibir.
 */
export const BARRIOS_PAGO_ANTES: string[] = [];

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** El texto (dirección o charla) nombra un barrio donde se cobra antes. */
export function barrioPagoAntes(texto: string, lista: string[] = BARRIOS_PAGO_ANTES): string | null {
  const t = norm(texto);
  return lista.find((b) => b && new RegExp(`\\b${norm(b).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(t)) ?? null;
}

/** Próximo viaje (martes o viernes) desde ahora en Argentina, con corte a las 20 del día anterior. */
const NOMBRE_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export function proximoViajeCordoba(ahora = new Date()): { dia: string; fecha: Date } {
  const ar = new Date(ahora.getTime() - 3 * 3600_000); // hora Argentina en campos UTC
  // Desde el 10/12: el día siguiente con viaje (lunes a sábado). 13/12 (Santiago): lo que se cierra antes de las 12
  // sale ese mismo día a la tarde, si ese día hay viaje.
  const mismoDia = ar.getUTCHours() < corteMismoDia(ahora);
  for (let d = mismoDia ? 0 : 1; d <= 15; d++) {
    const f = new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() + d));
    if (hayViajeCordoba(f, ahora)) return { dia: NOMBRE_DIA[f.getUTCDay()], fecha: f };
  }
  return { dia: "martes", fecha: ar };
}

const esHoy = (f: Date, ahora: Date) => {
  const ar = new Date(ahora.getTime() - 3 * 3600_000);
  return Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate()) === f.getTime();
};

/** El primer viaje DESPUÉS de hoy: «mañana miércoles 16/12» o «el lunes 21/12». Puro. */
export function viajeTrasHoyTexto(ahora = new Date()): string {
  const ar = new Date(ahora.getTime() - 3 * 3600_000);
  for (let d = 1; d <= 15; d++) {
    const f = new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() + d));
    if (hayViajeCordoba(f, ahora)) return `${d === 1 ? "mañana" : "el"} ${NOMBRE_DIA[f.getUTCDay()]} ${f.getUTCDate()}/${f.getUTCMonth() + 1}`;
  }
  return "en el próximo viaje";
}

/** 15/12 (Santiago): el viaje de hoy es un intento; si no entra, el siguiente. */
const textoViajeHoySiEntra = (ahora: Date) => `intentamos que vaya en el viaje a Córdoba de hoy a la tarde; si no, va ${viajeTrasHoyTexto(ahora)}`;

/** 15/12: si el cierre cae en el viaje de hoy, se agenda el siguiente («mañana miércoles 16/12»); null si ya iba otro día. */
export function respaldoViajeCordoba(ahora = new Date(), pedido: number | null = null): string | null {
  const v = proximoViajeCordoba(ahora);
  if (!esHoy(v.fecha, ahora)) return null;
  return pedido === null || pedido === 0 ? viajeTrasHoyTexto(ahora) : null;
}

/** El texto del envío a Córdoba que ve el cliente. */
export function detalleEnvioCordoba(lugar: string, ahora = new Date()): string {
  // 11/12 (Santiago: «a la gente le molesta leer tanto; imagen y un texto muy corto»): la foto ya trae el total.
  const v = proximoViajeCordoba(ahora);
  const ar = new Date(ahora.getTime() - 3 * 3600_000);
  const manana = Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() + 1) === v.fecha.getTime();
  const hoy = Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate()) === v.fecha.getTime();
  if (hoy) return `Envío a ${lugar} $${milesAr(envioCordobaPara(lugar))}. Intentamos llevártelo hoy a la tarde; si no, ${viajeTrasHoyTexto(ahora)}, y lo pagás cuando te llega.`;
  return `Envío a ${lugar} $${milesAr(envioCordobaPara(lugar))}. Te lo llevamos ${hoy ? "hoy " : manana ? "mañana " : "el "}${v.dia} ${v.fecha.getUTCDate()}/${v.fecha.getUTCMonth() + 1}${hoy ? " a la tarde" : ""} y lo pagás cuando te llega.`;
}

/** «va en el viaje a Córdoba del viernes 4/12»: lo que se le dice al cerrar un pedido de Capital (2/12). */
export function textoViajeCordoba(ahora = new Date()): string {
  const v = proximoViajeCordoba(ahora);
  if (esHoy(v.fecha, ahora)) return textoViajeHoySiEntra(ahora);
  return `va en el viaje a Córdoba del ${v.dia} ${v.fecha.getUTCDate()}/${v.fecha.getUTCMonth() + 1}`;
}

/**
 * 15/12: como textoViajeCordoba, pero con el día que pidió el cliente (días desde hoy, o null). Si ese día no hay
 * viaje o llega antes del próximo, va el primer viaje real después de ese.
 */
export function textoViajeCordobaPedido(ahora = new Date(), pedido: number | null = null): string {
  if (pedido === null) return textoViajeCordoba(ahora);
  const v = proximoViajeCordoba(ahora);
  const ar = new Date(ahora.getTime() - 3 * 3600_000);
  for (let d = pedido; d <= pedido + 15; d++) {
    const f = new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() + d));
    if (f.getTime() >= v.fecha.getTime() && hayViajeCordoba(f, ahora)) return esHoy(f, ahora) ? textoViajeHoySiEntra(ahora) : `va en el viaje a Córdoba del ${NOMBRE_DIA[f.getUTCDay()]} ${f.getUTCDate()}/${f.getUTCMonth() + 1}`;
  }
  return textoViajeCordoba(ahora);
}
