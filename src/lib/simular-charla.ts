// Corre una charla en el simulador: el mismo código que atiende a los clientes (pensar()), sin mandar ni guardar nada.
// Lo usan la ruta /api/admin/whatsapp/simular y el botón «Probar bot» (probar-bot.ts).
import { pensar, planCobroLink } from "./atencion";
import { leerToque, textoParaPanel, type Saliente } from "./whatsapp-interactivo";
import { contextoProspecto } from "./whatsapp-plantillas";
import type { Turno } from "./vendedor";

export type PasoSimulado = { texto?: unknown; toque?: unknown };
export type SalidaSimulada = {
  entrada: unknown;
  toque?: unknown;
  cierre?: string;
  camino?: string;
  conIA?: boolean;
  derivar?: boolean;
  ms?: number;
  salientes?: Saliente[];
  vio: string[];
};

export async function simularCharla(p: {
  pasos: PasoSimulado[];
  anuncio?: { titulo?: string; texto?: string } | null;
  nombre?: string | null;
  prospecto?: { rubro?: string; negocio?: string } | null;
  /** Lo que ya se habló antes (por ejemplo, una promo nuestra), para probar cómo sigue. */
  historialPrevio?: Turno[];
}): Promise<SalidaSimulada[]> {
  const historial: Turno[] = [...(p.historialPrevio ?? [])];
  let pedido: string | null = null;
  const salida: SalidaSimulada[] = [];
  for (const [i, paso] of p.pasos.slice(0, 8).entries()) {
    const texto = String(paso.texto ?? "").slice(0, 400);
    const toque = leerToque(typeof paso.toque === "string" ? paso.toque : null);
    const inicio = Date.now();
    if (toque?.tipo === "pagar") {
      const salientes = await planCobroLink(toque.camino);
      salida.push({ entrada: texto || paso.toque, cierre: "pagar", salientes, vio: salientes.map(textoParaPanel) });
      break;
    }
    if (toque?.tipo === "transferencia") {
      salida.push({ entrada: texto || paso.toque, cierre: "transferencia", camino: toque.camino, vio: ["[Total con descuento + datos para transferir; la charla pasa a una persona]"] });
      break;
    }
    const r = await pensar({
      canal: "whatsapp",
      texto,
      toque,
      historial: [...historial],
      anuncio: i === 0 && p.anuncio ? { titulo: p.anuncio.titulo ?? null, texto: p.anuncio.texto ?? null } : null,
      nombre: p.nombre ?? null,
      negocio: p.prospecto?.rubro ? contextoProspecto(p.prospecto.rubro, p.prospecto.negocio ?? null) : "",
      pedidoGuardado: pedido,
    });
    if (r.guardarPedido) pedido = r.guardarPedido;
    const vio = r.salientes.map(textoParaPanel);
    salida.push({ entrada: texto, toque: paso.toque ?? null, conIA: r.conIA, derivar: r.derivar, ms: Date.now() - inicio, salientes: r.salientes, vio });
    historial.push({ de: "yo", texto }, { de: "acopio", texto: vio.join("\n") });
  }
  return salida;
}
