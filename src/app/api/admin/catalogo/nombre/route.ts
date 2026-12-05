// Cambia SOLO el nombre (y la marca) con que se ve un producto en la tienda, el carrito, el feed y el bot.
// POST { codigo: string, producto: string, marca?: string }
// No toca precio, costo, stock ni fotos. 5/12 (Laura): LG-980018 figuraba «Argelia x 1 kg» con marca
// «Datiles Deglet Nour C/Carozo»; la política dice que los dátiles no se nombran por origen ni variedad.
// Los pedidos ya tomados guardan su nombre: no cambian.

import { esAdmin } from "@/lib/admin-acceso";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { nombreProductoValido } from "@/lib/nombre-producto";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { codigo?: unknown; producto?: unknown; marca?: unknown };
  const codigo = typeof b.codigo === "string" ? b.codigo.trim() : "";
  const producto = typeof b.producto === "string" ? b.producto.trim() : "";
  const marca = typeof b.marca === "string" ? b.marca.trim() : undefined;
  const error = !codigo ? "Mandá codigo" : nombreProductoValido(producto) ?? (marca !== undefined ? nombreProductoValido(marca) : null);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const previo = await prisma.product.findUnique({ where: { codigo }, select: { producto: true, marca: true } });
  if (!previo) return NextResponse.json({ error: "No existe ese código" }, { status: 404 });
  await prisma.product.update({ where: { codigo }, data: { producto, ...(marca !== undefined ? { marca } : {}) } });

  for (const ruta of ["/", "/catalogo", "/combos"]) revalidatePath(ruta);
  revalidatePath(`/producto/${encodeURIComponent(codigo)}`);
  return NextResponse.json({ codigo, antes: previo, ahora: { producto, marca: marca ?? previo.marca } });
}
