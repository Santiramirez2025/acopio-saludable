// Mensajes interactivos de WhatsApp: botones, listas y botón con link.
//
// Puro a propósito (sin base ni red): arma lo que se manda y se prueba sin gastar nada.
//
// Por qué botones y no links: la gente desconfía de un link suelto que le manda un número
// que no conoce. El link aparece recién cuando la persona eligió pagar, y va dentro de un botón «Pagar».
//
// REGLA DE SANTIAGO (5/11): el vendedor conversa como una persona; los botones aparecen SOLO para cerrar la
// venta (lo quiero, la zona del envío, cómo paga). Una pregunta para conocer al cliente («¿para tu casa o
// para un negocio?») va en texto, sin botones: con botones en cada mensaje la charla parecía un menú.

import { anuncioDeMixes, cobraAntes, pideTrioDeMixes } from "./trio-mixes";
import { imagenPresupuesto, renglonDeHoy } from "./presupuesto-firma";
import { traeFaltante } from "./galeria";
import { faltaHoy } from "./stock-dia";
import { esNombreDePila } from "./nombres-comunes";
import { claves, palabrasDeRespaldo } from "./lista-palabras";
import { lugarCotizado } from "./lugar-cotizado";
import { PAGO_AL_RECIBIR } from "./politica";
import { pesos } from "./precios";
import { precioEnChat } from "./precio-chat";
import { urlSitio } from "./sitio";
import { textoEnEspera } from "./recompra-reglas";
import type { EnvioCotizado, Ficha, Respuesta } from "./asistente-catalogo";

export type Boton = { id: string; titulo: string };
export type Fila = { id: string; titulo: string; descripcion?: string };

export type Saliente =
  | { tipo: "texto"; texto: string }
  | { tipo: "imagen"; url: string; pie?: string }
  | { tipo: "video"; url: string; pie?: string }
  | { tipo: "botones"; cuerpo: string; botones: Boton[]; pie?: string; /** Imagen arriba del mensaje (16/12: el recibo en el gracias). */ imagen?: string }
  | { tipo: "lista"; cuerpo: string; boton: string; secciones: { titulo: string; filas: Fila[] }[] }
  | { tipo: "cta"; cuerpo: string; texto: string; url: string; pie?: string }
  /** Pide la ubicación con el botón de WhatsApp «Enviar ubicación» (12/12, súper): un toque en vez de escribir la dirección. */
  | { tipo: "ubicacion"; cuerpo: string };

// Los topes de Meta. Pasarse de uno hace que rechace el mensaje entero.
const TOPE = { cuerpo: 1024, boton: 20, filaTitulo: 24, filaDesc: 72, id: 200, pie: 60, seccion: 24 };

