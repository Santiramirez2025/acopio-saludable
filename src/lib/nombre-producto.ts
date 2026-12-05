// Reglas para el nombre visible de un producto (POST /api/admin/catalogo/nombre). Puro.

/** Política de Santiago: los dátiles son «Dátiles con carozo»; no se nombran Deglet Nour ni Argelia. */
const PROHIBIDAS = /deglet|argelia/i;

/** null si el nombre sirve; si no, el motivo. */
export function nombreProductoValido(nombre: string): string | null {
  const n = nombre.trim();
  if (n.length < 3) return "El nombre es muy corto";
  if (n.length > 80) return "El nombre es muy largo (máximo 80)";
  if (PROHIBIDAS.test(n)) return "Los dátiles no se nombran por variedad ni origen (Deglet Nour, Argelia)";
  return null;
}
