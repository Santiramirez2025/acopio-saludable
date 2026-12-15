// Las verificaciones de «Probar bot» (probar-bot.ts), puras: reciben lo que devolvió el simulador y dicen ✓ o ✗ y por
// qué. Separadas para poder probarlas sin base ni modelo (probar-bot.test.ts).
import type { SalidaSimulada } from "./simular-charla";
import { demoraHumanaMs, faltaEsperarMs } from "./demora-humana";
import { diaPedidoPorCliente, textoSalidaRepartoPedida } from "./salida-reparto";
import { automaticoActivo, APAGADOS_POR_DEFECTO } from "./automaticos";
import { conPedidoDeUbicacion } from "./falta-direccion";
import { textoParaPanel, type Saliente } from "./whatsapp-interactivo";
import { conNombre, DEMORA_FABRICA, type BotConfig } from "./bot-config-puro";

export type ResultadoCaso = { id: string; titulo: string; ok: boolean; detalle: string; vio: string[] };

// Lunes 14/12/2026 a las 20 h de Argentina: pasó el corte, así «mañana» y «el jueves» son días distintos.
export const LUNES_NOCHE = Date.parse("2026-12-14T23:00:00Z");

const DIAS_SEMANA = /\b(hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo)\b/i;
const tieneBotones = (s: SalidaSimulada | undefined) => !!s?.salientes?.some((x) => x.tipo === "botones" || x.tipo === "lista");
const ultimo = (r: SalidaSimulada[]) => r[r.length - 1];
const unido = (s: SalidaSimulada | undefined) => (s?.vio ?? []).join("\n");

// ——— Verificaciones (puras: se prueban en probar-bot.test.ts) ———

export function verificarReclamo(r: SalidaSimulada[], cfg: BotConfig): Omit<ResultadoCaso, "id" | "titulo"> {
  const s = ultimo(r);
  const t = unido(s);
  const esperado = conNombre(cfg.textos.reclamoPersona, null);
  if (!s?.derivar) return { ok: false, detalle: "No pasó la charla a una persona", vio: s?.vio ?? [] };
  if (t.trim() !== esperado) return { ok: false, detalle: `Esperaba el texto de reclamo («${esperado}»)`, vio: s.vio };
  if (DIAS_SEMANA.test(t) || /video|https?:/i.test(t)) return { ok: false, detalle: "Promete un día o manda video/link en un reclamo", vio: s.vio };
  return { ok: true, detalle: "Pasa a una persona con el texto corto, sin día ni video", vio: s.vio };
}

export function verificarAnuncio(r: SalidaSimulada[]): Omit<ResultadoCaso, "id" | "titulo"> {
  const s = r[0];
  const t = unido(s);
  if (!t.trim()) return { ok: false, detalle: "No contestó el primer mensaje", vio: [] };
  if (!/carlos paz/i.test(t) && !/env[ií]o|\$\s?\d/i.test(t)) return { ok: false, detalle: "No contestó lo que preguntó (el envío a Carlos Paz)", vio: s.vio };
  return { ok: true, detalle: "Contesta lo que escribió en el primer mensaje", vio: s.vio };
}

export function verificarListaSinTrio(r: SalidaSimulada[]): Omit<ResultadoCaso, "id" | "titulo"> {
  const s = ultimo(r);
  const t = unido(s);
  if (!t.trim()) return { ok: false, detalle: "No mandó la lista", vio: [] };
  if (/\btr[ií]o\b/i.test(t)) return { ok: false, detalle: "La lista de precios trae el Trío", vio: s.vio };
  return { ok: true, detalle: "La lista no trae el Trío", vio: s.vio };
}

export function verificarNoEntiende(r: SalidaSimulada[], cfg: BotConfig): Omit<ResultadoCaso, "id" | "titulo"> {
  const s = ultimo(r);
  const t = unido(s);
  if (s?.derivar) return { ok: false, detalle: "Lo pasó a una persona en vez de explicarse de nuevo", vio: s.vio };
  const perdon = cfg.textos.noEntiendePerdon.replace(/[^\p{L}\s]/gu, "").trim().toLowerCase();
  if (!t.toLowerCase().includes("perd") && !t.toLowerCase().includes(perdon)) return { ok: false, detalle: "No arranca pidiendo perdón por explicarse mal", vio: s?.vio ?? [] };
  if (!tieneBotones(s)) return { ok: false, detalle: "No trae botones para seguir", vio: s?.vio ?? [] };
  return { ok: true, detalle: "Se explica de nuevo, simple y con botones, sin derivar", vio: s?.vio ?? [] };
}

