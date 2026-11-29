// Qué combo ofrecer según lo que busca la persona.
//
// La estrategia de venta es combo primero: un combo resuelve la compra entera, llega solo a la
// compra mínima y tiene 5% de descuento. El modelo no tiene que adivinar cuál: el tema se
// detecta acá, con reglas fijas, y el vendedor recibe los combos ya ordenados.
//
// Puro (sin base): se prueba sin gastar nada.

import { pctTransferenciaCombo } from "./precio-fijo";

export type Tema = { id: string; nombre: string; patron: RegExp; slugs: string[] };

/** El orden importa: gana el primero que coincide. Sin TACC va antes que todo lo demás. */
export const TEMAS: Tema[] = [
  // De temporada: solo ofrece lo que esté vigente (el combo fuera de fecha no está disponible y se saltea).
  { id: "navidad", nombre: "Navidad y fin de año", patron: /\b(navid|pan dulce|panes dulces|fiestas|fin de ano|ano nuevo|nochebuena|noche buena|regalo|canasta|mesa dulce|turron|para las fiestas)/, slugs: ["pan-dulce-casero", "mesa-navidena", "regalo-navideno", "alacena-de-frutos-secos"] },
  { id: "sintacc-dulce", nombre: "sin TACC dulce", patron: /\b(alfajor|merienda|galletit|dulce)\w*\b.*\b(sin tacc|sin gluten|celiac)|\b(sin tacc|sin gluten|celiac)\w*\b.*\b(alfajor|merienda|galletit|dulce)/, slugs: ["merienda-sin-tacc", "alfajores-sin-tacc", "caja-sin-tacc-del-mes"] },
  { id: "sintacc", nombre: "sin TACC", patron: /\b(sin tacc|stacc|s\/tacc|sin gluten|celiac|libre de gluten)/, slugs: ["caja-sin-tacc-del-mes", "alacena-sin-tacc", "merienda-sin-tacc"] },
  { id: "gym", nombre: "gimnasio y proteína", patron: /\b(gym|gimnas|proteina|whey|creatina|entren|musculo|masa muscular|fitness|deport)/, slugs: ["arranque-gym", "despensa-del-gym"] },
  { id: "suplementos", nombre: "suplementos", patron: /\b(suplement|magnesio|colageno|vitamina|maca|omega|espirulina|moringa)/, slugs: ["duo-magnesio"] },
  // 12/11: el Trío (semillas, dátiles, pasas) va primero: es el que hay y el que empuja Santiago. El Desayuno 30 días
  // (granolas y miel) salía solo porque «Trío del desayuno» cae en «desayun», y a Olga se lo ofreció dos veces cuando pidió el Trío.
  { id: "desayuno", nombre: "desayuno", patron: /\b(desayun|granola|avena|chia|cereal|muesli|pasta de mani|mantequilla de mani)/, slugs: ["trio-del-desayuno", "trio-de-la-manana", "desayuno-30-dias"] },
  { id: "frutos-secos", nombre: "frutos secos y semillas", patron: /\b(fruto|frutos secos|almendra|nuez|nueces|mani|castana|pasa|pasas|datil|semilla|girasol|zapallo|mix)/, slugs: ["trio-de-frutos-secos", "despensa-4-kilos", "alacena-de-frutos-secos"] },
  { id: "especias", nombre: "especias", patron: /\b(especia|condimento|oregano|pimenton|comino|curry|curcuma|especiero)/, slugs: ["especiero-completo"] },
  { id: "reposteria", nombre: "repostería", patron: /\b(reposter|harina|premezcla|bizcochuelo|torta|budin|cacao|azucar mascabo)/, slugs: ["reposteria-casera"] },
  { id: "picada", nombre: "picada y snacks", patron: /\b(picada|snack|aperitivo|copetin|para picar)/, slugs: ["picada-y-snacks"] },
  { id: "legumbres", nombre: "legumbres y guisos", patron: /\b(legumbre|lenteja|garbanzo|poroto|arroz|guiso|arveja|quinoa)/, slugs: ["guisos-y-legumbres"] },
];

/** El combo de entrada: el único que llega al mínimo sin pasar de $40.000. Es la red cuando el resto parece caro. */
export const COMBO_ENTRADA = "despensa-4-kilos";
/** Si la Despensa no está (sin almendra, 11/11), la red es el Trío del desayuno: 3 kilos a $21.500. En orden de preferencia. */
// 12/11 (Santiago): el que vende es el 3 kg con mix de frutos secos: va primero.
export const COMBOS_ENTRADA = ["trio-de-frutos-secos", "trio-de-la-manana", COMBO_ENTRADA, "trio-del-desayuno"]; // 29/11: vuelve primero el Trío con dátiles

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function temaDe(texto: string): Tema | null {
  const t = sinTildes(texto);
  return TEMAS.find((x) => x.patron.test(t)) ?? null;
}

/** Igual que totales() de pedidos.ts: el total se redondea a $100 para abajo, así el argumento dice lo que se cobra. */
export function totalTransferencia(precio: number, pct: number): number {
  const exacto = precio * (1 - pct / 100);
  return exacto >= 1000 ? Math.floor(Math.round(exacto * 100) / 10000) * 100 : exacto;
}

/**
 * El número que convence de un combo. «Ahorrás $1.856» no mueve a nadie en una compra de $35.000;
 * sí mueven el precio por kilo (si todo se vende por peso) y el precio por transferencia.
 */
export function argumentoCombo(
  c: { slug?: string; precio: number; items: { cantidad: number; producto: { contenido: number | null; unidad: string | null } }[] },
  descuentoTransferenciaPct: number,
  pesos: (n: number) => string,
): { porKilo: string | null; transferencia: string | null; corto: string } {
  let gramos = 0;
  let todoPorPeso = c.items.length > 0;
  for (const { cantidad, producto } of c.items) {
    const u = (producto.unidad ?? "").toLowerCase();
    if (!producto.contenido || !(u === "g" || u === "kg")) {
      todoPorPeso = false;
      break;
    }
    gramos += producto.contenido * (u === "kg" ? 1000 : 1) * cantidad;
  }
  const porKilo = todoPorPeso && gramos >= 1000 ? `${pesos(Math.round(c.precio / (gramos / 1000)))} el kilo` : null;
  const pctT = pctTransferenciaCombo(c.slug, descuentoTransferenciaPct);
  const transferencia = pctT > 0 ? `${pesos(totalTransferencia(c.precio, pctT))} por transferencia` : null;
  return { porKilo, transferencia, corto: porKilo ?? transferencia ?? "" };
}
