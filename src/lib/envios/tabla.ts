// Tabla de envíos por peso y zona: el respaldo cuando no hay credenciales de un correo o su API falla.

import { ZONAS, zonaDeProvincia, type ZonaId } from "./geo";
import type { Bulto, PedidoCotizacion, ShippingProvider, Tarifa } from "./tipos";

export type FilaZona = { sucursal: number[]; domicilio: number[]; plazo: string };
export type TablaEnvios = {
  tramosKg: number[];
  zonas: Record<ZonaId, FilaZona>;
  /**
   * Seguro del correo: % del valor declarado que se suma al envío.
   * Va acá y no en una columna porque la tabla ya viaja como JSON en la configuración.
   * Andreani cobra ~1,21% del valor declarado. 0 o ausente = la tabla ya lo incluye.
   */
  seguroPct?: number;
  /**
   * Qué correo hace estos envíos. Da el nombre que ve el cliente y el link de seguimiento.
   * Vacío = correo genérico, sin link.
   */
  correo?: CorreoId;
  /**
   * Segunda zona de entrega propia, con precio. La primera (cpEntregaPropia) es sin cargo.
   * Existe porque los correos cobran lo mismo por 36 km que por 700: donde llegamos nosotros,
   * llevarlo sale una fracción de lo que cobra cualquiera de ellos.
   */
  propiaPaga?: { cps: string; precio: number; costo?: number; plazo?: string; nombre?: string };
};

export const CORREOS = [
  { id: "andreani", nombre: "Andreani" },
  { id: "micorreo", nombre: "Correo Argentino" },
] as const;
export type CorreoId = (typeof CORREOS)[number]["id"];

/**
 * Tabla de respaldo: tarifa de lista de MiCorreo (Correo Argentino, Clásico) vigente desde el 1/12/2026, con IVA.
 * 31/12 (Santiago: «te doy el ok»): reemplaza a la de Andreani, más cara. Solo se usa mientras no estén las
 * credenciales de la API o si falla. Correo sube sin avisar (sept, oct y dic de 2026): revisarla cada mes.
 *
 * Medido: 1, 2, 3 y 5 kg, 10 kg a domicilio y 15 kg a domicilio en zona 1. Lo demás está estimado hacia arriba
 * (10 kg a sucursal: 4 % menos que a domicilio; desde 15 kg, por los saltos publicados): vender a pérdida es peor.
 */
const ZONA_1 = { sucursal: [7143, 8404, 9294, 14893, 23050, 36100, 44700, 70700], domicilio: [10841, 11161, 11785, 17929, 23980, 37156, 44700, 70700] };
export const TABLA_EJEMPLO: TablaEnvios = {
  tramosKg: [1, 2, 3, 5, 10, 15, 20, 25],
  zonas: {
    cordoba: { ...ZONA_1, plazo: "2 a 5 días hábiles" },
    centro: { ...ZONA_1, plazo: "2 a 5 días hábiles" },
    norte: { sucursal: [7860, 9156, 10543, 17943, 27450, 43800, 55200, 70700], domicilio: [11808, 12195, 13293, 20090, 28565, 45200, 55200, 70700], plazo: "3 a 7 días hábiles" },
    patagonia: { sucursal: [8210, 9872, 11950, 21054, 33000, 52700, 68900, 102750], domicilio: [11894, 12896, 14182, 22161, 34346, 54300, 68900, 102750], plazo: "3 a 7 días hábiles" },
  },
  seguroPct: 0,
  correo: "micorreo",
};

/** Sin códigos postales o sin precio no hay zona paga: antes de ofrecerla tiene que estar bien cargada. */
function leerPropiaPaga(p: TablaEnvios["propiaPaga"]): TablaEnvios["propiaPaga"] {
  const precio = Number(p?.precio);
  const costo = Number(p?.costo);
  if (!p?.cps?.trim() || !Number.isFinite(precio) || precio < 0) return undefined;
  return { cps: p.cps.trim(), precio, costo: Number.isFinite(costo) && costo >= 0 ? costo : 0, plazo: p.plazo?.trim() || undefined, nombre: p.nombre?.trim() || undefined };
}

