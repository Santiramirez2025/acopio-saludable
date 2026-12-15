// «Punto de Acopio» (propuesta para Santiago, 29/11): kit accesible para que cualquiera arranque a vender
// frutos secos fraccionados desde su casa, comprándonos a nosotros. Todo el número del negocio vive acá
// para ajustarlo en un solo lugar. Precios PROPUESTOS: Santiago los corrige antes de publicar.
// Nunca se nombra al proveedor ni la marca de origen.

export type ProductoPunto = {
  codigo: string;
  nombre: string;
  costoNuestro: number; // lo que nos cuesta el kilo (interno, nunca se muestra)
  mayorista: number; // a cuánto se lo vendemos al Punto, por kilo
  sugerido: number; // a cuánto le sugerimos venderlo, por kilo
  sugerido500: number; // y la bolsa de 500 g
};

// 29/11 noche (Santiago): «mejor cosas que vamos a conseguir siempre, fáciles de conseguir y a buen precio».
// Base 100% argentina (maní de Córdoba, pasas de San Juan, nuez de Catamarca, ciruelas de Mendoza, granola
// hecha acá): no depende del dólar ni de un barco. Dátiles y cajú quedan como opcionales «cuando hay».
// 6/12 (Pablo, compras): costos con la lista de La Granja del 04 DIC (pasas premium bolsa 10 kg $4.050, maní 25 kg
// $2.618, nuez light 10 kg $13.000, ciruela sin carozo chica caja 5 kg $10.281, dátiles caja 5 kg $6.169). Ningún precio
// mayorista queda con menos del 25% de ganancia (pasas $4.500 dejaba 10%, ciruelas $11.000 dejaba 7%).
export const MARGEN_MINIMO = 0.25;
export const PRODUCTOS_PUNTO: ProductoPunto[] = [
  { codigo: "PA-MIXNAC", nombre: "Mix nacional (maní, pasas, girasol y nuez)", costoNuestro: 4370, mayorista: 6000, sugerido: 10000, sugerido500: 5500 },
  { codigo: "TG-PASAS", nombre: "Pasas de uva sin semilla", costoNuestro: 4050, mayorista: 5400, sugerido: 7500, sugerido500: 4000 },
  { codigo: "PA-MANI", nombre: "Maní tostado sin sal", costoNuestro: 2618, mayorista: 3500, sugerido: 6000, sugerido500: 3300 },
  { codigo: "PA-GRANOLA", nombre: "Granola tradicional", costoNuestro: 4635, mayorista: 6200, sugerido: 9500, sugerido500: 5000 },
  { codigo: "TG-NUEZ", nombre: "Nuez mariposa", costoNuestro: 13000, mayorista: 17500, sugerido: 26000, sugerido500: 13500 },
  { codigo: "PA-CIRUELA", nombre: "Ciruelas sin carozo", costoNuestro: 10281, mayorista: 13800, sugerido: 16000, sugerido500: 8500 },
];

// 2/12 (Santiago): reposición por el link privado /punto-de-acopio/lista. Mínimo por pedido para que el viaje
// y el fraccionado nos dejen ganancia con el precio mayorista.
export const MINIMO_REPOSICION_KG = 5;

// Opcionales importados: se suman al pedido cuando hay stock y precio (no son la base del negocio).
export const OPCIONALES_PUNTO: ProductoPunto[] = [
  { codigo: "LG-DATIL", nombre: "Dátiles", costoNuestro: 6169, mayorista: 9800, sugerido: 15000, sugerido500: 8000 },
  { codigo: "TG-MIXCG", nombre: "Mix con cajú y girasol", costoNuestro: 8290, mayorista: 11100, sugerido: 14000, sugerido500: 7500 },
];

export type Insumo = { nombre: string; detalle: string; costo: number; precio: number };

