// Arma la copia de Acopio que se guarda en la Mac: una página que se abre sin internet, una planilla y los datos
// crudos para reconstruir todo. Funciones puras: los datos los trae leer.ts.
import { tarGz, xlsx, type Archivo } from "./archivos";
import { pagina } from "./pagina";

export type ItemCopia = { codigo: string; producto: string; presentacion: string; cantidad: number; precioUnitario: number };
export type PedidoCopia = {
  id: number; estado: string; medioPago: string; nombre: string; email: string; telefono: string; calle: string; ciudad: string; provincia: string; cp: string;
  notas: string | null; ubicacion: string | null; total: number; envioCobrado: number; envioNombre: string; tracking: string | null; pagadoAt: Date | null; createdAt: Date; items: ItemCopia[];
};
export type CharlaCopia = { telefono: string; nombre: string | null; baja: boolean; ultimoMensaje: Date };
export type MensajeCopia = { telefono: string; de: string; texto: string; fecha: Date };
export type PrecioCopia = { codigo: string; producto: string; presentacion: string; precio: number; enVenta: boolean };
export type DatosCopia = { fecha: Date; pedidos: PedidoCopia[]; charlas: CharlaCopia[]; mensajes: MensajeCopia[]; precios: PrecioCopia[] };

export type ClienteCopia = { clave: string; nombre: string; telefono: string; email: string; direccion: string; baja: boolean; pedidos: PedidoCopia[]; mensajes: MensajeCopia[]; ultimo: Date };

export const ESTADOS: Record<string, string> = {
  PENDIENTE_PAGO: "Pendiente de pago", PAGADO: "Pagado", EN_COMPRA: "En compra", PREPARADO: "Preparado", ENVIADO: "Enviado", ENTREGADO: "Entregado", CANCELADO: "Cancelado",
};
export const numero = (id: number) => `AS-${String(id).padStart(5, "0")}`;
const DE: Record<string, string> = { cliente: "Cliente", bot: "Acopio (bot)", persona: "Acopio" };

/** El mismo cliente escribe como 549351… y compra como 351…: se juntan por los últimos 10 dígitos. */
export function claveTelefono(t: string): string {
  const d = t.replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : d;
}

export function clientes(d: DatosCopia): ClienteCopia[] {
  const m = new Map<string, ClienteCopia>();
  const de = (clave: string, telefono: string): ClienteCopia => {
    let c = m.get(clave);
    if (!c) m.set(clave, (c = { clave, nombre: "", telefono, email: "", direccion: "", baja: false, pedidos: [], mensajes: [], ultimo: new Date(0) }));
    if (telefono.replace(/\D/g, "").length > c.telefono.replace(/\D/g, "").length) c.telefono = telefono;
    return c;
  };
  const toca = (c: ClienteCopia, f: Date) => { if (f > c.ultimo) c.ultimo = f; };
  // Del más viejo al más nuevo: nombre y dirección quedan los del último pedido.
  for (const p of [...d.pedidos].sort((a, b) => a.id - b.id)) {
    const c = de(claveTelefono(p.telefono) || `pedido-${p.id}`, p.telefono);
    c.pedidos.push(p);
    if (p.nombre.trim()) c.nombre = p.nombre.trim();
    if (p.email) c.email = p.email;
    if (p.calle.trim()) c.direccion = [p.calle, p.ciudad, p.provincia].map((x) => x.trim()).filter(Boolean).join(", ");
    toca(c, p.createdAt);
  }
  for (const w of d.charlas) {
    const c = de(claveTelefono(w.telefono) || w.telefono, w.telefono);
    if (!c.nombre && w.nombre) c.nombre = w.nombre;
    if (w.baja) c.baja = true;
    toca(c, w.ultimoMensaje);
  }
  for (const x of d.mensajes) {
    const c = de(claveTelefono(x.telefono) || x.telefono, x.telefono);
    c.mensajes.push(x);
    toca(c, x.fecha);
  }
  return [...m.values()].sort((a, b) => b.ultimo.getTime() - a.ultimo.getTime());
}

