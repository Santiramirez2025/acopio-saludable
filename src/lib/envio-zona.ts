import { plazoZonaPropia } from "./salida-reparto";
// De qué zona de envío es lo que escribió la persona. Puro: se prueba sin base.

import { PROVINCIAS } from "./envios/geo";
import type { EnvioCotizado } from "./asistente-catalogo";
import { ENVIO_SIEMPRE, envioPropioPara, umbralZona, type ReglaMinimo } from "./minimo-zona";
import { pesos } from "./precios";
import { cargoVecinaPorLugar, envioVecina } from "./envios/vecinas";

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

// Donde llegamos con entrega propia sin cargo: los mismos lugares que dice datos_de_la_tienda.
const PROPIA = /\b(carlos paz|vcp|vc ?paz|v c paz|c ?paz|villa c paz|villa carlos paz|estancia vieja|santa cruz del lago|villa santa cruz del lago|villa parque siquiman|siquiman|villa del lago|playas de oro|san roque|bialet masse|cabalango|tanti|san antonio de arredondo|arredondo|mayu sumaj|icho cruz|cuesta blanca|tala huasi|villa rio icho cruz|el fantasio|fantasio|fantacio|la cuesta|las malvinas|sol y rio|costa azul|carlos paz sierras|los manantiales|colinas de carlos paz|villa dominguez|miradores del lago|altos de carlos paz|balcones de carlos paz|villa independencia|los eucaliptus|jose munoz|villa suiza|solares de las ensenadas|las ensenadas|villa carlos paz centro)\b/;
// Córdoba capital: la segunda zona de entrega propia, con precio.
const CAPITAL = /\b(cordoba capital|ciudad de cordoba|nueva cordoba|cerro de las rosas|general paz|alberdi|guemes|centro de cordoba|argüello|arguello|villa belgrano|alta cordoba|la calera|saldan|paseo rivera|rivera indarte|poeta lugones|urca|cofico|villa cabrera|marques de sobremonte|los boulevares|barrio jardin|barrio juniors|barrio yofre|cordoba zona (?:norte|sur)|zona (?:norte|sur) de cordoba|^cordoba$|malagueno|villa san nicolas|la arbolada|tierra alta|yocsina|favaloro|rene favaloro|altamira|yofre|villa aspacia|marcos sastre|los robles|talleres este|crisol|villa urquiza|parque milenica|valle escondido|villa el libertador|san vicente|ruta 20|villa allende|mendiolaza|unquillo|rio ceballos|quebrada de las rosas|los granados)\b/;

// 19/12 (Marcelo AS-00343 «colinas de Vélez Sarsfield», Gisela AS-00327 «B° Sarmiento», Ernesto «Pueyrredón»…): barrios
// de Córdoba Capital que no estaban y dejaban el pedido «A confirmar» y sin envío. Los que también son nombres de calle
// (Sarmiento, San Martín, Colón…) cuentan solo con «barrio» o «B°» adelante.
const BARRIOS_CBA = /\b(alto alberdi|villa alberdi|general bustos|gral\.? bustos|juniors|pueyrredon|ampliacion pueyrredon|observatorio|los platanos|parque velez sarsfield|colinas de velez sarsfield|velez sarsfield|jardin espinosa|ituzaingo|parque montecristo|montecristo|villa revol|patricios|yapeyu|residencial america|matienzo|villa azalais|villa rivera indarte|cabildo|ampliacion san pablo|santa isabel|ameghino|inaudi|villa adela|ferreyra|parque liceo|liceo|empalme|mariano fragueiro|los naranjos|alto verde|bajo palermo|villa paez|providencia|lourdes|kennedy|quintas de italia|ciudad universitaria|ipona|villa siburu|talleres oeste|talleres sur|crisol norte|crisol sur|smata|granja de funes|la carolina|los paraisos|villa warcalde|valle del cerro|villa centenario|rogelio martinez|villa 9 de julio|mirizzi|san fernando|jose ignacio diaz|alejandro centeno|lomas del chateau|chateau carreras|parque capital|parque chacabuco|cerveceros|altos de villa cabrera|altos de san martin|colinas del cerro|parque atlantica|los gigantes|villa argentina|nuevo poeta lugones|muller|maldonado|renacimiento|villa boedo|ayacucho|los olmos|san rafael|villa claret|villa eucaristica|guinazu|lamadrid|villa corina|autodromo|arguello norte|villa allende parque|parque futura|ampliacion residencial america|alta cordoba|valle escondido|los cielos)\b|\b(?:barrio|b°|bº|b\.)\s*(sarmiento|san martin|colon|maipu|las palmas|comercial|centro|jardin|bella vista|talleres|urquiza|paso de los andes|pueyrredon|general paz|san vicente|alberdi)\b/;

