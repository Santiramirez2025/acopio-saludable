// 1/1/2027: las ciudades que la gente escribió y el bot no reconoció (diciembre de 2026), más las más pobladas del país.
// Se miran después de Córdoba y Carlos Paz: un barrio cordobés con el mismo nombre gana. Solo para saber de dónde es;
// no se usa para direcciones (hay calles «San Isidro», «Luján», «Azul»). Puro.
const CIUDADES: [RegExp, string][] = [
  [/\b(san isidro|vicente lopez|olivos|san miguel del monte|jose c paz|moreno|lomas de zamora|banfield|temperley|avellaneda|berazategui|florencio varela|ezeiza|monte grande|esteban echeverria|canning|la matanza|san justo|ramos mejia|(isidro |san )?casanova|laferrere|gonzalez catan|hurlingh?a[mn]|castelar|haedo|caseros|tres de febrero|escobar|campana|zarate|lujan|berisso|ensenada|tandil|azul|olavarria|necochea|tres arroyos|bahia blanca|pergamino|junin|chivilcoy|san nicolas|pinamar|(?<!carlos paz )villa gesell|miramar|balcarce|(?<!villa )dolores|chascomus|sa+v?a?vedra|caballito|palermo|villa madero|santos lugares|villa ballester|bernal|wilde|adrogue|burzaco|longchamps|glew|(?<!villa )general belgrano|ituzaingo|zona (norte|sur|oeste) (de )?(buenos aires|bs ?as|gba))\b/, "Buenos Aires"],
  [/\b(sante fe|venado tuerto|reconquista|santo tome|casilda|villa constitucion|sunchales|canada de gomez|firmat|rufino|ceres)\b/, "Santa Fe"],
  [/\b(gualeguaychu|gualeguay|concepcion del uruguay|nogoya|chajari|villaguay|federacion|villa elisa)\b/, "Entre Ríos"],
  [/\b(lujan de cuyo|guaymallen|tunuyan|alvear mendoza|uspallata)\b/, "Mendoza"],
  [/\b(oran|tartagal|mosconi|cafayate|metan|rosario de la frontera)\b/, "Salta"],
  [/\b(perico|palpala|san pedro de jujuy|humahuaca|tilcara|palma sola)\b/, "Jujuy"],
  [/\b(chamical|aimogasta|olta|chepes|villa union)\b/, "La Rioja"],
  [/\b(tinogasta|andalgala|recreo)\b/, "Catamarca"],
  [/\b(yerba buena|tafi viejo|famailla|aguilares)\b/, "Tucumán"],
  [/\b(s(an)?t?go del estero|la banda|termas de rio hondo|anatuya|frias)\b/, "Santiago del Estero"],
  [/\b(saenz pena|villa angela|charata|tres isletas|castelli)\b/, "Chaco"],
  [/\b(goya|curuzu cuatia|paso de los libres|ituzaingo corrientes)\b/, "Corrientes"],
  [/\b(obera|eldorado|(puerto )?iguazu|apostoles)\b/, "Misiones"],
  [/\b(general pico|toay)\b/, "La Pampa"],
  [/\b(junin de los andes|chos malal|rincon de los sauces|senillosa)\b/, "Neuquén"],
  [/\b(villa regina|allen|cinco saltos|el bolson|san antonio oeste|las grutas)\b/, "Río Negro"],
  [/\b(rawson|rada tilly|puerto piramides)\b/, "Chubut"],
  [/\b(caleta olivia|pico truncado|el chalten)\b/, "Santa Cruz"],
  [/\b(caucete|pocito)\b/, "San Juan"],
];
/** Junín de los Andes antes que Junín; Luján de Cuyo antes que Luján: gana el nombre más largo. */
export function ciudadDeAfuera(t: string): string | null {
  let mejor: { largo: number; provincia: string } | null = null;
  for (const [re, provincia] of CIUDADES) {
    const m = t.match(re);
    if (m && (!mejor || m[0].length > mejor.largo)) mejor = { largo: m[0].length, provincia };
  }
  return mejor?.provincia ?? null;
}

/** El código postal que escribió, si lo nombra como tal o si el mensaje es solo eso. */
export function cpEscrito(texto: string): number | null {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const m = t.match(/(?:\bc\.?\s?\/?\s?p\.?|\bcod(?:igo)?\.? ?postal)\D{0,12}(\d{4})\b/) ?? t.match(/\b(\d{4})\b\s*(?:de |es (?:el |mi )?)?\bcod(?:igo)?\.? ?postal/) ?? t.match(/^\s*[a-z]?(\d{4})(?:[a-z]{3})?\s*[.!]?\s*$/);
  const n = m ? Number(m[1]) : 0;
  return n >= 1000 && n <= 9499 ? n : null;
}

// Rangos gruesos: alcanzan para saber la provincia que cobra el Correo. Donde se mezclan dos, no se contesta.
const RANGOS: [number, number, string][] = [
  [1000, 1999, "Buenos Aires"], [2000, 2399, "Santa Fe"], [2700, 2760, "Buenos Aires"], [2800, 2817, "Buenos Aires"], [2820, 2854, "Entre Ríos"], [2900, 2949, "Buenos Aires"],
  [3000, 3099, "Santa Fe"], [3100, 3299, "Entre Ríos"], [3300, 3399, "Misiones"], [3400, 3499, "Corrientes"], [3500, 3540, "Chaco"], [3560, 3589, "Santa Fe"], [3600, 3639, "Formosa"], [3700, 3749, "Chaco"],
  [4000, 4178, "Tucumán"], [4200, 4399, "Santiago del Estero"], [4400, 4499, "Salta"], [4600, 4659, "Jujuy"], [4700, 4799, "Catamarca"],
  [5300, 5399, "La Rioja"], [5400, 5499, "San Juan"], [5500, 5699, "Mendoza"], [5700, 5799, "San Luis"], [5800, 5999, "Córdoba"],
  [6300, 6399, "La Pampa"], [6500, 6799, "Buenos Aires"], [7000, 8199, "Buenos Aires"], [8300, 8323, "Neuquén"], [8324, 8336, "Río Negro"], [8340, 8379, "Neuquén"], [8400, 8499, "Río Negro"], [8500, 8539, "Río Negro"],
  [9000, 9229, "Chubut"], [9300, 9409, "Santa Cruz"], [9410, 9429, "Tierra del Fuego"],
];
export const provinciaDeCp = (cp: number): string | null => RANGOS.find(([a, b]) => cp >= a && cp <= b)?.[2] ?? null;
