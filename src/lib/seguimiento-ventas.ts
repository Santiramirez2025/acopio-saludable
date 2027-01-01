// 1/1/2027 (Santiago: «la tarea que le escribe a los que no compraron… que funcione de verdad y que no diga hoy a la
// tarde el reparto»): a quién se le escribe y qué se le dice. UN solo mensaje por persona y solo a gente de la zona de
// reparto: afuera compra 1 de cada 200 y paga antes, no vale la pena molestar. Puro, para testear. La tarea programada
// pide la lista en agentes/datos?que=seguimientos y la manda: no elige ni redacta.
import { despedida, ES_ESPERA_SIN_IA, SIGUE_DIRECCION } from "./respuestas-sin-ia";

export type MensajeCharla = { de: string; texto: string; fecha: Date };
export type PlanSeguimiento = { motivo: "falta-direccion" | "falta-ciudad"; texto: string; zonas: boolean };
export type Decision = { plan: PlanSeguimiento } | { no: string };

const HORA = 3_600_000;
const limpio = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Nuestro seguimiento, el de ahora y los de antes: con uno solo ya no se le escribe más. */
export const ES_SEGUIMIENTO = /te escribe nico/i;
const TOTAL_LOCAL = /=\s?\$\s?([\d.]+),? y lo pagás cuando te llega|\$\s?([\d.]+) con envío[^.]*(pagás|pagas) (al recibir|cuando)/i;
const PIDE_CIUDAD = /¿de qué (ciudad|zona|barrio)[^?]*\?|¿(dónde|a dónde) te lo llevamos/i;
const ES_AFUERA = /te lo mandamos por (vía cargo|correo)|va por (vía cargo|correo)|al resto del país lo mandamos|otra ciudad/i;
/** Dijo que no, que avisa, que consulta, que cobra, que es caro o que ya compró: no se le insiste. */
const FRENO =
  /\b(no me interesa|no quiero|no gracias|no,? por ahora|por ahora no|mas adelante|en otro momento|te aviso|les aviso|te confirmo|les confirmo|confirmo|lo pienso|lo voy a pensar|(lo |la )?consulto( y| con|$)|(le |lo )pregunto|cuando cobre|cobro|no tengo plata|no me alcanza|muy caro|es caro|re caro|carisimo|mucha plata|ya compre|ya consegui|ya tengo|otro lado|me comunico|te escribo|les escribo|luego|despues|estafa|no me escrib\w*|no molest\w*|denunci\w*|reclamo|verguenza|lejos|averiguando|me equivoque|sin querer|fallec\w*|internad\w*)\b/;
const TEL_ZONA = /^549(351|3541|3543)/;

export function nombreParaSaludo(nombre: string | null): string | null {
  const n = (nombre ?? "").trim().split(/\s+/)[0] ?? "";
  if (!/^[a-záéíóúñü]{3,12}$/i.test(n) || /^(los|las|the|sin|dios|hola|whatsapp|mama|papa|abuel[ao]|tienda|venta|ventas|todo|amor|vida|luz)$/i.test(limpio(n))) return null;
  return n[0].toUpperCase() + n.slice(1).toLowerCase();
}

export function planSeguimiento(c: { telefono: string; nombre: string | null; mensajes: MensajeCharla[]; total: number; ahora?: Date }): Decision {
  const ahora = (c.ahora ?? new Date()).getTime();
  const ms = c.mensajes;
  const ultimo = ms[ms.length - 1];
  const iCliente = ms.map((m) => m.de).lastIndexOf("cliente");
  if (!ultimo || iCliente < 0) return { no: "no escribió" };
  const horas = (ahora - ms[iCliente].fecha.getTime()) / HORA;
  if (horas > 23) return { no: "pasaron más de 23 h" };
  if (horas < 2.5) return { no: "escribió hace poco" };
  if (ultimo.de === "cliente") return { no: "espera respuesta nuestra" };
  const nuestros = ms.filter((m) => m.de !== "cliente");
  if (nuestros.some((m) => ES_SEGUIMIENTO.test(m.texto))) return { no: "ya tuvo su seguimiento" };
  if (nuestros.some((m) => m.de === "persona")) return { no: "la atendió una persona" };
  if (ES_ESPERA_SIN_IA.test(ultimo.texto) || /se lo paso al equipo|te escrib(e|imos) (una persona|por acá)/i.test(ultimo.texto)) return { no: "espera respuesta nuestra" };
  const suyos = ms.filter((m) => m.de === "cliente").slice(-6);
  if (suyos.some((m) => FRENO.test(limpio(m.texto)) || despedida(m.texto))) return { no: "dijo que no o que avisa" };
  const recientes = nuestros.slice(-8).map((m) => m.texto);
  const hola = nombreParaSaludo(c.nombre);
  const saludo = `¡Hola${hola ? ` ${hola}` : ""}! Te escribe Nico, de Acopio.`;

  const cotizado = [...recientes].reverse().map((t) => t.match(TOTAL_LOCAL)).find(Boolean);
  const pidioDireccion = recientes.some((t) => /calle, número|calle y número/i.test(t));
  const afuera = recientes.some((t) => /A [A-ZÁÉÍÓÚ][^.]{2,40} te lo mandamos por|¿De qué ciudad y provincia sos\?/.test(t)) || suyos.some((m) => /^otra ciudad$/i.test(m.texto.trim()));
  if (afuera) return { no: "es de afuera" };
  // Termina en SIGUE_DIRECCION a propósito: es lo que hace que, si contesta con la dirección, el pedido se cree solo.
  if (cotizado && pidioDireccion) {
    const total = cotizado[1] ?? cotizado[2];
    return {
      plan: {
        motivo: "falta-direccion",
        zonas: false,
        texto: `${saludo} Te queda en $${total} con el envío incluido, y no adelantás nada: lo pagás cuando te llega.\n\nRepartimos de lunes a sábado y te confirmamos el día. ${SIGUE_DIRECCION}`,
      },
    };
  }
  if (!TEL_ZONA.test(c.telefono)) return { no: ES_AFUERA.test(recientes.join(" ")) ? "es de afuera" : "no sabemos si es de la zona" };
  if (recientes.some((t) => PIDE_CIUDAD.test(t)) && recientes.some((t) => /\bTrío\b/.test(t))) {
    return {
      plan: {
        motivo: "falta-ciudad",
        zonas: true,
        texto: `${saludo} En Córdoba y Carlos Paz el Trío de 3 kilos te queda en $${c.total.toLocaleString("es-AR")} con el envío incluido, y lo pagás cuando te llega.\n\n¿Dónde te lo llevamos?`,
      },
    };
  }
  return { no: "no llegó a ver el precio con envío" };
}