export function verificarSinAutomaticos(r: SalidaSimulada[], cfg: BotConfig, env: Record<string, string | undefined>): Omit<ResultadoCaso, "id" | "titulo"> {
  const prendidos = [...APAGADOS_POR_DEFECTO].filter((n) => automaticoActivo(n, env));
  const s = ultimo(r);
  const t = unido(s);
  const esperado = conNombre(cfg.textos.rechazaPromo, null);
  if (prendidos.length) return { ok: false, detalle: `Están prendidos en Vercel: ${prendidos.join(", ")}`, vio: s?.vio ?? [] };
  if (t.trim() !== esperado || tieneBotones(s)) return { ok: false, detalle: "Al «no, gracias» a una promo le insiste o le ofrece algo", vio: s?.vio ?? [] };
  return { ok: true, detalle: "Los automáticos que molestan están apagados y al «no, gracias» no se le insiste", vio: s?.vio ?? [] };
}

export function verificarDiaEntrega(ahoraMs: number): Omit<ResultadoCaso, "id" | "titulo"> {
  const pidio = diaPedidoPorCliente(["Hola", "me lo podés traer el jueves?"], ahoraMs);
  const t = textoSalidaRepartoPedida(ahoraMs, pidio);
  const vio = [`Cliente: «me lo podés traer el jueves?» → el bot dice: «${t}»`];
  if (!/jueves/i.test(t) || /mañana|martes/i.test(t)) return { ok: false, detalle: "No respeta el día que pidió el cliente", vio };
  return { ok: true, detalle: "Respeta el día que pidió el cliente, con fecha", vio };
}

export function verificarSinDireccion(): Omit<ResultadoCaso, "id" | "titulo"> {
  const respuesta: Saliente[] = [{ tipo: "texto", texto: "¡Sí! Lleva la Alacena con nuez." }];
  const out = conPedidoDeUbicacion(respuesta, { hayPedido: true, tieneCalle: false, estado: "PENDIENTE_PAGO", derivar: false, textoCliente: "Lleva nuez la alacena?", ultimoNuestro: "¡Ya casi! Te anoté el pedido" });
  const vio = out.map(textoParaPanel);
  if (!out.some((x) => x.tipo === "ubicacion")) return { ok: false, detalle: "Con el pedido sin dirección no pide la ubicación", vio };
  return { ok: true, detalle: "Pide la ubicación con el botón, en la misma respuesta", vio };
}

export function verificarEspera(cfg: BotConfig): Omit<ResultadoCaso, "id" | "titulo"> {
  const min = cfg.demoraMinSeg * 1000;
  const max = cfg.demoraMaxSeg * 1000;
  const casos = [["«¡Sí! Te lo llevo el martes.»", 30], ["una respuesta mediana", 200], ["una respuesta larga, con la lista", 600]] as const;
  const ms = casos.map(([, largo]) => demoraHumanaMs(largo, min, max));
  const vio = [
    `Con «escribiendo…», contesta en ${cfg.demoraMinSeg} a ${cfg.demoraMaxSeg} s según el largo${cfg.demoraMinSeg === DEMORA_FABRICA.min && cfg.demoraMaxSeg === DEMORA_FABRICA.max ? " (de fábrica)" : " (cargado en el panel)"}`,
    ...casos.map(([t], i) => `${t} → tarda ${(ms[i] / 1000).toFixed(1).replace(".0", "")} s`),
    `Si pensar ya tardó más, sale enseguida: ${faltaEsperarMs(0, 9000, 600, min, max) / 1000} s de más`,
  ];
  if (ms[0] !== min || ms[2] !== max || !(ms[1] >= min && ms[1] <= max)) return { ok: false, detalle: "La demora no respeta el mínimo y el máximo cargados", vio };
  if (faltaEsperarMs(0, 9000, 600, min, max) !== 0) return { ok: false, detalle: "Espera de más cuando la respuesta ya tardó", vio };
  return { ok: true, detalle: "La demora va del mínimo al máximo según el largo y no se suma a lo que ya tardó", vio };
}

