// 22/12 (Santiago): campaña «dátiles 5 kg» a $47.500 ($9.500 el kilo). El anuncio dice «5 kilos» y «dátiles»:
// quien entra por ahí quiere la bolsa de 5 kg, no el Trío.
export const DATILES_5KG = { codigo: "LG-DATIL-5KG", precio: 47_500, porKilo: 9_500, envioCordoba: 10_900, envioCarlosPaz: 5_000 } as const;

const plano = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function anuncioDatiles5kg(texto: string | null | undefined): boolean {
  const t = plano(texto ?? "");
  return /datil/.test(t) && /\b5 ?(kilos?|kg)\b/.test(t);
}

export function instruccionDatiles5kg(cordoba351: boolean): string {
  const d = DATILES_5KG;
  const f = (n: number) => "$" + n.toLocaleString("es-AR");
  return ` Es el anuncio de los DÁTILES x 5 kg: codigo ${d.codigo}, bolsa cerrada de dátiles de Egipto con carozo, a ${f(d.precio)} (${f(d.porKilo)} el kilo). Ofrecé ESO, no el Trío ni otro combo. Envío: Córdoba Capital +${f(d.envioCordoba)} (${f(d.precio + d.envioCordoba)} a la puerta), Carlos Paz y zona +${f(d.envioCarlosPaz)} (${f(d.precio + d.envioCarlosPaz)}); se paga al recibir. Si lo quiere, agregalo con agregar_al_pedido (codigo ${d.codigo}) y pedí calle y número.${
    cordoba351 ? ` Su número es de Córdoba (351): en ESTE mensaje decí «5 kilos de dátiles a ${f(d.precio)}, ${f(d.precio + d.envioCordoba)} con envío a tu casa en Córdoba y lo pagás cuando te llega» y preguntá si es para Córdoba Capital con OPCIONES: Córdoba Capital | Otra ciudad.` : ""
  }`;
}
