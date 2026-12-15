// Mensajes listos para que Santiago los mande desde SU WhatsApp con un toque (15/12, manejando:
// «déjamelo listo para copiar y pegar. O un link para tocar»). Nada de esto envía: solo arma el link
// wa.me con el texto escrito; él lo revisa y toca Enviar en su teléfono.
import { telefonoWa } from "./telefono";

export type PlantillaWa = { id: string; etiqueta: string; texto: string };

type DatosPedido = { nombre: string; total: number; pagado: boolean; alRecibir: boolean };

/** El primer nombre, con mayúscula inicial: «NORMA del carmen» → «Norma». */
export function primerNombre(nombre: string): string {
  const p = String(nombre ?? "").trim().split(/\s+/)[0] ?? "";
  if (!p || /\d|@/.test(p)) return "";
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

function cobro(d: DatosPedido): string {
  if (d.pagado) return "Ya está pago, no tenés que abonar nada.";
  if (d.alRecibir) return `Son $${Math.round(d.total).toLocaleString("es-AR")} y los pagás al recibir.`;
  return "";
}

/** Las plantillas cortas del reparto, con el nombre y el cobro de ese pedido. */
export function plantillasWa(d: DatosPedido): PlantillaWa[] {
  const hola = primerNombre(d.nombre) ? `Hola ${primerNombre(d.nombre)}` : "Hola";
  const c = cobro(d);
  const con = (t: string) => (c ? `${t} ${c}` : t);
  return [
    { id: "llego15", etiqueta: "Llego en 15 min", texto: con(`${hola}, soy el repartidor de Acopio. Llego en 15 minutos con tu pedido.`) + " ¡Gracias!" },
    { id: "afuera", etiqueta: "Estoy afuera", texto: `${hola}, soy el repartidor de Acopio. Estoy afuera con tu pedido.` },
    { id: "hoy", etiqueta: "Va hoy", texto: con(`${hola}, te escribimos de Acopio: hoy salimos con tu pedido, te llega desde las 16 y te aviso antes de llegar.`) },
    { id: "ubicacion", etiqueta: "Pedir ubicación", texto: `${hola}, soy el repartidor de Acopio. ¿Me mandás tu ubicación por acá para llegar bien con tu pedido?` },
  ];
}

/** wa.me con el número del cliente y el texto escrito. null si el teléfono no es un celular válido. */
export function linkWaListo(telefono: string | null | undefined, texto: string): string | null {
  const tel = telefonoWa(telefono);
  if (!tel) return null;
  return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
}
