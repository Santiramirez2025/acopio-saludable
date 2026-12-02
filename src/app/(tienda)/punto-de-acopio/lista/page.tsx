// Lista de reposición para quien compró el kit Punto de Acopio (Santiago, 2/12: «para la recompra, un link con
// una lista de precios especial, un poquito mejor que la web, tampoco tanto porque si no perdemos rentabilidad»).
// Link privado: noindex y sin menú. Los precios salen de lib/punto-acopio.ts (mayorista), el mismo número que
// muestra la página del kit. Nunca se nombra al proveedor.
import type { Metadata } from "next";
import { OPCIONALES_PUNTO, PRODUCTOS_PUNTO, MINIMO_REPOSICION_KG } from "@/lib/punto-acopio";
import { Reposicion } from "./Reposicion";

export const metadata: Metadata = {
  title: "Lista de reposición · Punto de Acopio",
  description: "Precios por kilo para revendedores Punto de Acopio.",
  robots: { index: false, follow: false },
};

export default function ListaPunto() {
  const items = [...PRODUCTOS_PUNTO, ...OPCIONALES_PUNTO].map((p) => ({
    codigo: p.codigo,
    nombre: p.nombre,
    precio: p.mayorista,
    sugerido: p.sugerido,
    opcional: OPCIONALES_PUNTO.some((o) => o.codigo === p.codigo),
  }));
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm font-bold uppercase tracking-wider text-acopio-600">Punto de Acopio · solo revendedores</p>
      <h1 className="mt-2 text-balance font-display text-4xl font-black text-acopio-900">Tu lista de reposición</h1>
      <p className="mt-3 text-stone-700">
        Precio por kilo para reponer tu Punto. Mínimo {MINIMO_REPOSICION_KG} kg por pedido (podés combinar productos). Marcá los kilos y te
        armamos el pedido por WhatsApp.
      </p>
      <Reposicion items={items} minimoKg={MINIMO_REPOSICION_KG} numero={process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || "5493541519630"} />
      <p className="mt-6 text-sm text-stone-600">
        Los importados (dátiles, mix con cajú) van según disponibilidad. Precios sujetos a cambio: esta página siempre muestra los de hoy.
      </p>
    </main>
  );
}
