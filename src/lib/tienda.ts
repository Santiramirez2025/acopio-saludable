import { PRECIO_CHAT } from "./precio-chat";
// Capa de lectura de la tienda pública. Nada de lo que sale de acá incluye el costo.

import { queTraeMix } from "./mix-composicion";
import { fotoRealProducto, REAL_PRIMERO } from "./galeria";
import { esPorEncargo } from "./catalogo-encargo";

// 14/11 (Santiago: «todas diferentes, dejalo más agradable»): una sola familia de portadas para los combos
// de frutos secos (fondo blanco, logo, etiqueta amarilla), en public/img/combos/v3.
const PORTADA_NAVIDAD = new Set(["kit-semanal", "pan-dulce-casero", "mesa-navidena", "regalo-navideno", "despensa-4-kilos", "despensa-chica", "trio-de-frutos-secos", "trio-del-desayuno", "mixes-del-mes", "alacena-de-frutos-secos", "mix-caju-banana", "abri-tu-dietetica"]);
import type { Combo, ComboItem, Prisma, Product } from "@prisma/client";
import { prisma } from "./prisma";
import { leerConfig } from "./config";
import { proximoCorte } from "./corte";
import { baseTransferencia } from "./precio-fijo";
import { calcularCombo, contenidoNeto, renglonCombo, precioRedondo, precioSugerido, precioTransferencia, precioVenta, redondear2 } from "./precios";
import { wherePublicado, esSinTacc, textosSeguros } from "./filtros-producto";
import { prolijo } from "./nombres";

export type ProductoTienda = {
  codigo: string;
  producto: string;
  marca: string;
  presentacion: string;
  categoria: string;
  formato: string;
  precio: number;
  contenido: number | null;
  unidad: string | null;
  fotoUrl: string | null;
  gancho: boolean;
  esSuplemento: boolean;
  sinTacc: boolean;
  /** Precio sugerido de reventa; null si el recargo está en 0. */
  sugerido: number | null;
  /** Precio pagando por transferencia; null si no hay descuento. */
  transferencia: number | null;
  /** Solo en mixes: lo que trae, de la ficha. Es lo que el vendedor contesta a «qué tiene el mix». */
  queTrae: string | null;
  /** 14/11: no lo tenemos en mano, se pide a La Granja con la compra y llega en 24 a 48 hs. */
  encargo: boolean;
};

/** Porcentajes de la configuración que forman los precios que ve el cliente. */
export type ReglasPrecio = { recargoPrecioPct?: number; recargoSugeridoPct?: number; descuentoTransferenciaPct?: number };

export function aTienda(p: Product, reglas: ReglasPrecio = {}): ProductoTienda {
  const precio = precioVenta(Number(p.precioPublico), reglas.recargoPrecioPct ?? 0);
  const textos = textosSeguros(p);
  return {
    codigo: p.codigo,
    producto: prolijo(textos.producto),
    marca: p.marca,
    presentacion: prolijo(textos.presentacion),
    categoria: p.categoria,
    formato: p.formato,
    precio,
    contenido: contenidoNeto(p.contenido, p.unidad, p.presentacion),
    unidad: p.unidad,
    // La miel va con su foto real (la ilustración mostraba pasta de maní, 14/11).
    fotoUrl: REAL_PRIMERO.has(p.codigo) ? fotoRealProducto(p.codigo) ?? p.fotoUrl : p.fotoUrl,
    gancho: p.gancho,
    esSuplemento: p.categoria === "Suplementos",
    sinTacc: esSinTacc(p),
    sugerido: precioSugerido(precio, reglas.recargoSugeridoPct ?? 0)?.sugerido ?? null,
    transferencia: precioTransferencia(precio, reglas.descuentoTransferenciaPct ?? 0),
    queTrae: queTraeMix(prolijo(textos.producto), p.porQueLoElegimos),
    encargo: esPorEncargo(p.codigo),
  };
}

export function estaPublicado(p: Product, margenMinimoPct: number): boolean {
  return p.visible && p.estado === "ACTIVO" && Number(p.margenPct) >= margenMinimoPct;
}

export { fichaSinStock } from "./filtros-producto";

type ComboConItems =Combo & { items: (ComboItem & { product: Product })[] };

export type ComboTienda = {
  slug: string;
  nombre: string;
  tipo: "COMBO" | "PEDIDO_NICHO";
  nicho: string | null;
  destacado: boolean;
  fotoUrl: string | null;
  descuentoPct: number;
  precioLista: number;
  precio: number;
  ahorro: number;
  disponible: boolean;
  /** Productos del combo que hoy no se venden (sin stock o fuera de margen): por qué no se puede armar. */
  faltan?: string[];
  items: { producto: ProductoTienda; cantidad: number }[];
};

export function comboVigente(c: Combo, ahora = new Date()): boolean {
  return c.activo && (!c.vigenteDesde || c.vigenteDesde <= ahora) && (!c.vigenteHasta || c.vigenteHasta >= ahora);
}

