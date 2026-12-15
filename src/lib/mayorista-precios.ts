// Precio mayorista por producto: la escalera (−10% desde 5 kg, −15% desde 10 kg) sobre la lista de la tienda,
// pero nunca por debajo del piso de ganancia (costo + 25%). Almendras, cajú, maní, banana chips,
// ciruelas y el Mix Clásico con cajú y girasol van con −10% fijo (regla de Leo y Santiago, por margen). Si el piso no deja llegar al escalón, el
// descuento se recorta a lo que el piso permite (puede ser 0: va a precio de lista).

/** Recargo mínimo sobre el costo para vender por mayor (25%). */
export const PISO_MAYORISTA_SOBRE_COSTO = 0.25;

// Por el comienzo del nombre: «Mix de cajú y banana» o «Harina de maní» siguen la escalera (mixes incluidos).
// Excepción: el Mix Clásico con cajú y girasol va a −10% fijo (Pablo y Leo 31/10: a −15% su margen real queda
// en 23-24%, abajo del 25%; el costo cargado no refleja la receta).
const FIJO_10 = /^(almendr|casta[nñ]as? (de )?caj|caj[uú]|man[ií](\s|$)|banana|ciruel|mix cl[aá]sico con caj[uú] y girasol)/i;

/** Tope de descuento por tipo de producto: los de −10% fijo no entran en la escalera. */
export function topeEscalon(producto: string, escalonPct: number): number {
  return FIJO_10.test(producto) ? Math.min(10, escalonPct) : escalonPct;
}

const redondo = (n: number) => Math.round(n / 100) * 100;

/**
 * Precio mayorista de un producto para un escalón. Devuelve el precio redondeado a $100 y el descuento
 * que realmente se aplicó (entero). Nunca queda por debajo de costo × 1,25.
 */
export function precioMayorista(precioLista: number, costo: number, producto: string, escalonPct: number): { precio: number; pct: number } {
  const tope = topeEscalon(producto, escalonPct);
  if (!(precioLista > 0)) return { precio: 0, pct: 0 };
  const piso = costo > 0 ? costo * (1 + PISO_MAYORISTA_SOBRE_COSTO) : 0;
  for (let pct = tope; pct > 0; pct--) {
    const precio = redondo(precioLista * (1 - pct / 100));
    if (precio >= piso) return { precio, pct };
  }
  return { precio: redondo(precioLista), pct: 0 };
}

// 15/12 (Santiago aprobó): la lista se arma para que ganemos y el cliente vea cuánto gana él.
// Ganchos baratos (dátiles, maní, avena) a −25% desde 10 kg; los que con el descuento nos quedan bajo 25% van a
// precio fijo; cada producto muestra «vendelo a» (lo que paga desde 10 kg + 40%) y el precio por 250 g.
export const GANCHO = /^(d[aá]tiles con carozo(?!\s+premium)|man[ií] repelado|avena arrollada)/i;
export const GANCHO_PCT_10KG = 25;
export const RECARGO_REVENTA = 0.4;
export const MARGEN_MINIMO_ESCALERA = 25;

/** Precio con un tope de descuento, sin bajar del piso (costo + 25%). */
function conTope(precioLista: number, costo: number, tope: number): { precio: number; pct: number } {
  if (!(precioLista > 0)) return { precio: 0, pct: 0 };
  const piso = costo > 0 ? costo * (1 + PISO_MAYORISTA_SOBRE_COSTO) : 0;
  for (let pct = tope; pct > 0; pct--) {
    const precio = redondo(precioLista * (1 - pct / 100));
    if (precio >= piso) return { precio, pct };
  }
  return { precio: redondo(precioLista), pct: 0 };
}

/** Gramos de una presentación («x 1 kg», «x 500 g», «x 22,68 kg»). null si no se entiende. */
export function gramosDe(presentacion: string): number | null {
  const m = /x\s*([\d.,]+)\s*(kg|g)\b/i.exec(presentacion);
  if (!m) return null;
  const n = Number(m[1].replace(".", "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? (m[2].toLowerCase() === "kg" ? n * 1000 : n) : null;
}

export type PreciosMayoristas = {
  desde5: { precio: number; pct: number };
  desde10: { precio: number; pct: number };
  gancho: boolean;
  fijo: boolean;
  reventa: number;
  reventa250: number | null;
};

export function preciosMayoristas(precioLista: number, costo: number, producto: string, presentacion: string): PreciosMayoristas {
  const gancho = GANCHO.test(producto);
  let desde5 = gancho ? conTope(precioLista, costo, 10) : precioMayorista(precioLista, costo, producto, 10);
  let desde10 = gancho ? conTope(precioLista, costo, GANCHO_PCT_10KG) : precioMayorista(precioLista, costo, producto, 15);
  let fijo = false;
  if (!gancho && costo > 0 && desde10.precio > 0 && ((desde10.precio - costo) / desde10.precio) * 100 < MARGEN_MINIMO_ESCALERA) {
    const lista = { precio: redondo(precioLista), pct: 0 };
    desde5 = lista;
    desde10 = lista;
    fijo = true;
  }
  const reventa = redondo(desde10.precio * (1 + RECARGO_REVENTA));
  const g = gramosDe(presentacion);
  const reventa250 = g && g >= 500 && g <= 5000 ? redondo((reventa * 250) / g) : null;
  return { desde5, desde10, gancho, fijo, reventa, reventa250 };
}

/** El bolsón para revender: 10 kg, así entra todo con el precio desde 10 kg. */
export const BOLSON_REVENTA: { producto: string; presentacion: string; cantidad: number }[] = [
  { producto: "Dátiles con carozo", presentacion: "x 1 kg", cantidad: 3 },
  { producto: "Maní repelado sin sal", presentacion: "x 1 kg", cantidad: 3 },
  { producto: "Avena arrollada fina", presentacion: "x 1 kg", cantidad: 3 },
  { producto: "Semillas de chía", presentacion: "x 1 kg", cantidad: 1 },
];

/** Total del bolsón con precios desde 10 kg; null si falta algún producto. */
export function precioBolson(filas: { producto: string; presentacion: string; precio: number; costo: number }[]): { total: number; costo: number; reventa: number } | null {
  let total = 0;
  let costoTotal = 0;
  for (const it of BOLSON_REVENTA) {
    const f = filas.find((x) => x.producto === it.producto && x.presentacion === it.presentacion);
    if (!f || !(f.precio > 0)) return null;
    total += preciosMayoristas(f.precio, f.costo, f.producto, f.presentacion).desde10.precio * it.cantidad;
    costoTotal += f.costo * it.cantidad;
  }
  return { total, costo: costoTotal, reventa: redondo(total * (1 + RECARGO_REVENTA)) };
}
