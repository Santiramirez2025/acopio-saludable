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

// 2/12 (Santiago): reposición por el link privado /punto-de-acopio/lista. Mínimo por pedido para que el viaje
// y el fraccionado nos dejen ganancia con el precio mayorista.
export const MINIMO_REPOSICION_KG = 5;

// Opcionales importados: se suman al pedido cuando hay stock y precio (no son la base del negocio).
export const OPCIONALES_PUNTO: ProductoPunto[] = [
  { codigo: "LG-DATIL", nombre: "Dátiles", costoNuestro: 8067, mayorista: 9800, sugerido: 15000, sugerido500: 8000 },
  { codigo: "TG-MIXCG", nombre: "Mix con cajú y girasol", costoNuestro: 8290, mayorista: 9800, sugerido: 14000, sugerido500: 7500 },
];

export type Insumo = { nombre: string; detalle: string; costo: number; precio: number };

// Costos aproximados a confirmar con el proveedor de insumos.
// 29/11 noche (Santiago): «que sea entretenido y lindo para que le quieran sacar fotos, sin que se escape el precio».
// Lo lindo sale de colores y papel, no de cajas: el total de insumos sigue en $35.000 (la balanza baja a $10.000).
export const INSUMOS_KIT: Insumo[] = [
  { nombre: "Balanza digital", detalle: "hasta 10 kg, precisión de 1 g, con tara", costo: 7600, precio: 10000 }, // SF-400 Advenco (tienda oficial ML, 4,7★ con 13.882 opiniones): $6.650 + 2 pilas AAA ~$950 (30/11)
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

// Lo que hace que den ganas de sacarle foto (sin subir el precio).
export const LINDO_PUNTO: [string, string, string][] = [
  ["🎨", "Un color por producto", "Etiqueta verde el mix, violeta las pasas, naranja el maní, dorada la nuez. En una foto se ve el surtido y se entiende sin leer."],
  ["🎀", "Precinto de color", "Verde o amarillo en vez de negro: la bolsa cerrada parece de regalo y cuesta lo mismo."],
  ["📸", "Fondo para fotos", "Una lámina A3 con nuestra paleta. Siempre la misma mesa: tus estados se reconocen al toque."],
  ["🍪", "Tarjetita con receta", "Barritas, granola casera, budín con pasas: el cliente la guarda, la fotografía y la comparte."],
  ["🧺", "El combo en fila", "Tres bolsas paradas, de menor a mayor, con la etiqueta al frente. La foto que más vende, paso a paso en el kit de contenido."],
];
