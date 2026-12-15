"use client";
// Probar bot, textos editables y registro del acceso de agente. Llama a /api/admin/bot/* con la sesión del panel.
import { useEffect, useState } from "react";

type Caso = { id: string; titulo: string; ok: boolean; detalle: string; vio: string[] };
type Config = { textos: Record<string, string>; demoraMinSeg: number; demoraMaxSeg: number };
type DatosConfig = { config: Config; fabrica: Config; titulos: Record<string, string>; demora: { fabrica: { min: number; max: number }; tope: number } };

export function PanelBot() {
  const [casos, setCasos] = useState<Caso[] | null>(null);
  const [probando, setProbando] = useState(false);
  const [errorPrueba, setErrorPrueba] = useState("");
  const [datos, setDatos] = useState<DatosConfig | null>(null);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [demoraMin, setDemoraMin] = useState("");
  const [demoraMax, setDemoraMax] = useState("");
  const [aviso, setAviso] = useState("");
  const [registro, setRegistro] = useState<{ fecha: string; ruta: string }[]>([]);

  useEffect(() => {
    fetch("/api/admin/bot/config").then((r) => r.json()).then((d: DatosConfig) => {
      setDatos(d);
      setTextos(d.config.textos);
      setDemoraMin(String(d.config.demoraMinSeg));
      setDemoraMax(String(d.config.demoraMaxSeg));
    }).catch(() => setAviso("No se pudo leer la configuración"));
    fetch("/api/admin/bot/registro").then((r) => r.json()).then(setRegistro).catch(() => null);
  }, []);

  async function probar() {
    setProbando(true);
    setErrorPrueba("");
    try {
      const r = await fetch("/api/admin/bot/probar", { method: "POST" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Falló la prueba");
      setCasos(d.casos);
    } catch (e) {
      setErrorPrueba(e instanceof Error ? e.message : "Falló la prueba");
    } finally {
      setProbando(false);
    }
  }

  async function guardar() {
    setAviso("Guardando…");
    const r = await fetch("/api/admin/bot/config", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ textos, demoraMinSeg: demoraMin === "" ? null : Number(demoraMin.replace(",", ".")), demoraMaxSeg: demoraMax === "" ? null : Number(demoraMax.replace(",", ".")) }) });
    const d = await r.json().catch(() => ({}));
    setAviso(r.ok ? "Guardado. El bot lo usa en menos de un minuto." : d.error ?? "No se pudo guardar");
  }

  return (
    <>
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Probar bot</h2>
            <p className="text-sm text-stone-600">Corre 8 casos en el simulador. No le escribe a nadie.</p>
          </div>
          <button className="btn" onClick={probar} disabled={probando}>{probando ? "Probando…" : "▶ Probar bot"}</button>
        </div>
        {errorPrueba && <p className="text-sm text-red-700">{errorPrueba}</p>}
        {casos && (
          <>
            <p className="text-sm font-semibold">{casos.filter((c) => c.ok).length} de {casos.length} bien</p>
            <ul className="space-y-2">
              {casos.map((c) => (
                <li key={c.id} className={`rounded-xl p-3 text-sm ${c.ok ? "bg-emerald-50" : "bg-red-50"}`}>
                  <p className="font-semibold">{c.ok ? "✓" : "✗"} {c.titulo}</p>
                  <p className="text-stone-700">{c.detalle}</p>
                  {c.vio.length > 0 && <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white/70 p-2 font-sans text-xs text-stone-800">{c.vio.join("\n— — —\n")}</pre>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">Textos del bot</h2>
        <p className="text-sm text-stone-600">{"{nombre}"} pone «, Ana» si sabemos el nombre. Vacío vuelve al texto de fábrica.</p>
        {datos && Object.keys(datos.titulos).map((k) => (
          <label key={k} className="block space-y-1">
            <span className="text-sm font-medium">{datos.titulos[k]}</span>
            <textarea className="campo min-h-16 w-full" value={textos[k] ?? ""} placeholder={datos.fabrica.textos[k]} onChange={(e) => setTextos({ ...textos, [k]: e.target.value })} />
          </label>
        ))}
        {datos && (
          <div className="space-y-1">
            <span className="text-sm font-medium">Demora con «escribiendo…» (segundos, 0 a {datos.demora.tope})</span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>respuesta corta</span>
              <input className="campo w-20" inputMode="decimal" value={demoraMin} placeholder={String(datos.demora.fabrica.min)} onChange={(e) => setDemoraMin(e.target.value.replace(/[^\d.,]/g, ""))} />
              <span>larga</span>
              <input className="campo w-20" inputMode="decimal" value={demoraMax} placeholder={String(datos.demora.fabrica.max)} onChange={(e) => setDemoraMax(e.target.value.replace(/[^\d.,]/g, ""))} />
            </div>
            <span className="block text-xs text-stone-500">De fábrica, {datos.demora.fabrica.min} a {datos.demora.fabrica.max} s según el largo. Si el bot ya tardó en pensar, no espera más.</span>
          </div>
        )}
        <div className="flex items-center gap-3">
          <button className="btn" onClick={guardar} disabled={!datos}>Guardar</button>
          {aviso && <span className="text-sm text-stone-700">{aviso}</span>}
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">Lo que hizo el acceso de agente</h2>
        {registro.length === 0 ? (
          <p className="text-sm text-stone-600">Todavía nada.</p>
        ) : (
          <ul className="max-h-80 space-y-1 overflow-y-auto text-xs">
            {registro.map((r, i) => (
              <li key={i} className="flex gap-3"><span className="tabular-nums text-stone-500">{new Date(r.fecha).toLocaleString("es-AR", { timeZone: "America/Argentina/Cordoba" })}</span><span className="font-mono">{r.ruta}</span></li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
