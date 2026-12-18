// Botón de arrepentimiento: guarda la solicitud, devuelve el código en el acto y le avisa a Santiago.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { avisarSantiago } from "@/lib/avisos";
import { avisoArrepentimiento, codigoArrepentimiento, leerSolicitud } from "@/lib/arrepentimiento";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "No llegó la solicitud. Probá de nuevo." }, { status: 400 });
  }
  // Campo trampa: una persona no lo ve ni lo completa.
  if ((cuerpo as Record<string, unknown>)?.web) return NextResponse.json({ error: "No se pudo registrar." }, { status: 400 });
  const s = leerSolicitud(cuerpo);
  if ("error" in s) return NextResponse.json({ error: s.error }, { status: 400 });
  try {
    const [fila] = await prisma.$queryRaw<{ id: number; fecha: Date }[]>`
      INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('arrepentimiento', true, ${JSON.stringify(s)})
      RETURNING "id", "fecha"`;
    const codigo = codigoArrepentimiento(fila.id, new Date(fila.fecha));
    await prisma.$executeRaw`UPDATE "CronCorrida" SET "detalle" = ${JSON.stringify({ ...s, codigo })} WHERE "id" = ${fila.id}`;
    await avisarSantiago("Botón de arrepentimiento", avisoArrepentimiento(codigo, s)).catch((e) => console.error("aviso de arrepentimiento falló", e));
    return NextResponse.json({ codigo });
  } catch (e) {
    console.error("arrepentimiento: no se pudo guardar", e);
    return NextResponse.json({ error: "No pudimos registrarlo. Escribinos por WhatsApp y lo hacemos a mano." }, { status: 500 });
  }
}
