// Cuánto le sale al cliente un paquete por Correo Argentino, dicho por el bot (31/12/2026). Sale de la misma tabla y
// con el mismo recargo que el carrito, para que el chat y la web digan lo mismo. Antes el bot decía $ 34.000, la
// tarifa de mostrador, y la gente se iba («un disparate», Rodolfo, Necochea).
import { RECARGO_CORREO_PCT } from "./envios/cotizar";
import { zonaDeProvincia, type ZonaId } from "./envios/geo";
import { TABLA_EJEMPLO, precioBulto } from "./envios/tabla";
import { precioRedondo } from "./precios";

const plata = (n: number) => `$ ${n.toLocaleString("es-AR")}`;

/** Paquete de hasta 5 kg ya embalado, en una zona. */
export function correo5kg(zona: ZonaId): { sucursal: number; domicilio: number } {
  const f = TABLA_EJEMPLO.zonas[zona];
  const p = (precios: number[]) => precioRedondo(Math.round(precioBulto(precios, TABLA_EJEMPLO.tramosKg, 5000) * (1 + RECARGO_CORREO_PCT / 100)));
  return { sucursal: p(f.sucursal), domicilio: p(f.domicilio) };
}

/** «un paquete de hasta 5 kg sale unos…». Con la provincia, el precio de esa zona; sin ella, el rango del país. */
export function textoCorreo5kg(provincia?: string | null): string {
  const zona = provincia ? zonaDeProvincia(provincia) : null;
  if (zona) {
    const c = correo5kg(zona);
    return `por Correo Argentino, un paquete de hasta 5 kg sale unos ${plata(c.sucursal)} si lo retirás en la sucursal, o ${plata(c.domicilio)} a tu casa`;
  }
  const a = correo5kg("centro"), b = correo5kg("patagonia");
  return `por Correo Argentino, un paquete de hasta 5 kg sale entre ${plata(a.sucursal)} y ${plata(b.sucursal)} si lo retirás en la sucursal, o entre ${plata(a.domicilio)} y ${plata(b.domicilio)} a tu casa, según la provincia`;
}

/** Corto, para cuando ya dijo de dónde es (31/12, José, Tucumán: le dijimos «va a tu cargo» sin decir cuánto y no siguió). */
export function textoEnvioCorreo(provincia: string): string {
  const c = correo5kg(zonaDeProvincia(provincia) ?? "norte");
  return `unos ${plata(c.sucursal)} si lo retirás en la sucursal del Correo, o ${plata(c.domicilio)} a tu casa`;
}
