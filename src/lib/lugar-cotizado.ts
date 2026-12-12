// El lugar que ya le cotizamos en un mensaje nuestro: «Envío a Tanti: $5.000» o «Envío a Córdoba Capital $10.900. …». Puro.
// 12/12 (AS-00277): el texto del viaje a Córdoba no lleva «:» después del lugar, y el viejo /Envío a ([^:]+):/ se
// comía todo hasta el «Total:» del resumen. La dirección y la ciudad del pedido quedaron
// «Córdoba Capital $10.900. Te lo llevamos el lunes 14/12 y lo pagás cuando te llega. Te dejo el resume…».
export function lugarCotizado(texto: string | null | undefined): string | null {
  const m = /Env[ií]o a ([^:\n$]+?)\s*(?::|\$\s?\d)/.exec(texto ?? "");
  const lugar = m?.[1].trim();
  return lugar ? lugar : null;
}
