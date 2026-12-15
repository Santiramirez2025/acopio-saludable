// «Probar bot»: corre los casos de probar-bot.ts contra el simulador. No le escribe a nadie.
// POST → [{ id, titulo, ok, detalle, vio }]. Santiago con su sesión o el acceso de agente.
import { esAdmin } from "@/lib/admin-acceso";
import { probarBot } from "@/lib/probar-bot";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST() {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const casos = await probarBot();
  return NextResponse.json({ ok: casos.every((c) => c.ok), pasaron: casos.filter((c) => c.ok).length, total: casos.length, casos });
}
