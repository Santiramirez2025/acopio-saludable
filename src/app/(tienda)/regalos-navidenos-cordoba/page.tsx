import type { Metadata } from "next";
import Link from "next/link";
import { leerConfig } from "@/lib/config";
import { combosTienda, productosTienda, type ComboTienda } from "@/lib/tienda";
import { comboConFaltante, nombreFaltaHoy } from "@/lib/faltante-web";
import { pesos } from "@/lib/precios";
import { textoEntregaZona, textoZonaSinMinimo, umbralZona, zonaSinMinimo, textoCapitalYPais } from "@/lib/minimo-zona";
import { zonaPagaDe } from "@/lib/envios/tabla";
import { textoComoPagar } from "@/lib/como-pagar";
import { urlSitio } from "@/lib/sitio";
import { KIT_REGALO, nombreProducto } from "@/lib/punto-acopio";
import { EnlaceWhatsapp } from "@/components/Whatsapp";
import { GrillaProductos, TarjetaCombo, Titulo, TituloSeccion } from "@/components/Tienda";

// Combos de temporada, en este orden. Si uno no existe o no está disponible, no se muestra.
const COMBOS_NAVIDAD = ["regalo-navideno", "mesa-navidena", "pan-dulce-casero", "alacena-de-frutos-secos", "mix-caju-banana"];
// Lo que más se usa para regalar y para la mesa de fin de año.
const PRODUCTOS_NAVIDAD = ["TG-NUEZ", "LG-ALMNP-500", "TG-CAJU", "LG-DATIL", "TG-PASAS", "TG-MIXC", "TG-MIXTSM", "TG-CAJUPASAS"];

export const metadata: Metadata = {
  title: "Regalos navideños en Córdoba: frutos secos y kits",
  description:
    "Regalos de Navidad con frutos secos en Córdoba y Carlos Paz: el Kit Regalo con 10 kilos y balanza para arrancar a vender, combos para la mesa y regalos para empresas por WhatsApp.",
  alternates: { canonical: "/regalos-navidenos-cordoba" },
};

export const dynamic = "force-dynamic";

function queTrae(c: ComboTienda | undefined): string | null {
  if (!c) return null;
  return c.items.map((i) => i.producto.producto).join(", ");
}

