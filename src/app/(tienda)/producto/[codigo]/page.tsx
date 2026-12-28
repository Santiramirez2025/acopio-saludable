import type { Metadata } from "next";
import { zonaPagaDe } from "@/lib/envios/tabla";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { leerConfig } from "@/lib/config";
import { lineaCompraMinima } from "@/lib/minimo-zona";
import { aTienda, combosTienda, estaPublicado, fichaSinStock, productosTienda } from "@/lib/tienda";
import { NICHOS, OBJETIVOS } from "@/lib/taxonomia";
import { pesos, precioPorUnidadBase, precioSugerido } from "@/lib/precios";
import { cortarEnPalabra, marcaVisible } from "@/lib/texto";
import { AvisoRepartoHoy } from "@/components/AvisoReparto";
import { Plazos } from "@/components/Plazos";
import { costoEntregaZona } from "@/lib/minimo-zona";
import { urlSitio } from "@/lib/sitio";
import { descripcionLd, imagenesLd } from "@/lib/producto-ld";
import { fotoRealProducto, videoProducto, REAL_PRIMERO } from "@/lib/galeria";
import { Medir } from "@/components/Medicion";
import { BotonCompartir } from "@/components/Compartir";
import { Galeria } from "@/components/Galeria";
import { BotonAgregar } from "@/components/Carrito";
import { AvisoSuplementos, RielProductos, TarjetaCombo, TituloSeccion } from "@/components/Tienda";
import { EnlaceWhatsapp } from "@/components/Whatsapp";
import { PRODUCTOS_PROVEEDORES } from "@/lib/catalogo-proveedores";
import { textosSeguros } from "@/lib/filtros-producto";
import { nutrientesDe } from "@/lib/nutrientes";
import { PanelNutri } from "@/components/Nutri";
import { RECETAS, recetasDe, tiempoTexto } from "@/lib/recetas";
import { fichaViva } from "@/lib/ficha-viva";
import { fichaEditorial } from "@/lib/ficha-editorial";

type Props = { params: Promise<{ codigo: string }> };

async function cargar(codigoCrudo: string) {
  const codigo = decodeURIComponent(codigoCrudo); // texto: conserva ceros a la izquierda
  const [p, cfg] = await Promise.all([prisma.product.findUnique({ where: { codigo } }), leerConfig()]);
  return p && (estaPublicado(p, cfg.margenMinimoPct) || fichaSinStock(p, cfg.margenMinimoPct)) ? p : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await cargar((await params).codigo);
  if (!p) return { title: "Producto no disponible" };
  const t = textosSeguros(p);
  const titulo = `${t.producto} ${t.presentacion}`;
  return {
    // Google corta cerca de 60 caracteres (el sitio suma « · Acopio Saludable»): el «precio y envío» solo si entra.
    title: titulo.length <= 24 ? `${titulo}: precio y envío` : titulo,
    description: cortarEnPalabra(`${titulo}${marcaVisible(p.marca) ? ` de ${p.marca}` : ""}, en ${p.categoria.toLowerCase()}. Precio actualizado, entrega en Villa Carlos Paz y envíos a todo el país.`, 158),
    alternates: { canonical: `/producto/${encodeURIComponent(p.codigo)}` },
    openGraph: { title: titulo, url: `/producto/${encodeURIComponent(p.codigo)}`, images: p.fotoUrl ? [p.fotoUrl] : undefined },
  };
}

