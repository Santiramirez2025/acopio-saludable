// Lo llama el cron de Vercel cada 15 minutos. La función se protege sola: corre como mucho
// cada 10 minutos, solo de 9 a 22 y con tope diario de avisos.

import { automaticoActivo } from "@/lib/automaticos";
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/cron-acceso";
import { conRegistro, vigilar } from "@/lib/salud";
import { correrRadar } from "@/lib/radar-correr";
import { rescatarBotMudo, rescatarCharlasMudas } from "@/lib/atencion";
import { conciliarPagosMp } from "@/lib/pedidos";
import { conCandado, tomarCandado } from "@/lib/cron-candado";

// Rodri 7/12: el rescate le escribe a clientes y llama al modelo. Sin CRON_SECRET el encabezado de Vercel se falsifica:
// diez llamadas a la vez leían las mismas charlas mudas y cada cliente recibía diez respuestas. Candado de 10 minutos
// (el cron corre cada 15, así que la corrida programada siempre lo encuentra libre).
const VENTANA_RESCATE_MIN = 10;

export const dynamic = "force-dynamic";
export const maxDuration = 300; // puede reintentar una tarea del día que falló

export async function GET(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const r = await conRegistro("radar", () => correrRadar(), (x) => `${x.revisadas} cuentas, ${x.avisos} avisos${x.motivo ? `, ${x.motivo}` : ""}`);
  // Ninguna charla en manos de una persona queda sin respuesta más de 20 minutos: vuelve al vendedor.
  // 14/12 (Santiago: Gloria de Argüello canceló porque le llegaron mensajes mientras él le escribía): apagado salvo
  // AUTOMATICOS_PRENDER=rescate-mudas. Una charla que tomó una persona no la retoma el bot.
  const mudas = !automaticoActivo("rescate-mudas") ? { revisadas: 0, contestadas: 0, apagado: true } : await conCandado("rescate-mudas", () => rescatarCharlasMudas(), (n) => tomarCandado(n, VENTANA_RESCATE_MIN)).catch((e) => {
    console.error("rescate de charlas mudas falló", e);
    return { revisadas: 0, contestadas: 0 };
  });
  // 28/12: charlas del bot que quedaron sin respuesta (el bot no contestó): se vuelven a pensar. Siempre prendido.
  const botMudo = await conCandado("rescate-bot-mudo", () => rescatarBotMudo(), (n) => tomarCandado(n, VENTANA_RESCATE_MIN)).catch((e) => {
    console.error("rescate de bot mudo falló", e);
    return { revisadas: 0, contestadas: 0 };
  });
  // Respaldo del aviso de Mercado Pago: ningún pago aprobado queda sin registrar si el webhook no llegó.
  const conciliacion = await conciliarPagosMp().catch((e) => {
    console.error("conciliación de Mercado Pago falló", e);
    return { revisados: 0, confirmados: 0, errores: 1 };
  });
  // De paso, vigila que las tareas del día hayan corrido.
  const alertas = await vigilar().catch(() => []);
  return NextResponse.json({ ...r, alertas, mudas, botMudo, conciliacion });
}
