// Caja Navideña personalizada para cada cliente que ya compró (ver lib/caja-navidad).
//   POST { accion: "simular" }                              → arma todas y devuelve la lista, sin mandar nada.
//   POST { accion: "probar", telefono, nombre?, ciudad? }    → la manda a ese número solo.
//   POST { accion: "enviar", desde?, limite? }               → la manda a los que corresponde (de a tramos).
import { NextResponse } from "next/server";
import { esAdmin } from "@/lib/admin-acceso";
import { correrCajas } from "@/lib/caja-navidad";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, string | number | undefined>;
  if (b.accion === "simular") return NextResponse.json(await correrCajas({ simular: true, desde: Number(b.desde ?? 0), limite: Number(b.limite ?? 1000) }));
  if (b.accion === "probar" && b.telefono) return NextResponse.json(await correrCajas({ solo: String(b.telefono), nombreSolo: b.nombre ? String(b.nombre) : undefined, ciudadSolo: b.ciudad ? String(b.ciudad) : undefined }));
  if (b.accion === "enviar") return NextResponse.json(await correrCajas({ desde: Number(b.desde ?? 0), limite: Number(b.limite ?? 60) }));
  return NextResponse.json({ error: "accion: simular | probar | enviar" }, { status: 400 });
}
