import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { leerConfig } from "@/lib/config";
import { wherePublicado } from "@/lib/filtros-producto";
import { NICHOS, OBJETIVOS } from "@/lib/taxonomia";
import { combosTienda } from "@/lib/tienda";
import { LOCALIDADES, seIndexa } from "@/lib/localidades";
import { GUIAS } from "@/lib/guias";
import { RECETAS } from "@/lib/recetas";
import { urlSitio } from "@/lib/sitio";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = urlSitio();
  const cfg = await leerConfig();
  const [productos, combos, categorias] = await Promise.all([
    prisma.product.findMany({ where: wherePublicado(cfg.margenMinimoPct), select: { codigo: true, updatedAt: true } }),
    combosTienda({ tipo: "COMBO", activo: true }),
    prisma.product.groupBy({ by: ["categoria"], where: wherePublicado(cfg.margenMinimoPct) }),
  ]);
  return [
    ...["", "/catalogo", "/sin-tacc", "/nichos", "/objetivos", "/combos", "/mi-lista", "/armador", "/cotizador-hoteles", "/mayorista", "/abri-tu-dietetica", "/nosotros", "/dietetica-villa-carlos-paz", "/frutos-secos-carlos-paz", "/regalos-navidenos-cordoba", "/punto-de-acopio", "/mesa-dulce-navidad", "/sin-tacc-carlos-paz", "/guias", "/recetas", "/novedades", "/envios", "/cambios-y-devoluciones", "/contacto", "/app", "/terminos", "/privacidad"].map((r) => ({ url: `${base}${r}` })),
    ...categorias.filter((c) => c.categoria !== "Sin categoría").map((c) => ({ url: `${base}/catalogo?categoria=${encodeURIComponent(c.categoria)}` })),
    ...LOCALIDADES.filter(seIndexa).map((l) => ({ url: `${base}/dietetica/${l.slug}` })),
    ...RECETAS.map((r) => ({ url: `${base}/recetas/${r.slug}` })),
    ...GUIAS.map((g) => ({ url: `${base}/guias/${g.slug}`, lastModified: new Date(g.actualizada) })),
    ...NICHOS.map((n) => ({ url: `${base}/nichos/${n.id}` })),
    ...OBJETIVOS.map((o) => ({ url: `${base}/objetivos/${o.id}` })),
    ...combos.filter((c) => c.disponible).map((c) => ({ url: `${base}/combos/${c.slug}` })),
    ...productos.map((p) => ({ url: `${base}/producto/${encodeURIComponent(p.codigo)}`, lastModified: p.updatedAt })),
  ];
}
