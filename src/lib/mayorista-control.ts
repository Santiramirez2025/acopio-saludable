// Control diario de la lista mayorista (/mayorista): cada precio por volumen (−10% y −15%) contra el costo
// real del día. «Costo real» = el mayor entre el costo cargado y el último costo de La Granja que espera
// aprobación (los cambios grandes no se aplican solos: el 15/12 el coco en cubos había subido +101% y la
// lista mayorista seguía calculando con el costo viejo). Santiago 15/12: «esa lista alguien la tiene que
// controlar... se tiene que actualizar diariamente».
import { precioMayorista, PISO_MAYORISTA_SOBRE_COSTO } from "@/lib/mayorista-precios";

export const CATEGORIAS_MAYORISTA = ["Frutos secos y mix", "Frutas desecadas", "Semillas y granos", "Cereales y granolas", "Harinas y Féculas", "Legumbres", "Especias", "Repostería"];

/** Margen mínimo sobre el precio que deja el piso (costo + 25% → 20% del precio). */
export const MARGEN_MINIMO_MAYORISTA = (PISO_MAYORISTA_SOBRE_COSTO / (1 + PISO_MAYORISTA_SOBRE_COSTO)) * 100;

/** El costo con el que hay que calcular: nunca el más bajo si hay uno nuevo esperando aprobación. */
export function elegirCostoReal(cargado: number, pendientes: number[]): number {
  const validos = pendientes.filter((x) => Number.isFinite(x) && x > 0);
  return Math.max(Number.isFinite(cargado) ? cargado : 0, ...validos, 0);
}

export type FilaMayorista = { producto: string; presentacion: string; precio: number; costoCargado: number; costoReal: number };
export type ProblemaMayorista = { producto: string; motivo: "costo-viejo" | "margen-bajo"; margen10: number; margen15: number; costoCargado: number; costoReal: number };

const margen = (precio: number, costo: number) => (precio > 0 ? ((precio - costo) / precio) * 100 : 0);

/** Revisa cada producto de la lista mayorista con los precios que muestra la página (calculados con el costo real). */
export function revisarMayorista(filas: FilaMayorista[]): ProblemaMayorista[] {
  const out: ProblemaMayorista[] = [];
  for (const f of filas) {
    if (!(f.precio > 0) || !(f.costoReal > 0)) continue;
    const a = precioMayorista(f.precio, f.costoReal, f.producto, 10).precio;
    const b = precioMayorista(f.precio, f.costoReal, f.producto, 15).precio;
    const m10 = margen(a, f.costoReal);
    const m15 = margen(b, f.costoReal);
    const nombre = `${f.producto} ${f.presentacion}`.trim();
    const base = { producto: nombre, margen10: m10, margen15: m15, costoCargado: f.costoCargado, costoReal: f.costoReal };
    if (Math.min(m10, m15) < MARGEN_MINIMO_MAYORISTA - 0.05) out.push({ ...base, motivo: "margen-bajo" });
    else if (f.costoReal > f.costoCargado * 1.02) out.push({ ...base, motivo: "costo-viejo" });
  }
  return out.sort((x, y) => x.margen15 - y.margen15);
}

/** Texto para el aviso diario. null si está todo bien. */
export function avisoMayorista(p: ProblemaMayorista[]): string | null {
  if (!p.length) return null;
  const pct = (n: number) => `${n.toFixed(0)}%`;
  const lineas: string[] = [];
  const bajos = p.filter((x) => x.motivo === "margen-bajo");
  const viejos = p.filter((x) => x.motivo === "costo-viejo");
  if (bajos.length) {
    lineas.push(`⚠️ Lista mayorista: ${bajos.length} con margen bajo el ${pct(MARGEN_MINIMO_MAYORISTA)} (el precio de góndola no alcanza: hay que subirlo o sacarlo de la lista):`);
    for (const x of bajos.slice(0, 12)) lineas.push(`· ${x.producto}: ${pct(x.margen10)} desde 5 kg, ${pct(x.margen15)} desde 10 kg`);
    if (bajos.length > 12) lineas.push(`· y ${bajos.length - 12} más.`);
  }
  if (viejos.length) {
    lineas.push(`🔎 Lista mayorista: ${viejos.length} con costo nuevo de La Granja esperando aprobación (la lista ya calcula con el nuevo; aprobalo en el panel → Actualizaciones):`);
    lineas.push(viejos.slice(0, 15).map((x) => x.producto).join("; ") + (viejos.length > 15 ? "…" : "."));
  }
  return lineas.join("\n");
}
