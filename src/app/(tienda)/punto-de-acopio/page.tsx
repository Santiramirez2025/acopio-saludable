// «Punto de Acopio» (Santiago, 29/11): «un kit para que la gente arranque a vender haciendo lo mismo que
// nosotros, pero comprándonos a nosotros; súper rentable, packaging barato (bolsa de polipropileno 40×30 y
// precinto), una página increíble que vas deslizando». BORRADOR: noindex y sin link en el menú hasta que
// Santiago apruebe los precios de lib/punto-acopio.ts. Nunca se nombra al proveedor.
import type { Metadata } from "next";
import { KITS_PUNTO, OPCIONALES_PUNTO, PRODUCTOS_PUNTO, LINDO_PUNTO, REGLAS_PUNTO, cuentasKit, gananciaPorKilo, KIT_REGALO, RECARGAS, cuentasPaquete, nombreProducto } from "@/lib/punto-acopio";
import { pesos } from "@/lib/precios";
import { Calculadora, Tablero } from "./Recorrido";

export const metadata: Metadata = {
  title: "Punto de Acopio: vendé frutos secos desde tu casa",
  description:
    "Un kit para arrancar a vender frutos secos fraccionados desde tu casa: mercadería, balanza, bolsas, precintos y etiquetas con tu marca. Te enseñamos a vender y te reponemos.",
  alternates: { canonical: "/punto-de-acopio" },
  robots: { index: false, follow: false },
};

const WA = (texto: string) => `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"}?text=${encodeURIComponent(texto)}`;

const PASOS = [
  {
    id: "mercaderia",
    titulo: "Te llega la mercadería que más se vende",
    texto: "Mix nacional, pasas de uva, maní, granola y nuez: productos 100% argentinos que se consiguen todo el año y a buen precio. Maní de Córdoba, pasas de San Juan, nuez de Catamarca. No dependés del dólar ni de que llegue un barco.",
    foto: "/img/punto/mix-ancho.jpg",
  },
  {
    id: "balanza",
    icono: "⚖️",
    titulo: "Pesás en tu mesa de la cocina",
    texto: "Una balanza de cocina Ultracomb con bowl, de 1 g de precisión y con tara. Ponés la bolsa, tarás, cargás 500 g o 1 kg. Sin local, sin habilitaciones complicadas para arrancar: tu mesa alcanza.",
  },
  {
    id: "bolsas",
    titulo: "Embolsás y cerrás con precinto",
    texto: "Bolsas de polipropileno transparentes (se ve lo que comprás, que es lo que vende) y un precinto para cerrar. Nada de selladoras ni cajas caras: el packaging te cuesta centavos por bolsa y la ganancia queda para vos.",
    icono: "🛍️",
  },
  {
    id: "marca",
    icono: "🏷️",
    titulo: "Le ponés tu marca",
    texto: "Te diseñamos 100 etiquetas con tu nombre, el producto y el peso. Podés usar tu propia marca o ser «Punto de Acopio» de tu barrio, con nuestras fotos y videos.",
  },
  {
    id: "contenido",
    titulo: "Te damos con qué vender",
    texto: "Fotos y videos reales del producto, textos listos para tus estados de WhatsApp y tus grupos, la lista de precios sugerida y los combos que mejor funcionan. Copiás, pegás y vendés.",
    foto: "/img/punto/nuez-ancho.jpg",
  },
  {
    id: "reposicion",
    icono: "🔁",
    titulo: "Vendiste: te reponemos",
    texto: "Nos pedís por WhatsApp desde 10 kilos y pagás por transferencia. A Córdoba te lo llevamos los martes y viernes; al resto del país sale por correo, con el envío a tu cargo.",
  },
];

const ITEMS = [
  { icono: "🥜", nombre: "15 kg de mercadería argentina", detalle: "mix · pasas · maní · granola · nuez", desde: 0 },
  { icono: "⚖️", nombre: "Balanza Ultracomb con bowl", detalle: "5 kg · precisión 1 g · tara", desde: 1 },
  { icono: "🛍️", nombre: "200 bolsas transparentes", detalle: "30 × 40 y 20 × 30", desde: 2 },
  { icono: "🎀", nombre: "200 precintos de color", detalle: "cierre rápido, sin selladora", desde: 2 },
  { icono: "🏷️", nombre: "100 etiquetas de colores", detalle: "un color por producto, con tu nombre", desde: 3 },
  { icono: "📸", nombre: "Fondo para fotos y tarjetitas", detalle: "para que tus estados se vean lindos", desde: 3 },
  { icono: "📲", nombre: "Kit de contenido", detalle: "fotos, videos, textos y precios", desde: 4 },
  { icono: "🔁", nombre: "Reposición", detalle: "pedís por WhatsApp desde 10 kg", desde: 5 },
];

