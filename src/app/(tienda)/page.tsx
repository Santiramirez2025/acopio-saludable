import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { leerConfig } from "@/lib/config";
import { AVISO_SIN_TACC, WHERE_SIN_TACC, wherePublicado } from "@/lib/filtros-producto";
import { combosTienda, productosTienda, type ComboTienda, type ProductoTienda } from "@/lib/tienda";
import { pesos } from "@/lib/precios";
import { Foto } from "@/components/Foto";
import { BotonAgregar } from "@/components/Carrito";
import { DestacadoComboInicio, DestacadoInicio } from "@/components/DestacadoInicio";
import { DESTACADO_PRODUCTO, DESTACADO_SI_FALTA, elegirDestacado } from "@/lib/destacado-inicio";
import { ElegidorInicio, type GrupoInicio } from "@/components/ElegidorInicio";
import { whatsappTienda } from "@/components/Whatsapp";
import { GONDOLAS } from "@/lib/gondolas";
import { KIT_REGALO } from "@/lib/punto-acopio";
import { temporadaActual } from "@/lib/temporada";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// 19/12 (Santiago, por voz): «la gente está harta de leer… que elijan opciones y vaya filtrando», «tipo una
// aplicación, que encuentre fácil lo que tenemos en los anuncios», «lo más simple posible, pero con los productos
// que más pide la gente», «que se sienta como que ya está haciendo el pedido».
// Analítica del panel (28/10 al 18/12): 1.058 vistas del inicio y solo 17 «Agregar» desde acá; el catálogo, con
// fotos y botón, sacó 104. Casi todos los pedidos entran por el anuncio del Trío («3 kilos»).
// Por eso: arriba el Trío con un toque para agregar, abajo botones con foto que filtran sin salir de la página.

// Lo que más se pide (pedidos reales, 45 días al 18/12): el Trío lejos primero, después la Despensa de 4 kilos.
const COMBOS_MAS_PEDIDOS = ["trio-de-frutos-secos", "despensa-4-kilos", "alacena-de-frutos-secos", "trio-del-desayuno"];
const TRIO = COMBOS_MAS_PEDIDOS[0];

// Las opciones del elegidor: el nombre corto que se lee en el botón y qué góndolas trae.
const OPCIONES: { id: string; nombre: string; categorias: string[]; foto: string }[] = [
  { id: "frutos-secos", nombre: "Frutos secos", categorias: ["Frutos secos y mix"], foto: "/img/combos/alacena-de-frutos-secos.webp" },
  { id: "datiles-pasas", nombre: "Dátiles y pasas", categorias: ["Frutas desecadas"], foto: "/img/gondolas/frutas-desecadas.webp" },
  { id: "desayuno", nombre: "Desayuno", categorias: ["Cereales y granolas", "Semillas y granos"], foto: "/img/gondolas/cereales.webp" },
  { id: "infusiones", nombre: "Café y yerba", categorias: ["Café, yerba e infusiones"], foto: "/img/gondolas/infusiones.webp" },
];

const WA_KIT = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"}?text=${encodeURIComponent(`Hola, quiero el Kit Regalo de Navidad (${pesos(KIT_REGALO.precio)}). ¿Cómo lo pido? #kit-regalo`)}`;

const conFoto = { fotoUrl: { not: null } };
const masVendidos = [{ vendidos: "desc" as const }, { gancho: "desc" as const }, { codigo: "asc" as const }];

/** Nombre corto para el chip de lo que trae el combo: «Dátiles», «Pasas de uva», «Mix Clásico». */
function corto(nombre: string): string {
  return nombre.replace(/ con carozo| negras sin semilla| sin semilla| con cajú y girasol| con cajú/gi, "").trim();
}

