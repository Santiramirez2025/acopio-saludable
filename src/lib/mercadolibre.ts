// Mercado Libre: la cuenta de vendedor conectada por OAuth (app «Panel Acopio Carlos Paz 5152»).
//
// Para qué: en ML posiciona quien contesta rápido y bien, vende y no tiene reclamos. Las preguntas
// las contesta el mismo criterio del vendedor de WhatsApp en menos de un minuto, a cualquier hora,
// y cada mañana llega un parte con visitas, preguntas, ventas y reputación para decidir.
//
// Se conecta una sola vez desde /api/ml/autorizar (hace falta una app creada en
// developers.mercadolibre.com.ar con ML_CLIENT_ID y ML_CLIENT_SECRET). El token vive en la base y se renueva solo.

import { prisma } from "./prisma";
import { urlSitio } from "./sitio";
import { avisarSantiago } from "./avisos";
import { textoRespuestaMl, precioMinimoMl, SKU_ML, filaPrecioMl, urlApiMl, type FilaPrecioMl } from "./mercadolibre-reglas";

const API = "https://api.mercadolibre.com";
const MODELO = process.env.VENDEDOR_MODELO || "claude-haiku-5-5";

type Token = { access_token: string; refresh_token: string; user_id: number; vence: Date };

export const redirigirA = () => `${urlSitio()}/api/ml/callback`;

export function urlAutorizar(): string | null {
  const id = process.env.ML_CLIENT_ID?.trim();
  if (!id) return null;
  return `https://auth.mercadolibre.com.ar/authorization?response_type=code&client_id=${encodeURIComponent(id)}&redirect_uri=${encodeURIComponent(redirigirA())}`;
}

async function guardar(j: { access_token: string; refresh_token: string; user_id: number; expires_in: number }): Promise<Token> {
  const vence = new Date(Date.now() + (j.expires_in - 300) * 1000);
  await prisma.$executeRaw`
    INSERT INTO "MlToken" ("id", "accessToken", "refreshToken", "userId", "vence") VALUES (1, ${j.access_token}, ${j.refresh_token}, ${j.user_id}, ${vence})
    ON CONFLICT ("id") DO UPDATE SET "accessToken" = EXCLUDED."accessToken", "refreshToken" = EXCLUDED."refreshToken", "userId" = EXCLUDED."userId", "vence" = EXCLUDED."vence"`;
  return { access_token: j.access_token, refresh_token: j.refresh_token, user_id: j.user_id, vence };
}

async function pedirToken(body: Record<string, string>): Promise<Token> {
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ client_id: (process.env.ML_CLIENT_ID ?? "").trim(), client_secret: (process.env.ML_CLIENT_SECRET ?? "").trim(), ...body }),
  });
  if (!res.ok) throw new Error(`ML oauth ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return guardar(await res.json());
}

export const canjearCodigo = (code: string) => pedirToken({ grant_type: "authorization_code", code, redirect_uri: redirigirA() });

export async function conectado(): Promise<boolean> {
  const r = await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "MlToken"`.catch(() => [{ n: 0 }]);
  return (r[0]?.n ?? 0) > 0;
}

async function token(): Promise<Token> {
  const r = await prisma.$queryRaw<{ accessToken: string; refreshToken: string; userId: bigint; vence: Date }[]>`SELECT * FROM "MlToken" WHERE "id" = 1`;
  const t = r[0];
  if (!t) throw new Error("Mercado Libre no está conectado: entrá a /api/ml/autorizar");
  if (new Date(t.vence).getTime() > Date.now()) return { access_token: t.accessToken, refresh_token: t.refreshToken, user_id: Number(t.userId), vence: t.vence };
  // El refresh token de ML es de un solo uso: se guarda el nuevo apenas llega.
  return pedirToken({ grant_type: "refresh_token", refresh_token: t.refreshToken });
}

export /** 23/11: el multiget «/items?ids=…» empezó a dar 403 «Resource deprecated»; se piden de a uno, en paralelo. */
async function mlItems<T>(ids: string[], atributos: string): Promise<{ code: number; body: T }[]> {
  return Promise.all(
    ids.map((id) =>
      ml<T>(`/items/${id}?attributes=${atributos}`)
        .then((body) => ({ code: 200, body }))
        .catch(() => ({ code: 404, body: {} as T })),
    ),
  );
}

