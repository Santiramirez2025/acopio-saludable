// Recompra: lo puro (sin base), para probarlo.

export type ItemRecompra = { codigo: string; producto: string; presentacion: string; cantidad: number; comboSlug: string | null };

const NOMBRE_COMBO: Record<string, string> = {
  "trio-de-frutos-secos": "el Trío de frutos secos",
  "despensa-4-kilos": "la Despensa de 4 kilos",
  "despensa-chica": "la Despensa chica de 2 kilos",
  "alacena-de-frutos-secos": "la Alacena de frutos secos",
  "mixes-del-mes": "los Mixes del mes",
  "pan-dulce-casero": "el Kit Pan Dulce casero",
  "mesa-navidena": "la Mesa navideña",
  "regalo-navideno": "la Bolsa regalo navideña",
};

/**
 * Los pedidos guardan el nombre con el que se vendieron. Antes del 3/11 los dátiles se llamaban «Deglet Nour (Argelia)»,
 * y la política ya no lo permite: la recompra nombra lo que vendemos hoy, en la plantilla y en la nota para el vendedor.
 */
export function nombreVigente(producto: string): string {
  return /deglet|argelia/i.test(producto) ? "Dátiles con carozo" : producto;
}

/** 1/1 (Roberto, AS-00228): el 1 de enero le salió «¿te armo lo mismo?» por un Kit Regalo de Navidad. Lo navideño solo en noviembre y diciembre. */
export function fueraDeTemporada(items: ItemRecompra[], hoyMs: number): boolean {
  const mes = new Date(hoyMs - 3 * 3600_000).getUTCMonth();
  return mes < 10 && items.some((i) => /navid|regalo|pan dulce/i.test(`${i.producto} ${i.comboSlug ?? ""}`));
}

/** Lo que va en la plantilla: corto. Si fue un combo, el nombre del combo; si no, los 2 primeros productos. */
export function resumenPedido(items: ItemRecompra[]): string {
  const combos = [...new Set(items.map((i) => i.comboSlug).filter((s): s is string => Boolean(s)))];
  if (combos.length === 1 && items.every((i) => i.comboSlug)) return NOMBRE_COMBO[combos[0]] ?? "tu combo";
  const nombres = items.map((i) => nombreVigente(i.producto).toLowerCase().replace(/\s+/g, " ").trim());
  if (nombres.length <= 2) return `tu pedido (${nombres.join(" y ")})`;
  return `tu pedido (${nombres.slice(0, 2).join(", ")} y más)`;
}

/** Lo que queda en la charla para que el vendedor arme lo mismo con los códigos exactos. */
export function textoRecompra(o: { numero: string; id: number; nombre: string; items: ItemRecompra[]; direccion: string; total: string }): string {
  const combos = [...new Set(o.items.map((i) => i.comboSlug).filter((s): s is string => Boolean(s)))];
  const sueltos = o.items.filter((i) => !i.comboSlug);
  const lineas = [
    ...combos.map((s) => `combo slug ${s} x 1`),
    ...sueltos.map((i) => `codigo ${i.codigo} · ${nombreVigente(i.producto)} ${i.presentacion} x ${i.cantidad}`),
  ];
  return (
    `[Recompra pedido ${o.numero} (id ${o.id})] Hola ${o.nombre}, te escribimos de Acopio Saludable. Hace unas semanas te llevamos ${resumenPedido(o.items)}. ¿Te armo lo mismo para este mes? ` +
    `[Botones: Sí, lo mismo · Quiero cambiar algo · Ahora no] ` +
    `[Para el vendedor: pedido anterior (total ${o.total}): ${lineas.join("; ")}. Dirección anterior: ${o.direccion}.]`
  );
}

/**
 * EN ESPERA (Martín 7/11, con la respuesta de Pablo del 7/11 8:10): sin dato de almendra en casa no se aseguran los dos
 * mixes con cajú, y por eso tampoco la Despensa ni la Alacena. A esos clientes no se les pregunta «¿te armo lo mismo?»
 * hasta que entre la almendra: si dicen que sí y pagan, no podemos fallarle a alguien que ya volvió.
 * No se pierden: la ventana de recompra llega a 35 días, así que salen cuando esto vuelva a false.
 */
export const RECOMPRA_EN_ESPERA_ACTIVA = false; // Santiago 12/11 21:47: volvió la almendra (Nico 13/11: el bot seguía diciendo «lo estamos reponiendo», casos Ale y Marga)
const COMBOS_EN_ESPERA = new Set(["despensa-4-kilos", "despensa-chica", "alacena-de-frutos-secos", "mixes-del-mes"]);

/**
 * ALMENDRA SUELTA (Nico 10/11, caso real AS-00012, $63.160): la recompra de las 10:40 AR le preguntó «¿te armo lo
 * mismo?» a un cliente que llevó almendras non pareil + nuez + cajú. Sin almendra en casa, un «Sí, lo mismo» cobraba
 * algo que no podemos llevar. La almendra suelta queda en espera igual que los mixes con cajú (solo la que se vende
 * como almendra: la granola «con almendras» viene hecha y no depende de esto).
 */
export function esAlmendraSuelta(nombre: string): boolean {
  return /^almendras?\b/i.test(nombre.trim());
}

export function recompraEnEspera(items: ItemRecompra[], activa = RECOMPRA_EN_ESPERA_ACTIVA): boolean {
  if (!activa) return false;
  return items.some(
    (i) => (i.comboSlug && COMBOS_EN_ESPERA.has(i.comboSlug)) || (/^mix\b/i.test(i.producto) && /caj[uú]/i.test(i.producto)) || esAlmendraSuelta(i.producto),
  );
}

