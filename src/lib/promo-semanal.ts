// Promo de la semana a los clientes que ya compraron (Santiago, 19/11: «aprovechemos sin molestarlos, de la mejor
// manera, a los clientes que ya hicimos»). La arma el equipo cada semana con lo que La Granja tiene en oferta y su
// gráfica; sale los lunes a media mañana (Santiago, 20/11: arranca la semana y el reparto del lunes ya está).
//
// Cuidados para no molestar:
// - Solo a quien ya recibió un pedido, y nunca dentro de los 5 días de su última compra.
// - Como máximo una promo por semana, y nunca si en los últimos 2 días le escribimos algo (bot o equipo) o si
//   está charlando con nosotros (escribió en las últimas 24 h).
// - Desde el 12/12: UNA promo, recompra, regalo o seguimiento sin respuesta y no se le manda nada más por 45 días
//   (o hasta que vuelva a escribir).
// - Si se cruza con la recompra (le salió en los últimos 7 días), va la recompra y no la promo.
// - Botón «No me manden promos»: no recibe más promos, pero lo seguimos atendiendo si escribe.
import { automaticoActivo, bloqueoAutomatico } from "./automaticos";
import { put, list } from "@vercel/blob";
// prisma se importa adentro de cada función: así las reglas puras se prueban sin base.
const db = async () => (await import("./prisma")).prisma;
import { primerNombre } from "./whatsapp-interactivo";
import { frenarSiEsAgente } from "./envio-bloqueado";

export const PLANTILLA_PROMO = "acopio_promo_semana_v1";
export const BOTON_SI = "Sí, quiero";
export const BOTON_AHORA_NO = "Ahora no";
export const BOTON_NO_PROMOS = "No me manden promos";
export const CUERPO_PROMO =
  "¡Hola {{1}}! Te escribimos de Acopio Saludable: esta semana tenemos {{2}}. Te lo llevamos a tu casa como la vez pasada. ¿Te guardo uno?";
// 1/12 (Santiago: «a cada persona que se contactó con nosotros le vamos a enviar cada tanto algo, de por vida… lo que
// vendemos ahora no paga la publicidad»): la misma promo, con otra plantilla, a los que escribieron y nunca compraron.
export const PLANTILLA_PROMO_LEADS = "acopio_promo_leads_v1";
export const CUERPO_PROMO_LEADS =
  "¡Hola {{1}}! Te escribimos de Acopio Saludable, de Villa Carlos Paz: esta semana tenemos {{2}}. Te lo llevamos a tu casa en Carlos Paz y la zona. ¿Te guardo uno?";
const GRAPH = "https://graph.facebook.com/v21.0";
const TOPE = 80;
const TOPE_LEADS = 60;
// Clientes con reclamo o bloqueados: nunca una promo (orden 15 y reglas de Santiago).
const NUNCA = ["5493515642516", "5493516147881"];
const ARCHIVO = "promos/semana.json";

export type Promo = {
  /** Lo que va en {{2}}: corto y con precio. Ej.: «nuez mariposa a $15.900 el kilo (antes $18.500)». */
  titulo: string;
  /** Para el vendedor: qué se ofrece, precios exactos, códigos y hasta cuándo. Lo lee si el cliente contesta. */
  contexto: string;
  /** Gráfica (https) que va arriba del mensaje. */
  imagen: string;
  /** Gráfica para los que nunca compraron (opcional; si falta, va la misma). Ej.: el medio kilo, más fácil de probar. */
  imagenLeads?: string;
  /** Carrito armado, ej. /carrito?p=TG-NUEZ*1 (opcional). */
  camino?: string;
  /** Hasta cuándo vale (AAAA-MM-DD). Pasada esa fecha no sale. */
  hasta: string;
  /** Cuándo la guardó el equipo. */
  creada: string;
};

export async function leerPromo(): Promise<Promo | null> {
  const url = await list({ prefix: ARCHIVO }).then((l) => l.blobs[0]?.url).catch(() => undefined);
  if (!url) return null;
  return fetch(`${url}?t=${Date.now()}`, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Promo>) : null)).catch(() => null);
}

