"use client";
// Botón del panel: abre el WhatsApp de Santiago con el mensaje al cliente ya escrito.
// No envía nada ni cambia el pedido: él revisa el texto y toca Enviar en su teléfono.
import { useState } from "react";
import type { PlantillaWa } from "@/lib/wa-listo";

export default function WhatsappListo({ tel, plantillas }: { tel: string; plantillas: PlantillaWa[] }) {
  const [texto, setTexto] = useState(plantillas[0]?.texto ?? "");
  const link = `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  return (
    <div className="rounded-xl border border-[#25D366]/40 bg-[#25D366]/5 p-2">
      <div className="flex flex-wrap gap-1.5">
        {plantillas.map((p) => (
          <button key={p.id} type="button" onClick={() => setTexto(p.texto)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${texto === p.texto ? "border-[#25D366] bg-[#25D366] text-white" : "border-stone-300 bg-white text-stone-700"}`}>
            {p.etiqueta}
          </button>
        ))}
      </div>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3}
        className="mt-2 w-full rounded-lg border border-stone-300 px-2 py-1.5 text-sm" aria-label="Mensaje para el cliente" />
      <a href={link} target="_blank" rel="noopener noreferrer"
        className="mt-1 flex min-h-12 items-center justify-center rounded-xl bg-[#25D366] px-3 py-2 text-center text-sm font-semibold text-white">
        📲 Abrir WhatsApp con este mensaje
      </a>
      <p className="mt-1 text-[11px] text-stone-600">Se abre tu WhatsApp con el texto escrito. No sale nada hasta que tocás Enviar.</p>
    </div>
  );
}
