// 20/12 (entre la 1:17 y las 11:54 se perdieron charlas): cada mensaje que llega al webhook de WhatsApp se guarda
// en "WebhookCola" ANTES de contestar 200. Si guardarlo falla (la base caída), el webhook contesta 500 y Meta lo
// reintenta solo. Si lo que falla es atenderlo, el mensaje queda pendiente y el cron /api/cron/cola-whatsapp lo vuelve
// a procesar. Una reentrega no duplica nada: el id es el wamid, igual que en WhatsappMensaje.
import { prisma } from "./prisma";

import { paraReintentar, MAX_INTENTOS, VIGENCIA_HORAS } from "./cola-webhook-reglas";
import type { ItemCola } from "./cola-webhook-reglas";
export type { ItemCola } from "./cola-webhook-reglas";
export { paraReintentar, MAX_INTENTOS } from "./cola-webhook-reglas";

export async function encolar(items: ItemCola[]): Promise<void> {
  for (const it of items)
    await prisma.$executeRaw`INSERT INTO "WebhookCola" ("id", "payload") VALUES (${it.id}, ${JSON.stringify(it.payload)}::jsonb) ON CONFLICT ("id") DO NOTHING`;
}

export async function marcarProcesado(id: string): Promise<void> {
  await prisma.$executeRaw`UPDATE "WebhookCola" SET "procesado" = now(), "error" = NULL WHERE "id" = ${id}`;
}

export async function marcarFallo(id: string, error: unknown): Promise<void> {
  await prisma.$executeRaw`UPDATE "WebhookCola" SET "intentos" = "intentos" + 1, "error" = ${String(error).slice(0, 500)} WHERE "id" = ${id}`;
}

export async function pendientes(ahoraMs = Date.now()): Promise<{ id: string; payload: unknown; recibido: Date; procesado: Date | null; intentos: number }[]> {
  const filas = await prisma.$queryRaw<{ id: string; payload: unknown; recibido: Date; procesado: Date | null; intentos: number }[]>`
    SELECT "id", "payload", "recibido", "procesado", "intentos" FROM "WebhookCola"
    WHERE "procesado" IS NULL AND "intentos" < ${MAX_INTENTOS} AND "recibido" > now() - make_interval(hours => ${VIGENCIA_HORAS})
    ORDER BY "recibido" LIMIT 60`;
  return paraReintentar(filas, ahoraMs);
}