const AMBIGUOS = /\b(san fernando|ituzaingo|ayacucho|san rafael|empalme|yapeyu|ameghino|santa isabel|kennedy|cabildo|lourdes|lamadrid|maldonado|providencia|patricios|villa argentina|los olmos|pueyrredon|villa centenario|san martin|san vicente|alberdi|colon|maipu|sarmiento|urquiza|bella vista|las palmas)\b/;

const GRAN_CBA = /\b(la calera|saldan|villa allende|mendiolaza|malague[nñ]o|villa rivera indarte|el diquecito|unquillo|rio ceballos|salsipuedes|agua de oro|alta gracia|jesus maria|colonia caroya|despenaderos|anisacate)\b/;

export type Zona = { tipo: "propia" } | { tipo: "capital" } | { tipo: "correo"; provincia: string } | null;

/** Puro: de qué zona es lo que escribió. null si no se puede saber (hay que preguntar la provincia). */
export function zonaDeLugar(lugar: string, provincia?: string | null): Zona {
  const t = sinTildes(lugar);
  if (PROPIA.test(t)) return { tipo: "propia" };
  if (CAPITAL.test(t)) return { tipo: "capital" };
  // 2/1/2027 (María Teresa): «Vivo en Patricios oeste». Con el punto cardinal es el barrio de Córdoba y no Parque Patricios.
  if (/\bpatricios (oeste|este|norte)\b/.test(t)) return { tipo: "capital" };
  // 28/12 (Gloria, AS-00386, celular 11): «San Fernando» + «Carlos Casares 1945» se tomó como barrio de Córdoba y era San
  // Fernando, Buenos Aires: se le prometió pago al recibir y entró al reparto. Un barrio que también es ciudad de otra
  // provincia solo cuenta como Córdoba si el cliente nombra Córdoba; si no, queda sin zona y el bot pregunta la ciudad.
  const barrio = t.match(BARRIOS_CBA);
  if (barrio && !(AMBIGUOS.test(barrio[0]) && !/^(barrio|b°|bº|b\.)/.test(barrio[0]) && !/\b(cordoba|cba|capital)\b/.test(t))) return { tipo: "capital" };
  // 27/12 (Gladys, «¿llegan a Alta Gracia?»): Gran Córdoba va en el viaje de Córdoba con su envío ($10.000 a $20.000,
  // envioCordobaPara), no por Vía Cargo. Alta Gracia, Jesús María, Colonia Caroya, Despeñaderos, Anisacate y Salsipuedes faltaban.
  if (GRAN_CBA.test(t)) return { tipo: "capital" };
  const p = sinTildes(provincia ?? "");
  const porNombre = PROVINCIAS.find((x) => {
    const n = sinTildes(x.nombre);
    return (p && n === p) || t.includes(n) || (n === "ciudad autonoma de buenos aires" && /\b(caba|capital federal)\b/.test(t));
  });
  if (porNombre) return { tipo: "correo", provincia: porNombre.nombre };
  return null;
}

/**
 * El envío en la zona de reparto propio, según el subtotal: sin cargo desde el umbral de la zona; abajo,
 * el fijo configurado (si hay). Se recalcula cada vez que cambia el pedido, por eso vive aparte.
 */
