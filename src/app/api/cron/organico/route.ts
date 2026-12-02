// Captación orgánica diaria. Lo llama el cron de Vercel de lunes a sábado a las 9:05 (hora argentina).
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron-acceso";
import { conRegistro } from "@/lib/salud";
import { conCandado } from "@/lib/cron-candado";
import { correrOrganico } from "@/lib/organico";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  // 2/12 (Rodri): escribe por WhatsApp a negocios nuevos y llama a Anthropic. Sin CRON_SECRET el encabezado de Vercel
  // se falsifica: sin candado, llamadas repetidas vaciaban la lista de prospectos en ráfaga (calidad del número).
  return NextResponse.json(await conCandado("organico", () => conRegistro("organico", () => correrOrganico())));
}
