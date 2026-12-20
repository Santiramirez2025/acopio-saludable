// 20/12 (Santiago: «la localidad tiene que salir de la dirección real; Río Ceballos no es Córdoba Capital», y «no
// dejar el envío en $0 si la dirección está fuera de la zona sin costo»). Puro.
import { zonaDeLugar } from "./envio-zona";
import { cargoVecinaPorLugar } from "./envios/vecinas";
import { ENVIO_CORDOBA_AL_RECIBIR } from "./cordoba-viaje";

const sinT = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// Las localidades de afuera de Córdoba Capital y de Carlos Paz que aparecen en las direcciones de los pedidos.
const LOCALIDADES: [RegExp, string][] = [
  [/\brio ceballos\b/, "Río Ceballos"],
  [/\bvilla allende\b/, "Villa Allende"],
  [/\bmendiolaza\b/, "Mendiolaza"],
  [/\bunquillo\b/, "Unquillo"],
  [/\bsaldan\b/, "Saldán"],
  [/\bla calera\b/, "La Calera"],
  [/\bmalague[nñ]o\b/, "Malagueño"],
  [/\bbialet( masse)?\b/, "Bialet Massé"],
  [/\btanti\b/, "Tanti"],
  [/\bcosquin\b/, "Cosquín"],
  [/\bsan antonio de arredondo\b|\barredondo\b/, "San Antonio de Arredondo"],
  [/\bmayu sumaj\b/, "Mayu Sumaj"],
  [/\bicho cruz\b/, "Icho Cruz"],
  [/\bcuesta blanca\b/, "Cuesta Blanca"],
  [/\bestancia vieja\b/, "Estancia Vieja"],
  [/\bsanta cruz del lago\b/, "Villa Santa Cruz del Lago"],
  [/\bsiquiman\b/, "Villa Parque Siquiman"],
  [/\bvalle hermoso\b/, "Valle Hermoso"],
  [/\bla falda\b/, "La Falda"],
  [/\balta gracia\b/, "Alta Gracia"],
];

/** La localidad que nombra la dirección, si es una de afuera de Capital y de Carlos Paz. null si no nombra ninguna. */
export function localidadDeDireccion(direccion: string | null | undefined): string | null {
  const t = sinT(direccion ?? "");
  if (!t) return null;
  // «San Antonio 450, Carlos Paz» es una calle de Carlos Paz.
  if (/\b(villa )?carlos paz\b|\bvcp\b/.test(t) && !/arredondo/.test(t)) return null;
  return LOCALIDADES.find(([re]) => re.test(t))?.[1] ?? null;
}

/**
 * El envío del pedido según la dirección que dio: la localidad nombrada manda sobre «Córdoba Capital» o «Villa Carlos
 * Paz» por defecto, y el costo nunca queda por debajo del de esa zona (Capital y alrededores $10.900; las vecinas de
 * Carlos Paz, lo suyo). Si la dirección no dice nada, el envío queda como estaba.
 */
export function envioSegunDireccion(envio: { costo: number | null; lugar: string } | null, direccion: string | null | undefined): { costo: number | null; lugar: string } | null {
  if (!direccion) return envio;
  const loc = localidadDeDireccion(direccion);
  const z = zonaDeLugar(direccion, null)?.tipo ?? (loc ? zonaDeLugar(loc, null)?.tipo : null) ?? null;
  const costo = envio?.costo ?? null;
  if (z === "capital") {
    const lugar = loc ?? (envio && zonaDeLugar(envio.lugar, null)?.tipo === "capital" ? envio.lugar : "Córdoba Capital");
    return { lugar, costo: Math.max(costo ?? 0, ENVIO_CORDOBA_AL_RECIBIR) };
  }
  const cargo = cargoVecinaPorLugar(loc ?? direccion);
  if (loc || cargo > 0) return { lugar: loc ?? envio?.lugar ?? "Villa Carlos Paz", costo: Math.max(costo ?? 0, cargo) };
  return envio;
}
