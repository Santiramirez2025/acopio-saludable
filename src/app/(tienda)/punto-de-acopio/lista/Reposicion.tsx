"use client";
import { useState } from "react";

type Item = { codigo: string; nombre: string; precio: number; sugerido: number; opcional: boolean };
const pesos = (n: number) => `$ ${Math.round(n).toLocaleString("es-AR")}`;

export function Reposicion({ items, minimoKg, numero }: { items: Item[]; minimoKg: number; numero: string }) {
  const [kg, setKg] = useState<Record<string, number>>({});
  const total = items.reduce((s, i) => s + (kg[i.codigo] ?? 0) * i.precio, 0);
  const kilos = items.reduce((s, i) => s + (kg[i.codigo] ?? 0), 0);
  const ok = kilos >= minimoKg;
  const texto = [
    "Hola! Reposición Punto de Acopio:",
    ...items.filter((i) => (kg[i.codigo] ?? 0) > 0).map((i) => `• ${kg[i.codigo]} kg ${i.nombre} — ${pesos(kg[i.codigo] * i.precio)}`),
    `Total: ${pesos(total)} (${kilos} kg)`,
  ].join("\n");
  return (
    <div className="mt-6">
      <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white">
        <table className="w-full min-w-[520px] text-left">
          <thead className="bg-acopio-100 text-sm text-acopio-900">
            <tr>
              <th className="p-4">Producto</th>
              <th className="p-4 text-right">Tu precio x kg</th>
              <th className="p-4 text-right">Lo vendés a</th>
              <th className="p-4 text-right">Kilos</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {items.map((i) => (
              <tr key={i.codigo} className="border-t border-stone-100">
                <td className="p-4 font-semibold">
                  {i.nombre}
                  {i.opcional && <span className="ml-2 text-xs font-normal text-stone-500">según stock</span>}
                </td>
                <td className="p-4 text-right font-bold">{pesos(i.precio)}</td>
                <td className="p-4 text-right text-stone-600">{pesos(i.sugerido)}</td>
                <td className="p-4 text-right">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    aria-label={`Kilos de ${i.nombre}`}
                    className="w-20 rounded-xl border border-stone-300 px-2 py-1 text-right"
                    value={kg[i.codigo] ?? ""}
                    onChange={(e) => setKg({ ...kg, [i.codigo]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-acopio-50 p-4">
        <div className="tabular-nums">
          <div className="text-sm text-stone-600">{kilos} kg</div>
          <div className="text-2xl font-black text-acopio-900">{pesos(total)}</div>
          {!ok && <div className="text-sm text-stone-600">Faltan {minimoKg - kilos} kg para el mínimo</div>}
        </div>
        <a
          aria-disabled={!ok}
          href={ok ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : undefined}
          className={`rounded-full px-6 py-3 font-bold text-white ${ok ? "bg-acopio-600 hover:bg-acopio-700" : "cursor-not-allowed bg-stone-400"}`}
        >
          Pedir por WhatsApp
        </a>
      </div>
    </div>
  );
}
