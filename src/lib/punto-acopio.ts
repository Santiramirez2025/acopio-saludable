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

export const PRODUCTOS_PUNTO: ProductoPunto[] = [
  { codigo: "TG-MIXCG", nombre: "Mix con cajú y girasol", costoNuestro: 8290, mayorista: 9800, sugerido: 14000, sugerido500: 7500 },
  { codigo: "LG-DATIL", nombre: "Dátiles", costoNuestro: 8067, mayorista: 9800, sugerido: 15000, sugerido500: 8000 },
  { codigo: "TG-PASAS", nombre: "Pasas de uva sin semilla", costoNuestro: 3510, mayorista: 4500, sugerido: 7500, sugerido500: 4000 },
  { codigo: "TG-NUEZ", nombre: "Nuez mariposa", costoNuestro: 14300, mayorista: 17500, sugerido: 26000, sugerido500: 13500 },
];

export type Insumo = { nombre: string; detalle: string; costo: number; precio: number };

// Costos aproximados a confirmar con el proveedor de insumos.
export const INSUMOS_KIT: Insumo[] = [
  { nombre: "Balanza digital", detalle: "hasta 5 kg, precisión de 1 g, con tara", costo: 10000, precio: 12500 },
  { nombre: "100 bolsas de polipropileno 30 × 40", detalle: "para el kilo y los combos", costo: 6000, precio: 7500 },
  { nombre: "100 bolsas de polipropileno 20 × 30", detalle: "para las de 500 g", costo: 4000, precio: 5000 },
  { nombre: "200 precintos cierra bolsas", detalle: "cierre rápido y prolijo, sin selladora", costo: 3000, precio: 4000 },
  { nombre: "100 etiquetas con tu nombre", detalle: "las diseñamos nosotros con tu marca", costo: 5000, precio: 6000 },
];

export type Kit = { slug: string; nombre: string; bajada: string; kilos: Record<string, number>; conInsumos: boolean };

export const KITS_PUNTO: Kit[] = [
  { slug: "arranque", nombre: "Kit Arranque", bajada: "Para probar con tu familia, el trabajo y los vecinos", kilos: { "TG-MIXCG": 5, "LG-DATIL": 5, "TG-PASAS": 5 }, conInsumos: true },
  { slug: "emprendedor", nombre: "Kit Emprendedor", bajada: "Para vender todas las semanas, con nuez para las fiestas", kilos: { "TG-MIXCG": 10, "LG-DATIL": 10, "TG-PASAS": 10, "TG-NUEZ": 3 }, conInsumos: true },
  { slug: "reposicion", nombre: "Reposición", bajada: "Cuando ya vendiste: elegís los kilos, desde 10 kg", kilos: { "TG-MIXCG": 4, "LG-DATIL": 4, "TG-PASAS": 4 }, conInsumos: false },
];

const porCodigo = (c: string) => PRODUCTOS_PUNTO.find((p) => p.codigo === c)!;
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
// Mezcla típica: 40% mix, 30% dátiles, 25% pasas, 5% nuez.
const MEZCLA: Record<string, number> = { "TG-MIXCG": 0.4, "LG-DATIL": 0.3, "TG-PASAS": 0.25, "TG-NUEZ": 0.05 };
export function gananciaPorKilo(): number {
  return Object.entries(MEZCLA).reduce((s, [c, f]) => {
    const p = porCodigo(c);
    return s + (p.sugerido - p.mayorista) * f;
  }, 0);
}
export function gananciaMensual(kilosSemana: number): number {
  return redondear(gananciaPorKilo() * kilosSemana * 4.3, 1000);
}
