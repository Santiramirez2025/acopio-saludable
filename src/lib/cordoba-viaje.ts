// Viaje a Córdoba Capital (Santiago, 29/11): «en Córdoba vamos a vender más; tenemos que intentar cobrar antes,
// pero también contra entrega, salvo lugares que no son lindos para ir a cobrar». Decisiones:
//  · envío $9.000 pagando al recibir, $6.000 si transfiere antes del viaje (el Trío no cambia de precio);
//  · el viaje es martes y viernes; lo que se cierra hasta las 20 del día anterior sale en ese viaje;
//  · en los barrios de BARRIOS_PAGO_ANTES no se cobra en la puerta: se pide la transferencia antes. Puro.

// 8/12 (Santiago: «la campaña va 100% a Córdoba; lo que paga ahora, intentamos un poco más»): de los pedidos de Capital,
// 11 eligieron $9.000 al recibir y 5 los $6.000 transfiriendo: manda pagar al recibir. Un solo envío, $10.900, pague
// como pague (Trío $24.000 + $10.900 = $34.900 a la puerta; Kit $99.000 + $10.900 = $109.900).
export const ENVIO_CORDOBA_AL_RECIBIR = 10900;
export const ENVIO_CORDOBA_TRANSFERENCIA = 10900;
export const DIAS_VIAJE_CORDOBA = "martes y viernes";

/**
 * Martes o viernes SIN viaje a Córdoba (AAAA-MM-DD, hora de Argentina). 8/12/2026: feriado; Santiago pasó los pedidos de
 * ese viaje al lunes 7 y al viernes 11, pero el bot siguió prometiendo «mañana martes 8/12» a cada lead de Capital
 * (Ana María, Isabel, Patricia, Adberto, Segundo, Graciela AS-00230: 7/12). El próximo viaje salta estas fechas.
 */
export const SIN_VIAJE_CORDOBA = new Set<string>(["2026-12-08"]);

/** Hay viaje a Córdoba ese día (fecha con la hora de Argentina en campos UTC). */
export function hayViajeCordoba(f: Date): boolean {
  const dow = f.getUTCDay();
  return (dow === 2 || dow === 5) && !SIN_VIAJE_CORDOBA.has(f.toISOString().slice(0, 10));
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
export function proximoViajeCordoba(ahora = new Date()): { dia: "martes" | "viernes"; fecha: Date } {
  const ar = new Date(ahora.getTime() - 3 * 3600_000); // hora Argentina en campos UTC
  for (let d = 1; d <= 15; d++) {
    const f = new Date(Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate() + d));
    const dow = f.getUTCDay();
    if (!hayViajeCordoba(f)) continue;
    // Corte: el día anterior a las 20 h.
    const corte = new Date(f.getTime() - 4 * 3600_000); // 20:00 del día anterior (hora AR en campos UTC)
    if (ar.getTime() <= corte.getTime()) return { dia: dow === 2 ? "martes" : "viernes", fecha: f };
  }
  return { dia: "martes", fecha: ar };
}

/** El texto del envío a Córdoba que ve el cliente. */
export function detalleEnvioCordoba(lugar: string, ahora = new Date()): string {
  const v = proximoViajeCordoba(ahora);
  const dd = `${v.fecha.getUTCDate()}/${v.fecha.getUTCMonth() + 1}`;
  return `Envío a ${lugar}: $10.900, te lo llevamos a tu casa y lo pagás cuando te llega (efectivo o transferencia). Va en el viaje a Córdoba del ${v.dia} ${dd} (viajamos martes y viernes).`;
}

/** «va en el viaje a Córdoba del viernes 4/12»: lo que se le dice al cerrar un pedido de Capital (2/12). */
export function textoViajeCordoba(ahora = new Date()): string {
  const v = proximoViajeCordoba(ahora);
  return `va en el viaje a Córdoba del ${v.dia} ${v.fecha.getUTCDate()}/${v.fecha.getUTCMonth() + 1}`;
}