export function planilla(d: DatosCopia, cs: ClienteCopia[]): Buffer {
  const nombre = new Map(cs.map((c) => [c.clave, c.nombre]));
  const de = (t: string) => nombre.get(claveTelefono(t) || t) ?? "";
  const pedidos = [...d.pedidos].sort((a, b) => b.id - a.id);
  const lleva = (p: PedidoCopia) => p.items.map((i) => `${i.cantidad}× ${i.producto} ${i.presentacion}`.trim()).join("\n");
  return xlsx([
    {
      nombre: "Clientes",
      columnas: [{ titulo: "Nombre", ancho: 28 }, { titulo: "Teléfono", ancho: 17 }, { titulo: "Dirección", ancho: 44 }, { titulo: "Email", ancho: 26 }, { titulo: "Pedidos", ancho: 9 }, { titulo: "Comprado ($)", ancho: 14 }, { titulo: "Último contacto", ancho: 18 }, { titulo: "Pidió no recibir mensajes", ancho: 24 }],
      filas: cs.map((c) => {
        const ok = c.pedidos.filter((p) => p.estado !== "CANCELADO");
        return [c.nombre, c.telefono, c.direccion, c.email, ok.length, ok.reduce((s, p) => s + p.total, 0), c.ultimo, c.baja ? "Sí" : ""];
      }),
    },
    {
      nombre: "Pedidos",
      columnas: [{ titulo: "Pedido", ancho: 11 }, { titulo: "Fecha", ancho: 17 }, { titulo: "Estado", ancho: 18 }, { titulo: "Cliente", ancho: 26 }, { titulo: "Teléfono", ancho: 17 }, { titulo: "Dirección", ancho: 44 }, { titulo: "Lleva", ancho: 50 }, { titulo: "Total ($)", ancho: 12 }, { titulo: "Envío ($)", ancho: 12 }, { titulo: "Pagado", ancho: 17 }, { titulo: "Medio de pago", ancho: 16 }, { titulo: "Notas", ancho: 50 }],
      filas: pedidos.map((p) => [numero(p.id), p.createdAt, ESTADOS[p.estado] ?? p.estado, p.nombre, p.telefono, [p.calle, p.ciudad, p.provincia].filter(Boolean).join(", "), lleva(p), p.total, p.envioCobrado, p.pagadoAt, p.medioPago, p.notas]),
    },
    {
      nombre: "Charlas",
      columnas: [{ titulo: "Fecha", ancho: 17 }, { titulo: "Cliente", ancho: 26 }, { titulo: "Teléfono", ancho: 17 }, { titulo: "Escribió", ancho: 14 }, { titulo: "Mensaje", ancho: 100 }],
      filas: [...d.mensajes].sort((a, b) => b.fecha.getTime() - a.fecha.getTime()).slice(0, 1_000_000).map((m) => [m.fecha, de(m.telefono), m.telefono, DE[m.de] ?? m.de, m.texto]),
    },
    {
      nombre: "Precios",
      columnas: [{ titulo: "Código", ancho: 13 }, { titulo: "Producto", ancho: 44 }, { titulo: "Presentación", ancho: 24 }, { titulo: "Precio ($)", ancho: 12 }, { titulo: "En venta", ancho: 10 }],
      filas: d.precios.map((p) => [p.codigo, p.producto, p.presentacion, p.precio, p.enVenta ? "Sí" : "No"]),
    },
  ]);
}

/** `crudo` son las tablas completas (para volver a cargar una base nueva). */
export function armarCopia(d: DatosCopia, crudo: unknown): { archivos: Archivo[]; paquete: Buffer } {
  const cs = clientes(d);
  const archivos: Archivo[] = [
    { nombre: "Acopio sin internet.html", datos: Buffer.from(pagina(d, cs), "utf8") },
    { nombre: "Acopio.xlsx", datos: planilla(d, cs) },
    { nombre: "datos.json", datos: Buffer.from(JSON.stringify(crudo), "utf8") },
  ];
  return { archivos, paquete: tarGz(archivos, d.fecha) };
}