async function ml<T = unknown>(ruta: string, init: RequestInit = {}): Promise<T> {
  // El token solo viaja a api.mercadolibre.com (ver urlApiMl): una ruta rara corta acá, antes de mandar nada.
  const url = urlApiMl(ruta);
  const t = await token();
  const res = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${t.access_token}`, "content-type": "application/json", accept: "application/json", ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`ML ${ruta} ${res.status}: ${(await res.text()).slice(0, 1500)}`);
  return res.json() as Promise<T>;
}

export const miUsuario = async () => (await token()).user_id;

type Pregunta = { id: number; text: string; status: string; item_id: string; from?: { id: number }; date_created: string };
type Item = { id: string; title: string; price: number; available_quantity: number; permalink: string; status: string };

async function descripcion(itemId: string): Promise<string> {
  const d = await ml<{ plain_text?: string }>(`/items/${itemId}/description`).catch(() => ({ plain_text: "" }));
  return (d.plain_text ?? "").slice(0, 1500);
}

/** Redacta la respuesta con el mismo criterio del vendedor, respetando las reglas de ML (sin datos de contacto ni links). */
async function redactar(p: Pregunta, item: Item, otras: Item[]): Promise<string | null> {
  return (await borrador(p, item, otras)).texto;
}

/** Borrador crudo y limpio de la respuesta, con el motivo si no se puede publicar. */
async function borrador(p: Pregunta, item: Item, otras: Item[]): Promise<{ crudo: string | null; texto: string | null; motivo?: string }> {
  const clave = process.env.ANTHROPIC_API_KEY;
  if (!clave) return { crudo: null, texto: null, motivo: "sin ANTHROPIC_API_KEY" };
  const desc = await descripcion(item.id);
  const pedir = () => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": clave, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: 300,
      system:
        "Contestás preguntas de compradores en Mercado Libre para Acopio Saludable (frutos secos y mixes armados en el día en Villa Carlos Paz, Córdoba; envío gratis a todo el país por Mercado Envíos). " +
        "Rioplatense, de vos, cálido y profesional, máximo 60 palabras. Empezá con «¡Hola!» y terminá invitando a comprar («Podés comprarlo ahora y te llega por Mercado Envíos») o con «Saludos, Acopio Saludable». " +
        "Respondé SOLO con lo que dice la publicación: si no está, decí que no lo tenés confirmado. Nunca inventes stock, fechas de entrega exactas, vencimientos ni atributos (sin TACC, sin azúcar) que no figuren. " +
        "PROHIBIDO por Mercado Libre: teléfonos, WhatsApp, mails, redes, links, la web propia, ofrecer vender por fuera o descuentos por fuera. Si pide algo de otra publicación nuestra, nombrala por su título. " +
        "Nunca uses la palabra «perfecto».",
      messages: [
        {
          role: "user",
          content: `Publicación: ${item.title} · $${item.price} · stock ${item.available_quantity}\nDescripción:\n${desc}\n\nOtras publicaciones nuestras: ${otras.map((o) => `${o.title} ($${o.price})`).join(" · ")}\n\nPregunta: ${p.text}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => null);
  // Un reintento si la IA no contesta o devuelve texto vacío (pasó el 11/11 y la pregunta quedó 2 días sin respuesta).
  let crudo = "";
  let estado: number | string = "sin conexión";
  for (let intento = 0; intento < 2 && !crudo.trim(); intento++) {
    const res = await pedir();
    estado = res?.status ?? "sin conexión";
    if (!res?.ok) continue;
    const j = (await res.json().catch(() => ({}))) as { content?: { text?: string }[] };
    crudo = (j.content ?? []).map((b) => b.text ?? "").join("");
  }
  if (!crudo.trim()) return { crudo: null, texto: null, motivo: `la IA devolvió texto vacío o no respondió (${estado})` };
  const texto = textoRespuestaMl(crudo);
  return texto ? { crudo, texto } : { crudo, texto: null, motivo: "el borrador rompe una regla de ML (contacto, link o número)" };
}

