// Cuánto gasta el bot en la API de Claude por día (Santiago, 8/12: «si podemos medir cuánto gasta por día»).
// Cada respuesta de la API trae los tokens usados; acá se guardan (tabla CronCorrida, nombre «ia-uso») y se suman.
// Precios en dólares por millón de tokens (docs de Anthropic, 12/2026). Caché escrito a 1 hora.
const db = async () => (await import("./prisma")).prisma;

type Precio = { entrada: number; salida: number; escritura: number; lectura: number };
const PRECIOS: Record<string, Precio> = {
  opus: { entrada: 4, salida: 20, escritura: 8, lectura: 0.4 },
  sonnet: { entrada: 2, salida: 10, escritura: 4, lectura: 0.2 },
  haiku: { entrada: 1, salida: 5, escritura: 2, lectura: 0.1 },
};
const precioDe = (modelo: string): Precio => PRECIOS[Object.keys(PRECIOS).find((k) => modelo.includes(k)) ?? "sonnet"];

export type Uso = { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number };

/** Costo en dólares de una llamada. */
export function costoUso(modelo: string, u: Uso): number {
  const p = precioDe(modelo);
  return (
    ((u.input_tokens ?? 0) * p.entrada +
      (u.output_tokens ?? 0) * p.salida +
      (u.cache_creation_input_tokens ?? 0) * p.escritura +
      (u.cache_read_input_tokens ?? 0) * p.lectura) /
    1e6
  );
}

/** Guarda una llamada (no frena nunca la respuesta al cliente). */
export async function registrarUso(modelo: string, u: Uso | undefined, origen = "vendedor"): Promise<void> {
  if (!u) return;
  try {
    const prisma = await db();
    const det = JSON.stringify({ m: modelo, o: origen, i: u.input_tokens ?? 0, s: u.output_tokens ?? 0, w: u.cache_creation_input_tokens ?? 0, r: u.cache_read_input_tokens ?? 0, usd: +costoUso(modelo, u).toFixed(5) });
    await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('ia-uso', true, ${det})`;
  } catch {
    /* medir nunca rompe la venta */
  }
}

/** Gasto por día (hora argentina) de los últimos `dias`. */
export async function gastoPorDia(dias = 7): Promise<{ dia: string; llamadas: number; usd: number; porModelo: Record<string, number>; porOrigen: Record<string, number>; tokens: Record<string, number> }[]> {
  const prisma = await db();
  const filas = await prisma.$queryRaw<{ fecha: Date; detalle: string }[]>`
    SELECT "fecha", "detalle" FROM "CronCorrida" WHERE "nombre" = 'ia-uso' AND "fecha" > now() - make_interval(days => ${dias})`;
  const por = new Map<string, { llamadas: number; usd: number; porModelo: Record<string, number>; porOrigen: Record<string, number>; tokens: Record<string, number> }>();
  for (const f of filas) {
    const dia = new Date(new Date(f.fecha).getTime() - 3 * 3600_000).toISOString().slice(0, 10);
    let d: { m: string; usd: number; o?: string; i?: number; s?: number; w?: number; r?: number };
    try { d = JSON.parse(f.detalle); } catch { continue; }
    const x = por.get(dia) ?? { llamadas: 0, usd: 0, porModelo: {}, porOrigen: {}, tokens: { entrada: 0, salida: 0, escritura: 0, lectura: 0 } };
    // 11/12: para saber dónde se va la plata (qué parte del bot y si el caché pega).
    const o = d.o ?? "vendedor";
    x.porOrigen[o] = +((x.porOrigen[o] ?? 0) + d.usd).toFixed(4);
    x.tokens.entrada += d.i ?? 0;
    x.tokens.salida += d.s ?? 0;
    x.tokens.escritura += d.w ?? 0;
    x.tokens.lectura += d.r ?? 0;
    x.llamadas++;
    x.usd += d.usd;
    const m = Object.keys(PRECIOS).find((k) => d.m.includes(k)) ?? d.m;
    x.porModelo[m] = +((x.porModelo[m] ?? 0) + d.usd).toFixed(4);
    por.set(dia, x);
  }
  return [...por.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).map(([dia, x]) => ({ dia, llamadas: x.llamadas, usd: +x.usd.toFixed(3), porModelo: x.porModelo, porOrigen: x.porOrigen, tokens: x.tokens }));
}

/**
 * 9/12 (Martín): desde las 0 h de hoy, 14 clientes de anuncio recibieron «En un rato te escribimos con los precios»
 * porque el vendedor devolvió null, y no había forma de saber por qué (sin logs de Vercel para los agentes, y solo
 * los errores HTTP mandan alerta). Cada vez que el vendedor se rinde queda registrado el motivo (tabla CronCorrida,
 * nombre «ia-falla»), sin datos del cliente: motivo, modelo, estado HTTP y el comienzo del error.
 */
export async function registrarFalla(motivo: string, extra: { modelo?: string; status?: number; error?: string; vuelta?: number } = {}): Promise<void> {
  try {
    const prisma = await db();
    const det = JSON.stringify({ motivo, ...extra, error: extra.error?.slice(0, 200) });
    await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('ia-falla', false, ${det})`;
  } catch {
    /* medir nunca rompe la venta */
  }
}

/** Fallas del vendedor de las últimas `horas`, más nuevas primero, con el conteo por motivo. */
export async function fallasRecientes(horas = 24): Promise<{ total: number; porMotivo: Record<string, number>; ultimas: { fecha: string; detalle: unknown }[] }> {
  const prisma = await db();
  const filas = await prisma.$queryRaw<{ fecha: Date; detalle: string }[]>`
    SELECT "fecha", "detalle" FROM "CronCorrida" WHERE "nombre" = 'ia-falla' AND "fecha" > now() - make_interval(hours => ${horas}) ORDER BY "fecha" DESC`;
  const porMotivo: Record<string, number> = {};
  const ultimas = filas.map((f: { fecha: Date; detalle: string }) => {
    let d: { motivo?: string } = {};
    try { d = JSON.parse(f.detalle); } catch { /* fila vieja */ }
    porMotivo[d.motivo ?? "?"] = (porMotivo[d.motivo ?? "?"] ?? 0) + 1;
    return { fecha: new Date(f.fecha).toISOString(), detalle: d };
  });
  return { total: filas.length, porMotivo, ultimas: ultimas.slice(0, 30) };
}
