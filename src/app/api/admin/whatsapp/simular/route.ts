// Simulador del vendedor de WhatsApp, solo para el administrador (y el acceso de agente).
//
// POST { pasos: [{ texto, toque? }], anuncio?: { titulo, texto }, nombre?, historialPrevio? }
//
// Corre la charla paso a paso con el mismo código que atiende a los clientes (pensar()), pero
// sin mandar nada ni guardar nada: devuelve lo que vería la persona, con los botones y la lista.
// Sirve para probar cambios en el vendedor antes de que les lleguen a los clientes reales.

import { esAdmin } from "@/lib/admin-acceso";
import { NextResponse } from "next/server";
import { simularCharla, type PasoSimulado } from "@/lib/simular-charla";
import type { Turno } from "@/lib/vendedor";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  let cuerpo: { pasos?: unknown; anuncio?: { titulo?: string; texto?: string } | null; nombre?: string; prospecto?: { rubro?: string; negocio?: string } | null; historialPrevio?: unknown };
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const pasos = (Array.isArray(cuerpo.pasos) ? cuerpo.pasos : []).slice(0, 8) as PasoSimulado[];
  if (!pasos.length) return NextResponse.json({ error: "Faltan pasos" }, { status: 400 });
  const historialPrevio = (Array.isArray(cuerpo.historialPrevio) ? cuerpo.historialPrevio : [])
    .filter((t): t is Turno => !!t && (t.de === "yo" || t.de === "acopio") && typeof t.texto === "string")
    .slice(-12)
    .map((t) => ({ de: t.de, texto: t.texto.slice(0, 600) }));
  return NextResponse.json(await simularCharla({ pasos, anuncio: cuerpo.anuncio, nombre: cuerpo.nombre, prospecto: cuerpo.prospecto, historialPrevio }));
}