export async function guardarPromo(p: Omit<Promo, "creada">): Promise<Promo> {
  const promo: Promo = { ...p, creada: new Date().toISOString() };
  await put(ARCHIVO, JSON.stringify(promo), { access: "public", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
  return promo;
}

export function promoVigente(p: Promo | null, hoy = new Date()): p is Promo {
  if (!p?.titulo || !p.imagen || !p.hasta) return false;
  const hasta = new Date(`${p.hasta}T23:59:59-03:00`);
  // Tiene que ser de esta semana: guardada hace menos de 8 días y sin vencer.
  return hasta >= hoy && hoy.getTime() - new Date(p.creada).getTime() < 8 * 864e5;
}

type Candidato = { telefono: string; nombre: string | null };

export async function candidatosPromo(): Promise<Candidato[]> {
  const prisma = await db();
  return prisma.$queryRaw<Candidato[]>`
    SELECT c."telefono", c."nombre" FROM "WhatsappConversacion" c
    WHERE c."baja" = false AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$' AND c."estado" <> 'persona'
      -- 23/11: clientes con reclamo a los que no se les escribe más (orden 15)
      AND c."telefono" NOT IN ('5493515642516')
      -- Ya recibió al menos un pedido…
      AND EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" = 'ENTREGADO')
      -- …y no compró ni tiene un pedido en curso de los últimos 2 días (21/11, Santiago: «esperamos un par de días y pum, la gráfica»).
      -- 2/12 (Santiago: «cuidado de no molestar a los que todavía ni le entregamos el pedido»): ningún pedido sin entregar, de cualquier fecha.
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10)
                        AND o."estado" <> 'CANCELADO'
                        AND (o."createdAt" > now() - interval '2 days' OR o."estado" <> 'ENTREGADO'))
      -- No pidió que no le mandemos promos.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = c."telefono" AND n."id" LIKE 'promo-no.%')
      -- Una por semana.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" p WHERE p."telefono" = c."telefono" AND p."id" LIKE 'promo.%' AND p."fecha" > now() - interval '6 days')
      -- La recompra tiene prioridad.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" r WHERE r."telefono" = c."telefono" AND r."id" LIKE 'recompra.%' AND r."fecha" > now() - interval '7 days')
      -- Nada nuestro en los últimos 2 días, y no está charlando ahora.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND a."de" IN ('bot', 'persona') AND a."fecha" > now() - interval '2 days')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente' AND m."fecha" > now() - interval '24 hours')
      -- 12/12 (Santiago: «cuando ya no responde una promoción no le mandamos más por un largo tiempo»): si después de su
      -- último mensaje ya le salió UNA promo, recompra, regalo o seguimiento y no contestó, nada más por 45 días.
      -- 14/12 («cuando ya mandamos un mensaje y no nos contestan, ya no mandamos más»): sin límite de días, hasta que escriba.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND (a."id" LIKE 'promo.%' OR a."id" LIKE 'recompra.%' OR a."id" LIKE 'regalo.%' OR a."id" LIKE 'react.%' OR a."id" LIKE 'seg.%' OR a."id" LIKE 'graf.%')
                        AND a."fecha" > coalesce((SELECT max(m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'), 'epoch'))
    ORDER BY c."ultimoMensaje" DESC
    LIMIT ${TOPE}`;
}

/**
 * Los que escribieron alguna vez y nunca recibieron un pedido. Mismos cuidados que la promo a clientes, más:
 * - nunca con un pedido abierto (Santiago 1/12: «las ventas que no entregamos todavía no le mandamos nada»);
 * - nunca a quien dijo que no, que se equivocó o que no le escriban (NO_QUIERE), ni a quien pidió la baja;
 * - ni a quien escribió hace menos de 7 días: a esos los atienden la gráfica del día siguiente y la reactivación.
 * Dos promos seguidas sin respuesta y no se le manda más hasta que vuelva a escribir.
 */
export async function candidatosLeads(): Promise<Candidato[]> {
  const prisma = await db();
  return prisma.$queryRaw<Candidato[]>`
    SELECT c."telefono", c."nombre" FROM "WhatsappConversacion" c
    WHERE c."baja" = false AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$' AND c."estado" <> 'persona'
      AND NOT (c."telefono" = ANY(${NUNCA}))
      AND EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente' AND m."fecha" > now() - interval '7 days')
      -- Nunca le entregamos nada (los clientes van por la promo de clientes) y no tiene ningún pedido abierto.
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" <> 'CANCELADO')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = c."telefono" AND n."id" LIKE 'promo-no.%')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'
                        AND m."texto" ~* '(no ped[ií]|un error|me confund|no gracias|no, gracias|no me interesa|no quiero|no me escrib|no me manden|dame de baja|^ *baja *$|no estoy interesad|equivocad|deja de|dejen de|molest)')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" p WHERE p."telefono" = c."telefono" AND p."id" LIKE 'promo.%' AND p."fecha" > now() - interval '6 days')
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND a."de" IN ('bot', 'persona') AND a."fecha" > now() - interval '2 days')
      -- 12/12: una promo o seguimiento sin respuesta y nada más por 45 días (igual que a los clientes).
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND (a."id" LIKE 'promo.%' OR a."id" LIKE 'recompra.%' OR a."id" LIKE 'regalo.%' OR a."id" LIKE 'react.%' OR a."id" LIKE 'seg.%' OR a."id" LIKE 'graf.%')
                        AND a."fecha" > coalesce((SELECT max(m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'), 'epoch'))
    ORDER BY c."ultimoMensaje" DESC
    LIMIT ${TOPE_LEADS}`;
}

export function textoPromo(nombre: string, p: Promo, leads = false): string {
  return (
    `[Promo semanal] ${(leads ? CUERPO_PROMO_LEADS : CUERPO_PROMO).replace("{{1}}", nombre).replace("{{2}}", p.titulo)} ` +
    `[Botones: ${BOTON_SI} · ${BOTON_AHORA_NO} · ${BOTON_NO_PROMOS}] ` +
    `[Para el vendedor: ${p.contexto}${p.camino ? ` · carrito: ${p.camino}` : ""} · vale hasta el ${p.hasta}. ${leads ? "Nunca nos compró: si dice que sí, armá el pedido y pedile la dirección." : "Si dice que sí, armá el pedido con eso y confirmá la dirección de la vez pasada."}]`
  );
}

async function enviarPlantilla(tel: string, nombre: string, p: Promo, leads = false): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return { ok: false, error: "faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_ID" };
  await frenarSiEsAgente();
  const res = await fetch(`${GRAPH}/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: tel,
      type: "template",
      template: {
        name: leads ? PLANTILLA_PROMO_LEADS : PLANTILLA_PROMO,
        language: { code: "es_AR" },
        components: [
          { type: "header", parameters: [{ type: "image", image: { link: (leads && p.imagenLeads) || p.imagen } }] },
          { type: "body", parameters: [{ type: "text", text: nombre }, { type: "text", text: p.titulo }] },
        ],
      },
    }),
  }).catch(() => null);
  if (res?.ok) return { ok: true };
  return { ok: false, error: res ? `${res.status} ${(await res.text()).slice(0, 300)}` : "sin respuesta" };
}

/** Manda la promo de la semana. Con `solo`, a ese número nada más (prueba), salteando los filtros. */
export async function correrPromo(opts: { solo?: string; simular?: boolean; leads?: boolean } = {}): Promise<{ enviados: string[]; fallidos: number; error?: string; candidatos?: number }> {
  const p = await leerPromo();
  if (!promoVigente(p)) return { enviados: [], fallidos: 0, error: "no hay promo vigente de esta semana" };
  const leads = Boolean(opts.leads);
  let lista = opts.solo ? [{ telefono: opts.solo, nombre: null }] : leads ? await candidatosLeads() : await candidatosPromo();
  // 7/12 (Lidia compró el Kit el 4/12 y le llegó la promo del Kit: «no me manden promos»): la promo de un producto no le
  // llega a quien ya lo compró en los últimos 45 días.
  if (!opts.solo && /\bkit\b/i.test(p.titulo)) {
    const prisma = await db();
    const ya = await prisma.$queryRaw<{ tel: string }[]>`
      SELECT DISTINCT right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) AS tel FROM "Order" o JOIN "OrderItem" i ON i."orderId" = o."id"
      WHERE o."estado" <> 'CANCELADO' AND i."producto" ILIKE 'Kit Regalo%' AND o."createdAt" > now() - interval '45 days'`;
    const compraron = new Set(ya.map((r: { tel: string }) => r.tel));
    lista = lista.filter((c) => !compraron.has(c.telefono.slice(-10)));
  }
  if (opts.simular) return { enviados: lista.map((c) => c.nombre ?? c.telefono.slice(-4)), fallidos: 0, candidatos: lista.length };
  const enviados: string[] = [];
  let fallidos = 0;
  let error: string | undefined;
  for (const c of lista) {
    // 14/12: el mismo freno que todos los automáticos (Santiago atendiendo, pedido sin entregar, uno sin respuesta).
    if (!automaticoActivo("promo-semanal") || (await bloqueoAutomatico(c.telefono))) continue;
    const nombre = primerNombre(c.nombre) || "¿cómo estás?";
    const r = await enviarPlantilla(c.telefono, nombre, p, leads);
    if (r.ok) {
      const prisma = await db();
      await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${`promo.${c.telefono}.${Date.now()}`}, ${c.telefono}, 'bot', ${textoPromo(nombre, p, leads)})`;
      enviados.push(c.nombre ?? c.telefono.slice(-4));
    } else {
      fallidos++;
      error ??= r.error;
    }
    await new Promise((ok) => setTimeout(ok, 400));
  }
  return { enviados, fallidos, error };
}

