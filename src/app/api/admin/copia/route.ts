// GET → la copia entera de Acopio (.tar.gz con la página sin internet, la planilla y los datos). Solo lee la base.
// La piden: una Mac vinculada con su clave («Authorization: Bearer copia_…»), o Santiago desde el panel.
import { NextResponse } from "next/server";
import { esAdmin } from "@/lib/admin-acceso";
import { armarCopia } from "@/lib/copia/armar";
import { anotarCopia, equipoDeClave } from "@/lib/copia/equipos";
import { leerCopia } from "@/lib/copia/leer";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const equipo = await equipoDeClave(req.headers.get("authorization"));
  if (equipo === null && !(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { datos, crudo } = await leerCopia();
  const { paquete } = armarCopia(datos, crudo);
  const dia = new Date(datos.fecha.getTime() - 3 * 3_600_000).toISOString().slice(0, 10);
  // Por partes: Vercel corta en 4,5 MB las respuestas que van enteras, pero no las que se transmiten.
  let i = 0;
  const cuerpo = new ReadableStream<Uint8Array>({
    async pull(c) {
      if (i < paquete.length) c.enqueue(new Uint8Array(paquete.subarray(i, (i += 256 * 1024))));
      else {
        if (equipo !== null) await anotarCopia(equipo).catch(() => undefined);
        c.close();
      }
    },
  });
  return new NextResponse(cuerpo, {
    headers: {
      "content-type": "application/gzip",
      "content-disposition": `attachment; filename="acopio-copia-${dia}.tar.gz"`,
      "cache-control": "no-store, no-transform",
    },
  });
}
