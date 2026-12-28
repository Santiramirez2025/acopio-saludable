// 18/12 (Santiago: «timing más humano, sin hacerlo más lento para vender»). Puro.
// Cómo sale una tanda de mensajes: primero el texto, después la foto o el video, al final los botones; un texto
// largo se parte en 2 o 3 mensajes por párrafo, y entre uno y otro hay 2 a 4 s según el largo, como alguien que tipea.
import type { Saliente } from "./whatsapp-interactivo";

export const LARGO_PARA_PARTIR = 300;
const MAX_PARTES = 3;
export const PAUSA_MIN_MS = 3500; // 28/12: entre mensajes de una tanda, como alguien que escribe el siguiente
export const PAUSA_MAX_MS = 6000;
/** Tope de todas las pausas entre mensajes de una misma tanda, para no acercarse al límite de la función. */
export const PAUSAS_TOPE_MS = 16000;

const grupo = (m: Saliente) => (m.tipo === "texto" ? 0 : m.tipo === "imagen" || m.tipo === "video" ? 1 : 2);

/** Parte un texto largo por párrafos en hasta 3 mensajes parejos. Un texto corto, o sin párrafos, queda igual. */
export function partirTexto(t: string): string[] {
  const texto = t.trim();
  if (texto.length <= LARGO_PARA_PARTIR) return [texto];
  const parrafos = texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (parrafos.length < 2) return [texto];
  const n = Math.min(MAX_PARTES, parrafos.length, Math.ceil(texto.length / LARGO_PARA_PARTIR));
  const meta = texto.length / n;
  const partes: string[] = [];
  let actual: string[] = [];
  let largo = 0;
  parrafos.forEach((p, i) => {
    const quedan = parrafos.length - i;
    const faltanPartes = n - partes.length;
    if (actual.length && (largo >= meta || quedan < faltanPartes) && partes.length < n - 1) {
      partes.push(actual.join("\n\n"));
      actual = [];
      largo = 0;
    }
    actual.push(p);
    largo += p.length;
  });
  if (actual.length) partes.push(actual.join("\n\n"));
  return partes;
}

/** Ordena la tanda (texto → foto/video → botones, sin cambiar el orden dentro de cada grupo) y parte lo largo. */
export function ordenarYPartir(salientes: Saliente[]): Saliente[] {
  const ordenados = salientes.map((m, i) => ({ m, i })).sort((a, b) => grupo(a.m) - grupo(b.m) || a.i - b.i).map((x) => x.m);
  const out: Saliente[] = [];
  for (const m of ordenados) {
    if (m.tipo === "texto") {
      for (const t of partirTexto(m.texto)) out.push({ tipo: "texto", texto: t });
    } else if ((m.tipo === "botones" || m.tipo === "cta" || m.tipo === "lista") && m.cuerpo.length > LARGO_PARA_PARTIR) {
      // El texto va antes y los botones quedan con la última parte (la pregunta), como el cuerpo.
      const parrafos = m.cuerpo.trim().split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      if (parrafos.length < 2) {
        out.push(m);
        continue;
      }
      for (const t of partirTexto(parrafos.slice(0, -1).join("\n\n"))) out.push({ tipo: "texto", texto: t });
      out.push({ ...m, cuerpo: parrafos[parrafos.length - 1] });
    } else out.push(m);
  }
  return out;
}

const largoDe = (m: Saliente) => (m.tipo === "texto" ? m.texto.length : m.tipo === "imagen" || m.tipo === "video" ? 0 : m.cuerpo.length);

/** Cuánto esperar antes de mandar este mensaje, si no es el primero de la tanda: 2 a 4 s según su largo. */
export function pausaEntreMs(m: Saliente): number {
  const x = Math.min(1, largoDe(m) / LARGO_PARA_PARTIR);
  return Math.round(PAUSA_MIN_MS + x * (PAUSA_MAX_MS - PAUSA_MIN_MS));
}

/** Las pausas de toda la tanda (la primera es 0: esa la pone la demora humana), con el tope total. */
export function pausasDeTanda(salientes: Saliente[]): number[] {
  let total = 0;
  return salientes.map((m, i) => {
    if (i === 0) return 0;
    const p = Math.min(pausaEntreMs(m), Math.max(0, PAUSAS_TOPE_MS - total));
    total += p;
    return p;
  });
}

/** 19/12 (Claudia AS-00339): «… te escribe antes de llegar. Como es departamento,» salió cortado. Si el texto termina
 * colgado (coma, dos puntos o una palabra de enlace), se corta en la última frase completa. Si no hay una, queda igual. */
export function sinFraseColgada(t: string): string {
  const x = t.trimEnd();
  if (!/([,;:]|\b(y|o|que|de|del|con|como|para|por|en|a|la|el|los|las|si|pero|porque))$/i.test(x)) return t;
  const m = x.match(/^[\s\S]*[.!?¡¿…🙌🙂😊💚🙏]/u);
  return m && m[0].trim().length >= 10 ? m[0].trim() : t;
}
