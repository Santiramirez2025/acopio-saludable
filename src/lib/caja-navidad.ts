// Caja Navideña personalizada para cada cliente que ya compró (Santiago, 10/12: «armar la estrategia para cada
// cliente que ya tuvimos… una placa especial para cada cliente… una caja navideña con todo lo que necesite… le tiene
// que llegar a todos, uno por uno»).
//
// A cada uno: lo que más nos compró (hasta 3 productos) + un producto de Navidad que todavía no probó, en caja de
// regalo sin cargo, con precio de caja (≈12% menos que por separado) y nunca debajo del costo + 35%.
// La placa (imagen) lleva su nombre, sus productos, el «por separado» y el total con su envío.
//
// A quién: todos los que recibieron un pedido, menos los que tienen uno en curso, los que recibieron hoy o ayer,
// los bloqueados, los dados de baja y los que pidieron «No me manden promos». Una sola vez por cliente.
import { automaticoActivo, bloqueoAutomatico } from "./automaticos";
import { primerNombre } from "./whatsapp-interactivo";
import { pesos } from "./precios";
import { fechaLarga } from "./presupuesto-imagen";
import { urlComprobanteSync } from "./presupuesto-firma";
import { zonaDeLugar } from "./envio-zona";
import { cargoVecinaPorLugar } from "./envios/vecinas";
import { ENVIO_CORDOBA_AL_RECIBIR } from "./cordoba-viaje";
import { PRECIO_CHAT } from "./precio-chat";
import { PLANTILLA_PROMO, BOTON_SI, BOTON_AHORA_NO, BOTON_NO_PROMOS } from "./promo-semanal";

const db = async () => (await import("./prisma")).prisma;
const GRAPH = "https://graph.facebook.com/v21.0";
const NUNCA = ["5493515642516", "5493516147881"];
export const HASTA_CAJA = "23/12";
export const DESCUENTO_CAJA = 0.12;
export const PISO_CAJA_SOBRE_COSTO = 0.35;
export const ENVIO_CARLOS_PAZ = 5000;

/** Lo de Navidad que se suma si no lo compró nunca, en este orden (nombre, presentación preferida). */
const NAVIDENOS: [RegExp, RegExp][] = [
  [/nuez mariposa/i, /500 g/],
  [/higos negros/i, /500 g/],
  [/fruta mixta/i, /1 kg/],
  [/almendra/i, /500 g|1 kg/],
];

export type ItemCaja = { codigo: string; nombre: string; precio: number; costo: number };
export type Caja = {
  telefono: string;
  nombre: string;
  ciudad: string;
  items: ItemCaja[];
  lista: number;
  precio: number;
  envio: number | null; // null = por correo, se cotiza
  total: number;
};

/** Precio de caja: ≈12% menos, terminado en 900, nunca debajo del costo + 35%. */
export function precioCaja(lista: number, costo: number): number {
  const piso = costo * (1 + PISO_CAJA_SOBRE_COSTO);
  let p = Math.round((lista * (1 - DESCUENTO_CAJA) - 900) / 1000) * 1000 + 900;
  if (p < piso) p = Math.ceil((piso + 100) / 1000) * 1000 - 100;
  return Math.min(p, lista);
}

/** Envío según la localidad de su último pedido (los mismos números del chat). null = va por correo. */
export function envioCaja(ciudad: string): number | null {
  const z = zonaDeLugar(ciudad);
  if (z?.tipo === "capital") return ENVIO_CORDOBA_AL_RECIBIR;
  const vecina = cargoVecinaPorLugar(ciudad);
  if (vecina > 0) return vecina;
  if (z?.tipo === "propia" || /carlos paz|san antonio|arredondo/i.test(ciudad)) return ENVIO_CARLOS_PAZ;
  if (z?.tipo === "correo") return null;
  return ENVIO_CARLOS_PAZ;
}

const corto = (n: string) => n.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();

