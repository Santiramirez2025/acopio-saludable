import { prisma } from "@/lib/prisma";
// Una persona contesta por WhatsApp desde el panel, o le devuelve la charla al bot.
//
// La respuesta sale por la misma API que usa el bot. Si Meta la rechaza, lo más común es
// la ventana de 24 horas: pasado un día del último mensaje del cliente, solo se puede
// escribir con una plantilla aprobada. Ese error se devuelve tal cual para que se entienda.

import { esAdmin } from "@/lib/admin-acceso";
import { marcarSantiagoEscribe, santiagoLoAtiendeSinRespuesta } from "@/lib/automaticos";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { enviarPorCanal, responderWhatsapp, retomarCharla } from "@/lib/atencion";
import { planMenuSuper } from "@/lib/super-chat";
import { claveValida, ultimoErrorMeta } from "@/lib/meta-mensajes";
import { cambiarEstado, guardarPedido, marcarLeida, registrarSalida, ventanaAbierta } from "@/lib/whatsapp-memoria";
import { enviarMedia, enviarSaliente, subirMedia } from "@/lib/whatsapp-cloud";
import { marca } from "@/lib/whatsapp-media";
import { ID, ordenarParaVer, planVer, textoParaPanel, type Saliente } from "@/lib/whatsapp-interactivo";
import { combosTienda } from "@/lib/tienda";
import { pesos } from "@/lib/precios";
import { pedidoDePunto } from "@/lib/falta-direccion";
import { urlSitio } from "@/lib/sitio";
import { leerConfig } from "@/lib/config";
import { argumentoCombo } from "@/lib/combos-tema";
import { montoSinSigno } from "@/lib/monto-sin-signo";
import { cambioCaroSinDiferencia, NOTA_CAMBIO_CARO } from "@/lib/atencion-reglas";
import { agradecerConReferidos } from "@/lib/aviso-despacho";
import { decidirLoPidio, detalleLoPidio, hashTelefono, LO_PIDIO_TOPE_24H, motivoLoPidio } from "@/lib/lo-pidio";

// Solo a los agentes (curl con la clave): en el panel una persona escribe el texto tal cual.
function frenoMonto(req: Request, texto: string) {
  if (!req.headers.get("x-agente-clave")) return null;
  // 2/12 (Santiago, por Laura AS-205: 1 kg de pasas cambiado por 1 kg de nuez al mismo precio, «casi 3 veces más
  // caro… que no pase más»): un agente tampoco confirma un cambio caro en un combo sin cobrar la diferencia.
  if (cambioCaroSinDiferencia(texto)) {
    return NextResponse.json({ error: `No salió: ${NOTA_CAMBIO_CARO}` }, { status: 422 });
  }
  const m = montoSinSigno(texto);
  if (!m) return null;
  return NextResponse.json(
    {
      error: `No salió: «${m}» parece un precio sin el signo $. Si mandás el JSON entre comillas dobles, bash se come «$2…» (de «$24.000» queda «4.000»). Mandalo con -d '…' entre comillas simples o con --data @archivo.json, y revisá el monto.`,
    },
    { status: 422 },
  );
}

