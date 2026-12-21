// 20/12 (Gabriel, Valle Escondido): aceptó el Trío a $34.900 al recibir, ya había dado la dirección, y contestó
// «Listo , lo espero , buenas noches» a «¿Te lo dejo listo?». El bot le dijo «¡Buenas noches!» y el pedido no se creó.
// Reglas puras: ¿el cliente aceptó el presupuesto? ¿y quedó todo para crear el pedido al recibir en el acto?
import { aceptamosAlRecibir, asienteAlCierre, confirmaPedido, tieneDireccion } from "./whatsapp-interactivo";
import { cotizamosViajeCordoba, zonaQueDijoElCliente } from "./pedido-charla";

type H = { de: "yo" | "acopio"; texto: string };
const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** ¿Este mensaje del cliente acepta lo último que le ofrecimos? */
export function aceptaPresupuesto(texto: string, previoAcopio: string): boolean {
  if (texto.includes("?")) return false;
  if (confirmaPedido(texto) || asienteAlCierre(texto, previoAcopio)) return true;
  const t = limpio(texto);
  if (/\b(los|te|lo|las?) esper[oa]\b/.test(t)) return true;
  // 20/12 (Paula): «Mándame lo porfavor», «traémelo», «lo quiero», «traeme la oferta» también son un sí.
  if (/\b(manda ?me ?l[oa]s?|mandal[oa]s?|tra[ei] ?me ?l[oa]s?|trael[oa]s?|envia ?me ?l[oa]s?|envial[oa]s?|l[oa]s? quiero|traeme la oferta)\b/.test(t) && !/\b(no|todavia|despues|mas tarde)\b/.test(t)) return true;
  // «Listo», «perfecto», «genial, gracias», «dale, buenas noches»: sí, si lo último nuestro fue la pregunta de cierre.
  const cierre = /\b(te (lo|la|los|las) dejo listos?|lo dejamos listo|lo dejo listo|lo confirmamos|te lo llevamos)\b[^.?]*\?/.test(limpio(previoAcopio));
  return cierre && /^(listo|perfecto|genial|joya|de una|dale|si|ok|okey|bueno|buenisimo)\b/.test(t.trim()) && !/\b(pero|aunque|no se|despues|mas tarde|lo pienso|te aviso)\b/.test(t);
}

/**
 * ¿Se crea ya el pedido al recibir? Hace falta: que acepte, que le hayamos ofrecido pagar al recibir, que ya tengamos la
 * dirección (en este mensaje o antes) y que la zona no sea de correo. Si le cotizamos el viaje a Córdoba, vale Capital
 * aunque el barrio no esté en la lista (Valle Escondido). Devuelve la zona para el envío.
 */
export function cierraPresupuestoAlRecibir(hist: H[], texto: string): { crear: boolean; capital: boolean } {
  const previo = [...hist].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  const oferta = [...hist].reverse().slice(0, 16).filter((h) => h.de === "acopio").some((h) => aceptamosAlRecibir(h.texto));
  const conDireccion = tieneDireccion(texto) || hist.some((h) => h.de === "yo" && tieneDireccion(h.texto));
  if (!aceptaPresupuesto(texto, previo) || !oferta || !conDireccion) return { crear: false, capital: false };
  const dicha = zonaQueDijoElCliente(hist, texto);
  const viaje = cotizamosViajeCordoba(hist);
  if (dicha === "fuera" && !viaje) return { crear: false, capital: false };
  return { crear: true, capital: dicha === "capital" || viaje };
}
