// Cuánto sale el envío, dicho en el chat a partir de lo que escribe la persona («Carlos Paz»,
// «Nueva Córdoba», «Rosario»). El exacto se calcula en el checkout con el código postal; acá
// alcanza con un número honesto para que pueda decidir antes de pagar.

import { leerConfig } from "./config";
import { pesos } from "./precios";
import { detalleEnvioCordoba, envioCordobaPara } from "./cordoba-viaje";
import { cotizarConTabla, MINIMO_ZONA_PAGA, zonaPagaDe } from "./envios/tabla";
import { aplicarReglas } from "./envios/cotizar";
import { conEmbalaje } from "./envios/bultos";
import type { EnvioCotizado } from "./asistente-catalogo";
import { conMinimoFueraDeZona, envioZonaPropia, zonaDeLugar } from "./envio-zona";
export { envioZonaPropia, zonaDeLugar } from "./envio-zona";

export async function cotizarEnvioChat(lugar: string, provincia: string | null, subtotal: number, kilos = 4): Promise<EnvioCotizado | null> {
  const cfg = await leerConfig();
  const r = await cotizarSinMinimo(cfg, lugar, provincia, subtotal, kilos);
  if (!r) return null;
  // Córdoba Capital y Malagueño (entrega propia con cargo): rige el mínimo de la ruta, no el del correo.
  const enRuta = r.propia === true && !r.zonaPropia;
  return conMinimoFueraDeZona(r, enRuta ? Math.min(MINIMO_ZONA_PAGA, cfg.compraMinima) : cfg.compraMinima, subtotal);
}

async function cotizarSinMinimo(cfg: Awaited<ReturnType<typeof leerConfig>>, lugar: string, provincia: string | null, subtotal: number, kilos: number): Promise<EnvioCotizado | null> {
  const zona = zonaDeLugar(lugar, provincia);
  if (!zona) return null;
  if (zona.tipo === "propia" && cfg.entregaPropiaActiva) return envioZonaPropia(cfg, lugar, subtotal);
  const zp = zonaPagaDe(cfg.tabla);
  if (zona.tipo === "capital" && cfg.entregaPropiaActiva && zp) {
    return { lugar, costo: envioCordobaPara(lugar), propia: true, compraMinima: Math.min(MINIMO_ZONA_PAGA, cfg.compraMinima), detalle: detalleEnvioCordoba(lugar) };
  }
  // 15/12 (Santiago): «nosotros le enviamos el kit por vía cargo y va a cargo del cliente». Fuera de la zona no se
  // suma ni se cotiza envío: el cliente lo abona al retirarlo en Vía Cargo. Solo se paga antes lo que compra.
  if (zona.tipo === "correo") return { lugar, costo: null, viaCargo: true, detalle: `Envío a ${lugar}: por Vía Cargo, el envío lo abonás vos al retirarlo (no se suma al total). Lo que comprás se paga antes de despachar.` };
  const prov = "Córdoba";
  const tarifas = cotizarConTabla(cfg.tabla, prov, conEmbalaje([{ pesoG: Math.round(Math.min(25, Math.max(0.5, kilos)) * 1000), unidades: 1, excedido: false }]));
  const opciones = aplicarReglas(tarifas, subtotal, cfg.envioGratisDesde);
  if (!opciones.length) return { lugar, costo: null, detalle: `Envío a ${lugar}: por correo, el costo exacto te aparece con tu código postal al pagar.` };
  const precio = opciones[0].precio;
  return {
    lugar,
    costo: precio,
    detalle: precio === 0 ? `Envío a ${lugar}: gratis por correo.` : `Envío a ${lugar}: por correo, aprox. ${pesos(precio)} (el exacto lo ves con tu código postal al pagar).`,
  };
}
