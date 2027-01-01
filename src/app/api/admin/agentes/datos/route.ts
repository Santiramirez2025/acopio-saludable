// Datos para los agentes (también sirve con la sesión de Santiago). Solo administrador o clave de agentes.
//   GET ?que=pedidos                 → pedidos abiertos + entregados/cancelados de los últimos 7 días, con ítems y notas
//   GET ?que=charlas&horas=24        → charlas de WhatsApp con movimiento en las últimas N horas (últimos 12 mensajes)
//   GET ?que=charla&telefono=549…    → una charla entera (últimos 60 mensajes)
//   GET ?que=pulso                   → solo las charlas que piden una mano YA (sin respuesta del bot, o «sí» + dirección sin pedido). Barato: si viene vacío, no hay nada que hacer.
//   GET ?que=tablero[&formato=texto] → todo de un vistazo: reparto de hoy y mañana (lleva, total, cobro, dirección, mapa,
//        link al pedido), correo abierto, charlas que esperan respuesta y ventas por cerrar con el monto que se le dijo
//   GET ?que=buscar&q=291|Silvio|3515320069 → ese pedido o cliente, con lo último que se le dijo en la charla
//   GET ?que=resumenes&horas=48      → una línea por charla: calor (caliente/tibio/frio/cliente), qué quiere y próximo paso
//   POST { accion: "notas", id, notas, nota? } → corrige las notas del pedido (qué se cobra, cambios acordados)
//   POST { accion: "item", id, producto, presentacion?, cantidad, precio, costo? } → suma al pedido un renglón sin código
//        (producto cotizado a mano). Solo pedidos sin pagar. Suma precio × cantidad al subtotal y al total.
//   POST { accion: "item", quitar: true, id, producto, cantidad } → saca ese renglón (no toca el total)
//   POST { accion: "total", id, total, nota } → corrige el total de un pedido sin pagar (la diferencia va como descuento o recargo).
//   POST { accion: "estado", id, estado, nota?, silencioso? } → cambia el estado de un pedido (mismo efecto que el panel:
//        ENVIADO avisa «ya está en el reparto de hoy, el repartidor te escribe» por WhatsApp; ENTREGADO = cobrado (registra el pago si faltaba) y manda gracias + referidos; silencioso = sin avisos)
import { NextResponse } from "next/server";
import { urlSitio } from "@/lib/sitio";
import type { EstadoPedido } from "@prisma/client";
import { esAdmin, esSesionAdmin } from "@/lib/admin-acceso";
import { cobroRequiereSesion } from "@/lib/cobro-permiso";
import { motivoRechazoKit, registroCambioEnvios } from "@/lib/acciones-agente";
import { prisma } from "@/lib/prisma";
import { aplicarEstadoPedido } from "@/lib/pedido-estado";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const n = (d: unknown) => Math.round(Number(d) || 0);

