// El catálogo con los proveedores nuevos (octubre 2026).
//
// Distrimay era caro en lo que más se vende y fallaba con el stock. Desde el 20/10/2026 el proveedor
// principal es La Granja del Centro (LG) y los mixes los armamos nosotros con su mercadería: los
// códigos TG-… quedaron por historia (fotos, links y pedidos viejos), pero su costo es el de la
// receta propia o el de La Granja. Todo Granolas ya no es proveedor. Esto carga los productos con su costo real, y arma
// los combos con presentaciones hogareñas que llegan justo a la compra mínima. Los códigos
// propios (TG-…, LG-…) no chocan con los de Distrimay.
//
// Costos: Todo Granolas cobra el precio de lista tal cual (la lista dice «sin IVA», pero el ticket
// del 19/10/2026 salió a precio de lista, sin IVA agregado). La Granja también viene final.
// Los márgenes de TG se recalcularon para que los precios de venta queden iguales a los de antes
// (cuando el costo se cargaba con un 21% de más).
//
// Precio = costo × (1 + margen). El margen por defecto es el de una dietética en fraccionado
// (75%); los de ticket alto (nuez, almendra, cajú, arándanos) y las granolas llevan menos para
// quedar en precio de mercado.
//
// Puro (sin base): se aplica con /api/admin/catalogo/ajustar y se prueba sin gastar nada.

import { FOTO_ENCARGO, POR_ENCARGO, PRODUCTOS_ENCARGO } from "./catalogo-encargo";

export type ProductoProveedor = {
  codigo: string;
  producto: string;
  marca: string;
  presentacion: string;
  categoria: string;
  contenido: number;
  unidad: "g" | "ml";
  costo: number;
  /** Margen sobre el costo (0.75 = 75%). */
  margen?: number;
  pesoBrutoG?: number;
  nichos?: string[];
  objetivos?: string[];
  porQueLoElegimos?: string;
  /** Código del producto en la lista del proveedor, para actualizar el costo solo desde el PDF. */
  codigoProveedor?: string;
};

export const MARGEN_FRACCIONADO = 0.6;
const IVA = 1.21;
const tg = (lista: number) => lista;
/** Margen que deja el mismo precio de venta que tenía el producto cuando el costo llevaba el 21% de más. */
const mTg = (m = MARGEN_FRACCIONADO) => Math.round(((1 + m) * IVA - 1) * 1000) / 1000;
const SUELTO = "Sin marca / fraccionado";

