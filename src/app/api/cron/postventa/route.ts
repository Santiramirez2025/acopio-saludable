// Postventa: pregunta para romper el hielo a los 3–10 días de entregado. Lo llama el cron de Vercel de lunes a sábado
// a las 11:10 (hora argentina). Sale solo si el automático «postventa» está prendido. Con ?simular=1 dice a quién le
// saldría sin mandar nada.
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron-acceso";
import { conCandado } from "@/lib/cron-candado";
import { conRegistro } from "@/lib/salud";
import { correrPostventa } from "@/lib/postventa";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  if (new URL(req.url).searchParams.get("simular") === "1") return NextResponse.json(await correrPostventa({ simular: true }));
  return NextResponse.json(await conCandado("postventa", () => conRegistro("postventa", () => correrPostventa())));
}
