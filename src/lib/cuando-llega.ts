// 29/12 (Santiago, por Rosanna AS-00412: «¿me podés decir a qué hora llega?»): con un pedido ya tomado, la pregunta por la
// hora se contesta siempre, con el motivo real de la demora. Nada inventado: «estamos con Córdoba» solo si hoy quedan
// entregas en Córdoba. La hora exacta no se promete: el cadete escribe 5 minutos antes.

const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

/** Pregunta por la llegada de un pedido que ya hizo. */
export function preguntaCuandoLlega(texto: string): boolean {
  const t = limpio(texto);
  if (!t || t.length > 140) return false;
  if (/\b(quiero|agreg\w*|sumame|cancel\w*|suspend\w*|precio|cuanto sale|cuesta)\b/.test(t)) return false;
  return (
    /\b((a )?(que|q) hora|cuando|en cuanto|(que|q) horario)\b.*\b(lleg\w*|vien\w*|ven(is|dran)|pasa\w*|tra(en|es|igo)|entreg\w*|mandan|est(an|aran)|seria)\b/.test(t) ||
    /\b((me )?l[oa]s? (traen|entregan|mandan|llevan) hoy|hoy (me )?l[oa] (traen|entregan)|llega hoy|falta(n)? mucho|ya (vienen|salieron|salio|estan (viniendo|en camino|llegando))|van a venir|vienen hoy|siguen viniendo|sigo esperando|(los|te|lo) (estoy|sigo) esperando|todavia no (llego|vino|vinieron|paso|pasaron|llegaron)|no (llego|vino|vinieron|llegaron) (nadie|nada|todavia|el pedido))\b/.test(t)
  );
}

export function respuestaCuandoLlega(c: { texto: string; dia: "hoy" | "manana" | "otro" | "sin-dia"; hora: number; esCordoba: boolean; quedanEnCordoba: number }): string | null {
  if (!preguntaCuandoLlega(c.texto)) return null;
  const fin = "El cadete te escribe 5 minutos antes de llegar.";
  if (c.dia === "manana") return `Te lo llevamos mañana, desde el mediodía. ${fin}`;
  if (c.dia !== "hoy" || c.hora >= 21) return null; // otro día o ya es tarde: lo contesta una persona
  if (c.hora < 13) return `Hoy salimos a repartir desde el mediodía. ${fin} ¿Hasta qué hora vas a estar?`;
  const motivo = !c.esCordoba && c.quedanEnCordoba > 0 ? "Hoy el recorrido va primero por Córdoba y después para tu zona, así que vamos a llegar un poco más tarde." : "Estamos en pleno recorrido y venimos un poco demorados, pero hoy pasamos.";
  return `${motivo} Perdón por la espera. ${fin} ¿Hasta qué hora vas a estar?`;
}
