// 9/12 (Martín, Lia de Yofre Sur): tocó el anuncio «3 kilos para todo el mes, en la puerta de tu casa» y escribió
// cuatro mensajes seguidos. El anuncio (referral de Meta) viene pegado solo al PRIMERO; la ráfaga la contesta el
// último, que llegaba sin anuncio, así que el vendedor no sabía que era el Trío y le ofreció el Kit de $99.000
// ($109.900 con envío). Se fue con «aviso cualquier cosa».
//
// Regla: si el mensaje que contestamos no trae anuncio, pero la charla registró uno y todavía no le contestamos
// nada desde ese clic (ni el bot ni una persona), es el anuncio de esta ráfaga. Después de la primera respuesta
// ya no se pega: el anuncio no se vuelve a ofrecer en cada mensaje.

export const ANUNCIO_RAFAGA_MAX_MS = 6 * 3_600_000;

export type AnuncioGuardado = { titulo: string | null; fecha: Date | null } | null | undefined;

export function anuncioDeLaRafaga(a: AnuncioGuardado, ultimaSalida: Date | null, ahora = Date.now()): { titulo: string; texto: null } | null {
  if (!a?.titulo?.trim() || !a.fecha) return null;
  if (ahora - a.fecha.getTime() > ANUNCIO_RAFAGA_MAX_MS) return null;
  if (ultimaSalida && ultimaSalida.getTime() >= a.fecha.getTime()) return null;
  return { titulo: a.titulo, texto: null };
}
