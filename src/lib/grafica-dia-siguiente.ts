// Gráfica del día siguiente (Santiago, 21/11): «los clientes que no le vendimos, al día siguiente le mandamos una
// gráfica para ver si le vendemos otra cosa… no podemos dejar contactos en frío. Todos los de ayer que no vendimos,
// hoy le tenés que mandar una gráfica para venderles».
//
// A quién: escribió entre 10 y 23 h atrás (la ventana de 24 h de WhatsApp sigue abierta, así que va como foto con
// texto, sin plantilla), no compró, no está en manos de una persona, no dijo que no y no recibió ya esta gráfica.
// Qué: UN mensaje (foto con el texto abajo): la promo de la semana si hay; si no, el Trío. Una sola vez por persona
// por semana. Lo que pase después lo sigue el vendedor si contesta. La reactivación (20 h a 6 días, con plantilla)
// y el seguimiento de carritos no le escriben a quien ya recibió esta gráfica después de su último mensaje.

import { automaticoActivo, bloqueoAutomatico } from "./automaticos";
import { prisma } from "./prisma";
import { postergaCompra, primerNombre } from "./whatsapp-interactivo";
import { enviarSaliente } from "./whatsapp-cloud";
import { leerPromo, promoVigente } from "./promo-semanal";
import { imagenCombo } from "./galeria";
import { urlSitio } from "./sitio";
import { REEMPLAZO_HOY } from "./stock-dia";
import { brazoGrafica, textoPromoGrafica, textoTrioGrafica, zonaDeLoDicho } from "./grafica-texto";
import type { Zona } from "./envio-zona";

const TOPE = 40;
// «Yo no pedí nada, hay un error» (Nilda, 20/11) también es un no.
const NO_QUIERE = /no ped[ií]|un error|me confund|no soy de|no estoy en la zona|no gracias|no,? gracias|no me interesa|no quiero|no me escrib|no me manden|dame de baja|baja|no estoy interesad|ya compr[eé]|equivocad/i;

type Candidato = { telefono: string; nombre: string | null; ultimo: string | null; anuncio: string | null };

export async function candidatosGrafica(): Promise<Candidato[]> {
  const filas = await prisma.$queryRaw<Candidato[]>`
    SELECT c."telefono", c."nombre", c."anuncioTitulo" AS "anuncio",
           -- Todo lo que dijo en los últimos 3 días: «Yo no pedí nada» seguido de «Ok, gracias» sigue siendo un no (Nilda).
           (SELECT string_agg(m."texto", ' | ' ORDER BY m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente' AND m."fecha" > now() - interval '3 days') AS "ultimo"
    FROM "WhatsappConversacion" c
    WHERE c."baja" = false AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$' AND c."estado" <> 'persona'
      AND (SELECT max(m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente')
          BETWEEN now() - interval '23 hours' AND now() - interval '10 hours'
      -- No compró (ni tiene un pedido en curso) en los últimos 10 días.
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10)
                        AND o."estado" <> 'CANCELADO' AND (o."createdAt" > now() - interval '10 days' OR o."estado" <> 'ENTREGADO'))
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = c."telefono" AND n."id" LIKE 'promo-no.%')
      -- 26/11 (Lily dijo «Lo quiero» al Desayuno 30 días y le llegó el kit de alfajores): con carrito guardado le toca
      -- el recordatorio de SU pedido, no una promo de otra cosa.
      AND (c."pedido" IS NULL OR c."pedido" NOT LIKE '/carrito%')
      -- 2/12 (Marita, Elva, Gabriel, America: reactivación a las 9:30 y esta gráfica a las 11:20, dos mensajes sin
      -- respuesta en la misma mañana): si ya le salió otro mensaje automático (reactivación, recordatorio, promo)
      -- después de su último mensaje, no va otro. Un mensaje por persona.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND a."de" = 'bot'
                        AND (a."id" LIKE 'react.%' OR a."id" LIKE 'rec.%' OR a."id" LIKE 'promo.%')
                        AND a."fecha" > (SELECT max(m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'))
      -- Esta gráfica, una vez por semana.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" g WHERE g."telefono" = c."telefono" AND g."id" LIKE 'graf.%' AND g."fecha" > now() - interval '7 days')
      -- Si una persona del equipo ya le hizo el seguimiento (escribió después del último mensaje del cliente), no va otro.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" h WHERE h."telefono" = c."telefono" AND h."de" = 'persona'
                        AND h."fecha" > (SELECT max(m."fecha") FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'))
    ORDER BY c."ultimoMensaje" DESC
    LIMIT ${TOPE}`;
  // 26/11 (Roberto): «Te llamo cuando esté en Carlos Paz», «lo veo con mi esposo»: avisa él, no se le manda nada.
  return filas.filter((f: Candidato) => !NO_QUIERE.test(f.ultimo ?? "") && !postergaCompra((f.ultimo ?? "").split(" | ").pop() ?? ""));
}

