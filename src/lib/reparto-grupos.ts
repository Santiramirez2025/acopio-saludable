// 1/1/2027 (Santiago: «necesito un reparto más limpio… todo mejor organizado… sin perder nada»): en qué grupo va cada pedido
// abierto. La pantalla escondía lo que tenía más de 10 días, y un pedido agendado para el 20/1 dejaba de verse. Puro.
export type GrupoReparto = "ahora" | "programado" | "despachado" | "por-cerrar" | "viejo";
export type PedidoGrupo = { estado: string; medioPago: string; notas: string | null; createdAt: Date };

const DIA = 86_400_000;
/** «ENTREGAR EL 20/01/2027», «SEMANA DEL 4/1», «VA EL 5/1»: la fecha, a la medianoche de Argentina. */
export function fechaAgendada(notas: string | null, ahora = new Date()): Date | null {
  const m = /\b(?:entregar el|va el|semana del|pasa al?|para el)\s+(?:\w+\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/i.exec(notas ?? "");
  if (!m) return null;
  const [d, mes] = [Number(m[1]), Number(m[2])];
  if (d < 1 || d > 31 || mes < 1 || mes > 12) return null;
  const local = new Date(ahora.getTime() - 3 * 3600_000);
  let anio = m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : local.getUTCFullYear();
  // Sin año: «28/12» leído en enero es del año que pasó; «4/1» leído en diciembre, del que viene.
  const a = (y: number) => Date.UTC(y, mes - 1, d, 3);
  if (!m[3] && a(anio) - ahora.getTime() > 183 * DIA) anio -= 1;
  else if (!m[3] && ahora.getTime() - a(anio) > 183 * DIA) anio += 1;
  return new Date(a(anio));
}

export const numeroDeGuia = (notas: string | null) => /\bgu[ií]a:?\s*(\d{6,})/i.exec(notas ?? "")?.[1] ?? null;

export function grupoReparto(o: PedidoGrupo, ahora = new Date()): GrupoReparto {
  const n = o.notas ?? "";
  if (/\bYA (LO )?RECIBI[ÓO]/i.test(n)) return "por-cerrar";
  if (o.estado === "ENVIADO" || /\bDESPACHADO\b/.test(n)) return "despachado";
  const f = fechaAgendada(n, ahora);
  if (f) return f.getTime() > ahora.getTime() ? "programado" : "ahora";
  const dias = (ahora.getTime() - o.createdAt.getTime()) / DIA;
  // Las transferencias que no llegan en 4 días no van a la calle.
  if (dias > (o.estado === "PENDIENTE_PAGO" && o.medioPago === "TRANSFERENCIA" ? 4 : 10)) return "viejo";
  return "ahora";
}