export default async function Producto({ params }: Props) {
  const fila = await cargar((await params).codigo);
  if (!fila) notFound();
  const cfg = await leerConfig();
  // Con imagen propia no se muestra la foto del proveedor.
  const propias = fila.fotos.filter((x) => x.startsWith("/img/"));
  if (propias.length) fila.fotos = propias;
  // 14/11: la foto real de la mesa de fraccionado («así te llega») como segunda foto, o primera en la miel.
  const real = fotoRealProducto(fila.codigo);
  if (real && !fila.fotos.includes(real)) {
    const base = fila.fotos.length ? fila.fotos : fila.fotoUrl ? [fila.fotoUrl] : [];
    fila.fotos = REAL_PRIMERO.has(fila.codigo) ? [real, ...base] : [...base, real];
  }
  const video = videoProducto(fila.codigo);
  if (video && !fila.fotos.includes(video)) {
    const base = fila.fotos.length ? fila.fotos : fila.fotoUrl ? [fila.fotoUrl] : [];
    fila.fotos = [base[0], video, ...base.slice(1)].filter(Boolean) as string[];
  }
  const p = aTienda(fila, cfg);
  // Sin stock por ahora: la ficha queda (el link no se rompe), pero sin «Agregar» y con aviso por WhatsApp.
  const sinStock = fila.estado === "SIN_STOCK";
  // Si el panel no tiene el texto cargado, se usa el del catálogo: en los mixes de la casa es lo que trae
  // la bolsa, y sin eso el cliente pregunta «¿qué lleva?» y se va.
  const porQue = fila.porQueLoElegimos ?? PRODUCTOS_PROVEEDORES.find((x) => x.codigo === fila.codigo)?.porQueLoElegimos ?? null;
  // «Venta sugerida / Ganás» es un dato de reventa: solo tiene sentido en bolsones y presentaciones de negocio.
  // En un paquete hogareño una familia lo lee como «me están cobrando con margen de reventa».
  const esBolson = /bols[oó]n|caja x|\b(5|10|20|25) ?(kg|kilos?)\b/i.test(`${p.presentacion} ${p.producto}`);
  const reventa = esBolson ? precioSugerido(p.precio, cfg.recargoSugeridoPct) : null;
  const porUnidad = precioPorUnidadBase(p.precio, p.contenido, p.unidad);
  // Qué aporta (la Nutri): solo para los productos de los que sabemos qué llevan.
  const nutri = nutrientesDe(p.codigo);
  // 16/11 (Santiago): cada producto con su dato, sus tips y una idea de cocina, además de la Nutri y las recetas.
  const viva = fichaViva({ producto: p.producto, categoria: p.categoria });
  // 24/11 (Santiago): la ficha cuenta el producto, qué aporta y cómo usarlo, arriba y a la vista.
  const editorial = fichaEditorial({ codigo: p.codigo, producto: p.producto, categoria: p.categoria, porQue });
  const tipsLibres = viva.tips.filter((t) => !editorial.uso.includes(t.replace(/[.!?]$/, "")));
  const recetasPropias = recetasDe(p.codigo);
  const recetas = (recetasPropias.length ? recetasPropias : RECETAS.filter((r) => viva.recetas?.includes(r.slug))).slice(0, 3);
  const [combos, relacionados] = await Promise.all([
    combosTienda({ tipo: "COMBO", activo: true, items: { some: { codigo: p.codigo } } }),
    productosTienda({ where: { categoria: p.categoria, codigo: { not: p.codigo } }, take: 8 }),
  ]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.producto} ${p.presentacion}`,
    sku: p.codigo,
    ...(marcaVisible(p.marca) ? { brand: { "@type": "Brand", name: p.marca } } : {}),
    category: p.categoria,
    description: descripcionLd(`${p.producto} ${p.presentacion}`, p.categoria, porQue),
    image: imagenesLd(urlSitio(), fila.fotos.filter((f) => !f.endsWith(".mp4")), fila.fotoUrl),
    offers: {
      "@type": "Offer",
      price: p.precio.toFixed(2),
      priceCurrency: "ARS",
      availability: sinStock ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "Acopio Saludable" },
      url: `${urlSitio()}/producto/${encodeURIComponent(p.codigo)}`,
    },
  };
  const migas = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Catálogo", item: `${urlSitio()}/catalogo` },
      { "@type": "ListItem", position: 2, name: p.categoria, item: `${urlSitio()}/catalogo?categoria=${encodeURIComponent(p.categoria)}` },
      { "@type": "ListItem", position: 3, name: p.producto },
    ],
  };

  return (
    <div className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, migas]).replace(/</g, "\\u003c") }} />
      <Medir evento="ver_producto" ids={[p.codigo]} valor={p.precio} />
      <nav className="!-mt-3 -mb-8 md:-mb-3 flex flex-wrap items-center text-sm text-stone-600" aria-label="Ubicación">
        <Link href="/catalogo" className="flex min-h-[48px] items-center underline underline-offset-4">Catálogo</Link>
        <span className="px-1.5">/</span>
        <Link href={`/catalogo?categoria=${encodeURIComponent(p.categoria)}`} className="flex min-h-[48px] items-center underline underline-offset-4">{p.categoria}</Link>
      </nav>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-10">
        <Galeria fotos={fila.fotos.length ? fila.fotos : fila.fotoUrl ? [fila.fotoUrl] : []} alt={`${p.producto} ${p.presentacion}`} etiqueta={p.categoria} />
        <div className="space-y-5">
          <div>
            {p.marca && !/^sin /i.test(p.marca) && <p className="text-sm font-semibold text-acopio-600">{p.marca}</p>}
            <h1 className="font-display text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">{p.producto}</h1>
            <p className="mt-1.5 text-stone-600">{p.presentacion}</p>
            {p.encargo && <p className="mt-2 inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Por encargo · llega en 24 a 48 hs</p>}
            {p.sinTacc && (
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
                <Link href="/sin-tacc" className="inline-flex min-h-[48px] items-center"><span className="chip bg-acopio-900 px-3 py-1.5 text-sm text-white">Sin TACC</span></Link>
                Rotulado por el fabricante. Verificá el logo oficial en el envase.
              </p>
            )}
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-ficha">
            <p className="font-display text-4xl font-extrabold leading-none tabular-nums">{pesos(p.precio)}</p>
            {/* En un envase de 1 kg o 1 L el «por kilo» repite el precio: se saca y la línea queda para subir los botones. */}
            {porUnidad && p.contenido !== 1000 && <p className="mt-1.5 text-xs tabular-nums text-stone-500">Equivale a {pesos(porUnidad.valor)} {porUnidad.etiqueta}</p>}
            {p.transferencia && <p className="mt-2 text-sm font-semibold text-acopio-600">{cfg.descuentoTransferenciaPct}% menos si pagás por transferencia</p>}
            {reventa && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-acopio-100 px-3.5 py-2.5 text-sm">
                <span>Venta sugerida <b className="tabular-nums">{pesos(reventa.sugerido)}</b></span>
                <span className="font-semibold text-acopio-700">Ganás <span className="tabular-nums">{pesos(reventa.ganancia)}</span> por unidad</span>
              </div>
            )}
            {sinStock ? (
              <>
                <p className="mt-4 rounded-xl bg-tierra-100 px-3.5 py-3 text-sm text-stone-800" role="status">
                  <b>Sin stock por ahora.</b> No lo podemos armar esta semana. Escribinos y te avisamos cuando vuelva.
                </p>
                <EnlaceWhatsapp
                  mensaje={`Hola! Vi que ${p.producto} ${p.presentacion} está sin stock. ¿Me avisan cuando vuelva?`}
                  className="btn-whatsapp mt-2 w-full"
                  medirComo="whatsapp_desde_ficha"
                >
                  Avisame cuando vuelva
                </EnlaceWhatsapp>
                <Link href="/catalogo" className="btn-sec mt-2 w-full">Ver lo que hay en el catálogo</Link>
              </>
            ) : (
              <>
                <BotonAgregar id={p.codigo} etiqueta="Agregar al pedido" className="mt-4" />
                {/* A la par de agregar: el mensaje llega con producto, cantidad y precio, y se contesta de una. */}
                <EnlaceWhatsapp
                  mensaje={`Hola! Quiero pedir:\n• 1 × ${p.producto} ${p.presentacion}: ${pesos(p.precio)}${p.encargo ? " (por encargo)" : ""}\n¿Me ayudás con el pedido?`}
                  className="btn-whatsapp mt-2 w-full"
                  medirComo="whatsapp_desde_ficha"
                >
                  Pedir por WhatsApp
                </EnlaceWhatsapp>
              </>
            )}
            <BotonCompartir etiqueta="Compartir" texto={`Mirá ${p.producto} ${p.presentacion} en Acopio Saludable:`} ruta={`/producto/${encodeURIComponent(p.codigo)}`} className="btn-sec mt-2 w-full" />
            {!sinStock && (p.encargo ? (
              <p className="mt-3 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" role="note">
                <b>Por encargo:</b> no lo tenemos en el depósito. Lo pedimos con tu compra y te llega en 24 a 48 hs, en el reparto del mediodía.
              </p>
            ) : <AvisoRepartoHoy className="mt-3" />)}
            <p className="mt-3 text-xs text-stone-600">{lineaCompraMinima(cfg)}</p>
            {p.categoria === "Congelados" && <p className="mt-3 rounded-xl bg-tierra-100 px-3.5 py-2.5 text-sm text-stone-700"><b>Producto congelado:</b> solo se entrega en Villa Carlos Paz y el sur de Punilla. No se envía por correo.</p>}
            <Plazos propia={cfg.entregaPropiaActiva} plazoPropia={cfg.plazoEntregaPropia} costoZona={costoEntregaZona(cfg)} zonaPaga={zonaPagaDe(cfg.tabla)} className="mt-3 border-t border-tierra-200 pt-3 text-stone-700" />
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-stone-600">Presentación</dt><dd>{p.presentacion}</dd>
            <dt className="text-stone-600">Formato</dt><dd>{p.formato}</dd>
            {p.contenido && (<><dt className="text-stone-600">Contenido</dt><dd>{p.contenido} {p.unidad}</dd></>)}
            <dt className="text-stone-600">Código</dt><dd className="tabular-nums">{p.codigo}</dd>
          </dl>
          {(fila.nichos.length > 0 || fila.objetivos.length > 0) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {NICHOS.filter((n) => fila.nichos.includes(n.id)).map((n) => (
                <Link key={n.id} href={`/nichos/${n.id}`} className="inline-flex min-h-[48px] items-center rounded-full bg-white px-4 text-sm font-semibold text-acopio-900 shadow-ficha hover:bg-acopio-900 hover:text-white">{n.nombre}</Link>
              ))}
              {OBJETIVOS.filter((o) => fila.objetivos.includes(o.id)).map((o) => (
                <Link key={o.id} href={`/objetivos/${o.id}`} className="inline-flex min-h-[48px] items-center rounded-full bg-acopio-100 px-4 text-sm font-semibold text-acopio-700 hover:bg-acopio-600 hover:text-white">{o.nombre}</Link>
              ))}
            </div>
          )}
          {p.esSuplemento && <AvisoSuplementos />}
        </div>
      </div>

      <section className="rounded-3xl bg-white p-5 shadow-ficha sm:p-8" aria-labelledby="editorial-titulo">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-acopio-700">{p.categoria}</p>
        <h2 id="editorial-titulo" className="sr-only">{p.producto}: qué es, qué aporta y cómo usarlo</h2>
        <div className={`mt-4 grid gap-6 md:gap-0 md:divide-x md:divide-tierra-200 ${editorial.aporta ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <div className="md:pr-8">
            <h3 className="font-display text-2xl font-bold leading-tight">El producto</h3>
            <p className="mt-2 leading-relaxed text-stone-700">{editorial.producto}</p>
          </div>
          {editorial.aporta && (
            <div className="border-t border-tierra-200 pt-6 md:border-t-0 md:px-8 md:pt-0">
              <h3 className="font-display text-2xl font-bold leading-tight">Qué aporta</h3>
              <p className="mt-2 leading-relaxed text-stone-700">{editorial.aporta}</p>
            </div>
          )}
          <div className="border-t border-tierra-200 pt-6 md:border-t-0 md:pl-8 md:pt-0">
            <h3 className="font-display text-2xl font-bold leading-tight">Cómo usarlo</h3>
            <p className="mt-2 leading-relaxed text-stone-700">{editorial.uso}</p>
          </div>
        </div>
        {!sinStock && (
          <div className="mt-6 flex flex-col gap-2 border-t border-tierra-200 pt-5 sm:flex-row sm:items-center">
            <BotonAgregar id={p.codigo} etiqueta={`Agregar · ${pesos(p.precio)}`} className="sm:w-auto sm:min-w-[16rem]" />
            <p className="text-xs text-stone-600">{p.encargo ? "Por encargo: llega en 24 a 48 hs." : "Lo sumamos a tu pedido el día que sale."}</p>
          </div>
        )}
      </section>

      {nutri && <PanelNutri n={nutri} producto={`${p.producto} ${p.presentacion}`} />}

      <section className="rounded-3xl bg-white p-4 shadow-ficha sm:p-6" aria-labelledby="viva-titulo">
        <h2 id="viva-titulo" className="font-display text-xl font-bold">Para sacarle el jugo</h2>
        {!editorial.producto.startsWith(viva.dato.replace(/[.!?]$/, "")) && <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-sm text-stone-800"><b>¿Sabías?</b> {viva.dato}</p>}
        <div className={`mt-4 grid gap-4 ${tipsLibres.length ? "md:grid-cols-2" : ""}`}>
          {tipsLibres.length > 0 && (
            <ul className="space-y-2 text-sm text-stone-700">
              {tipsLibres.map((t) => (
                <li key={t} className="flex gap-2"><span aria-hidden className="text-acopio-600">✓</span><span>{t}</span></li>
              ))}
            </ul>
          )}
          <div className="rounded-2xl bg-acopio-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-acopio-700">Idea para hoy</p>
            <p className="mt-1 font-display text-lg font-bold leading-tight">{viva.idea.titulo}</p>
            <p className="mt-1 text-sm text-stone-700">{viva.idea.como}</p>
          </div>
        </div>
      </section>

      {recetas.length > 0 && (
        // 12/11 (Santiago): cada producto con sus recetas, para que sepa qué hacer con lo que compra.
        <section>
          <TituloSeccion href="/recetas" enlace="Todas las recetas">Qué hacer con esto</TituloSeccion>
          <ul className="grid gap-3 sm:grid-cols-3">
            {recetas.map((r) => (
              <li key={r.slug}>
                <Link href={`/recetas/${r.slug}`} className="group flex h-full flex-col rounded-2xl bg-white p-4 shadow-ficha">
                  <span className="text-xs font-semibold text-acopio-600">{r.momento} · {tiempoTexto(r)}</span>
                  <span className="mt-1 font-display text-lg font-bold leading-tight group-hover:underline">{r.titulo}</span>
                  <span className="mt-1 text-sm text-stone-600">{r.bajada}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {combos.filter((c) => c.disponible).length > 0 && (
        <section>
          <TituloSeccion>Combos que lo incluyen</TituloSeccion>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{combos.filter((c) => c.disponible).map((c) => <TarjetaCombo key={c.slug} c={c} />)}</div>
        </section>
      )}
      {relacionados.length > 0 && (
        <section>
          <TituloSeccion href={`/catalogo?categoria=${encodeURIComponent(p.categoria)}`} enlace="Ver más">También en {p.categoria}</TituloSeccion>
          <RielProductos productos={relacionados} />
        </section>
      )}
    </div>
  );
}
