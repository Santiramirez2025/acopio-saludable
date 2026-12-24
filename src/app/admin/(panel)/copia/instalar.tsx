"use client";

import { useState } from "react";
import { prepararInstalacion } from "@/lib/copia/acciones";

export function InstalarCopia() {
  const [comando, setComando] = useState("");
  const [estado, setEstado] = useState<"" | "cargando" | "copiado" | "a-mano" | "error">("");

  async function copiar() {
    setEstado("cargando");
    // Safari solo deja copiar dentro del toque: se le pasa la promesa, no el texto ya resuelto.
    const texto = prepararInstalacion().then((c) => (setComando(c), c));
    try {
      if (typeof ClipboardItem !== "undefined") await navigator.clipboard.write([new ClipboardItem({ "text/plain": texto.then((c) => new Blob([c], { type: "text/plain" })) })]);
      else await navigator.clipboard.writeText(await texto);
      setEstado("copiado");
    } catch {
      setEstado(await texto.then(() => "a-mano" as const, () => "error" as const));
    }
  }

  return (
    <div className="tarjeta space-y-4">
      <ol className="list-decimal space-y-3 pl-5">
        <li>
          <button type="button" className="btn" onClick={copiar} disabled={estado === "cargando"}>{estado === "copiado" ? "Copiado ✓" : estado === "cargando" ? "Un segundo…" : "Copiar instalación"}</button>
        </li>
        <li>Apretá <b>⌘ + espacio</b>, escribí <b>Terminal</b> y dale Enter.</li>
        <li>Pegá con <b>⌘ + V</b> y dale Enter. Cuando termina, se abre la copia.</li>
      </ol>
      {estado === "a-mano" && <p className="text-sm text-stone-700">No se copió solo: seleccioná esta línea y copiala.</p>}
      {estado === "error" && <p className="text-sm text-red-700">No se pudo preparar. Recargá la página y probá de nuevo.</p>}
      {comando && <code className="block select-all overflow-x-auto rounded-lg bg-stone-100 p-3 text-xs">{comando}</code>}
      <p className="text-xs text-stone-600">Sirve por 30 minutos y para una sola Mac. Si la Mac avisa que se agregó un elemento en segundo plano, está bien: es la copia.</p>
    </div>
  );
}