/** Solo lectura: preguntas sin responder con su texto, la publicación y el borrador (no publica nada). */
export async function preguntasPendientes(): Promise<{ id: number; fecha: string; publicacion: string; pregunta: string; borrador: string | null; motivo?: string }[]> {
  const uid = await miUsuario();
  const r = await ml<{ questions: Pregunta[] }>(`/questions/search?seller_id=${uid}&status=UNANSWERED&api_version=4`);
  const items = await misItems().catch(() => [] as Item[]);
  const out = [];
  for (const p of r.questions ?? []) {
    const item = items.find((i) => i.id === p.item_id) ?? (await ml<Item>(`/items/${p.item_id}`));
    const b = await borrador(p, item, items.filter((i) => i.id !== item.id));
    out.push({ id: p.id, fecha: p.date_created, publicacion: `${item.id} · ${item.title}`, pregunta: p.text, borrador: b.texto ?? b.crudo, motivo: b.motivo });
  }
  return out;
}

async function misItems(): Promise<Item[]> {
  const uid = await miUsuario();
  const ids = (await ml<{ results: string[] }>(`/users/${uid}/items/search?status=active&limit=50`)).results;
  if (!ids.length) return [];
  const r = await mlItems<Item>(ids, "id,title,price,available_quantity,permalink,status");
  return r.filter((x) => x.code === 200).map((x) => x.body);
}

/** Contesta una pregunta. Si no puede (sin IA o la respuesta no pasa las reglas), avisa a Santiago con el link. */
export async function responderPregunta(id: number | string): Promise<"respondida" | "ya" | "aviso"> {
  const p = await ml<Pregunta>(`/questions/${id}`);
  if (p.status !== "UNANSWERED") return "ya";
  const items = await misItems().catch(() => [] as Item[]);
  const item = items.find((i) => i.id === p.item_id) ?? (await ml<Item>(`/items/${p.item_id}`));
  const texto = await redactar(p, item, items.filter((i) => i.id !== item.id));
  if (!texto) {
    await avisarSantiago("Pregunta en Mercado Libre", `❓ Pregunta en ML sin responder (${item.title}): «${p.text}». Contestala en vendedores.mercadolibre.com.ar/preguntas`);
    return "aviso";
  }
  await ml(`/answers`, { method: "POST", body: JSON.stringify({ question_id: p.id, text: texto }) });
  await avisarSantiago("Pregunta respondida en ML", `💬 ML · ${item.title}\nPreguntaron: «${p.text}»\nRespondimos: «${texto}»`);
  return "respondida";
}

/** Respuesta escrita por un agente o por Santiago (POST /api/admin/ml accion "responder"): pasa por las mismas reglas
 *  de ML que la automática (sin contacto, links ni números de teléfono, sin «perfecto»). */
export async function responderPreguntaConTexto(id: number | string, textoPropuesto: string): Promise<{ estado: "respondida" | "ya"; texto?: string }> {
  const texto = textoRespuestaMl(textoPropuesto);
  if (!texto) throw new Error("la respuesta rompe una regla de ML (contacto, link o número) o está vacía");
  const p = await ml<Pregunta>(`/questions/${id}`);
  if (p.status !== "UNANSWERED") return { estado: "ya" };
  await ml(`/answers`, { method: "POST", body: JSON.stringify({ question_id: p.id, text: texto }) });
  return { estado: "respondida", texto };
}

/** Barrido: contesta todo lo pendiente (por si se perdió una notificación). */
export async function responderPendientes(): Promise<{ respondidas: number; avisos: number }> {
  const uid = await miUsuario();
  const r = await ml<{ questions: Pregunta[] }>(`/questions/search?seller_id=${uid}&status=UNANSWERED&api_version=4`);
  let respondidas = 0;
  let avisos = 0;
  for (const p of r.questions ?? []) {
    const e = await responderPregunta(p.id).catch(() => "aviso" as const);
    if (e === "respondida") respondidas++;
    if (e === "aviso") avisos++;
  }
  return { respondidas, avisos };
}