// 21/11 (Santiago: «le mandamos 200 mensajes encima justo cuando estoy llegando… no podemos cometer más esos
// errores»). Los AGENTES (curl con la clave) no mandan un mensaje si el último de la charla ya es nuestro y el
// cliente no contestó en las últimas 24 h: un mensaje por persona, y el siguiente recién cuando contesta.
// Excepción: corregir un error nuestro, con "forzar": true y un texto que pida disculpas.
async function frenoSeguidos(req: Request, telefono: string, texto: string, forzar: boolean) {
  if (!req.headers.get("x-agente-clave")) return null;
  if (forzar && /perd[oó]n|disculp/i.test(texto)) return null;
  // 24/11: Eduardo le pidió al cadete en la puerta «mandame la lista de precios». Lo que el cliente pidió en persona o
  // por otro canal no es un seguimiento: sale con el encabezado x-lo-pidio: "<quién y dónde lo pidió>" (10 letras o más).
  // 26/11 (Rodri): una vez por teléfono cada 24 h y con registro del motivo (ver lib/lo-pidio).
  const motivo = motivoLoPidio(req.headers.get("x-lo-pidio"));
  const { prisma } = await import("@/lib/prisma");
  if (motivo) {
    const h = hashTelefono(telefono);
    const usos = await prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n FROM "CronCorrida"
      WHERE "nombre" = 'lo-pidio' AND "detalle" LIKE ${h + "·%"} AND "fecha" > now() - interval '24 hours'
    `.catch(() => [{ n: BigInt(LO_PIDIO_TOPE_24H) }]);
    const error = decidirLoPidio(Number(usos[0]?.n ?? 0));
    if (error) return NextResponse.json({ error }, { status: 409 });
    await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('lo-pidio', true, ${detalleLoPidio(telefono, motivo)})`.catch(() => undefined);
    return null;
  }
  // Cuántos textos nuestros (sin contar fotos ni videos) hay desde el último mensaje del cliente, en las últimas 24 h.
  // Uno (la respuesta del bot) deja lugar a UN seguimiento de una persona; dos o más, se espera a que conteste.
  const filas = await prisma.$queryRaw<{ n: bigint }[]>`
    SELECT count(*) AS n FROM "WhatsappMensaje" m
    WHERE m."telefono" = ${telefono} AND m."de" <> 'cliente' AND m."fecha" > now() - interval '24 hours'
      AND m."texto" NOT LIKE '[Foto]%' AND m."texto" NOT LIKE '[Video]%'
      AND m."fecha" > coalesce((SELECT max(c."fecha") FROM "WhatsappMensaje" c WHERE c."telefono" = ${telefono} AND c."de" = 'cliente'), 'epoch')
  `.catch(() => [{ n: BigInt(0) }]);
  if (Number(filas[0]?.n ?? 0) < 2) return null;
  return NextResponse.json(
    { error: "No salió: ya le mandamos dos mensajes y el cliente no contestó. Un seguimiento por persona: esperá a que conteste. Solo para corregir un error nuestro: \"forzar\": true y un texto que pida disculpas." },
    { status: 409 },
  );
}

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  // Un archivo (foto o documento) llega como multipart: se sube a Meta y se manda con el texto como pie.
  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) return responderConArchivo(req);
  let cuerpo: { telefono?: unknown; texto?: unknown; accion?: unknown; pedido?: unknown; zonas?: unknown; combos?: unknown; silencioso?: unknown; forzar?: unknown };
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const telefono = typeof cuerpo.telefono === "string" ? (claveValida(cuerpo.telefono) ?? "") : "";
  if (!telefono) return NextResponse.json({ error: "Falta el teléfono" }, { status: 400 });

  // 23/11 (Santiago): «el cliente que se queja no lo queremos». Bloquear = no se le escribe más: el bot se calla,
  // no entra en promos ni seguimientos, y los agentes dejan de verla. No borra pedidos (son la contabilidad).
  if (cuerpo.accion === "bloquear") {
    await prisma.$executeRaw`UPDATE "WhatsappConversacion" SET "baja" = true, "estado" = 'persona', "noLeidos" = 0 WHERE "telefono" = ${telefono}`;
    return NextResponse.json({ ok: true, bloqueado: telefono });
  }
  // 22/12 (Santiago): poder deshacer un bloqueo. Vuelve a quedar en manos de una persona (el bot no le escribe solo).
  if (cuerpo.accion === "desbloquear") {
    await prisma.$executeRaw`UPDATE "WhatsappConversacion" SET "baja" = false, "estado" = 'persona' WHERE "telefono" = ${telefono}`;
    return NextResponse.json({ ok: true, desbloqueado: telefono });
  }
  {
    const b = await prisma.$queryRaw<{ n: number }[]>`SELECT 1 AS n FROM "WhatsappConversacion" WHERE "telefono" = ${telefono} AND "baja" = true AND "prospecto" IS NULL`;
    if (b.length && cuerpo.accion !== "leida") return NextResponse.json({ error: "Cliente bloqueado: no se le escribe" }, { status: 409 });
  }

  if (cuerpo.accion === "leida") {
    await marcarLeida(telefono);
    return NextResponse.json({ ok: true });
  }

  // Devolvérsela al vendedor: si el cliente quedó esperando, el vendedor le contesta ya.
  if (cuerpo.accion === "bot") {
    // silencioso: vuelve al vendedor sin contestar el último mensaje (un «gracias» o un emoji no se responde).
    if (cuerpo.silencioso === true) {
      await cambiarEstado(telefono, "bot");
      return NextResponse.json({ ok: true, estado: "bot", contesto: false });
    }
    const contesto = await retomarCharla(telefono).catch((e) => {
      console.error("retomar charla falló", e);
      return false;
    });
    return NextResponse.json({ ok: true, estado: "bot", contesto });
  }
  if (cuerpo.accion === "persona") {
    await cambiarEstado(telefono, cuerpo.accion);
    if (cuerpo.accion === "persona") await marcarLeida(telefono);
    return NextResponse.json({ ok: true, estado: cuerpo.accion });
  }

  // 15/12 (Santiago: «Lo que ya entregamos hoy, mandáselo»): el gracias del súper, con su botón, a un pedido entregado
  // y cobrado en las últimas 2 h (las mismas reglas que al marcarlo entregado). El teléfono tiene que ser el del pedido.
  if (cuerpo.accion === "gracias") {
    const id = Number(cuerpo.pedido);
    const o = Number.isInteger(id) && id > 0 ? await prisma.order.findUnique({ where: { id } }) : null;
    if (!o) return NextResponse.json({ error: "No existe ese pedido" }, { status: 404 });
    if (o.telefono.replace(/\D/g, "").slice(-10) !== telefono.replace(/\D/g, "").slice(-10))
      return NextResponse.json({ error: "El teléfono no es el del pedido" }, { status: 400 });
    const salio = await agradecerConReferidos(o).catch(() => false);
    return salio ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "No salió: el pedido no está entregado y cobrado en las últimas 2 h, o la charla ya no deja escribir." }, { status: 409 });
  }

  // 15/12 (Olga 283: tocó «Ver las góndolas» y no le salió nada): le manda las góndolas del súper a quien las pidió
  // y la charla queda con el bot, que contesta los toques. Solo con la ventana de 24 h abierta.
  if (cuerpo.accion === "super") {
    if (!(await ventanaAbierta(telefono).catch(() => false))) return NextResponse.json({ error: "No salió: la charla ya no deja escribir (pasaron 24 h)." }, { status: 409 });
    const conv = await prisma.$queryRaw<{ nombre: string | null }[]>`SELECT "nombre" FROM "WhatsappConversacion" WHERE "telefono" = ${telefono}`;
    await cambiarEstado(telefono, "bot");
    await responderWhatsapp(telefono, planMenuSuper(conv[0]?.nombre?.trim().split(/\s+/)[0] ?? null));
    return NextResponse.json({ ok: true, estado: "bot" });
  }

  // 29/12: el botón «Enviar ubicación» de WhatsApp para un pedido ya hecho. Vale el freno de mensajes seguidos.
  if (cuerpo.accion === "ubicacion") {
    const cuerpoUbic = typeof cuerpo.texto === "string" && cuerpo.texto.trim() ? cuerpo.texto.trim().slice(0, 900) : null;
    const frenoU = await frenoSeguidos(req, telefono, cuerpoUbic ?? "", cuerpo.forzar === true);
    if (frenoU) return frenoU;
    if (!(await ventanaAbierta(telefono).catch(() => false))) return NextResponse.json({ error: "La charla ya no deja escribir (pasaron 24 h)." }, { status: 409 });
    const base = pedidoDePunto() as Extract<Saliente, { tipo: "ubicacion" }>;
    const m: Saliente = { ...base, cuerpo: cuerpoUbic ? `${cuerpoUbic}\n\n${base.cuerpo}` : base.cuerpo };
    if (!(await enviarSaliente(telefono, m))) return NextResponse.json({ error: "Meta rechazó el envío" }, { status: 502 });
    await registrarSalida(telefono, "bot", textoParaPanel(m));
    return NextResponse.json({ ok: true });
  }

  const texto = typeof cuerpo.texto === "string" ? cuerpo.texto.trim().slice(0, 4000) : "";
  if (!texto) return NextResponse.json({ error: "Mensaje vacío" }, { status: 400 });
  const freno = frenoMonto(req, texto) ?? (await frenoSeguidos(req, telefono, texto, cuerpo.forzar === true));
  if (freno) return freno;
  // 14/12 (Gloria, Argüello: canceló porque le llegaron muchos mensajes mientras Santiago le escribía): si Santiago le
  // escribió a mano en las últimas 12 h, ningún agente le escribe encima. Lo que manda Santiago deja la marca.
  if (req.headers.get("x-agente-clave") && !(await getServerSession(authOptions)) && (await santiagoLoAtiendeSinRespuesta(telefono))) {
    return NextResponse.json({ error: "No salió: Santiago está atendiendo esta charla (le escribió en las últimas 12 h y el cliente no contestó)." }, { status: 409 });
  }

  // Seguimiento: lo manda el vendedor (la charla sigue en sus manos), con los botones de zona si
  // se pide, y deja guardado el pedido para que al tocar la zona salga el envío y los botones de pago.
  if (cuerpo.accion === "seguimiento") {
    if (typeof cuerpo.pedido === "string" && cuerpo.pedido.startsWith("/carrito?p=")) await guardarPedido(telefono, cuerpo.pedido.slice(0, 300));
    const m: Saliente = cuerpo.zonas
      ? {
          tipo: "botones",
          cuerpo: texto.slice(0, 1024),
          botones: [
            { id: `${ID.zona}Carlos Paz`, titulo: "Carlos Paz y zona" },
            { id: `${ID.zona}Córdoba Capital`, titulo: "Córdoba Capital" },
            { id: `${ID.opcion}Otra ciudad`, titulo: "Otra ciudad" },
          ],
        }
      : { tipo: "texto", texto };
    // Con combos: true, después del texto va la lista de combos y el botón a la tienda.
    const cfgArg = await leerConfig();
    const extra: Saliente[] = cuerpo.combos
      ? planVer(
          ordenarParaVer((await combosTienda({ activo: true, tipo: "COMBO" })).filter((x) => x.disponible))
            .map((x) => ({ slug: x.slug, nombre: x.nombre, precio: pesos(Math.round(x.precio)), argumento: argumentoCombo(x, cfgArg.descuentoTransferenciaPct, pesos).corto })),
          `${urlSitio()}/combos`,
        )
      : [];
    for (const [i, msg] of [m, ...extra].entries()) {
      const ok = await enviarSaliente(telefono, msg);
      if (!ok) return NextResponse.json({ error: "Meta rechazó el envío (¿pasaron más de 24 horas?)", enviados: i }, { status: 502 });
      await registrarSalida(telefono, "bot", textoParaPanel(msg));
    }
    return NextResponse.json({ ok: true });
  }

  // Fuera de las 24 horas Meta acepta el texto pero no lo entrega: se avisa en vez de perderlo callado.
  if (/^\d+$/.test(telefono) && !(await ventanaAbierta(telefono).catch(() => true))) {
    return NextResponse.json({ error: "Pasaron más de 24 horas desde su último mensaje: WhatsApp no entrega texto libre. Hace falta una plantilla." }, { status: 409 });
  }
  // Contestar a mano (Santiago desde el panel) toma la charla: el bot no se mete hasta que se la devuelvan.
  // Un agente que escribe (Nico, Caro…) NO la toma: si el cliente contesta, el vendedor sigue y cierra la venta
  // (el 26/10 Nico escribió a «Hola» de Zapala y la charla quedó muda cuando el cliente respondió).
  const esSantiago = Boolean(await getServerSession(authOptions));
  if (esSantiago && cuerpo.accion !== "agente") await marcarSantiagoEscribe(telefono).catch(() => undefined);
  if ((esSantiago && cuerpo.accion !== "agente") || cuerpo.accion === "tomar") await cambiarEstado(telefono, "persona");
  // Un agente que le arma un pedido deja el carrito guardado: el vendedor sigue con ese, no con otro.
  if (typeof cuerpo.pedido === "string" && cuerpo.pedido.startsWith("/carrito?p=")) await guardarPedido(telefono, cuerpo.pedido.slice(0, 300));
  const enviado = await enviarPorCanal(telefono, texto);
  if (!enviado) {
    return NextResponse.json(
      { error: "Meta rechazó el envío. Si pasaron más de 24 horas del último mensaje del cliente, hace falta una plantilla aprobada (en Messenger e Instagram, no se puede contestar hasta que vuelva a escribir).", detalle: ultimoErrorMeta || undefined },
      { status: 502 },
    );
  }
  await registrarSalida(telefono, "persona", texto);
  return NextResponse.json({ ok: true });
}

