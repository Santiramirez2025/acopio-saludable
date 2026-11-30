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
export const PRODUCTOS_PUNTO: ProductoPunto[] = [
  { codigo: "PA-MIXNAC", nombre: "Mix nacional (maní, pasas, girasol y nuez)", costoNuestro: 4370, mayorista: 6000, sugerido: 10000, sugerido500: 5500 },
  { codigo: "TG-PASAS", nombre: "Pasas de uva sin semilla", costoNuestro: 3510, mayorista: 4500, sugerido: 7500, sugerido500: 4000 },
  { codigo: "PA-MANI", nombre: "Maní tostado sin sal", costoNuestro: 2465, mayorista: 3500, sugerido: 6000, sugerido500: 3300 },
  { codigo: "PA-GRANOLA", nombre: "Granola tradicional", costoNuestro: 4635, mayorista: 6000, sugerido: 9500, sugerido500: 5000 },
  { codigo: "TG-NUEZ", nombre: "Nuez mariposa", costoNuestro: 14300, mayorista: 17500, sugerido: 26000, sugerido500: 13500 },
  { codigo: "PA-CIRUELA", nombre: "Ciruelas sin carozo", costoNuestro: 9180, mayorista: 11000, sugerido: 16000, sugerido500: 8500 },
];

// Opcionales importados: se suman al pedido cuando hay stock y precio (no son la base del negocio).
export const OPCIONALES_PUNTO: ProductoPunto[] = [
  { codigo: "LG-DATIL", nombre: "Dátiles", costoNuestro: 8067, mayorista: 9800, sugerido: 15000, sugerido500: 8000 },
  { codigo: "TG-MIXCG", nombre: "Mix con cajú y girasol", costoNuestro: 8290, mayorista: 9800, sugerido: 14000, sugerido500: 7500 },
];

export type Insumo = { nombre: string; detalle: string; costo: number; precio: number };

// Costos aproximados a confirmar con el proveedor de insumos.
export const INSUMOS_KIT: Insumo[] = [
  { nombre: "Balanza digital", detalle: "hasta 10 kg, precisión de 1 g, con tara", costo: 7000, precio: 12500 }, // SF-400: $5.800 a $12.900 por mayor (Unistore, Portal Mayorista), 29/11
  { nombre: "100 bolsas de polipropileno 30 × 40", detalle: "para el kilo y los combos", costo: 6000, precio: 7500 },
  { nombre: "100 bolsas de polipropileno 20 × 30", detalle: "para las de 500 g", costo: 4000, precio: 5000 },
  { nombre: "200 precintos cierra bolsas", detalle: "cierre rápido y prolijo, sin selladora", costo: 3000, precio: 4000 },
  { nombre: "100 etiquetas con tu nombre", detalle: "las diseñamos nosotros con tu marca", costo: 5000, precio: 6000 },
];

export type Kit = { slug: string; nombre: string; bajada: string; kilos: Record<string, number>; conInsumos: boolean };

export const KITS_PUNTO: Kit[] = [
  { slug: "arranque", nombre: "Kit Arranque", bajada: "Para probar con tu familia, el trabajo y los vecinos", kilos: { "PA-MIXNAC": 5, "TG-PASAS": 4, "PA-MANI": 3, "PA-GRANOLA": 2, "TG-NUEZ": 1 }, conInsumos: true },
  { slug: "emprendedor", nombre: "Kit Emprendedor", bajada: "Para vender todas las semanas, con nuez y ciruelas para las fiestas", kilos: { "PA-MIXNAC": 10, "TG-PASAS": 8, "PA-MANI": 5, "PA-GRANOLA": 4, "TG-NUEZ": 3, "PA-CIRUELA": 2 }, conInsumos: true },
  { slug: "reposicion", nombre: "Reposición", bajada: "Cuando ya vendiste: elegís los kilos, desde 10 kg", kilos: { "PA-MIXNAC": 4, "TG-PASAS": 3, "PA-MANI": 2, "PA-GRANOLA": 1 }, conInsumos: false },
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
  const precio = redondear(mercaderia + insumos, 1000);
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