// Costos aproximados a confirmar con el proveedor de insumos.
// 29/11 noche (Santiago): «que sea entretenido y lindo para que le quieran sacar fotos, sin que se escape el precio».
// Lo lindo sale de colores y papel, no de cajas: el total de insumos sigue en $35.000 (la balanza baja a $10.000).
export const INSUMOS_KIT: Insumo[] = [
  // 3/12 (Santiago): balanza Ultracomb con bowl, de mejor calidad, «queremos clientes conformes que nos recompren».
  { nombre: "Balanza de cocina Ultracomb con bowl", detalle: "hasta 5 kg al gramo, con tara", costo: 25900, precio: 27000 }, // SF-400 Advenco (tienda oficial ML, 4,7★ con 13.882 opiniones): $6.650 + 2 pilas AAA ~$950 (30/11)
  { nombre: "100 bolsas transparentes 30 × 40", detalle: "para el kilo y los combos: se ve lo que comprás", costo: 6000, precio: 7500 },
  { nombre: "100 bolsas transparentes 20 × 30", detalle: "para las de 500 g", costo: 4000, precio: 5000 },
  { nombre: "200 precintos de color", detalle: "verde y amarillo, en vez del negro de ferretería", costo: 3000, precio: 4000 },
  { nombre: "100 etiquetas redondas de colores", detalle: "un color por producto, con tu nombre", costo: 5000, precio: 6000 },
  { nombre: "Fondo para fotos A3", detalle: "siempre la misma mesa linda en tus estados", costo: 1000, precio: 1500 },
  { nombre: "50 tarjetitas con receta", detalle: "van dentro de la bolsa: el cliente la guarda y la comparte", costo: 700, precio: 1000 },
];

export type Kit = { slug: string; nombre: string; bajada: string; kilos: Record<string, number>; conInsumos: boolean };

export const KITS_PUNTO: Kit[] = [
  { slug: "arranque", nombre: "Kit Arranque", bajada: "Para probar con tu familia, el trabajo y los vecinos", kilos: { "PA-MIXNAC": 5, "TG-PASAS": 4, "PA-MANI": 3, "PA-GRANOLA": 2, "TG-NUEZ": 1 }, conInsumos: true },
  { slug: "emprendedor", nombre: "Kit Emprendedor", bajada: "Para vender todas las semanas, con nuez y ciruelas para las fiestas", kilos: { "PA-MIXNAC": 10, "TG-PASAS": 8, "PA-MANI": 5, "PA-GRANOLA": 4, "TG-NUEZ": 3, "PA-CIRUELA": 2 }, conInsumos: true },
];

// 3/12 (Santiago): Kit Regalo de Navidad, «vendemos por valor percibido»: $99.000 con 10 kg, balanza
// Ultracomb con bowl ($25.900 en el súper) y packaging del Rey del Descartable (recibo 2/12, $48.800).
export const KIT_REGALO = {
  nombre: "Kit Regalo · Tu primer negocio",
  precio: 99000,
  extraCaja: 5000,
  kilos: { "PA-MIXNAC": 4, "PA-MANI": 2, "TG-PASAS": 2, "PA-GRANOLA": 1.5, "TG-NUEZ": 0.5 } as Record<string, number>,
  balanza: { nombre: "Balanza de cocina Ultracomb con bowl", detalle: "pesa hasta 5 kg al gramo, con tara", costo: 25900, valor: 25900 },
  packagingCosto: 3263, // 7 bolsas 30×40 + precintos + moños de cinta + 3 bolsas rojas + tarjeta + viruta + 20 bolsas 20×30, 10 de 30×40 y 30 precintos para vender
  cajaCosto: 4200,
  incluye: [
    "Balanza de cocina Ultracomb con bowl (en el súper sale $25.900)",
    "30 bolsas transparentes y 30 precintos para fraccionar",
    "Moños de colores, tarjeta de regalo y bolsas rojas para entregar",
    "Lista de reposición con precio de revendedor",
  ],
};