const CANALES = [
  ["Tus estados de WhatsApp", "Una foto real con el precio, 3 veces por semana. Es el canal que más vende: te ven todos tus contactos."],
  ["La familia, el trabajo y el edificio", "Las primeras 10 ventas salen de gente que ya te conoce. Llevá una bolsa de muestra y que prueben."],
  ["Grupos de Facebook del barrio", "Compra-venta y vecinos: un posteo con foto, precio y «te lo llevo». Respetá las reglas del grupo."],
  ["Gimnasios, profes y nutricionistas", "Les dejás bolsas de 500 g para que revendan, o un 10% por cada cliente que te mandan."],
  ["Ferias y eventos", "Con la balanza en la mesa vendés al peso, delante del cliente. Llevá combos armados."],
  ["Regalos de fin de año", "Una bolsa linda con mix, dátiles y nuez es el regalo de empresa más fácil de vender en diciembre."],
];

const FAQ = [
  ["¿Necesito local o experiencia?", "No. Arrancás desde tu casa con una mesa y la balanza. Te pasamos todo: qué vender, a cuánto y cómo."],
  ["¿Cuánto tengo que poner para arrancar?", `El Kit Arranque sale ${pesos(cuentasKit(KITS_PUNTO[0]).precio)} con todo incluido (más el envío fuera de nuestra zona). La balanza y las bolsas te duran varios kits.`],
  ["¿Puedo empezar sin poner plata?", "Sí: vendé antes de comprar. Mostrá las fotos, tomá los pedidos con seña y con eso nos pedís. Es la forma más segura de arrancar."],
  ["¿Cuánto duran los productos?", "Los frutos secos y las frutas desecadas duran meses guardados en lugar fresco y seco, en bolsa cerrada. Con 15 kg no corrés riesgo."],
  ["¿Me van a competir en mi zona?", "No. Nosotros vendemos directo solo en Carlos Paz y la zona. En tu ciudad el cliente es tuyo, y si nos escribe alguien de tu zona, te lo pasamos."],
  ["¿Cómo pago y cómo me llega?", "Por transferencia, antes de preparar el pedido. Córdoba: te lo llevamos los martes y viernes. Resto del país: por correo, con el envío a tu cargo."],
];

