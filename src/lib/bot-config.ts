// Lee y guarda la config del bot (textos clave y espera). Se guarda como una fila nueva de «CronCorrida» con nombre
// «bot-config» (la última manda), así queda el historial de cambios y no hace falta migrar la base.
import { prisma } from "./prisma";
import { configDeFabrica, leerConfigGuardada, type BotConfig } from "./bot-config-puro";

let cache: { config: BotConfig; hasta: number } | null = null;

/** La config vigente. Si la base no responde, rigen los textos de fábrica: el bot nunca se queda mudo. */
export async function leerBotConfig(): Promise<BotConfig> {
  if (cache && cache.hasta > Date.now()) return cache.config;
  const r = await prisma.$queryRaw<{ detalle: string | null }[]>`SELECT "detalle" FROM "CronCorrida" WHERE "nombre" = 'bot-config' ORDER BY "fecha" DESC LIMIT 1`.catch(() => null);
  const config = r ? leerConfigGuardada(r[0]?.detalle) : configDeFabrica();
  cache = { config, hasta: Date.now() + 30_000 };
  return config;
}

export async function guardarBotConfig(config: BotConfig, quien: string): Promise<void> {
  await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('bot-config', true, ${JSON.stringify({ ...config, quien, cuando: new Date().toISOString() })})`;
  cache = null;
}
