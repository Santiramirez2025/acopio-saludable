// Mensajes listos para que Santiago los mande desde SU WhatsApp con un toque (15/12, manejando:
// «déjamelo listo para copiar y pegar. O un link para tocar»). Nada de esto envía: solo arma el link
// wa.me con el texto escrito; él lo revisa y toca Enviar en su teléfono.
import { guiaReventaKit } from "./punto-acopio";
import { telefonoWa } from "./telefono";

export type PlantillaWa = { id: string; etiqueta: string; texto: string };

type DatosPedido = { nombre: string; total: number; pagado: boolean; alRecibir: boolean; kit?: boolean };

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

/** El pedido trae el Kit Regalo (para fraccionar y vender). Puro. */
export function traeKit(items: { producto: string }[]): boolean {
  return items.some((i) => /\bkit regalo\b/i.test(i.producto));
}

/**
 * 15/12 (Santiago, después de entregarle el Kit a Norma AS-00284): a quien compra el Kit se le manda una guía corta
 * para fraccionar y vender. No sale sola: es un botón más que abre SU WhatsApp con el texto escrito.
 */
export function guiaKit(nombre: string): PlantillaWa {
  const n = primerNombre(nombre);
  const g = guiaReventaKit();
  const texto = [
    `¡Hola${n ? ` ${n}` : ""}! Soy Nico, de Acopio Saludable. Te dejo una guía cortita para vender tu Kit:`,
    "",
    `Tu Kit trae ${g.trae}.`,
    "",
    "1. Fraccioná: pesá con la balanza y armá bolsitas de 500 g y de 1 kg. Cerralas con el precinto y el moño.",
    "2. Precios que te sugerimos:",
    ...g.precios.map((p) => `• ${p}`),
    `Vendiendo todo en bolsas de 500 g juntás unos $${g.total.toLocaleString("es-AR")} y la balanza te queda.`,
    "3. Publicalo: sacale una foto linda y subila a tu estado de WhatsApp, a Facebook y a tus grupos de WhatsApp. Ofrecelo para regalar en las fiestas.",
    "4. Cuando se te termine, reponé con nosotros: en nuestro WhatsApp tenés el supermercado con todo.",
    "",
    "Cualquier duda, escribinos y te ayudamos a vender. ¡Éxitos!",
    "Nico",
  ].join("\n");
  return { id: "guiaKit", etiqueta: "Guía para vender el Kit", texto };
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
    ...(d.kit ? [guiaKit(d.nombre)] : []),
  ];
}

/** wa.me con el número del cliente y el texto escrito. null si el teléfono no es un celular válido. */
export function linkWaListo(telefono: string | null | undefined, texto: string): string | null {
  const tel = telefonoWa(telefono);
  if (!tel) return null;
  return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
}
