"use client";

// 19/12 (Santiago, por voz): «la gente está harta de leer… que elijan opciones y vaya filtrando lo que quiera».
// La portada pasa a funcionar como una app: una fila de botones con foto y, abajo, los productos de esa opción
// con el botón de agregar. Cambiar de opción no recarga la página ni mueve al cliente de lugar.
import { useState } from "react";
import Link from "next/link";
import { Foto } from "./Foto";
import { AgregarRapido, BotonAgregar } from "./Carrito";
import { pesos } from "@/lib/precios";
import type { ComboTienda, ProductoTienda } from "@/lib/tienda";

export type GrupoInicio = {
  id: string;
  nombre: string;
  foto: string | null;
  /** «Ver todo» de la opción: el catálogo ya filtrado. */
  href: string;
  combos: ComboTienda[];
  productos: ProductoTienda[];
  /** Una línea chica debajo de la grilla (el aviso sin TACC). */
  aviso?: string;
};

function Combo({ c }: { c: ComboTienda }) {
  return (
    <article className="col-span-2 flex min-w-0 gap-3 rounded-2xl bg-white p-2 shadow-ficha sm:col-span-1 sm:flex-col">
      <Link href={`/combos/${c.slug}`} className="relative block w-[44%] shrink-0 sm:w-full">
        <Foto src={c.fotoUrl ?? c.items[0]?.producto.fotoUrl ?? null} alt={c.nombre} etiqueta=" " className="aspect-square w-full rounded-xl sm:aspect-[4/3]" sizes="(max-width: 640px) 44vw, 280px" />
        {c.descuentoPct > 0 && <span className="chip absolute left-2 top-2 bg-sol font-bold text-acopio-900">−{Math.round(c.descuentoPct)}%</span>}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1 sm:px-1.5">
        <h3 className="line-clamp-2 font-display text-[17px] font-bold leading-tight">
          <Link href={`/combos/${c.slug}`} className="hover:underline">{c.nombre}</Link>
        </h3>
        <p className="mt-1 text-xs text-stone-600">{c.items.length} productos</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2 font-display text-2xl font-bold tabular-nums">
          {pesos(c.precio)}
          {c.ahorro > 0 && <span className="text-sm font-semibold text-stone-500 line-through">{pesos(c.precioLista)}</span>}
        </p>
        <BotonAgregar tipo="combo" id={c.slug} etiqueta="Agregar" conCantidad={false} className="mt-2 w-full" />
      </div>
    </article>
  );
}

function Producto({ p }: { p: ProductoTienda }) {
  return (
    <article className="flex min-w-0 flex-col rounded-2xl bg-white p-2 shadow-ficha">
      <Link href={`/producto/${encodeURIComponent(p.codigo)}`} className="relative block">
        <Foto src={p.fotoUrl} alt={`${p.producto} ${p.presentacion}`} etiqueta={p.categoria} className="aspect-square w-full rounded-xl" />
        {p.sinTacc && <span className="chip absolute left-2 top-2 bg-acopio-900 text-white">Sin TACC</span>}
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-2">
        <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug">
          <Link href={`/producto/${encodeURIComponent(p.codigo)}`} className="hover:underline">{p.producto}</Link>
        </h3>
        <p className="line-clamp-1 text-xs text-stone-600">{p.presentacion}</p>
        <p className="mt-auto pb-2 pt-1.5 font-display text-xl font-bold leading-none tabular-nums">{pesos(p.precio)}</p>
      </div>
      <AgregarRapido id={p.codigo} nombre={p.producto} />
    </article>
  );
}

export function ElegidorInicio({ grupos }: { grupos: GrupoInicio[] }) {
  const visibles = grupos.filter((g) => g.combos.length + g.productos.length > 0);
  const [elegido, setElegido] = useState(visibles[0]?.id ?? "");
  const g = visibles.find((x) => x.id === elegido) ?? visibles[0];
  if (!g) return null;
  return (
    <section aria-labelledby="que-buscas">
      <h2 id="que-buscas" className="font-display text-2xl font-extrabold tracking-tight text-acopio-900">¿Qué buscás?</h2>
      {/* Botones grandes con foto, como las categorías de una app de supermercado. */}
      <div role="tablist" aria-label="Elegí qué buscás" className="riel mt-3 gap-2 pb-3 md:mx-0 md:flex-wrap md:px-0">
        {visibles.map((x) => {
          const activo = x.id === g.id;
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={activo}
              aria-controls="eleccion"
              onClick={() => setElegido(x.id)}
              className={`flex w-[78px] shrink-0 snap-start flex-col items-center gap-1.5 rounded-2xl p-1.5 text-center transition active:scale-95 ${activo ? "bg-acopio-900 text-white" : "bg-white text-acopio-900 shadow-ficha"}`}
            >
              <span className={`block h-[62px] w-[62px] overflow-hidden rounded-xl ${activo ? "ring-2 ring-sol" : ""}`}>
                <Foto src={x.foto} alt="" etiqueta=" " className="h-full w-full" sizes="62px" />
              </span>
              <span className="line-clamp-2 text-[12px] font-bold leading-tight">{x.nombre}</span>
            </button>
          );
        })}
      </div>
      <div id="eleccion" role="tabpanel" aria-label={g.nombre} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {g.combos.map((c) => (
          <Combo key={c.slug} c={c} />
        ))}
        {g.productos.map((p) => (
          <Producto key={p.codigo} p={p} />
        ))}
      </div>
      {g.aviso && <p className="mt-2 text-xs text-stone-600">{g.aviso}</p>}
      <p className="mt-4 text-center">
        <Link href={g.href} className="btn-sec px-7">Ver todo en {g.nombre.toLowerCase()} →</Link>
      </p>
    </section>
  );
}
