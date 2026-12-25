// Envío de un pedido de WhatsApp. Puro: se prueba sin base.
//
// 30/11 (Cerrador 18:13): AS-202 Angélica (La Falda) retira el miércoles en la YPF del centro de Carlos Paz y
// paga ahí $24.000. El pedido se creó con costoEnvio 0, pero como el lugar era «Villa Carlos Paz» el envío
// se recalculó por zona y quedó $27.000: se le había dicho $24.000. El retiro en el punto de encuentro (YPF)
// no lleva envío; solo cuando quien arma el pedido lo marca a mano (panel), nunca por un 0 viejo del bot.

import { ENVIO_CORDOBA_AL_RECIBIR, ENVIO_CORDOBA_TRANSFERENCIA } from "./cordoba-viaje";

/** La tarifa más alta del reparto propio (Cosquín, $13.000, 8/12). */
export const ENVIO_PROPIO_MAX = 13000;
/** A Córdoba Capital: $10.900 desde el 8/12; $6.000 y $9.000 solo si ya se le habían prometido. */
const ENVIOS_CORDOBA_VALIDOS = [ENVIO_CORDOBA_AL_RECIBIR, ENVIO_CORDOBA_TRANSFERENCIA, 6000, 9000, 10900, 10000, 15000, 20000];

export type EnvioWhatsapp = { envio: number; propia: boolean; retiro: boolean };

/**
 * zonaPropia y capital vienen de zonaDeLugar; envioZona es lo que cobra la zona propia para ese subtotal.
 * retiro = true: retira en el punto de encuentro (YPF), envío $0 aunque el lugar sea de la zona.
 */
export function envioPedidoWhatsapp(a: {
  zonaPropia: boolean;
  capital: boolean;
  envioZona: number;
  costo: number | null;
  medioPago: "TRANSFERENCIA" | "AL_RECIBIR";
  retiro?: boolean;
}): EnvioWhatsapp {
  if (a.retiro) return { envio: 0, propia: true, retiro: true };
  // 6/12 (calidad: Jose AS-00226 Bialet, Moises AS-00225 Tanti): el bot cotizó $5.000 y el cierre pasó el lugar
  // por defecto «Villa Carlos Paz», así que la zona recalculaba $3.000 y el pedido salió «$27.000 con $3.000».
  // En la zona propia vale lo mayor entre la regla de la zona y lo que ya le cotizamos: nunca menos que lo dicho.
  // 9/12 (calidad: Moni AS-00255 Bialet, Rosanna AS-00254 B° Alberdi): el cierre pasó como costo de envío el total
  // del pedido ($91.200) y, a Córdoba Capital, los $5.000 de Carlos Paz. Un costo fuera de lo posible no se usa:
  // en la zona propia ninguna tarifa pasa de ENVIO_PROPIO_MAX, y a Córdoba solo valen $10.900 o un $6.000/$9.000 ya prometido.
  const costoZona = a.costo !== null && a.costo <= ENVIO_PROPIO_MAX ? a.costo : 0;
  const costoCapital = a.costo !== null && ENVIOS_CORDOBA_VALIDOS.includes(a.costo) ? a.costo : ENVIO_CORDOBA_AL_RECIBIR;
  const envio = a.zonaPropia
    ? Math.max(a.envioZona, costoZona)
    : a.capital
      ? costoCapital === ENVIO_CORDOBA_AL_RECIBIR && a.medioPago === "TRANSFERENCIA"
        ? ENVIO_CORDOBA_TRANSFERENCIA
        : costoCapital
      : (a.costo ?? 0);
  const propia = a.zonaPropia || a.capital || (a.costo !== null && (a.costo === 0 || a.medioPago === "AL_RECIBIR"));
  return { envio, propia, retiro: false };
}

/**
 * En el panel: «retiro» explícito, o costoEnvio 0 a mano con un lugar o una dirección que nombra el retiro
 * (AS-202: dirección «Retira en la YPF del centro de Carlos Paz»). Un 0 solo no alcanza: puede ser el
 * «sin cargo» viejo, y desde el 23/11 en la zona se cobran todos los envíos.
 */
export function esRetiro(b: { retiro?: unknown; costoEnvio?: unknown; lugar?: unknown; direccion?: unknown }): boolean {
  if (b.retiro === true || b.retiro === "true") return true;
  const cero = b.costoEnvio === 0 || b.costoEnvio === "0";
  const texto = [b.lugar, b.direccion].map((x) => (typeof x === "string" ? x : "")).join(" ").toLowerCase();
  return cero && /\b(retira|retiro|ypf|punto de encuentro)\b/.test(texto);
}