export const corte = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`);

// Prefijos de los ids: cuando la persona toca, el webhook trae el id y de ahí se sabe qué hacer.
export const ID = {
  quiero: "quiero|", // quiero|p|<codigo> o quiero|c|<slug>
  pagar: "pagar|", // pagar|<camino del carrito>
  transferencia: "transf|", // transf|<camino>~<costo envío>~<lugar>
  recibir: "recibir|", // recibir|<camino>~<costo envío>~<lugar>: paga cuando le llega (entrega propia)
  opcion: "op|", // op|<texto>: se atiende como si lo hubiera escrito
  trae: "trae|", // trae|<slug>: qué trae el combo, sin pasar por el modelo
  zona: "zona|", // zona|<lugar>: dónde vive, para cotizar el envío del pedido guardado
} as const;

/** De qué es una ficha, leyendo su link: producto o combo, y su código o slug. */
export function claseDeFicha(f: Ficha): { clase: "p" | "c"; id: string } | null {
  const m = f.href.match(/^\/(producto|combos)\/([^/?#]+)/);
  if (!m) return null;
  return { clase: m[1] === "combos" ? "c" : "p", id: decodeURIComponent(m[2]) };
}

/** Qué tocó la persona, a partir del id del botón o de la fila. */
export type Toque =
  | { tipo: "quiero"; clase: "producto" | "combo"; id: string }
  | { tipo: "pagar"; camino: string }
  | { tipo: "transferencia"; camino: string; envio: { costo: number | null; lugar: string } | null }
  | { tipo: "recibir"; camino: string; envio: { costo: number | null; lugar: string } | null }
  | { tipo: "opcion" }
  | { tipo: "trae"; slug: string }
  | { tipo: "zona"; lugar: string }
  | null;

export function leerToque(id: string | null | undefined): Toque {
  if (!id) return null;
  if (id.startsWith(ID.quiero)) {
    const [, c, ...resto] = id.split("|");
    const codigo = resto.join("|");
    if (!codigo || (c !== "p" && c !== "c")) return null;
    return { tipo: "quiero", clase: c === "c" ? "combo" : "producto", id: codigo };
  }
  if (id.startsWith(ID.pagar)) return { tipo: "pagar", camino: id.slice(ID.pagar.length) };
  if (id.startsWith(ID.transferencia)) return { tipo: "transferencia", ...conEnvio(id.slice(ID.transferencia.length)) };
  if (id.startsWith(ID.recibir)) return { tipo: "recibir", ...conEnvio(id.slice(ID.recibir.length)) };
  if (id.startsWith(ID.opcion)) return { tipo: "opcion" };
  if (id.startsWith(ID.zona)) return id.length > ID.zona.length ? { tipo: "zona", lugar: id.slice(ID.zona.length) } : null;
  if (id.startsWith(ID.trae)) return id.length > ID.trae.length ? { tipo: "trae", slug: id.slice(ID.trae.length) } : null;
  return null;
}

/** «/carrito?p=c-x*1~0~Carlos Paz» → camino y envío. Sin «~» (botones viejos), sin envío. */
export function conEnvio(resto: string): { camino: string; envio: { costo: number | null; lugar: string } | null } {
  const [camino, costo, ...lugar] = resto.split("~");
  if (costo === undefined) return { camino, envio: null };
  const n = Number(costo);
  return { camino, envio: { costo: costo === "" || !Number.isFinite(n) ? null : n, lugar: lugar.join("~") } };
}

/** «Sí, separala», «Lo quiero», «Sí, dejalo listo», «Transferencia»: una respuesta que cierra la venta. */
export const esOpcionDeCierre = (o: string) =>
  /^s[ií]\b|^s[ií],|\bsepar|\bquiero\b|\bllev|\bdejalo\b|\bdale\b|\bconfirm|\bpag|\btransfer|\bmercado pago\b|\bagend|\blisto\b/i.test(o.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/** La pregunta con que termina el mensaje pide cerrar (separar, llevar, pagar, agendar), no conocer al cliente. */
export function esPreguntaDeCierre(texto: string, opciones: string[]): boolean {
  const ultima = texto.trim().split(/(?<=[.!?])\s+/).at(-1) ?? "";
  const t = ultima.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\b(te (la|lo|los|las) (separ|dej|arm|llev|mand)|lo (quer|llev)|la (quer|llev)|lo confirm|la confirm|te lo (dej|arm|llev|mand)|lo agend|la agend|lo cerr|como (prefer[ií]s|quer[ée]s) pagar|te paso (los datos|el link)|lo pag|la pag|te (la|lo) mando|te lo reservo|la reservo|lo reservo)/.test(t)) return true;
  // La zona es un dato que hace falta para cotizar el envío y cerrar: esos botones se quedan (experimento B).
  if (opciones.length >= 2 && opciones.every((o) => /carlos paz|c[oó]rdoba|otra ciudad|otra localidad/i.test(o))) return true;
  return opciones.some(esOpcionDeCierre) && !/\b(para tu casa|para un negocio|que (busc|cons|prefer)|cual te|de que (barrio|ciudad|zona)|donde)/.test(t);
}

const botonesDeOpciones = (opciones: string[]): Boton[] =>
  opciones.slice(0, 3).map((o) => ({ id: corte(`${ID.opcion}${o}`, TOPE.id), titulo: corte(o, TOPE.boton) }));

/** La última pregunta pide la ciudad o la zona («¿Es para Córdoba Capital?», «¿De qué ciudad sos?»). */
export function preguntaLaCiudad(texto: string): boolean {
  const ultima = texto.trim().split(/(?<=[.!?])\s+/).at(-1) ?? "";
  const t = ultima.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!/\?\s*$/.test(t)) return false;
  return /\b(de que (barrio|ciudad|zona|lugar|localidad|provincia)|es para (cordoba|carlos paz)|sos de (cordoba|carlos paz|aca|la zona)|de donde (sos|es)|donde (vivis|estas)|en que (ciudad|zona|barrio)|a donde te lo)\b/.test(t);
}

/**
 * Los botones de la tarjeta de un combo. 14/12 (revisión de 300 chats: Eva, Vivi, Nidia, Marcos, Rossana y unos 20 más):
 * el texto terminaba en «¿Es para Córdoba Capital?» o «¿De qué ciudad sos?» y abajo había un solo botón, «Lo quiero 🛒»,
 * que no contesta eso. Si la pregunta es la ciudad, van los botones de la ciudad; si es otra pregunta con opciones, sus
 * opciones; si pide cerrar o no pregunta nada, «Lo quiero».
 */
export function botonesDeTarjeta(texto: string, opciones: string[] | undefined, quiero: Boton): Boton[] {
  if (preguntaLaCiudad(texto)) {
    return [
      { id: `${ID.opcion}Es para Carlos Paz y zona`, titulo: "Carlos Paz y zona" },
      { id: `${ID.opcion}Es para Córdoba Capital`, titulo: "Córdoba Capital" },
      { id: `${ID.opcion}Es para otra ciudad`, titulo: "Otra ciudad" },
    ];
  }
  const ops = opciones ?? [];
  if (/\?\s*$/.test(texto) && ops.length && !esPreguntaDeCierre(texto, ops)) return botonesDeOpciones(ops);
  return [quiero];
}

/** La pregunta final pide algo que se escribe (dirección, nombre): ahí los botones estorban. */
export function pideDatoEscrito(texto: string): boolean {
  const ultima = texto.trim().split(/(?<=[.!?])\s+/).at(-1) ?? "";
  const t = ultima.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /\b(calle|direccion|domicilio|nombre y apellido|a nombre de|como te llamas|tu nombre|codigo postal|que horario|a que hora)\b/.test(t);
}

/** El pedido armado: qué lleva, cuánto suma y cómo quiere pagar. */
export type PedidoArmado = {
  camino: string;
  renglones: string[];
  total: string;
  conTransferencia: string | null;
  falta: string | null;
  /** Envío ya cotizado para su zona. Sin esto todavía no se muestran los botones de pago. */
  envio?: (EnvioCotizado & { totalConEnvio: string | null; transferenciaConEnvio: string | null }) | null;
  /** Lo que se sacó porque no lo aseguramos (recompra-reglas: sinLoEnEspera). Con esto el texto lo explica. */
  quitados?: string[];
};

/**
 * Traduce la respuesta del vendedor a lo que se manda por WhatsApp.
 *
 * - Pedido armado → resumen y los botones de pago: Mercado Pago y Transferencia.
 * - Un combo → la foto y el texto con un solo botón: «Lo quiero».
 * - Pregunta de cierre con opciones → hasta tres botones. Cualquier otra pregunta → texto.
 * - Nada de eso → texto.
 */
export function planWhatsapp(r: Respuesta, pedido: PedidoArmado | null): Saliente[] {
  // Se cambió el pedido por algo que no aseguramos: lo dice el servidor, no el modelo, y sin las fotos de lo que salió.
  if (pedido?.quitados?.length) r = { texto: textoEnEspera(pedido.quitados) };
  // Pidió fotos: van primero, cada una con nombre y precio al pie, y después el texto con sus botones.
  if (r.fotos?.length) {
    const fotos: Saliente[] = r.fotos.slice(0, 4).map((f) => ({ tipo: /\.mp4($|\?)/i.test(f.url) ? "video" : "imagen", url: f.url, pie: corte(f.pie, TOPE.cuerpo) }));
    return [...fotos, ...planWhatsapp({ ...r, fotos: undefined }, pedido)];
  }
  const texto = r.texto.trim();
  const aviso = r.aviso ? `\n\n${r.aviso}` : "";

  if (pedido) {
    // 11/12 (Kiki, Malagueño): sin dátiles, el resumen decía «Trío · mix con cajú, dátiles y pasas». Nombre de hoy, como en la imagen.
    // 21/12 (Pecas, Córdoba): sin el envío cotizado el resumen decía «Total: $ 24.000» y en la puerta son $34.900.
    // Sin envío, el total dice que falta sumarlo: el precio del chat tiene que ser el de la puerta.
    const lineas = [texto, "", ...pedido.renglones.map((l) => `• ${renglonDeHoy(l)}`), `Total: ${pedido.total}${pedido.envio ? "" : " + envío"}`];
    if (pedido.conTransferencia) lineas.push(`Pagando antes por transferencia: ${pedido.conTransferencia}`);
    if (pedido.falta) {
      lineas.push(`Te faltan ${pedido.falta} para la compra mínima.`);
      return [{ tipo: "texto", texto: corte(lineas.join("\n"), 4000) }];
    }
    // Primero la zona: sin saber cuánto sale el envío, la gente no paga (pasó: dijeron «lo quiero» y se frenaron).
    if (!pedido.envio) {
      // 17/11 (Santiago: «sin molestar con tanto texto»): con un solo producto el texto ya lo nombra con su precio,
      // así que no se repite el resumen; y si el texto ya pregunta la ciudad, no se pregunta dos veces.
      if (pedido.renglones.length === 1 && /\$\s?\d/.test(texto)) lineas.splice(1);
      // 22/11: solo si el texto no termina en pregunta. Nora ya había dado «Morandini 271» y le llegó
      // «¿Te lo dejo listo?» + «¿De qué barrio o ciudad sos?»: dos preguntas, una ya contestada.
      if (!/\?/.test(texto)) lineas.push("", "¿De qué barrio o ciudad sos? Así te digo el envío.");
      // 22/11 (Enrique, «Vivo en Carlos Paz»): si el texto ya pide calle y número, los botones de zona sobran.
      if (/calle y n[uú]mero/i.test(texto)) return [{ tipo: "texto", texto: corte(lineas.join("\n"), 4000) }];
      return [
        {
          tipo: "botones",
          cuerpo: corte(lineas.join("\n"), TOPE.cuerpo),
          botones: [
            { id: `${ID.zona}Carlos Paz`, titulo: "Carlos Paz y zona" },
            { id: `${ID.zona}Córdoba Capital`, titulo: "Córdoba Capital" },
            { id: `${ID.opcion}Otra ciudad`, titulo: "Otra ciudad" },
          ],
        },
      ];
    }
    // Con el envío ya cotizado, el «por transferencia» de arriba se reemplaza por el que lo incluye.
    const iTransf = lineas.findIndex((l) => l.startsWith("Pagando antes por transferencia"));
    if (iTransf >= 0) lineas.splice(iTransf, 1);
    lineas.push(
      pedido.envio.costo === 0
        ? `Envío: sin cargo`
        : pedido.envio.costo === null
          ? "Envío: se calcula con tu código postal"
          : `Envío: ${pesos(pedido.envio.costo)}${pedido.envio.sinCargoDesde ? ` (sin cargo desde ${pesos(pedido.envio.sinCargoDesde)})` : ""}`,
    );
    if (pedido.envio.totalConEnvio) lineas.push(`Total con envío: ${pedido.envio.totalConEnvio}`);
    // 30/11 (Santiago): con el envío cotizado, el presupuesto sale también en imagen (marca, fecha, entrega y pago).
    const foto = imagenPresupuesto(pedido);
    // 20/12 (Santiago: «no mandar 3 mensajes seguidos después del presupuesto; uno solo y esperar respuesta»; Norma
    // Reynoso recibió el texto partido en dos y la foto aparte): la foto del presupuesto lleva el texto como epígrafe.
    const conFoto = (xs: Saliente[]): Saliente[] => {
      if (!foto) return xs;
      const t = xs.length === 1 && xs[0].tipo === "texto" ? xs[0].texto : null;
      return t !== null && t.length <= 1000 ? [{ ...foto, pie: t }] : [foto, ...xs];
    };
    // 25/11 (política «confianza primero», 21/11: en la zona no se le pide a nadie que pague antes). A Ricardo
    // (Carlos Paz) le llegó «Pagando antes por transferencia: $48.500» y «(8% menos)»; contestó «Contado» y el bot
    // le insistió con transferir ya. En la zona del reparto el resumen ofrece pagar al recibir y nada de pagar antes.
    // 18/12 (revisión): Córdoba Capital y alrededores (entrega propia con cargo) también se paga al recibir. Antes les
    // salía «Te lo dejo armado en la web: elegís Mercado Pago o transferencia (8% menos)» debajo de «lo pagás cuando te llega».
    const zonaAlRecibir = Boolean(pedido.envio.alRecibir) || Boolean(pedido.envio.propia && (pedido.envio.costo ?? 0) > 0);
    // 18/12 (Santiago): con el Trío de Mixes no se ofrece pagar al recibir: al confirmar van los datos para pagar.
    if (cobraAntes(pedido.camino)) {
      lineas.push("", "Pasame calle y número y te lo dejo listo: para confirmarlo te paso los datos para pagar por transferencia o Mercado Pago.");
      return conFoto([{ tipo: "texto", texto: corte(lineas.join("\n"), 4000) }]);
    }
    if (zonaAlRecibir) {
      // 19/12 (Santiago: «no le hacemos toda la historia de la web, simplificamos siempre»): sin botón a la web.
      lineas.push("", "Lo pagás cuando te lo llevamos, en efectivo o transferencia. Pasame calle y número y te lo dejo listo para el reparto.");
      return conFoto([{ tipo: "texto", texto: corte(lineas.join("\n"), 4000) }]);
    }
    if (pedido.envio.transferenciaConEnvio) lineas.push(`Pagando antes por transferencia: ${pedido.envio.transferenciaConEnvio}`);
    // 9/11 (Santiago): la venta se cierra EN LA WEB. Un solo botón que abre el carrito ya armado; ahí elige
    // Mercado Pago o transferencia (con su 8%), queda registrado y se puede comprar a cualquier hora.
    // Si escribe «transferencia» en el chat igual se le dan los datos (lo resuelve atencion.ts).
    void PAGO_AL_RECIBIR;
    // 22/11: el Trío tiene un solo precio (política del 21/11): el «8% menos» solo si el pedido de verdad lo tiene.
    const conDescuento = Boolean(pedido.conTransferencia || pedido.envio.transferenciaConEnvio);
    // 19/12 (Victor, Pilar: «Sí, armalo» → «Te lo dejo armado en la web…»): fuera de la zona tampoco se manda a la web.
    // Se arma por acá: se le pasan los datos para transferir y con el comprobante se despacha. La web solo si la pide.
    void conDescuento;
    lineas.push("", "Si te va, decime «sí» y te paso los datos para transferir: con el comprobante lo despachamos por Vía Cargo.");
    return conFoto([{ tipo: "texto", texto: corte(lineas.join("\n"), 4000) }]);
  }

  // Los combos adelante: son la oferta principal aunque la última búsqueda haya sido un producto suelto.
  const sinAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const textoPlano = sinAcento(texto);
  // 11/11: el texto decía «Trío del desayuno $21.500» y la tarjeta (foto y «Lo quiero») era del primer combo
  // que había buscado la herramienta: «Desayuno 30 días» a $34.000. La tarjeta tiene que ser del combo que
  // NOMBRA el texto; si el texto no nombra ninguno, se deja el primero.
  const nombrado = (f: Ficha) => textoPlano.includes(sinAcento(f.nombre.replace(/\s*·.*$/, "").trim()));
  const fichas = (r.fichas ?? [])
    .map((f) => ({ f, c: claseDeFicha(f) }))
    .filter((x) => x.c)
    .sort((a, b) => Number(nombrado(b.f)) - Number(nombrado(a.f)) || Number(b.c!.clase === "c") - Number(a.c!.clase === "c"));
  // Si el texto nombra un combo, la tarjeta es solo de ese: los demás no van con botón.
  if (fichas.length > 1 && fichas.some((x) => x.c!.clase === "c" && nombrado(x.f))) fichas.splice(1);
  if (fichas.length) {
    const salida: Saliente[] = [];
    // Combo primero: si lo que ofrece es un combo, va como tarjeta con foto y tres botones.
    // Es la oferta principal y tiene que cerrarse en un toque, no perderse en una lista.
    const primero = fichas[0];
    // Tarjeta solo si lo ofrecido son combos. Si mezcla combo y producto suelto, va la lista:
    // así «Lo quiero» nunca agrega algo distinto de lo que dice el texto.
    if (primero.c?.clase === "c" && fichas.length === 1) {
      if (primero.f.foto?.startsWith("http")) salida.push({ tipo: "imagen", url: primero.f.foto, pie: `${primero.f.nombre} · ${primero.f.precio}` });
      // Un solo botón, el que cierra. Qué trae y las dudas se charlan en texto.
      salida.push({
        tipo: "botones",
        cuerpo: corte(texto + aviso, TOPE.cuerpo),
        botones: botonesDeTarjeta(texto, r.opciones, { id: corte(`${ID.quiero}c|${primero.c.id}`, TOPE.id), titulo: "Lo quiero 🛒" }),
      });
      return salida;
    }
    // Varios productos: sin lista. La lista esconde los precios detrás de un botón y en los datos
    // fue lo que peor respondió (6 de 14 contestaron, contra 2 de cada 3 con texto o botones).
    // El texto ya nombra los precios; abajo van solo las respuestas a su pregunta.
  }

  // 3/12 (Santiago, con la campaña del kit publicada: «más con botones e imágenes, no tanto texto, que la gente se sienta
  // cómoda»): toda pregunta que trae opciones sale con botones, también las de conocer al cliente («¿para tu casa o para
  // un negocio?»). Antes solo las de cierre. Lo único que sigue en texto es lo que hay que escribir (calle, nombre).
  if (r.opciones?.length && /\?\s*$/.test(texto) && (esPreguntaDeCierre(texto, r.opciones) || !pideDatoEscrito(texto))) {
    return [{ tipo: "botones", cuerpo: corte(texto + aviso, TOPE.cuerpo), botones: botonesDeOpciones(r.opciones) }];
  }
  return [{ tipo: "texto", texto: texto + aviso }];
}

/** Separa la línea OPCIONES del texto. Cada opción termina siendo un botón: máximo 3 y 20 caracteres. */
export function separarOpciones(crudo: string): { texto: string; opciones: string[] } {
  const lineas = crudo.split("\n");
  const i = lineas.findIndex((l) => /^\s*OPCIONES\s*:/i.test(l));
  if (i < 0) return { texto: crudo.trim(), opciones: [] };
  const opciones = lineas[i]
    .replace(/^\s*OPCIONES\s*:/i, "")
    .split("|")
    .map((o) => o.replace(/[«»"*]/g, "").trim())
    .filter((o) => o.length > 0 && o.length <= 20)
    .filter((o, k, a) => a.findIndex((x) => x.toLowerCase() === o.toLowerCase()) === k)
    .slice(0, 3);
  return { texto: lineas.filter((_, k) => k !== i).join("\n").trim(), opciones };
}

/**
 * Debajo del texto van los productos de los que habló, no los que trajo la última búsqueda.
 * Si nombró la Despensa, mostrar tres combos distintos confunde y no vende.
 */
export function fichasNombradas(fichas: Ficha[], texto: string): Ficha[] {
  const VACIAS = new Set(["de", "del", "la", "el", "los", "las", "con", "sin", "x", "y", "combo", "en"]);
  // Sin tildes, sin plural: «almendra» del texto tiene que encontrar «Almendras Non Pareil».
  const palabras = (t: string) =>
    t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").split(/\s+/)
      .filter((w) => w.length > 1 && !VACIAS.has(w))
      .map((w) => (w.length > 4 ? w.replace(/(es|s)$/, "") : w));
  const t = new Set(palabras(texto));
  const nombradas = fichas.filter((f) => {
    const clave = palabras(f.nombre.replace(/^Combo /, "").split(/[·(,]/)[0]).slice(0, 3);
    if (!clave.length) return false;
    const coinciden = clave.filter((w) => t.has(w)).length;
    return coinciden >= Math.min(2, clave.length);
  });
  if (nombradas.length) return nombradas;
  // No nombró ninguno: se muestra lo buscado solo si fue una búsqueda chica. Si juntó muchas
  // (varias herramientas), mostrar todo mezcla cosas que no ofreció, como un combo con TACC
  // a quien pidió sin TACC. Mejor sin lista: quedan los botones de respuesta.
  return fichas.length <= 4 ? fichas : [];
}

/** La presentación que trae el detalle de una ficha («Marca · x 1 kg» → «x 1 kg»). */
export function presentacionDe(f: Ficha): string {
  if (f.detalle.startsWith("Trae:")) return "";
  const partes = f.detalle.split(" · ").map((p) => p.trim()).filter(Boolean);
  return partes.at(-1) ?? "";
}

/** Pidió ver productos: no se pregunta nada, se muestran. Lista con los combos y atajos por tipo. */
export function quiereVer(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (t.length > 45) return false;
  return /^(quiero |me )?(ver|mostrame|mostrar|pasame|mandame)( (los|las|todos|todas|otros|otras|otro|otra|mas|el|la))* (productos?|combos?|opcion(es)?|catalogo|precios|lista)\b|^(que|cuales|que productos) (tienen|venden|hay|ofrecen)\b|^(catalogo|lista de precios|productos|combos|precios|ver mas)$/.test(t);
}

/**
 * «Lo veo tranquila y te escribo», «lo pienso», «después te aviso»: está pidiendo tiempo.
 * Ahí no se le arma el pedido ni se le ponen las zonas: se le da aire y se deja la puerta abierta.
 * Si en el mismo mensaje pregunta algo o acepta, no es postergar: se contesta normal.
 */
export function postergaCompra(texto: string): boolean {
  if (texto.includes("?")) return false;
  // Un número solo («3300») es un código postal, una cantidad o una hora, nunca un gracias.
  if (/\d/.test(texto)) return false;
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (t.length > 160) return false;
  if (/\b(lo quiero|la quiero|quiero (el|la|los|las|uno|una)|separamel|dejamel|agregal|anotal|mandamel|como (pago|hago)|pasame (el|los) (alias|cbu|link))\b/.test(t)) return false;
  // 15/12 (Norma J., La Calera: «nuez, pasas y dátiles como en la propaganda, cuánto…»): pregunta el precio o pasa la
  // dirección; no es «lo veo después». Le salió dos veces «Sin apuro, te lo dejo guardado» sin precio.
  if (/\b(cuanto|precio|precios|cuesta|vale|valor)\b|\b(paso|te paso|mando|te mando) (la|mi) direccion\b/.test(t)) return false;
  // 26/11 (Roberto: «Te llamo cuando esté en Carlos Paz» y le llegaron 3 mensajes más): avisa él, no se le insiste.
  if (/\bte (llamo|llamamos)\b|\bte (aviso|escribo|confirmo|digo)( \w+)? cuando\b|\bcuando (este|llegue|vaya|venga|vuelva|cobre|pase|tenga|sepa)\b|\b(despues|luego) (decido|veo|te digo)\b|\bte confirmo (el|la|mas|despues|cuando)\b|\b(el finde|la semana que viene|la proxima semana|el mes que viene)\b/.test(t)) return true;
  return /\b(lo|la|los|las) (veo|miro|reviso|pienso|charlo|hablo|consulto)\b|\bveo tra?n?quil|\b(miro|reviso|veo) (con calma|tranquil|bien)|\b(lo|la) voy a (pensar|ver|mirar|consultar)|\bvoy a (pensar|ver|mirar)lo\b|\b(despues|luego|mas tarde|manana|en un rato|en otro momento|la semana que viene|cuando (cobre|pueda|vuelva))\b.*\b(te )?(escribo|aviso|confirmo|hablo|encargo|pido)|\bte (escribo|aviso|confirmo|hablo) (despues|luego|mas tarde|manana|en un rato|para encargar)|\bte escribo para (encargar|pedir)|\b(cualquier cosa|si me decido) te (escribo|aviso)|\b(pregunto|consulto|averiguo|veo|lo hablo|lo charlo) y te (digo|aviso|confirmo|escribo|cuento)/.test(t);
}

/**
 * «Más adelante», «No, gracias», «Por ahora no»: un no corto (casi siempre el botón del seguimiento).
 * Sin IA el bot le contestaba «En un rato te escribe Santiago con los precios» (Bety y Bibiana, 29/10):
 * una promesa que no pidió y una charla más en la cola de Santiago.
 */
export function noPorAhora(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 40 || texto.includes("?")) return false;
  return /^(mas adelante|no gracias|no por ahora|por ahora no|x ahora no|ahora no|no ahora|no por el momento|por el momento no|en otro momento|otro dia|lo pienso)( gracias| muchas gracias)?$/.test(t);
}

/** Cierre amable para ese no, sin IA: sin precios, sin «te escribe Santiago». */
export const CIERRE_NO_POR_AHORA = "¡Dale, gracias por avisar! Cuando quieras nos escribís por acá 🙌";

/**
 * «Quiero precios de frutos secos por kilo» (el texto del anuncio) o «precio x kg»: pide la lista.
 * Sin IA (29/10) esa charla esperaba a una persona entre 6 y 33 minutos; la lista sale de la tienda.
 */
export function pidePreciosPorKilo(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(list|lisat|litsa|litas|lsita)\b/g, "lista").replace(/\s+/g, " ").trim();
  if (!t || t.length > 120) return false;
  // 29/12 (Elsa, Stella): «Quiero el Trío de 3 kilos, ¿cuál es el precio final?» pregunta por el Trío, no por la lista por kilo.
  if (nombraElTrio(texto) && !/\blista\b|\b(por|x|el|al) ?(kilo|kg)\b/.test(t)) return false;
  if (!/\bprecios?\b|\bcuanto (sale|esta|cuesta|vale)n?\b|\blista\b/.test(t)) return false;
  // «me mandás lista y precio», «pasame la lista de precios» (Celia 29/11: le contestaron solo el mix y se trabó la charla).
  // 29/12 (io): «Quiero list de precios» recibía la oferta del Trío.
  if (/\blista\b/.test(t) && /\bprecios?\b/.test(t)) return true;
  if (/\b(mandame|mandas|me mandas|pasame|pasas|me pasas|me pasan|enviame|me envias)\b[^?]{0,25}\b(precios|lista)\b/.test(t)) return true;
  // 30/12 (Nancy): «cuánto está el kg de harina de almendras» pregunta por ese producto, no por la lista. Los que
  // están en la lista (nuez, mix, cajú, pasas, dátiles) la siguen recibiendo.
  if (/\b(kilos?|kg) de (?!(los |las |la )?(frutos|frutas|productos|todo|cada|nue[zc]|mix|caju|castan|pasas?|datil))[a-z]{3,}/.test(t) && !/\bfrutos secos\b/.test(t)) return false;
  return /\b(por|x|el|al) ?(kilo|kg)\b|\bkilos?\b|\bfrutos secos\b/.test(t);
}

/** Marca para no mandar la lista dos veces seguidas. */
export const MARCA_PRECIOS_POR_KILO = "Te paso precios por kilo de hoy";

/** Lo que piden los que escriben por el anuncio, en este orden (Nico, 29/10). */
const LISTA_POR_KILO: { etiqueta: string; si: RegExp; no?: RegExp }[] = [
  { etiqueta: "Mix clásico con cajú", si: /\bmix clasico con caju\b/, no: /girasol|sin mani|tropical/ },
  { etiqueta: "Mix con cajú y girasol", si: /\bmix clasico con caju y girasol\b/ },
  { etiqueta: "Nuez mariposa", si: /\bnuez mariposa\b/ },
  { etiqueta: "Castañas de cajú", si: /\bcasta(n|ñ)as de caju\b/, no: /pasas/ },
  { etiqueta: "Pasas de uva", si: /\bpasas de uva\b/, no: /rubia|chocolate/ },
  { etiqueta: "Dátiles", si: /\bdatiles\b/ },
];

const esUnKilo = (p: { producto: string; contenido: number | null; unidad: string | null }) => {
  const u = (p.unidad ?? "").toLowerCase();
  if (p.contenido) return (u === "kg" && p.contenido === 1) || (u === "g" && p.contenido === 1000);
  return /\bx ?1 ?(kg|kilo)s?\s*$/i.test(p.producto.trim());
};

/**
 * La respuesta fija, sin IA, con los precios vigentes de la tienda: los kilos sueltos que más piden y la
 * Despensa como la opción que más sale. Cobro antes del reparto (política del 28/10). null si falta la Despensa
 * o no se encontró ningún producto: en ese caso sigue el mensaje de espera.
 */
export function textoPreciosPorKilo(
  productos: { producto: string; precio: number; contenido: number | null; unidad: string | null }[],
  despensa: { precio: number; items: { producto: { producto: string } }[] } | null,
  descuentoTransferenciaPct: number,
  pesos: (n: number) => string,
  precioTransferencia: (precio: number, pct: number) => number | null,
): string | null {
  if (!despensa || !(despensa.precio > 0)) return null;
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const kilos = productos.filter((p) => esUnKilo(p) && p.precio > 0);
  const renglones: string[] = [];
  for (const l of LISTA_POR_KILO) {
    if (faltaHoy(l.etiqueta)) continue;
    const p = kilos.find((k) => l.si.test(norm(k.producto)) && !(l.no && l.no.test(norm(k.producto))));
    if (p) renglones.push(`• ${l.etiqueta} ${pesos(p.precio)}`);
  }
  if (!renglones.length) return null;
  const transf = precioTransferencia(despensa.precio, descuentoTransferenciaPct);
  const trae = despensa.items.map((i) => i.producto.producto.replace(/\s+x\s+\d.*$/i, "").trim()).filter(Boolean);
  return [
    `¡Hola! ${MARCA_PRECIOS_POR_KILO}:`,
    ...renglones,
    "",
    `Lo que más sale es la Despensa de 4 kilos${trae.length ? ` (${trae.join(", ")})` : ""}: ${pesos(despensa.precio)}${transf ? `, ${pesos(transf)} por transferencia` : ""}.`,
    "En Córdoba y Carlos Paz te lo llevamos nosotros y lo pagás cuando te llega. Al resto del país va por Vía Cargo o Correo Argentino: se paga antes por transferencia y el envío va a tu cargo.",
    "¿De qué ciudad sos, así te digo el envío?",
  ].join("\n");
}

/**
 * EXPERIMENTO B (Martín, sáb 31/10, semana del 1 al 7/11): el primer mensaje de la charla que llega por un
 * anuncio con «Quiero precios de frutos secos por kilo» (el texto precargado) recibe lo que pidió: la lista
 * de los kilos que más piden, con los precios vigentes, y UNA pregunta que lleva al carrito (la zona, que
 * además define el mínimo y el envío sin cargo). Sin combo en el primer mensaje: el combo va después.
 * Antes (24-31/10): la IA daba 2 precios y «¿Para tu casa o para un negocio?»; 30% de las charlas de anuncio
 * no volvía a escribir y 11 tuvieron que pedir otra vez «Sí, pasame precios».
 */
export const OPCIONES_ZONA_PRIMERA_LISTA = ["Carlos Paz y zona", "Córdoba Capital", "Otra ciudad"];

export function esPrimerPedidoDePrecios(c: { texto: string; historial: { de: string }[]; deAnuncio: boolean; negocio: string }): boolean {
  if (!c.deAnuncio || c.negocio) return false;
  if (c.historial.some((h) => h.de === "acopio")) return false;
  return pidePreciosPorKilo(c.texto) && !agregoAlgoAlPedido(c.texto);
}

/**
 * Tocó «Sí, pasame precios» en la plantilla de reactivación: le prometimos «los precios por kilo de hoy» y
 * van por código. Con la IA, Eduardo (4/11) y Moni (3/11) recibieron solo la Alacena; la oferta del combo
 * viene después, cuando contesta la zona. Mismo botón en las plantillas de negocios: esos siguen su camino.
 */
export function esToqueReactivacion(c: { texto: string; historial: { de: string; texto: string }[]; negocio: string }): boolean {
  if (c.negocio) return false;
  if (!/^s[ií],? pasame (los )?precios[.!]*$/i.test(c.texto.trim())) return false;
  const ultimo = [...c.historial].reverse().find((h) => h.de === "acopio");
  return Boolean(ultimo?.texto.startsWith("[Reactivación]"));
}

// La persona le sumó algo al texto del anuncio («… por kilo y dirección», «… de dónde son»): la lista fija
// no le contestaría eso, así que sigue por la IA, que recibe el mensaje entero.
function agregoAlgoAlPedido(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const m = /\b(?:por|x|el|al) ?(?:kilos?|kg)\b/.exec(t);
  return Boolean(m) && /[a-z]/.test(t.slice(m!.index + m![0].length).replace(/\b(gracias|porfa|por favor)\b/g, ""));
}

export function textoPrimeraListaPorKilo(
  productos: { producto: string; precio: number; contenido: number | null; unidad: string | null }[],
  nombre: string | null,
  pesos: (n: number) => string,
): string | null {
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const kilos = productos.filter((p) => esUnKilo(p) && p.precio > 0);
  const renglones: string[] = [];
  for (const l of LISTA_POR_KILO) {
    if (faltaHoy(l.etiqueta)) continue;
    const p = kilos.find((k) => l.si.test(norm(k.producto)) && !(l.no && l.no.test(norm(k.producto))));
    if (p) renglones.push(`• ${l.etiqueta} ${pesos(p.precio)}`);
  }
  // Con menos de 3 precios no es «la lista»: sigue la IA.
  if (renglones.length < 3) return null;
  return [`¡Hola${nombre ? ` ${nombre}` : ""}! ${MARCA_PRECIOS_POR_KILO}:`, ...renglones, "", "Así te digo el envío: ¿de qué barrio o ciudad sos?"].join("\n");
}

const limpio = (texto: string) => texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

/**
 * 18/11 (Rodri, seguridad): «no lo pago al recibir, te transfiero», «al recibir no puedo», «efectivo no tengo»
 * contaban como «paga al recibir» porque bastaba con que apareciera la frase. Con eso el bot crea un pedido
 * «Cobrar al entregar» (o, con el PR #557, pasa a cobrar al entregar uno por transferencia) cuando el cliente
 * dijo lo contrario. Solo se descartan negaciones pegadas a la frase: «no hay problema, lo pago al recibir» sigue valiendo.
 */
function niegaPagoAlRecibir(t: string): boolean {
  return (
    /\bno (lo |te |se )?(pago|abono|pagamos|puedo pagar|voy a pagar|quiero pagar|podemos pagar|al recibir|contra ?entrega|contraentrega|en efectivo|efectivo|tengo efectivo|cuento con efectivo|manejo efectivo)\b/.test(t) ||
    /\b(al recibir|al recibirlo|contra ?entrega|contraentrega|efectivo)( no\b| tampoco\b| imposible\b)/.test(t) ||
    /\bsin (efectivo|pago al recibir|pagar al recibir)\b/.test(t)
  );
}

/**
 * «Pago aquí», «pago cuando me lo traés», «al recibir», «en efectivo cuando llegue»: está cerrando,
 * y pagar al recibir solo existe en la entrega propia. No hay que preguntarle la zona ni nada más.
 */
export function pagaAlRecibir(texto: string): boolean {
  const t = limpio(texto);
  if (t.includes("?")) return false;
  if (niegaPagoAlRecibir(t)) return false;
  return /\b(pago|abono|te pago|lo pago|pagamos) (aqui|aca|ahi|al recibir|al recibirlo|contra ?entrega|en (mano|efectivo|casa)|cuando (llegue|lo reciba|me lo traigas|lo traigas|venga|vengas|me lo traes|lo traes))\b|\b(al recibir|contra ?entrega|contraentrega)\b|\bpago (en )?efectivo\b|^(efectivo|en efectivo|al recibir|pago al recibir)$/.test(t);
}

/**
 * «Pasame el alias», «por transferencia, mandame los datos», «Sí, mandámelos» (cuando le ofrecimos los datos):
 * ya eligió transferencia y quiere pagar. Se le mandan el total y los datos en el acto, como el botón
 * «Transferencia». 31/10: a Gabriel la IA le repreguntó dos veces y lo derivó; esperó 87 minutos el alias.
 * No cuenta si ya transfirió (eso es el comprobante) ni si pregunta si se puede transferir.
 */
export function pideDatosTransferencia(texto: string, ultimoNuestro = ""): boolean {
  const t = limpio(texto);
  if (/\b(ya )?(te )?(transferi|pague|deposite)\b|\btransferid[oa]\b|\bhice (la |una )?transferencia\b|\b(esta|ya esta) (hecha|hecho|pagado|transferido)\b|\b(mande|envie|pase|deposite) (la plata|el dinero|el pago|la transferencia|lo)\b|comprobante|se puede (pagar|transferir)|aceptan|puedo (pagar|transferir)|tenes mercado pago/.test(t)) return false;
  // 18/11 (Virginia): le preguntamos «¿a qué alias te devolvemos?» y contestó con SU alias; el bot le mandó los
  // nuestros para pagar $71.100. Si el alias es de ella para una devolución, no son datos para pagar.
  if (/devol|reintegr|reembols|a que alias|a que cbu/.test(limpio(ultimoNuestro)) || /\b(es mi|mi) (alias|cbu|cvu)\b|\b(alias|cbu|cvu) es\b/.test(t)) return false;
  // 20/11 (Rossana): «Cárcano 2830 carlos paz, pasame el aluas porfavor» → el bot no lo reconoció y esperó 4 h el alias.
  // Se aceptan los errores de tipeo comunes de «alias» (aluas, alis, allias, alais, aliass).
  if (/\b(al+[iu]a?s+|alais|cbu|cvu)\b/.test(t)) return true;
  // 27/11 (María Inés, 75 años, Alta Gracia): «para hacer la transferencia c q banco trabajan» y «decime vos el banco»
  // → el bot la mandó tres veces a buscar el carrito de la web. Preguntar el banco o la cuenta es pedir los datos.
  if (/\b(que|q|cual|con que|c q) banco\b|\bdecime (vos )?el banco\b|\b(a )?que cuenta\b|\bdonde (te )?(transfiero|deposito)\b|\bpara (hacer )?(la )?transferencia\b/.test(t)) return true;
  if (/\b(pasame|pasa|mandame|manda|enviame|dame|pasan|mandan|necesito) (los |tus |sus )?datos( (para|de) (la )?(transferir|transferencia|pago|pagar))?\b/.test(t)) return true;
  if (/\b(quiero|prefiero|voy a|lo|te) (pagar |pago |hago )?(por |con |una )?transferencia\b/.test(t) && /\b(pasame|mandame|dame|datos|cuenta|ya)\b/.test(t)) return true;
  const ofrecimos = /datos (para|de) (transferir|la transferencia|pagar|pago)/.test(limpio(ultimoNuestro));
  return ofrecimos && /^(si|sii+|dale|ok|okey|bueno|por favor|si,? (mandamelos|pasamelos|dale|por favor|porfa)|mandamelos|pasamelos)[.! ]*$/.test(t);
}

/**
 * 13/11 (Santiago, con Yol): «Regio, te haré transferencia por los 32.200» con el pedido ya hecho, y el bot le
 * contestó «en el link elegís transferencia». A quien ya dice que transfiere se le da el monto final y el alias
 * directo. Cuenta «te hago/haré la transferencia», «transfiero», «cómo te transfiero», «voy a transferir»;
 * no cuenta si ya transfirió (eso es el comprobante) ni si pregunta si se puede.
 */
export function vaATransferir(texto: string): boolean {
  const t = limpio(texto);
  if (/\b(ya )?(te )?(transferi|pague|deposite)\b|\btransferid[oa]\b|\bhice (la |una )?transferencia\b|comprobante|se puede (pagar|transferir)|puedo (pagar|transferir)|aceptan/.test(t)) return false;
  return /\b(te )?(hago|hare|mando|envio|paso) (la |una )?transferencia\b|\b(te )?transfiero\b|\bcomo (te )?(transfiero|pago|te pago)\b|\bvoy a (transferir|hacer (la |una )?transferencia|pagar)\b|\b(pago|lo pago|te pago) (por|con) transferencia\b|\ba donde (te )?(transfiero|deposito)\b/.test(t);
}

/**
 * 6/12 (Adriana, AS-00223, Córdoba Capital): tocó «Sí, transfiero» y después pasó el barrio; el pedido se creó
 * «al recibir» con $9.000 de envío en vez de transferencia con $6.000. Lo último que el cliente eligió sobre el pago
 * (en sus propios mensajes, del más nuevo al más viejo) decide: «transferencia», «al_recibir» o null si no eligió.
 */
export function ultimaEleccionPago(hist: { de: string; texto: string }[]): "transferencia" | "al_recibir" | null {
  for (const h of [...hist].reverse()) {
    if (h.de !== "yo") continue;
    if (pagaAlRecibir(h.texto)) return "al_recibir";
    if (vaATransferir(h.texto)) return "transferencia";
  }
  return null;
}

/** ¿Pasó una dirección? Una calle con número, o «esquina», «barrio», «casa», «depto». */
export function tieneDireccion(texto: string): boolean {
  // 7/12 (Ana María, AS-00233): «Si quiero.1 k de dátiles.1 de pasas y 1 de mix qué son 24.000 más envio» se tomó como
  // domicilio («que son 24» de «24.000») y el bot le contestó «Va a Si quiero.1 k de dátiles…». Un monto con punto de miles
  // («24.000») o una cantidad («1 de pasas») no es un número de calle.
  // 15/11 (Norma, AS-90): «Pásame la dirección y voy yo a comprar» pide NUESTRA dirección para ir a buscarlo.
  // Contaba como dirección por la palabra «dirección»: se creó un pedido al recibir con esa frase como domicilio
  // y el bot le contestó «Te llega a Pásame la dirección y voy yo a comprar.». Quien pregunta dónde estamos
  // o quiere retirar no nos está dando su domicilio.
  if (preguntaDondeEstan(texto)) return false;
  // 27/12 (AS-00395): «Me interesa el que tiene balanza… cuánto debo pagar x el flete de 100 000 pesos contado» se tomó
  // como domicilio («flete de 100») y el bot le confirmó el pedido «Va a Me interesa el que tiene balanza…». Una consulta
  // (me interesa, cuánto, qué traen, puedo…) sin palabras de calle no es una dirección.
  {
    const q = limpio(texto);
    // 28/12 (AS-00399): «Te envío la ubicación donde voy a estar a 2 de la ruta 38» es una promesa, no la dirección.
    if (/^(te|les?) (envio|mando|paso|envi[oó]|voy a (mandar|enviar|pasar))\b.*\b(ubicacion|direccion)\b/.test(q) && /\b(donde voy|donde va a|cuando|despues|mas tarde|en un rato|luego|en la semana)\b/.test(q)) return false;
    // 28/12 (Carlos, AS-00404): «Muchas gracias. Averiguo en Vía Cargo el valor y te aviso. Tengo la agencia en la esquina
    // de mi casa» se tomó como domicilio por «esquina». Un gracias / te aviso / averiguo sin ningún número no es una dirección.
    if (/\b(gracias|te aviso|averiguo|lo pienso|despues te|luego te|cualquier cosa)\b/.test(q) && !/\d/.test(q)) return false;
    // 2/1/2027 (Marta, AS-00431): «Viajo.Regreso después del 10...» se tomó como domicilio y se creó el pedido.
    const sinFecha = q.replace(/\b(despues del?|antes del?|hasta el|desde el|a partir del?|recien el|el dia|el|para el) \d{1,2}\b(?! de (julio|mayo|septiembre|octubre|noviembre|agosto|febrero|abril)\b)/g, " ");
    if (/\b(viajo|viajamos|regreso|regresamos|vuelvo|volvemos|me voy|nos vamos|vacaciones)\b/.test(q) && !/\d/.test(sinFecha)) return false;
    // 2/1/2027 (Clau, AS-00425): «Bueno somos 2 jubilados» se tomó como domicilio y el pedido salió «Va a somos 2 jubilados».
    const sinGente = q.replace(/\b(somos|tengo|vivimos|estamos) (los |las )?\d{1,2}\b|\b\d{1,2} (jubilad|persona|adulto|hijo|nieto|abuel|chico|mayores|trio|kilo|kg|ano)\w*/g, " ");
    if (sinGente !== q && !/\d/.test(sinGente)) return false;
    if (/\b(me interesa|cuanto|que traen|que otras|puedo vender|emprendimiento|flete)\b/.test(q) && !/\b(calle|avenida|av\.|esquina|barrio|b°|manzana|lote|depto|departamento|piso|n°|nro)\b/.test(q)) return false;
  }
  // 17/11 (Al Meyui, AS-114): «Seguro estoy 18 :30» es un horario, no un domicilio. Contaba como «palabra + número»
  // y pisó la dirección que ya había dado (Atahualpa 513): el pedido salió «Va a Seguro estoy 18 :30».
  // Las horas se sacan antes de buscar calle y número.
  const t = limpio(texto)
    .replace(/\b\d{1,2} ?[:.] ?\d{2}\b( ?hs?\b)?/g, " ")
    .replace(/\b(a|hasta|desde|despues de|antes de|tipo|como a|entre|y|estoy|estare|llego|vuelvo|salgo|seguro|exacto)( (la|las))? \d{1,2}\b( ?(hs?|horas?|y media|y cuarto|en punto)\b)?/g, " ")
    .replace(/\b\d{1,2} ?(hs|horas?)\b/g, " ")
    // 6/12 (Moises, Tanti, AS-00225): «Yo creo cobrar el 14 … te hago un mensaje» se tomó como calle y número y se
    // creó el pedido para el día siguiente. «el 14», «día 14», «cobro el 5» son fechas, no domicilios.
    .replace(/\b(?:cobr[a-z]*|el|dia)\s\d{1,2}\b(?!\s*(?:de\b|\d))/g, " ");
  // 27/11 (Laura, AS-192): «Mi amiga pidió la promo de 24 y todavía la está esperando» se tomó como domicilio
  // («promo de 24» = palabra + número) y se le creó un pedido «Va a Mi amiga pidió la promo…». Un precio («la promo
  // de 24», «el de 30 mil», «24 lucas») o lo que pidió otra persona no es una dirección.
  if (/\b(mi|una|la) (amiga|amigo|vecina|vecino|hermana|hermano|mama|hija|hijo|prima|tia|suegra|cunada)\b[^.]*\b(pidio|encargo|compro|esta esperando|espera)\b/.test(t)) return false;
  const sinPrecios = t
    .replace(/\b(promo|promocion|oferta|combo|trio|precio|pack|kit)( (de|a|por|del?))? \d{1,3}\b/g, " ")
    .replace(/\b(la|el|los|las) de \d{1,3}\b/g, " ")
    .replace(/\b\d{1,3} ?(mil|lucas|luquitas)\b/g, " ");
  if (sinPrecios !== t && !/\b[a-z]{3,}(?: [a-z]{2,})? \d{1,5}\b/.test(sinPrecios) && !/\b(calle|avenida|av\.|esquina|barrio|b°|manzana|lote|depto|departamento|piso)\b/.test(sinPrecios)) return false;
  // 8/12 (Beatriz Lara, AS-00240): «Noooo.!!!! Esa cantidad no!!! Querría 1 Mix de $ 11.500.- Mas el envío!» se tomó como
  // domicilio («Querría 1») y se creó un pedido de $132.200 con esa queja como dirección. «Querría 1 mix», «quisiera 2
  // pasas» son cantidades de producto, no calle y número.
  // La palabra «dirección» sola no es un domicilio: tiene que venir como «mi/la dirección es …» o «dirección: …».
  if (/\b(mi|la) direccion (es|seria)\b|\bdireccion ?:/.test(t) && t.replace(/.*\bdireccion (es|seria)?:? ?/, "").trim().length >= 4) return true;
  // 10/12 (AS-00263, «Soy de Barrio San Roque»): el barrio solo, sin calle ni número, es la respuesta a «¿de qué barrio
  // sos?», no un domicilio. Contaba como dirección, cerró el pedido «Va a Soy de Barrio San Roque… sale hoy» sin calle y
  // con la zona equivocada (hay Barrio San Roque en Córdoba Capital). Con barrio y sin número, primero se pide calle y número.
  // 23/12 (Mariela, AS-00379): «Aa dale de 10» se tomó como domicilio («dale de 10» = palabra + número) y el pedido
  // quedó sin dirección; el cadete no llegó. Sacando muletillas y acuses, si no queda una palabra de calle, no es domicilio.
  if (!/\b(calle|avenida|av\.|pasaje|esquina|barrio|b°|manzana|lote|depto|departamento|piso)\b/.test(t) && !t.replace(/\b(a+|ah+|aa+h*|dale|de|del|la|el|si|ok|okey|bueno|listo|joya|perfecto|genial|gracias|porfa|por favor|entonces|igual|ya|y|o|para|las?|los?|hs?|horas?)\b/g, " ").replace(/\d+/g, " ").replace(/[^a-zñ]+/g, " ").trim().split(" ").some((w) => w.length >= 3)) return false;
  if (/\b(barrio|b°)\b/.test(t) && !/\d/.test(t) && !/\b(calle|avenida|av\.|pasaje|esquina|manzana|lote|depto|departamento|piso|casa (blanca|azul|verde|amarilla|roja|gris|de|con))\b/.test(t)) return false;
  return /\b(calle|avenida|av\.|pasaje|esquina|barrio|b°|manzana|lote|depto|departamento|piso|casa (blanca|azul|verde|amarilla|roja|gris|de|con))\b/.test(t) || /\b(?!quiero|querria|quisiera|necesito|pido|llevo|dame|mandame|sumame|agregame|son|sale|cuesta|precio|total|hasta|cada|minimo|compra)[a-z]{3,}(?: [a-z]{2,})? \d{1,5}\b(?!\.\d{3}\b| ?(kg|kilos?|k\b|gr|gramos|g\b|unid|unidades|u\b|pesos|\$|%|x\b|cajas?|bolsas?|paquetes?|recetas?|productos?|meses|dias|personas|(?:de )?(?:pasas|mix|datiles|nuez|nueces|almendras|mani|granola|avena|caju|castanas|pistachos|higos|semillas|trios?|combos?|kits?)\b))/.test(t);
}

/**
 * 28/11 (Carlos, AS-193): «Si, lo pago cuando llegue,  calle el aromo 47 Cabalango» salió como dirección «Si, lo»:
 * se borraba desde «pago» hasta el final. Se saca solo la frase del pago (hasta la coma o el punto) y el «sí» del principio. Puro.
 */
export function sinFrasePago(texto: string): string {
  return texto
    .replace(/\b(?:(?:lo|te|la|se) )?(?:pago|abono|pagamos|pagar[eé])\b[^.,;\n]*[.,;]?/gi, " ")
    .replace(/^[\s,.-]*(?:s[ií]+|dale|ok(?:ey)?|bueno|listo|perfecto)\b[\s,.!-]*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 21/11 (Lucía, AS-150): el pedido salió «Va a Hola, vi el video del Trío y lo quiero la promoción, mi dirección es
 * Pasteur 221 -Dpto.7 Villa Suiza- gracias». Del mensaje se guarda solo el domicilio: lo que sigue a «mi dirección
 * es», «vivo en» o «la dirección:», sin el saludo, el «vi el video…» ni el «gracias».
 */
export function soloDireccion(texto: string): string {
  // 20/12 (Chochi, AS-00346): «Pradera 49 B° Agua del Peñón.¿ A que hora llega el pedido ?» quedó entero como domicilio.
  // Lo que es pregunta (entre «¿» y «?», o la última frase con «?») no es parte de la dirección.
  let t = texto.replace(/\s+/g, " ").replace(/¿[^?]*\?/g, " ").replace(/(^|[.,;!])[^.,;!]*\?\s*$/, "$1").trim();
  const m = t.match(/\b(?:mi direcci[oó]n es|la direcci[oó]n es|direcci[oó]n\s*:|vivo en|domicilio\s*:?|calle\s*:)\s*(.+)$/i);
  if (m) t = m[1];
  // 16/12 (Clara, AS-00310): «Hay te paso la dirección el barrió es cabildo clase media calle picun leufu 1899…» quedó
  // entero como domicilio. Se saca el «ahí te paso la dirección» y «el barrio es» pasa a «B°».
  t = t
    .replace(/^(?:ah[ií]|hay|ac[aá]|bueno|dale)?[\s,]*(?:te|le|les)?\s*(?:paso|mando|dejo|env[ií]o)\s+(?:la|mi)\s+direcci[oó]n\b[\s:,.-]*/i, "")
    .replace(/^(?:el\s+)?barri[oó]\s+es\s+/i, "B° ");
  t = t
    // 11/12 (Maria Gueci, AS-00268): «Buen día Nico !! Sucre 251 piso 3 dpto. B» quedaba «día Nico !! Sucre…»: «Buen día»
    // (sin s) no se sacaba, ni el nombre del vendedor con los signos. Se saca el saludo y, detrás, «Nico»/«Martina» o una
    // sola palabra seguida de «!», «,» o «.» (un nombre). «Buenas tardes Belgrano 120» deja la calle.
    .replace(/^(hol[ai]s?|buen(?:[oa]s?)?( d[ií]as?| tardes?| noches?)?)\b[\s,!.]*(?:(?:nico|martina)\b[\s,!.]*|(?!(?:av|avda|bv|bvar|pje|calle|dpto|depto|mz|mza|lote|barrio|b)\b)[a-záéíóúñ]+\s*[!,.]+\s*)?/i, "")
    // «Soy de CPaz Alemania 249» (Adriana, AS-157, 22/11): el «soy de» y la ciudad no son la calle.
    .replace(/^soy de\s+(c\.?\s?paz|vcp|(villa )?carlos paz)[,.]?\s*/i, "")
    .replace(/\bvi el video[^,.]*[,.]?\s*/i, "")
    .replace(/[\s,.-]*(muchas )?gracias[!. ]*$/i, "")
    .replace(/^[\s,.-]+|[\s,.-]+$/g, "")
    .trim();
  return (t || texto.trim()).slice(0, 160);
}

/**
 * 12/11 (Nico): a Carlos Taborda le preguntaron «¿De qué ciudad sos?» con «Saavedra 50» ya dado («Seguro contesta
 * una máquina») y a Martha Penfold le llegaron los botones de ciudad después de «Santo Cabral 212».
 * Si el cliente ya dio calle y número, o ya le cotizamos «Envío a X:», no se repregunta la zona.
 */
const PREGUNTA_CIUDAD = /\s*¿\s*(de qu[eé] (ciudad|zona|localidad) (sos|eres)|de d[oó]nde (sos|eres|me escrib[ií]s)|en qu[eé] (ciudad|zona|localidad|barrio) (est[aá]s|sos|viv[ií]s))\b[^?]*\?/gi;
const OPCION_CIUDAD = /^(carlos paz( y (la )?zona)?|villa carlos paz|c[oó]rdoba( capital)?|otra (ciudad|zona|localidad))$/i;

export function yaSabemosDonde(historial: { de: string; texto: string }[], textoActual = ""): boolean {
  if (textoActual && tieneDireccion(textoActual)) return true;
  return historial.some((h) => (h.de === "yo" && tieneDireccion(h.texto)) || (h.de === "acopio" && lugarCotizado(h.texto) !== null));
}

export function sinRepreguntarCiudad<T extends { texto: string; opciones?: string[] }>(r: T, historial: { de: string; texto: string }[], textoActual = ""): T {
  if (!yaSabemosDonde(historial, textoActual)) return r;
  const texto = r.texto.replace(PREGUNTA_CIUDAD, "").replace(/[ \t]+\n/g, "\n").trim();
  const opciones = r.opciones?.filter((o) => !OPCION_CIUDAD.test(o.trim()));
  const sinCambios = texto === r.texto.trim() && (opciones?.length ?? 0) === (r.opciones?.length ?? 0);
  if (sinCambios) return r;
  return { ...r, texto: texto || r.texto, opciones: opciones && opciones.length ? opciones : undefined };
}

/** «Sí, dejalo listo», «dejalo listo», «listo, dale», «sí»: confirma el pedido que ya está armado. */
export function confirmaPedido(texto: string): boolean {
  const t = limpio(texto);
  if (t.includes("?")) return false;
  // 22/11 (Beatriz, Carlos Paz): tocó «Sí, separalo» del recordatorio con la dirección dada y el «al recibir» ofrecido,
  // no contaba como confirmación y la IA contestó «quedó separado… te lo llevamos el lunes» sin crear el pedido.
  if (/^(si|sii+|dale|ok|listo|bueno)?[,.! ]*(si[,! ]*)?(separal[oa]|separamel[oa]|separalos|reservalo|reservamelo|reservala|guardamelo|guardamela)( nomas| porfa| por favor| dale)?[.! ]*$/.test(t)) return true;
  if (/^(si|sii+|dale|ok)?[,.! ]*(confirmalo|confirmamelo|confirmala)[.! ]*$/.test(t)) return true;
  return /^(si|sii+|dale|ok|okey|listo|perfecto|genial|joya|bueno)?[,.! ]*(si[,! ]*)?(dejalo|dejenlo|dejamelo|dejen|deja)( todo)? listo[.! ]*$|^(si|sii+)[,.! ]*(dale|listo|perfecto|genial|joya|confirmo|confirmado)?[.! ]*$|^(confirmo|confirmado|lo confirmo)[.! ]*$|^(si|sii+|dale|ok|listo)?[,.! ]*(dejalo|dejamelo|dejenlo)( asi| confirmado)?[.! ]*$/.test(t);
}

/**
 * 22/11 (Andrés, Bialet): a «¿Te lo dejo listo?» contestó «Ok bueno 👍» y el bot repreguntó en vez de crear el pedido.
 * Un «sí» escrito corto (ok, dale, bueno, de una, 👍) vale como el botón «Sí, dejalo listo», pero SOLO si nuestro
 * último mensaje era esa pregunta de cierre. «Ok gracias» o «bueno, gracias» solos no confirman (pueden ser un «no»).
 */
export function asienteAlCierre(texto: string, previoAcopio: string): boolean {
  if (texto.includes("?")) return false;
  // 26/11 (Bety, «Oliva Beatriz»): «…¿Lo dejamos confirmado? [Botones: Sí, confirmalo · Tengo una duda]» + «Ok» → el
  // bot contestó «¡De nada!» y el pedido no se creó: los botones guardados al final tapaban el «?».
  const prev = limpio(previoAcopio.replace(/\s*\[Bot[oó]n(es)?:[^\]]*\]\s*$/i, "").replace(/\s*OPCIONES:.*$/i, ""));
  // 23/11 (Ricardo, Bialet, AS-173): ya había dado dirección y horario; le dijimos «Te lo llevamos mañana martes en el
  // reparto de las 16 y lo pagás cuando te llega. ¿Te queda bien que el cadete te escriba cuando esté cerca?» y contestó
  // «Si por supuesto». No era la pregunta «¿Te lo dejo listo?», pero el mensaje ya cerraba la entrega con pago al recibir:
  // el bot volvió a preguntar «¿Te lo dejo listo?» y el pedido lo tuvo que crear Nico a mano. Vale como cierre un mensaje
  // nuestro que promete la entrega («te lo llevamos», «te llevamos») con pago al recibir y termina en pregunta.
  const cierraEntrega = /\bte (lo |la |los |las )?llevamos\b/.test(prev) && aceptamosAlRecibir(previoAcopio) && /\?\s*$/.test(prev) && !/\b(agregar|sumar|sumarle|algo mas|otra cosa|cambiar|duda|otro producto|otro combo)\b/.test(prev.slice(prev.lastIndexOf(".") + 1));
  // 27/12 (Josecito, Ushuaia, AS-00383): «Cuando quieras avisame y lo dejamos listo, sin apuro» + «Ok» armó un pedido.
  // Eso es una despedida, no una pregunta de cierre: el «ok» no confirma nada.
  if (/\b(cuando quieras|sin apuro|cuando decidas|cuando estes list[oa]|cuando lo necesites|mas adelante)\b/.test(prev)) return false;
  if (!cierraEntrega && !/\b(te (lo|la|los|las) dejo listos?|lo dejamos listo|lo dejo listo|te (lo|la|los|las) separo|lo dejamos separado|lo dejamos confirmado|lo dejo confirmado|lo confirmamos)\b/.test(prev)) return false;
  const s = limpio(texto)
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{1F3FB}-\u{1F3FF}\u200d]/gu, " ")
    .replace(/[,.!;:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return /👍|👌|🙌|✅/u.test(texto);
  if (s.length > 40) return false;
  if (!/^((si|sii+|ok|okey|oka|okis|dale|bueno|buenisimo|listo|joya|de una|claro|obvio|perfecto|genial|va|por supuesto|supuesto|que|por favor|porfa|gracias|muchas|bien|re|nomas)( |$))+$/.test(s)) return false;
  if (/\bgracias\b/.test(s) && !/\b(si|sii+|dale|de una|listo|claro|obvio)\b/.test(s)) return false;
  return /\b(si|sii+|ok|okey|oka|okis|dale|bueno|buenisimo|listo|joya|de una|claro|obvio|perfecto|genial|va|supuesto)\b/.test(s);
}

/** El último mensaje nuestro aceptó pagar al recibir (en efectivo, cuando te lo llevamos). */
/** ¿Este mensaje nuestro habla de cómo se paga? (para buscar la última oferta de pago en la charla). */
export function hablaDeComoSePaga(textoAcopio: string): boolean {
  return /recib|contra ?entrega|transferencia|pago anticipado|por adelantado|pag[aá]s cuando|cuando te llega/i.test(textoAcopio);
}

export function aceptamosAlRecibir(textoAcopio: string): boolean {
  const t = limpio(textoAcopio);
  // 15/11 (seguridad): un mensaje nuestro que NIEGA o limita el pago al recibir («fuera de Carlos Paz no hay pago
  // al recibir», «para Córdoba es pago anticipado») no es una oferta. Antes alcanzaba con que dijera «al recibir»
  // para que un «pago en efectivo» del cliente creara un pedido Cobrar al entregar en Villa Carlos Paz.
  // La negación tiene que estar en la misma frase y antes del «al recibir» («no hay compra mínima» en una oferta válida no cuenta).
  if (/\bno\b[^.?!\n]{0,40}\b(al recibir|contra ?entrega|pagas cuando)\b/.test(t) || /\b(pago anticipado|por adelantado|fuera de (la zona|carlos paz|villa carlos paz))\b/.test(t)) return false;
  return /\b(al recibir|contra ?entrega|cuando (te lo llev|lo recib|lo traig|lo lleve)|en efectivo al recibir|pagas cuando)\b/.test(t);
}

/** «Gracias», «ok, gracias», «👍» solos: se agradece corto y sin botones, sin volver a ofrecer. */
export function soloAgradece(texto: string): boolean {
  // «?» o «??» no es un gracias: está esperando la respuesta a algo que preguntó.
  if (texto.includes("?")) return false;
  // Un número solo («3300») es un código postal, una cantidad o una hora, nunca un gracias.
  if (/\d/.test(texto)) return false;
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  return /^((ok|oka|okey|dale|bueno|listo|genial|perfecto|joya|buenisimo|barbaro)\s)?(muchas\s)?(gracias|graciass+|grax|mil gracias)(\s(a vos|igualmente|che|genio|capo))?$/.test(t) || /^(ok|oka|okey|joya)$/.test(t) || t === "";
}

/**
 * 30/11 (Margarita: «¿Lo pasamos así al reparto de hoy?» → «Ok» → «¡De nada!»; Liliana: «¿Te paso los precios por
 * kilo de hoy?» → «Ok» → «¡De nada!»): un «ok» / «👍» sin «gracias» que contesta una pregunta nuestra es un SÍ, no
 * un agradecimiento. Solo es un gracias si de verdad agradece o si lo nuestro no preguntaba nada.
 */
export function esAgradecimiento(mensajes: string[], ultimoNuestro: string): boolean {
  if (!mensajes.length || !mensajes.every((t) => soloAgradece(t))) return false;
  const agradece = mensajes.some((t) => /graci|grax/i.test(t));
  const preguntamos = ultimoNuestro.includes("?") || /\bOPCIONES:|\[Botones/.test(ultimoNuestro);
  return agradece || !preguntamos;
}

/** La respuesta a «lo veo tranquila»: cálida, corta, sin pedido ni zonas. Solo la tienda, por si quiere ir mirando. */
/** El nombre de pila, si el perfil de WhatsApp es de una persona. «casa playas de oro» o «Hotel X» no: «¡De nada, casa!» queda mal. */
export function primerNombre(nombre: string | null | undefined): string | null {
  const crudo = (nombre ?? "").trim();
  if (/@|gmail|hotmail|yahoo|outlook/i.test(crudo)) return null;
  // «Lic. María Elena», «Dra. Laura»: el título se saltea.
  const palabras = crudo.split(/\s+/).map((w) => w.replace(/[^\p{L}]/gu, "")).filter(Boolean);
  const p = (/^(lic|licenciada|licenciado|dr|dra|prof|profe|sra|sr|ing|arq|cra|cr)$/i.test(palabras[0] ?? "") ? palabras[1] : palabras[0]) ?? "";
  if (p.length < 2 || p.length > 20) return null;
  if (/^(casa|hotel|cabañas?|cabanas?|complejo|depto|departamentos?|apart|hostel|hosteria|hostería|posada|resort|spa|kiosco|almacen|almacén|dietetica|dietética|tienda|negocio|empresa|distribuidora|gym|gimnasio|lic|dr|dra|la|el|los|las|mi|mis|info|ventas|administracion|administración|dios|bazar|trabajos|taller|estudio|optica|óptica|farmacia|libreria|librería|panaderia|panadería|cafe|café|bar|club|centro|grupo|familia|mundo|vida|amor|sabor|sabores|sabory)$/i.test(p)) return null;
  // 17/11: el perfil suele ser un alias («Gustavobrasentino», «Paton», «Guada bienestar»): solo nombres de pila conocidos.
  if (!esNombreDePila(p)) return null;
  // 15/11: «¡De nada, MARIA!» gritaba; el nombre va con la primera en mayúscula y el resto en minúscula si vino todo en mayúsculas.
  const resto = p.slice(1);
  return p[0].toUpperCase() + (resto === resto.toUpperCase() ? resto.toLowerCase() : resto);
}

export function planDeNada(nombre: string | null): Saliente[] {
  const n = primerNombre(nombre);
  const quien = n ? `, ${n}` : "";
  return [{ tipo: "texto", texto: `¡De nada${quien}! Cualquier cosa nos escribís por acá 🙌` }];
}

/**
 * «Lo pienso / te aviso»: un solo texto, sin foto y sin botones (27/11, Nico: salía foto + texto, 2 mensajes, 6 veces
 * en el día). La zona se nombra solo si la sabemos: a Roberto (Córdoba Capital) le llegó «En Carlos Paz y la zona…».
 * Córdoba Capital y Malagueño van en el viaje a Córdoba y también pagan al recibir (22/11); por correo, nada de «al recibir».
 */
export function planSinApuro(nombre: string | null, tienda: string, zona?: "propia" | "capital" | "correo" | null): Saliente[] {
  const n = primerNombre(nombre);
  const quien = n ? `, ${n}` : "";
  void tienda;
  const entrega =
    zona === "propia" ? " En Carlos Paz y la zona te lo llevamos nosotros y lo pagás cuando te llega."
    : zona === "capital" ? " A Córdoba te lo llevamos nosotros en el viaje y lo pagás cuando te llega."
    : zona === "correo" ? " Te lo mandamos por Vía Cargo o Correo Argentino y el envío va a tu cargo."
    : "";
  return [{ tipo: "texto", texto: `¡Dale${quien}! Sin apuro 🙌 Te lo dejo guardado.${entrega} Si te queda alguna duda, preguntame por acá nomás.` }];
}

// «Ver combos»: primero los que vendemos (la Alacena es la oferta de entrada, la Mesa navideña es la de la temporada,
// la Despensa de 4 kilos es la del anuncio) y después el resto por precio. Ordenando solo por precio, con el tope de 6
// renglones y 3 botones, la Alacena ($45.000) y la Mesa navideña ($49.000) no aparecían nunca y los botones eran los
// tres más baratos (la Despensa chica ni llega a la compra mínima de Córdoba).
export const COMBOS_PRIMERO = ["alacena-de-frutos-secos", "mesa-navidena", "despensa-4-kilos"];
export function ordenarParaVer<T extends { slug: string; precio: number }>(combos: T[]): T[] {
  const rango = (slug: string) => {
    const i = COMBOS_PRIMERO.indexOf(slug);
    return i < 0 ? COMBOS_PRIMERO.length : i;
  };
  return [...combos].sort((a, b) => rango(a.slug) - rango(b.slug) || a.precio - b.precio);
}

export function planVer(combos: { slug: string; nombre: string; precio: string; argumento: string }[], _tienda?: string): Saliente[] {
  // Los combos a la vista, no escondidos en una lista: la lista se abría poco y la charla moría ahí.
  const renglones = combos.slice(0, 6).map((c) => `• ${c.nombre}: ${c.precio}`);
  const cuerpo = ["Estos son los combos del mes 👇", ...renglones, "", "¿Cuál te interesa? Contame y te digo qué trae."].join("\n");
  return [{ tipo: "texto", texto: corte(cuerpo, 4000) }];
}

/** «¿Qué trae?» de un combo: la lista completa y el botón para llevarlo. Fijo, sin modelo. */
export function planTrae(c: { slug: string; nombre: string; precio: string; argumento: string; renglones: string[] }): Saliente[] {
  const cuerpo = [`El combo ${c.nombre} trae:`, ...c.renglones.map((r) => `• ${conReemplazo(r, "Granola tradicional, en lugar de los dátiles esta semana")}`), "", `Todo por ${c.precio}${c.argumento ? ` (${c.argumento})` : ""} y ya llega a la compra mínima. ¿Lo querés así o te armamos uno a tu gusto?`].join("\n");
  return [
    {
      tipo: "botones",
      cuerpo: corte(cuerpo, TOPE.cuerpo),
      // 14/12: la pregunta es «¿así o a tu gusto?»: un botón para cada respuesta, no solo «Lo quiero».
      botones: [
        { id: corte(`${ID.quiero}c|${c.slug}`, TOPE.id), titulo: "Lo quiero así 🛒" },
        { id: `${ID.opcion}Lo quiero armar a mi gusto`, titulo: "Armar a mi gusto" },
      ],
    },
  ];
}

/**
 * Un texto que parece cortado a mitad de palabra: corto y sin cierre (punto, signo o emoji)
 * en la parte que va antes de la línea de OPCIONES. Mejor pedirlo de nuevo que mandarlo así.
 */
export function cortada(crudo: string): boolean {
  const texto = separarOpciones(crudo).texto.trim();
  if (!texto) return false; // vacío se maneja aparte
  if (texto.length >= 40) return false;
  return !/[.!?…)\]"»\p{Extended_Pictographic}]$/u.test(texto);
}

/** El cuerpo que espera la API de Cloud para cada tipo. */
export function cuerpoGraph(s: Saliente, to: string): Record<string, unknown> {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to };
  switch (s.tipo) {
    case "texto":
      return { ...base, type: "text", text: { body: s.texto.slice(0, 4000), preview_url: false } };
    case "imagen":
      return { ...base, type: "image", image: { link: s.url, ...(s.pie ? { caption: corte(s.pie, 1024) } : {}) } };
    case "video":
      return { ...base, type: "video", video: { link: s.url, ...(s.pie ? { caption: corte(s.pie, 1024) } : {}) } };
    case "botones":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "button",
          ...(s.imagen ? { header: { type: "image", image: { link: s.imagen } } } : {}),
          body: { text: s.cuerpo },
          ...(s.pie ? { footer: { text: corte(s.pie, TOPE.pie) } } : {}),
          action: { buttons: s.botones.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: corte(b.titulo, TOPE.boton) } })) },
        },
      };
    case "lista":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "list",
          body: { text: s.cuerpo },
          action: {
            button: corte(s.boton, TOPE.boton),
            sections: s.secciones.map((sec) => ({
              title: corte(sec.titulo, TOPE.seccion),
              rows: sec.filas.slice(0, 10).map((f) => ({ id: f.id, title: corte(f.titulo, TOPE.filaTitulo), ...(f.descripcion ? { description: corte(f.descripcion, TOPE.filaDesc) } : {}) })),
            })),
          },
        },
      };
    case "cta":
      return {
        ...base,
        type: "interactive",
        interactive: {
          type: "cta_url",
          body: { text: s.cuerpo },
          ...(s.pie ? { footer: { text: corte(s.pie, TOPE.pie) } } : {}),
          action: { name: "cta_url", parameters: { display_text: corte(s.texto, TOPE.boton), url: s.url } },
        },
      };
    case "ubicacion":
      return { ...base, type: "interactive", interactive: { type: "location_request_message", body: { text: corte(s.cuerpo, TOPE.cuerpo) }, action: { name: "send_location" } } };
  }
}

/** Cómo queda en el panel: el texto y, entre corchetes, qué botones vio. */
export function textoParaPanel(s: Saliente): string {
  switch (s.tipo) {
    case "texto":
      return s.texto;
    case "imagen":
      return `[Foto] ${s.pie ?? ""}`.trim();
    case "video":
      return `[Video] ${s.pie ?? ""}`.trim();
    case "botones":
      return `${s.cuerpo}\n[Botones: ${s.botones.map((b) => b.titulo).join(" · ")}]`;
    case "lista":
      return `${s.cuerpo}\n[Lista: ${s.secciones.flatMap((x) => x.filas.map((f) => f.titulo + (f.descripcion ? ` (${f.descripcion.split(" · ")[0]})` : ""))).join(" · ")}]`;
    case "cta":
      return `${s.cuerpo}\n[Botón: ${s.texto}]`;
    case "ubicacion":
      return `${s.cuerpo}\n[Botón: Enviar ubicación]`;
  }
}

/** Texto plano equivalente, por si Meta rechaza el interactivo (no se puede dejar a nadie sin respuesta). */
export function comoTexto(s: Saliente): string {
  switch (s.tipo) {
    case "texto":
      return s.texto;
    case "imagen":
    case "video":
      return s.pie ?? "";
    case "botones":
      return s.cuerpo;
    case "lista":
      return [s.cuerpo, ...s.secciones[0].filas.map((f) => `• ${f.titulo}${f.descripcion ? ` — ${f.descripcion.split(" · ")[0]}` : ""}`)].join("\n");
    case "cta":
      return `${s.cuerpo}\n${s.url}`;
    case "ubicacion":
      return s.cuerpo;
  }
}

const INGREDIENTE_DE_MIX = /^(pasas?( de uva)?|almendras?|caj[uú]|casta[nñ]as?( de caj[uú])?|nuez|nueces|girasol|man[ií]|avellanas?|pistachos?|d[aá]tiles|coco|banana|ar[aá]ndanos?|semillas?|zapallo|ch[ií]a|lino|s[eé]samo)$/i;

/**
 * «el mix con pasas, almendras, cajú y girasol»: un mix descripto por lo que trae, en un solo renglón (3 ingredientes o
 * más, todos de mix). Una lista de verdad («precio de: mix con cajú, harina de coco, cacao») trae otras cosas.
 */
export function mixNombradoPorLoQueTrae(texto: string): boolean {
  if (/\n|•/.test(texto.trim())) return false;
  const m = /\bm[ií]x(es)?\b(\s+(cl[aá]sico|tropical|premium|de frutos secos))?\s+con\s+([^.?!]*)/i.exec(texto);
  if (!m) return false;
  const corrida = m[4].split(/\s+(que|q|a|al|del|de \$|por|en|estaba|sale|esta)\b/i)[0];
  const partes = corrida.split(/\s*,\s*|\s+y\s+|\s+o\s+/).map((x) => x.trim().replace(/^(el|la|los|las|un|una)\s+/i, "")).filter(Boolean);
  return partes.length >= 3 && partes.every((x) => INGREDIENTE_DE_MIX.test(x));
}

/**
 * La persona mandó una LISTA de productos («precio de: dátiles, cacao, harina de coco…» o uno por renglón).
 * Devuelve los productos si son 3 o más; si no, []. Con lista, el vendedor contesta cada uno y el total.
 */
export function listaDeProductos(texto: string): string[] {
  // Una foto, un audio o un comprobante descripto no es una lista de compras (a Mireya, 30/10, su comprobante
  // se leyó como «Al alias acopio.saludable — no lo tenemos»).
  // Ojo: al vendedor le llega con etiquetas delante (<cliente>, <anuncio>…), así que se mira sin ellas
  // (a Vanesa, 31/10, su audio transcripto se contestó «Hola — no lo tenemos… Total $0»).
  const sinEtiquetas = texto.replace(/<(\w+)>[\s\S]*?<\/\1>/g, "");
  // Un video o una foto nuestra reenviada («[video·…] Así armamos tu mix… · Mix clásico con cajú $12.500») no es una
  // lista: a Laura (19/11) se le cotizó «Mix cervecero — A mano — no lo tenemos» y contestó «mucha IA ya me molesta».
  if (/^\s*\[(video|foto|imagen|audio)[·\]]/i.test(sinEtiquetas)) return [];
  if (/^\s*\[Mandó/.test(sinEtiquetas) || /\[Mandó (un audio|una foto|un archivo|el comprobante|un comprobante)/.test(texto)) return [];
  // El botón «Pedir por WhatsApp» de la web manda «Hola! Quiero pedir: • 1 × Kit semanal…: $ 25.000 (…) ¿Me ayudás con el
  // pedido?». Es un pedido armado, no una lista para cotizar: a Carla (18/11) el Kit semanal se le contestó «— no lo tenemos».
  if (/quiero pedir:\s*[\s\S]*?\d+\s*[×x]\s/i.test(sinEtiquetas) && /me ayud[aá]s con el pedido/i.test(sinEtiquetas)) return [];
  // «Consumo un mix de frutos secos que trae nuez, avellanas, almendras y cajú» describe UN mix hecho, no es una lista
  // (Cristian 18/11: se le cotizaron 4 kilos sueltos + mix de semillas y contestó «no me interesa si no es hecho el mix»).
  if (/\bm[ií]x(es)?\b[^\n.]{0,40}?\b(que|q|con)\s+(trae|tiene|tenga|lleva|viene)\b/i.test(sinEtiquetas)) return [];
  // «quería el mix con pasas, almendras, cajú y girasol que estaba a 12.500» es UN mix nombrado por lo que trae, no cuatro
  // kilos sueltos (14/12, Santiago: la clienta lo pidió así y el bot le volvió a mandar la lista por kilo).
  if (mixNombradoPorLoQueTrae(sinEtiquetas)) return [];
  // Cambiar un pedido no es pedir precios (Leonilde 30/11: «son 1kg de Mix, 1kg de Castañas, y ahora se, cambia las nueces
  // x los Dátiles» salió como lista con «Ahora se — no lo tenemos» y el mix de semillas; se enojó «ya estoy mal con tantos cambios»).
  if (/\b(cambi[aáeo]\w*|reemplaz\w*|en (lugar|vez) de|sac[aá](le|me)?)\b/i.test(sinEtiquetas)) return [];
  const limpio = sinEtiquetas
    .replace(/^[\s\S]*?(precios?|cu[aá]nto sale[n]?|cotiz[aá]me|necesito|quiero|busco)( saber)?( el| los)?( precios?)?( de| del)?\s*[:\-]?/i, (m) => (m.length < 80 ? "" : m))
    .replace(/\b(por|x)\s*(kg|kilo)\b/gi, "");
  const partes = limpio
    .split(/\n|,|;|•|\s-\s|\by\b(?=\s+[a-záéíóúñ])/i)
    .map((p) => p.replace(/^[\s\-*•\d.)]+/, "").replace(/[.?!¿¡]+$/, "").trim())
    // «pero NECESITO nueces» es un producto con muletilla delante (Gladys 16/11: se perdían las nueces).
    .map((p) => p.replace(/^(pero|y|tambi[eé]n)\s+/i, "").replace(/^(necesito|quiero|busco)\s+/i, "").trim())
    // «cuánto me sale», «dónde retiro» son preguntas, no productos (se contestaban «— no lo tenemos»).
    .filter((p) => p.length >= 3 && p.length <= 60 && !/^(hola|buen[oa]s?|gracias|sii?|pero|por ejemplo)\b/i.test(p))
    .filter((p) => !/^¿?\s*(cu[aá]nto|cu[aá]ndo|d[oó]nde|c[oó]mo|qu[eé]|hacen|tienen|env[ií]an)\b/i.test(p))
    // «pero soy jubilada» habla de la persona, no es un producto (Beatriz 22/11: salió «Soy jubilada — no lo tenemos»).
    .filter((p) => !/^(soy|estoy|somos|vivo|tengo|me encanta[n]?|me gusta[n]?)\b/i.test(p))
    // Muletillas y aclaraciones («ósea viejas», «ahora se», «no rancias»): Leonilde 30/11 recibió «Ósea viejas — no lo tenemos».
    .filter((p) => !/^(o\s?sea|ósea|ahora|no|ya|de acuerdo|ok|dale|bueno|nada m[aá]s)\b/i.test(p))
    // «Precio por favor.....gracias» es cortesía, no un producto (Cristian 18/11: salió «— no lo tenemos»).
    .filter((p) => !(claves(p).length > 0 && palabrasDeRespaldo(p).length === 0));
  return partes.length >= 3 ? partes.slice(0, 15) : [];
}

/** La lista armada por el código reemplaza la respuesta solo si al menos la mitad de lo pedido son productos que existen. */
export function listaDeVerdad(encontrados: number, pedidos: number): boolean {
  return encontrados > 0 && encontrados * 2 >= pedidos;
}

/**
 * Sin IA (sáb 14/11, anuncio «3 kilos, 3 recetas»): 5 charlas escribieron «Hola, vi el video del Trío y lo quiero»
 * entre las 15:17 y las 16:09 y las 5 recibieron «En un rato te escribe Santiago con los precios»; esperaron
 * entre 40 y 50 minutos el precio. Si el cliente nombra el Trío o vino de un anuncio con combo, sin IA igual
 * recibe el combo con precio, el link del carrito y la pregunta de la ciudad. La charla sigue pasando a Santiago.
 */
export function nombraElTrio(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  // 18/12: el Trío de Mixes es otro combo (trio-mixes.ts): «trío de mixes» no es el Trío de dátiles.
  if (pideTrioDeMixes(t)) return false;
  if (/\btrio\b/.test(t)) return true;
  // «el acopio x 3», «el de 3», «los 3 kilos» (Marta 18/11, anuncio «3 kilos, 3 recetas»: el bot le dijo «no lo tenemos»).
  // No cuenta si nombra un producto: «3 kilos de nuez», «x 3 kg de pasas».
  if (/\b(kilos?|kg)\s+de\b|cuotas?/.test(t)) return false;
  return /(\b(x|por)\s*3\b|\bel de (los )?3\b|\blos 3 (kilos|kg)\b|\b3 kilos,? 3 recetas\b)/.test(t);
}

/**
 * 5/12 (Cris 20:55 y María Claudia 22:39, anuncios «$24.000 = 3 kilos» y «3 kilos por $24.000»): la IA no contestó y,
 * como el título del anuncio no nombra el combo, recibieron «En un rato te escribimos» sin precio. Los anuncios de
 * «3 kilos» a $24.000 son el Trío: sin IA igual reciben el Trío con precio y la pregunta de la ciudad.
 * No cuenta el Kit (10 kg) ni la Despensa (4 kilos).
 */
export function anuncioDelTrio(texto: string): boolean {
  const t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!t.trim() || /\bkit\b|despensa|10 ?kg|4 kilos/.test(t)) return false;
  if (anuncioDeMixes(t)) return false; // 18/12: el anuncio del Trío de Mixes también dice «3 kilos»
  if (/\btrio\b/.test(t)) return true;
  // 9/12 (Martín): los anuncios nuevos de Santiago «3 kilos para todo el mes, en la puerta de tu casa» y «3 kilos a tu
  // casa: $34.900» (Córdoba, con envío) no dicen $24.000: sin IA, 10 clientes recibieron «En un rato te escribimos»
  // en vez del Trío, y la IA no sabía qué era «esto» en «¿Puedo obtener más información sobre esto?».
  // 1/1/2027: el anuncio que más vende («Para el desayuno, el mate o picar… 1 kg de dátiles, 1 kg de mix con cajú y 1 kg de
  // pasas») dice «desayuno» y no se reconocía: «Hola, precio?» quedaba en espera. Si nombra los tres productos, es el Trío.
  if (/\bdatiles\b/.test(t) && /\bmix\b/.test(t) && /\bpasas\b/.test(t) && !/avena|granola|semillas/.test(t)) return true;
  if (/\b3 (kilos|kg)\b/.test(t) && /(de la manana|desayuno|avena|granola)/.test(t)) return false;
  return /\b3 (kilos|kg)\b/.test(t) && /(24[.,]?000|29[.,]?900|34[.,]?900|\b3 recetas\b|todo el mes|tu casa|tu puerta|la puerta)/.test(t);
}

type ItemCombo = { producto: { producto: string; presentacion: string }; cantidad: number };

/** «1 kg de mix clásico con cajú y girasol, 1 kg de dátiles con carozo y 1 kg de pasas…» */
/** 30/11 (Keka): mientras faltan los dátiles, el combo se describe con la granola que va en su lugar. */
const EN_LUGAR_HOY = "granola tradicional, en lugar de los dátiles esta semana";
function conReemplazo(texto: string, enLugar = EN_LUGAR_HOY): string {
  return traeFaltante(texto) ? texto.replace(/d[aá]tiles?[^,(•]*/i, enLugar) : texto;
}

function listaQueTrae(items: ItemCombo[]): string {
  const trae = items
    .map((i) => {
      const cuanto = i.producto.presentacion.replace(/^x\s*/i, "").trim();
      const que = i.producto.producto.replace(/\s+x\s+\d.*$/i, "").trim();
      const q = que.charAt(0).toLowerCase() + que.slice(1);
      return conReemplazo(`${i.cantidad > 1 ? `${i.cantidad} x ` : ""}${cuanto ? `${cuanto} de ` : ""}${q}`);
    })
    .filter(Boolean);
  return trae.length > 1 ? `${trae.slice(0, -1).join(", ")} y ${trae[trae.length - 1]}` : trae[0] ?? "";
}

/**
 * «¿Qué frutos secos están en esos 3 kg?» (Rocío …6782, 20/11 20:01): sin IA le salió «En un rato te escribimos con los
 * precios» y esperó 3 h. Si pregunta qué trae y nombra el Trío / 3 kg / el combo, o se lo acabamos de ofrecer, se le
 * contesta la composición fija sin esperar a nadie.
 */
export function preguntaQueTraeElCombo(texto: string, historial: { de: string; texto: string }[]): boolean {
  const t = sinTildes(texto);
  const pregunta =
    /\bque (trae|tiene|viene|vienen|lleva|incluye|frutos secos|productos|hay|es lo que trae)\b/.test(t) ||
    /\bde que (es|son)\b|\bcuales (son|vienen|trae)\b|\bque contiene\b/.test(t);
  if (!pregunta) return false;
  if (nombraElTrio(texto) || /\b3 ?(kg|kilos?)\b|\bcombo\b|\bpromo(cion)?\b/.test(t)) return true;
  return historial.slice(-4).some((h) => h.de === "acopio" && /carrito\?p=c-trio|tr[ií]o/i.test(h.texto));
}

export function textoQueTraeSinIA(c: { combo: { slug?: string; nombre: string; precio: number; items: ItemCombo[] }; nombre: string | null; pesos: (n: number) => string }): string | null {
  if (!(c.combo.precio > 0) || !c.combo.items.length) return null;
  const nombreCombo = c.combo.nombre.split("·")[0].trim();
  const precio = c.combo.slug ? precioEnChat(c.combo.slug, c.combo.precio) : c.combo.precio;
  return `${c.nombre ? `${c.nombre}, el` : "El"} ${nombreCombo} trae ${listaQueTrae(c.combo.items)}: ${c.pesos(precio)} en total. ¿Te lo dejamos listo?`;
}

export function textoComboSinIA(c: {
  combo: { slug: string; nombre: string; precio: number; items: ItemCombo[] };
  conTransferencia: number | null;
  nombre: string | null;
  sinCargoDesde: number;
  /** 23/11: el envío que se cobra siempre en Carlos Paz (si hay, ya no se dice «sin cargo»). */
  envioZona?: number;
  sitio: string;
  pesos: (n: number) => string;
  /** 28/12 (Alejandro: «Para retirar dónde están?», Nely: «De dónde son?»): lo que escribió, para contestar eso en el mismo mensaje. */
  texto?: string;
}): string | null {
  // 8/12 (Silvia …2361, Roxii …6841, Elena, Guadi): sin IA el Trío salía a $30.000 (precio web) con el anuncio «3 kilos
  // por $24.000». En el chat el Trío lleva el precio del anuncio (PRECIO_CHAT), igual que la foto y el pedido.
  if (!(c.combo.precio > 0)) return null;
  const combo = { ...c.combo, precio: precioEnChat(c.combo.slug, c.combo.precio) };
  const nombreCombo = combo.nombre.split("·")[0].trim();
  const listaTrae = listaQueTrae(combo.items);
  // 10/12: un solo precio en todos lados (Santiago: «todo tiene que estar alineado»).
  const conTransferencia: number | null = null;
  const precio = conTransferencia ? `${c.pesos(conTransferencia)} pagando antes por transferencia, o ${c.pesos(combo.precio)} al recibir` : c.pesos(combo.precio);
  // 28/12 (Santiago: «no me gustan los links, te dije imágenes y botones»): sin link al carrito. El pedido se arma en el
  // chat: zona con un toque, dirección y listo. Córdoba y Carlos Paz van juntas (la base ahora es Córdoba).
  const llevamos = c.envioZona ? `te lo llevamos nosotros (envío ${c.pesos(c.envioZona)}) y lo pagás cuando te llega.` : "te lo llevamos nosotros y lo pagás cuando te llega.";
  const zona = c.texto && preguntaDondeEstan(c.texto) ? `Somos de Córdoba y no tenemos local para retirar: en Córdoba y Carlos Paz ${llevamos}` : `En Córdoba y Carlos Paz ${llevamos}`;
  return [
    `¡Hola${c.nombre ? ` ${c.nombre}` : ""}! El ${nombreCombo}${listaTrae ? ` trae ${listaTrae}` : ""}: ${precio}.`,
    zona,
    `¿De qué ciudad sos? ${MARCA_COMBO_SIN_IA} 👇`,
  ].join("\n");
}

/** Marca del primer mensaje del combo sin IA (para no mandarlo dos veces y saber que se ofreció). */
export const MARCA_COMBO_SIN_IA = "Tocá tu zona";

/** Los tres botones del primer mensaje: se atienden como si el cliente lo hubiera escrito (ciudad-sin-ia.ts). */
export const BOTONES_ZONA_SIN_IA: Boton[] = [
  { id: `${ID.opcion}Córdoba Capital`, titulo: "Córdoba Capital" },
  { id: `${ID.opcion}Carlos Paz`, titulo: "Carlos Paz y zona" },
  { id: `${ID.opcion}Otra ciudad`, titulo: "Otra ciudad" },
];

/**
 * Sin IA, después del Trío (sáb 14/11, anuncio «3 kilos, 3 recetas»): Carlos (Cabalango) escribió «¿Dónde están?
 * Vamos a buscarlo» y Mary contestó «El de 22.000» al precio; los dos recibieron «En un rato te escribe Santiago»
 * y esperaron 15 a 40 minutos. De 13 charlas del Trío, 3 preguntaron dónde estamos para ir a buscarlo (el tema
 * «retiro/local» está en 137 de 1.351 charlas). Sin IA el bot ya contesta las dos cosas: no hay local, te lo
 * llevamos (sin dar ninguna dirección), y si acepta el combo le pide calle, número y barrio. La charla sigue
 * pasando a Santiago.
 */
function sinTildes(texto: string): string {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function preguntaDondeEstan(texto: string): boolean {
  // 29/12 (Edelmira): «De done es».
  const t = sinTildes(texto).replace(/\b(done|dnde|dinde|dond|sonde)\b/g, "donde");
  // 1/1 (Daniel): «En qué parte de Córdoba están».
  if (/\b(que|cual) (parte|lugar|zona|barrio|lado)\b.*\b(estan|son|quedan?|se encuentran)\b/.test(t) && t.length < 80) return true;
  if (/^(hola )?(y )?((de|a) ?)?donde (es|sos|son|queda|quedan)[?¿ ]*$/.test(t.trim())) return true;
  return (
    /\bdonde (estan|esta el (negocio|local)|quedan?|los encuentro|se encuentran|es el (negocio|local))\b/.test(t) ||
    /\b(tu|su) direccion\b|\bdame (la|tu) direccion\b|\bdireccion del (local|negocio)\b/.test(t) ||
    /\b(me )?(pasa|pasas|pasame|pasan|mandame|mandas|decime|me das|me decis|cual es|me podes pasar|me pasarias) (la |el |tu |su )?(direccion|ubicacion|domicilio)\b/.test(t) ||
    /\bvoy yo\b|\bvamos nosotros\b/.test(t) ||
    // 2/1/2027 (Marta): «Donde compro ?» recibía la espera con el link.
    (/\bdonde (lo |la |los |las |se )?(compro|compra|compran|consigo|puedo (comprar|conseguir)\w*)\b/.test(t) && t.length < 60) ||
    // 28/12 (Talita, La Plata): «Hola de donde son?», «D donde son», «De que provincia», «Adonde estan ustedes», «tenes un lugar físico»
    // recibían la espera genérica con la IA sin crédito.
    /\b(de|d|desde) ?donde (son|sos|es|venden|envian|despachan|mandan|me escriben)\b|\bde que (provincia|ciudad|localidad|lugar|parte|zona) (son|sos)\b|^\W*de que provincia\W*$/.test(t) ||
    /\badonde (estan|quedan)\b|\bestan ubicad[oa]s\b|\b(tienen|tenes|hay) (un |algun )?(lugar|local) fisico\b/.test(t) ||
    /\b(tienen|hay) local\b/.test(t) ||
    // 29/12: «¡En qué lugar se encuentran» recibía la espera genérica.
    /\ben que (lugar|parte|ciudad|provincia|zona|localidad|barrio) (se encuentran|estan|quedan|se ubican|se encuentra|esta|queda)\b|\bdonde se (ubican|encuentra)\b/.test(t) ||
    // 22/11 (cristinalorca52, AS-162): «Hola, quiero la dirección. Gracias» pedía NUESTRA dirección «para ver si quiero
    // verlo personalmente»; contaba como domicilio y el bot creó un pedido al recibir «Va a quiero la dirección».
    // Lo mismo «Dirección x favor» (Naty, 22/11).
    /\b(quiero|quisiera|queria|necesito|me gustaria|podes darme|me podrias dar) (saber )?(la |su |tu )?(direccion|ubicacion)\b/.test(t) ||
    /^\W*(la )?(direccion|ubicacion) (x|por|porfa|por favor)\b/.test(t) ||
    /\b(verlo|verla|verlos|verlas|ver la mercaderia) (personalmente|en persona)\b/.test(t) ||
    /\b(retirar|retiro|lo retiro|paso a buscar|voy a buscar|vamos a buscar|ir a buscar|lo busco|voy personalmente)/.test(t) ||
    // 16/11 (Martín): «Puede transferir y después pasar a buscar», «Dirección para buscarlo mañana», «mañana paso por el negocio».
    /\b(pasar a buscar|pasamos a buscar|pasa a buscar|para buscarl[oa]|a buscarl[oa]|paso por el (negocio|local)|pasar por el (negocio|local))\b/.test(t)
  );
}

/** Quiere ir a buscarlo (no solo saber dónde estamos): no hay retiro; se le ofrece llevárselo a un domicilio (1/12, Santiago: sin YPF). */
export function quiereRetirar(texto: string): boolean {
  const t = sinTildes(texto);
  return /\b(retirar|retiro|lo retiro|paso a buscar|voy a buscar|vamos a buscar|ir a buscar|lo busco|voy personalmente|voy yo|vamos nosotros|pasar a buscar|pasamos a buscar|pasa a buscar|para buscarl[oa]|a buscarl[oa]|paso por el (negocio|local)|pasar por el (negocio|local))\b/.test(t);
}

/**
 * 28/12 (Blanca 11, Susana 11): «Presio donde están» desde Buenos Aires recibía «En Carlos Paz el envío cuesta $5.000 y lo
 * pagás al recibir» → «No se entiende la respuesta». Un celular de fuera de la provincia de Córdoba (característica que no
 * empieza con 35) no recibe el texto del reparto: se le dice que va por Vía Cargo con pago antes y se le pregunta la localidad.
 */
export function celularFueraDeCordoba(telefono?: string | null): boolean {
  const d = String(telefono ?? "").replace(/\D/g, "");
  if (!d.startsWith("549") || d.length < 12) return false;
  return !d.slice(3).startsWith("35");
}

export function textoDondeEstanSinIA(c: { nombre: string | null; sinCargoDesde: number; envioZona?: number; pesos: (n: number) => string; texto?: string; telefono?: string | null }): string {
  if (celularFueraDeCordoba(c.telefono)) {
    return [
      `¡Hola${c.nombre ? ` ${c.nombre}` : ""}! Somos de Córdoba: acá el reparto lo hacemos nosotros, y al resto del país lo mandamos por Vía Cargo o Correo Argentino.`,
      `Por Vía Cargo o Correo Argentino se paga antes por transferencia y el envío va a tu cargo. ¿De qué localidad sos?`,
    ].join("\n");
  }
  if (c.texto && quiereRetirar(c.texto)) {
    return [
      `¡Hola${c.nombre ? ` ${c.nombre}` : ""}! Somos de Córdoba y el reparto lo hacemos nosotros, de lunes a sábado desde el mediodía. Local a la calle todavía no tenemos.`,
      `Te lo llevamos a tu casa o a donde estés en Córdoba o Carlos Paz${c.envioZona ? ` (envío ${c.pesos(c.envioZona)})` : ""} y lo pagás cuando te llega. ¿De qué ciudad sos?`,
    ].join("\n");
  }
  return [
    `¡Hola${c.nombre ? ` ${c.nombre}` : ""}! Somos de Córdoba y el reparto lo hacemos nosotros, de lunes a sábado desde el mediodía.`,
    `${c.envioZona ? `En Córdoba Capital y Carlos Paz el envío cuesta ${c.pesos(c.envioZona)} y lo pagás al recibir` : `En Carlos Paz va sin cargo desde ${c.pesos(c.sinCargoDesde)}`} (localidades vecinas, con un cargo de envío; al resto del país, por Vía Cargo). ¿De qué ciudad sos? Si sos de acá, pasame calle, número y barrio así te lo agendo.`,
  ].join("\n");
}

/** Respuesta corta que toma el combo que le acabamos de ofrecer con link: «lo quiero», «sí», «dale», «el de 22.000», «ese». */
export function aceptaComboOfrecido(texto: string, historial: { de: string; texto: string }[]): boolean {
  const ultimoNuestro = [...historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  if (!/carrito\?p=c-/.test(ultimoNuestro) && !ultimoNuestro.includes(MARCA_COMBO_SIN_IA)) return false;
  const t = sinTildes(texto).replace(/[!¡.?¿,]/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.length > 40) return false;
  return /^(s+i+|si+ quiero|dale|lo quiero|quiero|lo tomo|me interesa|ese|esa|el de \$? ?[\d.]+|ese de \$? ?[\d.]+|ok|bueno|listo|joya|va)( .*)?$/.test(t) && !/\bno\b/.test(t);
}

export function textoPideDireccionSinIA(nombre: string | null): string {
  // 28/12: «lo quiero» sin haber dicho la ciudad. Antes se pedía la dirección dando por hecho Carlos Paz; a los de otra
  // provincia eso les prometía un reparto que no existe. Primero la ciudad.
  return `¡Genial${nombre ? ` ${nombre}` : ""}! ¿De qué ciudad sos? En Córdoba y Carlos Paz te lo llevamos nosotros y lo pagás cuando te llega; al resto del país va por Vía Cargo o Correo Argentino.`;
}
