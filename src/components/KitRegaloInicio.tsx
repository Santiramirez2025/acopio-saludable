// Portada de Navidad (Santiago, 3/12: «el foco principal ahora es este kit… lo primero que ves»).
// Una sola idea, un precio y un botón: sin fricción. Los números salen de lib/punto-acopio.ts.
import Link from "next/link";
import { KIT_REGALO, cuentasPaquete } from "@/lib/punto-acopio";
import { pesos } from "@/lib/precios";

const WA = (texto: string) => `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"}?text=${encodeURIComponent(texto)}`;
const LUCES = ["#ffd166", "#ef476f", "#06d6a0", "#ffd166", "#118ab2", "#ef476f", "#06d6a0", "#ffd166", "#118ab2", "#ef476f", "#06d6a0", "#ffd166", "#118ab2", "#ef476f"];

/** Guirnalda de luces: decoración, no dice nada. */
export function Guirnalda() {
  return (
    <div aria-hidden="true" className="pointer-events-none flex justify-between px-3">
      {LUCES.map((c, i) => (
        <span key={i} className="block h-3 w-2.5 rounded-b-full motion-safe:animate-pulse" style={{ background: c, marginTop: i % 2 ? 6 : 0, animationDelay: `${(i % 4) * 0.4}s`, boxShadow: `0 0 10px ${c}` }} />
      ))}
    </div>
  );
}

export function KitRegaloInicio() {
  const r = cuentasPaquete(KIT_REGALO.kilos, KIT_REGALO.precio);
  return (
    <section aria-labelledby="kit-regalo" className="fondo-oscuro relative isolate -mx-4 -mt-5 overflow-hidden bg-[#8f0d22] px-4 pb-7 text-white md:mx-0 md:mt-0 md:rounded-3xl md:px-10 md:pb-10">
      <Guirnalda />
      <div className="mt-5 grid grid-cols-1 items-center gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
        <div className="min-w-0">
          <span className="chip bg-amber-200 text-[#5c0815]">🎄 El regalo de esta Navidad</span>
          <h2 id="kit-regalo" className="mt-3 text-balance font-display text-[clamp(32px,9vw,40px)] font-extrabold leading-none tracking-tight sm:text-6xl">
            Regalale su primer negocio.
          </h2>
          <p className="mt-3 max-w-lg text-[16px] text-white/90 sm:text-[18px]">
            10 kilos de frutos secos, una balanza con bowl y todo para fraccionar y vender. Vendiéndolo en bolsitas recupera {pesos(r.venta500)} y se queda con la balanza.
          </p>
          <div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3">
            <div>
              <div className="font-display text-5xl font-extrabold tabular-nums text-amber-200">{pesos(KIT_REGALO.precio)}</div>
              <div className="text-sm text-white/80">+ envío · lo pagás cuando te llega</div>
            </div>
            <a href={WA(`Hola, quiero el Kit Regalo de Navidad (${pesos(KIT_REGALO.precio)}). ¿Cómo lo pido? #kit-regalo`)} className="inline-flex min-h-[52px] items-center rounded-full bg-amber-200 px-7 text-base font-bold text-[#5c0815] hover:bg-amber-100">
              Lo quiero regalar
            </a>
          </div>
          <Link href="/punto-de-acopio" className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-white underline-offset-4 hover:underline">
            Ver qué trae el kit <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 text-center">
          {[
            ["10 kg", "de frutos secos y granola"],
            ["Balanza", "con bowl, de regalo adentro"],
            ["30 bolsas", "con precintos para vender"],
            ["Te lo llevamos", "Carlos Paz y Córdoba"],
          ].map(([a, b]) => (
            <li key={a} className="rounded-2xl bg-white/10 p-3.5">
              <div className="font-display text-xl font-extrabold text-amber-200 sm:text-2xl">{a}</div>
              <div className="text-[13px] leading-snug text-white/85">{b}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