export const PRODUCTOS_PROVEEDORES: ProductoProveedor[] = [
  // ——— 28/10/2026: harinas de Harinar (Carlos Paz, más baratas que La Granja) y especias y fécula de La Granja ———
  // 14/11 (Santiago): «harinar no voy a comprar más». Los HR-… salieron: las harinas y las gotas pasan a La Granja por encargo (catalogo-encargo.ts).
  { codigo: "LG-FECMAND", codigoProveedor: "001-216", producto: "Fécula de mandioca", marca: SUELTO, presentacion: "x 1 kg", categoria: "Harinas y Féculas", contenido: 1000, unidad: "g", costo: 3304, margen: 0.7857, pesoBrutoG: 1020, porQueLoElegimos: "Para chipá, panes y para espesar salsas." },
  { codigo: "LG-CANELA-100", codigoProveedor: "977-004", producto: "Canela molida", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 908, margen: 1.6432, pesoBrutoG: 110 },
  { codigo: "LG-CURCUMA-100", codigoProveedor: "977-009", producto: "Cúrcuma molida", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 636, margen: 1.8302, pesoBrutoG: 110 },
  { codigo: "LG-COMINO-100", codigoProveedor: "977-007", producto: "Comino molido", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 664, margen: 1.7108, pesoBrutoG: 110 },
  { codigo: "LG-PIMENTONAH-100", codigoProveedor: "977-018", producto: "Pimentón ahumado", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 771, margen: 1.594, pesoBrutoG: 110 },
  { codigo: "LG-PROVENZAL-100", codigoProveedor: "977-021", producto: "Provenzal", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 722, margen: 1.6316, pesoBrutoG: 110 },
  { codigo: "LG-PIMIENTA-100", codigoProveedor: "977-020", producto: "Pimienta negra molida", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 1070, margen: 1.4299, pesoBrutoG: 110 },
  { codigo: "LG-NUEZMOSC-100", codigoProveedor: "977-012", producto: "Nuez moscada molida", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 942, margen: 1.5478, pesoBrutoG: 110 },
  { codigo: "LG-AJI-100", codigoProveedor: "977-002", producto: "Ají molido", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 789, margen: 1.5349, pesoBrutoG: 110 },
  { codigo: "LG-CURRY-100", codigoProveedor: "977-010", producto: "Curry", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 519, margen: 1.8902, pesoBrutoG: 110 },
  { codigo: "LG-AJO-100", codigoProveedor: "977-003", producto: "Ajo en polvo", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 549, margen: 1.7322, pesoBrutoG: 110 },
  { codigo: "LG-JENGIBRE-100", codigoProveedor: "977-011", producto: "Jengibre molido", marca: SUELTO, presentacion: "x 100 g", categoria: "Especias", contenido: 100, unidad: "g", costo: 661, margen: 1.7231, pesoBrutoG: 110 },
  // ——— Todo Granolas: mixes y frutos secos ———
  { codigo: "TG-MIXCG", codigoProveedor: "propio", producto: "Mix Clásico con cajú y girasol", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: 0.28468 /* 29/11 (Pablo, compras): costo real $8.290 (receta con almendra guara); a $10.500 dejaba 21%. $10.650 → $11.500 en la tienda (27,9%). Antes $9.700 → $10.500 */, costo: 8290, pesoBrutoG: 1020, porQueLoElegimos: "Mix de la casa: maní, pasas y cajú de base, con nueces, almendras y girasol según lo que entra fresco cada semana. Si un fruto seco falta, lo reponemos con otro de igual o mayor valor (por ejemplo, más cajú)." },
  // Medio kilo de los cuatro de la Despensa, para la Despensa chica (zona de reparto propio): mismo costo por kilo, 4% más caro por fraccionar.
  { codigo: "TG-MIXCG-500", codigoProveedor: "propio", producto: "Mix Clásico con cajú y girasol", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", margen: 0.31725 /* 29/11 (Pablo): costo real $4.145; $5.460 → $5.900 (29,7%). Antes $5.100 → $5.500 */, costo: 4145, pesoBrutoG: 520, porQueLoElegimos: "Mix de la casa: maní, pasas y cajú de base, con nueces, almendras y girasol según lo que entra fresco cada semana. Si un fruto seco falta, lo reponemos con otro de igual o mayor valor (por ejemplo, más cajú). Medio kilo." },
  { codigo: "TG-PASAS-500", codigoProveedor: "009-034", producto: "Pasas de uva negras sin semilla", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", margen: 0.3571 /* $2.850 → $3.100 */, costo: 2100 /* pasas premium flame, 10 kg: $4.050/kg + fraccionado */, pesoBrutoG: 520 },
  { codigo: "LG-DATIL-500", codigoProveedor: "980-028", producto: "Dátiles con carozo", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 4034 /* 29/11 (Ana/Pablo): mitad del kilo de reposición $8.067 */, margen: 0.66088 /* $6.700 → $7.200 en la tienda. */ /* 26/11 noche (Santiago: «subí los dátiles»; casi no hay): $6.950 → $7.500. Antes $5.700 */, pesoBrutoG: 520, porQueLoElegimos: "Dátiles con carozo de Egipto, dulces: el reemplazo natural del azúcar. Medio kilo." },
  { codigo: "LG-MIXSEM-500", codigoProveedor: "001-301", producto: "Mix de semillas (lino, chía y sésamo)", marca: SUELTO, presentacion: "x 500 g", categoria: "Semillas y granos", contenido: 500, unidad: "g", costo: 1650, margen: 0.5152 /* $2.500 → $2.700 */, pesoBrutoG: 520, porQueLoElegimos: "Lino, sésamo, girasol y chía, listas para el yogur o la ensalada. Medio kilo." },
  { codigo: "TG-MIXC", codigoProveedor: "propio", producto: "Mix Clásico con cajú", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: 0.26222 /* 27/11 (Pablo, compras): costo real $10.270 con la receta (maní 35, pasas 25, cajú 15, almendra 15, nuez 10) y la almendra guara chica de La Granja ($29.131, no hay Non Pareil): $12.500 dejaba 18%. $12.963 → $14.000 en la tienda (26,6%) */, costo: 10270, pesoBrutoG: 1020, porQueLoElegimos: "Mix de la casa: maní, pasas y cajú de base, con nueces, almendras según lo que entra fresco cada semana. Si un fruto seco falta, lo reponemos con otro de igual o mayor valor (por ejemplo, más cajú). Sin girasol: más fruto seco por kilo." },
  { codigo: "TG-MIXGIR", codigoProveedor: "propio", producto: "Mix Clásico con girasol", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: 0.77, costo: 7400, pesoBrutoG: 1020 },
  { codigo: "TG-MIXT", codigoProveedor: "095-015", producto: "Mix Tropical con cajú", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(8654), pesoBrutoG: 1020, porQueLoElegimos: "Con banana chips, ananá y castañas de cajú." },
  { codigo: "TG-MIXTG", codigoProveedor: "095-017", producto: "Mix Tropical con girasol", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(7257), pesoBrutoG: 1020 },
  { codigo: "TG-MIXP", codigoProveedor: "095-020", producto: "Mix Premium sin pasas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: tg(10240), margen: mTg(0.6), pesoBrutoG: 1020, porQueLoElegimos: "Nuez, almendra, castañas y maní, sin pasas." },
  { codigo: "TG-MIXTSM", codigoProveedor: "propio", producto: "Mix Tropical con cajú sin maní", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 12100, margen: 0.479, pesoBrutoG: 1020, porQueLoElegimos: "Para los que no comen maní: castañas de cajú, frutas tropicales y pasas, sin una sola semilla de maní." },
  { codigo: "TG-MIXXP", codigoProveedor: "095-021", producto: "Mix Extra Premium sin maní y sin pasas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: tg(16500), margen: mTg(0.35), pesoBrutoG: 1020, porQueLoElegimos: "Solo frutos secos premium, sin maní ni pasas." },
  { codigo: "TG-MIXCERV", codigoProveedor: "095-046", producto: "Mix Cervecero premium", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(6236), pesoBrutoG: 1020, porQueLoElegimos: "Maní salado, almendras, castañas, maíz frito y semillas: la picada lista." },
  { codigo: "TG-NUEZ", codigoProveedor: "981-016", producto: "Nuez Mariposa blanca light", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 18150 /* 25/11: la caja de 10 kg ya no está; hoy solo hay mariposa light x 1 kg a $18.150 (antes $14.421) */, margen: 0.2499 /* 25/11 Pablo: con costo $18.150 el precio viejo ($21.200, web $23.000) dejaba 21%; $22.685 → web $24.500 = 25,9% */, pesoBrutoG: 1020, porQueLoElegimos: "Mariposa entera y clara, cosecha 2026." },
  { codigo: "TG-ALMGUARA", codigoProveedor: "981-024", producto: "Almendras Guara", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 29131 /* 25/11 Pablo: la mediana ya no está; La Granja guara chica x 1 kg $29.131 (antes $22.100) */, margen: 0.2396 /* $36.111 → web $39.000 = 25,3% (con $33.500 quedaba en 13%) */, pesoBrutoG: 1020, porQueLoElegimos: "Almendra argentina, dulce y crocante. Más chica que la Non Pareil." },
  { codigo: "TG-CAJU", codigoProveedor: "981-013", producto: "Castañas de cajú W4", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 16547 /* cajú SK3 promo 5 x 1 kg, compra del 3/11 */, margen: 0.3265 /* $21.950 → $23.500 */, pesoBrutoG: 1020 },
  { codigo: "TG-PASAS", codigoProveedor: "009-034", producto: "Pasas de uva negras sin semilla", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", margen: 0.3457 /* $5.450 → $5.900: el producto que más se vende, precio gancho */, costo: 4050 /* pasas premium flame x 10 kg, compra del 3/11 (la clásica a $3.150 no está disponible) */, pesoBrutoG: 1020 },
  { codigo: "TG-BANANA", codigoProveedor: "", producto: "Banana chips", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 14870, margen: 0.35, pesoBrutoG: 1020 },
  { codigo: "TG-MANIQUESO", codigoProveedor: "095-051", producto: "Maní saborizado queso", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(4080), pesoBrutoG: 1020 },
  { codigo: "TG-MANIJAMON", codigoProveedor: "095-049", producto: "Maní saborizado jamón", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(4080), pesoBrutoG: 1020 },
  { codigo: "TG-MANIPIZZA", codigoProveedor: "095-048", producto: "Maní saborizado pizza", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", margen: mTg(), costo: tg(4080), pesoBrutoG: 1020 },
  { codigo: "TG-GIRASOL", codigoProveedor: "001-221", producto: "Semillas de girasol peladas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", margen: 0.372, costo: 4503, pesoBrutoG: 1020 },
  { codigo: "TG-ZAPALLO", codigoProveedor: "095-055", producto: "Semillas de zapallo", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: tg(10184), margen: mTg(0.6), pesoBrutoG: 1020 },
  // 5/11: Santiago compró 6 kg en La Granja (Yari, $16.534,56 x 3 kg = $5.511/kg, sin descuento). Sale a $4.900 el medio kilo.
  { codigo: "TG-QUINOAPOP", codigoProveedor: "926-001", producto: "Quinoa pop", marca: SUELTO, presentacion: "x 500 g", categoria: "Cereales y granolas", contenido: 500, unidad: "g", costo: 2756, margen: 0.646, pesoBrutoG: 520, porQueLoElegimos: "Quinoa inflada, crocante y liviana: para el yogur, la ensalada o la granola casera. Sin gluten." },
  // ——— Todo Granolas: granolas (fabricante cordobés) ———
  { codigo: "TG-GTRAD", codigoProveedor: "095-001", producto: "Granola Tradicional", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(6460), margen: mTg(0.55), pesoBrutoG: 1020, porQueLoElegimos: "Hecha en Córdoba, con avena, miel y frutos secos." },
  { codigo: "TG-GPMANI", codigoProveedor: "095-002", producto: "Granola con pasta de maní", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(6996), margen: mTg(0.55), pesoBrutoG: 1020 },
  { codigo: "TG-GCACAO", codigoProveedor: "095-005", producto: "Granola cacao y coco", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(6996), margen: mTg(0.55), pesoBrutoG: 1020 },
  { codigo: "TG-GPROTE", codigoProveedor: "095-003", producto: "Granola proteica", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(6996), margen: mTg(0.55), pesoBrutoG: 1020, objetivos: ["gym"] },
  { codigo: "TG-GALMENDRA", codigoProveedor: "095-006", producto: "Granola con almendras", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(6996), margen: mTg(0.55), pesoBrutoG: 1020 },
  { codigo: "TG-GSTEVIA", codigoProveedor: "095-007", producto: "Granola con stevia (sin azúcar, vegana)", marca: "Todo Granolas", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: tg(7657), margen: mTg(0.55), pesoBrutoG: 1020 },
  // ——— Todo Granolas: snacks ———
  { codigo: "TG-BARRA", producto: "Barra proteica Power", marca: "Todo Granolas", presentacion: "x unidad", categoria: "Almacen", contenido: 40, unidad: "g", costo: Math.round(tg(19656) / 10), margen: mTg(0.5), pesoBrutoG: 45, objetivos: ["gym"] },
  { codigo: "TG-ALFAJORFS", producto: "Alfajor de frutos secos", marca: "Todo Granolas", presentacion: "x unidad", categoria: "Galletas, alfajores y discos", contenido: 50, unidad: "g", costo: Math.round(tg(16700) / 12), margen: mTg(0.6), pesoBrutoG: 55 },
  // ——— La Granja del Centro (con IVA) ———
  { codigo: "LG-DATIL", codigoProveedor: "980-028", producto: "Dátiles con carozo", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 8067 /* 29/11 (Ana/Pablo): reposición con la bolsa de 1 kg Egipto ($8.067); la de 5 kg ($6.169/kg, compra del 3/11) no tiene stock */, margen: 0.61151 /* $13.000 → $14.000 en la tienda. */ /* 26/11 noche (Santiago: «subí los dátiles»; casi no hay): $13.000 → $14.000 en la tienda. Antes $10.900 */, pesoBrutoG: 1020, porQueLoElegimos: "Dátiles con carozo de Egipto, dulces: el reemplazo natural del azúcar." },
  { codigo: "LG-MIXSEM", codigoProveedor: "001-301", producto: "Mix de semillas (lino, chía y sésamo)", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 3164 /* promo 10 x 1 kg, compra del 3/11 */, margen: 0.517 /* $4.800 → $5.200 */, pesoBrutoG: 1020, porQueLoElegimos: "Lino, sésamo, girasol y chía, listas para el yogur o la ensalada." },
  { codigo: "LG-CHIA", codigoProveedor: "001-213", producto: "Semillas de chía", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 5440, pesoBrutoG: 1020 },
  { codigo: "LG-LINO", codigoProveedor: "001-241", producto: "Semillas de lino", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 3791, pesoBrutoG: 1020 },
  { codigo: "LG-SAL", codigoProveedor: "005-108", producto: "Sal rosada del Himalaya fina", marca: SUELTO, presentacion: "x 1 kg", categoria: "Almacen", contenido: 1000, unidad: "g", costo: 3117, margen: 0.7, pesoBrutoG: 1020 },
  { codigo: "LG-MIEL", codigoProveedor: "119-002", producto: "Miel de abejas pura", marca: "Los Dos Zánganos", presentacion: "x 500 g", categoria: "Almacen", contenido: 500, unidad: "g", costo: 4455, margen: 0.6, pesoBrutoG: 720 },
  { codigo: "LG-LENTEJA", codigoProveedor: "916-505", producto: "Lentejas especiales", marca: "Sin marca / envasado", presentacion: "x 400 g", categoria: "Legumbres", contenido: 400, unidad: "g", costo: 1074, margen: 0.8, pesoBrutoG: 410 },
  { codigo: "LG-GARBANZO", codigoProveedor: "916-503", producto: "Garbanzos seleccionados", marca: "Sin marca / envasado", presentacion: "x 400 g", categoria: "Legumbres", contenido: 400, unidad: "g", costo: 606, margen: 0.9, pesoBrutoG: 410 },
  { codigo: "LG-PASASRUBIAS", codigoProveedor: "009-134", producto: "Pasas de uva rubias", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 7650, margen: 0.6, pesoBrutoG: 1020 },
  // ——— La Granja del Centro, compra del 20/10/2026 (reemplaza a Todo Granolas) ———
  { codigo: "LG-GTRAD", codigoProveedor: "916-053", producto: "Granola tradicional", marca: "Sin marca / envasado", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 6516, margen: 0.85, pesoBrutoG: 1020, porQueLoElegimos: "Avena, miel y frutos secos, crocante." },
  { codigo: "LG-GPMANI", codigoProveedor: "117-004", producto: "Granola con pasta de maní", marca: "Olimar", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 7650, margen: 0.715, pesoBrutoG: 1020 },
  { codigo: "LG-GPROTE", codigoProveedor: "916-052", producto: "Granola proteica Sport", marca: "Sin marca / envasado", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 7673, margen: 0.71, pesoBrutoG: 1020, objetivos: ["gym"] },
  { codigo: "LG-AVENA", codigoProveedor: "001-295", producto: "Avena arrollada fina", marca: "Sin marca / envasado", presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 2380, margen: 0.75, pesoBrutoG: 1020, objetivos: ["gym"] },
  { codigo: "LG-CACAO-250", codigoProveedor: "101-035", producto: "Cacao amargo especial", marca: "Alzol", presentacion: "x 250 g", categoria: "Almacen", contenido: 250, unidad: "g", costo: 2734, margen: 0.75, pesoBrutoG: 270, objetivos: ["gym"] },
  { codigo: "LG-ALMNP", codigoProveedor: "981-025", producto: "Almendras Non Pareil", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 29362, margen: 0.36, pesoBrutoG: 1020, porQueLoElegimos: "La almendra grande de California, pareja y crocante." },
  { codigo: "LG-ALMNP-500", codigoProveedor: "981-025", producto: "Almendras Non Pareil", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", costo: 14681, margen: 0.4, pesoBrutoG: 520, porQueLoElegimos: "La almendra grande de California, pareja y crocante. Medio kilo." },
  { codigo: "LG-NATUZEN-RALLADO", codigoProveedor: "917-021", producto: "Pan rallado sin TACC", marca: "Natuzen", presentacion: "x 450 g", categoria: "Sin TACC", contenido: 450, unidad: "g", costo: 2790, margen: 0.6, pesoBrutoG: 470 },
  { codigo: "LG-NATUZEN-TAPAS", codigoProveedor: "917-009", producto: "Tapitas para alfajor sin TACC", marca: "Natuzen", presentacion: "x 200 g", categoria: "Sin TACC", contenido: 200, unidad: "g", costo: 2798, margen: 0.6, pesoBrutoG: 230 /* 20/11: La Granja la vende x 200 g, no 300 */, porQueLoElegimos: "Tapitas de harina de arroz y almidón de maíz, rotuladas sin TACC: armás alfajores de maicena en 5 minutos, sin prender el horno." },
  { codigo: "LG-NATUZEN-PEPAS", codigoProveedor: "917-001", producto: "Galletitas pepas sin TACC", marca: "Natuzen", presentacion: "x 200 g", categoria: "Sin TACC", contenido: 200, unidad: "g", costo: 2162, margen: 0.6, pesoBrutoG: 220 },
  // ——— Octubre 2026: mix propio y merienda sin TACC, todo de La Granja ———
  { codigo: "TG-MIXCAJUBAN", codigoProveedor: "propio", producto: "Mix de cajú y banana chips", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 14000 /* cajú SK1 y banana a granel de La Granja */, margen: 0.45, pesoBrutoG: 1020, porQueLoElegimos: "Mitad castañas de cajú, mitad banana chips: dulce, crocante y sin maní." },
  { codigo: "TG-MIXCAJUBAN-500", codigoProveedor: "propio", producto: "Mix de cajú y banana chips", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", costo: 7000, margen: 0.46, pesoBrutoG: 520, porQueLoElegimos: "Mitad castañas de cajú, mitad banana chips: dulce, crocante y sin maní. Medio kilo." },
  { codigo: "TG-CAJUPASAS", codigoProveedor: "propio", producto: "Cajú con pasas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 10440, margen: 0.41 /* lista $15.900 con el recargo de la tienda, el precio que se le pasó a Mabel */, pesoBrutoG: 1020, porQueLoElegimos: "Mitad castañas de cajú W4 y mitad pasas de uva sin semilla, mezcladas en la bolsa." },
  { codigo: "LG-TAPITAS-VAI", codigoProveedor: "907-006", producto: "Tapitas para alfajor de vainilla", marca: "Doninas", presentacion: "x 200 g", categoria: "Galletas, alfajores y discos", contenido: 200, unidad: "g", costo: 2325, pesoBrutoG: 230 },
  { codigo: "LG-TAPITAS-CHOC", codigoProveedor: "907-014", producto: "Tapitas para alfajor de chocolate", marca: "Doninas", presentacion: "x 200 g", categoria: "Galletas, alfajores y discos", contenido: 200, unidad: "g", costo: 2325, pesoBrutoG: 230 },
  { codigo: "LG-DDL-REPOSTERO", codigoProveedor: "958-008", producto: "Dulce de leche repostero", marca: "Trini", presentacion: "x 1 kg", categoria: "Almacen", contenido: 1000, unidad: "g", costo: 15872, margen: 0.45, pesoBrutoG: 1100 },
  { codigo: "LG-YUKA-ALF-DDL", codigoProveedor: "903-009", producto: "Alfajores de dulce de leche sin TACC", marca: "Yuka", presentacion: "x 6 unidades", categoria: "Galletas, alfajores y discos", contenido: 6, unidad: "g", costo: 4726, pesoBrutoG: 330 },
  { codigo: "LG-YUKA-ALF-CHOC", codigoProveedor: "903-001", producto: "Alfajores de chocolate sin TACC", marca: "Yuka", presentacion: "x 6 unidades", categoria: "Galletas, alfajores y discos", contenido: 6, unidad: "g", costo: 4726, pesoBrutoG: 330 },
  { codigo: "LG-YUKA-GALL-VAI", codigoProveedor: "903-004", producto: "Galletas de vainilla sin TACC", marca: "Yuka", presentacion: "x 150 g", categoria: "Galletas, alfajores y discos", contenido: 150, unidad: "g", costo: 2229, pesoBrutoG: 170 },
  { codigo: "LG-DONINAS-COCO", codigoProveedor: "907-008", producto: "Galletitas de coco y dulce de leche", marca: "Doninas", presentacion: "x 200 g", categoria: "Galletas, alfajores y discos", contenido: 200, unidad: "g", costo: 2700, pesoBrutoG: 230 },
  { codigo: "LG-DONINAS-CHIPS", codigoProveedor: "907-007", producto: "Galletitas con chips de chocolate", marca: "Doninas", presentacion: "x 200 g", categoria: "Galletas, alfajores y discos", contenido: 200, unidad: "g", costo: 2700, pesoBrutoG: 230 },
  // ——— Navidad 2026 (combo «Mesa navideña», experimento E3): costos de La Granja del 27/10 que pasó Pablo,
  // precios de venta sugeridos por él (ya con el recargo de la tienda): 6.500 · 9.500 · 14.000 · 8.500 · 9.000 · 2.000.
  // Sin foto propia todavía: la ficha muestra la ilustración de la casa hasta que Lucas tenga las reales. ———
  { codigo: "LG-GARRAPMANI-500", producto: "Garrapiñada de maní", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", costo: 3880, margen: 0.5512, pesoBrutoG: 520, porQueLoElegimos: "La garrapiñada de maní de las fiestas, crocante y acaramelada. Medio kilo para la mesa navideña." },
  { codigo: "LG-ALMGARRAP-250", producto: "Almendras garrapiñadas", marca: SUELTO, presentacion: "x 250 g", categoria: "Frutos secos y mix", contenido: 250, unidad: "g", costo: 6320, margen: 0.3918, pesoBrutoG: 270, porQueLoElegimos: "Almendras enteras con baño de caramelo crocante: un clásico de la mesa dulce." },
  { codigo: "LG-PASASCHOC-400", producto: "Pasas de uva con chocolate sin TACC", marca: SUELTO, presentacion: "x 400 g", categoria: "Frutas desecadas", contenido: 400, unidad: "g", costo: 9820, margen: 0.3747 /* 21/11 Pablo: con 0.3201 quedaba en $13.000 (24,5% de margen); a $13.500 deja 27,3% */, pesoBrutoG: 420 },
  { codigo: "LG-PANDULCE-CERAL", producto: "Pan dulce diet con frutas", marca: "Ceral", presentacion: "x 400 g", categoria: "Almacen", contenido: 400, unidad: "g", costo: 5570, margen: 0.413, pesoBrutoG: 450 },
  // Medio kilo del Mix Clásico con cajú, para el combo. Costo conservador de Pablo (receta con La Granja).
  { codigo: "TG-MIXC-500", codigoProveedor: "propio", producto: "Mix Clásico con cajú", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", costo: 5335 /* 27/11 (Pablo): la mitad del kilo ($10.270, con almendra guara) más el fraccionado; antes $4.500 */, margen: 0.30159 /* $6.944 → $7.500 en la tienda (28,9%); a $6.500 dejaba 18% */, pesoBrutoG: 520, porQueLoElegimos: "Mix de la casa: maní, pasas y cajú de base, con nueces, almendras según lo que entra fresco cada semana. Si un fruto seco falta, lo reponemos con otro de igual o mayor valor (por ejemplo, más cajú). Sin girasol. Medio kilo." },
  // ——— 12/11/2026: más productos de La Granja (orden de Santiago: «vamos a agregar más productos; cada jueves viene el envío»).
  // Costo = precio por kilo de la bolsa que compramos (lista del 12/11). Precio por transferencia ≈ costo × 1,55 (la tienda le suma el 8% de la lista); sin foto propia hasta que Lucas las haga. ———
  { codigo: "LG-CIRUELA", codigoProveedor: "010-004", producto: "Ciruelas con carozo", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 8739, margen: 0.5448 /* $13,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Ciruela Don José 110/132, tierna y dulce. La de la compota de la abuela, fraccionada en el día." },
  { codigo: "LG-CIRUELA-500", codigoProveedor: "010-004", producto: "Ciruelas con carozo", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 4370, margen: 0.6018 /* $7,000 */, pesoBrutoG: 520 },
  { codigo: "LG-CIRUELASC", codigoProveedor: "010-005", producto: "Ciruelas sin carozo grandes", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 11304, margen: 0.5481 /* $17,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Sin carozo, listas para comer o para la mesa dulce." },
  { codigo: "LG-CIRUELASC-500", codigoProveedor: "010-005", producto: "Ciruelas sin carozo grandes", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 5652, margen: 0.5924 /* $9,000 */, pesoBrutoG: 520 },
  { codigo: "LG-HIGOS", codigoProveedor: "010-012", producto: "Higos negros secos", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 14665, margen: 0.5343 /* $22,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Higo negro Don José: para picar, para el pan dulce y para la tabla de quesos." },
  { codigo: "LG-HIGOS-500", codigoProveedor: "010-012", producto: "Higos negros secos", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 7333, margen: 0.5683 /* $11,500 */, pesoBrutoG: 520 },
  { codigo: "LG-DAMASCO", codigoProveedor: "010-030", producto: "Damascos secos en medallón", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 12476, margen: 0.563 /* $19,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Damasco en medallón, dulce y ácido a la vez. Energía para el bolso y para la repostería." },
  { codigo: "LG-DAMASCO-500", codigoProveedor: "010-030", producto: "Damascos secos en medallón", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 6238, margen: 0.6031 /* $10,000 */, pesoBrutoG: 520 },
  { codigo: "LG-DATILSC", codigoProveedor: "980-011", producto: "Dátiles Deglet Nour sin carozo", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 15172, margen: 0.5489 /* $23,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Sin carozo, listos para la licuadora, el budín o las bolitas energéticas." },
  { codigo: "LG-FRUTAMIXTA", codigoProveedor: "010-009", producto: "Fruta mixta premium", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 13813, margen: 0.5565 /* $21,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Damasco, ciruela, pera, manzana y durazno secos: la fruta del pan dulce y de la compota, en una bolsa." },
  { codigo: "LG-ARANDANOS", codigoProveedor: "004-009", producto: "Arándanos rojos deshidratados", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutas desecadas", contenido: 1000, unidad: "g", costo: 13560, margen: 0.5487 /* $21,000 */, pesoBrutoG: 1020, porQueLoElegimos: "Arándano rojo partido: para la granola, las ensaladas y los budines." },
  { codigo: "LG-ARANDANOS-500", codigoProveedor: "004-009", producto: "Arándanos rojos deshidratados", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutas desecadas", contenido: 500, unidad: "g", costo: 6780, margen: 0.5929 /* $10,800 */, pesoBrutoG: 520 },
  { codigo: "LG-PISTACHO", codigoProveedor: "981-030", producto: "Pistachos tostados salados con cáscara", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 36000, margen: 0.4444 /* $52,000 */, pesoBrutoG: 1020, porQueLoElegimos: "El fruto seco de las fiestas. Tostado y salado, con cáscara, para la picada." },
  { codigo: "LG-PISTACHO-250", codigoProveedor: "981-030", producto: "Pistachos tostados salados con cáscara", marca: SUELTO, presentacion: "x 250 g", categoria: "Frutos secos y mix", contenido: 250, unidad: "g", costo: 9000, margen: 0.5 /* $13,500 */, pesoBrutoG: 270 },
  { codigo: "LG-AVELLANA", codigoProveedor: "981-002", producto: "Avellanas peladas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 34258, margen: 0.4449 /* $49,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Avellana pelada, para la crema casera, el pan dulce y los que no se conforman con la nuez." },
  { codigo: "LG-AVELLANA-250", codigoProveedor: "981-002", producto: "Avellanas peladas", marca: SUELTO, presentacion: "x 250 g", categoria: "Frutos secos y mix", contenido: 250, unidad: "g", costo: 8565, margen: 0.5178 /* $13,000 */, pesoBrutoG: 270 },
  { codigo: "LG-CAJUTS", codigoProveedor: "981-004", producto: "Castañas de cajú tostadas saladas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 18000, margen: 0.4167 /* $25,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Cajú tostado con sal: el de la picada y el de la cerveza." },
  { codigo: "LG-CAJUTS-500", codigoProveedor: "981-004", producto: "Castañas de cajú tostadas saladas", marca: SUELTO, presentacion: "x 500 g", categoria: "Frutos secos y mix", contenido: 500, unidad: "g", costo: 9000, margen: 0.4444 /* $13,000 */, pesoBrutoG: 520 },
  { codigo: "LG-MIXENERG", codigoProveedor: "981-015", producto: "Mix energizante", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 9068, margen: 0.5439 /* $14,000 */, pesoBrutoG: 1020, porQueLoElegimos: "Frutos secos, semillas y frutas secas: el puñado de media mañana que sostiene." },
  { codigo: "LG-MIXPREMIUM", codigoProveedor: "981-017", producto: "Mix de frutos secos premium sin maní", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 22100, margen: 0.4932 /* $33,000 */, pesoBrutoG: 1020, porQueLoElegimos: "Solo frutos secos, sin maní: nuez, almendra, cajú y avellana." },
  { codigo: "LG-MIXCERV", codigoProveedor: "981-027", producto: "Mix cervecero", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 5500, margen: 0.5455 /* $8,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Maní, maíz frito y semillas saladas: la picada que no falla." },
  { codigo: "LG-ZAPALLO", codigoProveedor: "001-187", producto: "Semillas de zapallo peladas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 12549, margen: 0.5539 /* $19,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Pepita de zapallo pelada: para el pan, las ensaladas y el yogur. Hierro y magnesio." },
  { codigo: "LG-ZAPALLO-500", codigoProveedor: "001-187", producto: "Semillas de zapallo peladas", marca: SUELTO, presentacion: "x 500 g", categoria: "Semillas y granos", contenido: 500, unidad: "g", costo: 6275, margen: 0.5936 /* $10,000 */, pesoBrutoG: 520 },
  { codigo: "LG-MANISS", codigoProveedor: "013-021", producto: "Maní repelado sin sal", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 2618, margen: 0.7189 /* $4,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Maní pelado sin sal, el de todos los días y el de la mantequilla casera." },
  { codigo: "LG-MANICS", codigoProveedor: "013-020", producto: "Maní repelado con sal", marca: SUELTO, presentacion: "x 1 kg", categoria: "Frutos secos y mix", contenido: 1000, unidad: "g", costo: 2661, margen: 0.6911 /* $4,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Maní pelado con sal, para la picada." },
  { codigo: "LG-SESAMO", codigoProveedor: "001-070", producto: "Sésamo integral", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 1680, margen: 0.7857 /* $3,000 */, pesoBrutoG: 1020, porQueLoElegimos: "Sésamo integral para el pan, el tahini y las ensaladas." },
  { codigo: "LG-AMARANTOPOP", codigoProveedor: "001-276", producto: "Amaranto popeado", marca: SUELTO, presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 7963, margen: 0.5698 /* $12,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Amaranto inflado: liviano, para el desayuno y las barritas." },
  { codigo: "LG-QUINOA", codigoProveedor: "001-061", producto: "Quinoa en semilla", marca: SUELTO, presentacion: "x 1 kg", categoria: "Semillas y granos", contenido: 1000, unidad: "g", costo: 8702, margen: 0.5514 /* $13,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Quinoa real, para ensaladas, guisos y hamburguesas." },
  { codigo: "LG-COCO", codigoProveedor: "004-007", producto: "Coco rallado", marca: SUELTO, presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 6299, margen: 0.5717 /* $9,900 */, pesoBrutoG: 1020, porQueLoElegimos: "Coco rallado para la granola, las bolitas y la repostería." },
  { codigo: "LG-COCO-500", codigoProveedor: "004-007", producto: "Coco rallado", marca: SUELTO, presentacion: "x 500 g", categoria: "Cereales y granolas", contenido: 500, unidad: "g", costo: 3150, margen: 0.6508 /* $5,200 */, pesoBrutoG: 520 },
  { codigo: "LG-CACAO", codigoProveedor: "101-014", producto: "Cacao amargo especial", marca: "Alzol", presentacion: "x 1 kg", categoria: "Almacen", contenido: 1000, unidad: "g", costo: 9394, margen: 0.5435 /* $14,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Cacao amargo Alzol especial, el kilo para los que hornean seguido." },
  { codigo: "LG-MIEL-1KG", codigoProveedor: "119-003", producto: "Miel de abejas pura", marca: "Los Dos Zánganos", presentacion: "x 1 kg", categoria: "Almacen", contenido: 1000, unidad: "g", costo: 8100, margen: 0.5432 /* $12,500 */, pesoBrutoG: 1020, porQueLoElegimos: "Miel pura Los Dos Zánganos, el kilo rinde para el mes." },
  { codigo: "LG-GARBANZO-1KG", codigoProveedor: "001-218", producto: "Garbanzos seleccionados", marca: SUELTO, presentacion: "x 1 kg", categoria: "Legumbres", contenido: 1000, unidad: "g", costo: 1275, margen: 0.8039 /* $2,300 */, pesoBrutoG: 1020 },
  { codigo: "LG-LENTEJA-1KG", codigoProveedor: "001-238", producto: "Lentejas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Legumbres", contenido: 1000, unidad: "g", costo: 2432, margen: 0.6036 /* $3,900 */, pesoBrutoG: 1020 },
  { codigo: "LG-LENTEJAROJA", codigoProveedor: "001-239", producto: "Lentejas rojas", marca: SUELTO, presentacion: "x 1 kg", categoria: "Legumbres", contenido: 1000, unidad: "g", costo: 4420, margen: 0.5611 /* $6,900 */, pesoBrutoG: 1020, porQueLoElegimos: "Lenteja roja turca: se cocina en 15 minutos, sin remojo." },
  { codigo: "LG-POROTONEGRO", codigoProveedor: "001-256", producto: "Porotos negros", marca: SUELTO, presentacion: "x 1 kg", categoria: "Legumbres", contenido: 1000, unidad: "g", costo: 1681, margen: 0.7252 /* $2,900 */, pesoBrutoG: 1020 },
  { codigo: "LG-ARROZYAMANI", codigoProveedor: "001-205", producto: "Arroz yamaní", marca: SUELTO, presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 2210, margen: 0.629 /* $3,600 */, pesoBrutoG: 1020 },
  { codigo: "LG-ARROZINT", codigoProveedor: "001-204", producto: "Arroz integral", marca: SUELTO, presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 1530, margen: 0.6993 /* $2,600 */, pesoBrutoG: 1020 },
  { codigo: "LG-ARROZBASMATI", codigoProveedor: "001-284", producto: "Arroz basmati", marca: SUELTO, presentacion: "x 1 kg", categoria: "Cereales y granolas", contenido: 1000, unidad: "g", costo: 6983, margen: 0.5609 /* $10,900 */, pesoBrutoG: 1020 },
  // ——— 12/11/2026: bolsas cerradas de La Granja (no se fraccionan; costo × 1,28). Para negocios y para el kit «Abrí tu dietética». ———
  { codigo: "LG-NUEZ-10KG", codigoProveedor: "981-021", producto: "Nuez mariposa light · bolsa cerrada", marca: SUELTO, presentacion: "x 10 kg", categoria: "Frutos secos y mix", contenido: 10000, unidad: "g", costo: 130000, margen: 0.2769 /* $166,000 */, pesoBrutoG: 10100, porQueLoElegimos: "Bolsa cerrada de origen, tal cual viene: la nuez al precio de bolsa, para negocios y familias grandes." },
  { codigo: "LG-CAJU-5KG", codigoProveedor: "981-013", producto: "Castañas de cajú W4 · bolsa cerrada", marca: SUELTO, presentacion: "x 5 kg", categoria: "Frutos secos y mix", contenido: 5000, unidad: "g", costo: 88647 /* 5 x SK3 1 kg, lista LG 13/11 (la promo del 3/11 no aplica a una bolsa nueva) */, margen: 0.2377 /* $109.720 → $118.500 en la tienda, 25,2% */, pesoBrutoG: 5100, porQueLoElegimos: "5 kilos de cajú al precio de bolsa." },
  { codigo: "LG-PASAS-10KG", codigoProveedor: "009-037", producto: "Pasas de uva negras sin semilla · bolsa cerrada", marca: SUELTO, presentacion: "x 10 kg", categoria: "Frutas desecadas", contenido: 10000, unidad: "g", costo: 40500 /* 25/11: la clásica ya no está; premium x 10 kg $40.500 */, margen: 0.0725 /* $43.440 → $46.900 en la tienda */, pesoBrutoG: 10100, porQueLoElegimos: "10 kilos de pasas al precio de bolsa." },
  { codigo: "LG-DATIL-5KG", codigoProveedor: "980-028", producto: "Dátiles con carozo · bolsa cerrada", marca: SUELTO, presentacion: "x 5 kg", categoria: "Frutas desecadas", contenido: 5000, unidad: "g", costo: 30844, margen: 0.42005 /* 22/12 (Santiago): base $43.800 → con el recargo de la tienda se ve $47.500 = $9.500 el kilo, campaña «dátiles 5 kg». Antes $39.500 */, pesoBrutoG: 5100, porQueLoElegimos: "5 kilos de dátiles de Egipto al precio de bolsa." },
  { codigo: "LG-MIXSEM-10KG", codigoProveedor: "001-301", producto: "Mix de semillas (lino, chía y sésamo) · bolsa cerrada", marca: SUELTO, presentacion: "x 10 kg", categoria: "Semillas y granos", contenido: 10000, unidad: "g", costo: 38420 /* 10 x 001-301 a $3.842, lista LG 13/11 */, margen: 0.2533 /* $48.150 → $52.000 en la tienda, 26,1% */, pesoBrutoG: 10100, porQueLoElegimos: "10 kilos de mix de semillas al precio de bolsa." },
  { codigo: "LG-MANI-25KG", codigoProveedor: "013-021", producto: "Maní repelado sin sal · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Frutos secos y mix", contenido: 25000, unidad: "g", costo: 65462, margen: 0.2603 /* $82,500 */, pesoBrutoG: 25100, porQueLoElegimos: "La bolsa de 25 kilos al precio de bolsa: para fraccionar o para el local." },
  // 25/11 (Santiago: «más variedad» en Abrí tu dietética): bolsas cerradas de lo que más rota en una góndola de fraccionados.
  // Van con 15% sobre el costo (la tienda suma su 8%): no se abren ni se pesan, y un negocio compara contra el mayorista.
  { codigo: "LG-GIRASOL-22KG", codigoProveedor: "001-021", producto: "Semillas de girasol peladas · bolsa cerrada", marca: SUELTO, presentacion: "x 22,68 kg", categoria: "Semillas y granos", contenido: 22680, unidad: "g", costo: 90108, margen: 0.15, pesoBrutoG: 22900, porQueLoElegimos: "La bolsa entera de girasol pelado, al precio de bolsa." },
  { codigo: "LG-CHIA-25KG", codigoProveedor: "001-013", producto: "Semillas de chía · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Semillas y granos", contenido: 25000, unidad: "g", costo: 112000, margen: 0.15, pesoBrutoG: 25200, porQueLoElegimos: "25 kilos de chía al precio de bolsa." },
  { codigo: "LG-LINO-25KG", codigoProveedor: "001-042", producto: "Semillas de lino · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Semillas y granos", contenido: 25000, unidad: "g", costo: 75950, margen: 0.15, pesoBrutoG: 25200, porQueLoElegimos: "25 kilos de lino al precio de bolsa." },
  { codigo: "LG-SESAMO-25KG", codigoProveedor: "001-070", producto: "Sésamo integral · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Semillas y granos", contenido: 25000, unidad: "g", costo: 42000, margen: 0.15, pesoBrutoG: 25200, porQueLoElegimos: "25 kilos de sésamo integral al precio de bolsa." },
  { codigo: "LG-AVENA-30KG", codigoProveedor: "001-197", producto: "Avena arrollada gruesa · bolsa cerrada", marca: SUELTO, presentacion: "x 30 kg", categoria: "Cereales y granolas", contenido: 30000, unidad: "g", costo: 47706, margen: 0.15, pesoBrutoG: 30200, porQueLoElegimos: "La bolsa de 30 kilos de avena, al precio de bolsa." },
  { codigo: "LG-ARROZ-25KG", codigoProveedor: "001-015", producto: "Arroz yamaní · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Cereales y granolas", contenido: 25000, unidad: "g", costo: 49000, margen: 0.15, pesoBrutoG: 25200, porQueLoElegimos: "25 kilos de arroz yamaní al precio de bolsa." },
  { codigo: "LG-COCO-25KG", codigoProveedor: "004-007", producto: "Coco rallado · bolsa cerrada", marca: SUELTO, presentacion: "x 25 kg", categoria: "Cereales y granolas", contenido: 25000, unidad: "g", costo: 157470, margen: 0.15, pesoBrutoG: 25200, porQueLoElegimos: "25 kilos de coco rallado al precio de bolsa." },
  { codigo: "LG-BOLSAREGALO", producto: "Bolsa regalo navideña", marca: SUELTO, presentacion: "x 1 unidad", categoria: "Almacen", contenido: 0 /* no se vende por peso: sin «1 g» en la ficha */, unidad: "g", costo: 1500, margen: 0.4 /* 21/11 Pablo: con 0.2346 quedaba en $1.850 (18,9%); a $2.100 deja 28,6% */, pesoBrutoG: 50, porQueLoElegimos: "Bolsa para regalo: armamos tu pedido adentro, listo para entregar." },
];

/** Productos del catálogo propio que todavía no tienen foto propia en public/img/productos/prov. */
// Lo nuevo de La Granja, por encargo (14/11).
PRODUCTOS_PROVEEDORES.push(...PRODUCTOS_ENCARGO);

const SIN_FOTO_PROPIA = ["LG-CIRUELA", "LG-CIRUELA-500", "LG-CIRUELASC", "LG-CIRUELASC-500", "LG-HIGOS", "LG-HIGOS-500", "LG-DAMASCO", "LG-DAMASCO-500", "LG-DATILSC", "LG-FRUTAMIXTA", "LG-ARANDANOS", "LG-ARANDANOS-500", "LG-PISTACHO", "LG-PISTACHO-250", "LG-AVELLANA", "LG-AVELLANA-250", "LG-CAJUTS", "LG-CAJUTS-500", "LG-MIXENERG", "LG-MIXPREMIUM", "LG-MIXCERV", "LG-ZAPALLO", "LG-ZAPALLO-500", "LG-MANISS", "LG-MANICS", "LG-SESAMO", "LG-AMARANTOPOP", "LG-QUINOA", "LG-COCO", "LG-COCO-500", "LG-CACAO", "LG-MIEL-1KG", "LG-GARBANZO-1KG", "LG-LENTEJA-1KG", "LG-LENTEJAROJA", "LG-POROTONEGRO", "LG-ARROZYAMANI", "LG-ARROZINT", "LG-ARROZBASMATI", "TG-ALFAJORFS", "LG-SAL", "LG-GARRAPMANI-500", "LG-ALMGARRAP-250", "LG-PASASCHOC-400", "LG-PANDULCE-CERAL", "LG-BOLSAREGALO"];
/** Presentaciones que usan la foto de otra (mismo producto, otro peso). */
const FOTO_DE: Record<string, string> = { "TG-MIXC-500": "TG-MIXC", "LG-NUEZ-10KG": "TG-NUEZ", "LG-CAJU-5KG": "TG-CAJU", "LG-PASAS-10KG": "TG-PASAS", "LG-DATIL-5KG": "LG-DATIL", "LG-MIXSEM-10KG": "LG-MIXSEM", "LG-MANI-25KG": "LG-MIXSEM", "LG-GIRASOL-22KG": "TG-GIRASOL", "LG-CHIA-25KG": "LG-CHIA", "LG-LINO-25KG": "LG-LINO", "LG-SESAMO-25KG": "LG-SESAMO", "LG-AVENA-30KG": "LG-AVENA", "LG-ARROZ-25KG": "LG-ARROZYAMANI", "LG-COCO-25KG": "LG-COCO" };

export function precioDe(p: ProductoProveedor): number {
  return Math.round(p.costo * (1 + (p.margen ?? MARGEN_FRACCIONADO)));
}

export type ComboProveedor = { slug: string; nombre: string; descuentoPct: number; destacado?: boolean; items: { codigo: string; cantidad: number }[] };

/**
 * Los combos, todos con presentaciones de casa y pensados para llegar justo a la compra mínima.
 * Los códigos sin prefijo son productos de marca que siguen viniendo de Distrimay.
 */
export const COMBOS_PROVEEDORES: ComboProveedor[] = [
  // 14/11 (Santiago: «no veo fácilmente encontrable un kit semanal, yo creo que se vendería mucho»): desayuno y colación
  // de una semana para la casa, todo en mano. Suelto $24.955; con 8% queda ~$23.000 (costo $15.066, margen ~34%) y pasa los $20.000 del envío sin cargo.
  { slug: "kit-semanal", nombre: "Kit semanal · desayuno y colación", descuentoPct: 8.47 /* 29/11: sigue en $27.000 con el mix de 500 g a $5.900 */, destacado: true, items: [{ codigo: "LG-GTRAD", cantidad: 1 }, { codigo: "TG-MIXCG-500", cantidad: 1 }, { codigo: "LG-DATIL-500", cantidad: 1 }, { codigo: "LG-MIXSEM-500", cantidad: 1 }] },
  { slug: "despensa-4-kilos", nombre: "Despensa de 4 kilos", descuentoPct: 15.04 /* 29/11 (Pablo): con costo real $22.786 (mix $8.290, dátil $8.067) a $28.000 dejaba 18,6%; suelto $35.900 → $30.500 (25,3%) */ /* 26/11 noche: dátiles a $14.000, la Despensa sigue en $28.000 */ /* 3/11: $28.500 en la tienda ($26.200 por transferencia), antes $35.000; costo $20.783 */, destacado: true, items: [{ codigo: "TG-MIXCG", cantidad: 1 }, { codigo: "LG-DATIL", cantidad: 1 }, { codigo: "TG-PASAS", cantidad: 1 }, { codigo: "LG-AVENA", cantidad: 1 } /* 21/11 (Santiago): avena 1 kg en lugar del mix de semillas, que no hay */] },
  // Despensa chica: 2 kilos, llega justo a la compra mínima de Carlos Paz ($20.000).
  { slug: "despensa-chica", nombre: "Despensa chica de 2 kilos", descuentoPct: 9.04 /* 29/11: sigue en $17.100 con el mix de 500 g a $5.900 (costo real $11.929, 30%) */ /* 3/11: $15.800 en la tienda */, destacado: true, items: [{ codigo: "TG-MIXCG-500", cantidad: 1 }, { codigo: "LG-DATIL-500", cantidad: 1 }, { codigo: "TG-PASAS-500", cantidad: 1 }, { codigo: "LG-MIXSEM-500", cantidad: 1 }] },
  // 10/11: sin almendra, la Despensa y los mixes con cajú están SIN_STOCK. Estos dos se arman con lo que hay
  // (compra de La Granja del 5/11) y pasan los $20.000 del envío sin cargo. Se quedan aunque vuelva la almendra.
  // 12/11 (Santiago): «lo que funcionó mucho es el 3 kg pero con mix de frutos secos». Los que compraron el Trío
  // pensaban que el mix era de frutos secos: este es ese combo. Escalera: Trío semillas $21.500 → este ~$24.000 → Despensa 4 kg $28.500.
  { slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos · mix con cajú, dátiles y pasas (3 kg)", descuentoPct: 4.45 /* 29/11 (Pablo): mix a $11.500, suelto $31.400 → sigue $30.000 (costo real $20.407, 32%) */ /* 26/11 noche: con dátiles a $14.000 el suelto es $30.400, el Trío $30.000 */ /* (Santiago): $30.000 en la web, sin dátiles casi; suelto $27.300. Antes 12.5 → $24.000 */, destacado: true, items: [{ codigo: "TG-MIXCG", cantidad: 1 }, { codigo: "LG-DATIL", cantidad: 1 }, { codigo: "TG-PASAS", cantidad: 1 }] },
  { slug: "trio-con-avena", nombre: "Trío con avena · mix con cajú, dátiles y avena (3 kg)", descuentoPct: 15 /* 29/11 (Pablo): costo real $18.736; a $24.000 dejaba 21,9%. Suelto $30.000 → $25.500 (26,5%) */ /* 26/11 noche: dátiles a $14.000, sigue en $24.000 */ /* 25/11 Santiago: próximo anuncio. $24.000 en la tienda; suelto $25.900; costo $15.949 (gana $8.051, $1.670 más que el Trío con pasas) */, items: [{ codigo: "TG-MIXCG", cantidad: 1 }, { codigo: "LG-DATIL", cantidad: 1 }, { codigo: "LG-AVENA", cantidad: 1 }] },
  // 26/11 (Santiago): el Trío del próximo anuncio, sin dátiles ni pasas (La Granja sin dátiles). $24.000; suelto $25.920.
  // Costo de lista $16.296 (mix $7.400 + avena $2.380 + granola $6.516); con avena x 30 kg y granola promo 10 x 1 kg ≈ $14.900.
  // Agregado al cerrar: miel pura 500 g (LG-MIEL, hay stock).
  { slug: "trio-de-la-manana", nombre: "Trío de la mañana · mix con cajú, avena y granola (3 kg)", descuentoPct: 19.19 /* 29/11 (Pablo): mix a $11.500, suelto $29.700 → sigue $24.000 (costo real $17.509, 27%) */, destacado: true /* 26/11 noche (Santiago): el combo principal mientras no hay dátiles */, items: [{ codigo: "TG-MIXCG", cantidad: 1 }, { codigo: "LG-AVENA", cantidad: 1 }, { codigo: "LG-GTRAD", cantidad: 1 }] },
  { slug: "trio-del-desayuno", nombre: "Trío del desayuno · semillas, dátiles y pasas (3 kg)", descuentoPct: 2 /* $21.500 en la tienda; suelto $22.000 */, destacado: true, items: [{ codigo: "LG-MIXSEM", cantidad: 1 }, { codigo: "LG-DATIL", cantidad: 1 }, { codigo: "TG-PASAS", cantidad: 1 }] },
  { slug: "pan-dulce-casero", nombre: "Pan dulce casero · pasas y dátiles", descuentoPct: 14.73 /* 26/11 noche: dátiles a $14.000, sigue en $22.000 */ /* $22.000 en la tienda; suelto $22.700 */, destacado: true, items: [{ codigo: "TG-PASAS", cantidad: 2 }, { codigo: "LG-DATIL", cantidad: 1 }] },
  // 12/11: «Abrí tu dietética» (orden de Santiago): las bolsas cerradas básicas, 55 kilos, para arrancar a fraccionar. Suelto suma $473.000.
  { slug: "abri-tu-dietetica", nombre: "Kit Abrí tu dietética · 55 kilos", descuentoPct: 2 /* 13/11 Pablo: con costos de lista $384.873, a $514.000 deja 25,1%; con 3% quedaba 22% */, destacado: false, items: [{ codigo: "LG-NUEZ-10KG", cantidad: 1 }, { codigo: "LG-CAJU-5KG", cantidad: 1 }, { codigo: "LG-PASAS-10KG", cantidad: 1 }, { codigo: "LG-DATIL-5KG", cantidad: 1 }, { codigo: "LG-MIXSEM-10KG", cantidad: 1 }, { codigo: "LG-MANI-25KG", cantidad: 1 }] },
  { slug: "mixes-del-mes", nombre: "Mixes del mes", descuentoPct: 5.99 /* 29/11: sigue en $34.500 con el mix a $11.500 */, items: [{ codigo: "TG-MIXCG", cantidad: 1 }, { codigo: "TG-MIXTSM", cantidad: 1 }, { codigo: "TG-PASAS", cantidad: 1 }] },
  { slug: "alacena-de-frutos-secos", nombre: "Alacena de frutos secos", descuentoPct: 0.9 /* 27/11 (Pablo): suelto $44.400 → $44.000; costo $32.470 (26,2%). Con 5% quedaba en $42.000 y 22,7% */, destacado: true, items: [{ codigo: "TG-NUEZ", cantidad: 1 }, { codigo: "TG-MIXC", cantidad: 1 }, { codigo: "TG-PASAS", cantidad: 1 }] },
  { slug: "desayuno-30-dias", nombre: "Desayuno 30 días", descuentoPct: 5, destacado: true, items: [{ codigo: "LG-GTRAD", cantidad: 1 }, { codigo: "LG-GPMANI", cantidad: 1 }, { codigo: "LG-MIEL", cantidad: 1 }] },
  { slug: "picada-y-snacks", nombre: "Picada y snacks", descuentoPct: 3, items: [{ codigo: "TG-MIXCERV", cantidad: 1 }, { codigo: "TG-MANIQUESO", cantidad: 1 }, { codigo: "TG-MANIJAMON", cantidad: 1 }, { codigo: "TG-GIRASOL", cantidad: 1 }] },
  { slug: "mix-caju-banana", nombre: "Mix de cajú y banana · 2 kilos", descuentoPct: 5, destacado: true, items: [{ codigo: "TG-MIXCAJUBAN", cantidad: 2 }] },
  { slug: "alfajorcitos-caseros", nombre: "Kit alfajorcitos caseros", descuentoPct: 5, destacado: true, items: [{ codigo: "LG-TAPITAS-VAI", cantidad: 2 }, { codigo: "LG-TAPITAS-CHOC", cantidad: 1 }, { codigo: "LG-DDL-REPOSTERO", cantidad: 1 }] },
  // 20/11 (Santiago): «tapitas sin TACC Natuzen y dulce de leche Trini sin TACC con stevia… el mejor kit». 2 paquetes de tapitas
  // (200 g c/u) + 1 pote de 400 g: el pote rellena más o menos lo que traen las dos bolsas. Costo $12.294 (web de La Granja 20/11).
  { slug: "kit-alfajores-sin-tacc", nombre: "Kit alfajores sin TACC · tapitas + dulce de leche con stevia", descuentoPct: 12.4 /* 25/11: la promo dice $18.700 y la tienda había subido a $19.200 (Lidia y María Ilda vieron los dos precios) */, destacado: true, items: [{ codigo: "LG-NATUZEN-TAPAS", cantidad: 2 }, { codigo: "LG-DDL-STEVIA", cantidad: 1 }] },
  { slug: "merienda-sin-tacc-yuka", nombre: "Merienda sin TACC", descuentoPct: 5, destacado: true, items: [{ codigo: "LG-YUKA-ALF-DDL", cantidad: 1 }, { codigo: "LG-YUKA-ALF-CHOC", cantidad: 1 }, { codigo: "LG-YUKA-GALL-VAI", cantidad: 1 }, { codigo: "LG-DONINAS-COCO", cantidad: 1 }, { codigo: "LG-DONINAS-CHIPS", cantidad: 1 }] },
  // Combo Navidad (opción A de Pablo, 27/10): costo $34.090, se vende a $49.000 (margen 30,4%). La suma suelta da $49.500.
  // 25/11 (Santiago: «armar uno o más kits para Navidad, que le convengan a la gente y ganemos nosotros»). Costos al 25/11:
  // dulce $16.800 → $26.000 aprox.; picada $25.400 → $39.500 aprox. Los dos dejan más del 30%.
  { slug: "navidad-dulce", nombre: "Navidad dulce · garrapiñada, nueces, pasas y mix", descuentoPct: 8.2 /* 29/11: sigue en $23.500 con el mix de 500 g a $5.900 */, destacado: true, items: [{ codigo: "LG-GARRAPMANI-500", cantidad: 1 }, { codigo: "LG-981007", cantidad: 1 }, { codigo: "TG-PASAS-500", cantidad: 1 } /* los dátiles de 500 g se pausan cuando el proveedor no tiene */, { codigo: "TG-MIXCG-500", cantidad: 1 }, { codigo: "LG-BOLSAREGALO", cantidad: 1 }] },
  { slug: "picada-de-navidad", nombre: "Picada de Navidad · pistachos, higos, nueces y mix con cajú", descuentoPct: 5, destacado: true, items: [{ codigo: "LG-PISTACHO-250", cantidad: 1 }, { codigo: "LG-HIGOS-500", cantidad: 1 }, { codigo: "LG-981007", cantidad: 1 }, { codigo: "TG-MIXC-500", cantidad: 1 }] },
  { slug: "mesa-navidena", nombre: "Mesa navideña", descuentoPct: 1.8, destacado: true, items: [{ codigo: "LG-GARRAPMANI-500", cantidad: 1 }, { codigo: "LG-ALMGARRAP-250", cantidad: 1 }, { codigo: "LG-PASASCHOC-400", cantidad: 1 }, { codigo: "LG-PANDULCE-CERAL", cantidad: 1 }, { codigo: "TG-MIXC-500", cantidad: 1 }, { codigo: "LG-BOLSAREGALO", cantidad: 1 }] },
  { slug: "arranque-gym", nombre: "Pack gym del mes", descuentoPct: 5, items: [{ codigo: "LG-GPROTE", cantidad: 1 }, { codigo: "LG-AVENA", cantidad: 1 }, { codigo: "LG-CACAO-250", cantidad: 1 }, { codigo: "LG-ALMNP-500", cantidad: 1 } ] },
];

/** Combos que quedaban rellenados con bolsones: se desactivan hasta rearmarlos con stock propio. */
export const COMBOS_A_DESACTIVAR = ["picada-y-snacks", "merienda-sin-tacc", "guisos-y-legumbres", "especiero-completo", "reposteria-casera", "duo-magnesio", "despensa-del-gym", "alacena-sin-tacc"];

/** Lo que se saca de la vista pública: bolsones y presentaciones de negocio, y lo que no es dietética. */
export const OCULTAR = {
  presentacion: /bols[oó]n|caja x ?(1[0-9]|[2-9]\d)|\b(5|10|12|20|22|25) ?(kg|kilos?)\b|x ?(5|10|20|25) ?k\b/i,
  producto: /sahumerio|cascara sagrada|laxante/i,
  categorias: ["Supermercado"],
  /** Sueltos de Distrimay que ya tenemos de Todo Granolas o La Granja: más caros y con stock que falla. El vendedor cotizaba estos. */
  codigos: [] as string[], // se completa abajo con las claves de REEMPLAZOS
  motivo: "Bolsón o fuera de rubro (catálogo hogar, oct 2026)",
};

/** En los pedidos sugeridos por rubro, cada suelto de Distrimay pasa a su equivalente propio, así se puede ocultar. */
export const REEMPLAZOS: Record<string, string> = {
  "8052": "TG-MIXCG", "1102": "TG-MIXCG", "1104": "TG-MIXCG", "5656564": "TG-MIXCG", "5656563": "TG-MIXT", "654854": "TG-MIXCERV", "4544451": "TG-MIXCERV",
  "706": "TG-NUEZ", "707": "TG-NUEZ", "570": "TG-PASAS", "571": "TG-PASAS", "6543268": "LG-PASASRUBIAS", "7643289": "LG-PASASRUBIAS",
  "5006": "LG-DATIL", "5007": "LG-DATIL", "800000000120": "LG-DATIL", "0111": "LG-DATIL",
  "149": "LG-MIXSEM", "150": "LG-MIXSEM", "522054": "LG-CHIA", "00000011": "LG-CHIA", "800000000158": "LG-LINO", "800000000159": "LG-LINO",
  // 14/11: Harinar sale. Si algún pedido por rubro tenía un HR-…, pasa a su equivalente de La Granja.
  "HR-HINTEGRAL": "LG-HINTEGRAL", "HR-GOTAS-250": "LG-GOTAS-250", "HR-SALVADO-500": "LG-SALVAVENA-500", "HR-GLUTEN-500": "LG-HINTEGRAL",
  "77981422628974": "TG-GIRASOL", "800000000162": "TG-GIRASOL",
  "5000": "TG-MANIPIZZA", "000098": "TG-MANIPIZZA", "5002": "TG-MANIJAMON", "0000099": "TG-MANIJAMON", "314151": "TG-MANIQUESO", "32425262": "TG-MANIQUESO", "95668": "LG-GPMANI",
};

/** Productos cargados que todavía no se venden (sin stock o sin foto real). */
export const OCULTOS_PROPIOS = [
  // Todo Granolas ya no es proveedor: sus granolas, barras y alfajores se reemplazan por La Granja (LG-…).
  "TG-ALFAJORFS", "TG-BARRA", "TG-GTRAD", "TG-GPMANI", "TG-GCACAO", "TG-GPROTE", "TG-GALMENDRA", "TG-GSTEVIA",
  // Mixes y snacks que todavía no armamos ni compramos: vuelven cuando haya receta o proveedor.
  "TG-MIXT", "TG-MIXTG", "TG-MIXP", "TG-MIXXP", "TG-MIXCERV", "TG-MANIQUESO", "TG-MANIJAMON", "TG-MANIPIZZA", "TG-ZAPALLO",
  // Mix Clásico con girasol (sin cajú): confundía al lado de los otros dos y vendió 1. Quedan dos mixes claros: con cajú y girasol ($10.500) y con cajú ($12.500).
  "TG-MIXGIR",
];

/** Fotos propias, generadas con el estilo de los anuncios (public/img/productos/prov y combos/v2). */
const CON_FOTO = new Set(PRODUCTOS_PROVEEDORES.map((p) => p.codigo).filter((c) => !SIN_FOTO_PROPIA.includes(c)));
export const fotoProducto = (codigo: string) =>
  FOTO_ENCARGO[codigo] ?? (POR_ENCARGO.has(codigo) ? `/img/productos/encargo/${codigo.toLowerCase()}.webp` : CON_FOTO.has(codigo) ? `/img/productos/prov/${(FOTO_DE[codigo] ?? codigo).toLowerCase()}.webp` : null);
/** Combos sin portada propia en public/img/combos/v3: sin foto, la página muestra los productos (no una imagen rota). */
// Navidad dulce y Picada de Navidad (25/11): sin portada hasta que diseño haga la foto real; la página muestra los productos.
const COMBOS_SIN_PORTADA = new Set<string>(["navidad-dulce", "picada-de-navidad", "trio-con-avena"]);
/** Portadas rehechas: archivo nuevo para que la caché de imágenes (30 días) no siga mostrando la vieja. */
const PORTADA_VERSION: Record<string, string> = { "kit-alfajores-sin-tacc": "kit-alfajores-sin-tacc-v3" };
export const fotoCombo = (slug: string) => (COMBOS_SIN_PORTADA.has(slug) ? null : `/img/combos/v3/${PORTADA_VERSION[slug] ?? slug}.webp`);

OCULTAR.codigos.push(...Object.keys(REEMPLAZOS));

/** Código del proveedor → código nuestro, por proveedor. */
export const POR_CODIGO_PROVEEDOR: Record<"TG" | "LG", Record<string, string[]>> = { TG: {}, LG: {} };
for (const p of PRODUCTOS_PROVEEDORES) {
  // Los TG-… que pasaron a La Granja llevan el código de su lista; los de 095-… son de la lista vieja de Todo Granolas.
  if (p.codigoProveedor && p.codigoProveedor !== "propio") {
    // Un mismo código del proveedor puede ser varias presentaciones nuestras (1 kg y 500 g de la misma almendra).
    const m = POR_CODIGO_PROVEEDOR[p.codigo.startsWith("LG-") || !p.codigoProveedor.startsWith("095-") ? "LG" : "TG"];
    (m[p.codigoProveedor] ??= []).push(p.codigo);
  }
}
