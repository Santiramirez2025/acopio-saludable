// Registro de lo que hace el acceso de agente (agente-admin.ts): una fila de «CronCorrida» por pedido, con el método
// y la ruta (sin la query, que puede traer teléfonos). Se ve en /admin/bot.
import { prisma } from "./prisma";

export const NOMBRE_REGISTRO = "agente-admin";

export async function registrarAccionAgente(ruta: string): Promise<void> {
  await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES (${NOMBRE_REGISTRO}, true, ${ruta.slice(0, 200)})`.catch((e) => console.error("registro agente", e));
}

export async function leerRegistroAgente(limite = 80): Promise<{ fecha: Date; ruta: string }[]> {
  const r = await prisma.$queryRaw<{ fecha: Date; detalle: string | null }[]>`SELECT "fecha", "detalle" FROM "CronCorrida" WHERE "nombre" = ${NOMBRE_REGISTRO} ORDER BY "fecha" DESC LIMIT ${limite}`.catch(() => []);
  return r.map((x) => ({ fecha: x.fecha, ruta: x.detalle ?? "" }));
}