export default async function RegalosNavidenosCordoba() {
  const cfg = await leerConfig();
  const [todos, productos] = await Promise.all([
    combosTienda({ slug: { in: COMBOS_NAVIDAD } }),
    productosTienda({ where: { codigo: { in: PRODUCTOS_NAVIDAD } } }),
  ]);
  // Lo que falta hoy (stock-dia.ts) no se ofrece: ni el combo que lo trae ni el producto suelto.
  const combos = todos.filter((c) => c.disponible && !comboConFaltante(c)).sort((a, b) => COMBOS_NAVIDAD.indexOf(a.slug) - COMBOS_NAVIDAD.indexOf(b.slug));
  const ordenados = productos.filter((p) => !nombreFaltaHoy(p.producto)).sort((a, b) => PRODUCTOS_NAVIDAD.indexOf(a.codigo) - PRODUCTOS_NAVIDAD.indexOf(b.codigo));
  const minimo = pesos(umbralZona(cfg));
  const sinMinimo = zonaSinMinimo(cfg);
  const bolsa = combos.find((c) => c.slug === "regalo-navideno");
  const kit = combos.find((c) => c.slug === "pan-dulce-casero");
  // 4/12 (Mateo): el Kit Regalo es el producto de Navidad de Santiago (3/12) y esta página, la de «regalos
  // navideños», no lo mostraba. Precio y contenido salen de lib/punto-acopio.ts, lo mismo que la portada y el bot.
  const kilosKit = Object.entries(KIT_REGALO.kilos).map(([c, kg]) => `${kg.toLocaleString("es-AR")} kg de ${nombreProducto(c).replace(/ \(.*\)$/, "").toLowerCase()}`).join(", ");
  const kgKit = Object.values(KIT_REGALO.kilos).reduce((a, b) => a + b, 0);

  const preguntas: [string, string][] = [
    [
      "¿Hacen regalos navideños para empresas en Córdoba?",
      "Sí. Escribinos por WhatsApp con cuántos regalos necesitás, el presupuesto por persona y la fecha en que los querés tener. Te armamos una propuesta con los combos de la tienda o con una bolsa a medida y te pasamos el total.",
    ],
    [
      "¿Qué trae el Kit Regalo de Navidad?",
      `${kilosKit}, ${KIT_REGALO.balanza.nombre.charAt(0).toLowerCase()}${KIT_REGALO.balanza.nombre.slice(1)} (${KIT_REGALO.balanza.detalle}), 30 bolsas y 30 precintos para fraccionar, moños, tarjeta y bolsa roja para entregarlo. Sale ${pesos(KIT_REGALO.precio)} más el envío. Es para regalarle a alguien la posibilidad de arrancar a vender frutos secos en bolsitas desde su casa.`,
    ],
    ...(bolsa ? [["¿Qué trae la Bolsa regalo navideña?", `${queTrae(bolsa)}. Sale ${pesos(bolsa.precio)}${bolsa.ahorro > 0 ? `, ${pesos(bolsa.ahorro)} menos que comprando cada producto por separado` : ""}.`] as [string, string]] : []),
    ...(kit ? [["¿Qué trae el Kit Pan Dulce casero?", `${queTrae(kit)}: lo que va adentro del pan dulce o del budín, en una sola bolsa. Sale ${pesos(kit.precio)}.`] as [string, string]] : []),
    [
      "¿Cobran el envío?",
      `${textoEntregaZona(cfg)} Te lo llevamos en ${cfg.plazoEntregaPropia}. ${textoCapitalYPais(cfg, zonaPagaDe(cfg.tabla))}`,
    ],
    ["¿Hay compra mínima?", sinMinimo ? `No. ${textoZonaSinMinimo(cfg)} Sumás combos y cualquier otro producto de la tienda.` : `Sí, ${minimo} por pedido en la zona de entrega, sumando combos y cualquier otro producto de la tienda.`],
    ["¿Puedo armar mi propio regalo?", "Sí. Elegí los frutos secos y las frutas desecadas que quieras en el catálogo, o usá el armador de pedidos. Si es para regalar, avisanos por WhatsApp y lo separamos por persona."],
    ["¿Cómo pago?", textoComoPagar()],
  ];

  const base = urlSitio();
  const faq = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const migas = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Inicio", item: base }, { "@type": "ListItem", position: 2, name: "Regalos navideños en Córdoba" }] };
  const lista = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Combos y regalos de Navidad",
    itemListElement: combos.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}/combos/${encodeURIComponent(c.slug)}`, name: c.nombre })),
  };

  return (
    <div className="space-y-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([faq, migas, lista]).replace(/</g, "\\u003c") }} />
      <div>
        <Titulo sobre="Córdoba, Carlos Paz y Punilla" bajada="Bolsas de frutos secos para regalar, el kit para tu pan dulce casero y combos para la mesa de fin de año. Para tu familia o para todo tu equipo: pedís online o por WhatsApp.">
          Regalos navideños con frutos secos
        </Titulo>
        <div className="flex flex-wrap items-center gap-3">
          <a href="#combos" className="btn-comprar">Ver los regalos</a>
          <EnlaceWhatsapp mensaje="Hola, quiero consultar por regalos navideños para mi empresa" className="btn-sec">Regalos para empresas</EnlaceWhatsapp>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Para regalar", `Frutos secos, ${nombreFaltaHoy("Dátiles") ? "pasas" : "dátiles"} y nuestros mixes armados en casa, en bolsas de 500 g y 1 kg. Un regalo rico que se usa.`],
          ["Para empresas", "Decinos cuántos regalos, presupuesto por persona y fecha. Te pasamos una propuesta por WhatsApp."],
          ["Entrega en la zona y en Córdoba", `${textoEntregaZona(cfg)} ${textoCapitalYPais(cfg, zonaPagaDe(cfg.tabla))}`],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-white p-4 shadow-ficha">
            <h2 className="font-display text-lg font-bold">{t}</h2>
            <p className="mt-1 text-sm text-stone-700">{d}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="kit-regalo" className="rounded-2xl bg-[#8f0d22] p-5 text-white shadow-ficha sm:p-7">
        <span className="chip bg-amber-200 text-[#5c0815]">El regalo distinto de esta Navidad</span>
        <h2 id="kit-regalo" className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Kit Regalo: su primer negocio</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-white/90">
          {kgKit.toLocaleString("es-AR")} kilos de frutos secos y granola, una balanza con bowl y las bolsas y precintos para fraccionar y vender en bolsitas desde casa. Para quien siempre dijo «algún día pongo algo».
        </p>
        <ul className="mt-3 grid gap-1 text-sm text-white/85 sm:grid-cols-2">
          {KIT_REGALO.incluye.map((t) => <li key={t}>· {t}</li>)}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div>
            <div className="font-display text-4xl font-extrabold tabular-nums text-amber-200">{pesos(KIT_REGALO.precio)}</div>
            <div className="text-sm text-white/80">+ envío · Carlos Paz y Córdoba</div>
          </div>
          <EnlaceWhatsapp mensaje={`Hola, quiero el Kit Regalo de Navidad (${pesos(KIT_REGALO.precio)}). ¿Cómo lo pido? #kit-regalo`} medirComo="kit_regalo_regalos" className="min-h-[48px] rounded-full bg-amber-200 px-6 font-bold text-[#5c0815]">Lo quiero regalar</EnlaceWhatsapp>
          <Link href="/punto-de-acopio" className="inline-flex min-h-[48px] items-center text-sm font-semibold underline-offset-4 hover:underline">Ver qué trae y cuánto rinde →</Link>
        </div>
      </section>

      {combos.length > 0 && (
        <section id="combos" className="scroll-mt-24">
          <TituloSeccion href="/combos" enlace="Todos los combos">Combos para regalar y para la mesa</TituloSeccion>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{combos.map((c) => <TarjetaCombo key={c.slug} c={c} />)}</div>
        </section>
      )}

      {ordenados.length > 0 && (
        <section>
          <TituloSeccion href={`/catalogo?categoria=${encodeURIComponent("Frutos secos y mix")}`} enlace="Ver todos">Lo que más va en la mesa navideña</TituloSeccion>
          <GrillaProductos productos={ordenados} />
        </section>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-ficha">
        <h2 className="font-display text-xl font-bold">Regalos para empresas en Córdoba</h2>
        <p className="mt-2 text-sm text-stone-700">
          Para fin de año armamos regalos para equipos, clientes y proveedores. Mandanos por WhatsApp tres datos: cuántos regalos, cuánto querés gastar por persona y para qué fecha los necesitás. Con eso te proponemos combos de la tienda o una bolsa a medida y te pasamos el total.
        </p>
        <div className="mt-4">
          <EnlaceWhatsapp mensaje="Hola, quiero regalos navideños para mi empresa. Cantidad: ___ · Presupuesto por persona: ___ · Fecha: ___" className="btn-comprar">Pedir propuesta por WhatsApp</EnlaceWhatsapp>
        </div>
      </section>

      <section>
        <TituloSeccion>También te puede servir</TituloSeccion>
        <ul className="flex flex-wrap gap-2">
          {[
            ["/punto-de-acopio", "Kit Regalo: su primer negocio"],
            ["/mesa-dulce-navidad", "Mesa dulce: cuánto comprar"],
            ["/frutos-secos-carlos-paz", "Frutos secos por kilo"],
            ["/combos", "Combos"],
            ["/armador", "Armá tu pedido"],
            ["/sin-tacc-carlos-paz", "Sin TACC en Carlos Paz"],
            ["/dietetica-villa-carlos-paz", "Dietética en Villa Carlos Paz"],
            ["/envios", "Envíos"],
          ].map(([href, t]) => (
            <li key={href}><Link href={href} className="chip min-h-[48px] bg-white px-4 text-sm shadow-ficha">{t}</Link></li>
          ))}
        </ul>
      </section>

      <section>
        <TituloSeccion>Preguntas frecuentes</TituloSeccion>
        <dl className="divide-y divide-tierra-200 rounded-2xl bg-white px-4 shadow-ficha">
          {preguntas.map(([q, a]) => (
            <div key={q} className="py-4">
              <dt className="font-semibold">{q}</dt>
              <dd className="mt-1 text-sm text-stone-700">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
