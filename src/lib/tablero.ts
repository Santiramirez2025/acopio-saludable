// Tablero de lectura rápida (15/12, Santiago: «tendría que haber una forma… que algo te lo imprime en el fondo y vos lo
// puedas leer más rápido»). Funciones puras: qué día va cada pedido, qué se le dijo al cliente y en qué está cada charla.
// Lo consulta GET /api/admin/agentes/datos?que=tablero | ?que=buscar&q=… (solo lectura, no manda nada a nadie).

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Hora de Córdoba (UTC-3, sin horario de verano) de una fecha: «14:05». */
export function horaAR(f: Date | string): string {
  const d = new Date(new Date(f).getTime() - 3 * 3_600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/** Día y hora de Córdoba: «15/12 14:05». */
export function fechaAR(f: Date | string): string {
  const d = new Date(new Date(f).getTime() - 3 * 3_600_000);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")} ${horaAR(f)}`;
}

/** Nombre del día en Córdoba: «martes». desfase 1 = mañana. */
export function diaAR(ahora: Date, desfase = 0): string {
  return DIAS[(new Date(ahora.getTime() - 3 * 3_600_000).getUTCDay() + desfase) % 7];
}

/** «Horario: miércoles 16/12 desde las 16 · Referencia: casa azul · Venta por WhatsApp» → partes. */
export function leerNotas(notas: string | null | undefined) {
  const partes = (notas ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
  const horario = partes.find((x) => /^horario:/i.test(x))?.replace(/^horario:\s*/i, "") ?? "";
  const referencia = partes.find((x) => /^referencia:/i.test(x))?.replace(/^referencia:\s*/i, "") ?? "";
  const resto = partes.filter((x) => !/^(horario|referencia):/i.test(x) && !/^venta por whatsapp/i.test(x));
  return { horario, referencia, resto };
}

/** Qué día va según un texto: el primer día que nombra (por posición, no por orden de la semana), «hoy», o "".
 *  Un rango («de lunes a sábado») no es un día. */
export function diaDeHorario(horario: string, hoy: string): string {
  const t = sinTildes(horario);
  const nombres = DIAS.map(sinTildes).join("|");
  if (new RegExp(`\\bde (${nombres}) a (${nombres})\\b`).test(t)) return "";
  const m = t.match(new RegExp(`\\b(${nombres})\\b`));
  if (m) return DIAS[DIAS.map(sinTildes).indexOf(m[1])];
  if (/\bhoy\b/.test(t)) return hoy;
  return "";
}

/** El número de día que trae el texto («martes 22», «16/12»), o null si no trae ninguno. */
export function diaDelMes(texto: string): number | null {
  const t = sinTildes(texto);
  const m = t.match(/\b(\d{1,2})\/(\d{1,2})\b/) ?? t.match(new RegExp(`\\b(?:${DIAS.map(sinTildes).join("|")})\\s+(\\d{1,2})\\b`));
  const d = m ? Number(m[1]) : NaN;
  return d >= 1 && d <= 31 ? d : null;
}

/** En qué lista del reparto va: hoy, mañana, otro día o sin día. Primero el horario y, si no dice nada, toda la nota
 *  (hay pedidos con «Martes 15/12, a la tarde» al final de la nota, sin «Horario:»). Una fecha manda sobre el nombre. */
export function grupoReparto(horario: string, ahora: Date, notas = ""): "hoy" | "manana" | "otro" | "sin-dia" {
  const ar = (desfase: number) => new Date(ahora.getTime() - 3 * 3_600_000 + desfase * 86_400_000).getUTCDate();
  const hoy = diaAR(ahora);
  for (const texto of [horario, notas]) {
    if (!texto) continue;
    const num = diaDelMes(texto);
    if (num !== null) return num === ar(0) ? "hoy" : num === ar(1) ? "manana" : "otro";
    const dia = diaDeHorario(texto, hoy);
    if (dia) return dia === hoy ? "hoy" : dia === diaAR(ahora, 1) ? "manana" : "otro";
  }
  return "sin-dia";
}

type Msg = { de: string; texto: string; fecha: Date | string };

export function recortar(t: string, max: number): string {
  const s = t.replace(/\s*\n+\s*/g, " / ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** El último mensaje nuestro (bot o persona) que le pasó un monto al cliente: «cuánto le dijimos». */
// 15/12 (Silvio): un ofrecimiento suelto después del cierre («si querés sumar avena por $4.600») no es lo que se le
// cobró. Primero el último mensaje con un total («son $…», «Total», «en total»); si no hay, el último con un monto.
export function ultimoMontoDicho(ms: Msg[]): { texto: string; hora: string } | null {
  const nuestros = ms.filter((m) => m.de !== "cliente" && !m.texto.startsWith("[Foto]") && !m.texto.startsWith("[Video]") && /\$\s?\d/.test(m.texto));
  const conTotal = [...nuestros].reverse().find((m) => /\btotal\b|\bson \$|\bqueda en \$|\bsale \$/i.test(m.texto));
  const m = conTotal ?? nuestros[nuestros.length - 1];
  return m ? { texto: recortar(m.texto, 260), hora: fechaAR(m.fecha) } : null;
}

/** En qué está la charla: espera que conteste el cliente, o espera que contestemos nosotros. */
export function enQueEsta(ms: Msg[]): "espera-cliente" | "espera-nosotros" | "sin-mensajes" {
  const ult = [...ms].reverse().find((m) => !/^\[(reacci[oó]n|sticker)/i.test(m.texto));
  if (!ult) return "sin-mensajes";
  return ult.de === "cliente" ? "espera-nosotros" : "espera-cliente";
}

/** ¿Es un cierre que solo pide un sí del cliente? (el bot le preguntó si lo deja listo o armado) */
export function esPreguntaDeCierre(texto: string): boolean {
  return /dejo listo|dejamos (así|armado|listo)|lo armamos|te lo armamos|dejo agendado|armamos de \d/i.test(texto);
}

/** «Mix Clásico con cajú y girasol x 1 kg ×2 · Dátiles con carozo x 1 kg ×1». */
export function textoLleva(items: { producto: string; presentacion: string | null; cantidad: number }[]): string {
  return items.map((i) => `${i.producto}${i.presentacion ? ` ${i.presentacion}` : ""} ×${i.cantidad}`).join(" · ");
}

export type LineaPedido = {
  numero: number;
  cliente: string;
  dia: string;
  horario: string;
  lleva: string;
  total: number;
  envio: number;
  cobro: string;
  direccion: string;
  mapa: string | null;
  /** true: el mapa va a un punto exacto. false: solo a lo que escribió el cliente, puede llevar mal. */
  puntoExacto?: boolean;
  panel: string;
  /** WhatsApp de Santiago con «llego en 15 minutos» ya escrito para este cliente; no envía nada. */
  whatsapp: string | null;
  nota: string;
};

/** Una línea por pedido, lista para leer: «291 Silvio · $47.900 al recibir · …». */
export function lineaTexto(p: LineaPedido): string {
  const partes = [`${p.numero} ${p.cliente}`, `$${p.total.toLocaleString("es-AR")} ${p.cobro}`, p.lleva, p.direccion];
  if (p.horario) partes.push(`🕓 ${p.horario}`);
  if (p.nota) partes.push(p.nota);
  if (p.whatsapp) partes.push(`📲 ${p.whatsapp}`);
  return partes.join(" · ");
}
