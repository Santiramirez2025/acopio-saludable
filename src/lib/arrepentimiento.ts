// Botón de arrepentimiento (Disposición SSDCyLC 954/2025, que reemplazó a la Res. 424/2020): a la vista desde la
// primera pantalla, sin registrarse, y el proveedor informa por el mismo medio, dentro de las 24 horas, un código que
// identifica la solicitud. Acá el código sale en el acto, en la misma pantalla, y Santiago recibe el aviso.
// Puro (lo que se prueba sin base).

export type SolicitudArrepentimiento = { nombre: string; contacto: string; pedido: string; detalle: string };

const limpio = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Valida lo que manda el formulario. Devuelve la solicitud o el motivo para mostrarle al cliente. */
export function leerSolicitud(cuerpo: unknown): SolicitudArrepentimiento | { error: string } {
  const c = (cuerpo ?? {}) as Record<string, unknown>;
  const s = { nombre: limpio(c.nombre, 80), contacto: limpio(c.contacto, 120), pedido: limpio(c.pedido, 40), detalle: limpio(c.detalle, 500) };
  if (s.nombre.length < 2) return { error: "Poné tu nombre." };
  if (!/\d{6,}/.test(s.contacto.replace(/\D/g, "")) && !/\S+@\S+\.\S+/.test(s.contacto)) return { error: "Poné un WhatsApp o un email para responderte." };
  return s;
}

/** Código de la solicitud: ARR-AAMMDD-<número>. La fecha va en horario de Córdoba (UTC-3). */
export function codigoArrepentimiento(id: number, fecha: Date): string {
  const d = new Date(fecha.getTime() - 3 * 3600_000);
  const aammdd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `ARR-${aammdd}-${id}`;
}

/** El aviso que le llega a Santiago (una línea por dato, sin nada inventado). */
export function avisoArrepentimiento(codigo: string, s: SolicitudArrepentimiento): string {
  return [
    `↩️ Botón de arrepentimiento ${codigo}`,
    `Nombre: ${s.nombre}`,
    `Contacto: ${s.contacto}`,
    `Pedido: ${s.pedido || "no lo puso"}`,
    s.detalle ? `Detalle: ${s.detalle}` : null,
    "La ley pide responderle y coordinar la devolución. El código ya se lo mostramos en pantalla.",
  ].filter(Boolean).join("\n");
}
