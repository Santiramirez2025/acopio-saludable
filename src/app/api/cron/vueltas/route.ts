// Vuelta al cliente que prometió comprar con fecha («cuando cobre», «te aviso el lunes»…): ver src/lib/promesa-compra.ts.
// Lo llama el cron de Vercel de lunes a sábado a las 10:50 (hora argentina), antes de la promo de la semana.
// Con ?simular=1 (y la clave de cron) dice a quién le saldría sin mandar nada.
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron-acceso";
import { conCandado } from "@/lib/cron-candado";
import { conRegistro } from "@/lib/salud";
import { correrVueltas } from "@/lib/promesa-compra";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const simular = new URL(req.url).searchParams.get("simular") === "1";
  if (simular) return NextResponse.json(await correrVueltas({ simular: true }));
  return NextResponse.json(await conCandado("vueltas", () => conRegistro("vueltas", () => correrVueltas())));
}
