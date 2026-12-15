// 15/12: corregir un pedido sin entregar desde los agentes, igual que el formulario «Corregir pedido» del panel.
// POST { id | codigo: "AS-00279", motivo, cantidades?: { [itemId]: n }, precios?: { [itemId]: $ },
//        agregar?: [{ codigo, cantidad, precio? } | { producto, presentacion?, cantidad, precio, costo? }],
//        envioCobrado?, total?, medioPago?: "TRANSFERENCIA" | "AL_RECIBIR", calle?, ciudad?, provincia?, entrega? }
// Los ids de renglón salen de GET /api/admin/agentes/datos?que=pedidos. No le escribe al cliente ni cambia el estado.
import { esAdmin, esSesionAdmin } from "@/lib/admin-acceso";
import { corregirPedido, ErrorCorreccion, type EntradaCorreccion } from "@/lib/corregir-pedido-db";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const num = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : Number(v));

function mapa(v: unknown): Record<number, number> | undefined {
  if (!v || typeof v !== "object") return undefined;
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [Number(k), Number(x)]));
}

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = Number(b.id) || Number.parseInt(String(b.codigo ?? "").replace(/\D/g, ""), 10);
  if (!Number.isFinite(id) || id <= 0) return NextResponse.json({ error: "Falta id o codigo (AS-00279)" }, { status: 400 });
  const medio = b.medioPago === "TRANSFERENCIA" || b.medioPago === "AL_RECIBIR" ? b.medioPago : undefined;
  if (b.medioPago !== undefined && !medio) return NextResponse.json({ error: "medioPago = TRANSFERENCIA | AL_RECIBIR" }, { status: 400 });
  const entrada: EntradaCorreccion = {
    motivo: String(b.motivo ?? ""),
    cantidades: mapa(b.cantidades),
    precios: mapa(b.precios),
    agregar: Array.isArray(b.agregar)
      ? (b.agregar as Record<string, unknown>[]).map((a) => ({
          codigo: a.codigo ? String(a.codigo) : undefined,
          producto: a.producto ? String(a.producto) : undefined,
          presentacion: a.presentacion ? String(a.presentacion) : undefined,
          cantidad: Number(a.cantidad) || 1,
          precio: num(a.precio),
          costo: num(a.costo),
        }))
      : undefined,
    envioCobrado: num(b.envioCobrado),
    total: num(b.total),
    medioPago: medio,
    calle: typeof b.calle === "string" ? b.calle : undefined,
    ciudad: typeof b.ciudad === "string" ? b.ciudad : undefined,
    provincia: typeof b.provincia === "string" ? b.provincia : undefined,
    entrega: typeof b.entrega === "string" ? b.entrega : undefined,
  };
  try {
    const r = await corregirPedido(id, entrada, { sesion: await esSesionAdmin() });
    revalidatePath("/admin/pedidos", "layout");
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    if (e instanceof ErrorCorreccion) return NextResponse.json({ error: e.message }, { status: 400 });
    throw e;
  }
}
