import { linkWaListo, plantillasWa } from "./wa-listo";
// Datos del tablero de lectura rápida (15/12, Santiago). Solo lectura: no cambia pedidos ni le escribe a nadie.
// Una consulta trae el reparto de hoy y mañana, los envíos por correo abiertos, lo que falta cobrar y las charlas
// que esperan algo; otra busca un pedido o un cliente por número, teléfono o nombre, con lo último que se le dijo.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { urlSitio } from "@/lib/sitio";
import { linkVerEnMapa, ubicacionExacta } from "@/lib/mapa";
import { diaAR, diaDeHorario, grupoReparto, enQueEsta, esPreguntaDeCierre, fechaAR, leerNotas, lineaTexto, recortar, textoLleva, ultimoMontoDicho, type LineaPedido } from "@/lib/tablero";

const n = (d: unknown) => Math.round(Number(d) || 0);
const fin10 = (t: string) => t.replace(/\D/g, "").slice(-10);

type OrdenConItems = Awaited<ReturnType<typeof ordenes>>[number];

function ordenes(where: Prisma.OrderWhereInput) {
  return prisma.order.findMany({ where, include: { items: { orderBy: { id: "asc" } } }, orderBy: { id: "asc" }, take: 200 });
}

function linea(o: OrdenConItems, hoy: string): LineaPedido {
  const notas = leerNotas(o.notas);
  return {
    numero: o.id,
    cliente: o.nombre,
    dia: diaDeHorario(notas.horario, hoy),
    horario: notas.horario,
    lleva: textoLleva(o.items),
    total: n(o.total),
    envio: n(o.envioCobrado),
    cobro: o.pagadoAt ? "ya pagó" : o.medioPago === "AL_RECIBIR" ? "al recibir" : "espera transferencia",
    direccion: [o.calle, o.ciudad].filter(Boolean).join(", "),
    mapa: linkVerEnMapa(o.calle, o.ciudad, o.provincia, o.cp, o.ubicacion),
    puntoExacto: ubicacionExacta(o.calle, o.ubicacion),
    panel: `${urlSitio()}/admin/pedidos/${o.id}`,
    whatsapp: linkWaListo(o.telefono, plantillasWa({ nombre: o.nombre, total: n(o.total), pagado: !!o.pagadoAt, alRecibir: o.medioPago === "AL_RECIBIR" })[0].texto),
    nota: [notas.referencia, ...notas.resto].filter(Boolean).join(" · "),
  };
}

async function ultimosMensajes(tels: string[], cuantos: number) {
  if (!tels.length) return [] as { telefono: string; de: string; texto: string; fecha: Date }[];
  return prisma.$queryRaw<{ telefono: string; de: string; texto: string; fecha: Date }[]>`
    SELECT "telefono", "de", "texto", "fecha" FROM (
      SELECT "telefono", "de", "texto", "fecha", row_number() OVER (PARTITION BY "telefono" ORDER BY "fecha" DESC) AS r
      FROM "WhatsappMensaje" WHERE "telefono" = ANY(${tels})
    ) x WHERE r <= ${cuantos} ORDER BY "fecha" ASC`;
}

