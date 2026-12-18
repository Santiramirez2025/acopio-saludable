// Lista mayorista para negocios (dietéticas, almacenes, kioscos, gimnasios, cafés, cabañas): la que manda Leo.
// Precios de hoy con la escalera mayorista (−10% desde 5 kg, −15% desde 10 kg, −20% desde 25 kg con
// reposición semanal), con foto de cada producto. Se arma sola desde el catálogo: nunca queda vieja.
import type { Metadata } from "next";
import { productosTienda } from "@/lib/tienda";
import { pesos } from "@/lib/precios";
import { BOLSON_REVENTA, precioBolson, preciosMayoristas } from "@/lib/mayorista-precios";
import { CATEGORIAS_MAYORISTA } from "@/lib/mayorista-control";
import { costosReales } from "@/lib/mayorista-costos";

export const metadata: Metadata = {
  title: "Lista mayorista para negocios",
  description: "Frutos secos, mixes propios, frutas desecadas, semillas, cereales, harinas y especias por kilo para dietéticas, almacenes, kioscos y gimnasios de Carlos Paz, Punilla y Córdoba. Hasta 20% menos por volumen.",
  alternates: { canonical: "/mayorista" },
  openGraph: { images: ["/img/mayorista-og.png"] },
};
export const revalidate = 3600;

const CATEGORIAS = CATEGORIAS_MAYORISTA;
const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"}?text=${encodeURIComponent("Hola, tengo un negocio y quiero comprar por mayor #mayorista")}`;
const WA_BOLSON = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"}?text=${encodeURIComponent("Hola, quiero el bolsón de 10 kg para revender #mayorista")}`;

export default async function Mayorista() {
  const ps = (await productosTienda({ where: { categoria: { in: CATEGORIAS } } })).filter((p) => p.fotoUrl && p.precio > 0);
  // El costo se lee acá (servidor) solo para no vender debajo del piso; nunca llega a la página.
  // 15/12: con el costo real (el cargado o el nuevo de La Granja que espera aprobación, el mayor).
  const costos = await costosReales(ps.map((p) => p.codigo));
  const bolson = precioBolson(ps.map((p) => ({ producto: p.producto, presentacion: p.presentacion, precio: p.precio, costo: costos.get(p.codigo) ?? 0 })));
  const grupos = CATEGORIAS.map((c) => ({ c, ps: ps.filter((p) => p.categoria === c) })).filter((g) => g.ps.length);
  return (
    <div>
      <section className="rounded-3xl bg-acopio-900 p-6 text-white md:p-10">
        <div className="text-sm font-semibold uppercase tracking-widest text-amber-300">Para negocios</div>
        <h1 className="mt-2 text-3xl font-black md:text-5xl">Lista mayorista de hoy</h1>
        <p className="mt-3 max-w-2xl text-white/80">Frutos secos, mixes y productos seleccionados, con reparto propio en Carlos Paz y Córdoba. Precio por volumen sobre el total del pedido (cada producto muestra su precio final):</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[["−10%", "desde 5 kg"], ["−15%", "desde 10 kg"], ["−20%", "desde 25 kg con reposición semanal"]].map(([a, b]) => (
            <div key={a} className="rounded-2xl bg-white/10 p-4"><div className="text-3xl font-black text-amber-300">{a}</div><div className="text-white/80">{b}</div></div>
          ))}
        </div>
        <p className="mt-4 text-sm text-white/70">Pedido mínimo mayorista $60.000. En Carlos Paz, la zona y Córdoba Capital lo pagás cuando te llega (efectivo o transferencia). Envío: Carlos Paz y San Antonio $5.000; Mayu Sumaj, Tala Huasi y Cabalango $7.000; Bialet Massé, Icho Cruz, Tanti, Cuesta Blanca y Parque Siquiman $10.000; Córdoba Capital $10.900. Sin cargo desde $150.000. Te sugerimos el precio de góndola para que sepas cuánto ganás.</p>
        <a href={WA} className="mt-5 inline-block rounded-full bg-amber-400 px-6 py-3 font-bold text-black">Pedir por WhatsApp</a>
      </section>
      {bolson ? (
        <section className="mt-8 rounded-3xl border-2 border-amber-300 bg-amber-50 p-6">
          <div className="text-sm font-semibold uppercase tracking-widest text-amber-700">Para revender</div>
          <h2 className="mt-1 text-2xl font-black text-acopio-900">Bolsón de 10 kg: {pesos(bolson.total)}</h2>
          <p className="mt-2 text-stone-700">{BOLSON_REVENTA.map((i) => `${i.cantidad} kg de ${i.producto.toLowerCase()}`).join(", ")}.</p>
          <p className="mt-2 text-lg">Vendelo a <b>{pesos(bolson.reventa)}</b> y ganás <b className="text-emerald-700">{pesos(bolson.reventa - bolson.total)}</b>.</p>
          <a href={WA_BOLSON} className="mt-4 inline-block rounded-full bg-acopio-900 px-6 py-3 font-bold text-white">Quiero el bolsón</a>
        </section>
      ) : null}
      {grupos.map((g) => (
        <section key={g.c} className="mt-8">
          <h2 className="text-xl font-black text-acopio-900">{g.c}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.ps.map((p) => (
              <article key={p.codigo} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.fotoUrl!} alt={`${p.producto} ${p.presentacion}`} className="aspect-square w-full object-cover" loading="lazy" />
                <div className="p-3">
                  <div className="font-semibold leading-tight">{p.producto}</div>
                  <div className="text-sm text-stone-500">{p.presentacion}</div>
                  {(() => {
                    const pm = preciosMayoristas(p.precio, costos.get(p.codigo) ?? 0, p.producto, p.presentacion);
                    return (
                      <>
                        {pm.gancho ? <div className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Oferta: −{pm.desde10.pct}% desde 10 kg</div> : null}
                        {pm.fijo || pm.desde5.precio === pm.desde10.precio ? (
                          <div className="mt-2 text-sm text-acopio-900">Precio mayorista: <b>{pesos(pm.desde10.precio)}</b></div>
                        ) : (
                          <>
                            <div className="mt-2 text-sm text-acopio-900">Desde 5 kg: <b>{pesos(pm.desde5.precio)}</b></div>
                            <div className="text-sm text-acopio-900">Desde 10 kg: <b>{pesos(pm.desde10.precio)}</b></div>
                          </>
                        )}
                        <div className="mt-1 text-sm">Vendelo a: <b>{pesos(pm.reventa)}</b>{pm.reventa250 ? <span className="text-stone-500"> o {pesos(pm.reventa250)} cada 250 g</span> : null}</div>
                        <div className="text-sm font-semibold text-emerald-700">Ganás {pesos(pm.reventa - pm.desde10.precio)}</div>
                      </>
                    );
                  })()}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