/** Venta nueva: aviso a Santiago con lo que hay que preparar. */
export async function avisarVenta(recurso: string): Promise<void> {
  const o = await ml<{ id: number; status: string; total_amount: number; order_items: { item: { title: string }; quantity: number }[]; buyer?: { nickname?: string } }>(recurso);
  if (o.status !== "paid") return;
  const ya = await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "CronCorrida" WHERE "nombre" = 'ml-venta' AND "detalle" = ${String(o.id)}`;
  if ((ya[0]?.n ?? 0) > 0) return;
  await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('ml-venta', true, ${String(o.id)})`;
  const que = o.order_items.map((i) => `${i.quantity} × ${i.item.title}`).join("\n");
  await avisarSantiago("Venta en Mercado Libre", `🟡 ¡Venta en Mercado Libre! $${o.total_amount}\n${que}\nPreparalo hoy y despachalo con la etiqueta de Mercado Envíos (vendedores.mercadolibre.com.ar/ventas).`);
}


/** Costo de hoy de lo que trae cada publicación (según su SKU), con los costos que actualiza la lista de La Granja. */
async function costoDeSku(sku: string): Promise<number | null> {
  const d = SKU_ML[sku];
  if (!d) return null;
  if (d.combo) {
    const c = await prisma.combo.findUnique({ where: { slug: d.combo }, include: { items: { include: { product: { select: { costo: true } } } } } }).catch(() => null);
    if (!c?.items.length) return null;
    return c.items.reduce((s, i) => s + Number(i.product.costo) * i.cantidad, 0);
  }
  const p = await prisma.product.findUnique({ where: { codigo: d.codigo! }, select: { costo: true } });
  return p ? Number(p.costo) * (d.cantidad ?? 1) : null;
}

/** Sube el precio en ML cuando el costo subió y la ganancia quedó debajo de la mínima. Nunca baja precios. */
export async function ajustarPreciosMl(): Promise<string[]> {
  const uid = await miUsuario();
  const ids = (await ml<{ results: string[] }>(`/users/${uid}/items/search?status=active&limit=50`)).results;
  if (!ids.length) return [];
  const r = await mlItems<{ id: string; title: string; price: number; seller_custom_field?: string | null; attributes?: { id: string; value_name?: string | null }[] }>(ids, "id,title,price,seller_custom_field,attributes");
  const cambios: string[] = [];
  for (const { body: it } of r.filter((x) => x.code === 200)) {
    const sku = it.seller_custom_field || it.attributes?.find((a) => a.id === "SELLER_SKU")?.value_name || "";
    const costo = await costoDeSku(sku);
    if (costo === null) continue;
    const minimo = precioMinimoMl(costo);
    if (minimo <= it.price) continue;
    try {
      await ml(`/items/${it.id}`, { method: "PUT", body: JSON.stringify({ price: minimo }) });
      cambios.push(`${it.title.slice(0, 40)}: $${it.price} → $${minimo}`);
    } catch (e) {
      cambios.push(`${it.title.slice(0, 40)}: no pude subirlo a $${minimo} (${String(e).slice(0, 60)})`);
    }
  }
  if (cambios.length) await avisarSantiago("Precios de Mercado Libre", `💲 Subieron costos en La Granja y ajusté ML:\n${cambios.join("\n")}`);
  return cambios;
}

/** Ventas pagadas de los últimos `dias` días: qué se vendió, cuánto, comisión de ML y estado del envío (sin datos personales del comprador). */
export async function ventasRecientes(dias = 7): Promise<
  { id: number; fecha: string; total: number; comision: number; items: { titulo: string; sku: string | null; cantidad: number; precio: number }[]; envio: { id: number | null; tipo: string | null; estado: string | null; subestado: string | null; destino: string | null; despacharAntesDe: string | null; plazo: unknown } }[]