/** Recargas para el que ya tiene su Punto: varios tamaños, más kilos = mejor precio por kilo. */
export type Recarga = { slug: string; nombre: string; bajada: string; kilos: Record<string, number>; precio: number };
export const RECARGAS: Recarga[] = [
  { slug: "recarga-5", nombre: "Recarga 5 kg", bajada: "Para reponer lo que más salió", kilos: { "PA-MIXNAC": 2, "PA-MANI": 1, "TG-PASAS": 1, "PA-GRANOLA": 1 }, precio: 27000 },
  { slug: "recarga-10", nombre: "Recarga 10 kg", bajada: "La de todas las semanas, con nuez", kilos: { "PA-MIXNAC": 4, "PA-MANI": 2, "TG-PASAS": 2, "PA-GRANOLA": 1.5, "TG-NUEZ": 0.5 }, precio: 59900 },
  { slug: "recarga-20", nombre: "Recarga 20 kg", bajada: "Para el que ya vende fuerte: más barata que dos de 10", kilos: { "PA-MIXNAC": 8, "PA-MANI": 4, "TG-PASAS": 4, "PA-GRANOLA": 3, "TG-NUEZ": 1 }, precio: 118900 },
];

const porCodigo = (c: string) => [...PRODUCTOS_PUNTO, ...OPCIONALES_PUNTO].find((p) => p.codigo === c)!;
export const redondear = (n: number, a = 100) => Math.round(n / a) * a;

export function cuentasKit(k: Kit) {
  let mercaderia = 0, nuestroCosto = 0, venta = 0, kilos = 0;
  for (const [c, kg] of Object.entries(k.kilos)) {
    const p = porCodigo(c);
    mercaderia += p.mayorista * kg;
    nuestroCosto += p.costoNuestro * kg;
    venta += p.sugerido * kg;
    kilos += kg;
  }
  const insumos = k.conInsumos ? INSUMOS_KIT.reduce((s, i) => s + i.precio, 0) : 0;
  const insumosCosto = k.conInsumos ? INSUMOS_KIT.reduce((s, i) => s + i.costo, 0) : 0;
  // Piso: nunca menos del 25% de ganancia sobre el precio (Pablo, compras, 6/12).
  const piso = Math.ceil((nuestroCosto + insumosCosto) / (1 - MARGEN_MINIMO) / 1000) * 1000;
  const precio = Math.max(redondear(mercaderia + insumos, 1000), piso);
  return {
    kilos,
    mercaderia,
    insumos,
    precio,
    ventaSugerida: venta, // vendiendo todo por kilo al precio sugerido
    gananciaPunto: venta - mercaderia, // lo que le queda al Punto con la mercadería (los insumos le duran varios kits)
    gananciaNuestra: precio - nuestroCosto - insumosCosto,
  };
}

// Calculadora: cuántos kilos vende por semana → cuánto gana por mes.
// Mezcla típica: 35% mix nacional, 25% pasas, 15% maní, 15% granola, 5% nuez, 5% ciruelas.
const MEZCLA: Record<string, number> = { "PA-MIXNAC": 0.35, "TG-PASAS": 0.25, "PA-MANI": 0.15, "PA-GRANOLA": 0.15, "TG-NUEZ": 0.05, "PA-CIRUELA": 0.05 };
export function gananciaPorKilo(): number {
  return Object.entries(MEZCLA).reduce((s, [c, f]) => {
    const p = porCodigo(c);
    return s + (p.sugerido - p.mayorista) * f;
  }, 0);
}
export function gananciaMensual(kilosSemana: number): number {
  return redondear(gananciaPorKilo() * kilosSemana * 4.3, 1000);
}

