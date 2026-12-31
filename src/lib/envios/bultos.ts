import type { Bulto } from "./tipos";

export const MAX_BULTO_G = 25000;
/**
 * Peso que se asume para un producto sin peso cargado.
 * 1 kg y no 500 g porque el que falta suele ser una caja (10 tabletas, 100 comprimidos, 18 barritas),
 * no un sobre: subestimar el peso baja el tramo de la tarifa y la diferencia la pagamos nosotros.
 * Es un parche: lo que corresponde es cargar el peso real en Panel → Productos → Sin peso.
 */
export const PESO_POR_DEFECTO_G = 1000;

/**
 * Arma bultos de hasta 25 kg (first-fit decreciente).
 * Una unidad que sola supera el límite viaja en su propio bulto, marcado como excedido.
 */
export function armarBultos(items: { pesoG: number; cantidad: number }[], maxG = MAX_BULTO_G): Bulto[] {
  const unidades: number[] = [];
  for (const i of items) for (let k = 0; k < i.cantidad && unidades.length < 20000; k++) unidades.push(Math.max(1, Math.round(i.pesoG)));
  unidades.sort((a, b) => b - a);
  const bultos: Bulto[] = [];
  for (const peso of unidades) {
    if (peso > maxG) {
      bultos.push({ pesoG: peso, unidades: 1, excedido: true });
      continue;
    }
    const destino = bultos.find((b) => !b.excedido && b.pesoG + peso <= maxG);
    if (destino) {
      destino.pesoG += peso;
      destino.unidades++;
    } else bultos.push({ pesoG: peso, unidades: 1, excedido: false });
  }
  return bultos;
}

/** Caja estimada a partir del peso (los correos piden medidas): ~3 litros por kilo, entre 10 y 60 cm por lado. */
export function medidasEstimadas(pesoG: number): { largo: number; ancho: number; alto: number; volumenCm3: number } {
  const lado = Math.min(60, Math.max(10, Math.round(Math.cbrt((pesoG / 1000) * 3000))));
  return { largo: lado, ancho: lado, alto: lado, volumenCm3: lado ** 3 };
}

/**
 * El correo pesa la caja armada, no la mercadería: 10 % más, y nunca menos de 150 g. Sin esto un Trío (3 kg justos)
 * se cotizaba como paquete de 3 kg y en el mostrador pagaba el de 5, un 50 % más.
 */
export function conEmbalaje(bultos: Bulto[]): Bulto[] {
  return bultos.map((b) => (b.excedido ? b : { ...b, pesoG: Math.min(MAX_BULTO_G, b.pesoG + Math.max(150, Math.round(b.pesoG * 0.1))) }));
}
