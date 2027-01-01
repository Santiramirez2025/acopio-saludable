// Mensajes automáticos a clientes: un solo lugar para decidir cuáles salen (Santiago, 14/12, después de perder la
// venta de Argüello: «no mandemos más automático porque molesta a la gente… lo único que quiero automático es que me
// traiga ventas en postventa»).
//
// Reglas:
// 1. Solo salen solos los mensajes de postventa y de venta en frío: recompra, promo de la semana, vuelta «cuando
//    cobre», regalo de recetas, caja navideña y captación de negocios. El resto queda apagado: recordatorio a las 3 h,
//    el bot que retoma una charla de Santiago, «ya salió», gracias al entregar y, desde el 15/12, los empujones a quien
//    escribió y no compró (seguimiento «Te lo guardamos», reactivación del anuncio y gráfica del día siguiente):
//    Santiago, 15/12, después de que siguieran saliendo «Te guardamos tu pedido» con el bot nuevo.
// 2. «Cuando ya mandamos un mensaje y no nos contestan, ya no mandamos más» (14/12): si después del último mensaje del
//    cliente ya le salió un automático, no sale ningún otro hasta que vuelva a escribir.
// 3. Nunca un automático a quien Santiago está atendiendo (charla «persona» o le escribió desde el panel en las
//    últimas 12 h), ni a quien tiene un pedido sin entregar, ni a quien escribió en las últimas 24 h (está charlando).
//
// Para prender o apagar sin tocar código (variables de Vercel, separadas por coma):
//   AUTOMATICOS_PRENDER=recordatorio,aviso-despacho   AUTOMATICOS_APAGAR=promo-semanal (o «todos»)

export const AUTOMATICOS = {
  // Apagados (no venden o molestan en plena charla o en plena entrega)
  recordatorio: "Recordatorio a las 3 h a quien dejó de contestar (cada 30 min y con cada mensaje que entra)",
  "rescate-mudas": "El bot retoma a los 20 min una charla que estaba atendiendo Santiago",
  "aviso-despacho": "«Tu pedido ya salió» al marcar Enviado",
  "gracias-entrega": "Gracias + el súper por WhatsApp («Ver las góndolas») al marcar Entregado y pagado. Prendido el 15/12 (Santiago: «Bueno, prendelo, prendelo»); solo para lo que se entregó en las últimas 2 h",
  seguimiento: "Carrito sin cerrar de hace 1 a 6 días: «Te lo guardamos» (11 h)",
  reactivacion: "Tocó el anuncio y no siguió (9:30)",
  "grafica-dia": "Gráfica al día siguiente a quien escribió y no compró (11:20 y 18:20)",
  // Prendidos (postventa y venta en frío)
  postventa: "Pregunta para romper el hielo a los 3–10 días de entregado y, si contesta, la oferta que corresponde (11:10). Prendida con el sí de Santiago del 15/12: sale solo cuando Meta aprobó la plantilla",
  recompra: "«¿Te armo la misma?» a los 20–35 días de entregado (10:40)",
  vueltas: "El día que dijo «cuando cobre», «el lunes»… (10:50)",
  "promo-semanal": "Promo de la semana a clientes y leads (11:40)",
  regalo: "Recetario de regalo a quien ya compró (a mano desde el panel)",
  "caja-navidad": "Caja navideña personalizada (a mano desde el panel)",
  organico: "Captación de negocios nuevos (9:05 y 16:05)",
} as const;

export type Automatico = keyof typeof AUTOMATICOS;

export const APAGADOS_POR_DEFECTO: ReadonlySet<Automatico> = new Set<Automatico>([
  "recordatorio",
  "rescate-mudas",
  "aviso-despacho",
  "seguimiento",
  "reactivacion",
  "grafica-dia",
]);