export function envioZonaPropia(cfg: ReglaMinimo & { plazoEntregaPropia: string }, lugar: string, subtotal: number): EnvioCotizado {
  // Vecinas (16/11): fuera de Carlos Paz el reparto propio lleva un cargo por distancia, sin cargo recién desde el pedido grande.
  const cargo = cargoVecinaPorLugar(lugar);
  if (cargo > 0) {
    const costo = envioVecina(cargo, subtotal);
    return {
      lugar,
      costo: subtotal > 0 ? costo : cargo,
      propia: true,
      zonaPropia: true,
      alRecibir: true,
      detalle: `Envío a ${lugar}: ${pesos(cargo)} con cualquier pedido (queda fuera de la ciudad de Carlos Paz). Te lo llevamos nosotros en ${plazoZonaPropia(cfg.plazoEntregaPropia, Date.now())}.`,
    };
  }
  const fijo = envioPropioPara(cfg, subtotal);
  const umbral = umbralZona(cfg);
  // Sin subtotal (todavía no eligió nada) no se puede decir «no llega»: se da la regla entera.
  // El 5/11 a Deolinda, con una Despensa de $28.500, el bot le dijo $3.000 porque la herramienta recibía 0.
  if (fijo > 0 && ENVIO_SIEMPRE) {
    return { lugar, costo: fijo, propia: true, zonaPropia: true, alRecibir: true, detalle: `Envío a ${lugar}: ${pesos(fijo)} con cualquier pedido, y lo pagás al recibir. Te lo llevamos nosotros en ${plazoZonaPropia(cfg.plazoEntregaPropia, Date.now())}.` };
  }
  if (fijo > 0 && subtotal <= 0) {
    return {
      lugar,
      costo: fijo,
      propia: true,
      zonaPropia: true,
      alRecibir: true,
      sinCargoDesde: umbral,
      detalle: `Envío a ${lugar}: sin cargo desde ${pesos(umbral)}; abajo de eso, ${pesos(fijo)}. Te lo llevamos nosotros en ${plazoZonaPropia(cfg.plazoEntregaPropia, Date.now())}.`,
    };
  }
  if (fijo > 0) {
    return {
      lugar,
      costo: fijo,
      propia: true,
      zonaPropia: true,
      alRecibir: true,
      sinCargoDesde: umbral,
      detalle: `Envío a ${lugar}: ${pesos(fijo)} porque el pedido no llega a ${pesos(umbral)}; desde ${pesos(umbral)} va sin cargo. Te lo llevamos nosotros en ${plazoZonaPropia(cfg.plazoEntregaPropia, Date.now())}.`,
    };
  }
  return { lugar, costo: 0, propia: true, zonaPropia: true, alRecibir: true, detalle: `Envío a ${lugar}: sin cargo, te lo llevamos nosotros en ${plazoZonaPropia(cfg.plazoEntregaPropia, Date.now())}.` };
}

/**
 * Lo que se cobra de envío al crear un pedido del chat en la zona de reparto propio: el cargo de la vecina
 * (Icho Cruz $4.000, Tanti/Bialet $5.000) o, en Carlos Paz, la regla del umbral. Es el mismo número que el chat
 * le cotizó con envioZonaPropia. El 18/11 AS-127 (Icho Cruz, $28.000 al cliente) quedó en el panel en $24.000
 * «sin cargo», porque el pedido usaba solo el umbral de Carlos Paz.
 */
export function envioPedidoZonaPropia(cfg: ReglaMinimo, lugar: string, subtotal: number): number {
  const cargo = cargoVecinaPorLugar(lugar);
  return cargo > 0 ? envioVecina(cargo, subtotal) : envioPropioPara(cfg, subtotal);
}

/**
 * Fuera de la zona propia (Córdoba Capital, correo) rige la compra mínima general. El 12 y 13/11 el bot le dijo
 * «envío $15.000» a Luis (Urca) y a Graciela (Córdoba) sin el mínimo de $60.000, y el checkout después no los
 * dejaba pagar: Nico los rearmó a mano. Se dice en el mismo mensaje del costo, antes del checkout.
 */
