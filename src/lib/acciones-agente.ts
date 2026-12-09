// Controles para las acciones del panel que pueden usar los agentes con su clave (Rodri, 9/12).
// 1) «kit»: crea un pedido y, con enviar: true, le escribe al cliente por WhatsApp. Solo vale para un teléfono que
//    ya nos escribió (charla guardada): con la clave de agentes no se le puede crear un pedido ni mandar un mensaje a
//    cualquier número (por ejemplo, si un agente se equivoca de teléfono o lo manipula un texto de afuera).
// 2) «envios»: cambia lo que se cobra de envío en la zona propia. Cada cambio queda registrado con el valor de antes,
//    el de después y quién lo hizo, para poder ver y volver atrás.

/** Motivo para rechazar el kit cargado por la API, o null si se puede crear. */
export function motivoRechazoKit(a: { telefono: string; charlaExiste: boolean }): string | null {
  if (!/^\d{10,15}$/.test(a.telefono)) return "Teléfono inválido (solo números, con código de país y área)";
  if (!a.charlaExiste) return "Ese teléfono no tiene charla con el bot: el kit por API solo se carga para clientes que ya nos escribieron";
  return null;
}

type Envios = { carlosPaz: number | null; cordoba: number | null };

/** Texto del registro de un cambio de envíos, o null si no cambió nada. */
export function registroCambioEnvios(antes: Envios, despues: Envios, quien: "santiago" | "agente"): string | null {
  const partes: string[] = [];
  if (antes.carlosPaz !== despues.carlosPaz) partes.push(`carlosPaz ${antes.carlosPaz ?? "-"}→${despues.carlosPaz ?? "-"}`);
  if (antes.cordoba !== despues.cordoba) partes.push(`cordoba ${antes.cordoba ?? "-"}→${despues.cordoba ?? "-"}`);
  return partes.length ? `${quien}: ${partes.join(", ")}` : null;
}