// Reglas para que el Punto gane y nosotros no perdamos nunca (Santiago 29/11: «atentos, no vamos a perder nosotros»).
export const REGLAS_PUNTO: [string, string][] = [
  ["Se paga antes", "El kit y cada reposición se pagan por transferencia antes de preparar el pedido. Sin fiado ni cuenta corriente."],
  ["Precios de la semana", "Los precios del Punto se actualizan con la lista de cada semana. Vale el precio del día en que pagás."],
  ["Reposición desde 10 kg", "Así el envío y el armado rinden para los dos."],
  ["El envío lo paga el Punto", "Carlos Paz y Córdoba los martes y viernes: lo llevamos nosotros. Resto del país: por correo, a cargo del Punto."],
  ["Zona", "No abrimos Puntos en Villa Carlos Paz y la zona donde repartimos nosotros: ahí ya vendemos directo."],
  ["Cambios", "Por falla o error nuestro, dentro de las 48 h de recibido y con foto. La mercadería fraccionada no se devuelve."],
];

// Lo que hace que den ganas de sacarle foto (sin subir el precio).
export const LINDO_PUNTO: [string, string, string][] = [
  ["🎨", "Un color por producto", "Etiqueta verde el mix, violeta las pasas, naranja el maní, dorada la nuez. En una foto se ve el surtido y se entiende sin leer."],
  ["🎀", "Precinto de color", "Verde o amarillo en vez de negro: la bolsa cerrada parece de regalo y cuesta lo mismo."],
  ["📸", "Fondo para fotos", "Una lámina A3 con nuestra paleta. Siempre la misma mesa: tus estados se reconocen al toque."],
  ["🍪", "Tarjetita con receta", "Barritas, granola casera, budín con pasas: el cliente la guarda, la fotografía y la comparte."],
  ["🧺", "El combo en fila", "Tres bolsas paradas, de menor a mayor, con la etiqueta al frente. La foto que más vende, paso a paso en el kit de contenido."],
];

/** Lo que vende el Punto con una recarga o el kit regalo (en bolsas de 500 g) y lo que nos queda a nosotros. */
export function cuentasPaquete(kilos: Record<string, number>, precio: number, costosFijos = 0) {
  let costo = costosFijos, venta500 = 0, kg = 0;
  for (const [c, k] of Object.entries(kilos)) {
    const p = porCodigo(c);
    costo += p.costoNuestro * k;
    venta500 += p.sugerido500 * 2 * k;
    kg += k;
  }
  return { kilos: kg, venta500, gananciaNuestra: Math.round(precio - costo), porKilo: Math.round(precio / kg) };
}
export const nombreProducto = (c: string) => porCodigo(c).nombre;

// 15/12 (Santiago): a Norma (284) el bot le contestó «cómo vender el kit» con productos que el kit no trae (pasas rubias),
// bolsitas de 250 g y hasta lo que nos cuesta a nosotros. La guía sale de acá: solo lo que trae el Kit Regalo, en
// bolsas de 500 g y de 1 kg, con el precio sugerido de la página del Punto. Nunca el costo nuestro.
const CORTO_KIT: Record<string, string> = { "PA-MIXNAC": "Mix de frutos secos", "PA-MANI": "Maní tostado", "TG-PASAS": "Pasas de uva", "PA-GRANOLA": "Granola", "TG-NUEZ": "Nuez mariposa" };
const plata = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;
const kgTexto = (k: number) => (k === 0.5 ? "½ kg" : `${String(k).replace(".", ",")} kg`);
export function guiaReventaKit(): { trae: string; precios: string[]; total: number } {
  const entradas = Object.entries(KIT_REGALO.kilos);
  const partes = entradas.map(([c, k]) => `${kgTexto(k)} de ${(CORTO_KIT[c] ?? nombreProducto(c)).toLowerCase()}`);
  const trae = `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
  const precios = entradas.map(([c]) => {
    const p = porCodigo(c);
    return `${CORTO_KIT[c] ?? p.nombre}: ${plata(p.sugerido500)} la de 500 g, ${plata(p.sugerido)} el kilo`;
  });
  return { trae, precios, total: cuentasPaquete(KIT_REGALO.kilos, KIT_REGALO.precio).venta500 };
}
