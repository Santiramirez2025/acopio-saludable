// Textos clave del bot y espera antes de contestar (bot-config-puro.ts).
// GET → { config, fabrica, titulos }. POST { textos?, demoraMinSeg?, demoraMaxSeg? } → guarda (vacío = el de fábrica).
import { esAdmin, esSesionAdmin } from "@/lib/admin-acceso";
import { guardarBotConfig, leerBotConfig } from "@/lib/bot-config";
import { CLAVES_TEXTO, DEMORA_FABRICA, DEMORA_TOPE_SEG, TEXTOS_BOT, configDeFabrica, validarBotConfig } from "@/lib/bot-config-puro";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json({
    config: await leerBotConfig(),
    fabrica: configDeFabrica(),
    titulos: Object.fromEntries(CLAVES_TEXTO.map((k) => [k, TEXTOS_BOT[k].titulo])),
    demora: { fabrica: DEMORA_FABRICA, tope: DEMORA_TOPE_SEG },
  });
}

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const cuerpo = await req.json().catch(() => null);
  const r = validarBotConfig(cuerpo);
  if (!r.ok) return NextResponse.json({ error: r.errores.join(". ") }, { status: 400 });
  await guardarBotConfig(r.config, (await esSesionAdmin()) ? "santiago" : "agente");
  return NextResponse.json({ ok: true, config: r.config });
}
