// Quién puede usar las APIs del panel: Santiago con su sesión, o un agente de la empresa con la
// clave de agentes (cabecera «x-agente-clave»). La clave se guarda solo como hash (sha256): en la
// variable AGENTES_CLAVE_SHA256 de Vercel o, si no está, en la última fila «clave-agentes» de la base.
// Así los agentes que corren en la nube pueden trabajar aunque no tengan el Chrome de Santiago.
// También valen el acceso de agente de AGENTE_ADMIN_KEY (agente-admin.ts) y las claves por agente de AGENTES_CLAVES_JSON (agente-permisos.ts; sus rutas las limita
// el middleware). AGENTES_CLAVE_COMPARTIDA_OFF=1 apaga la compartida cuando ya nadie la use.
import { createHash, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import { leerClavesAgentes } from "./agente-permisos";
import { prisma } from "./prisma";
import { CABECERA_AGENTE_ADMIN, CABECERA_RUTA_AGENTE, claveAdminCargada } from "./agente-admin";
import { registrarAccionAgente } from "./registro-agente";

export function hashClave(clave: string): string {
  return createHash("sha256").update(clave.trim()).digest("hex");
}

let cache: { hash: string | null; hasta: number } | null = null;

async function hashGuardado(): Promise<string | null> {
  if (process.env.AGENTES_CLAVE_SHA256) return process.env.AGENTES_CLAVE_SHA256.trim().toLowerCase();
  if (cache && cache.hasta > Date.now()) return cache.hash;
  const r = await prisma.$queryRaw<{ detalle: string | null }[]>`SELECT "detalle" FROM "CronCorrida" WHERE "nombre" = 'clave-agentes' ORDER BY "fecha" DESC LIMIT 1`.catch(() => []);
  cache = { hash: r[0]?.detalle ?? null, hasta: Date.now() + 60_000 };
  return cache.hash;
}

export function olvidarClaveEnCache() {
  cache = null;
}

function mismoHash(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** true si pide Santiago (sesión) o un agente con la clave correcta. */
export async function esAdmin(): Promise<boolean> {
  if (await getServerSession(authOptions)) return true;
  const h = await headers();
  const clave = h.get("x-agente-clave");
  if (!clave || clave.length < 24) return false;
  const pedida = hashClave(clave);
  // Acceso de agente (agente-admin.ts): vale solo si el middleware ya lo dejó pasar (puso su cabecera), y queda registrado.
  const admin = claveAdminCargada(process.env.AGENTE_ADMIN_KEY);
  if (admin && mismoHash(hashClave(admin), pedida)) {
    if (h.get(CABECERA_AGENTE_ADMIN) !== "1") return false;
    await registrarAccionAgente(h.get(CABECERA_RUTA_AGENTE) ?? "?");
    return true;
  }
  if (leerClavesAgentes(process.env.AGENTES_CLAVES_JSON).some((c) => mismoHash(c.sha256, pedida))) return true;
  if (process.env.AGENTES_CLAVE_COMPARTIDA_OFF === "1") return false;
  const guardado = await hashGuardado();
  return !!guardado && mismoHash(guardado, pedida);
}

/** true solo si pide Santiago con su sesión (no alcanza la clave de agentes). */
export async function esSesionAdmin(): Promise<boolean> {
  return !!(await getServerSession(authOptions));
}

/** Para las rutas de la oficina (charlar, voz, órdenes): Santiago, un agente o una TV vinculada. */
export async function esAdminOTv(): Promise<boolean> {
  if (await esAdmin()) return true;
  const { esTv } = await import("./tv");
  return esTv();
}