/** La primera pantalla: el combo de los anuncios, grande, con el precio y un solo botón. */
function HeroCombo({ c }: { c: ComboTienda }) {
  return (
    <section aria-labelledby="hero" className="fondo-oscuro -mx-4 -mt-5 bg-acopio-900 px-4 pb-5 pt-4 text-white md:mx-0 md:mt-0 md:rounded-3xl md:p-8">
      <div className="grid items-center gap-4 md:grid-cols-2 md:gap-8">
        <Link href={`/combos/${c.slug}`} className="relative block overflow-hidden rounded-2xl md:order-2">
          <Foto src={c.fotoUrl} alt={c.nombre} etiqueta=" " prioridad className="aspect-[16/11] w-full md:aspect-[4/3]" sizes="(max-width: 768px) 100vw, 520px" />
          <span className="chip absolute right-3 top-3 bg-sol px-3 py-1 text-[13px] font-extrabold text-acopio-900">⭐ El más pedido</span>
        </Link>
        <div className="min-w-0">
          <h1 id="hero" className="text-balance font-display text-[clamp(30px,8.5vw,52px)] font-extrabold leading-[.95] tracking-tight">
            3 kilos para todo el mes.
          </h1>
          <ul className="mt-3 flex flex-wrap gap-1" aria-label="Qué trae">
            {c.items.map((i) => (
              <li key={i.producto.codigo} className="flex items-center gap-1 rounded-full bg-white/10 py-0.5 pl-0.5 pr-2.5 text-[12px] font-semibold">
                <Foto src={i.producto.fotoUrl} alt="" etiqueta=" " className="h-6 w-6 rounded-full" sizes="24px" />
                {i.cantidad > 1 ? `${i.cantidad} × ` : ""}
                {corto(i.producto.producto)}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-end gap-3">
            <span className="font-display text-5xl font-extrabold leading-none tabular-nums text-sol">{pesos(c.precio)}</span>
            {c.ahorro > 0 && <span className="pb-1 text-base font-semibold tabular-nums text-white/60 line-through">{pesos(c.precioLista)}</span>}
          </div>
          <BotonAgregar tipo="combo" id={c.slug} etiqueta="Agregar al pedido" conCantidad={false} className="mt-4 w-full md:max-w-sm [&>button]:min-h-[56px] [&>button]:text-base" />
          <Link href={`/combos/${c.slug}`} className="mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold text-white/85 underline-offset-4 hover:underline">
            Ver qué trae →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default async function Home() {
  const cfg = await leerConfig();
  const publicado = wherePublicado(cfg.margenMinimoPct);
  const [combos, top, sinTacc, porOpcion, portadas, conteos, candidatos, waHref] = await Promise.all([
    combosTienda({ tipo: "COMBO", activo: true }),
    productosTienda({ where: conFoto, orderBy: masVendidos, take: 8 }),
    productosTienda({ where: { AND: [WHERE_SIN_TACC, conFoto] }, orderBy: masVendidos, take: 8 }),
    Promise.all(OPCIONES.map((o) => productosTienda({ where: { AND: [conFoto, { categoria: { in: o.categorias } }] }, orderBy: masVendidos, take: 8 }))),
    prisma.product.findMany({ where: { AND: [publicado, conFoto] }, distinct: ["categoria"], orderBy: [{ categoria: "asc" }, { gancho: "desc" }, { vendidos: "desc" }], select: { categoria: true, fotoUrl: true } }),
    prisma.product.groupBy({ by: ["categoria"], where: publicado, _count: true, orderBy: { _count: { categoria: "desc" } } }),
    productosTienda({ where: { codigo: { in: [DESTACADO_PRODUCTO, DESTACADO_SI_FALTA] } } }),
    whatsappTienda("Hola! Quiero hacer un pedido."),
  ]);
  const disponibles = combos.filter((c) => c.disponible);
  const deLosMasPedidos = COMBOS_MAS_PEDIDOS.map((s) => disponibles.find((c) => c.slug === s)).filter((c): c is ComboTienda => Boolean(c));
  const trio = deLosMasPedidos.find((c) => c.slug === TRIO) ?? null;
  // Si el Trío no se puede vender hoy (falta un producto), la primera pantalla vuelve a la tarjeta de siempre.
  const reemplazo = trio ? null : elegirDestacado<ProductoTienda, ComboTienda>(candidatos, combos);
  const temporada = temporadaActual();
  const deTemporada = temporada ? temporada.slugs.map((s) => disponibles.find((c) => c.slug === s)).filter((c): c is ComboTienda => Boolean(c)) : [];
  const otrosCombos = [...deTemporada, ...disponibles].filter((c, i, a) => a.indexOf(c) === i && !deLosMasPedidos.includes(c));

  const grupos: GrupoInicio[] = [
    { id: "mas-pedidos", nombre: "Lo más pedido", foto: "/img/combos/v3/trio-de-frutos-secos.webp", href: "/catalogo", combos: deLosMasPedidos.filter((c) => c.slug !== TRIO).slice(0, 1), productos: top.slice(0, 6) },
    { id: "combos", nombre: "Combos", foto: "/img/combos/v3/despensa-4-kilos.webp", href: "/combos", combos: [...deLosMasPedidos, ...otrosCombos].slice(0, 6), productos: [] },
    ...OPCIONES.map((o, i) => ({ id: o.id, nombre: o.nombre, foto: o.foto, href: `/catalogo?categoria=${encodeURIComponent(o.categorias[0])}`, combos: [], productos: porOpcion[i] })),
    { id: "sin-tacc", nombre: "Sin TACC", foto: "/img/portadas/sin-tacc.webp", href: "/sin-tacc", combos: [], productos: sinTacc, aviso: AVISO_SIN_TACC },
  ];

  const portada = new Map(portadas.map((p) => [p.categoria, p.fotoUrl]));
  const categorias = conteos.filter((c) => c.categoria !== "Sin categoría");
  const confianza: [string, string, string | null][] = [
    ["🚚", "Te lo llevamos a tu casa", "/envios"],
    ["🌱", "Mercadería nueva cada semana", "/nosotros"],
    ["💬", "Te atendemos por WhatsApp", waHref],
  ];

  return (
    <div className="space-y-8 md:space-y-12">
      {trio ? (
        <HeroCombo c={trio} />
      ) : (
        <section className="fondo-oscuro -mx-4 -mt-5 bg-acopio-900 px-4 pb-5 pt-4 text-white md:mx-0 md:mt-0 md:rounded-3xl md:p-8">
          <h1 className="font-display text-[clamp(30px,8.5vw,52px)] font-extrabold leading-[.95] tracking-tight">Llená tu despensa de una sola vez.</h1>
          {reemplazo?.tipo === "producto" && <DestacadoInicio p={reemplazo.p} etiqueta="El más vendido" />}
          {reemplazo?.tipo === "combo" && <DestacadoComboInicio c={reemplazo.c} etiqueta="Combo de la semana" transferencia={null} />}
        </section>
      )}

      <ElegidorInicio grupos={grupos} />

      {/* Navidad: el Kit Regalo sigue a un toque, en una tarjeta y no en toda la pantalla. */}
      {temporada?.id === "navidad" && (
        <section aria-labelledby="kit-regalo" className="fondo-oscuro overflow-hidden rounded-3xl bg-[#8f0d22] text-white">
          <div className="grid grid-cols-[42%_1fr] items-center sm:grid-cols-[220px_1fr]">
            <Link href="/punto-de-acopio" className="relative block" aria-label="Ver el Kit Regalo">
              <Foto src="/img/kit/kit-regalo-navidad.jpg" alt="" etiqueta=" " className="aspect-square w-full" sizes="(max-width: 640px) 42vw, 220px" />
            </Link>
            <div className="flex min-w-0 flex-col justify-center p-4">
              <span className="chip w-fit bg-amber-200 text-[#5c0815]">🎄 Regalo de Navidad</span>
              <h2 id="kit-regalo" className="mt-2 font-display text-xl font-extrabold leading-tight sm:text-2xl">Kit Regalo: su primer negocio</h2>
              <p className="mt-1 text-[13px] text-white/85">10 kg + balanza con bowl</p>
              <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-amber-200">{pesos(KIT_REGALO.precio)}</p>
              <a href={WA_KIT} className="mt-2 inline-flex min-h-[48px] w-fit items-center rounded-full bg-amber-200 px-5 text-sm font-bold text-[#5c0815] hover:bg-amber-100">
                Lo quiero
              </a>
            </div>
          </div>
        </section>
      )}

      {categorias.length > 0 && (
        <section aria-labelledby="gondolas">
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 id="gondolas" className="font-display text-2xl font-extrabold tracking-tight text-acopio-900">Todas las góndolas</h2>
            <Link href="/catalogo" className="-my-2 flex min-h-[48px] items-center text-sm font-semibold text-acopio-600 underline underline-offset-4">Ver todo</Link>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {categorias.map((c) => (
              <Link key={c.categoria} href={`/catalogo?categoria=${encodeURIComponent(c.categoria)}`} className="group overflow-hidden rounded-2xl bg-white shadow-ficha active:scale-[.98]">
                <Foto src={GONDOLAS[c.categoria]?.img ?? portada.get(c.categoria) ?? null} alt="" etiqueta=" " className="aspect-square w-full" sizes="(max-width: 640px) 31vw, 180px" />
                <p className="line-clamp-2 px-2 py-2 text-[13px] font-semibold leading-tight group-hover:underline">{c.categoria}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Lo que da confianza, en íconos y pocas palabras. */}
      <section aria-label="Cómo comprás" className="grid grid-cols-3 gap-2 text-center">
        {confianza.map(([e, t, h]) => {
          const contenido = (
            <>
              <span className="block text-2xl" aria-hidden="true">{e}</span>
              <span className="mt-1 block text-[12px] font-semibold leading-tight text-acopio-900">{t}</span>
            </>
          );
          if (!h) return <div key={t} className="rounded-2xl bg-acopio-50 px-2 py-3">{contenido}</div>;
          return h.startsWith("/") ? (
            <Link key={t} href={h} className="rounded-2xl bg-acopio-50 px-2 py-3 hover:bg-acopio-100">{contenido}</Link>
          ) : (
            <a key={t} href={h} target="_blank" rel="noopener noreferrer" data-medir="whatsapp_desde_inicio" className="rounded-2xl bg-acopio-50 px-2 py-3 hover:bg-acopio-100">{contenido}</a>
          );
        })}
      </section>
    </div>
  );
}