export async function GET(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const u = new URL(req.url).searchParams;
  const que = u.get("que");

  // 15/12 (Santiago: «algo te lo imprime en el fondo y vos lo puedas leer más rápido»): lectura en un paso.
  if (que === "tablero") {
    const { tablero, tableroTexto } = await import("@/lib/tablero-datos");
    const tb = await tablero();
    if (u.get("formato") === "texto") return new NextResponse(tableroTexto(tb), { headers: { "content-type": "text/plain; charset=utf-8" } });
    return NextResponse.json(tb);
  }
  if (que === "buscar") {
    const q = (u.get("q") ?? "").trim();
    if (q.length < 2) return NextResponse.json({ error: "Falta q (número de pedido, teléfono o nombre)" }, { status: 400 });
    const { buscar } = await import("@/lib/tablero-datos");
    return NextResponse.json(await buscar(q));
  }

  if (que === "resumenes") {
    const m = await import("@/lib/resumen-charlas");
    const horas = Math.min(168, Number(u.get("horas")) || 48);
    const resumenes = await m.resumenesCharlas(horas, 40, 12); // 12 nuevos por llamada: entra en el tiempo de la función; los demás salen de la caché
    return NextResponse.json({ resumenes, charlas: m.ultimaCuenta, fallo: m.ultimoFallo || undefined });
  }

  // 8/12: qué anuncio trajo ventas de verdad (no solo conversaciones). Por anuncio: charlas que llegaron y pedidos
  // (no cancelados) de esos teléfonos desde que tocaron el anuncio. ?dias=20
  if (que === "anuncios") {
    const dias = Math.min(90, Number(u.get("dias")) || 20);
    type Fila = { anuncio: string | null; titulo: string | null; charlas: bigint; pedidos: bigint; compradores: bigint; kits: bigint; plata: unknown };
    const filas: Fila[] = await prisma.$queryRaw<Fila[]>`
      WITH c AS (
        SELECT telefono, COALESCE("anuncioId", "primerAnuncioId") AS anuncio, "anuncioTitulo" AS titulo,
               COALESCE("anuncioFecha", creado) AS desde, right(regexp_replace(telefono, '\\D', '', 'g'), 10) AS t10
        FROM "WhatsappConversacion"
        WHERE COALESCE("anuncioFecha", creado) > now() - make_interval(days => ${dias})
          AND COALESCE("anuncioId", "primerAnuncioId") IS NOT NULL
      ), p AS (
        SELECT c.anuncio, o.id, o.total, c.telefono,
               EXISTS (SELECT 1 FROM "OrderItem" i WHERE i."orderId" = o.id AND i.producto ILIKE '%kit%') AS kit
        FROM c JOIN "Order" o ON right(regexp_replace(o.telefono, '\\D', '', 'g'), 10) = c.t10
          AND o."createdAt" >= c.desde - interval '1 hour' AND o.estado <> 'CANCELADO'
      )
      SELECT c.anuncio, max(c.titulo) AS titulo, count(DISTINCT c.telefono) AS charlas,
             (SELECT count(*) FROM p WHERE p.anuncio = c.anuncio) AS pedidos,
             (SELECT count(DISTINCT p.telefono) FROM p WHERE p.anuncio = c.anuncio) AS compradores,
             (SELECT count(*) FROM p WHERE p.anuncio = c.anuncio AND p.kit) AS kits,
             (SELECT COALESCE(sum(p.total), 0) FROM p WHERE p.anuncio = c.anuncio) AS plata
      FROM c GROUP BY c.anuncio ORDER BY charlas DESC`;
    return NextResponse.json({ dias, anuncios: filas.map((f: Fila) => ({ anuncio: f.anuncio, titulo: f.titulo, charlas: Number(f.charlas), pedidos: Number(f.pedidos), compradores: Number(f.compradores), kits: Number(f.kits), plata: n(f.plata) })) });
  }

  // 29/12 (Santiago: «ayer 13 ventas y hoy 4»): el embudo por día y por zona del teléfono, para saber si cayó el bot o
  // cayó la cantidad de gente de Córdoba. Solo cuenta, no trae datos de clientes. ?que=embudo&dias=30
  if (que === "embudo") {
    const dias = Math.min(90, Math.max(1, Number(u.get("dias")) || 14));
    type Emb = { dia: string; zona: string; anuncio: string | null; charlas: bigint; siguieron: bigint; pedidos: bigint; vivos: bigint; plata: unknown };
    const filas: Emb[] = await prisma.$queryRaw<Emb[]>`
      WITH c AS (
        SELECT telefono, COALESCE("anuncioId", "primerAnuncioId") AS anuncio, COALESCE("anuncioFecha", creado) AS desde,
               right(regexp_replace(telefono, '\\D', '', 'g'), 10) AS t10,
               CASE WHEN telefono ~ '^549(351|3541|3543|3547|3525)' THEN 'cordoba'
                    WHEN telefono ~ '^549(353|354|3521|3522|3524|3562|3563|3564|357|358|3382|3385|3387|3467|3468|3472)' THEN 'interior'
                    ELSE 'afuera' END AS zona
        FROM "WhatsappConversacion"
        WHERE COALESCE("anuncioFecha", creado) > now() - make_interval(days => ${dias}) AND "prospecto" IS NULL
      )
      SELECT to_char(c.desde - interval '3 hours', 'YYYY-MM-DD') AS dia, c.zona, c.anuncio, count(*) AS charlas,
             count(*) FILTER (WHERE (SELECT count(*) FROM "WhatsappMensaje" m WHERE m.telefono = c.telefono AND m.de = 'cliente' AND m.fecha >= c.desde - interval '2 minutes') > 1) AS siguieron,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o.telefono, '\\D', '', 'g'), 10) = c.t10 AND o."createdAt" >= c.desde - interval '1 hour')) AS pedidos,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o.telefono, '\\D', '', 'g'), 10) = c.t10 AND o."createdAt" >= c.desde - interval '1 hour' AND o.estado <> 'CANCELADO')) AS vivos,
             COALESCE(sum((SELECT sum(o.total) FROM "Order" o WHERE right(regexp_replace(o.telefono, '\\D', '', 'g'), 10) = c.t10 AND o."createdAt" >= c.desde - interval '1 hour' AND o.estado = 'ENTREGADO')), 0) AS plata
      FROM c GROUP BY 1, 2, 3 ORDER BY 1, 2`;
    const ventas = await prisma.$queryRaw<{ dia: string; estado: string; n: bigint; plata: unknown }[]>`
      SELECT to_char("createdAt" - interval '3 hours', 'YYYY-MM-DD') AS dia, estado::text AS estado, count(*) AS n, COALESCE(sum(total), 0) AS plata
      FROM "Order" WHERE "createdAt" > now() - make_interval(days => ${dias}) GROUP BY 1, 2 ORDER BY 1`;
    return NextResponse.json({
      dias,
      charlas: filas.map((f: Emb) => ({ dia: f.dia, zona: f.zona, anuncio: f.anuncio, charlas: Number(f.charlas), siguieron: Number(f.siguieron), pedidos: Number(f.pedidos), vivos: Number(f.vivos), plata: n(f.plata) })),
      pedidos: ventas.map((v: { dia: string; estado: string; n: bigint; plata: unknown }) => ({ dia: v.dia, estado: v.estado, n: Number(v.n), plata: n(v.plata) })),
    });
  }

  // 1/1/2027 (Santiago: «la tarea que le escribe a los que no compraron… que funcione de verdad»): a quién escribirle hoy,
  // con el texto ya armado, y cuánto rindieron los seguimientos. No manda nada. ?que=seguimientos&dias=20
  if (que === "seguimientos") {
    const { planSeguimiento } = await import("@/lib/seguimiento-ventas");
    const { PRECIO_CHAT } = await import("@/lib/precio-chat");
    const { esFeriadoGrande } = await import("@/lib/automaticos");
    const dias = Math.min(60, Math.max(1, Number(u.get("dias")) || 20));
    const total = (PRECIO_CHAT["trio-de-frutos-secos"] ?? 0) + 5000;
    const cs = await prisma.$queryRaw<{ telefono: string; nombre: string | null }[]>`
      SELECT c."telefono", c."nombre" FROM "WhatsappConversacion" c
      WHERE c."estado" = 'bot' AND NOT c."baja" AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$'
        AND c."ultimoMensaje" > now() - interval '30 hours'
        AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '\\D', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" <> 'CANCELADO')
        AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" <> 'cliente' AND m."texto" ILIKE '%te escribe Nico%' AND m."fecha" > now() - interval '30 days')`;
    const ms = cs.length
      ? await prisma.$queryRaw<{ telefono: string; de: string; texto: string; fecha: Date }[]>`
          SELECT "telefono", "de", "texto", "fecha" FROM "WhatsappMensaje"
          WHERE "telefono" = ANY(${cs.map((c: { telefono: string }) => c.telefono)}) AND "fecha" > now() - interval '5 days' ORDER BY "fecha" ASC`
      : [];
    const mandar: unknown[] = [];
    const afuera: Record<string, number> = {};
    const esperan: { telefono: string; nombre: string | null }[] = [];
    for (const c of cs) {
      const d = planSeguimiento({ ...c, mensajes: ms.filter((m: { telefono: string }) => m.telefono === c.telefono), total });
      if ("plan" in d) mandar.push({ telefono: c.telefono, nombre: c.nombre, ...d.plan });
      else {
        afuera[d.no] = (afuera[d.no] ?? 0) + 1;
        if (d.no === "espera respuesta nuestra") esperan.push(c);
      }
    }
    // Lo que ya salió: contestó en 24 h y pedido no cancelado en 72 h.
    const medicion = await prisma.$queryRaw<{ dia: string; tipo: string; enviados: bigint; contestaron: bigint; compraron: bigint }[]>`
      WITH s AS (
        SELECT DISTINCT ON (m."telefono") m."telefono", m."fecha", m."texto" FROM "WhatsappMensaje" m
        WHERE m."de" <> 'cliente' AND m."texto" ILIKE '%te escribe Nico%' AND m."texto" NOT LIKE '[%' AND m."fecha" > now() - make_interval(days => ${dias})
          AND (SELECT a."de" FROM "WhatsappMensaje" a WHERE a."telefono" = m."telefono" AND a."fecha" < m."fecha" ORDER BY a."fecha" DESC LIMIT 1) <> 'cliente'
        ORDER BY m."telefono", m."fecha"
      )
      SELECT to_char(s."fecha" - interval '3 hours', 'YYYY-MM-DD') AS dia,
             CASE WHEN s."texto" ILIKE '%Tríos quedan%' THEN '2 tríos' WHEN s."texto" ILIKE '%hoy a la tarde%' THEN 'hoy a la tarde'
                  WHEN s."texto" ILIKE '%y te confirmamos el día. Para dejártelo%' THEN 'falta-direccion' WHEN s."texto" ILIKE '%¿Dónde te lo llevamos?%' THEN 'falta-ciudad' ELSE 'otro' END AS tipo,
             count(*) AS enviados,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "WhatsappMensaje" r WHERE r."telefono" = s."telefono" AND r."de" = 'cliente' AND r."fecha" > s."fecha" AND r."fecha" < s."fecha" + interval '24 hours')) AS contestaron,
             count(*) FILTER (WHERE EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '\\D', '', 'g'), 10) = right(s."telefono", 10) AND o."estado" <> 'CANCELADO' AND o."createdAt" > s."fecha" AND o."createdAt" < s."fecha" + interval '72 hours')) AS compraron
      FROM s GROUP BY 1, 2 ORDER BY 1, 2`;
    type Med = (typeof medicion)[number];
    return NextResponse.json({
      feriado: esFeriadoGrande(Date.now()),
      mandar: esFeriadoGrande(Date.now()) ? [] : mandar.slice(0, 40),
      noVan: afuera,
      esperanRespuesta: esperan,
      medicion: medicion.map((m: Med) => ({ ...m, enviados: Number(m.enviados), contestaron: Number(m.contestaron), compraron: Number(m.compraron) })),
    });
  }

  if (que === "pedidos") {
    const hace7 = new Date(Date.now() - 7 * 86_400_000);
    // ?codigo=AS-00034 trae ese pedido aunque sea viejo (para recompras: ver la dirección de la vez pasada).
    const codigoId = Number((u.get("codigo") ?? "").replace(/\D/g, "")) || 0;
    const os = await prisma.order.findMany({
      where: codigoId ? { id: codigoId } : { OR: [{ estado: { notIn: ["ENTREGADO", "CANCELADO"] as EstadoPedido[] } }, { updatedAt: { gte: hace7 } }] },
      include: { items: true, eventos: { orderBy: { fecha: "desc" }, take: 5 } },
      // 22/11: con «asc» + take 100 quedaban afuera los más nuevos (AS-163 a 165 no aparecían). Los últimos 100, en orden.
      orderBy: { id: "desc" },
      take: 100,
    });
    os.reverse();
    return NextResponse.json({
      pedidos: os.map((o) => ({
        id: o.id,
        codigo: `AS-${String(o.id).padStart(5, "0")}`,
        // Página del pedido: ahí el cliente lo puede pagar con tarjeta por Mercado Pago (Angela, 23/11).
        link: `${urlSitio()}/pedido/${o.token}`,
        estado: o.estado,
        creado: o.createdAt,
        nombre: o.nombre,
        telefono: o.telefono,
        direccion: `${o.calle}, ${o.ciudad}`,
        ciudad: o.ciudad,
        notas: o.notas,
        medioPago: o.medioPago,
        pagado: !!o.pagadoAt,
        total: n(o.total),
        envio: { nombre: o.envioNombre, cobrado: n(o.envioCobrado) },
        origen: (o as unknown as { origen?: string | null }).origen ?? null,
        // 15/12: con el id del renglón se corrige por POST /api/admin/pedidos/corregir.
        items: o.items.map((i) => ({ id: i.id, codigo: i.codigo, producto: i.producto, presentacion: i.presentacion, cantidad: i.cantidad, precio: n(i.precioUnitario), combo: i.comboSlug })),
        eventos: o.eventos.map((e) => ({ fecha: e.fecha, estado: e.estado, nota: e.nota })),
      })),
    });
  }

  // Leads del Equipo de Agentes (Marcos): formulario de /agentes y charlas marcadas «sistema», con su etapa.
  if (que === "leads") {
    const filas = await prisma.$queryRaw<{ nombre: string; ok: boolean; detalle: string | null; fecha: Date }[]>`
      SELECT DISTINCT ON ("nombre") "nombre", "ok", "detalle", "fecha" FROM "CronCorrida" WHERE "nombre" LIKE 'lead-sistema-%' ORDER BY "nombre", "fecha" DESC`;
    const charlas = await prisma.$queryRaw<{ telefono: string; nombre: string | null; estado: string; anuncioTitulo: string | null; ultimoMensaje: Date; creado: Date }[]>`
      SELECT "telefono", "nombre", "estado", "anuncioTitulo", "ultimoMensaje", "creado" FROM "WhatsappConversacion" WHERE "prospecto" = 'sistema' ORDER BY "ultimoMensaje" DESC LIMIT 100`;
    return NextResponse.json({
      leads: filas.map((f) => ({ telefono: f.nombre.slice(13), fecha: f.fecha, ...(() => { try { return JSON.parse(f.detalle ?? "{}") as Record<string, unknown>; } catch { return {}; } })() })),
      charlas,
    });
  }

  if (que === "charlas") {
    const horas = Math.min(168, Math.max(1, Number(u.get("horas")) || 24));
    const desde = new Date(Date.now() - horas * 3_600_000);
    // Los robots de recompra/regalo llenaban las 80 filas y dejaban afuera charlas abiertas con intención (Nico, 16/11).
    const limite = Math.min(300, Math.max(1, Number(u.get("limite")) || 80));
    const cs = await prisma.$queryRaw<{ telefono: string; nombre: string | null; estado: string; anuncioTitulo: string | null; prospecto: string | null; negocio: string | null; pedido: string | null; baja: boolean; ultimoMensaje: Date }[]>`
      SELECT "telefono", "nombre", "estado", "anuncioTitulo", "prospecto", "negocio", "pedido", "baja", "ultimoMensaje" FROM "WhatsappConversacion"
      WHERE "ultimoMensaje" >= ${desde} AND NOT ("baja" AND "prospecto" IS NULL) ORDER BY "ultimoMensaje" DESC LIMIT ${limite}`;
    const ms = cs.length
      ? await prisma.$queryRaw<{ telefono: string; de: string; texto: string; fecha: Date }[]>`
          SELECT "telefono", "de", "texto", "fecha" FROM (
            SELECT "telefono", "de", "texto", "fecha", row_number() OVER (PARTITION BY "telefono" ORDER BY "fecha" DESC) AS r
            FROM "WhatsappMensaje" WHERE "telefono" = ANY(${cs.map((c) => c.telefono)})
          ) x WHERE r <= 12 ORDER BY "fecha" ASC`
      : [];
    const ultimoCliente = (t: string) => [...ms].reverse().find((m) => m.telefono === t && m.de === "cliente")?.fecha ?? null;
    return NextResponse.json({
      charlas: cs.map((c) => {
        const uc = ultimoCliente(c.telefono);
        return {
          ...c,
          ventana24hAbierta: !!uc && Date.now() - new Date(uc).getTime() < 23.5 * 3_600_000,
          mensajes: ms.filter((m) => m.telefono === c.telefono).map((m) => ({ de: m.de, texto: m.texto.slice(0, 600), fecha: m.fecha })),
        };
      }),
    });
  }

  if (que === "charla") {
    const tel = (u.get("telefono") ?? "").replace(/\D/g, "");
    if (!tel) return NextResponse.json({ error: "Falta telefono" }, { status: 400 });
    // limite: para leer una charla entera (Nancy 29/11: reclamo de un pedido de hace días).
    const lim = Math.min(Math.max(Number(u.get("limite")) || 60, 1), 500);
    const ms = await prisma.$queryRaw<{ de: string; texto: string; fecha: Date }[]>`
      SELECT "de", "texto", "fecha" FROM "WhatsappMensaje" WHERE "telefono" = ${tel} ORDER BY "fecha" DESC LIMIT ${lim}`;
    return NextResponse.json({ telefono: tel, mensajes: ms.reverse() });
  }

  // 6/12: a quién le sale hoy la vuelta por promesa de compra («cuando cobre», «te aviso el lunes»), sin mandar nada.
  // 8/12: cuánto gasta el bot en la API de Claude por día (dólares).
  if (que === "gasto-ia") {
    const { gastoPorDia, fallasRecientes } = await import("@/lib/ia-gasto");
    // 9/12: también cuántas veces el vendedor se rindió y por qué (las que terminan en «En un rato te escribimos»).
    return NextResponse.json({ dias: await gastoPorDia(Number(u.get("dias") ?? 7)), fallas: await fallasRecientes(Number(u.get("horas") ?? 24)) });
  }
  if (que === "vueltas") {
    const { correrVueltas } = await import("@/lib/promesa-compra");
    return NextResponse.json(await correrVueltas({ simular: true }));
  }
  if (que === "pulso") {
    const { accionables } = await import("@/lib/pulso-ventas");
    const desde = new Date(Date.now() - 3 * 3_600_000);
    const cs = await prisma.whatsappConversacion.findMany({
      where: { ultimoMensaje: { gte: desde }, baja: false, NOT: { telefono: { in: ["5493515642516", "5493516147881"] } } },
      select: { telefono: true, nombre: true, anuncioId: true, estado: true },
      take: 300,
    });
    const tels = cs.map((c) => c.telefono);
    const ms = tels.length
      ? await prisma.$queryRaw<{ telefono: string; de: string; texto: string; fecha: Date }[]>`
          SELECT "telefono", "de", "texto", "fecha" FROM (
            SELECT "telefono", "de", "texto", "fecha", row_number() OVER (PARTITION BY "telefono" ORDER BY "fecha" DESC) AS r
            FROM "WhatsappMensaje" WHERE "telefono" = ANY(${tels})
          ) x WHERE r <= 10 ORDER BY "fecha" ASC`
      : [];
    const abiertos = tels.length
      ? await prisma.order.findMany({ where: { telefono: { in: tels }, createdAt: { gte: new Date(Date.now() - 3 * 86_400_000) }, estado: { not: "CANCELADO" } }, select: { telefono: true } })
      : [];
    const charlas = cs.map((c) => ({ telefono: c.telefono, nombre: c.nombre, anuncio: !!c.anuncioId, mensajes: ms.filter((m) => m.telefono === c.telefono) }));
    const hora = Date.now() - 3_600_000;
    return NextResponse.json({
      charlasUltimaHora: charlas.filter((c) => c.mensajes.some((m) => m.de === "cliente" && new Date(m.fecha).getTime() > hora)).length,
      deAnuncioUltimaHora: charlas.filter((c) => c.anuncio && c.mensajes.some((m) => m.de === "cliente" && new Date(m.fecha).getTime() > hora)).length,
      accionables: accionables(charlas, new Set(abiertos.map((o) => o.telefono))),
    });
  }

  return NextResponse.json({ error: "que = tablero | buscar | pedidos | charlas | charla | pulso" }, { status: 400 });
}

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { accion?: string; id?: number; estado?: string; nota?: string; notas?: string; silencioso?: boolean; producto?: string; presentacion?: string; cantidad?: number; precio?: number; costo?: number; total?: number; quitar?: boolean };
  // 8/12: envíos de la zona propia (lo mismo que el panel → Configuración y Envíos), para que los agentes los cambien
  // cuando Santiago lo pide. { accion: "envios", carlosPaz?: 5000, cordoba?: 10900 }
  // 28/12: aviso al WhatsApp de Santiago (resumen del reparto, pedido nuevo, charla que el bot no entendió) y prueba de
  // que los avisos llegan: devuelve si salió y, si Meta lo rechazó, por qué. { accion: "aviso", asunto, texto }
  if (b.accion === "aviso") {
    const a = b as unknown as { asunto?: string; texto?: string };
    const texto = String(a.texto ?? "").trim().slice(0, 1500);
    if (!texto) return NextResponse.json({ error: "Falta el texto" }, { status: 400 });
    const { avisarSantiago, ultimoErrorAviso } = await import("@/lib/avisos");
    const ok = await avisarSantiago(String(a.asunto ?? "Aviso").slice(0, 80), texto, { mail: false });
    const { ultimoErrorAviso: error } = await import("@/lib/avisos");
    void ultimoErrorAviso;
    return NextResponse.json({ ok, error: ok ? undefined : error || "no salió" });
  }
  // 31/12 (Santiago): pasa la tabla guardada a la tarifa del código (MiCorreo) sin tocar la zona de reparto propio.
  if (b.accion === "tabla-correo") {
    const { TABLA_EJEMPLO, leerTabla } = await import("@/lib/envios/tabla");
    const f = await prisma.$queryRaw<{ tabla: unknown }[]>`SELECT "tablaEnvios" AS tabla FROM "Setting" WHERE "id" = 1`;
    const antes = f[0]?.tabla as { propiaPaga?: unknown } | null;
    const nueva = { ...TABLA_EJEMPLO, ...(antes?.propiaPaga ? { propiaPaga: antes.propiaPaga } : {}) };
    await prisma.$executeRaw`UPDATE "Setting" SET "tablaEnvios" = ${JSON.stringify(nueva)}::jsonb WHERE "id" = 1`;
    await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('cambio-envios', true, ${("tabla-correo · antes: " + JSON.stringify(antes)).slice(0, 4000)})`.catch(() => {});
    const d = await prisma.$queryRaw<{ tabla: unknown }[]>`SELECT "tablaEnvios" AS tabla FROM "Setting" WHERE "id" = 1`;
    return NextResponse.json({ ok: true, antes, despues: leerTabla(d[0]?.tabla) });
  }
  // 31/12 (Santiago: «preguntarle si van a estar, el reparto sale a la 1»): aviso que pide confirmar, también con la
  // charla cerrada (plantilla aprobada con hora). Uno por pedido y por día, solo pedidos abiertos.
  if (b.accion === "confirmar-reparto") {
    // Los avisos de reparto los manda solo Santiago con su sesión del panel, nunca un agente con la clave (AVISOS_SOLO_SANTIAGO).
    const { esSesionAdmin } = await import("@/lib/admin-acceso");
    if (!(await esSesionAdmin())) return NextResponse.json({ error: "Los avisos de reparto los manda Santiago con el botón del panel, no un agente." }, { status: 403 });
    const c = b as unknown as { id?: number; hora?: string; texto?: string };
    const hora = String(c.hora ?? "").trim();
    if (!Number.isInteger(c.id) || !/^\d{1,2}([:.]\d{2})?( h)?$/.test(hora)) return NextResponse.json({ error: "Faltan id u hora (ej. «13 h»)" }, { status: 400 });
    const p = await prisma.order.findUnique({ where: { id: c.id as number } });
    if (!p || p.estado === "ENTREGADO" || p.estado === "CANCELADO") return NextResponse.json({ error: "El pedido no existe o está cerrado" }, { status: 409 });
    const { telefonoWa } = await import("@/lib/telefono");
    const tel = telefonoWa(p.telefono);
    if (!tel) return NextResponse.json({ error: "Sin WhatsApp válido" }, { status: 409 });
    const ya = await prisma.orderEvent.findFirst({ where: { orderId: p.id, nota: { startsWith: "Se le pidió confirmar el reparto" }, fecha: { gte: new Date(Date.now() - 12 * 3_600_000) } } });
    if (ya) return NextResponse.json({ error: "Ya se le pidió hoy" }, { status: 409 });
    const { avisarReparto } = await import("@/lib/aviso-reparto");
    const pn = p.nombre.trim().split(/\s+/)[0] ?? "";
    const nombre = /^\p{L}{3,}$/u.test(pn) ? pn[0].toUpperCase() + pn.slice(1).toLowerCase() : "";
    const codigo = `AS-${String(p.id).padStart(5, "0")}`;
    const via = await avisarReparto(tel, nombre, codigo, hora, String(c.texto ?? "").trim() || `¡Hola${nombre ? ` ${nombre}` : ""}! Tu pedido ${codigo} sale en el reparto de hoy a las ${hora}. ¿Vas a estar para recibirlo? Nico, de Acopio`);
    if (via) await prisma.orderEvent.create({ data: { orderId: p.id, estado: p.estado, nota: `Se le pidió confirmar el reparto de las ${hora} (${via})` } }).catch(() => undefined);
    return NextResponse.json({ ok: Boolean(via), via }, { status: via ? 200 : 502 });
  }
  if (b.accion === "envios") {
    const e = b as unknown as { carlosPaz?: number; cordoba?: number };
    const cp = Number(e.carlosPaz), cba = Number(e.cordoba);
    const leerEnvios = async () => {
      const f = await prisma.$queryRaw<{ cp: unknown; tabla: unknown }[]>`SELECT "envioBajoMinimo" AS cp, "tablaEnvios" AS tabla FROM "Setting" WHERE "id" = 1`;
      const pp = (f[0]?.tabla as { propiaPaga?: { precio?: unknown } } | null)?.propiaPaga;
      return { carlosPaz: f[0]?.cp == null ? null : n(f[0].cp), cordoba: pp?.precio == null ? null : Number(pp.precio), fila: f[0] };
    };
    const antes = await leerEnvios();
    if (cp > 0 && cp < 20000) await prisma.$executeRaw`UPDATE "Setting" SET "envioBajoMinimo" = ${cp} WHERE "id" = 1`;
    if (cba > 0 && cba < 40000) await prisma.$executeRaw`UPDATE "Setting" SET "tablaEnvios" = jsonb_set("tablaEnvios"::jsonb, '{propiaPaga,precio}', to_jsonb(${cba}::int)) WHERE "id" = 1 AND "tablaEnvios"::jsonb ? 'propiaPaga'`;
    const despues = await leerEnvios();
    // 9/12 (Rodri): cada cambio de envío queda registrado (antes → después y quién), para verlo y volver atrás.
    const det = registroCambioEnvios(antes, despues, (await esSesionAdmin()) ? "santiago" : "agente");
    if (det) await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('cambio-envios', true, ${det})`.catch(() => {});
    const r = [despues.fila];
    return NextResponse.json({ ok: true, carlosPaz: n(r[0]?.cp), propiaPaga: (r[0]?.tabla as { propiaPaga?: unknown } | null)?.propiaPaga ?? null });
  }
  // Pedido cotizado a mano (Sara, 29/10: cacao Alzol y pasas rubias sin código): el panel quedaba $22.100 abajo.
  if (b.accion === "item" || b.accion === "total") {
    const id = Number(b.id);
    const o = id ? await prisma.order.findUnique({ where: { id } }) : null;
    if (!o) return NextResponse.json({ error: "No existe el pedido" }, { status: 404 });
    if (o.pagadoAt || o.estado === "CANCELADO" || o.estado === "ENTREGADO") return NextResponse.json({ error: "Solo se corrigen pedidos abiertos y sin pagar" }, { status: 400 });
    // { accion: "item", quitar: true, id, producto, cantidad } saca un renglón (el que coincide en producto y cantidad). El total se corrige aparte con accion total.
    if (b.accion === "item" && b.quitar) {
      const it = await prisma.orderItem.findFirst({ where: { orderId: id, producto: String(b.producto ?? ""), cantidad: Math.round(Number(b.cantidad) || 1) } });
      if (!it) return NextResponse.json({ error: "No hay un renglón así" }, { status: 404 });
      await prisma.$transaction([
        prisma.orderItem.delete({ where: { id: it.id } }),
        prisma.order.update({ where: { id }, data: { subtotal: { decrement: Number(it.precioUnitario) * it.cantidad } } }),
        prisma.orderEvent.create({ data: { orderId: id, estado: o.estado, nota: `Renglón quitado: ${it.cantidad}× ${it.producto}` } }),
      ]);
      return NextResponse.json({ ok: true });
    }
    if (b.accion === "item") {
      const cantidad = Math.max(1, Math.round(Number(b.cantidad) || 1));
      const precio = Math.round(Number(b.precio) || 0);
      if (!b.producto?.trim() || precio <= 0) return NextResponse.json({ error: "Faltan producto y precio" }, { status: 400 });
      const suma = precio * cantidad;
      await prisma.$transaction([
        prisma.orderItem.create({ data: { orderId: id, codigo: "MANUAL", producto: b.producto.trim().slice(0, 120), presentacion: (b.presentacion ?? "").slice(0, 60), cantidad, precioUnitario: precio, costoUnitario: Math.round(Number(b.costo) || 0) } }),
        prisma.order.update({ where: { id }, data: { subtotal: { increment: suma }, total: { increment: suma }, costoProductos: { increment: Math.round(Number(b.costo) || 0) * cantidad } } }),
        prisma.orderEvent.create({ data: { orderId: id, estado: o.estado, nota: `Agregado a mano: ${cantidad}× ${b.producto.trim()} $${suma.toLocaleString("es-AR")}` } }),
      ]);
      const n = await prisma.order.findUniqueOrThrow({ where: { id } });
      return NextResponse.json({ ok: true, total: Number(n.total) });
    }
    const total = Math.round(Number(b.total) || 0);
    if (total <= 0 || !b.nota?.trim()) return NextResponse.json({ error: "Faltan total y nota (por qué cambia)" }, { status: 400 });
    const dif = Number(o.total) - total;
    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { total, descuento: { increment: dif } } }),
      prisma.orderEvent.create({ data: { orderId: id, estado: o.estado, nota: `Total corregido de $${Math.round(Number(o.total)).toLocaleString("es-AR")} a $${total.toLocaleString("es-AR")}: ${b.nota.slice(0, 200)}` } }),
    ]);
    return NextResponse.json({ ok: true, total });
  }
  // Corregir las notas del pedido (lo que se cobra, cambios acordados): queda registrado en el historial.
  if (b.accion === "notas") {
    const id = Number(b.id);
    if (!id || typeof b.notas !== "string") return NextResponse.json({ error: "Faltan id y notas" }, { status: 400 });
    const o = await prisma.order.findUnique({ where: { id } });
    if (!o) return NextResponse.json({ error: "No existe el pedido" }, { status: 404 });
    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { notas: b.notas.slice(0, 1000) } }),
      prisma.orderEvent.create({ data: { orderId: id, estado: o.estado, nota: `Notas corregidas${b.nota ? `: ${b.nota.slice(0, 200)}` : ""}` } }),
    ]);
    return NextResponse.json({ ok: true });
  }
  // Kit Regalo que el bot no llegó a cargar (4/12: mandó la dirección dos veces y le volvimos a preguntar). Crea el
  // pedido como lo hace el chat y, con enviar: true, le manda el recibo y la confirmación por WhatsApp.
  // POST { accion: "kit", telefono, direccion, zona: "vcp" | "cba", caja?, lugar?, enviar? }
  if (b.accion === "kit") {
    const k = b as unknown as { telefono?: string; direccion?: string; zona?: string; caja?: boolean; lugar?: string; enviar?: boolean };
    const telefono = String(k.telefono ?? "").replace(/\D/g, "");
    const zona = k.zona === "cba" ? "cba" : k.zona === "vcp" ? "vcp" : null;
    if (!telefono || !k.direccion?.trim() || !zona) return NextResponse.json({ error: "Faltan telefono, direccion y zona (vcp | cba)" }, { status: 400 });
    const { crearPedidoKit, numeroPedido } = await import("@/lib/pedidos");
    const { planConfirmaKit } = await import("@/lib/kit-chat");
    const { guardarPedido } = await import("@/lib/whatsapp-memoria");
    const c = await prisma.$queryRaw<{ nombre: string | null }[]>`SELECT "nombre" FROM "WhatsappConversacion" WHERE "telefono" = ${telefono}`;
    // 9/12 (Rodri): solo para quien ya nos escribió; la clave de agentes no crea pedidos ni escribe a cualquier número.
    const rechazo = motivoRechazoKit({ telefono, charlaExiste: c.length > 0 });
    if (rechazo) return NextResponse.json({ error: rechazo }, { status: 404 });
    const nombre = c[0]?.nombre ?? null;
    const { pedido, repetido } = await crearPedidoKit({ telefono, nombre, direccion: k.direccion.trim(), zona, caja: !!k.caja, lugar: k.lugar });
    await guardarPedido(telefono, `orden:${pedido.id}`);
    if (k.enviar && !repetido) {
      const { responderWhatsapp } = await import("@/lib/atencion");
      const primer = (nombre ?? "").trim().split(/\s+/)[0];
      await responderWhatsapp(telefono, planConfirmaKit({ numero: numeroPedido(pedido.id), nombre: /^[\p{L}]{2,}$/u.test(primer) ? primer : null, direccion: pedido.calle, estado: { zona, caja: !!k.caja }, total: Number(pedido.total), envio: Number(pedido.envioCobrado) }));
    }
    return NextResponse.json({ ok: true, id: pedido.id, codigo: numeroPedido(pedido.id), total: Number(pedido.total), repetido });
  }
  if (b.accion !== "estado") return NextResponse.json({ error: "accion = estado | notas | item | total | kit" }, { status: 400 });
  const id = Number(b.id);
  if (!id || !b.estado) return NextResponse.json({ error: "Faltan id y estado" }, { status: 400 });
  const actual = await prisma.order.findUnique({ where: { id }, select: { pagadoAt: true } });
  if (!actual) return NextResponse.json({ error: "No existe ese pedido" }, { status: 404 });
  if (cobroRequiereSesion(b.estado, !!actual.pagadoAt) && !(await esSesionAdmin())) {
    return NextResponse.json({ error: "Pasar a Pagado o Entregado un pedido sin pago registra el cobro: eso lo hace solo Santiago (panel o su WhatsApp, «marcá pagado AS-…»). Avisale con el número de pedido." }, { status: 403 });
  }
  try {
    await aplicarEstadoPedido(id, b.estado as EstadoPedido, { nota: b.nota?.slice(0, 300) ?? null, silencioso: !!b.silencioso });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e instanceof Error ? e.message : e) }, { status: 400 });
  }
}
