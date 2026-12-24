import { NextResponse } from "next/server";
import { COPIA_MAX_POR_IP, COPIA_VENTANA_MS, vincularEquipo } from "@/lib/copia/equipos";
import { admiteFreno, ipDe } from "@/lib/freno";

export const dynamic = "force-dynamic";

// POST codigo=…&equipo=… → la clave de esa Mac, en texto. La llama el instalador (public/copia-mac.sh) una sola vez.
export async function POST(req: Request) {
  if (!admiteFreno(`copia:${ipDe(req)}`, COPIA_MAX_POR_IP, COPIA_VENTANA_MS)) return new NextResponse("Demasiados intentos, esperá unos minutos\n", { status: 429 });
  const b = new URLSearchParams((await req.text()).slice(0, 2000));
  const clave = await vincularEquipo(b.get("codigo") ?? "", b.get("equipo") ?? "");
  // 410 y no 403: el instalador reintenta los 403 (son del control de Vercel) y este no tiene arreglo reintentando.
  if (!clave) return new NextResponse("El código venció o ya se usó\n", { status: 410 });
  return new NextResponse(`${clave}\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
