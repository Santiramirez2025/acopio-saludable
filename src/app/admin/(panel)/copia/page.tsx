import { equiposCopia } from "@/lib/copia/equipos";
import { quitarEquipo } from "@/lib/copia/acciones";
import { InstalarCopia } from "./instalar";

export const metadata = { title: "Copia en la Mac" };

const cuando = (d: Date) => d.toLocaleString("es-AR", { timeZone: "America/Argentina/Cordoba", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export default async function CopiaEnLaMac() {
  const equipos = await equiposCopia();
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">Copia en la Mac</h1>
      <p className="text-sm text-stone-700">Clientes, teléfonos, pedidos, charlas y precios, guardados en tu Mac. Se renueva sola 4 veces por día y se abre sin internet.</p>
      {equipos.map((e) => (
        <form key={e.id} action={quitarEquipo} className="tarjeta flex items-center gap-3">
          <input type="hidden" name="id" value={e.id} />
          <p className="min-w-0 flex-1 text-sm"><b>{e.nombre}</b><br />{e.ultimaCopia ? `Última copia: ${cuando(e.ultimaCopia)}` : "Todavía sin copia"}</p>
          <button className="text-sm underline">Quitar</button>
        </form>
      ))}
      <h2 className="font-semibold">{equipos.length ? "Instalarla en otra Mac" : "Instalarla (desde la Mac)"}</h2>
      <InstalarCopia />
      <p className="text-sm"><a className="underline" href="/api/admin/copia" download>Descargar una copia ahora</a>, sin instalar nada.</p>
    </div>
  );
}