export function conMinimoFueraDeZona(envio: EnvioCotizado, compraMinima: number, subtotal: number): EnvioCotizado {
  if (envio.zonaPropia || compraMinima <= 0) return envio;
  const falta = subtotal > 0 ? Math.max(0, compraMinima - subtotal) : compraMinima;
  if (subtotal > 0 && falta === 0) return { ...envio, compraMinima, faltaMinimo: 0 };
  const nota = subtotal > 0 ? ` Para envíos fuera de Carlos Paz y la zona la compra mínima es ${pesos(compraMinima)}: a este pedido le faltan ${pesos(falta)}.` : ` Para envíos fuera de Carlos Paz y la zona la compra mínima es ${pesos(compraMinima)}.`;
  return { ...envio, detalle: envio.detalle + nota, compraMinima, faltaMinimo: falta };
}

/** Lo que el bot recibe de costo_envio: el costo y, fuera de la zona, el mínimo con una propuesta para llegar. */
/**
 * 27/11 (Nico): a Cristina se le dijo «24 a 48 h hábiles» y a Gladis «3 a 9 días hábiles» por el mismo correo.
 * Un solo texto en todo el bot: las dos partes juntas (despacho + correo), nunca el despacho solo como si fuera la llegada.
 */
export const PLAZO_CORREO = " ENVÍO FUERA DE LA ZONA (15/12, Santiago, manda sobre todo lo demás): va por Vía Cargo y el envío lo abona el cliente al retirarlo. Nunca digas un monto de envío ni sumes el envío al total; el total es solo lo que compra, y eso se paga antes de despachar. Decí «Vía Cargo», no «correo». Plazo, siempre con las dos partes y en este orden: «sale en 24 a 48 h hábiles y el correo tarda <el plazo que dio cotizar_envio para esa provincia>»; si todavía no cotizaste, «y el correo tarda de 2 a 7 días hábiles según la provincia». Nunca digas «24 a 48 h» solo, como si fuera cuándo llega, ni sumes un total por tu cuenta. TURISTAS (27/12, Santiago): en verano mucha gente de otras provincias está de vacaciones en Carlos Paz o Córdoba y escribe desde el anuncio. En el PRIMER mensaje en que le decís Vía Cargo, sumá al final una sola línea: «Si estás de vacaciones por Carlos Paz o Córdoba, te lo llevamos a donde te alojás: $34.900 con envío y lo pagás cuando te llega.» Una sola vez por charla, nunca la repitas. Si contesta que está acá (hotel, cabaña, departamento o una dirección en Carlos Paz, Córdoba o la zona), deja de ser Vía Cargo: es entrega propia con pago al recibir, con el envío de esa zona; pedile la dirección del alojamiento y el nombre a quien entregarlo.";

export function instruccionCostoEnvio(envio: EnvioCotizado): string {
  if (envio.zonaPropia)
    return `${envio.detalle} Es zona de reparto propio: no hay compra mínima, no le hables de mínimo, de correo ni de sumar productos para llegar. Decíselo en una frase y, si ya eligió algo, decile que abajo le quedan los botones para pagar. No vuelvas a agregar el pedido: ya está guardado.`;
  const plazo = ` No le digas «sale hoy» ni «si pagás antes de las 11»: eso es solo para Carlos Paz y la zona.${PLAZO_CORREO}`;
  if (envio.faltaMinimo && envio.compraMinima)
    return `${envio.detalle} Decile en UN mensaje el costo del envío Y la compra mínima de ${pesos(envio.compraMinima)} (nunca el envío solo: sin el mínimo el checkout no lo deja pagar). Proponé UNA forma concreta de llegar con lo que ya eligió, sumando lo que más deja (nuez o mix con cajú; precios de buscar_productos de este turno), con el total, y preguntá si se lo armás así. No le digas que abajo están los botones para pagar todavía.${plazo}`;
  return `${envio.detalle} Decíselo en una frase y, si ya eligió algo, decile que abajo le quedan los botones para pagar. No vuelvas a agregar el pedido: ya está guardado.${plazo}`;
}

const CORREO_O_CAPITAL = /\bcorreo\b|\bpor correo\b/;
/** El texto habla de un envío fuera de la zona propia (Córdoba Capital o correo). Puro. */
export function hablaDeFueraDeZona(texto: string): boolean {
  const t = sinTildes(texto);
  return CAPITAL.test(t) || CORREO_O_CAPITAL.test(t) || /compra minima de \$ ?60/.test(t);
}
