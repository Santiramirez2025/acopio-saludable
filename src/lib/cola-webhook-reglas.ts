// 20/12: reglas puras de la cola del webhook de WhatsApp (ver cola-webhook.ts).
export type ItemCola = { id: string; payload: unknown };
export const ESPERA_REINTENTO_MIN = 3;
export const MAX_INTENTOS = 6;
export const VIGENCIA_HORAS = 72;

/** Pura: cuáles de la cola hay que volver a procesar ahora. Los recién llegados los está atendiendo el webhook. */
export function paraReintentar<T extends { recibido: Date; procesado: Date | null; intentos: number }>(filas: T[], ahoraMs: number): T[] {
  return filas.filter(
    (f) =>
      !f.procesado &&
      f.intentos < MAX_INTENTOS &&
      ahoraMs - f.recibido.getTime() >= ESPERA_REINTENTO_MIN * 60_000 &&
      ahoraMs - f.recibido.getTime() <= VIGENCIA_HORAS * 3_600_000,
  );
}

