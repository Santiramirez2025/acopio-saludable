// 20/12: vuelve a procesar los mensajes de WhatsApp que llegaron y no se pudieron atender (ver src/lib/cola-webhook.ts).
// No manda nada por su cuenta: solo contesta mensajes que escribieron clientes y quedaron sin respuesta.
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron-acceso";
import { conCandado, tomarCandado } from "@/lib/cron-candado";
import { marcarFallo, marcarProcesado, pendientes } from "@/lib/cola-webhook";
import { atenderWhatsapp, type Entrante } from "@/lib/whatsapp-entrada";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const r = await conCandado(
    "cola-whatsapp",
    async () => {
      let ok = 0;
      let fallos = 0;
      for (const f of await pendientes()) {
        const { m, nombre } = f.payload as { m: Entrante; nombre: string | null };
        try {
          await atenderWhatsapp(m, nombre ?? null, true);
          await marcarProcesado(f.id);
          ok++;
        } catch (e) {
          console.error("cola-whatsapp: falló otra vez", f.id, e);
          await marcarFallo(f.id, e).catch(() => undefined);
          fallos++;
        }
      }
      return { ok, fallos };
    },
    (n) => tomarCandado(n, 8),
  ).catch((e) => ({ error: String(e) }));
  return NextResponse.json(r ?? { salteado: true });
}
