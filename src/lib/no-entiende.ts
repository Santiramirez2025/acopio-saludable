// «No te entiendo» (Santiago, 15/12, por Elvira: «quiero hablar con alguien del equipo porque no te entiendo»; y
// Ernesto, 14/12: después de un video sin texto escribió «No te entiendo» y se perdió). No es que quiera una persona:
// es que el bot se explicó mal. La primera vez el bot repara: perdón en una línea, lo último dicho simple, en una o dos
// frases, con el total concreto, y dos o tres botones. Solo si lo repite, pasa a Santiago con aviso en el panel. Puro.

import { ID, type Saliente } from "./whatsapp-interactivo";

const norm = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9?\s]/g, " ").replace(/\s+/g, " ").trim();

/** El cliente dice que no entiende lo que le dijimos. */
export function noEntiende(texto: string): boolean {
  const t = norm(texto);
  if (!t) return false;
  if (/^(que|como|eh|eh que|perdon|perdon que|que cosa|no entiendo nada)\s*\?*$/.test(t) && /\?|^no entiendo/.test(t)) return true;
  return (
    /\bno (te |le |les |lo |la )?(entiendo|entendi|entiendi|entendo|comprendo|capto)\b/.test(t) ||
    /\bno se (te )?entiende\b|\bno (me )?queda claro\b|\bno se que me (decis|estas diciendo|quisiste decir)\b|\bque me (quisiste|queres|estas queriendo) decir\b/.test(t) ||
    /\bme (confundi|perdi|maree|marie|mareaste|confundiste)\b(?! (el|la|los|las|de|del|tu|su|un|una)\b)/.test(t) ||
    /\bestoy (confundid[oa]|perdid[oa]|maread[oa])\b|\bme (confunde|confundis|confunden|mareas|marea)\b|\bexplicame (bien|mejor|de nuevo|otra vez)\b/.test(t)
  );
}

/** Ya dijo que no entiende en los últimos mensajes: la segunda vez sí va a una persona. */
export function yaNoEntendioAntes(historial: { de: string; texto: string }[]): boolean {
  return historial.filter((h) => h.de === "yo").slice(-6).some((h) => noEntiende(h.texto));
}

/** Lo que se le contesta la segunda vez, cuando pasa a Santiago. */
export const textoNoEntiendeOtraVez = (nombre: string | null) =>
  `Perdón${nombre ? `, ${nombre}` : ""} 🙏 Ya te escribe alguien del equipo por acá para ayudarte.`;

const op = (texto: string, titulo = texto) => ({ id: `${ID.opcion}${texto}`, titulo });

/**
 * Con el carrito armado: perdón, qué lleva y el total, y tres botones. Si todavía no sabemos su ciudad, los botones
 * son las zonas, los mismos del resumen del pedido (el total con envío sale con la zona).
 */
export function planRepararCarrito(p: { perdon?: string; renglones: string[]; total: string; totalConEnvio?: string | null; envioGratis?: boolean; lugar?: string | null }): Saliente[] {
  const lleva = p.renglones.map((r) => r.replace(/\s+—\s+\$[\d.,]+$/, "")).join(", ");
  const totalFinal = p.totalConEnvio ?? (p.envioGratis ? p.total : null);
  if (totalFinal && p.lugar) {
    return [
      {
        tipo: "botones",
        cuerpo: `${p.perdon ?? "Perdón, me expliqué mal 🙏"}\nTu pedido: ${lleva}. Total con envío${p.envioGratis ? " gratis" : ""} a ${p.lugar}: ${totalFinal}.`,
        botones: [op("Sí, lo quiero"), op("Quiero cambiar algo", "Cambiar algo"), op("Pasame la lista", "Ver la lista")],
      },
    ];
  }
  return [
    {
      tipo: "botones",
      cuerpo: `${p.perdon ?? "Perdón, me expliqué mal 🙏"}\nTu pedido: ${lleva}. Son ${p.total} más el envío. ¿Para dónde es?`,
      botones: [
        { id: `${ID.zona}Carlos Paz`, titulo: "Carlos Paz y zona" },
        { id: `${ID.zona}Córdoba Capital`, titulo: "Córdoba Capital" },
        op("Otra ciudad"),
      ],
    },
  ];
}

/** Sin carrito: la instrucción que va pegada al mensaje para el vendedor (IA). */
export const NOTA_NO_ENTIENDE =
  "(NO TE ENTENDIÓ: el cliente dice que no entiende lo que le dijimos. NO lo pases a una persona por esto. Contestá así: primero «Perdón, me expliqué mal» en una línea; después lo último que le ofrecimos dicho simple, en una o dos frases cortas, con el precio TOTAL concreto (con el envío si ya sabemos su ciudad); y cerrá con OPCIONES: dos o tres opciones cortas (por ejemplo el producto, la cantidad o el día). Sin fotos, sin videos, sin listas largas.)";

/** Opciones por defecto si la IA no puso ninguna (siempre dos o tres botones). */
export const OPCIONES_NO_ENTIENDE = ["Sí, lo quiero", "Pasame la lista", "Armame el pedido 🛒"];