/**
 * Compra mínima en la zona de entrega propia con cargo (Córdoba Capital y Malagueño). 15/11, Santiago: viaja a
 * Córdoba a comprar y reparte de paso; con el mínimo general de $60.000 un Trío de $24.000 no se podía pagar y
 * esas ventas se perdían (Susana, Nora, Vanesa, Luis, Ana María, Ricardo). Nunca más alto que el mínimo general.
 */
export const MINIMO_ZONA_PAGA = 20000;

/** La zona de entrega propia con cargo, lista para mostrar. null si no está configurada. */
export function zonaPagaDe(tabla: TablaEnvios): { nombre: string; precio: number; plazo?: string } | null {
  const z = tabla.propiaPaga;
  // 25/12 (Santiago): base en Córdoba, el envío a Capital es $5.000 (manda sobre el valor guardado en la tabla).
  return z ? { nombre: z.nombre || "Córdoba capital", precio: 5000, plazo: z.plazo } : null;
}

export function leerTabla(json: unknown): TablaEnvios {
  const t = json as TablaEnvios | null;
  const valida =
    t &&
    Array.isArray(t.tramosKg) &&
    t.tramosKg.length > 0 &&
    ZONAS.every((z) => {
      const f = t.zonas?.[z.id];
      return f && [f.sucursal, f.domicilio].every((a) => Array.isArray(a) && a.length === t.tramosKg.length && a.every((n) => typeof n === "number" && n >= 0));
    });
  if (!valida) return TABLA_EJEMPLO;
  // Un seguro mal cargado no puede inflarle el envío al cliente: fuera de 0-100 se ignora.
  const pct = Number(t.seguroPct);
  return {
    ...t,
    seguroPct: Number.isFinite(pct) && pct >= 0 && pct <= 100 ? pct : 0,
    correo: CORREOS.some((c) => c.id === t.correo) ? t.correo : undefined,
    propiaPaga: leerPropiaPaga(t.propiaPaga),
  };
}

/** Precio de un bulto: el del primer tramo que lo contiene; si supera el último, proporcional al último tramo. */
export function precioBulto(precios: number[], tramosKg: number[], pesoG: number): number {
  const kg = pesoG / 1000;
  const i = tramosKg.findIndex((t) => kg <= t);
  if (i >= 0) return precios[i];
  const ultimo = tramosKg.length - 1;
  return Math.round(precios[ultimo] * (kg / tramosKg[ultimo]));
}

/**
 * El seguro no entra en la tabla: los correos lo cobran como % del valor declarado, no por peso.
 * Se suma una sola vez por envío, no por bulto, porque se declara el pedido entero.
 */
export function seguroDeclarado(valorDeclarado: number, seguroPct: number): number {
  if (!(valorDeclarado > 0) || !(seguroPct > 0)) return 0;
  return Math.round(((valorDeclarado * seguroPct) / 100) * 100) / 100;
}

export function cotizarConTabla(tabla: TablaEnvios, provincia: string, bultos: Bulto[], valorDeclarado = 0): Tarifa[] {
  const zona = zonaDeProvincia(provincia);
  if (!zona || !bultos.length) return [];
  const fila = tabla.zonas[zona];
  const seguro = seguroDeclarado(valorDeclarado, tabla.seguroPct ?? 0);
  const suma = (precios: number[]) => Math.round((bultos.reduce((s, b) => s + precioBulto(precios, tabla.tramosKg, b.pesoG), 0) + seguro) * 100) / 100;
  // Con el correo elegido el cliente ve de quién es el envío; sin él, el nombre genérico de siempre.
  const correo = CORREOS.find((c) => c.id === tabla.correo)?.nombre;
  return [
    { id: "tabla-sucursal", proveedor: "tabla", modalidad: "sucursal", nombre: correo ? `${correo}: retiro en sucursal` : "Retiro en sucursal de correo", costo: suma(fila.sucursal), plazo: fila.plazo },
    { id: "tabla-domicilio", proveedor: "tabla", modalidad: "domicilio", nombre: correo ? `${correo} a domicilio` : "Envío a domicilio", costo: suma(fila.domicilio), plazo: fila.plazo },
  ];
}

export function proveedorTabla(tabla: TablaEnvios): ShippingProvider {
  return { id: "tabla", configurado: () => true, cotizar: async (p: PedidoCotizacion) => cotizarConTabla(tabla, p.provincia, p.bultos, p.valorDeclarado) };
}