> {
  const uid = await miUsuario();
  const desde = new Date(Date.now() - Math.max(1, Math.min(60, dias)) * 86_400_000).toISOString().slice(0, 10);
  type Orden = {
    id: number; date_created: string; total_amount: number; shipping?: { id?: number | null };
    order_items: { item: { title: string; seller_sku?: string | null }; quantity: number; unit_price: number; sale_fee?: number }[];
  };
  const r = await ml<{ results?: Orden[] }>(`/orders/search?seller=${uid}&order.status=paid&order.date_created.from=${desde}T00:00:00.000-03:00&sort=date_desc`);
  return Promise.all(
    (r.results ?? []).map(async (o) => {
      const idEnvio = o.shipping?.id ?? null;
      const e = idEnvio
        ? await ml<{ logistic_type?: string; status?: string; substatus?: string | null; receiver_address?: { city?: { name?: string }; state?: { name?: string } } }>(`/shipments/${idEnvio}`).catch(() => null)
        : null;
      // 25/11: hasta cuándo hay que despacharlo (Santiago: «¿hasta qué hora lo puedo llevar?»).
      const sla = idEnvio ? await ml<{ expected_date?: string; status?: string }>(`/shipments/${idEnvio}/sla`).catch(() => null) : null;
      const destino = [e?.receiver_address?.city?.name, e?.receiver_address?.state?.name].filter(Boolean).join(", ") || null;
      return {
        id: o.id,
        fecha: o.date_created,
        total: o.total_amount,
        comision: o.order_items.reduce((s, i) => s + (i.sale_fee ?? 0) * i.quantity, 0),
        items: o.order_items.map((i) => ({ titulo: i.item.title, sku: i.item.seller_sku ?? null, cantidad: i.quantity, precio: i.unit_price })),
        envio: { id: idEnvio, tipo: e?.logistic_type ?? null, estado: e?.status ?? null, subestado: e?.substatus ?? null, destino, despacharAntesDe: sla?.expected_date ?? null, plazo: sla },
      };
    }),
  );
}

/** Parte diario: visitas de ayer por publicación, preguntas, ventas y reputación. */
export async function parteDiario({ avisar = false }: { avisar?: boolean } = {}): Promise<string> {
  const uid = await miUsuario();
  const items = await misItems();
  const ayer = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const visitas = await Promise.all(
    items.map(async (i) => {
      const v = await ml<{ total_visits?: number }>(`/items/${i.id}/visits/time_window?last=7&unit=day`).catch(() => ({ total_visits: 0 }));
      return { titulo: i.title, visitas: v.total_visits ?? 0, stock: i.available_quantity };
    }),
  );
  const u = await ml<{ seller_reputation?: { level_id?: string | null; transactions?: { completed?: number } } }>(`/users/${uid}`);
  const ventas = await ml<{ paging?: { total?: number } }>(`/orders/search?seller=${uid}&order.status=paid&order.date_created.from=${ayer}T00:00:00.000-03:00`).catch(() => ({ paging: { total: 0 } }));
  const pendientes = await responderPendientes().catch(() => ({ respondidas: 0, avisos: 0 }));
  const subidos = await ajustarPreciosMl().catch(() => [] as string[]);
  const total = visitas.reduce((s, v) => s + v.visitas, 0);
  const lineas = [
    `📊 Mercado Libre · últimos 7 días: ${total} visitas · ventas desde ayer: ${ventas.paging?.total ?? 0} · reputación: ${u.seller_reputation?.level_id ?? "sin calcular"} (${u.seller_reputation?.transactions?.completed ?? 0} ventas)`,
    ...visitas.sort((a, b) => b.visitas - a.visitas || a.titulo.localeCompare(b.titulo)).map((v) => `• ${v.titulo.slice(0, 45)}: ${v.visitas} visitas${v.stock <= 1 ? " · ⚠️ sin stock" : ""}`),
    subidos.length ? `Precios ajustados por suba de costos: ${subidos.length}.` : "Precios: sin cambios de costo.",
    pendientes.respondidas || pendientes.avisos ? `Preguntas: ${pendientes.respondidas} respondidas ahora, ${pendientes.avisos} para vos.` : "Preguntas: todas respondidas.",
  ];
  const texto = lineas.join("\n");
  // Solo el programador del día le manda el parte a Santiago, y una vez por día. Cuando un agente lo
  // consulta (Diego lo pedía varias veces seguidas), se le devuelve el texto sin mandarle nada a él.
  if (avisar) {
    const { prisma } = await import("./prisma");
    const ya = await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "CronCorrida" WHERE "nombre" = 'aviso-parte-ml' AND "fecha" > now() - interval '20 hours'`.catch(() => [{ n: 0 }]);
    if (!(ya[0]?.n ?? 0)) {
      await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES ('aviso-parte-ml', true, 'enviado')`.catch(() => undefined);
      await avisarSantiago("Parte de Mercado Libre", texto);
    }
  }
  return texto;
}