export async function tablero(ahora = new Date()) {
  const hoy = diaAR(ahora);
  const manana = diaAR(ahora, 1);
  const hace10 = new Date(ahora.getTime() - 10 * 86_400_000);
  // Mismo criterio que la hoja de Reparto del panel, para que lo que se lee acá sea lo mismo que ve Santiago.
  const reparto = await ordenes({
    envioOrigen: "propia",
    OR: [
      { estado: { in: ["PAGADO", "EN_COMPRA", "PREPARADO", "ENVIADO"] }, createdAt: { gte: hace10 } },
      { estado: "PENDIENTE_PAGO", medioPago: "AL_RECIBIR", createdAt: { gte: hace10 } },
      { estado: "PENDIENTE_PAGO", medioPago: "TRANSFERENCIA", createdAt: { gte: new Date(ahora.getTime() - 4 * 86_400_000) } },
    ],
  });
  const correo = await ordenes({ envioOrigen: { not: "propia" }, estado: { notIn: ["ENTREGADO", "CANCELADO"] }, createdAt: { gte: hace10 } });
  const lr = reparto.map((o) => linea(o, hoy));
  const notasDe = new Map(reparto.map((o) => [o.id, o.notas ?? ""]));
  const grupo = (l: LineaPedido) => grupoReparto(l.horario, ahora, notasDe.get(l.numero));
  const deHoy = lr.filter((l) => grupo(l) === "hoy");
  const deManana = lr.filter((l) => grupo(l) === "manana");
  const otrosDias = lr.filter((l) => grupo(l) === "otro");
  // Sin día en el horario: en la hoja de Reparto salen en todas las listas; acá aparte, para no sumarlos a hoy.
  const sinDia = lr.filter((l) => grupo(l) === "sin-dia");
  const lc = correo.map((o) => linea(o, hoy));
  const aCobrar = (ls: LineaPedido[]) => ls.filter((l) => l.cobro !== "ya pagó").reduce((s, l) => s + l.total, 0);

  // Charlas de las últimas 24 h con un mensaje del cliente, sin baja y sin pedido abierto.
  const desde = new Date(ahora.getTime() - 24 * 3_600_000);
  const cs = await prisma.whatsappConversacion.findMany({
    where: { ultimoMensaje: { gte: desde }, baja: false },
    select: { telefono: true, nombre: true, estado: true, pedido: true },
    orderBy: { ultimoMensaje: "desc" },
    take: 300,
  });
  const ms = await ultimosMensajes(cs.map((c) => c.telefono), 12);
  const conPedido = new Set([...reparto, ...correo].map((o) => fin10(o.telefono)));
  const charlas = cs
    .map((c) => {
      const mios = ms.filter((m) => m.telefono === c.telefono);
      const ult = mios[mios.length - 1];
      if (!ult || !mios.some((m) => m.de === "cliente" && m.fecha >= desde) || conPedido.has(fin10(c.telefono))) return null;
      const esta = enQueEsta(mios);
      const ultimoNuestro = [...mios].reverse().find((m) => m.de !== "cliente");
      const tipo = esta === "espera-nosotros" ? "espera-nosotros" : ultimoNuestro && esPreguntaDeCierre(ultimoNuestro.texto) ? "por-cerrar" : null;
      if (!tipo) return null;
      const monto = ultimoMontoDicho(mios);
      return {
        tipo,
        cliente: c.nombre ?? `…${c.telefono.slice(-4)}`,
        telefono: c.telefono,
        atiende: c.estado,
        desde: fechaAR(ult.fecha),
        ultimo: `${ult.de === "cliente" ? "cliente" : "nosotros"}: ${recortar(ult.texto, 200)}`,
        montoDicho: monto?.texto ?? null,
        charla: `${urlSitio()}/admin/whatsapp?c=${c.telefono}`,
      };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  return {
    generado: fechaAR(ahora),
    hoy,
    manana,
    reparto: {
      hoy: { pedidos: deHoy, aCobrar: aCobrar(deHoy) },
      manana: { pedidos: deManana, aCobrar: aCobrar(deManana) },
      otrosDias,
      sinDia,
    },
    correo: { pedidos: lc, esperanTransferencia: lc.filter((l) => l.cobro === "espera transferencia").length },
    charlas: {
      esperanNosotros: charlas.filter((c) => c.tipo === "espera-nosotros"),
      porCerrar: charlas.filter((c) => c.tipo === "por-cerrar"),
    },
  };
}

/** Busca por número de pedido (291 o AS-00291), teléfono (6 dígitos o más) o nombre. Trae lo último que se le dijo. */
export async function buscar(q: string) {
  const t = q.trim();
  const digitos = t.replace(/\D/g, "");
  const porNumero = /^(as-?0*)?\d{1,5}$/i.test(t) ? Number(digitos) : 0;
  const os = await prisma.order.findMany({
    where: porNumero
      ? { id: porNumero }
      : digitos.length >= 6
        ? { telefono: { contains: digitos.slice(-8) } }
        : { nombre: { contains: t, mode: "insensitive" } },
    include: { items: { orderBy: { id: "asc" } } },
    orderBy: { id: "desc" },
    take: 8,
  });
  const tels = digitos.length >= 6 && !porNumero ? [digitos] : [];
  const conv = await prisma.whatsappConversacion.findMany({
    where: os.length ? { OR: os.map((o) => ({ telefono: { endsWith: fin10(o.telefono) } })) } : tels.length ? { telefono: { endsWith: digitos.slice(-10) } } : { nombre: { contains: t, mode: "insensitive" } },
    select: { telefono: true, nombre: true, estado: true, baja: true },
    take: 8,
  });
  const ms = await ultimosMensajes(conv.map((c) => c.telefono), 40);
  const hoy = diaAR(new Date());
  return {
    pedidos: os.map((o) => ({ ...linea(o, hoy), estado: o.estado, creado: fechaAR(o.createdAt) })),
    charlas: conv.map((c) => {
      const mios = ms.filter((m) => m.telefono === c.telefono);
      return {
        cliente: c.nombre,
        telefono: c.telefono,
        atiende: c.estado,
        baja: c.baja,
        montoDicho: ultimoMontoDicho(mios),
        ultimos: mios.slice(-8).map((m) => `${fechaAR(m.fecha)} ${m.de}: ${recortar(m.texto, 220)}`),
        charla: `${urlSitio()}/admin/whatsapp?c=${c.telefono}`,
      };
    }),
  };
}

/** El tablero como texto plano, una línea por cosa: para leerlo de un vistazo. */
export function tableroTexto(tb: Awaited<ReturnType<typeof tablero>>): string {
  const plata = (v: number) => `$${v.toLocaleString("es-AR")}`;
  const bloque = (titulo: string, ls: LineaPedido[]) => [titulo, ...ls.map((l) => `- ${lineaTexto(l)}`), ""];
  return [
    `Acopio · ${tb.generado} · hoy ${tb.hoy}`,
    "",
    ...bloque(`REPARTO HOY (${tb.reparto.hoy.pedidos.length}, a cobrar ${plata(tb.reparto.hoy.aCobrar)})`, tb.reparto.hoy.pedidos),
    ...bloque(`REPARTO MAÑANA ${tb.manana} (${tb.reparto.manana.pedidos.length}, a cobrar ${plata(tb.reparto.manana.aCobrar)})`, tb.reparto.manana.pedidos),
    ...(tb.reparto.otrosDias.length ? bloque("OTROS DÍAS", tb.reparto.otrosDias) : []),
    ...(tb.reparto.sinDia.length ? bloque("SIN DÍA EN LA NOTA (revisar en la charla)", tb.reparto.sinDia) : []),
    ...bloque(`CORREO ABIERTO (${tb.correo.pedidos.length})`, tb.correo.pedidos),
    `CHARLAS QUE ESPERAN NUESTRA RESPUESTA (${tb.charlas.esperanNosotros.length})`,
    ...tb.charlas.esperanNosotros.map((c) => `- ${c.cliente} · ${c.desde} · ${c.ultimo}`),
    "",
    `POR CERRAR: ESPERAN UN SÍ DEL CLIENTE (${tb.charlas.porCerrar.length})`,
    ...tb.charlas.porCerrar.map((c) => `- ${c.cliente} · ${c.desde} · ${c.montoDicho ?? c.ultimo}`),
  ].join("\n");
}