/**
 * EL BOT TAMPOCO COBRA LO QUE NO ASEGURAMOS (Martín 8/11, hallazgo de Nico del 7/11, caso …6653): con el interruptor
 * de arriba en true, la recompra ya no ofrecía la Despensa, pero el vendedor igual la cotizaba con los botones de pago.
 * Mientras siga en true, si el pedido armado trae Despensa, Alacena, Mixes del mes o un mix con cajú, eso sale del
 * pedido y entra lo que sí sale seguro (dátiles con carozo, mix de semillas y pasas, 1 kg c/u: los 3 kilos, que
 * además pasan los filtros de Ana). Los precios los pone el servidor, como siempre.
 */
export const ALTERNATIVA_SEGURA: { tipo: "producto"; id: string; cantidad: number }[] = [
  { tipo: "producto", id: "LG-DATIL", cantidad: 1 },
  { tipo: "producto", id: "LG-MIXSEM", cantidad: 1 },
  { tipo: "producto", id: "TG-PASAS", cantidad: 1 },
];

type LineaArmada = { tipo: "producto" | "combo"; id: string; cantidad: number };

export function lineaEnEspera(l: { tipo: "producto" | "combo"; id: string; nombre: string }): boolean {
  return l.tipo === "combo"
    ? COMBOS_EN_ESPERA.has(l.id)
    : (/^mix\b/i.test(l.nombre) && /caj[uú]/i.test(l.nombre)) || esAlmendraSuelta(l.nombre);
}

/** Lo que queda para cotizar y los nombres de lo que se sacó. Sin nada en espera, devuelve las mismas líneas. */
export function sinLoEnEspera<L extends LineaArmada>(
  lineas: L[],
  cotizadas: { tipo: "producto" | "combo"; id: string; nombre: string }[],
  activa = RECOMPRA_EN_ESPERA_ACTIVA,
): { lineas: LineaArmada[]; quitados: string[] } {
  if (!activa) return { lineas, quitados: [] };
  const fuera = cotizadas.filter(lineaEnEspera);
  if (!fuera.length) return { lineas, quitados: [] };
  const clave = (l: { tipo: string; id: string }) => `${l.tipo}|${l.id}`;
  const sacar = new Set(fuera.map(clave));
  const quedan: LineaArmada[] = lineas.filter((l) => !sacar.has(clave(l)));
  // Si solo salió almendra suelta y queda algo en el pedido (nuez, cajú…), no se le suman los 3 kilos: se cobra el resto.
  const soloAlmendra = fuera.every((f) => f.tipo === "producto" && esAlmendraSuelta(f.nombre));
  if (soloAlmendra && quedan.length) return { lineas: quedan, quitados: [...new Set(fuera.map((f) => f.nombre))] };
  for (const a of ALTERNATIVA_SEGURA) if (!quedan.some((l) => clave(l) === clave(a))) quedan.push({ ...a });
  return { lineas: quedan, quitados: [...new Set(fuera.map((f) => f.nombre))] };
}

/** El texto que reemplaza al del modelo cuando hubo que cambiar el pedido: de frente, sin culpa y con el cierre. */
export function textoEnEspera(quitados: string[]): string {
  const resto = quitados.filter((q) => !esAlmendraSuelta(q));
  const conAlmendra = resto.length < quitados.length;
  if (!resto.length) {
    return "Te cuento algo antes de cobrarte: la almendra la estamos reponiendo, y no te quiero cobrar algo que no te pueda llevar. Te armé lo que sí sale seguro esta semana 👇";
  }
  const que = resto.length === 1 ? resto[0] : `${resto.slice(0, -1).join(", ")} y ${resto.at(-1)}`;
  const extra = conAlmendra ? " (la almendra suelta también)" : "";
  return `Te cuento algo antes de cobrarte: ${que} lleva el mix con cajú, que lo estamos reponiendo${extra}, y no te quiero cobrar algo que no te pueda llevar. Te armé lo que sí sale seguro esta semana 👇`;
}

/**
 * CARRITO POR DEFECTO SIN ALMENDRA (Martín 9/11, propuesta de Nico y orden de Laura del 9/11): con el interruptor de
 * espera en true (no hay almendra asegurada), la Alacena y los mixes con cajú no se proponen de entrada. Si la persona
 * no nombró productos, el carrito armado son los 3 kilos seguros (dátiles con carozo, mix de semillas y pasas), que
 * pasan los filtros de Ana (33,7% bruto / 18,5% contribución por transferencia). Antes, el modelo proponía la Alacena y
 * sinLoEnEspera la cambiaba después: el cliente veía un combo y recibía otro. Se vuelve atrás solo, con el interruptor.
 */
export function textosPorDefecto(espera = RECOMPRA_EN_ESPERA_ACTIVA) {
  return espera
    ? {
        gama: "los dátiles con carozo, las pasas, el mix de semillas y la nuez",
        carrito: "los 3 kilos que salen seguro esta semana: dátiles con carozo, mix de semillas y pasas, 1 kg de cada uno (buscar_productos y el total de las herramientas); no propongas la Alacena, la Despensa ni mixes con cajú, que los estamos reponiendo",
        corto: "los 3 kilos: dátiles con carozo, mix de semillas y pasas",
        caro: "bajá a medio kilo de lo que eligió o a uno solo de los 3 kilos",
      }
    : {
        gama: "un mix, la nuez, la almendra y el cajú",
        carrito: "la Alacena de frutos secos (recomendar_combo: precio y qué trae, con la cantidad de cada cosa)",
        corto: "la Alacena",
        caro: "bajá al Mix Clásico con cajú y girasol de 1 kg o a medio kilo",
      };
}
