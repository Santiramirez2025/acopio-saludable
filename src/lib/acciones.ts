"use server";

import { enviarComprobante } from "./comprobante-envio";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import { requireAdmin } from "./auth";
import { calcularCombo, descuentoMaximo, margenPct } from "./precios";
import { leerItemsCombo, slugDesdeNombre } from "./combos";
import type { EstadoPedido } from "@prisma/client";
import { agradecerConReferidos, avisarDespachoWhatsapp } from "./aviso-despacho";
import { aplicarEstadoPedido } from "./pedido-estado";
import { corregirPedido } from "./corregir-pedido-db";
import { ESTADOS, avisarDespachado, confirmarPago, registrarCobroAlRecibir, registrarPago, marcarComprados, reemplazarProducto } from "./pedidos";
import { ZONAS, normalizarCp, validarListaCp } from "./envios/geo";
import { generarTokenSync, registrarSync, resolverPendientes, textoResumen } from "./sync";
import { codigoMarcador } from "./marcador";
import { urlSitio } from "./sitio";
import { NICHO_IDS, OBJETIVO_IDS } from "./taxonomia";
import { MOTIVO_SIN_STOCK_A_MANO, motivoAlGuardarVisible } from "./sin-stock-a-mano";
import { aplicarFotos, importarCatalogo, leerCatalogoCsv } from "./catalogo";
import { leerJsonFotos } from "./fotos";
import { leerDiasCorte } from "./corte";

function numero(
  fd: FormData,
  campo: string,
  opciones: { min?: number; max?: number } = {},
): number {
  const crudo = String(fd.get(campo) ?? "")
    .trim()
    .replace(",", ".");
  const n = Number(crudo);
  if (crudo === "" || !Number.isFinite(n))
    throw new Error(`"${campo}" debe ser un número`);
  if (opciones.min !== undefined && n < opciones.min)
    throw new Error(`"${campo}" no puede ser menor a ${opciones.min}`);
  if (opciones.max !== undefined && n > opciones.max)
    throw new Error(`"${campo}" no puede ser mayor a ${opciones.max}`);
  return n;
}

function mensaje(e: unknown): string {
  return e instanceof Error ? e.message : "No se pudo guardar";
}

function textoONull(fd: FormData, campo: string): string | null {
  const v = String(fd.get(campo) ?? "").trim();
  return v === "" ? null : v;
}

function emailONull(v: string | null): string | null {
  if (v === null) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) throw new Error("El email de contacto no es válido");
  return v.toLowerCase();
}

function urlFoto(valor: string | null): string | null {
  if (!valor) return null;
  // Imágenes propias del sitio (public/img): ruta local, sin dominio.
  if (/^\/img\/[\w\-./]+\.(webp|png|jpe?g|avif)$/i.test(valor) && !valor.includes("..")) return valor;
  let u: URL;
  try {
    u = new URL(valor);
  } catch {
    throw new Error("La foto debe ser una URL completa (https://…)");
  }
  if (u.protocol !== "https:")
    throw new Error("La foto debe ser una URL https");
  return u.toString();
}

export async function alternarProducto(fd: FormData) {
  await requireAdmin();
  const codigo = String(fd.get("codigo"));
  const campo = String(fd.get("campo"));
  if (campo !== "visible" && campo !== "gancho")
    throw new Error("Campo no permitido");
  const p = await prisma.product.findUniqueOrThrow({ where: { codigo } });
  await prisma.product.update({
    where: { codigo },
    data:
      campo === "visible"
        ? {
            visible: !p.visible,
            ocultoMotivo: p.visible ? "Oculto a mano" : null,
          }
        : { gancho: !p.gancho },
  });
  revalidatePath("/", "layout");
}