/** {{2}} de la plantilla: corto, con sus productos y el precio. */
export function tituloCaja(c: Caja): string {
  const nombres = c.items.map((i) => corto(i.nombre).toLowerCase());
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}` : nombres[0];
  return `una Caja Navideña armada con lo que más te gustó (${lista}) a ${pesos(c.precio)} en vez de ${pesos(c.lista)}, en caja de regalo sin cargo`.slice(0, 900);
}

export function placaCaja(c: Caja, ahoraMs = Date.now()): string | null {
  return urlComprobanteSync({
    t: "n",
    para: primerNombre(c.nombre) ?? undefined,
    fecha: fechaLarga(ahoraMs),
    items: [...c.items.map((i) => [i.nombre, pesos(i.precio)] as [string, string]), ["Caja de regalo", "Sin cargo"]],
    antes: pesos(c.lista),
    precioCaja: pesos(c.precio),
    envio: c.envio === null ? "Por correo (se cotiza)" : pesos(c.envio),
    total: pesos(c.total),
    entrega: c.envio === null ? "Por correo a tu casa" : "En el reparto, desde el mediodía",
    pago: c.envio === null ? "Transferencia antes del despacho" : "Pagás cuando te llega",
  });
}

export function textoCaja(c: Caja): string {
  const nombre = primerNombre(c.nombre) || "¿cómo estás?";
  return (
    `[Promo semanal] ¡Hola ${nombre}! Te escribimos de Acopio Saludable: esta semana tenemos ${tituloCaja(c)}. Te lo llevamos a tu casa como la vez pasada. ¿Te guardo uno? ` +
    `[Botones: ${BOTON_SI} · ${BOTON_AHORA_NO} · ${BOTON_NO_PROMOS}] ` +
    `[Para el vendedor: CAJA NAVIDEÑA personalizada, vale hasta el ${HASTA_CAJA}. Lleva ${c.items.map((i) => `${i.nombre} (${i.codigo}) ${pesos(i.precio)}`).join(" + ")} + caja de regalo sin cargo. ` +
    `Por separado ${pesos(c.lista)}; precio de caja ${pesos(c.precio)}${c.envio === null ? " + envío por correo (cotizar, se paga antes)" : ` + envío ${pesos(c.envio)} = TOTAL ${pesos(c.total)} al recibir`}. ` +
    `Si dice que sí: armá el pedido con esos productos, poné el total de caja con «total», anotá «CAJA NAVIDEÑA (va en caja de regalo)» y confirmá la dirección de la vez pasada. Puede cambiar un producto por otro del mismo precio.]`
  );
}

type Fila = { telefono: string; nombre: string | null; ciudad: string | null };

/** Todos los que corresponde, sin tope. */
export async function candidatosCaja(): Promise<Fila[]> {
  const prisma = await db();
  return prisma.$queryRaw<Fila[]>`
    SELECT c."telefono", c."nombre",
      (SELECT o."ciudad" FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" = 'ENTREGADO' ORDER BY o."createdAt" DESC LIMIT 1) AS "ciudad"
    FROM "WhatsappConversacion" c
    WHERE c."baja" = false AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$'
      AND NOT (c."telefono" = ANY(${NUNCA}))
      AND EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" = 'ENTREGADO')
      -- Nada en curso, y nada recibido hoy ni ayer.
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10)
                        AND o."estado" <> 'CANCELADO' AND (o."estado" <> 'ENTREGADO' OR o."createdAt" > now() - interval '2 days' OR o."updatedAt" > now() - interval '2 days'))
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = c."telefono" AND n."id" LIKE 'promo-no.%')
      -- Una sola caja por cliente.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" p WHERE p."telefono" = c."telefono" AND p."id" LIKE 'promo.caja.%')
    ORDER BY c."ultimoMensaje" DESC`;
}

const ES_TRIO: RegExp[] = [/^mix cl[aá]sico con caj[uú] y girasol 1 kg$/i, /^d[aá]tiles con carozo 1 kg$/i, /^pasas de uva negras sin semilla 1 kg$/i];

/** Mix + dátiles + pasas de 1 kg son el Trío: van juntos al precio del Trío ($24.000), no por separado. */
export function agruparTrio(items: ItemCaja[]): ItemCaja[] {
  const del = ES_TRIO.map((r) => items.find((i) => r.test(i.nombre)));
  if (del.some((x) => !x)) return items;
  const trio = del as ItemCaja[];
  const junto: ItemCaja = { codigo: "trio-de-frutos-secos", nombre: "Trío: mix con cajú, dátiles y pasas (3 kg)", precio: PRECIO_CHAT["trio-de-frutos-secos"] ?? 29900, costo: trio.reduce((a, i) => a + i.costo, 0) };
  return [junto, ...items.filter((i) => !trio.includes(i))];
}

/** Arma la caja de un cliente con lo que más compró y lo de Navidad que no probó. */
export async function armarCaja(f: Fila): Promise<Caja | null> {
  const prisma = await db();
  const hist = await prisma.$queryRaw<{ codigo: string; veces: bigint }[]>`
    SELECT i."codigo", count(*) AS veces FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId"
    WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(${f.telefono}, 10) AND o."estado" = 'ENTREGADO'
    GROUP BY i."codigo" ORDER BY veces DESC, max(i."precioUnitario") DESC`;
  const { productosTienda } = await import("./tienda");
  const codigos = hist.map((h) => h.codigo);
  const vivos = codigos.length ? await productosTienda({ where: { codigo: { in: codigos } } }) : [];
  const porCodigo = new Map(vivos.filter((p) => p.precio > 0).map((p) => [p.codigo, p]));
  const elegidos = codigos.map((c) => porCodigo.get(c)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  // Sin nada vigente de lo que compró: el Trío (mix, dátiles, pasas).
  let base = elegidos.slice(0, 3);
  if (!base.length) {
    const trio = await productosTienda({ where: { OR: [{ producto: { contains: "Mix Clásico con cajú", mode: "insensitive" } }, { producto: { equals: "Dátiles con carozo" } }, { producto: { startsWith: "Pasas de uva negras" } }], presentacion: "x 1 kg" } });
    base = trio.filter((p) => p.precio > 0).slice(0, 3);
  }
  const yaNombres = new Set(elegidos.map((p) => p.producto.toLowerCase()));
  for (const [nombre, pres] of NAVIDENOS) {
    if ([...yaNombres].some((n) => nombre.test(n))) continue;
    const c = (await productosTienda({ where: { producto: { contains: nombre.source.replace(/\\/g, ""), mode: "insensitive" } } })).filter((p) => p.precio > 0 && pres.test(p.presentacion));
    if (c[0]) {
      base.push(c[0]);
      break;
    }
  }
  if (!base.length) return null;
  const costos = new Map(
    (await prisma.product.findMany({ where: { codigo: { in: base.map((p) => p.codigo) } }, select: { codigo: true, costo: true } })).map((c: { codigo: string; costo: unknown }) => [c.codigo, Number(c.costo)]),
  );
  const sueltos: ItemCaja[] = base.map((p) => ({ codigo: p.codigo, nombre: `${p.producto} ${p.presentacion.replace(/^x\s*/, "")}`.trim(), precio: p.precio, costo: costos.get(p.codigo) ?? p.precio * 0.65 }));
  const items = agruparTrio(sueltos);
  const lista = items.reduce((a, i) => a + i.precio, 0);
  // El Trío ya va a precio de promo ($24.000): el descuento de caja sale del resto.
  const trio = items.find((i) => i.codigo === "trio-de-frutos-secos");
  const resto = items.filter((i) => i !== trio);
  const precio = (trio?.precio ?? 0) + (resto.length ? precioCaja(resto.reduce((a, i) => a + i.precio, 0), resto.reduce((a, i) => a + i.costo, 0)) : 0);
  const envio = envioCaja(f.ciudad ?? "");
  return { telefono: f.telefono, nombre: f.nombre ?? "", ciudad: f.ciudad ?? "", items, lista, precio, envio, total: precio + (envio ?? 0) };
}

async function enviar(c: Caja, imagen: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return { ok: false, error: "faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_ID" };
  const res = await fetch(`${GRAPH}/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: c.telefono,
      type: "template",
      template: {
        name: PLANTILLA_PROMO,
        language: { code: "es_AR" },
        components: [
          { type: "header", parameters: [{ type: "image", image: { link: imagen } }] },
          { type: "body", parameters: [{ type: "text", text: primerNombre(c.nombre) || "¿cómo estás?" }, { type: "text", text: tituloCaja(c) }] },
        ],
      },
    }),
  }).catch(() => null);
  if (res?.ok) return { ok: true };
  return { ok: false, error: res ? `${res.status} ${(await res.text()).slice(0, 300)}` : "sin respuesta" };
}

