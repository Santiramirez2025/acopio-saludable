// Reglas puras de Mercado Libre (sin red): qué puede decir una respuesta a una pregunta.
// ML pausa o sanciona si la respuesta tiene datos de contacto o invita a comprar por fuera.

const PROHIBIDO = [
  /https?:\/\/|www\.|\.com\b|\.ar\b/i,
  /whats ?app|wpp|instagram|facebook|telegram|mail|correo electr|@/i,
  /\b\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}\b/,
  /por fuera|fuera de mercado libre|nuestra web|página web|pagina web/i,
];

/** Limpia la respuesta del modelo; null si queda vacía o rompe una regla (entonces la contesta Santiago). */
export function textoRespuestaMl(crudo: string): string | null {
  const t = crudo.replace(/^["«]|["»]$/g, "").replace(/\bperfecto\b[,!.]?\s*/gi, "").replace(/\s+\n/g, "\n").trim().slice(0, 1900);
  if (t.length < 5) return null;
  if (PROHIBIDO.some((r) => r.test(t))) return null;
  return t;
}

/** Qué trae cada publicación de ML, por su SKU: para calcular el costo de hoy. */
export const SKU_ML: Record<string, { combo?: string; codigo?: string; cantidad?: number }> = {
  "AS-DESPENSA-4KG": { combo: "despensa-4-kilos" },
  // 25/11 (Santiago: «mejor vendemos el Trío… publicalo si cierran los números»).
  "AS-TRIO-3KG": { combo: "trio-de-frutos-secos" },
  "AS-ALACENA-3KG": { combo: "alacena-de-frutos-secos" },
  "AS-PANDULCE": { combo: "pan-dulce-casero" },
  "AS-REGALO-NAVIDAD": { combo: "regalo-navideno" },
  "AS-MESA-NAVIDENA": { combo: "mesa-navidena" },
  "AS-NAVIDAD-DULCE": { combo: "navidad-dulce" },
  "AS-PICADA-NAVIDAD": { combo: "picada-de-navidad" },
  "AS-MIXC-2KG": { codigo: "TG-MIXC", cantidad: 2 },
  "AS-MIXC-3KG": { codigo: "TG-MIXC", cantidad: 3 },
  "AS-MIXC-5KG": { codigo: "TG-MIXC", cantidad: 5 },
  // 7/12 (Diego): el mix con cajú y girasol (el más vendido en la web, más barato por kilo) en 5 kg, para bajar el precio por kilo en ML.
  "AS-MIXCG-5KG": { codigo: "TG-MIXCG", cantidad: 5 },
  // Sueltos por bulto (8/11): en ML solo convienen de 3 kg para arriba por el cargo fijo y el envío.
  "AS-DATIL-3KG": { codigo: "LG-DATIL", cantidad: 3 },
  // 30/11 (Diego): el de 5 kg sale de la bolsa cerrada de 5 kg de La Granja (más barata que 5 × 1 kg).
  "AS-DATIL-5KG": { codigo: "LG-DATIL-5KG", cantidad: 1 },
};

/** Cargos de ML (Clásica, alimentos) y envío que paga el vendedor desde $33.000. Revisar cada tanto. */
const ML = { comision: 0.133, iibb: 0.03, envio: 13000 /* 25/11: la venta real de dátiles 5 kg pagó $13.090 de envío (antes se calculaba $9.000) */, fijos: [[15000, 1610], [25000, 3315], [33000, 4017]] as [number, number][], bolsa: 400 };

function netoMl(precio: number): number {
  const fijo = ML.fijos.find(([hasta]) => precio < hasta)?.[1] ?? 0;
  return precio * (1 - ML.comision - ML.iibb) - fijo - (precio >= 33000 ? ML.envio : 0);
}

/** El precio redondo (de a $500) más bajo que deja al menos la ganancia mínima: $8.000 o el 30% del costo. */
export function precioMinimoMl(costo: number): number {
  const ganancia = Math.max(8000, costo * 0.3);
  let p = Math.ceil(((costo + ML.bolsa + ganancia) / (1 - ML.comision - ML.iibb)) / 500) * 500;
  while (netoMl(p) - costo - ML.bolsa < ganancia) p += 500;
  // Bajar mientras siga alcanzando (los cargos fijos son por tramos).
  while (p > 500 && netoMl(p - 500) - costo - ML.bolsa >= ganancia) p -= 500;
  return p;
}

/** Fila de control de precio de una publicación: lista, final con promoción y piso de ganancia (Clásica). */
export type FilaPrecioMl = { id: string; titulo: string; sku: string; tipo: string | null; lista: number; final: number; promo: boolean; promoTipo: string | null; piso: number | null; bajoPiso: boolean };

export function filaPrecioMl(
  it: { id: string; title: string; price: number; original_price?: number | null; listing_type_id?: string | null },
  sku: string,
  venta: { amount?: number | null; regular_amount?: number | null; metadata?: { promotion_type?: string | null } | null } | null,
  piso: number | null,
): FilaPrecioMl {
  const final = Number(venta?.amount ?? it.price);
  const lista = Math.max(final, Number(venta?.regular_amount ?? it.original_price ?? it.price));
  const promo = lista > final;
  return { id: it.id, titulo: it.title, sku, tipo: it.listing_type_id ?? null, lista, final, promo, promoTipo: promo ? (venta?.metadata?.promotion_type ?? "descuento") : null, piso, bajoPiso: piso !== null && final < piso };
}

// ── Seguridad de las notificaciones (12/12, Rodri) ──
// ML no firma las notificaciones: cualquiera puede mandar un POST a /api/ml/notificaciones. El «resource» se pegaba
// tal cual a https://api.mercadolibre.com, así que «.otro-dominio.com/x» armaba https://api.mercadolibre.com.otro-dominio.com/x
// y el token de ML (cabecera Authorization) se iba a ese dominio. Ahora solo pasan recursos con la forma que manda ML
// y de nuestra cuenta, y toda llamada a ML verifica el host antes de mandar el token.
export const ML_API_HOST = "api.mercadolibre.com";

/** Recurso válido de una notificación: «/orders/123» o «/questions/123», nada más. null si no sirve. */
export function recursoNotificacionMl(topic: unknown, resource: unknown): { tipo: "pregunta" | "venta"; id: string } | null {
  if (typeof resource !== "string") return null;
  const venta = /^\/orders\/(\d{1,20})$/.exec(resource);
  if (venta && (topic === "orders_v2" || topic === "orders")) return { tipo: "venta", id: venta[1] };
  const pregunta = /^\/questions\/(\d{1,20})$/.exec(resource);
  if (pregunta && topic === "questions") return { tipo: "pregunta", id: pregunta[1] };
  return null;
}

/** true si la notificación es de nuestra cuenta de vendedor (o si no trae user_id, que ML siempre manda). */
export function esDeNuestraCuentaMl(userIdNotificacion: unknown, nuestroUserId: number): boolean {
  return Number(userIdNotificacion) === Number(nuestroUserId) && Number(nuestroUserId) > 0;
}

/** URL a la API de ML para una ruta interna; tira error si la ruta no es relativa o el host no es el de ML. */
export function urlApiMl(ruta: string): string {
  if (!ruta.startsWith("/") || ruta.startsWith("//")) throw new Error("ML: ruta inválida");
  const u = new URL(`https://${ML_API_HOST}${ruta}`);
  if (u.host !== ML_API_HOST || u.protocol !== "https:" || u.username || u.password) throw new Error("ML: host inválido");
  return u.toString();
}