/**
 * Cambia el precio de una publicación (para el Encargado de Mercado Libre). Nunca por debajo del piso
 * de ganancia (precioMinimoMl del costo actual) y siempre redondeado a $500.
 */
export async function cambiarPrecioMl(itemId: string, precio: number): Promise<{ antes: number; despues: number; piso: number | null }> {
  const id = itemId.toUpperCase().startsWith("MLA") ? itemId.toUpperCase() : `MLA${itemId}`;
  const it = await ml<{ id: string; price: number; seller_custom_field?: string | null; attributes?: { id: string; value_name?: string | null }[] }>(`/items/${id}?attributes=id,price,seller_custom_field,attributes`);
  const sku = it.seller_custom_field || it.attributes?.find((a) => a.id === "SELLER_SKU")?.value_name || "";
  const costo = await costoDeSku(sku);
  const piso = costo === null ? null : precioMinimoMl(costo);
  const nuevo = Math.round(precio / 500) * 500;
  if (piso !== null && nuevo < piso) throw new Error(`$${nuevo} queda por debajo del piso de ganancia ($${piso})`);
  if (piso === null && nuevo < it.price) throw new Error("No conozco el costo de esa publicación: solo se puede subir el precio");
  await ml(`/items/${id}`, { method: "PUT", body: JSON.stringify({ price: nuevo }) });
  return { antes: it.price, despues: nuevo, piso };
}

/**
 * Solo lectura: por cada publicación activa, precio de lista, precio final (con la promoción que esté
 * corriendo), si hay promoción y el piso de ganancia. Para que el Encargado de ML controle pisos sin Chrome.
 * No cambia nada en Mercado Libre.
 */
export async function preciosMl(): Promise<FilaPrecioMl[]> {
  const uid = await miUsuario();
  const ids = (await ml<{ results: string[] }>(`/users/${uid}/items/search?status=active&limit=50`)).results;
  if (!ids.length) return [];
  type It = { id: string; title: string; price: number; original_price?: number | null; listing_type_id?: string | null; seller_custom_field?: string | null; attributes?: { id: string; value_name?: string | null }[] };
  const r = await mlItems<It>(ids, "id,title,price,original_price,listing_type_id,seller_custom_field,attributes");
  const filas = await Promise.all(
    r.filter((x) => x.code === 200).map(async ({ body: it }) => {
      const sku = it.seller_custom_field || it.attributes?.find((a) => a.id === "SELLER_SKU")?.value_name || "";
      const venta = await ml<{ amount?: number | null; regular_amount?: number | null; metadata?: { promotion_type?: string | null } | null }>(`/items/${it.id}/sale_price?context=channel_marketplace`).catch(() => null);
      const costo = await costoDeSku(sku).catch(() => null);
      return filaPrecioMl(it, sku, venta, costo === null ? null : precioMinimoMl(costo));
    }),
  );
  return filas.sort((a, b) => Number(b.bajoPiso) - Number(a.bajoPiso) || a.titulo.localeCompare(b.titulo));
}

// ——— Acciones del Encargado de ML por API (sin Chrome) ———————————————————————————————————————

const mla = (itemId: string) => (itemId.toUpperCase().startsWith("MLA") ? itemId.toUpperCase() : `MLA${itemId}`);

/** Cambia el título (ML lo permite mientras la publicación no tenga ventas). Máximo 60 caracteres. */
export async function cambiarTituloMl(itemId: string, titulo: string): Promise<{ antes: string; despues: string }> {
  const t = titulo.replace(/\s+/g, " ").trim().slice(0, 60);
  if (t.length < 10) throw new Error("Título muy corto");
  const it = await ml<{ title: string }>(`/items/${mla(itemId)}?attributes=title`);
  await ml(`/items/${mla(itemId)}`, { method: "PUT", body: JSON.stringify({ title: t }) });
  return { antes: it.title, despues: t };
}

