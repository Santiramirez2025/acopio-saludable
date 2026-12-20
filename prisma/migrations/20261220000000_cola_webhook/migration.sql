-- 20/12: entre la 1:17 y las 11:54 se perdieron charlas de WhatsApp. Cada mensaje que llega al webhook se guarda
-- primero acá; si atenderlo falla, queda pendiente y el cron lo vuelve a procesar.
CREATE TABLE IF NOT EXISTS "WebhookCola" (
  "id" TEXT PRIMARY KEY,
  "payload" JSONB NOT NULL,
  "recibido" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "procesado" TIMESTAMPTZ(6),
  "intentos" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT
);
CREATE INDEX IF NOT EXISTS "WebhookCola_pendientes_idx" ON "WebhookCola" ("procesado", "recibido");
