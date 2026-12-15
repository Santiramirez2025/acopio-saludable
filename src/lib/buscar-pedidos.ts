// Buscador de pedidos del panel (pedido de Santiago, 15/12): sin fricción y sin importar tildes ni mayúsculas.
// Busca por nombre, teléfono (cualquier parte, con o sin 549), número de pedido (AS-00283 o 283),
// dirección, barrio o ciudad, producto, email y notas. Cada palabra tiene que aparecer en algún lado.

export type PedidoBuscable = {
  id: number;
  nombre: string;
  email: string;
  telefono: string;
  calle: string;
  ciudad: string;
  provincia: string;
  cp: string;
  notas: string | null;
  envioNombre: string;
  createdAt: Date;
  items?: { producto: string; presentacion: string }[];
};

export const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

const digitos = (s: string) => s.replace(/\D/g, "");

/** Formas de un número de teléfono escrito a mano: con 549, 54, 0 adelante o el 15 del celular. */
function variantesTelefono(d: string): string[] {
  const v = new Set([d]);
  if (d.startsWith("549")) v.add(d.slice(3));
  else if (d.startsWith("54")) v.add(d.slice(2));
  if (d.startsWith("0")) v.add(d.slice(1));
  return [...v].filter((x) => x.length >= 4);
}

/** El número de pedido de un término: «AS-00283», «as283», «#283» o «283». */
function numeroDe(t: string): number | null {
  const m = /^(?:as-?|#)?0*(\d{1,6})$/.exec(t);
  return m ? Number(m[1]) : null;
}

function texto(p: PedidoBuscable): string {
  const items = (p.items ?? []).map((i) => `${i.producto} ${i.presentacion}`).join(" ");
  return normalizar([p.nombre, p.email, p.calle, p.ciudad, p.provincia, p.cp, p.notas ?? "", p.envioNombre, items].join(" "));
}

function coincideTermino(t: string, p: PedidoBuscable, hay: string, tel: string): boolean {
  if (hay.includes(t)) return true;
  const n = numeroDe(t);
  if (n !== null && p.id === n) return true;
  const d = digitos(t);
  if (d.length >= 4 && /^[\d\s()+-]+$/.test(t)) {
    const telSin15 = tel.replace(/^(\d{3,4})15/, "$1");
    return variantesTelefono(d).some((v) => tel.includes(v) || telSin15.includes(v));
  }
  return false;
}

/** Puntaje: número de pedido exacto primero, después el nombre que empieza igual, después el resto. */
function puntaje(q: string, p: PedidoBuscable): number {
  const n = numeroDe(q.replace(/\s/g, ""));
  if (n !== null && p.id === n) return 3;
  const nombre = normalizar(p.nombre);
  if (nombre.startsWith(q)) return 2;
  if (nombre.split(" ").some((w) => w.startsWith(q.split(" ")[0]))) return 1;
  return 0;
}

export function buscarPedidos<T extends PedidoBuscable>(pedidos: T[], consulta: string): T[] {
  const q = normalizar(consulta);
  if (!q) return pedidos;
  // Un teléfono escrito con espacios («353 656 1265») es un solo término.
  const terminos = /^[\d\s()+-]+$/.test(q) && digitos(q).length >= 4 ? [q.replace(/[\s()-]/g, "")] : q.split(" ");
  return pedidos
    .filter((p) => {
      const hay = texto(p);
      const tel = digitos(p.telefono);
      return terminos.every((t) => coincideTermino(t, p, hay, tel));
    })
    .map((p) => ({ p, s: puntaje(q, p) }))
    .sort((a, b) => b.s - a.s || b.p.createdAt.getTime() - a.p.createdAt.getTime())
    .map((x) => x.p);
}
