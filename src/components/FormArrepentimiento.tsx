"use client";

// Botón de arrepentimiento (Disp. 954/2025): sin registrarse, y el código de la solicitud sale en el acto.
import { useState } from "react";

export function FormArrepentimiento() {
  const [estado, setEstado] = useState<"listo" | "enviando" | { codigo: string } | { error: string }>("listo");
  async function enviar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const datos = Object.fromEntries(new FormData(ev.currentTarget).entries());
    setEstado("enviando");
    try {
      const r = await fetch("/api/arrepentimiento", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) });
      const j = (await r.json()) as { codigo?: string; error?: string };
      setEstado(j.codigo ? { codigo: j.codigo } : { error: j.error ?? "No pudimos registrarlo. Escribinos por WhatsApp." });
    } catch {
      setEstado({ error: "No pudimos registrarlo. Escribinos por WhatsApp." });
    }
  }
  if (typeof estado === "object" && "codigo" in estado)
    return (
      <div className="not-prose rounded-xl border border-emerald-700 bg-emerald-50 p-4 text-stone-800" role="status">
        <p className="font-semibold">Recibimos tu solicitud de arrepentimiento.</p>
        <p className="mt-1">Tu código es <strong className="font-mono">{estado.codigo}</strong>. Guardalo: con ese código seguimos el trámite.</p>
        <p className="mt-1">Te escribimos para coordinar la devolución y el reintegro.</p>
      </div>
    );
  const campo = "mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-base";
  return (
    <form onSubmit={enviar} className="not-prose grid gap-3 rounded-xl border border-stone-300 p-4">
      <label className="text-sm font-medium">Nombre y apellido<input name="nombre" required maxLength={80} autoComplete="name" className={campo} /></label>
      <label className="text-sm font-medium">WhatsApp o email para responderte<input name="contacto" required maxLength={120} className={campo} /></label>
      <label className="text-sm font-medium">Número de pedido (si lo tenés)<input name="pedido" maxLength={40} className={campo} /></label>
      <label className="text-sm font-medium">Qué querés devolver (opcional)<textarea name="detalle" maxLength={500} rows={2} className={campo} /></label>
      <input name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <button type="submit" disabled={estado === "enviando"} className="min-h-[48px] rounded-lg bg-stone-900 px-4 font-semibold text-white disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Quiero arrepentirme de mi compra"}
      </button>
      {typeof estado === "object" && "error" in estado && <p className="text-sm text-red-700" role="alert">{estado.error}</p>}
    </form>
  );
}