/** Cambia la descripción (texto plano). */
export async function cambiarDescripcionMl(itemId: string, texto: string): Promise<{ ok: true }> {
  const t = texto.trim().slice(0, 50_000);
  if (t.length < 30) throw new Error("Descripción muy corta");
  await ml(`/items/${mla(itemId)}/description?api_version=2`, { method: "PUT", body: JSON.stringify({ plain_text: t }) });
  return { ok: true };
}

/** Reemplaza la primera foto por una URL pública (las demás quedan igual, en el mismo orden). */
export async function cambiarFotoPrincipalMl(itemId: string, url: string): Promise<{ antes: string | null; fotos: number }> {
  if (!/^https:\/\//.test(url)) throw new Error("La foto tiene que ser una URL https");
  const it = await ml<{ pictures?: { id: string; secure_url?: string }[] }>(`/items/${mla(itemId)}?attributes=pictures`);
  const resto = (it.pictures ?? []).slice(1).map((f) => ({ id: f.id }));
  await ml(`/items/${mla(itemId)}`, { method: "PUT", body: JSON.stringify({ pictures: [{ source: url }, ...resto] }) });
  return { antes: it.pictures?.[0]?.secure_url ?? null, fotos: resto.length + 1 };
}

/** Las fotos de una publicación, en orden (posición 1 = la principal), con su URL en ML. */
export async function fotosMl(itemId: string): Promise<{ posicion: number; id: string; url: string | null }[]> {
  const it = await ml<{ pictures?: { id: string; secure_url?: string }[] }>(`/items/${mla(itemId)}?attributes=pictures`);
  return (it.pictures ?? []).map((f, i) => ({ posicion: i + 1, id: f.id, url: f.secure_url ?? null }));
}

/** Reemplaza la foto de una posición (1 = principal) por una URL pública; las demás quedan igual y en el mismo orden. */
export async function cambiarFotoMl(itemId: string, posicion: number, url: string): Promise<{ antes: string | null; fotos: number }> {
  if (!/^https:\/\//.test(url)) throw new Error("La foto tiene que ser una URL https");
  const it = await ml<{ pictures?: { id: string; secure_url?: string }[] }>(`/items/${mla(itemId)}?attributes=pictures`);
  const fotos = it.pictures ?? [];
  if (!Number.isInteger(posicion) || posicion < 1 || posicion > fotos.length) throw new Error(`Posición ${posicion} fuera de rango (la publicación tiene ${fotos.length} fotos)`);
  const nuevas = fotos.map((f, i) => (i === posicion - 1 ? { source: url } : { id: f.id }));
  await ml(`/items/${mla(itemId)}`, { method: "PUT", body: JSON.stringify({ pictures: nuevas }) });
  return { antes: fotos[posicion - 1]?.secure_url ?? null, fotos: nuevas.length };
}

/** Agrega fotos al final de una publicación por URL pública; las que ya tiene quedan igual y en el mismo orden. */
export async function agregarFotosMl(itemId: string, urls: string[]): Promise<{ antes: number; fotos: number }> {
  if (!urls.length || urls.some((u) => !/^https:\/\//.test(u))) throw new Error("Las fotos tienen que ser URLs https");
  const it = await ml<{ pictures?: { id: string }[] }>(`/items/${mla(itemId)}?attributes=pictures`);
  const fotos = it.pictures ?? [];
  const nuevas = [...fotos.map((f) => ({ id: f.id })), ...urls.map((source) => ({ source }))];
  await ml(`/items/${mla(itemId)}`, { method: "PUT", body: JSON.stringify({ pictures: nuevas }) });
  return { antes: fotos.length, fotos: nuevas.length };
}

/** Estado real de una publicación (activa, pausada, en revisión) y por qué. */
export async function estadoRealMl(itemId: string): Promise<{ estado: string; motivo: string[]; titulo: string; fotos: number }> {
  const it = await ml<{ status: string; sub_status?: string[]; title: string; pictures?: unknown[] }>(`/items/${mla(itemId)}?attributes=status,sub_status,title,pictures`);
  return { estado: it.status, motivo: it.sub_status ?? [], titulo: it.title, fotos: it.pictures?.length ?? 0 };
}

/** Pausa o reactiva una publicación. */
export async function estadoPublicacionMl(itemId: string, estado: "paused" | "active"): Promise<{ estado: string }> {
  await ml(`/items/${mla(itemId)}`, { method: "PUT", body: JSON.stringify({ status: estado }) });
  return { estado };
}

/** Las promociones en las que está una publicación (para sacar las que perforan el piso). */
export async function promocionesMl(itemId: string): Promise<unknown> {
  return ml(`/seller-promotions/items/${mla(itemId)}?app_version=v2`);
}

/** Saca una publicación de una promoción (por ejemplo, un descuento que la deja bajo el piso). */
export async function quitarPromocionMl(itemId: string, tipo: string, promocionId?: string): Promise<{ ok: true }> {
  const q = new URLSearchParams({ promotion_type: tipo, app_version: "v2", ...(promocionId ? { promotion_id: promocionId } : {}) });
  await ml(`/seller-promotions/items/${mla(itemId)}?${q}`, { method: "DELETE" });
  return { ok: true };
}

/** Qué categoría sugiere ML para un título (para publicar bien). */
export async function categoriaMl(titulo: string): Promise<unknown> {
  return ml(`/sites/MLA/domain_discovery/search?limit=3&q=${encodeURIComponent(titulo)}`);
}

/**
 * Publica un producto nuevo. El precio nunca por debajo del piso de ganancia del SKU (costo actual);
 * si no se conoce el costo del SKU, no se publica.
 */
export async function publicarMl(p: { titulo: string; categoria: string; precio: number; stock?: number; sku: string; fotos: string[]; descripcion?: string; atributos?: { id: string; value_name: string }[]; tipo?: "gold_special" | "gold_pro" }): Promise<{ id: string; link: string; piso: number }> {
  const costo = await costoDeSku(p.sku);
  if (costo === null) throw new Error(`No conozco el costo del SKU ${p.sku}: no se publica sin piso de ganancia`);
  const piso = precioMinimoMl(costo);
  const precio = Math.round(p.precio / 500) * 500;
  if (precio < piso) throw new Error(`$${precio} queda por debajo del piso de ganancia ($${piso})`);
  if (!p.fotos.length) throw new Error("Falta al menos una foto (URL pública)");
  // ML (modelo de productos de usuario) exige family_name; en algunas categorías además rechaza title.
  const cuerpo = (conTitulo: boolean) => JSON.stringify({
      ...(conTitulo ? { title: p.titulo.slice(0, 60) } : {}), family_name: p.titulo.slice(0, 60), category_id: p.categoria, price: precio, currency_id: "ARS", available_quantity: Math.max(1, Math.min(p.stock ?? 20, 999)),
      buying_mode: "buy_it_now", condition: "new", listing_type_id: p.tipo ?? "gold_special",
      pictures: p.fotos.slice(0, 10).map((source) => ({ source })),
      attributes: [{ id: "SELLER_SKU", value_name: p.sku }, ...(p.atributos ?? [])],
    });
  const item = await ml<{ id: string; permalink: string }>("/items", { method: "POST", body: cuerpo(true) }).catch((e: unknown) => {
    if (/\btitle\b/i.test(String(e instanceof Error ? e.message : e))) return ml<{ id: string; permalink: string }>("/items", { method: "POST", body: cuerpo(false) });
    throw e;
  });
  if (p.descripcion) await cambiarDescripcionMl(item.id, p.descripcion).catch(() => null);
  return { id: item.id, link: item.permalink, piso };
}

/** Atributos de una publicación nuestra (para copiar los obligatorios de la categoría al publicar otra parecida). */
export async function atributosMl(itemId: string): Promise<{ categoria: string; atributos: { id: string; nombre: string; valor: string | null }[] }> {
  const it = await ml<{ category_id: string; attributes?: { id: string; name: string; value_name: string | null }[] }>(`/items/${itemId}`);
  return { categoria: it.category_id, atributos: (it.attributes ?? []).map((a) => ({ id: a.id, nombre: a.name, valor: a.value_name })) };
}