/** «No me manden promos»: no recibe más promos, pero si escribe se lo atiende igual. */
export async function bajaDePromos(telefono: string): Promise<void> {
  const prisma = await db();
  await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${`promo-no.${telefono}.${Date.now()}`}, ${telefono}, 'bot', ${"[Pidió no recibir más promos]"})`;
}

export function pideNoPromos(texto: string): boolean {
  // 8/12 (Rodri, seguridad y datos personales): un pedido de no recibir publicidad se respeta siempre (Ley 25.326, art. 27,
  // y las reglas de WhatsApp Business: ignorar una baja trae bloqueos y denuncias que bajan la calidad del número).
  // Antes solo se entendía «no me manden promos/ofertas»; «no me escriban más», «dejen de mandarme mensajes», «no quiero
  // recibir publicidad», «stop» o «dame de baja» seguían recibiendo la promo. Solo corta las promos: si escribe, se lo atiende.
  const MARKETING = "(promos?|promociones|ofertas|publicidad(es)?|mensajes|propagandas?|cadenas)";
  if (/^\s*(stop|baja|dame de baja|darme de baja|quiero darme de baja|no me escriban m[aá]s|no me escribas m[aá]s)\s*[.!]*\s*$/i.test(texto)) return true;
  if (new RegExp(`\\bno me (manden|mandes|env[ií]en|env[ií]es) (m[aá]s )?${MARKETING}\\b`, "i").test(texto)) return true;
  if (new RegExp(`\\bno quiero (recibir |que me manden |que me env[ií]en )(m[aá]s )?${MARKETING}\\b`, "i").test(texto)) return true;
  if (new RegExp(`\\b(dejen|dej[aá]|paren|par[aá]) de (mandar(me)?|enviar(me)?) ${MARKETING}\\b`, "i").test(texto)) return true;
  return /\bno me escriban m[aá]s\b|\bdejen de escribirme\b/i.test(texto);
}

/**
 * 28/11 (Olga): contestó «Ahora no» a la Promo semanal y el bot le habló del cadete y de su pedido. Nuestro último
 * mensaje ofrecía algo (promo semanal, recompra, viaje a Córdoba con botón «Ahora no»): un «ahora no» ahí es a la
 * oferta, y se cierra en una frase sin hablar del pedido. Puro.
 */
export function esMensajeDeOferta(ultimoNuestro: string | null | undefined): boolean {
  return !!ultimoNuestro && /^\[(Promo semanal|Recompra)|\[Botones:[^\]]*Ahora no/i.test(ultimoNuestro);
}

/** Crea la plantilla en Meta con la gráfica de ejemplo (la subida reanudable da el «handle» que pide Meta). */
export async function crearPlantillaPromo(imagenEjemplo: string, leads = false): Promise<unknown> {
  const token = process.env.WHATSAPP_TOKEN;
  const waba = process.env.WHATSAPP_WABA_ID;
  const app = process.env.WHATSAPP_APP_ID;
  if (!token || !waba || !app) return { error: "faltan WHATSAPP_TOKEN, WHATSAPP_WABA_ID o WHATSAPP_APP_ID" };
  const img = await fetch(imagenEjemplo, { signal: AbortSignal.timeout(20_000) });
  if (!img.ok) return { error: `no pude leer la imagen (${img.status})` };
  const bytes = Buffer.from(await img.arrayBuffer());
  const tipo = img.headers.get("content-type") ?? "image/jpeg";
  const ses = await fetch(`${GRAPH}/${app}/uploads?file_name=promo&file_length=${bytes.length}&file_type=${encodeURIComponent(tipo)}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  }).then((r) => r.json() as Promise<{ id?: string }>);
  if (!ses.id) return { paso: "sesion", ses };
  const sub = (await fetch(`${GRAPH}/${ses.id}`, { method: "POST", headers: { authorization: `OAuth ${token}`, file_offset: "0" }, body: bytes }).then((r) => r.json())) as { h?: string };
  if (!sub.h) return { paso: "subida", sub };
  const res = await fetch(`${GRAPH}/${waba}/message_templates`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: leads ? PLANTILLA_PROMO_LEADS : PLANTILLA_PROMO,
      language: "es_AR",
      category: "MARKETING",
      components: [
        { type: "HEADER", format: "IMAGE", example: { header_handle: [sub.h] } },
        { type: "BODY", text: leads ? CUERPO_PROMO_LEADS : CUERPO_PROMO, example: { body_text: [["Ana", "nuez mariposa a $15.900 el kilo (antes $18.500)"]] } },
        { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: BOTON_SI }, { type: "QUICK_REPLY", text: BOTON_AHORA_NO }, { type: "QUICK_REPLY", text: BOTON_NO_PROMOS }] },
      ],
    }),
  });
  return { estado: res.status, cuerpo: await res.json().catch(() => null) };
}