export async function guardarProducto(fd: FormData) {
  await requireAdmin();
  const codigo = String(fd.get("codigo")); // texto, sin convertir
  const previo = await prisma.product.findUniqueOrThrow({ where: { codigo } });
  const ruta = `/admin/productos/${encodeURIComponent(codigo)}`;
  let destino = `${ruta}?ok=1`;
  try {
    const costo = numero(fd, "costo", { min: 0 });
    const precioPublico = numero(fd, "precioPublico", { min: 0 });
    const pesoCrudo = textoONull(fd, "pesoBrutoG");
    const pesoBrutoG =
      pesoCrudo === null
        ? null
        : Math.round(numero(fd, "pesoBrutoG", { min: 1, max: 100000 }));
    const estado = String(fd.get("estado"));
    if (estado !== "ACTIVO" && estado !== "BORRADOR" && estado !== "SIN_STOCK")
      throw new Error("Estado inválido");
    const visible = fd.get("visible") === "on";
    const fotos = [...new Set(String(fd.get("fotos") ?? "").split(/\s+/).filter(Boolean))].slice(0, 12).map((u) => urlFoto(u)!);
  const foto = fotos[0] ?? null;
    const cambioPrecio =
      Number(previo.costo) !== costo ||
      Number(previo.precioPublico) !== precioPublico;

    await prisma.$transaction([
      prisma.product.update({
        where: { codigo },
        data: {
          costo,
          precioPublico,
          margenPct: margenPct(precioPublico, costo),
          pesoBrutoG,
          pesoEstimado:
            pesoBrutoG === previo.pesoBrutoG ? previo.pesoEstimado : false,
          fotoUrl: foto,
          fotos,
          nichos: fd
            .getAll("nichos")
            .map(String)
            .filter((n) => NICHO_IDS.includes(n)),
          objetivos: fd
            .getAll("objetivos")
            .map(String)
            .filter((o) => OBJETIVO_IDS.includes(o)),
          clasificacionRevisada: fd.get("clasificacionRevisada") === "on",
          estado,
          visible,
          // Visible: solo puede llevar la marca «sin stock a mano» (que la lectura del proveedor respeta).
          ocultoMotivo: visible
            ? motivoAlGuardarVisible(previo, estado)
            : (previo.ocultoMotivo === MOTIVO_SIN_STOCK_A_MANO ? "Oculto a mano" : (previo.ocultoMotivo ?? "Oculto a mano")),
          gancho: fd.get("gancho") === "on",
          porQueLoElegimos: textoONull(fd, "porQueLoElegimos"),
        },
      }),
      ...(cambioPrecio
        ? [
            prisma.priceHistory.create({
              data: { codigo, costo, precioPublico, origen: "manual" },
            }),
          ]
        : []),
    ]);
  } catch (e) {
    destino = `${ruta}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function guardarConfig(fd: FormData) {
  await requireAdmin();
  let destino = "/admin/configuracion?ok=1";
  try {
    const envio = textoONull(fd, "envioGratisDesde");
    // Columna nueva: por SQL directo hasta que el cliente de Prisma se regenere con ella.
    await prisma.$executeRaw`UPDATE "Setting" SET "compraMinimaPropia" = ${numero(fd, "compraMinimaPropia", { min: 0 })}, "envioBajoMinimo" = ${numero(fd, "envioBajoMinimo", { min: 0 })} WHERE "id" = 1`;
    await prisma.setting.update({
      where: { id: 1 },
      data: {
        compraMinima: numero(fd, "compraMinima", { min: 0 }),
        margenMinimoPct: numero(fd, "margenMinimoPct", { min: 0, max: 99 }),
        descuentoTransferenciaPct: numero(fd, "descuentoTransferenciaPct", {
          min: 0,
          max: 99,
        }),
        recargoPrecioPct: numero(fd, "recargoPrecioPct", { min: 0, max: 50 }),
        recargoSugeridoPct: numero(fd, "recargoSugeridoPct", { min: 0, max: 300 }),
        corteDias: leerDiasCorte(String(fd.get("corteDias") ?? "")).join(","),
        corteHora: Math.round(numero(fd, "corteHora", { min: 0, max: 23 })),
        comisionPagoPct: numero(fd, "comisionPagoPct", { min: 0, max: 99 }),
        costoPackaging: numero(fd, "costoPackaging", { min: 0 }),
        envioGratisDesde:
          envio === null ? null : numero(fd, "envioGratisDesde", { min: 0 }),
        whatsapp: textoONull(fd, "whatsapp")?.slice(0, 40) ?? null,
        emailContacto: emailONull(textoONull(fd, "emailContacto")),
        transferenciaDatos: textoONull(fd, "transferenciaDatos")?.slice(0, 800) ?? null,
      },
    });
  } catch (e) {
    destino = `/admin/configuracion?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

async function leerArchivo(fd: FormData): Promise<string> {
  const archivo = fd.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0)
    throw new Error("Elegí un archivo");
  if (archivo.size > 4 * 1024 * 1024)
    throw new Error("El archivo supera los 4 MB");
  return archivo.text();
}

export async function importarCsv(fd: FormData) {
  await requireAdmin();
  let destino: string;
  try {
    const filas = leerCatalogoCsv(await leerArchivo(fd));
    const r = await importarCatalogo(prisma, filas, {
      origen: "csv",
      estadoNuevos: "BORRADOR",
    });
    destino = `/admin/importar?csv=${encodeURIComponent(
      `${r.total} filas: ${r.nuevos} nuevos (en borrador), ${r.cambiosDePrecio} con cambio de precio, ${r.datosActualizados} con datos actualizados, ${r.sinCambios} sin cambios.`,
    )}`;
  } catch (e) {
    destino = `/admin/importar?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function importarFotos(fd: FormData) {
  await requireAdmin();
  let destino: string;
  try {
    const r = await aplicarFotos(prisma, leerJsonFotos(await leerArchivo(fd)), {
      pisar: fd.get("pisar") === "on",
    });
    destino = `/admin/importar?fotos=${encodeURIComponent(
      `${r.aplicadas} fotos cargadas, ${r.respetadas} ya tenían foto, ${r.sinFotoEnOrigen} sin foto en el proveedor, ${r.codigoDesconocido} códigos desconocidos.`,
    )}`;
  } catch (e) {
    destino = `/admin/importar?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

// ---------- Combos ----------

function fecha(fd: FormData, campo: string, finDelDia = false): Date | null {
  const v = textoONull(fd, campo);
  if (v === null) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(`"${campo}" debe ser una fecha`);
  // Horario de Argentina (UTC-3): la vigencia incluye el día completo.
  const d = new Date(`${v}T${finDelDia ? "23:59:59" : "00:00:00"}-03:00`);
  if (Number.isNaN(d.getTime())) throw new Error(`"${campo}" debe ser una fecha`);
  return d;
}

export type ValoresCombo = {
  nombre: string;
  slug: string;
  tipo: string;
  nicho: string;
  descuentoPct: string;
  vigenteDesde: string;
  vigenteHasta: string;
  items: string;
  activo: boolean;
  destacado: boolean;
};
export type EstadoCombo = { error: string; valores: ValoresCombo } | null;

/** Si algo falla devuelve el error junto con lo que se había cargado, para no perder el formulario. */
export async function guardarCombo(_previo: EstadoCombo, fd: FormData): Promise<EstadoCombo> {
  await requireAdmin();
  const idCrudo = String(fd.get("id") ?? "");
  const id = idCrudo ? Number.parseInt(idCrudo, 10) : null;
  let destino: string;
  try {
    const nombre = String(fd.get("nombre") ?? "").trim();
    if (nombre.length < 3) throw new Error("Poné un nombre de al menos 3 letras");
    const slug = slugDesdeNombre(textoONull(fd, "slug") ?? nombre);
    if (!slug) throw new Error("El nombre no genera una dirección válida");
    const tipo = String(fd.get("tipo"));
    if (tipo !== "COMBO" && tipo !== "PEDIDO_NICHO") throw new Error("Tipo inválido");
    const nicho = textoONull(fd, "nicho");
    if (nicho !== null && !NICHO_IDS.includes(nicho)) throw new Error("Nicho inválido");
    if (tipo === "PEDIDO_NICHO" && !nicho) throw new Error("Un pedido tipo necesita un nicho");
    const descuentoPct = numero(fd, "descuentoPct", { min: 0, max: 90 });
    const vigenteDesde = fecha(fd, "vigenteDesde");
    const vigenteHasta = fecha(fd, "vigenteHasta", true);
    if (vigenteDesde && vigenteHasta && vigenteHasta < vigenteDesde) throw new Error("La vigencia termina antes de empezar");

    const items = leerItemsCombo(String(fd.get("items") ?? ""));
    if (!items.length) throw new Error("Agregá al menos un producto");
    const productos = await prisma.product.findMany({ where: { codigo: { in: items.map((i) => i.codigo) } } });
    const porCodigo = new Map(productos.map((p) => [p.codigo, p]));
    const faltan = items.filter((i) => !porCodigo.has(i.codigo)).map((i) => i.codigo);
    if (faltan.length) throw new Error(`Códigos que no existen: ${faltan.join(", ")}`);

    // Regla dura: ningún combo ni promo puede quedar debajo del margen mínimo.
    const cfg = await prisma.setting.findUniqueOrThrow({ where: { id: 1 } });
    const margenMinimo = Number(cfg.margenMinimoPct);
    const lineas = items.map((i) => {
      const p = porCodigo.get(i.codigo)!;
      return { precio: Number(p.precioPublico), costo: Number(p.costo), cantidad: i.cantidad };
    });
    const calc = calcularCombo(lineas, descuentoPct, margenMinimo);
    if (calc.bloqueado) {
      throw new Error(
        `Bloqueado: con ${descuentoPct}% de descuento el margen queda en ${calc.margenPct.toFixed(1)}%, debajo del mínimo de ${margenMinimo}%. Descuento máximo posible: ${descuentoMaximo(lineas, margenMinimo)}%.`,
      );
    }

    const repetido = await prisma.combo.findUnique({ where: { slug } });
    if (repetido && repetido.id !== id) throw new Error(`Ya existe un combo con la dirección "${slug}"`);

    const datos = {
      nombre,
      slug,
      tipo: tipo as "COMBO" | "PEDIDO_NICHO",
      nicho,
      descuentoPct,
      activo: fd.get("activo") === "on",
      destacado: fd.get("destacado") === "on",
      vigenteDesde,
      vigenteHasta,
    };
    const guardado = await prisma.$transaction(async (tx) => {
      const c = id ? await tx.combo.update({ where: { id }, data: datos }) : await tx.combo.create({ data: datos });
      await tx.comboItem.deleteMany({ where: { comboId: c.id } });
      await tx.comboItem.createMany({ data: items.map((i) => ({ comboId: c.id, codigo: i.codigo, cantidad: i.cantidad })) });
      return c;
    });
    destino = `/admin/combos/${guardado.id}?ok=1`;
  } catch (e) {
    const t = (campo: string) => String(fd.get(campo) ?? "");
    return {
      error: mensaje(e),
      valores: {
        nombre: t("nombre"),
        slug: t("slug"),
        tipo: t("tipo"),
        nicho: t("nicho"),
        descuentoPct: t("descuentoPct"),
        vigenteDesde: t("vigenteDesde"),
        vigenteHasta: t("vigenteHasta"),
        items: t("items"),
        activo: fd.get("activo") === "on",
        destacado: fd.get("destacado") === "on",
      },
    };
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function eliminarCombo(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  if (fd.get("confirmar") !== "on") redirect(`/admin/combos/${id}?error=${encodeURIComponent("Marcá la casilla para confirmar la eliminación")}`);
  await prisma.combo.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/admin/combos?eliminado=1");
}

// ---------- Pedidos ----------

export async function cambiarEstadoPedido(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  const estado = String(fd.get("estado")) as EstadoPedido;
  // 26/11 (Santiago): la hoja del repartidor vuelve a la hoja, no a la ficha del pedido.
  const alReparto = fd.get("volver") === "reparto";
  let destino = alReparto ? `/admin/reparto?ok=${estado === "CANCELADO" ? "cancelado" : "entregado"}-${id}` : `/admin/pedidos/${id}?ok=1`;
  try {
    await aplicarEstadoPedido(id, estado, {
      nota: textoONull(fd, "nota")?.slice(0, 300) ?? null,
      tracking: textoONull(fd, "tracking")?.slice(0, 80) ?? null,
      // Para ordenar el panel (pedidos viejos ya resueltos): cambia el estado sin mandarle nada al cliente.
      silencioso: fd.get("silencioso") === "1",
    });
  } catch (e) {
    destino = alReparto ? `/admin/reparto?error=${encodeURIComponent(mensaje(e))}` : `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

/** Botón del panel: registra el pago sin tocar el estado del pedido (puede estar preparado o enviado). */
export async function registrarPagoPedido(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  let destino = `/admin/pedidos/${id}?ok=1`;
  try {
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id } });
    if (pedido.pagadoAt) throw new Error("Ese pedido ya figura como pagado");
    if (pedido.estado === "CANCELADO") throw new Error("El pedido está cancelado");
    if (pedido.estado === "PENDIENTE_PAGO") await confirmarPago(id, "Pago registrado a mano");
    else await registrarPago(id, "Pago registrado a mano");
  } catch (e) {
    destino = `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

/**
 * Fija el punto exacto de entrega de un pedido (Santiago, 6/11): se pega un link de Google Maps o un
 * «lat,lng» y desde ahí el botón «Cómo llegar» navega a esas coordenadas en vez de a la dirección
 * escrita a mano, que Google interpreta mal. Vacío lo borra y vuelve a usarse la dirección.
 */
export async function guardarUbicacionPedido(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  let destino = `/admin/pedidos/${id}?ok=1`;
  try {
    const crudo = String(fd.get("ubicacion") ?? "").trim();
    const { leerCoordenadas } = await import("./mapa");
    const coord = crudo ? leerCoordenadas(crudo) : null;
    if (crudo && !coord) throw new Error("No encontré coordenadas ahí. Abrí Google Maps, mantené apretado sobre la casa, copiá el «lat, lng» que aparece y pegalo.");
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id } });
    if (pedido.ubicacion === coord) throw new Error("Ya estaba guardada esa ubicación");
    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: { ubicacion: coord } }),
      prisma.orderEvent.create({ data: { orderId: id, estado: pedido.estado, nota: coord ? `Ubicación exacta guardada: ${coord}` : "Ubicación exacta borrada" } }),
    ]);
  } catch (e) {
    destino = `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

/** Botón del panel: reenvía el comprobante de pago por el WhatsApp del negocio. */
export async function reenviarComprobante(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  let destino = `/admin/pedidos/${id}?ok=1`;
  try {
    const pedido = await prisma.order.findUniqueOrThrow({ where: { id } });
    if (!pedido.pagadoAt) throw new Error("El pedido todavía no está pago");
    const via = await enviarComprobante(pedido, true);
    if (!via) throw new Error("No se pudo mandar por WhatsApp: revisá el teléfono del pedido");
    destino = `/admin/pedidos/${id}?ok=${via === "texto" ? "comprobante" : "comprobante-plantilla"}`;
  } catch (e) {
    destino = `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  redirect(destino);
}

// ---------- Envíos, contacto y cobro ----------

export async function guardarEnvios(fd: FormData) {
  await requireAdmin();
  let destino = "/admin/envios?ok=1";
  try {
    const cpOrigen = normalizarCp(String(fd.get("cpOrigen") ?? ""));
    if (!cpOrigen) throw new Error("El código postal de origen debe tener 4 números");
    const tramosKg = String(fd.get("tramosKg") ?? "").split(/[,;\s]+/).filter(Boolean).map(Number);
    if (!tramosKg.length || tramosKg.some((t, i) => !(t > 0) || (i > 0 && t <= tramosKg[i - 1]))) throw new Error("Los tramos de peso deben ser números crecientes, ej. 1, 5, 10, 15, 20, 25");
    const zonas = Object.fromEntries(
      ZONAS.map((z) => {
        const fila = (tipo: string) => tramosKg.map((_, i) => numero(fd, `${z.id}.${tipo}.${i}`, { min: 0 }));
        return [z.id, { sucursal: fila("sucursal"), domicilio: fila("domicilio"), plazo: String(fd.get(`${z.id}.plazo`) ?? "").trim().slice(0, 60) }];
      }),
    );
    const propiaPagaCps = validarListaCp(String(fd.get("propiaPagaCps") ?? ""));
    await prisma.setting.update({
      where: { id: 1 },
      data: {
        cpOrigen,
        entregaPropiaActiva: fd.get("entregaPropiaActiva") === "on",
        cpEntregaPropia: validarListaCp(String(fd.get("cpEntregaPropia") ?? "")),
        plazoEntregaPropia: String(fd.get("plazoEntregaPropia") ?? "").trim().slice(0, 60) || "24 a 48 hs hábiles",
        tablaEnvios: {
          tramosKg,
          zonas,
          seguroPct: numero(fd, "seguroPct", { min: 0, max: 100 }),
          correo: String(fd.get("correo") ?? "") || undefined,
          propiaPaga: propiaPagaCps
            ? { cps: propiaPagaCps, precio: numero(fd, "propiaPagaPrecio", { min: 0 }), costo: numero(fd, "propiaPagaCosto", { min: 0 }), plazo: String(fd.get("propiaPagaPlazo") ?? "").trim().slice(0, 60) || undefined }
            : undefined,
        },
        tablaEnviosRevisada: fd.get("tablaEnviosRevisada") === "on",
      },
    });
  } catch (e) {
    destino = `/admin/envios?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

// ---------- Actualización de precios ----------

export type EstadoMarcador = { marcador: string } | { error: string } | null;

/** Genera un token nuevo y devuelve el marcador armado. El token no vuelve a mostrarse. */
export async function generarMarcador(_previo: EstadoMarcador, _fd: FormData): Promise<EstadoMarcador> {
  await requireAdmin();
  const sitio = urlSitio();
  if (!sitio.startsWith("https://")) {
    return { error: "El sitio tiene que estar publicado con https (definí NEXT_PUBLIC_SITE_URL): desde Distrimay, el navegador no deja enviar datos a una dirección sin https." };
  }
  return { marcador: codigoMarcador(sitio, await generarTokenSync()) };
}

export async function subirActualizacion(fd: FormData) {
  await requireAdmin();
  let destino: string;
  try {
    const archivo = fd.get("archivo");
    if (!(archivo instanceof File) || archivo.size === 0) throw new Error("Elegí un archivo");
    if (archivo.size > 5 * 1024 * 1024) throw new Error("El archivo supera los 5 MB");
    const texto = await archivo.text();
    let r;
    if (/\.csv$/i.test(archivo.name) || !/^\s*[[{]/.test(texto)) {
      // CSV del proveedor con las mismas columnas del catálogo. No se asume que esté completo.
      const filas = leerCatalogoCsv(texto);
      r = await registrarSync({ origen: "csv", modo: "costos", completo: false, items: filas.map((f) => ({ ...f, categoria: f.categoria })) });
    } else {
      const j = JSON.parse(texto);
      r = await registrarSync({ origen: "json", modo: j.modo, completo: j.completo, items: j.items });
    }
    destino = `/admin/actualizaciones/${r.id}?resumen=${encodeURIComponent(textoResumen(r))}`;
  } catch (e) {
    destino = `/admin/actualizaciones?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function resolverCambios(fd: FormData) {
  await requireAdmin();
  const syncId = Number.parseInt(String(fd.get("syncId")), 10);
  const accion = String(fd.get("accion"));
  const ids = fd.getAll("ids").map((v) => Number.parseInt(String(v), 10)).filter(Number.isInteger);
  let destino: string;
  try {
    if (!["aprobar", "rechazar", "aprobar-todos"].includes(accion)) throw new Error("Acción inválida");
    if (accion !== "aprobar-todos" && !ids.length) throw new Error("Marcá al menos un cambio");
    const n = await resolverPendientes(syncId, accion === "aprobar-todos" ? "todos" : ids, accion !== "rechazar");
    destino = `/admin/actualizaciones/${syncId}?resumen=${encodeURIComponent(`${n} cambios ${accion === "rechazar" ? "rechazados" : "aplicados"}.`)}`;
  } catch (e) {
    destino = `/admin/actualizaciones/${syncId}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/", "layout");
  redirect(destino);
}

export async function guardarUmbral(fd: FormData) {
  await requireAdmin();
  let destino = "/admin/actualizaciones?ok=1";
  try {
    await prisma.setting.update({ where: { id: 1 }, data: { umbralAutoPct: numero(fd, "umbralAutoPct", { min: 0, max: 100 }) } });
  } catch (e) {
    destino = `/admin/actualizaciones?error=${encodeURIComponent(mensaje(e))}`;
  }
  redirect(destino);
}

// ---------- Imágenes propias ----------

const HOST_BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//;

/** Suma imágenes recién subidas a sus productos. Las propias van primero: la primera pasa a ser la foto principal. */
export async function registrarFotos(items: { codigo: string; url: string }[]): Promise<{ asignadas: number; desconocidos: string[] }> {
  await requireAdmin();
  const validas = items.filter((i) => typeof i.codigo === "string" && typeof i.url === "string" && HOST_BLOB.test(i.url)).slice(0, 200);
  const porCodigo = new Map<string, string[]>();
  for (const i of validas) porCodigo.set(i.codigo, [...(porCodigo.get(i.codigo) ?? []), i.url]);
  const productos = await prisma.product.findMany({ where: { codigo: { in: [...porCodigo.keys()] } }, select: { codigo: true, fotos: true, fotoUrl: true } });
  let asignadas = 0;
  for (const p of productos) {
    const nuevas = (porCodigo.get(p.codigo) ?? []).sort();
    const previas = p.fotos.length ? p.fotos : p.fotoUrl ? [p.fotoUrl] : [];
    const propias = previas.filter((f) => HOST_BLOB.test(f));
    const deProveedor = previas.filter((f) => !HOST_BLOB.test(f));
    const fotos = [...new Set([...propias, ...nuevas, ...deProveedor])];
    await prisma.product.update({ where: { codigo: p.codigo }, data: { fotos, fotoUrl: fotos[0] } });
    asignadas += nuevas.length;
  }
  const conocidos = new Set(productos.map((p) => p.codigo));
  revalidatePath("/", "layout");
  return { asignadas, desconocidos: [...porCodigo.keys()].filter((c) => !conocidos.has(c)) };
}

export async function yaComprado(fd: FormData) {
  await requireAdmin();
  const ids = String(fd.get("ids") ?? "").split(",").map((x) => Number.parseInt(x, 10)).filter((n) => Number.isFinite(n));
  await marcarComprados(ids);
  revalidatePath("/admin/pedidos", "layout");
  redirect("/admin/pedidos/compras?comprado=1");
}

export async function reemplazarEnPedido(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  let destino = `/admin/pedidos/${id}?ok=1`;
  try {
    await reemplazarProducto(id, String(fd.get("viejo") ?? "").trim(), String(fd.get("nuevo") ?? "").trim());
  } catch (e) {
    destino = `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/admin/pedidos", "layout");
  redirect(destino);
}

/**
 * 15/12 (Santiago): «Corregir pedido» del panel. Cambia renglones, envío, total, forma de pago, dirección y día de
 * entrega de un pedido sin entregar, con el motivo en el historial. No le escribe al cliente ni cambia el estado.
 */
export async function corregirPedidoPanel(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  let destino = `/admin/pedidos/${id}?ok=corregido`;
  const valor = (campo: string) => {
    const v = String(fd.get(campo) ?? "").trim().replace(/\$/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
    return v === "" ? undefined : Number(v);
  };
  try {
    const cantidades: Record<number, number> = {};
    const precios: Record<number, number> = {};
    for (const [k] of fd.entries()) {
      const mc = /^cant-(\d+)$/.exec(k);
      const mp = /^precio-(\d+)$/.exec(k);
      if (mc && valor(k) !== undefined) cantidades[Number(mc[1])] = valor(k)!;
      if (mp && valor(k) !== undefined) precios[Number(mp[1])] = valor(k)!;
    }
    const codigo = textoONull(fd, "agregarCodigo");
    const medio = String(fd.get("medioPago") ?? "");
    await corregirPedido(
      id,
      {
        motivo: String(fd.get("motivo") ?? ""),
        cantidades,
        precios,
        agregar: codigo ? [{ codigo, cantidad: valor("agregarCantidad") ?? 1, precio: valor("agregarPrecio") }] : [],
        envioCobrado: valor("envioCobrado"),
        total: valor("total"),
        medioPago: medio === "TRANSFERENCIA" || medio === "AL_RECIBIR" ? medio : undefined,
        calle: textoONull(fd, "calle") ?? undefined,
        ciudad: textoONull(fd, "ciudad") ?? undefined,
        provincia: textoONull(fd, "provincia") ?? undefined,
        entrega: textoONull(fd, "entrega") ?? undefined,
      },
      { sesion: true },
    );
  } catch (e) {
    destino = `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/admin/pedidos", "layout");
  redirect(destino);
}

/** Borra un pedido cancelado (pruebas, duplicados). Los ítems y el historial se van con él. */
export async function borrarPedido(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  const pedido = await prisma.order.findUnique({ where: { id } });
  if (!pedido || pedido.estado !== "CANCELADO") redirect(`/admin/pedidos/${id}?error=${encodeURIComponent("Solo se borran pedidos cancelados")}`);
  await prisma.order.delete({ where: { id } });
  revalidatePath("/admin/pedidos");
  redirect("/admin/pedidos?ok=1");
}

/**
 * 19/11 (Santiago, repartiendo): «un botón que diga "estoy a 5 minutos", que le mande al cliente que estás a 5
 * minutos de llegar». Con la charla abierta va como texto; si no, la plantilla aprobada del reparto de hoy.
 */
export async function avisarCincoMinutos(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  const alReparto = fd.get("volver") === "reparto";
  let destino = alReparto ? `/admin/reparto?ok=cinco-${id}` : `/admin/pedidos/${id}?ok=cinco`;
  try {
    const p = await prisma.order.findUniqueOrThrow({ where: { id } });
    const { telefonoWa } = await import("./telefono");
    const tel = telefonoWa(p.telefono);
    if (!tel) throw new Error("El pedido no tiene un WhatsApp válido");
    const { esNombreDePila } = await import("./nombres-comunes");
    const pn = p.nombre.trim().split(/\s+/)[0] ?? "";
    const nombre = esNombreDePila(pn) ? pn[0].toUpperCase() + pn.slice(1).toLowerCase() : "";
    // 21/11 (Miguel ya había pagado y el aviso le dijo «Son $24.000»): el aviso no lleva montos. El monto lo tiene
    // el cadete en la hoja de reparto; si sale mal acá, es un mensaje más para corregir justo en la puerta.
    const texto = `¡Hola${nombre ? ` ${nombre}` : ""}! Soy el cadete de Acopio: estoy a 5 minutos de llegar con tu pedido 🚗`;
    const { enviarTexto } = await import("./whatsapp-cloud");
    const { registrarSalida, ventanaAbierta } = await import("./whatsapp-memoria");
    let ok = false;
    if (await ventanaAbierta(tel).catch(() => false)) ok = await enviarTexto(tel, texto);
    if (ok) await registrarSalida(tel, "persona", texto).catch(() => undefined);
    else {
      const { avisarReparto } = await import("./aviso-reparto");
      const { numeroPedido } = await import("./pedido-calculos");
      ok = Boolean(await avisarReparto(tel, nombre, numeroPedido(p.id), "ahora", texto));
    }
    if (!ok) throw new Error("WhatsApp no aceptó el mensaje");
    // 21/11 (Victor): el cadete avisó «estoy a 5 minutos» y el bot le contestó «hoy no sale ningún reparto, va el lunes».
    // Con el cadete llegando, la charla pasa a manos de una persona: el bot no contesta (vuelve solo a las 2 horas).
    const { cambiarEstado } = await import("./whatsapp-memoria");
    await cambiarEstado(tel, "persona").catch(() => undefined);
    await prisma.orderEvent.create({ data: { orderId: id, estado: p.estado, nota: "Avisado: el cadete está a 5 minutos" } }).catch(() => undefined);
  } catch (e) {
    destino = alReparto ? `/admin/reparto?error=${encodeURIComponent(mensaje(e))}` : `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/reparto");
  redirect(destino);
}

/**
 * 14/12 (Santiago: «yo tener un botón para avisar reparto… no mandemos más automático porque molesta a la gente»):
 * el aviso de que el pedido sale ya no se manda solo al marcar Enviado. Lo manda Santiago con este botón, cliente por
 * cliente, cuando tiene la mercadería en mano. Reparto propio: «sale hoy en el reparto» (texto si la charla está
 * abierta, plantilla aprobada si no). Correo: «salió por X» con el seguimiento. Después el bot no le escribe encima.
 */
export async function avisarRepartoAMano(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  const alReparto = fd.get("volver") === "reparto";
  let destino = alReparto ? `/admin/reparto?ok=aviso-${id}` : `/admin/pedidos/${id}?ok=aviso`;
  try {
    const p = await prisma.order.findUniqueOrThrow({ where: { id } });
    if (p.estado === "CANCELADO" || p.estado === "ENTREGADO") throw new Error("El pedido ya está cerrado");
    const via = await avisarDespachoWhatsapp(p);
    if (!via) throw new Error("WhatsApp no aceptó el aviso (¿la charla está cerrada y es por correo? Escribile desde tu WhatsApp)");
    const { telefonoWa } = await import("./telefono");
    const tel = telefonoWa(p.telefono);
    if (tel) {
      const { cambiarEstado } = await import("./whatsapp-memoria");
      const { marcarSantiagoEscribe } = await import("./automaticos");
      // Avisado el reparto: el bot y los agentes no le escriben encima (vuelve solo cuando Santiago la devuelve).
      await cambiarEstado(tel, "persona").catch(() => undefined);
      await marcarSantiagoEscribe(tel).catch(() => undefined);
    }
    await prisma.orderEvent.create({ data: { orderId: id, estado: p.estado, nota: `Avisado a mano: sale en el reparto (${via})` } }).catch(() => undefined);
  } catch (e) {
    destino = alReparto ? `/admin/reparto?error=${encodeURIComponent(mensaje(e))}` : `/admin/pedidos/${id}?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath(`/admin/pedidos/${id}`);
  revalidatePath("/admin/reparto");
  redirect(destino);
}

export async function mensajeReparto(fd: FormData) {
  await requireAdmin();
  const id = Number.parseInt(String(fd.get("id")), 10);
  const clave = String(fd.get("plantilla") ?? "");
  let destino = `/admin/reparto?ok=msj-${id}`;
  try {
    const { PLANTILLAS_REPARTO } = await import("./plantillas-reparto");
    const pl = PLANTILLAS_REPARTO[clave];
    if (!pl) throw new Error("Mensaje desconocido");
    const p = await prisma.order.findUniqueOrThrow({ where: { id } });
    const { telefonoWa } = await import("./telefono");
    const tel = telefonoWa(p.telefono);
    if (!tel) throw new Error("El pedido no tiene un WhatsApp válido");
    const { esNombreDePila } = await import("./nombres-comunes");
    const pn = p.nombre.trim().split(/\s+/)[0] ?? "";
    const nombre = esNombreDePila(pn) ? pn[0].toUpperCase() + pn.slice(1).toLowerCase() : "";
    const texto = pl.texto(nombre);
    const { enviarTexto } = await import("./whatsapp-cloud");
    const { registrarSalida, ventanaAbierta, cambiarEstado } = await import("./whatsapp-memoria");
    let ok = false;
    if (await ventanaAbierta(tel).catch(() => false)) ok = await enviarTexto(tel, texto);
    if (ok) await registrarSalida(tel, "persona", texto).catch(() => undefined);
    else {
      const { avisarReparto } = await import("./aviso-reparto");
      const { numeroPedido } = await import("./pedido-calculos");
      ok = Boolean(await avisarReparto(tel, nombre, numeroPedido(p.id), "ahora", texto));
    }
    if (!ok) throw new Error("WhatsApp no aceptó el mensaje");
    // El cadete está en la puerta: el bot no contesta encima (vuelve solo).
    await cambiarEstado(tel, "persona").catch(() => undefined);
    await prisma.orderEvent.create({ data: { orderId: id, estado: p.estado, nota: `Cadete: ${pl.boton}` } }).catch(() => undefined);
  } catch (e) {
    destino = `/admin/reparto?error=${encodeURIComponent(mensaje(e))}`;
  }
  revalidatePath("/admin/reparto");
  redirect(destino);
}
