// Lista de precios con foto de cada producto, para WhatsApp (Santiago, 4/12, por Fernando: pidió «lista de precios de
// los otros productos» y le llegaron dos precios en texto: «la lista no sea solo letras, que cada producto tenga una
// imagen»). Son dos placas (frutos secos y frutas; semillas, cereales y granolas) con los más pedidos de cada grupo,
// foto, presentación y precio de hoy, y el botón al catálogo completo, donde está todo con su foto.
//
// Acá va lo puro (qué grupos, cuándo se manda, qué se muestra). La imagen la arma /api/lista-precios.

import { SIN_STOCK_HOY } from "./stock-dia";
import { urlSitio } from "./sitio";
import type { Saliente } from "./whatsapp-interactivo";

export const GRUPOS_LISTA = {
  frutos: { titulo: "Frutos secos y frutas", categorias: ["Frutos secos y mix", "Frutas desecadas"] },
  semillas: { titulo: "Semillas, cereales y granolas", categorias: ["Semillas y granos", "Cereales y granolas"] },
} as const;
export type GrupoLista = keyof typeof GRUPOS_LISTA;
export const POR_PLACA = 10;

const sinAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * ¿Pide la lista de precios o qué más hay? «lista de precios», «precios de los otros productos», «qué más tienen»,
 * «catálogo», «todos los productos». No es la pregunta por un producto («precio de las almendras»).
 */
export function pideListaDePrecios(texto: string): boolean {
  const t = sinAcento(texto ?? "");
  if (t.length > 300) return false;
  return /\b(lista|listado|listita)\b.{0,25}\b(precio|producto|completa|mayorista)|\b(precios?|lista) de (los |las |sus )?(otros|otras|demas|todos|todo) |\b(otros|demas) productos\b|\bque (mas|otros|otras|otra cosa|productos) (tienen|tenes|venden|vendes|hay|ofrecen|trabajan)\b|\bcatalogo\b|\btodos (los|sus) (productos|precios)\b|\b(pasame|pasan|mandame|mandan|envia\w*|tenes|tienen)\b.{0,20}\b(la )?lista\b|\b(quiero|queria|necesito|pido)\b.{0,12}\b(la|una|tu|su) lista\b|\bprecios? por kilo\b/.test(t);
}

type Fila = { codigo: string; producto: string; presentacion: string; precio: number; fotoUrl: string | null; encargo?: boolean };

/** Los que van a la placa: con foto, en stock hoy, sin repetir el mismo producto en otra presentación. */
export function elegirParaLista<T extends Fila>(filas: T[], tope = POR_PLACA): T[] {
  const faltan = SIN_STOCK_HOY.map((s) => sinAcento(s.etiqueta).replace(/e?s$/, ""));
  const vistos = new Set<string>();
  const sale: T[] = [];
  for (const f of filas) {
    if (!f.fotoUrl || f.encargo || f.precio <= 0) continue;
    const n = sinAcento(f.producto);
    if (faltan.some((x) => x.length >= 3 && n.includes(x))) continue;
    const clave = n.replace(/\b(x|de)?\s*\d+([.,]\d+)?\s*(kg|g|gr|grs|kilo|kilos)\b/g, "").replace(/[^a-z ]/g, "").trim().split(/\s+/).slice(0, 3).join(" ");
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    sale.push(f);
    if (sale.length >= tope) break;
  }
  return sale;
}

/** Cambia cada hora: WhatsApp y la CDN guardan la imagen, y los precios cambian poco pero cambian. */
export const selloLista = (ahoraMs = Date.now()) => Math.floor(ahoraMs / 3_600_000).toString(36);

export const urlLista = (g: GrupoLista, ahoraMs = Date.now()) => `${urlSitio()}/api/lista-precios?g=${g}&v=${selloLista(ahoraMs)}`;

/** Lo que recibe quien pide la lista: las dos placas con foto y el botón al catálogo completo. */
export function planListaDePrecios(ahoraMs = Date.now()): Saliente[] {
  return [
    { tipo: "imagen", url: urlLista("frutos", ahoraMs), pie: `Lista de precios · ${GRUPOS_LISTA.frutos.titulo}` },
    { tipo: "imagen", url: urlLista("semillas", ahoraMs), pie: `Lista de precios · ${GRUPOS_LISTA.semillas.titulo}` },
    { tipo: "cta", cuerpo: "Esos son los más pedidos, con el precio de hoy. Todo lo demás (harinas, especias, legumbres, sin TACC), con su foto y su precio, está acá 👇", texto: "Ver todo el catálogo", url: `${urlSitio()}/catalogo` },
  ];
}

/** Para el vendedor: ya salió la lista, que no repita precios y conteste lo demás. */
export const NOTA_LISTA_ENVIADA =
  "(LISTA DE PRECIOS YA ENVIADA: junto con tu respuesta le llegan dos imágenes con la lista de precios con foto (frutos secos y frutas; semillas, cereales y granolas) y el botón «Ver todo el catálogo». NO repitas precios ni listes productos. Contestá en una o dos líneas SOLO lo otro que preguntó (cómo se pide, envío, pago): se pide por acá diciendo qué quiere y cuánto, se lo llevamos a la casa y paga al recibir en Carlos Paz y Córdoba. Si no preguntó nada más, decí solo «Decime qué te gustó y te lo armo». Terminá preguntando de qué ciudad es con OPCIONES: Carlos Paz y zona | Córdoba Capital | Otra ciudad, salvo que ya lo sepas.)";