/**
 * 1/12 (Santiago: «medir cuántas ventas trae cada promo»): de los que recibieron la promo en los últimos `dias`,
 * cuántos contestaron y cuántos hicieron un pedido en los 7 días siguientes. Separado clientes / leads.
 */
export async function resultadosPromo(dias = 7): Promise<{ grupo: string; enviados: number; contestaron: number; compraron: number; vendido: number }[]> {
  const prisma = await db();
  const filas = await prisma.$queryRaw<{ grupo: string; enviados: bigint; contestaron: bigint; compraron: bigint; vendido: number | null }[]>`
    WITH env AS (
      SELECT p."telefono", p."fecha", CASE WHEN p."texto" LIKE '%Nunca nos compró%' THEN 'leads' ELSE 'clientes' END AS grupo
      FROM "WhatsappMensaje" p WHERE p."id" LIKE 'promo.%' AND p."fecha" > now() - (${dias} * interval '1 day')
    )
    SELECT e.grupo,
      count(*) AS enviados,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = e."telefono" AND m."de" = 'cliente' AND m."fecha" > e."fecha" AND m."fecha" < e."fecha" + interval '3 days')) AS contestaron,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(e."telefono", 10) AND o."estado" <> 'CANCELADO' AND o."createdAt" > e."fecha" AND o."createdAt" < e."fecha" + interval '7 days')) AS compraron,
      (SELECT sum(o."total")::float FROM "Order" o JOIN env e2 ON right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(e2."telefono", 10)
         WHERE e2.grupo = e.grupo AND o."estado" <> 'CANCELADO' AND o."createdAt" > e2."fecha" AND o."createdAt" < e2."fecha" + interval '7 days') AS vendido
    FROM env e GROUP BY e.grupo`;
  return filas.map((f) => ({ grupo: f.grupo, enviados: Number(f.enviados), contestaron: Number(f.contestaron), compraron: Number(f.compraron), vendido: Math.round(f.vendido ?? 0) }));
}
