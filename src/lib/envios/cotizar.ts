// Orquestador de envíos: entrega propia + correos con credenciales; la tabla entra como respaldo.

import { ENVIO_SIEMPRE } from "../minimo-zona";
import { conEmbalaje } from "./bultos";
import { cpEnLista, zonaDeProvincia } from "./geo";
import { cargoVecinaPorCp, envioVecina } from "./vecinas";
import { pesos, precioRedondo } from "../precios";
import { proveedorAndreani } from "./andreani";
import { proveedorMiCorreo } from "./micorreo";
import { proveedorTabla, type TablaEnvios } from "./tabla";
import type { Bulto, OpcionEnvio, ShippingProvider, Tarifa } from "./tipos";
import { plazoZonaPropia } from "../salida-reparto";

export const DESPACHO = "Despacho en 24 a 48 hs hábiles";

export type ConfigEnvio = {
  cpOrigen: string;
  entregaPropiaActiva: boolean;
  cpEntregaPropia: string;
  plazoEntregaPropia?: string;
  envioGratisDesde: number | null;
  tabla: TablaEnvios;
  /** Zona propia por debajo del mínimo: se cobra `precio` fijo si el subtotal no llega a `desde`. Ausente = el mínimo es obligatorio. */
  propiaBajoMinimo?: { precio: number; desde: number };
};

/** Recargo sobre el costo que cotiza el correo (Andreani, Correo Argentino). */
export const RECARGO_CORREO_PCT = 10;

/** Reglas comerciales sobre las tarifas: envío gratis desde $X y marca de la más barata. */
export function aplicarReglas(tarifas: Tarifa[], subtotal: number, envioGratisDesde: number | null): OpcionEnvio[] {
  // Lo que vale cada opción para el cliente: el precio de lista si lo tiene, si no lo que nos cuesta.
  // 23/11 (Santiago): por correo se vende sin el mínimo de $60.000, cobrando el envío «y ganándole un poquito»:
  // lo que cotiza el correo va con un recargo (cubre caja, cinta y el viaje a despachar). El reparto propio
  // tiene precio fijo y no lleva recargo.
  const lista = (t: Tarifa) => t.precioFijo ?? Math.round(t.costo * (1 + RECARGO_CORREO_PCT / 100));
  const pagas = tarifas.filter((t) => lista(t) > 0);
  const minimoPago = pagas.length ? Math.min(...pagas.map(lista)) : 0;
  const gratis = envioGratisDesde !== null && subtotal >= envioGratisDesde;
  const opciones = tarifas.map((t) => ({
    ...t,
    // Con envío gratis, la opción paga más barata sale $0 y las demás pagan solo la diferencia.
    // Siempre redondo: al cliente nunca le llega un envío de $ 16.304,35.
    precio: precioRedondo(gratis && lista(t) > 0 ? Math.max(0, lista(t) - minimoPago) : lista(t)),
    masBarata: false,
  }));
  const minimo = Math.min(...opciones.map((o) => o.precio));
  const elegida = opciones.find((o) => o.precio === minimo);
  if (elegida) elegida.masBarata = true;
  return opciones.sort((a, b) => a.precio - b.precio);
}

