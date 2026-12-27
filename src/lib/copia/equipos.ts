// Qué computadoras pueden bajar la copia. Santiago crea un código desde el panel (vale 30 minutos y una sola vez); la
// Mac lo cambia por su clave, que queda en su Llavero. Acá se guardan solo los hashes. La clave únicamente baja la
// copia: no abre el panel ni cambia nada, y se corta con «Quitar».
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const CODIGO_VENCE_MS = 30 * 60_000;
export const COPIA_MAX_POR_IP = 10;
export const COPIA_VENTANA_MS = 10 * 60_000;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
/** Solo letras y números: el código viaja en un comando de Terminal. */
const azar = (bytes: number) => randomBytes(bytes).toString("hex");

export async function crearCodigoCopia(): Promise<string> {
  const codigo = azar(16);
  // Los códigos vencidos que nadie usó no sirven más.
  await prisma.copiaEquipo.deleteMany({ where: { claveHash: null, codigoVence: { lt: new Date() } } });
  await prisma.copiaEquipo.create({ data: { codigoHash: sha(codigo), codigoVence: new Date(Date.now() + CODIGO_VENCE_MS) } });
  return codigo;
}

/** Cambia el código por la clave de esa Mac. null = código vencido, usado o inventado. */
export async function vincularEquipo(codigo: string, nombre: string): Promise<string | null> {
  if (!/^[0-9a-f]{32}$/.test(codigo)) return null;
  const clave = `copia_${azar(32)}`;
  // En un solo paso: si el mismo código llega dos veces a la vez, gana uno solo.
  const r = await prisma.copiaEquipo.updateMany({
    where: { codigoHash: sha(codigo), claveHash: null, codigoVence: { gt: new Date() } },
    data: { claveHash: sha(clave), codigoHash: null, codigoVence: null, nombre: nombre.replace(/[^\p{L}\p{N} .'’()-]/gu, "").trim().slice(0, 60) || "Mac" },
  });
  return r.count === 1 ? clave : null;
}

export async function equipoDeClave(authorization: string | null): Promise<number | null> {
  const clave = /^Bearer (copia_[0-9a-f]{64})$/.exec(authorization ?? "")?.[1];
  if (!clave) return null;
  const e = await prisma.copiaEquipo.findUnique({ where: { claveHash: sha(clave) }, select: { id: true } });
  return e?.id ?? null;
}

export async function anotarCopia(id: number) {
  await prisma.copiaEquipo.updateMany({ where: { id }, data: { ultimaCopia: new Date() } });
}
export async function equiposCopia() {
  return prisma.copiaEquipo.findMany({ where: { claveHash: { not: null } }, orderBy: { id: "asc" }, select: { id: true, nombre: true, creado: true, ultimaCopia: true } });
}
export async function quitarEquipoCopia(id: number) {
  await prisma.copiaEquipo.deleteMany({ where: { id } });
}