export default function PuntoDeAcopio() {
  const arranque = cuentasKit(KITS_PUNTO[0]);
  const porKilo = gananciaPorKilo();
  const regalo = cuentasPaquete(KIT_REGALO.kilos, KIT_REGALO.precio, KIT_REGALO.balanza.costo + KIT_REGALO.packagingCosto);

  return (
    <div className="space-y-16">
      {/* Navidad: Kit Regalo (3/12) */}
      <section id="regalo" className="relative overflow-hidden rounded-3xl bg-[#8f0d22] p-6 text-white md:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="min-w-0">
            <div className="text-sm font-bold uppercase tracking-widest text-amber-200">🎄 Regalo de Navidad</div>
            <h2 className="mt-3 max-w-3xl text-balance font-display text-4xl font-black leading-[1.05] md:text-6xl">Regalale su primer negocio</h2>
            <p className="mt-5 max-w-2xl text-pretty text-lg text-white/90">
              Este año, en vez de otra remera: 10 kilos de frutos secos, una balanza con bowl y todo para fraccionar y vender. Vendiéndolo en bolsitas recupera {pesos(regalo.venta500)} y se queda con la balanza para seguir.
            </p>
            <ul className="mt-5 space-y-1 text-white/90">
              {Object.entries(KIT_REGALO.kilos).map(([c, kg]) => (
                <li key={c}>• {String(kg).replace(".", ",")} kg de {nombreProducto(c).toLowerCase()}</li>
              ))}
              {KIT_REGALO.incluye.map((t) => (
                <li key={t}>• {t}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div>
                <div className="font-display text-5xl font-black tabular-nums text-amber-200">{pesos(KIT_REGALO.precio)}</div>
                <div className="text-sm text-white/80">+ envío · en caja de regalo {pesos(KIT_REGALO.precio + KIT_REGALO.extraCaja)}</div>
              </div>
              <a href={WA(`Hola, quiero el Kit Regalo de Navidad (${pesos(KIT_REGALO.precio)}). ¿Cómo lo pido? #kit-regalo`)} className="inline-flex min-h-[52px] items-center rounded-full bg-amber-200 px-7 font-bold text-[#5c0815]">
                Quiero regalarlo
              </a>
            </div>
            <p className="mt-3 text-sm text-white/75">Entrega en Carlos Paz y Córdoba. Pesa unos 11 kg: para el resto del país, consultanos.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            {[
              ["10 kg", "de mercadería"],
              [pesos(KIT_REGALO.balanza.valor), "vale la balanza en el súper"],
              [pesos(regalo.venta500), "recupera vendiendo en bolsitas"],
              ["30", "bolsas y precintos para vender"],
            ].map(([a, b]) => (
              <div key={b} className="rounded-2xl bg-white/10 p-4">
                <div className="font-display text-2xl font-black tabular-nums text-amber-200">{a}</div>
                <div className="text-sm text-white/85">{b}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Portada */}
      <section className="relative overflow-hidden rounded-3xl bg-acopio-900 p-6 text-white md:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="min-w-0">
        <div className="text-sm font-bold uppercase tracking-widest text-sol">Para emprender · Punto de Acopio</div>
        <h1 className="mt-3 max-w-3xl text-balance font-display text-4xl font-black leading-[1.05] md:text-6xl">
          Vendé frutos secos desde tu casa. Nosotros te damos todo.
        </h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg text-white/85">
          La mercadería que más se vende, la balanza, las bolsas, las etiquetas con tu nombre y cómo venderlo. Vos fraccionás, vendés y ganás. Cuando se termina, te reponemos.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            [pesos(arranque.precio), "arrancás con todo incluido"],
            [`+${pesos(Math.round(arranque.gananciaPunto / 1000) * 1000)}`, "te queda vendiendo el primer kit"],
            ["Más del 45%", "de ganancia sobre lo que pagás"],
          ].map(([a, b]) => (
            <div key={b} className="rounded-2xl bg-white/10 p-4">
              <div className="font-display text-3xl font-black text-sol tabular-nums">{a}</div>
              <div className="text-white/80">{b}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={WA("Hola, quiero abrir mi Punto de Acopio. ¿Me cuentan cómo arranco? #punto-de-acopio")} className="inline-flex min-h-[52px] items-center rounded-full bg-sol px-7 font-bold text-acopio-900">
            Quiero mi Punto de Acopio
          </a>
          <a href="#numeros" className="inline-flex min-h-[52px] items-center rounded-full border border-white/40 px-7 font-bold text-white">
            Ver los números
          </a>
        </div>
        </div>
        <div className="relative hidden lg:block" aria-hidden>
          <div className="grid grid-cols-2 gap-3">
            {["mix", "nuez", "pasas", "caju"].map((f, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={f} src={`/img/punto/${f}.jpg`} alt="" className={`aspect-square w-full rounded-2xl object-cover ${i % 2 ? "translate-y-6" : ""}`} />
            ))}
          </div>
          <div className="absolute -left-6 bottom-6 rotate-[-6deg] rounded-2xl bg-sol px-5 py-3 text-acopio-900 shadow-ficha">
            <div className="text-xs font-bold uppercase tracking-wider">Kit Arranque</div>
            <div className="font-display text-3xl font-black tabular-nums">{pesos(arranque.precio)}</div>
          </div>
        </div>
        </div>
      </section>

      {/* Lo que vas a vender */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Lo que vas a vender</h2>
        <p className="mt-2 max-w-2xl text-stone-700">Productos argentinos, de los que la gente compra todos los meses. Siempre hay y a buen precio.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {PRODUCTOS_PUNTO.map((p) => {
            const foto = ({ "TG-PASAS": "pasas", "TG-NUEZ": "nuez" } as Record<string, string>)[p.codigo];
            const color = ({ "PA-MIXNAC": "from-lime-200 to-amber-100", "PA-MANI": "from-orange-200 to-amber-100", "PA-CIRUELA": "from-purple-200 to-rose-100" } as Record<string, string>)[p.codigo] || "from-acopio-100 to-amber-100";
            return (
              <article key={p.codigo} className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {foto ? (
                  <img src={`/img/punto/${foto}.jpg`} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                ) : (
                  <div className={`flex aspect-square w-full items-center justify-center bg-gradient-to-br ${color} p-4 text-center font-display text-2xl font-black text-acopio-900`} aria-hidden>
                    {p.nombre.split(" ")[0]}
                  </div>
                )}
                <div className="p-4">
                  <div className="font-semibold leading-tight text-acopio-900">{p.nombre}</div>
                  <div className="mt-1 text-sm text-stone-600">Vendés el kilo a <b className="text-acopio-900">{pesos(p.sugerido)}</b></div>
                  <div className="text-sm font-bold text-acopio-600">Te quedan {pesos(p.sugerido - p.mayorista)}</div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Por qué */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Por qué funciona</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Se compra todos los meses", "No es un antojo: es la despensa. El que prueba el mix vuelve."],
            ["100% argentino", "Maní, pasas, nuez, ciruelas y granola de acá: siempre hay y a buen precio."],
            ["Ganancia real", "Comprás por kilo al precio de Punto y vendés en bolsas de 500 g y 1 kg."],
            ["Inversión chica", "Sin local, sin alquiler, sin empleados. Tu mesa y tu WhatsApp."],
            ["No arrancás solo", "Te decimos qué vender, a cuánto y cómo. Y te reponemos."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="font-display text-lg font-black text-acopio-900">{t}</div>
              <p className="mt-2 text-stone-700">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recorrido del kit */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Qué trae el kit y cómo se usa</h2>
        <p className="mt-2 max-w-2xl text-stone-700">Bajá y mirá cómo se arma tu negocio, paso por paso.</p>
        <div className="mt-8">
          <Tablero pasos={PASOS} items={ITEMS} />
        </div>
      </section>

      {/* Números */}
      <section id="numeros" className="scroll-mt-24">
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Los números, claros</h2>
        <p className="mt-2 max-w-2xl text-stone-700">Lo que pagás por kilo, a cuánto te sugerimos venderlo y lo que te queda. Vendiendo en bolsas de 500 g ganás un poco más.</p>
        <div className="mt-6 overflow-x-auto rounded-3xl border border-stone-200 bg-white">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-acopio-100 text-sm text-acopio-900">
              <tr>
                <th className="p-4">Producto</th>
                <th className="p-4 text-right">Pagás el kilo</th>
                <th className="p-4 text-right">Vendés el kilo</th>
                <th className="p-4 text-right">Vendés 500 g</th>
                <th className="p-4 text-right">Te queda por kilo</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {PRODUCTOS_PUNTO.map((p) => (
                <tr key={p.codigo} className="border-t border-stone-100">
                  <td className="p-4 font-semibold">{p.nombre}</td>
                  <td className="p-4 text-right">{pesos(p.mayorista)}</td>
                  <td className="p-4 text-right">{pesos(p.sugerido)}</td>
                  <td className="p-4 text-right">{pesos(p.sugerido500)}</td>
                  <td className="p-4 text-right font-bold text-acopio-600">
                    {pesos(p.sugerido - p.mayorista)} <span className="font-normal text-stone-500">({Math.round(((p.sugerido - p.mayorista) / p.mayorista) * 100)}%)</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-stone-600">
          Cuando hay stock, también podés sumar {OPCIONALES_PUNTO.map((o) => `${o.nombre.toLowerCase()} (${pesos(o.mayorista)} el kilo)`).join(" y ")}: son importados, así que los ofrecemos según disponibilidad.
        </p>
        <div className="mt-6">
          <Calculadora porKilo={porKilo} />
        </div>
      </section>

      {/* Cómo vender */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Cómo vender (lo que nos funciona a nosotros)</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CANALES.map(([t, d], i) => (
            <div key={t} className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="font-display text-3xl font-black text-sol-oscuro">{i + 1}</div>
              <div className="mt-1 font-display text-lg font-black text-acopio-900">{t}</div>
              <p className="mt-2 text-stone-700">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-acopio-100 p-6">
            <div className="font-display text-lg font-black text-acopio-900">El mensaje que más vende</div>
            <p className="mt-3 rounded-2xl bg-white p-4 text-stone-800">
              «Hola 👋 Arranqué a vender frutos secos fraccionados en el día. Esta semana tengo el <b>combo despensa</b>: 1 kg de mix, 1 kg de pasas y 1 kg de granola. Te lo llevo a tu casa. ¿Te guardo uno?»
            </p>
            <p className="mt-3 text-sm text-stone-600">Corto, con precio y con una pregunta al final. Con foto real, siempre.</p>
          </div>
          <div className="rounded-3xl bg-acopio-100 p-6">
            <div className="font-display text-lg font-black text-acopio-900">Vendé antes de comprar</div>
            <p className="mt-3 text-stone-800">
              Publicás las fotos el lunes, tomás pedidos con seña hasta el miércoles y con eso nos pedís. Así no te queda mercadería parada y arrancás con la plata de tus clientes.
            </p>
          </div>
        </div>
      </section>

      {/* Marca */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 md:p-10">
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Creá tu marca en una tarde</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            ["1. Un nombre corto", "Tu nombre o el de tu barrio: «Lo de Marta», «Frutos del Valle». Que se diga fácil y se recuerde."],
            ["2. Una etiqueta clara", "Nombre, producto, peso y tu WhatsApp. Nosotros te la diseñamos y te mandamos las primeras 100."],
            ["3. Una foto que se repita", "Siempre la misma mesa, la misma luz y la bolsa transparente: así te reconocen en los estados."],
          ].map(([t, d]) => (
            <div key={t}>
              <div className="font-display text-lg font-black text-acopio-900">{t}</div>
              <p className="mt-2 text-stone-700">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 rounded-2xl bg-acopio-50 p-4 text-stone-700">
          ¿No querés pensar en marca? Sé <b>Punto de Acopio</b> de tu barrio: usás nuestro nombre, nuestras fotos y nuestros videos, y te mandamos a los clientes de tu zona que nos escriben.
        </p>
      </section>

      {/* Lindo para la foto */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Lindo para sacarle foto (y barato)</h2>
        <p className="mt-2 max-w-2xl text-stone-700">Lo que se ve lindo se comparte, y lo que se comparte se vende. Lo logramos con colores y papel, no con cajas caras: el precio del kit no cambia.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {LINDO_PUNTO.map(([ic, t, d]) => (
            <div key={t} className="rounded-3xl border border-stone-200 bg-white p-5">
              <div className="text-3xl" aria-hidden>{ic}</div>
              <div className="mt-2 font-display text-lg font-black text-acopio-900">{t}</div>
              <p className="mt-2 text-stone-700">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Kits */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Elegí cómo arrancás</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {KITS_PUNTO.map((k, i) => {
            const c = cuentasKit(k);
            return (
              <article key={k.slug} className={`flex flex-col rounded-3xl p-6 ${i === 0 ? "bg-acopio-900 text-white" : "border border-stone-200 bg-white"}`}>
                {i === 0 && <div className="mb-2 w-fit rounded-full bg-sol px-3 py-1 text-xs font-bold text-acopio-900">El más elegido</div>}
                <h3 className="font-display text-2xl font-black">{k.nombre}</h3>
                <p className={i === 0 ? "text-white/80" : "text-stone-600"}>{k.bajada}</p>
                <div className="mt-4 font-display text-4xl font-black tabular-nums">{pesos(c.precio)}</div>
                <ul className={`mt-4 flex-1 space-y-1 text-sm ${i === 0 ? "text-white/85" : "text-stone-700"}`}>
                  {Object.entries(k.kilos).map(([cod, kg]) => (
                    <li key={cod}>• {kg} kg de {PRODUCTOS_PUNTO.find((p) => p.codigo === cod)?.nombre.toLowerCase()}</li>
                  ))}
                  {k.conInsumos && <li>• Balanza, 200 bolsas, precintos y etiquetas de colores, fondo para fotos y tarjetitas</li>}
                  {k.conInsumos && <li>• Kit de contenido y lista de precios</li>}
                </ul>
                <div className={`mt-4 rounded-2xl p-3 text-sm ${i === 0 ? "bg-white/10" : "bg-acopio-50"}`}>
                  Vendiéndolo todo por kilo: <b>{pesos(c.ventaSugerida)}</b> · te quedan <b>{pesos(c.gananciaPunto)}</b>
                </div>
                <a
                  href={WA(`Hola, quiero el ${k.nombre} del Punto de Acopio (${pesos(c.precio)}). ¿Cómo sigo? #punto-de-acopio`)}
                  className={`mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full px-6 font-bold ${i === 0 ? "bg-sol text-acopio-900" : "bg-acopio-600 text-white"}`}
                >
                  Lo quiero
                </a>
              </article>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-stone-600">Precios de esta semana. El envío fuera de Carlos Paz y Córdoba va aparte.</p>
      </section>

      {/* Recargas (3/12) */}
      <section id="recargas">
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Recargas: cuando se te termina, te reponemos</h2>
        <p className="mt-2 max-w-2xl text-stone-700">Elegí el tamaño según lo que vendés. Cuantos más kilos, mejor precio por kilo. Si preferís armarla a tu gusto, usá la <a className="font-bold text-acopio-600 underline" href="/punto-de-acopio/lista">lista de reposición</a>.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {RECARGAS.map((r, i) => {
            const c = cuentasPaquete(r.kilos, r.precio);
            return (
              <article key={r.slug} className={`flex flex-col rounded-3xl p-6 ${i === 1 ? "bg-acopio-900 text-white" : "border border-stone-200 bg-white"}`}>
                {i === 1 && <div className="mb-2 w-fit rounded-full bg-sol px-3 py-1 text-xs font-bold text-acopio-900">La más pedida</div>}
                <h3 className="font-display text-2xl font-black">{r.nombre}</h3>
                <p className={i === 1 ? "text-white/80" : "text-stone-600"}>{r.bajada}</p>
                <div className="mt-4 font-display text-4xl font-black tabular-nums">{pesos(r.precio)}</div>
                <div className={`text-sm ${i === 1 ? "text-white/75" : "text-stone-500"}`}>{pesos(c.porKilo)} el kilo</div>
                <ul className={`mt-4 flex-1 space-y-1 text-sm ${i === 1 ? "text-white/85" : "text-stone-700"}`}>
                  {Object.entries(r.kilos).map(([cod, kg]) => (
                    <li key={cod}>• {String(kg).replace(".", ",")} kg de {nombreProducto(cod).toLowerCase()}</li>
                  ))}
                </ul>
                <div className={`mt-4 rounded-2xl p-3 text-sm ${i === 1 ? "bg-white/10" : "bg-acopio-50"}`}>
                  Vendiéndola en bolsitas de 500 g: <b>{pesos(c.venta500)}</b> · te quedan <b>{pesos(c.venta500 - r.precio)}</b>
                </div>
                <a href={WA(`Hola, quiero la ${r.nombre} para mi Punto de Acopio (${pesos(r.precio)}). #recarga`)} className={`mt-4 inline-flex min-h-[48px] items-center justify-center rounded-full px-6 font-bold ${i === 1 ? "bg-sol text-acopio-900" : "bg-acopio-600 text-white"}`}>
                  Pedir recarga
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Reglas claras */}
      <section className="rounded-3xl border border-stone-200 bg-white p-6 md:p-10">
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Reglas claras, para que funcione</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {REGLAS_PUNTO.map(([t, d]) => (
            <div key={t}>
              <div className="font-display text-lg font-black text-acopio-900">{t}</div>
              <p className="mt-1 text-stone-700">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Preguntas */}
      <section>
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-4xl">Preguntas que nos hacen</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-stone-200 bg-white p-5">
              <summary className="cursor-pointer list-none font-semibold text-acopio-900">
                {q} <span className="float-right transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-stone-700">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-sol p-8 text-center md:p-12">
        <h2 className="text-balance font-display text-3xl font-black text-acopio-900 md:text-5xl">Tu Punto de Acopio puede estar vendiendo la semana que viene</h2>
        <a href={WA("Hola, quiero abrir mi Punto de Acopio. ¿Me cuentan cómo arranco? #punto-de-acopio")} className="mt-6 inline-flex min-h-[52px] items-center rounded-full bg-acopio-900 px-8 font-bold text-white">
          Escribinos por WhatsApp
        </a>
      </section>
    </div>
  );
}