/** Un combo se vende solo si está vigente, todos sus productos están publicados y respeta el margen mínimo. */
export function aComboTienda(c: ComboConItems, margenMinimoPct: number, reglas: ReglasPrecio = {}): ComboTienda {
  const lineas = c.items.map((i) => ({ precio: precioVenta(Number(i.product.precioPublico), reglas.recargoPrecioPct ?? 0), costo: Number(i.product.costo), cantidad: i.cantidad }));
  const calc = calcularCombo(lineas, Number(c.descuentoPct), margenMinimoPct);
  // 8/12 (Santiago: «no puede decir un precio en un lado y otro en el otro»): el Trío vale lo mismo en la web que en
  // el chat y el anuncio ($24.000). La web mostraba $30.000.
  const fijo = PRECIO_CHAT[c.slug];
  if (fijo) calc.precioCombo = fijo;
  return {
    slug: c.slug,
    nombre: c.nombre,
    tipo: c.tipo,
    nicho: c.nicho,
    destacado: c.destacado,
    // 14/11 (Santiago: «todas diferentes»): los combos de Navidad van con su portada de la misma familia.
    fotoUrl: PORTADA_NAVIDAD.has(c.slug) ? `/img/combos/v3/${c.slug}.webp` : c.fotoUrl,
    // 14/12: con precio fijo (el Trío a $24.000) el % guardado no es el real: la web decía «Ahorrás $7.400 (4%)».
    descuentoPct: fijo && calc.precioLista > 0 ? Math.round(((calc.precioLista - calc.precioCombo) / calc.precioLista) * 100) : Number(c.descuentoPct),
    precioLista: calc.precioLista,
    precio: calc.precioCombo,
    ahorro: redondear2(calc.precioLista - calc.precioCombo),
    disponible:
      c.items.length > 0 && comboVigente(c) && !calc.bloqueado && c.items.every((i) => estaPublicado(i.product, margenMinimoPct)),
    faltan: c.items.filter((i) => !estaPublicado(i.product, margenMinimoPct)).map((i) => i.product.producto),
    items: c.items.map((i) => ({ producto: aTienda(i.product, reglas), cantidad: i.cantidad })),
  };
}

export async function combosTienda(where: Prisma.ComboWhereInput = {}): Promise<ComboTienda[]> {
  const cfg = await leerConfig();
  const combos = await prisma.combo.findMany({
    where,
    include: { items: { include: { product: true }, orderBy: { codigo: "asc" } } },
    orderBy: [{ destacado: "desc" }, { id: "asc" }],
  });
  return combos.map((c) => aComboTienda(c, cfg.margenMinimoPct, cfg));
}

export async function productosTienda(args: {
  where?: Prisma.ProductWhereInput;
  orderBy?: Prisma.ProductOrderByWithRelationInput[];
  take?: number;
  skip?: number;
}): Promise<ProductoTienda[]> {
  const cfg = await leerConfig();
  const filas = await prisma.product.findMany({
    where: { AND: [wherePublicado(cfg.margenMinimoPct), args.where ?? {}] },
    // Por defecto: ganchos y más vendidos primero, y los que no tienen foto al final.
    orderBy: args.orderBy ?? [{ gancho: "desc" }, { fotoUrl: { sort: "asc", nulls: "last" } }, { vendidos: "desc" }, { producto: "asc" }, { codigo: "asc" }],
    take: args.take,
    skip: args.skip,
  });
  return filas.map((f) => aTienda(f, cfg));
}

// ---------- Carrito ----------

import { sanearLineas } from "./tienda-saneo";
export { sanearLineas, MAX_CANTIDAD, MAX_LINEAS, type LineaEntrada } from "./tienda-saneo";
import type { LineaEntrada } from "./tienda-saneo";

export type LineaCotizada = {
  tipo: "producto" | "combo";
  id: string;
  cantidad: number;
  nombre: string;
  detalle: string;
  fotoUrl: string | null;
  href: string;
  precioUnitario: number;
  precioLista: number;
  subtotal: number;
  disponible: boolean;
  /** Qué trae, para los combos: una línea por producto. Vacío en los productos sueltos. */
  contenido: string[];
  /** Producto por encargo (llega en 24 a 48 hs). */
  encargo: boolean;
};

export type Cotizacion = {
  lineas: LineaCotizada[];
  subtotal: number;
  unidades: number;
  compraMinima: number;
  /** Mínimo en la zona de reparto propio; con él se cotiza cuando el CP o el lugar ya se conocen. */
  compraMinimaPropia: number;
  falta: number;
  progresoPct: number;
  puedePagar: boolean;
  /** Se puede pagar en la zona propia: llega al mínimo, o hay envío fijo bajo mínimo (sirve para no frenar antes de conocer el CP). */
  puedePagarEnZona: boolean;
  /** Envío fijo en la zona propia cuando el subtotal no llega a `compraMinimaPropia`; 0 = ahí el mínimo es obligatorio. */
  envioBajoMinimo: number;
  /** Total con el descuento por transferencia; null si no hay descuento. */
  conTransferencia: number | null;
  /** Parte del subtotal con descuento por transferencia (los combos de precio único quedan afuera). */
  subtotalTransferible: number;
  /** Lo que ganaría revendiendo todo al precio sugerido; 0 si el sugerido está apagado. */
  gananciaReventa: number;
  /** Próximo corte de compra (ISO) o null. */
  corte: string | null;
};

