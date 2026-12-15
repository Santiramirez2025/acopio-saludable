// Lo que hizo el acceso de agente (registro-agente.ts), lo último primero.
import { esAdmin } from "@/lib/admin-acceso";
import { leerRegistroAgente } from "@/lib/registro-agente";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json(await leerRegistroAgente());
}
