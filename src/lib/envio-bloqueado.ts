// Freno de código: en un pedido que vino con el acceso de agente (agente-admin.ts), no sale ningún mensaje a clientes
// por WhatsApp, Messenger ni Instagram, aunque la ruta lo intente. La cabecera la pone solo el middleware.
import { CABECERA_AGENTE_ADMIN } from "./agente-admin";

export async function envioBloqueadoPorAgente(): Promise<boolean> {
  try {
    const { headers } = await import("next/headers");
    return (await headers()).get(CABECERA_AGENTE_ADMIN) === "1";
  } catch {
    // Fuera de un pedido (cron, webhook en segundo plano): no es el acceso de agente.
    return false;
  }
}

/** Para los envíos directos a Meta (promos, seguimientos, comprobantes): corta con error si es el acceso de agente. */
export async function frenarSiEsAgente(): Promise<void> {
  if (await envioBloqueadoPorAgente()) throw new Error("Envío frenado: el acceso de agente no les escribe a clientes");
}
