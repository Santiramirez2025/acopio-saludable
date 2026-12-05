// Placa de la lista de precios con foto de cada producto, para WhatsApp (ver lib/lista-precios.ts).
// GET ?g=frutos|semillas. Pública: son los mismos precios del catálogo. La CDN la guarda una hora.
import { productosTienda } from "@/lib/tienda";
import { pesos } from "@/lib/precios";
import { urlSitio } from "@/lib/sitio";
import { fechaLarga } from "@/lib/presupuesto-imagen";
import { canonicaLista, elegirParaLista, GRUPOS_LISTA, type GrupoLista } from "@/lib/lista-precios";
import { admiteFreno, ipDe, LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS } from "@/lib/freno";
import { fotoParaLista, placaLista } from "@/lib/lista-precios-imagen";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function bajar(url: string): Promise<Buffer | null> {
  try {
    const r = await fetch(url.startsWith("http") ? url : `${urlSitio()}${url}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    return fotoParaLista(Buffer.from(await r.arrayBuffer()));
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const g = params.get("g") as GrupoLista | null;
  const grupo = g && g in GRUPOS_LISTA ? GRUPOS_LISTA[g] : null;
  if (!grupo) return new Response("No encontrado", { status: 404 });
  // Una URL que no es la del bot no arma la placa: va a la de esta hora, que la CDN ya tiene (ver canonicaLista).
  const buena = canonicaLista(params);
  if (buena) return new Response(null, { status: 307, headers: { location: buena, "cache-control": "public, max-age=60, s-maxage=300" } });
  // Lo que pasa la CDN y llega acá es caro: tope por IP y por instancia (Meta pide cada placa una vez por hora).
  if (!admiteFreno(`lista-precios:${ipDe(req)}`, LISTA_PRECIOS_MAX_POR_IP, VENTANA_PUBLICA_MS)) {
    return new Response("Demasiados pedidos", { status: 429, headers: { "retry-after": "600" } });
  }
  try {
    const filas = await productosTienda({ where: { categoria: { in: [...grupo.categorias] }, fotoUrl: { not: null } }, orderBy: [{ gancho: "desc" }, { vendidos: "desc" }, { producto: "asc" }], take: 60 });
    const elegidos = elegirParaLista(filas);
    if (elegidos.length < 2) return new Response("Sin productos", { status: 503 });
    const fotos = await Promise.all(elegidos.map((p) => (p.fotoUrl ? bajar(p.fotoUrl) : null)));
    const jpg = await placaLista({
      titulo: grupo.titulo,
      fecha: fechaLarga(Date.now()),
      items: elegidos.map((p, i) => ({ nombre: p.producto, detalle: p.presentacion, precio: pesos(p.precio), foto: fotos[i] })),
    });
    return new Response(new Uint8Array(jpg), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    console.error("lista de precios: no se pudo armar la placa", e);
    return new Response("Error", { status: 500 });
  }
}