function lista(v: string | undefined): Set<string> {
  return new Set((v ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
}

/** ¿Este automático puede salir? Lo apagado por variable gana; después lo prendido; si no, el valor de fábrica. */
export function automaticoActivo(nombre: Automatico, env: Record<string, string | undefined> = process.env): boolean {
  const apagar = lista(env.AUTOMATICOS_APAGAR);
  if (apagar.has("todos") || apagar.has(nombre)) return false;
  if (lista(env.AUTOMATICOS_PRENDER).has(nombre)) return true;
  return !APAGADOS_POR_DEFECTO.has(nombre);
}

/** 1/1/2027: la postventa y la recompra salieron el 1 de enero a la mañana. Esos días no sale ningún automático. */
export function esFeriadoGrande(ms: number): boolean {
  return ["01-01", "05-01", "12-25"].includes(new Date(ms - 3 * 3600_000).toISOString().slice(5, 10));
}

/** Ids de los mensajes automáticos que venden (así se guardan en WhatsappMensaje). */
export const PREFIJOS_AUTOMATICOS = ["promo.", "recompra.", "regalo.", "react.", "seg.", "graf.", "post."] as const;

/** Marca que Santiago le escribió a mano a ese cliente desde el panel (los agentes y los automáticos se callan 12 h). */
export const MARCA_SANTIAGO = "santiago-escribe";
export const HORAS_SANTIAGO = 12;

export type EstadoCliente = {
  /** 18/12: pidió no recibir más promos («BAJA», «No me manden promos»). Corta TODOS los automáticos que venden. */
  pidioBaja?: boolean;
  automaticoSinRespuesta: boolean; // rule 2
  enManosDePersona: boolean;
  santiagoEscribio: boolean;
  pedidoSinEntregar: boolean;
  escribioHace24h: boolean;
};

/** Puro (para testear): por qué no sale, o null si puede salir. */
export function motivoBloqueo(e: EstadoCliente): string | null {
  // 18/12 (estrategia legal): la baja se respetaba solo en la promo semanal, la caja navideña y la gráfica; la
  // postventa, la recompra, las vueltas y el regalo le seguían escribiendo. Ley 25.326 art. 27: la baja de publicidad
  // se respeta siempre y en todos los mensajes.
  if (e.pidioBaja) return "pidió no recibir más promos";
  if (e.santiagoEscribio) return "Santiago lo está atendiendo";
  if (e.enManosDePersona) return "la charla está en manos de una persona";
  if (e.automaticoSinRespuesta) return "ya le salió un automático y no contestó";
  if (e.pedidoSinEntregar) return "tiene un pedido sin entregar";
  if (e.escribioHace24h) return "está charlando (escribió en las últimas 24 h)";
  return null;
}

/**
 * Antes de cada automático que vende: null si puede salir, o el motivo si no. Si la base falla, no sale (mejor
 * perder un mensaje que mandar uno de más).
 */
export async function bloqueoAutomatico(telefono: string, opts: { permitirCharlaReciente?: boolean } = {}): Promise<string | null> {
  if (esFeriadoGrande(Date.now())) return "hoy es feriado";
  try {
    const { prisma } = await import("./prisma");
    const ult10 = telefono.replace(/\D/g, "").slice(-10);
    const [fila] = await prisma.$queryRaw<
      { baja: boolean; sinResp: boolean; persona: boolean; santiago: boolean; pedido: boolean; reciente: boolean }[]
    >`
      WITH ultimo AS (
        SELECT coalesce(max("fecha"), 'epoch') AS f FROM "WhatsappMensaje" WHERE "telefono" = ${telefono} AND "de" = 'cliente'
      )
      SELECT
        EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = ${telefono} AND n."id" LIKE 'promo-no.%') AS "baja",
        EXISTS (SELECT 1 FROM "WhatsappMensaje" a, ultimo WHERE a."telefono" = ${telefono} AND a."fecha" > ultimo.f
                AND (a."id" LIKE 'promo.%' OR a."id" LIKE 'recompra.%' OR a."id" LIKE 'regalo.%' OR a."id" LIKE 'react.%' OR a."id" LIKE 'seg.%' OR a."id" LIKE 'graf.%' OR a."id" LIKE 'post.%')) AS "sinResp",
        EXISTS (SELECT 1 FROM "WhatsappConversacion" c WHERE c."telefono" = ${telefono} AND c."estado" = 'persona') AS "persona",
        EXISTS (SELECT 1 FROM "CronCorrida" k WHERE k."nombre" = ${MARCA_SANTIAGO} AND k."detalle" = ${telefono}
                AND k."fecha" > now() - make_interval(hours => ${HORAS_SANTIAGO})) AS "santiago",
        EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = ${ult10}
                AND o."estado"::text IN ('PENDIENTE_PAGO','PAGADO','EN_COMPRA','PREPARADO','ENVIADO')) AS "pedido",
        EXISTS (SELECT 1 FROM ultimo WHERE ultimo.f > now() - interval '24 hours') AS "reciente"`;
    if (!fila) return "sin datos";
    return motivoBloqueo({
      pidioBaja: fila.baja,
      automaticoSinRespuesta: fila.sinResp,
      enManosDePersona: fila.persona,
      santiagoEscribio: fila.santiago,
      pedidoSinEntregar: fila.pedido,
      escribioHace24h: !opts.permitirCharlaReciente && fila.reciente,
    });
  } catch (e) {
    console.error("automáticos: no se pudo revisar al cliente, no sale", e);
    return "no se pudo revisar";
  }
}

/** Santiago le escribió a mano desde el panel: 12 h sin agentes ni automáticos para ese cliente. */
export async function marcarSantiagoEscribe(telefono: string): Promise<void> {
  const { prisma } = await import("./prisma");
  await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES (${MARCA_SANTIAGO}, true, ${telefono})`;
}

/**
 * 15/12 (Santiago): el freno de 12 h es para no escribirle encima a quien no contestó. Si el cliente contestó
 * (texto o sticker) después del último mensaje a mano de Santiago, el siguiente mensaje sí puede salir.
 */
export function freno12hSigue(marca: Date | null, ultimoCliente: Date | null): boolean {
  if (!marca) return false;
  if (ultimoCliente && ultimoCliente.getTime() > marca.getTime()) return false;
  return true;
}

/** Para mensajes que mandan los agentes desde el panel: frena solo si Santiago escribió en 12 h y el cliente no contestó después. */
export async function santiagoLoAtiendeSinRespuesta(telefono: string): Promise<boolean> {
  try {
    const { prisma } = await import("./prisma");
    const m = await prisma.$queryRaw<{ f: Date | null }[]>`
      SELECT max("fecha") AS f FROM "CronCorrida" WHERE "nombre" = ${MARCA_SANTIAGO} AND "detalle" = ${telefono}
        AND "fecha" > now() - make_interval(hours => ${HORAS_SANTIAGO})`;
    const marca = m[0]?.f ? new Date(m[0].f) : null;
    if (!marca) return false;
    const c = await prisma.whatsappMensaje.findFirst({
      where: { telefono, de: "cliente" },
      orderBy: { fecha: "desc" },
      select: { fecha: true },
    });
    return freno12hSigue(marca, c?.fecha ?? null);
  } catch {
    return true;
  }
}

/** ¿Santiago le escribió a mano en las últimas 12 h? (si la base falla, se asume que sí: mejor callarse). */
export async function santiagoLoAtiende(telefono: string): Promise<boolean> {
  try {
    const { prisma } = await import("./prisma");
    const r = await prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM "CronCorrida" WHERE "nombre" = ${MARCA_SANTIAGO} AND "detalle" = ${telefono}
        AND "fecha" > now() - make_interval(hours => ${HORAS_SANTIAGO})`;
    return Number(r[0]?.n ?? 0) > 0;
  } catch {
    return true;
  }
}
