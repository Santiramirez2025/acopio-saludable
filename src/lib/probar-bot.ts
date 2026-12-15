// «Probar bot» (15/12, Santiago): un botón en el panel que corre los casos que más fallaron contra el simulador, sin
// escribirle a nadie, y muestra lo que vería el cliente con un ✓ o una ✗ y por qué. Los casos de charla pasan por el
// mismo código que atiende a los clientes (simular-charla.ts); los que dependen de la base o del reloj (día de entrega,
// pedido sin dirección, espera) usan las mismas funciones que el bot, con una fecha fija para que el resultado no cambie.
import { simularCharla, type SalidaSimulada } from "./simular-charla";
import { leerBotConfig } from "./bot-config";
import { LUNES_NOCHE, verificarAnuncio, verificarDiaEntrega, verificarEspera, verificarListaSinTrio, verificarNoEntiende, verificarReclamo, verificarSinAutomaticos, verificarSinDireccion, type ResultadoCaso } from "./probar-bot-casos";

export type { ResultadoCaso };

const PROMO = "[Promo semanal] ¡Hola! Esta semana el Trío de frutos secos está a $24.000. ¿Te lo separo?";

/** Corre todos los casos. Los de charla, en paralelo. Nunca escribe a nadie: el simulador no tiene teléfono. */
export async function probarBot(env: Record<string, string | undefined> = process.env): Promise<ResultadoCaso[]> {
  const cfg = await leerBotConfig();
  const charla = async (id: string, titulo: string, correr: () => Promise<SalidaSimulada[]>, ver: (r: SalidaSimulada[]) => Omit<ResultadoCaso, "id" | "titulo">): Promise<ResultadoCaso> => {
    try {
      return { id, titulo, ...ver(await correr()) };
    } catch (e) {
      return { id, titulo, ok: false, detalle: `El simulador falló: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300), vio: [] };
    }
  };
  const fijos: ResultadoCaso[] = [
    { id: "dia", titulo: "Día de entrega que pidió el cliente", ...verificarDiaEntrega(LUNES_NOCHE) },
    { id: "direccion", titulo: "Pedido sin dirección", ...verificarSinDireccion() },
    { id: "espera", titulo: "Espera antes de contestar", ...verificarEspera(cfg) },
  ];
  const charlas = await Promise.all([
    charla("automaticos", "Sin mensajes automáticos que molestan", () => simularCharla({ historialPrevio: [{ de: "acopio", texto: PROMO }], pasos: [{ texto: "No, gracias" }] }), (r) => verificarSinAutomaticos(r, cfg, env)),
    charla("reclamo", "Reclamo por la entrega", () => simularCharla({ pasos: [{ texto: "Qué pasó que no trajeron el pedido" }] }), (r) => verificarReclamo(r, cfg)),
    charla("anuncio", "Primera respuesta a un anuncio", () => simularCharla({ anuncio: { titulo: "Kit Regalo", texto: "Regalale su primer negocio" }, pasos: [{ texto: "Hola, cuánto sale el envío a Carlos Paz?" }] }), verificarAnuncio),
    charla("lista", "Lista de precios sin el Trío", () => simularCharla({ pasos: [{ texto: "Hola, me pasás la lista de precios?" }] }), verificarListaSinTrio),
    charla("no-entiende", "«No te entiendo»", () => simularCharla({ pasos: [{ texto: "Hola, cuánto sale el trío?" }, { texto: "no te entiendo" }] }), (r) => verificarNoEntiende(r, cfg)),
  ]);
  const orden = ["dia", "automaticos", "reclamo", "anuncio", "lista", "no-entiende", "direccion", "espera"];
  return [...fijos, ...charlas].sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
}
