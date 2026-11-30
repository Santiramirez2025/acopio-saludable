"use client";
// Recorrido del «Punto de Acopio»: a medida que bajás, el tablero de la izquierda va armando el kit
// (en el celular, cada paso trae su propia tarjeta). La calculadora usa la misma cuenta que lib/punto-acopio.
import { useEffect, useRef, useState } from "react";

type Paso = { id: string; titulo: string; texto: string; foto?: string; icono?: string };

export function Tablero({ pasos, items }: { pasos: Paso[]; items: { icono: string; nombre: string; detalle: string; desde: number }[] }) {
  const [activo, setActivo] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActivo(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((r) => r && obs.observe(r));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="hidden md:block">
        <div className="sticky top-36 rounded-3xl bg-acopio-900 p-6 text-white shadow-ficha">
          <div className="text-xs font-bold uppercase tracking-widest text-sol">Tu kit, armándose</div>
          <ul className="mt-4 space-y-2">
            {items.map((it) => {
              const listo = activo >= it.desde;
              return (
                <li
                  key={it.nombre}
                  className={`flex items-start gap-3 rounded-2xl p-3 transition-all duration-500 ${listo ? "translate-x-0 bg-white/10 opacity-100" : "-translate-x-2 opacity-25"}`}
                >
                  <span className="text-2xl" aria-hidden>{it.icono}</span>
                  <span>
                    <span className="block font-semibold leading-tight">{it.nombre}</span>
                    <span className="block text-sm text-white/70">{it.detalle}</span>
                  </span>
                  {listo && <span className="ml-auto text-sol" aria-label="incluido">✓</span>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <ol className="space-y-6">
        {pasos.map((p, i) => (
          <li
            key={p.id}
            data-i={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={`rounded-3xl border bg-white p-6 transition-all duration-500 md:min-h-[38vh] ${activo === i ? "border-acopio-500 shadow-ficha" : "border-stone-200"}`}
          >
            <div className="text-sm font-bold text-acopio-600">Paso {i + 1}</div>
            <h3 className="mt-1 text-balance font-display text-2xl font-black leading-tight text-acopio-900">{p.titulo}</h3>
            <p className="mt-3 text-pretty text-stone-700">{p.texto}</p>
            {p.foto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.foto} alt="" loading="lazy" className="mt-4 aspect-[16/10] w-full rounded-2xl object-cover" />
            )}
            {!p.foto && p.icono && (
              <div className="mt-4 flex aspect-[16/7] w-full items-center justify-center rounded-2xl bg-gradient-to-br from-acopio-100 to-amber-100 text-7xl" aria-hidden>
                {p.icono}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Calculadora({ porKilo }: { porKilo: number }) {
  const [kilos, setKilos] = useState(10);
  const mes = Math.round((porKilo * kilos * 4.3) / 1000) * 1000;
  const clientes = Math.max(1, Math.round(kilos / 1.5));
  const f = (n: number) => "$" + n.toLocaleString("es-AR");
  return (
    <div className="rounded-3xl bg-acopio-900 p-6 text-white md:p-8">
      <label htmlFor="kilos" className="block font-display text-xl font-black">
        ¿Cuántos kilos vendés por semana?
      </label>
      <div className="mt-4 flex items-center gap-4">
        <input
          id="kilos"
          type="range"
          min={3}
          max={60}
          step={1}
          value={kilos}
          onChange={(e) => setKilos(Number(e.target.value))}
          className="w-full accent-[#FFC83D]"
        />
        <output className="w-32 shrink-0 whitespace-nowrap text-right font-display text-3xl font-black tabular-nums">{kilos} kg</output>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/10 p-4">
          <div className="text-sm text-white/70">Te queda por mes</div>
          <div className="font-display text-3xl font-black text-sol tabular-nums">{f(mes)}</div>
        </div>
        <div className="rounded-2xl bg-white/10 p-4">
          <div className="text-sm text-white/70">Ganás por kilo, en promedio</div>
          <div className="font-display text-3xl font-black tabular-nums">{f(Math.round(porKilo / 100) * 100)}</div>
        </div>
        <div className="rounded-2xl bg-white/10 p-4">
          <div className="text-sm text-white/70">Son más o menos</div>
          <div className="font-display text-3xl font-black tabular-nums">{clientes} clientes</div>
          <div className="text-sm text-white/70">por semana, de 1,5 kg cada uno</div>
        </div>
      </div>
      <p className="mt-4 text-sm text-white/60">Cuenta con los precios sugeridos y la mezcla que más se vende (mix, pasas, maní, granola y algo de nuez y ciruelas). Es una estimación, no una promesa: depende de cuánto vendas.</p>
    </div>
  );
}
