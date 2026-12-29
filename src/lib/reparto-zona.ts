// 29/12 (Santiago, por Ana AS-00416: «es una señora de Buenos Aires y me lo agendaste como pedido»): en la pantalla de
// Reparto va solo lo que se lleva en el auto. Lo que se paga antes y todavía no se pagó, o es de afuera, no aparece.
import { zonaDeLugar } from "./envio-zona";
import { nombraOtraProvincia } from "./ciudad-sin-ia";

export function vaAlReparto(o: { estado: string; medioPago: string; pagadoAt: Date | null; ciudad: string | null; provincia: string | null; calle: string | null }): boolean {
  const z = zonaDeLugar(o.ciudad ?? "", o.provincia);
  const zona = z?.tipo ?? null;
  // Huerta Grande o Cosquín son de Córdoba: si se cobra al recibir, se llevó a mano y va.
  if ((z?.tipo === "correo" && !/c[oó]rdoba/i.test(z.provincia)) || nombraOtraProvincia(`${o.calle ?? ""}, ${o.ciudad ?? ""}`)) return false;
  // Sin ciudad de reparto y esperando una transferencia: todavía no es un pedido para llevar.
  if (o.estado === "PENDIENTE_PAGO" && o.medioPago === "TRANSFERENCIA" && !o.pagadoAt) return zona === "propia" || zona === "capital";
  return true;
}
