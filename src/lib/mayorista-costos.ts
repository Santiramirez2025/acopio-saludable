// Lee de la base el costo real de cada producto para la lista mayorista (ver mayorista-control.ts).
import { prisma } from "@/lib/prisma";
import { elegirCostoReal } from "@/lib/mayorista-control";

/** Costo real por código: el cargado o el último pendiente de aprobar, el que sea mayor. */
export async function costosReales(codigos: string[]): Promise<Map<string, number>> {
  if (!codigos.length) return new Map();
  const [cargados, pendientes] = await Promise.all([
    prisma.product.findMany({ where: { codigo: { in: codigos } }, select: { codigo: true, costo: true } }),
    prisma.priceSyncItem.findMany({
      where: { codigo: { in: codigos }, estado: "PENDIENTE", costoNuevo: { not: null } },
      select: { codigo: true, costoNuevo: true },
    }),
  ]);
  const pend = new Map<string, number[]>();
  for (const p of pendientes) pend.set(p.codigo, [...(pend.get(p.codigo) ?? []), Number(p.costoNuevo)]);
  return new Map(cargados.map((c) => [c.codigo, elegirCostoReal(Number(c.costo), pend.get(c.codigo) ?? [])]));
}