export type ResultadoCaja = { telefono: string; nombre: string; ciudad: string; caja: string; precio: number; lista: number; total: number; placa: string | null; enviado?: boolean; error?: string };

/**
 * simular: arma todas y devuelve la lista (sin mandar). solo: manda a ese número (prueba, sin filtros, sin marcarlo).
 * Si no, manda a los candidatos desde `desde` hasta `limite` (para no pasar el tiempo de la función).
 */
export async function correrCajas(opts: { simular?: boolean; solo?: string; nombreSolo?: string; ciudadSolo?: string; desde?: number; limite?: number } = {}): Promise<{ total: number; resultados: ResultadoCaja[] }> {
  const filas: Fila[] = opts.solo ? [{ telefono: opts.solo, nombre: opts.nombreSolo ?? null, ciudad: opts.ciudadSolo ?? "Villa Carlos Paz" }] : await candidatosCaja();
  const tramo = opts.solo ? filas : filas.slice(opts.desde ?? 0, (opts.desde ?? 0) + (opts.limite ?? 1000));
  const prisma = await db();
  const resultados: ResultadoCaja[] = [];
  for (const f of tramo) {
    // 14/12: el mismo freno que todos los automáticos (salvo la prueba a un número con «solo»).
    if (!opts.simular && !opts.solo && (!automaticoActivo("caja-navidad") || (await bloqueoAutomatico(f.telefono)))) continue;
    const c = await armarCaja(opts.solo ? { ...f, telefono: f.telefono } : f).catch(() => null);
    if (!c) {
      resultados.push({ telefono: f.telefono, nombre: f.nombre ?? "", ciudad: f.ciudad ?? "", caja: "", precio: 0, lista: 0, total: 0, placa: null, error: "no se pudo armar" });
      continue;
    }
    const placa = placaCaja(c);
    const r: ResultadoCaja = { telefono: c.telefono, nombre: c.nombre, ciudad: c.ciudad, caja: c.items.map((i) => i.nombre).join(" + "), precio: c.precio, lista: c.lista, total: c.total, placa };
    if (!opts.simular) {
      if (!placa) r.error = "sin firma de placa";
      else {
        const e = await enviar(c, placa);
        r.enviado = e.ok;
        if (e.ok) {
          const ahora = Date.now();
          // El id «promo.caja.…» cuenta como promo (una por semana) y marca que ya recibió su caja.
          await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${`promo.caja.${c.telefono}.${ahora}`}, ${c.telefono}, 'bot', ${textoCaja(c)})`;
        } else r.error = e.error;
      }
      await new Promise((ok) => setTimeout(ok, 350));
    }
    resultados.push(r);
  }
  return { total: filas.length, resultados };
}
