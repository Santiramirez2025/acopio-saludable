// 5/12 (Santiago): clientes que quedaron debiendo algo de un pedido entregado. No se les reclama: si vuelven a
// comprar, el vendedor lo suma con tacto al nuevo total. Borrar la línea cuando se cobre.
export const SALDOS_PENDIENTES: Record<string, { monto: number; motivo: string; ofrecer?: string }> = {
  // Dora Marin, AS-00212: pagó $20.000 de $24.000 (no había cambio).
  "5493425543257": { monto: 4000, motivo: "del pedido anterior (AS-00212), que el cadete no le cobró porque no tenía cambio", ofrecer: "dátiles (le gustan; ya llegaron)" },
};

export function notaSaldoPendiente(telefono?: string | null): string {
  const s = telefono ? SALDOS_PENDIENTES[telefono.replace(/\D/g, "")] : undefined;
  if (!s) return "";
  const monto = `$${s.monto.toLocaleString("es-AR")}`;
  return (
    `<saldo>Esta clienta quedó debiendo ${monto} ${s.motivo}. NO se lo menciones si solo pregunta o charla. ` +
    `Solo cuando arma un pedido nuevo: al decirle el total, sumá esos ${monto} y explicalo en una frase amable ` +
    `(«más los ${monto} que quedaron de la vez pasada, que no teníamos cambio»).` +
    `${s.ofrecer ? ` Ofrecele ${s.ofrecer}.` : ""}</saldo>\n`
  );
}
