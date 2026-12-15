"use client";
// Buscador de pedidos: filtra mientras escribís, sin apretar nada. «/» lo enfoca desde cualquier lado.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

export default function Buscador() {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [valor, setValor] = useState(params.get("q") ?? "");
  const [cargando, empezar] = useTransition();
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const atajo = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && t?.tagName !== "INPUT" && t?.tagName !== "TEXTAREA") { e.preventDefault(); campo.current?.focus(); }
    };
    window.addEventListener("keydown", atajo);
    return () => window.removeEventListener("keydown", atajo);
  }, []);

  useEffect(() => {
    const actual = params.get("q") ?? "";
    if (valor.trim() === actual.trim()) return;
    const espera = setTimeout(() => {
      const p = new URLSearchParams(params.toString());
      if (valor.trim()) p.set("q", valor.trim()); else p.delete("q");
      empezar(() => router.replace(`${ruta}${p.size ? `?${p}` : ""}`, { scroll: false }));
    }, 220);
    return () => clearTimeout(espera);
  }, [valor, params, ruta, router]);

  return (
    <div className="relative">
      <input
        ref={campo}
        type="search"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape") setValor(""); }}
        placeholder="Buscar: nombre, teléfono, AS-00283, calle, barrio o producto"
        aria-label="Buscar pedidos"
        autoComplete="off"
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 pr-10 text-base shadow-sm focus:border-acopio-600 focus:outline-none"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-stone-500">{cargando ? "…" : "🔍"}</span>
    </div>
  );
}