const TOPE_ARCHIVO = 15 * 1024 * 1024;
const IMAGENES = new Set(["image/jpeg", "image/png"]);
const DOCUMENTOS = new Set(["application/pdf", "image/webp", "text/plain", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);

/** Foto o archivo desde el panel: solo WhatsApp y con la ventana de 24 h abierta. */
async function responderConArchivo(req: Request) {
  const fd = await req.formData().catch(() => null);
  if (!fd) return NextResponse.json({ error: "Formulario inválido" }, { status: 400 });
  const telefono = claveValida(String(fd.get("telefono") ?? "")) ?? "";
  const archivo = fd.get("archivo");
  const caption = String(fd.get("texto") ?? "").trim().slice(0, 1024);
  const freno = frenoMonto(req, caption);
  if (freno) return freno;
  if (!telefono || !/^\d+$/.test(telefono)) return NextResponse.json({ error: "Los archivos solo se mandan por WhatsApp" }, { status: 400 });
  if (!(archivo instanceof File) || !archivo.size) return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  if (archivo.size > TOPE_ARCHIVO) return NextResponse.json({ error: "El archivo pesa más de 15 MB" }, { status: 400 });
  const mime = archivo.type || "application/octet-stream";
  // 10/12: también video MP4 (ej. la balanza probada para Roberto). Ojo: Vercel corta el cuerpo en ~4,5 MB.
  const tipo = IMAGENES.has(mime) ? "image" : mime === "video/mp4" ? "video" : DOCUMENTOS.has(mime) ? "document" : null;
  if (!tipo) return NextResponse.json({ error: "Formato no admitido: mandá JPG, PNG, MP4 o PDF" }, { status: 400 });
  if (!(await ventanaAbierta(telefono).catch(() => true))) {
    return NextResponse.json({ error: "Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja mandar archivos. Hace falta una plantilla." }, { status: 409 });
  }
  const deSantiago = Boolean(await getServerSession(authOptions));
  if (req.headers.get("x-agente-clave") && !deSantiago && (await santiagoLoAtiendeSinRespuesta(telefono))) {
    return NextResponse.json({ error: "No salió: Santiago está atendiendo esta charla (le escribió en las últimas 12 h y el cliente no contestó)." }, { status: 409 });
  }
  if (deSantiago) await marcarSantiagoEscribe(telefono).catch(() => undefined);
  const mediaId = await subirMedia(await archivo.arrayBuffer(), mime, archivo.name || "archivo");
  if (!mediaId) return NextResponse.json({ error: "Meta no aceptó el archivo" }, { status: 502 });
  await cambiarEstado(telefono, "persona");
  const enviado = await enviarMedia(telefono, tipo, mediaId, caption, archivo.name);
  if (!enviado) return NextResponse.json({ error: "Meta rechazó el envío del archivo" }, { status: 502 });
  await registrarSalida(telefono, "persona", `${marca(tipo, mediaId)} ${caption || (tipo === "document" ? archivo.name : "")}`.trim());
  return NextResponse.json({ ok: true });
}
