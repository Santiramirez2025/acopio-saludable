// Acceso propio de los agentes de Claude Duet al panel (15/12, Santiago: «Sí, está bien» a «una clave propia para mí,
// con permisos de administrador… que pueda probar y editar todo, pero que los mensajes a clientes sigan pasando por tu
// OK»). Es una clave separada de su login, que él genera y carga en Vercel como AGENTE_ADMIN_KEY: nunca va en el código.
// Con esa clave (cabecera «x-agente-clave»):
//   - lee todo lo de /api/admin (chats, pedidos, catálogo);
//   - escribe solo lo de ESCRIBE: corregir pedidos, simular y probar el bot, editar sus textos y la espera;
//   - NUNCA entra a las rutas que les escriben a clientes, ni para leer;
//   - y si igual algo intentara mandar un WhatsApp o un Messenger en ese pedido, whatsapp-cloud y meta-mensajes lo frenan.
// Cada pedido con esta clave queda registrado (registro-agente.ts) y se ve en /admin/bot.
// Corre también en Edge (middleware): acá no se importa nada de Node.

import type { ClaveAgente } from "./agente-permisos";

export const AGENTE_ADMIN = "agente-admin";
/** Cabecera que pone el middleware (y borra si la manda el cliente) cuando el pedido viene con esta clave. */
export const CABECERA_AGENTE_ADMIN = "x-agente-admin";
export const CABECERA_RUTA_AGENTE = "x-agente-ruta";
/** Largo mínimo de la clave: una clave corta no se acepta aunque esté cargada. */
export const LARGO_MINIMO_CLAVE = 32;

export const ESCRIBE: string[] = ["/pedidos/corregir", "/whatsapp/simular", "/bot/probar", "/bot/config"];

/** Rutas que les escriben a clientes reales: cerradas para esta clave, también para leer. */
export const NUNCA: string[] = [
  "/whatsapp/responder",
  "/whatsapp/pedido",
  "/whatsapp/recordatorios",
  "/whatsapp/prospectos",
  "/reparto",
  "/tv",
  "/prospeccion",
  "/promo-semanal",
  "/caja-navidad",
  "/publicar",
  "/agentes/orden",
  "/agentes/accion",
];

/** La clave del agente como una clave por agente más, a partir del hash de AGENTE_ADMIN_KEY. */
export function claveAgenteAdmin(sha256: string | null): ClaveAgente | null {
  if (!sha256) return null;
  return { agente: AGENTE_ADMIN, sha256, leer: ["*"], escribir: ESCRIBE, nunca: NUNCA };
}

/** La clave cargada en Vercel, si alcanza el largo mínimo. */
export function claveAdminCargada(env: string | undefined): string | null {
  const c = env?.trim();
  return c && c.length >= LARGO_MINIMO_CLAVE ? c : null;
}