export async function cotizarEnvio(
  cfg: ConfigEnvio,
  pedido: { cpDestino: string; provincia: string; bultos: Bulto[]; subtotal: number },
  proveedores: ShippingProvider[] = [proveedorMiCorreo, proveedorAndreani],
  ahoraMs: number = Date.now(),
): Promise<OpcionEnvio[]> {
  const tarifas: Tarifa[] = [];
  // Zona propia: el día real del reparto de las 16, no «24 a 48 hs hábiles» (16/11).
  const plazoPropia = plazoZonaPropia(cfg.plazoEntregaPropia, ahoraMs);
  // Vecinas (San Antonio, Tanti, Bialet Massé…): reparto propio con cargo por distancia, aunque el CP no esté en la lista sin cargo.
  const cargoVecina = cargoVecinaPorCp(pedido.cpDestino);
  const sinCargo = cfg.entregaPropiaActiva && (cargoVecina > 0 || /^5153/.test(pedido.cpDestino.replace(/\D/g, "")) || cpEnLista(pedido.cpDestino, cfg.cpEntregaPropia));
  if (sinCargo && envioVecina(cargoVecina, pedido.subtotal) > 0) {
    tarifas.push({ id: "propia", proveedor: "propia", modalidad: "propia", nombre: "Te lo llevamos nosotros", costo: 0, precioFijo: cargoVecina, plazo: `Te lo llevamos en ${plazoPropia}. Coordinamos el horario por WhatsApp.` });
  } else if (sinCargo) {
    const bajo = cfg.propiaBajoMinimo;
    const plazo = `Te lo llevamos en ${plazoPropia}. Coordinamos el horario por WhatsApp.`;
    // Debajo del mínimo de la zona se cobra un envío fijo: nos sigue costando $0 (lo llevamos nosotros), pero el cliente paga `precio`.
    // 23/11 (Santiago): el envío de Carlos Paz se cobra siempre, sin umbral de «sin cargo».
    if (bajo && bajo.precio > 0 && (ENVIO_SIEMPRE || pedido.subtotal < bajo.desde)) {
      tarifas.push({ id: "propia", proveedor: "propia", modalidad: "propia", nombre: "Te lo llevamos nosotros", costo: 0, precioFijo: bajo.precio, plazo: ENVIO_SIEMPRE ? plazo : `${plazo} Pedidos desde ${pesos(bajo.desde)} van sin cargo.` });
    } else {
      tarifas.push({ id: "propia", proveedor: "propia", modalidad: "propia", nombre: "Entrega propia sin cargo", costo: 0, plazo });
    }
  }
  // La zona paga solo si no entró en la gratuita: nadie tiene que pagar por algo que le damos sin cargo.
  const paga = cfg.tabla.propiaPaga;
  if (cfg.entregaPropiaActiva && !sinCargo && paga && cpEnLista(pedido.cpDestino, paga.cps)) {
    tarifas.push({
      id: "propia-paga",
      proveedor: "propia",
      modalidad: "propia",
      nombre: "Te lo llevamos nosotros",
      costo: paga.costo ?? 0,
      precioFijo: paga.precio,
      plazo: `Te lo llevamos en ${paga.plazo || cfg.plazoEntregaPropia || "24 a 48 hs hábiles"}. Coordinamos el horario por WhatsApp.`,
    });
  }
  const consulta = { cpOrigen: cfg.cpOrigen, cpDestino: pedido.cpDestino, provincia: pedido.provincia, bultos: conEmbalaje(pedido.bultos), valorDeclarado: pedido.subtotal };
  const deCorreos = (
    await Promise.all(
      proveedores
        .filter((p) => p.configurado())
        .map((p) =>
          p.cotizar(consulta).catch((e) => {
            console.error(`Envíos: falló ${p.id}`, e);
            return [] as Tarifa[];
          }),
        ),
    )
  ).flat();
  // Sin credenciales, o si las APIs no respondieron: tabla por peso y zona.
  // Al plazo del correo se le suma el despacho: compramos la mercadería para cada pedido.
  // Si el correo no informa días, usamos el plazo de la zona: el cliente siempre tiene que ver una ventana,
  // no un "a confirmar" que lo deja sin saber cuándo llega.
  const zona = zonaDeProvincia(pedido.provincia);
  const plazoZona = zona ? cfg.tabla.zonas[zona]?.plazo : null;
  const conDespacho = (t: Tarifa): Tarifa => {
    const dias = /confirmar/i.test(t.plazo) ? plazoZona : t.plazo;
    return { ...t, plazo: dias ? `${DESPACHO} + ${dias} de correo` : `${DESPACHO}. Plazo del correo a confirmar.` };
  };
  tarifas.push(...(deCorreos.length ? deCorreos : await proveedorTabla(cfg.tabla).cotizar(consulta)).map(conDespacho));
  return aplicarReglas(tarifas, pedido.subtotal, cfg.envioGratisDesde);
}
