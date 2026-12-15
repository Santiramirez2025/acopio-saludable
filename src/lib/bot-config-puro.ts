// Textos clave del bot y la demora con «escribiendo…», editables desde el panel (/admin/bot). 15/12 (Santiago): poder
// cambiar lo que dice el bot sin esperar un deploy. Puro: sin base. Si no hay nada guardado, rigen los textos de fábrica,
// que son exactamente los que el bot decía hasta ahora. «{nombre}» pone «, Ana» si sabemos el nombre y nada si no.

export const TEXTOS_BOT = {
  reclamoProducto: {
    titulo: "Reclamo de alguien que ya recibió el pedido (pasa a una persona)",
    fabrica: "Uy, perdón{nombre}. Lo veo ya con el equipo y te escribo hoy por acá.",
  },
  reclamoPersona: {
    titulo: "Reclamo por la entrega o la atención (pasa a una persona)",
    fabrica: "Uy, perdón{nombre} 🙏 Ya lo estoy viendo con el equipo y te escribimos por acá.",
  },
  noEntiendePerdon: {
    titulo: "«No te entiendo»: primera línea cuando el bot se explica de nuevo",
    fabrica: "Perdón, me expliqué mal 🙏",
  },
  noEntiendeOtraVez: {
    titulo: "«No te entiendo» por segunda vez (pasa a una persona)",
    fabrica: "Perdón{nombre} 🙏 Ya te escribe alguien del equipo por acá para ayudarte.",
  },
  rechazaPromo: {
    titulo: "Dice que no a una promo o un mensaje nuestro",
    fabrica: "¡Dale{nombre}! Cuando quieras, nos escribís por acá 💚",
  },
} as const;

export type ClaveTexto = keyof typeof TEXTOS_BOT;
export const CLAVES_TEXTO = Object.keys(TEXTOS_BOT) as ClaveTexto[];

export type BotConfig = {
  textos: Record<ClaveTexto, string>;
  /** Con «escribiendo…», lo que tarda en contestar: la respuesta corta tarda el mínimo y la larga el máximo (demora-humana.ts). */
  demoraMinSeg: number;
  demoraMaxSeg: number;
};

/** De fábrica, 2 a 6 s (PR 710). Tope 8 s, para que nunca se acerque al límite de la función. */
export const DEMORA_FABRICA = { min: 2, max: 6 } as const;
export const DEMORA_TOPE_SEG = 8;
export const TEXTO_MAX = 300;

export function configDeFabrica(): BotConfig {
  return { textos: Object.fromEntries(CLAVES_TEXTO.map((k) => [k, TEXTOS_BOT[k].fabrica])) as Record<ClaveTexto, string>, demoraMinSeg: DEMORA_FABRICA.min, demoraMaxSeg: DEMORA_FABRICA.max };
}

/** Pone el nombre donde dice {nombre}: «, Ana» o nada. */
export function conNombre(plantilla: string, nombre: string | null): string {
  return plantilla.replaceAll("{nombre}", nombre ? `, ${nombre}` : "");
}

/** Valida lo que llega del panel. Devuelve la config lista o la lista de problemas (nada se guarda a medias). */
export function validarBotConfig(entrada: unknown): { ok: true; config: BotConfig } | { ok: false; errores: string[] } {
  const e = (entrada ?? {}) as { textos?: Record<string, unknown>; demoraMinSeg?: unknown; demoraMaxSeg?: unknown };
  const errores: string[] = [];
  const base = configDeFabrica();
  const textos = { ...base.textos };
  for (const k of CLAVES_TEXTO) {
    const v = e.textos?.[k];
    if (v === undefined || v === null || v === "") continue;
    if (typeof v !== "string") { errores.push(`${TEXTOS_BOT[k].titulo}: tiene que ser texto`); continue; }
    const t = v.trim();
    if (t.length < 2) errores.push(`${TEXTOS_BOT[k].titulo}: está vacío`);
    else if (t.length > TEXTO_MAX) errores.push(`${TEXTOS_BOT[k].titulo}: tiene más de ${TEXTO_MAX} letras`);
    else if (/\{(?!nombre\})/.test(t)) errores.push(`${TEXTOS_BOT[k].titulo}: lo único que va entre llaves es {nombre}`);
    else textos[k] = t;
  }
  const segundos = (v: unknown, fabrica: number, nombre: string) => {
    if (v === undefined || v === null || v === "") return fabrica;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > DEMORA_TOPE_SEG || Math.round(n * 2) !== n * 2) {
      errores.push(`${nombre}: tiene que ser de 0 a ${DEMORA_TOPE_SEG} segundos (se puede medio segundo)`);
      return fabrica;
    }
    return n;
  };
  const demoraMinSeg = segundos(e.demoraMinSeg, DEMORA_FABRICA.min, "La demora mínima");
  const demoraMaxSeg = segundos(e.demoraMaxSeg, DEMORA_FABRICA.max, "La demora máxima");
  if (demoraMinSeg > demoraMaxSeg) errores.push("La demora mínima no puede ser más que la máxima");
  return errores.length ? { ok: false, errores } : { ok: true, config: { textos, demoraMinSeg, demoraMaxSeg } };
}

/** Lee lo guardado en la base; si está roto o falta algo, completa con los de fábrica. */
export function leerConfigGuardada(detalle: string | null | undefined): BotConfig {
  if (!detalle) return configDeFabrica();
  try {
    const r = validarBotConfig(JSON.parse(detalle));
    return r.ok ? r.config : configDeFabrica();
  } catch {
    return configDeFabrica();
  }
}
