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
  // 2/1/2027 (Manuel): «lista de precios para la reventa» recibía la de venta al público, más cara.
  if (/\b(reventa|revender|por mayor)\b/.test(t)) return false;
  return /\b(lista|listado|listita)\b.{0,25}\b(precio|producto|completa|mayorista)|\b(precios?|lista) de (los |las |sus )?(otros|otras|demas|todos|todo) |\b(otros|demas) productos\b|\b(precios? de (cada|todos?)|cada producto)\b|\bque (mas|otros|otras|otra cosa|productos)( [a-z]+){0,2} (tienen|tenes|venden|vendes|hay|ofrecen|trabajan)\b|\bcatalogo\b|\btodos (los|sus) (productos|precios)\b|\b(pasame|pasan|mandame|mandan|envia\w*|tenes|tienen)\b.{0,20}\b(la )?lista\b|\b(quiero|queria|necesito|pido)\b.{0,12}\b(la|una|tu|su) lista\b|\bprecios? por kilo\b/.test(t);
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

/**
 * Seguridad (5/12): /api/lista-precios es pública y cara (baja hasta 10 fotos, las pasa por sharp y arma la placa).
 * La CDN la guarda una hora, pero la clave de la CDN es la URL completa: con un v inventado o un parámetro extra cada
 * pedido salteaba la caché y corría la función entera. Solo se arma la URL que manda el bot (g y v del sello de esta
 * hora, la anterior o la siguiente); cualquier otra variante recibe una redirección barata a la de esta hora.
 * Devuelve null si la URL ya es la buena, o el path al que hay que redirigir.
 */
export function canonicaLista(params: URLSearchParams, ahoraMs = Date.now()): string | null {
  const g = params.get("g");
  if (!g || !(g in GRUPOS_LISTA)) return null; // el 404 lo decide la ruta
  const v = params.get("v") ?? "";
  const validos = [-1, 0, 1].map((d) => selloLista(ahoraMs + d * 3_600_000));
  const soloGyV = [...params.keys()].every((k) => k === "g" || k === "v") && params.getAll("g").length === 1 && params.getAll("v").length === 1;
  if (soloGyV && validos.includes(v)) return null;
  return `/api/lista-precios?g=${g}&v=${selloLista(ahoraMs)}`;
}

/** Lo que recibe quien pide la lista: las dos placas con foto y el botón al catálogo completo. */
export function planListaDePrecios(ahoraMs = Date.now()): Saliente[] {
  return [
    { tipo: "imagen", url: urlLista("frutos", ahoraMs), pie: `Lista de precios · ${GRUPOS_LISTA.frutos.titulo}` },
    { tipo: "imagen", url: urlLista("semillas", ahoraMs), pie: `Lista de precios · ${GRUPOS_LISTA.semillas.titulo}` },
    { tipo: "cta", cuerpo: "Esos son los más pedidos, con el precio de hoy. Todo lo demás (harinas, especias, legumbres, sin TACC), con su foto y su precio, está acá 👇", texto: "Ver todo el catálogo", url: `${urlSitio()}/catalogo` },
  ];
}

/**
 * 16/12 (Sebas R: «Solo frutos secos», «Almendra nuez avellana», «Castaña», «Nuez»… y a la quinta respuesta de
 * «¿cuánto te sumo?» escribió «Asesor»). Santiago: «tenemos que mostrar el producto, con imágenes, más que diciendo
 * lo sumo». Si pide una categoría, nombra dos o más productos, o sigue nombrando después de que ya le contestamos
 * uno suelto, primero va la lista con fotos y precios. null = que siga como siempre.
 */
export function listaPorVarios(dicho: string, familias: number, sueltasRecientes: number): GrupoLista | null {
  const t = sinAcento(dicho ?? "").replace(/\s+/g, " ").trim();
  if (!t || t.length > 120) return null;
  if (/\b(trio|kit|combo|caja|alacena|despensa)\b/.test(t)) return null;
  // Un pedido («quiero 2 kg de…», «sumame…», «dale») no es mirar precios: eso lo sigue el vendedor.
  if (/\d|\b(quiero|quisiera|queria|sumame|sumar|suma|agrega\w*|llevo|mandame|anotame|dejalo|pedido|dale|listo|gracias|si|no)\b/.test(t)) return null;
  const n = t.split(" ").length;
  const categoria = /\b(frutos? secos?|frutas? secas?|frutas? desecadas?|frutas? deshidratadas?)\b/.test(t);
  const catSemillas = /\b(semillas|cereales|granolas)\b/.test(t);
  const porCategoria = (categoria || catSemillas) && n <= 7;
  const porVarios = n <= 5 && (familias >= 2 || (sueltasRecientes >= 1 && familias >= 1));
  if (!porCategoria && !porVarios) return null;
  const nombraSemillas = /\b(semillas?|chia|lino|sesamo|quinoa|avena|granola|cereal(es)?)\b/.test(t);
  return nombraSemillas && !categoria ? "semillas" : "frutos";
}

/** La lista con fotos de un grupo y, abajo, cómo seguir: tocar lo que nombró o mirar las góndolas. */
export function planListaDeGrupo(g: GrupoLista, ahoraMs = Date.now()): Saliente {
  return { tipo: "imagen", url: urlLista(g, ahoraMs), pie: `Lista de precios · ${GRUPOS_LISTA[g].titulo}` };
}

/** Para el vendedor: ya salió la lista, que no repita precios y conteste lo demás. */
export const NOTA_LISTA_ENVIADA =
  "(LISTA DE PRECIOS YA ENVIADA: junto con tu respuesta le llegan dos imágenes con la lista de precios con foto (frutos secos y frutas; semillas, cereales y granolas) y el botón «Ver todo el catálogo». NO repitas precios ni listes productos. Contestá en una o dos líneas SOLO lo otro que preguntó (cómo se pide, envío, pago): se pide por acá diciendo qué quiere y cuánto, se lo llevamos a la casa y paga al recibir en Carlos Paz y Córdoba. Si no preguntó nada más, decí solo «Decime qué te gustó y te lo armo». No nombres combos, el Trío ni el Kit: la lista ya está en la imagen y mezclarlo confunde (Santiago, 14/12). Terminá preguntando de qué ciudad es con OPCIONES: Carlos Paz y zona | Córdoba Capital | Otra ciudad, salvo que ya lo sepas.)";