/** El precio siempre se calcula en el servidor: el navegador solo manda qué y cuánto. */
/** `minimo` fuerza la compra mínima (la de la zona propia cuando ya se sabe que entrega en Carlos Paz). */
export async function cotizarCarrito(entrada: unknown, minimo?: number): Promise<Cotizacion> {
  const lineasEntrada = sanearLineas(entrada);
  const cfg = await leerConfig();
  const compraMinima = minimo ?? cfg.compraMinima;
  const minimoPropia = Math.min(cfg.compraMinimaPropia, cfg.compraMinima);
  const codigos = lineasEntrada.filter((l) => l.tipo === "producto").map((l) => l.id);
  const slugs = lineasEntrada.filter((l) => l.tipo === "combo").map((l) => l.id);
  const [productos, combos] = await Promise.all([
    codigos.length ? prisma.product.findMany({ where: { codigo: { in: codigos } } }) : [],
    slugs.length ? combosTienda({ slug: { in: slugs }, tipo: "COMBO" }) : [],
  ]);
  const porCodigo = new Map(productos.map((p) => [p.codigo, p]));
  const porSlug = new Map(combos.map((c) => [c.slug, c]));

  const lineas: LineaCotizada[] = [];
  let gananciaReventa = 0;
  for (const l of lineasEntrada) {
    if (l.tipo === "producto") {
      const p = porCodigo.get(l.id);
      if (!p) continue;
      const disponible = estaPublicado(p, cfg.margenMinimoPct);
      const precio = precioVenta(Number(p.precioPublico), cfg.recargoPrecioPct);
      lineas.push({
        ...l,
        nombre: p.producto,
        detalle: `${p.marca} · ${p.presentacion}`,
        contenido: [],
        fotoUrl: p.fotoUrl,
        href: `/producto/${encodeURIComponent(p.codigo)}`,
        precioUnitario: precio,
        precioLista: precio,
        subtotal: disponible ? redondear2(precio * l.cantidad) : 0,
        disponible,
        encargo: esPorEncargo(p.codigo),
      });
      if (disponible) gananciaReventa += (precioSugerido(precio, cfg.recargoSugeridoPct)?.ganancia ?? 0) * l.cantidad;
    } else {
      const c = porSlug.get(l.id);
      if (!c) continue;
      lineas.push({
        ...l,
        nombre: c.nombre,
        detalle: `Combo · ${c.items.reduce((s, i) => s + i.cantidad, 0)} productos`,
        contenido: c.items.map(({ producto, cantidad }) => renglonCombo(producto, cantidad)),
        fotoUrl: PORTADA_NAVIDAD.has(c.slug) ? `/img/combos/v3/${c.slug}.webp` : c.fotoUrl ?? c.items[0]?.producto.fotoUrl ?? null,
        href: `/combos/${c.slug}`,
        precioUnitario: c.precio,
        precioLista: c.precioLista,
        subtotal: c.disponible ? redondear2(c.precio * l.cantidad) : 0,
        disponible: c.disponible,
        encargo: c.items.some((i) => i.producto.encargo),
      });
    }
  }
  const subtotal = redondear2(lineas.reduce((s, l) => s + l.subtotal, 0));
  const falta = Math.max(0, redondear2(compraMinima - subtotal));
  const subtotalTransferible = baseTransferencia(lineas.map((l) => ({ comboSlug: l.tipo === "combo" ? l.id : null, importe: l.subtotal })));
  return {
    lineas,
    subtotal,
    unidades: lineas.filter((l) => l.disponible).reduce((s, l) => s + l.cantidad, 0),
    compraMinima,
    compraMinimaPropia: minimoPropia,
    falta,
    progresoPct: compraMinima > 0 ? Math.min(100, Math.round((subtotal / compraMinima) * 100)) : 100,
    puedePagar: subtotal > 0 && falta === 0,
    // Con envío fijo bajo mínimo, en la zona se compra con cualquier subtotal: el umbral pasa a ser el del envío sin cargo.
    puedePagarEnZona: subtotal > 0 && (subtotal >= minimoPropia || cfg.envioBajoMinimo > 0),
    envioBajoMinimo: cfg.envioBajoMinimo,
    // Igual que el total del pedido: a $100 para abajo (lo que se dice en el chat es lo que se cobra).
    conTransferencia: cfg.descuentoTransferenciaPct > 0 && subtotalTransferible > 0 ? Math.floor((subtotal - (subtotalTransferible * cfg.descuentoTransferenciaPct) / 100) / 100) * 100 : null,
    subtotalTransferible,
    gananciaReventa: redondear2(gananciaReventa),
    corte: proximoCorte(new Date(), cfg.corteDias, cfg.corteHora)?.toISOString() ?? null,
  };
}