type Pieza = { url: string | null; texto: (nombre: string, zona: Zona) => string; nombre: string; titulo?: string };

async function piezaPromo(): Promise<Pieza | null> {
  const promo = await leerPromo().catch(() => null);
  if (promo && promoVigente(promo) && promo.imagen) {
    return { url: promo.imagen, nombre: "promo de la semana", titulo: promo.titulo, texto: (n, z) => textoPromoGrafica(n, promo.titulo, z) };
  }
  return null;
}

function piezaTrio(): Pieza | null {
  const trio = imagenCombo("trio-de-frutos-secos");
  const reemplazo = REEMPLAZO_HOY["trio-de-frutos-secos"];
  // 30/11: la foto del Trío muestra dátiles; mientras va con reemplazo sale solo el texto.
  const url = trio && !reemplazo ? `${urlSitio()}${trio}` : null;
  if (!url && !reemplazo) return null;
  return { url, nombre: "Trío", texto: (n, z) => textoTrioGrafica(n, z, reemplazo) };
}

export async function piezaDelDia(): Promise<Pieza | null> {
  return (await piezaPromo()) ?? piezaTrio();
}

export async function correrGraficaDiaSiguiente(opts: { simular?: boolean } = {}): Promise<{ enviados: string[]; fallidos: number; pieza?: string; candidatos?: number; brazos?: Record<string, number> }> {
  const promo = await piezaPromo();
  const trio = piezaTrio();
  const lista = await candidatosGrafica();
  if (!promo && !trio) return { enviados: [], fallidos: 0, candidatos: lista.length };
  // La prueba A/B (ver brazoGrafica): si falta una de las dos piezas, va la que hay.
  const elegir = (c: Candidato) => {
    const brazo = promo && trio ? brazoGrafica(c.telefono, c.anuncio, promo.titulo) : promo ? "promo" : "trio";
    return { brazo, pieza: (brazo === "promo" ? promo : trio) as Pieza };
  };
  const brazos: Record<string, number> = {};
  for (const c of lista) { const b = elegir(c).brazo; brazos[b] = (brazos[b] ?? 0) + 1; }
  const nombrePieza = [promo?.nombre, trio?.nombre].filter(Boolean).join(" / ");
  if (opts.simular) return { enviados: lista.map((c) => c.nombre ?? c.telefono.slice(-4)), fallidos: 0, pieza: nombrePieza, candidatos: lista.length, brazos };
  const enviados: string[] = [];
  let fallidos = 0;
  for (const c of lista) {
    // 14/12: un automático sin respuesta y no sale otro; nunca a quien atiende Santiago o tiene un pedido sin entregar.
    if (!automaticoActivo("grafica-dia") || (await bloqueoAutomatico(c.telefono, { permitirCharlaReciente: true }))) { continue; }
    const { brazo, pieza } = elegir(c);
    const texto = pieza.texto(primerNombre(c.nombre) ?? "", zonaDeLoDicho(c.ultimo));
    const saliente = pieza.url ? { tipo: "imagen" as const, url: pieza.url, pie: texto } : { tipo: "texto" as const, texto };
    if (await enviarSaliente(c.telefono, saliente)) {
      const id = `graf.${c.telefono}.${Date.now()}.${brazo}`;
      await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${id}, ${c.telefono}, 'bot', ${`[Foto] ${texto}`})`;
      enviados.push(c.nombre ?? c.telefono.slice(-4));
    } else fallidos++;
    await new Promise((r) => setTimeout(r, 400));
  }
  return { enviados, fallidos, pieza: nombrePieza, candidatos: lista.length, brazos };
}
