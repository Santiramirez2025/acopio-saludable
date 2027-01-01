// Hoja del repartidor (26/11, Santiago: «un botón del repartidor con los pedidos de ese día y, dentro, lo que me gusta:
// avisar 5 minutos antes, mandarle mensaje al cliente con plantillas cargadas»). Pensada para el celular, en la calle:
// una tarjeta por parada, en el orden del recorrido, con lo que hay que cobrar bien grande y los botones a mano.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { pesos } from "@/lib/precios";
import { linkMapa, direccionCompleta, ubicacionExacta } from "@/lib/mapa";
import { telefonoWa } from "@/lib/telefono";
import { vaAlReparto } from "@/lib/reparto-zona";
import { fechaAgendada, grupoReparto, numeroDeGuia } from "@/lib/reparto-grupos";
import { numeroPedido } from "@/lib/pedido-calculos";
import { ordenarParadas } from "@/lib/reparto";
import { avisarCincoMinutos, avisarRepartoAMano, cambiarEstadoPedido, mensajeReparto } from "@/lib/acciones";
import { PLANTILLAS_REPARTO } from "@/lib/plantillas-reparto";
import { plantillasWa, traeKit } from "@/lib/wa-listo";
import WhatsappListo from "@/components/WhatsappListo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reparto" };

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** «Horario: viernes 17:30 · Referencia: casa azul · Venta por WhatsApp» → { horario, referencia, resto }. */
function leerNotas(notas: string | null) {
  const partes = (notas ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
  const horario = partes.find((x) => /^horario:/i.test(x))?.replace(/^horario:\s*/i, "") ?? "";
  const referencia = partes.find((x) => /^referencia:/i.test(x))?.replace(/^referencia:\s*/i, "") ?? "";
  const resto = partes.filter((x) => !/^(horario|referencia):/i.test(x) && !/^venta por whatsapp/i.test(x));
  return { horario, referencia, resto };
}

export default async function Reparto({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; ver?: string }> }) {
  const { ok, error, ver } = await searchParams;
  // 1/1/2027: se traen TODOS los abiertos y se reparten en grupos (reparto-grupos.ts). Antes lo de más de 10 días no se veía.
  const abiertos = await prisma.order.findMany({
    where: { estado: { in: ["PENDIENTE_PAGO", "PAGADO", "EN_COMPRA", "PREPARADO", "ENVIADO"] } },
    include: { items: { orderBy: { id: "asc" } }, eventos: { orderBy: { fecha: "desc" }, take: 6 } },
    orderBy: { id: "asc" },
  });
  type Pedido = (typeof abiertos)[number];
  const grupo = (o: Pedido) => grupoReparto({ estado: o.estado, medioPago: o.medioPago, notas: o.notas, createdAt: o.createdAt });
  const propio = (o: Pedido) => o.envioOrigen === "propia" && vaAlReparto(o);
  const os: Pedido[] = abiertos.filter((o: Pedido) => grupo(o) === "ahora" && propio(o));
  const aparte: [string, string, Pedido[]][] = [
    ["📅 Agendados para otro día", "Pasan solos a la lista de arriba cuando llega la fecha.", abiertos.filter((o: Pedido) => grupo(o) === "programado").sort((x: Pedido, y: Pedido) => Number(fechaAgendada(x.notas)) - Number(fechaAgendada(y.notas)))],
    ["✅ Ya recibidos: falta marcarlos", "Los clientes confirmaron que les llegó. Entrá a cada uno y marcalo entregado.", abiertos.filter((o: Pedido) => grupo(o) === "por-cerrar")],
    ["📦 Despachados, en camino", "Van por Vía Cargo o correo. No se llevan en el reparto.", abiertos.filter((o: Pedido) => grupo(o) === "despachado")],
    ["✉️ Para despachar o por confirmar", "Fuera de la zona de reparto.", abiertos.filter((o: Pedido) => grupo(o) === "ahora" && !propio(o))],
    ["🗂️ Viejos sin cerrar", "Más de 10 días, o transferencia que no llegó en 4. Revisá si se cancelan.", abiertos.filter((o: Pedido) => grupo(o) === "viejo")],
  ];
  const hoy = DIAS[new Date(Date.now() - 3 * 3600_000).getUTCDay()];
  const manana = DIAS[(new Date(Date.now() - 3 * 3600_000).getUTCDay() + 1) % 7];
  type Parada = { o: (typeof os)[number]; zona: string; direccion: string | null; notas: ReturnType<typeof leerNotas> };
  const paradas = ordenarParadas<Parada>(
    os.filter(vaAlReparto).map((o): Parada => ({
      o,
      zona: o.ciudad,
      direccion: o.calle,
      notas: leerNotas(o.notas),
    })),
  );
  // Qué día va: lo que dice el horario («viernes», «sábado», «hoy»); sin día, va en el próximo reparto.
  const diaDe = (h: string) => {
    const t = sinTildes(h);
    const d = DIAS.find((x) => t.includes(sinTildes(x)));
    if (d) return d;
    if (/\bhoy\b/.test(t)) return hoy;
    return "";
  };
  const filtro = ver === "todos" ? null : ver ?? null;
  const lista = paradas.filter((p) => !filtro || diaDe(p.notas.horario) === filtro || diaDe(p.notas.horario) === "");
  const porCobrar = lista.filter((p) => !p.o.pagadoAt).reduce((s, p) => s + Number(p.o.total), 0);
  const boton = "flex min-h-12 items-center justify-center rounded-xl px-3 py-2 text-center text-sm font-semibold";
  const okTexto = ok?.startsWith("cinco") ? "Le avisamos que estás a 5 minutos 🚗" : ok?.startsWith("entregado") ? "Marcado como entregado ✅" : ok?.startsWith("msj") ? "Mensaje enviado ✅" : ok?.startsWith("cancelado") ? "Pedido cancelado (sin avisarle al cliente)" : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">🚚 Reparto</h1>
          <p className="text-sm text-stone-600">
            {lista.length} {lista.length === 1 ? "parada" : "paradas"} · a cobrar <b className="text-acopio-800">{pesos(porCobrar)}</b> · en orden de recorrido desde Las Jarillas
          </p>
        </div>
        <Link href="/admin/pedidos/compras" className="text-sm text-stone-600 underline">Hoja para imprimir</Link>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {[["", "Todos"], [hoy, `Hoy (${hoy})`], [manana, `Mañana (${manana})`]].map(([v, l]) => (
          <Link key={l} href={v ? `/admin/reparto?ver=${v}` : "/admin/reparto"} className={`chip px-3 py-1.5 text-sm ${(filtro ?? "") === v ? "bg-acopio-700 text-white" : "bg-stone-200 text-stone-700"}`}>{l}</Link>
        ))}
      </div>

      {okTexto && <p className="rounded-xl bg-acopio-100 px-3 py-2 text-sm font-medium text-acopio-800">{okTexto}</p>}
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">No salió: {error}</p>}

      {!lista.length && <p className="tarjeta text-center text-stone-600">No hay pedidos para entregar 🎉</p>}

      <ol className="space-y-4">
        {lista.map(({ o, notas }, i) => {
          const tel = telefonoWa(o.telefono);
          const mapa = linkMapa(o.calle, o.ciudad, o.provincia, o.cp, o.ubicacion);
          const comoLlegar = mapa ?? (o.calle && !/a confirmar/i.test(o.calle) ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.calle}, ${o.ciudad}, Córdoba`)}` : null);
          const dir = mapa ? direccionCompleta(o.calle, o.ciudad, o.provincia, o.cp) : "";
          const pagado = !!o.pagadoAt;
          const dia = diaDe(notas.horario);
          const esperaTransferencia = !pagado && o.medioPago === "TRANSFERENCIA" && o.estado === "PENDIENTE_PAGO";
          const avisos = o.eventos.filter((e) => /CAMBIO A REVISAR|Sumó por WhatsApp/.test(e.nota ?? ""));
          const yaAvisado = o.eventos.some((e) => /cadete está a 5 minutos/i.test(e.nota ?? "") && Date.now() - e.fecha.getTime() < 6 * 3600_000);
          const repartoAvisado = o.eventos.some((e) => /Avisado a mano: sale en el reparto/i.test(e.nota ?? "") && Date.now() - e.fecha.getTime() < 12 * 3600_000);
          return (
            <li key={o.id} className="tarjeta space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Parada {i + 1} · <Link href={`/admin/pedidos/${o.id}`} className="underline">{numeroPedido(o.id)}</Link>{dia && <span className="ml-1 chip bg-sol-claro text-acopio-900">{dia}</span>}</p>
                  <p className="text-lg font-bold">{o.nombre}</p>
                  {mapa ? (
                    <a href={mapa} target="_blank" rel="noopener noreferrer" className="text-sm text-acopio-700 underline">{dir}</a>
                  ) : o.calle && !/a confirmar/i.test(o.calle) ? (
                    // Barrios sin números («Av. Eva Perón, casa azul», «Chaco y Garibaldi»): igual se muestra y se busca en el mapa.
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.calle}, ${o.ciudad}, Córdoba`)}`} target="_blank" rel="noopener noreferrer" className="text-sm text-acopio-700 underline">{o.calle}</a>
                  ) : (
                    <p className="text-sm font-semibold text-red-700">Falta la dirección</p>
                  )}
                  {o.calle && (ubicacionExacta(o.calle, o.ubicacion) ? <p className="text-xs font-semibold text-acopio-700">📍 Punto exacto</p> : <p className="text-xs font-semibold text-amber-800">⚠️ Sin punto exacto: escribile antes de ir</p>)}
                </div>
                <div className={`shrink-0 rounded-xl px-3 py-2 text-right ${pagado ? "bg-acopio-100 text-acopio-800" : esperaTransferencia ? "bg-amber-100 text-amber-900" : "bg-sol text-acopio-900"}`}>
                  <p className="text-[11px] font-semibold uppercase">{pagado ? "Ya pagó" : esperaTransferencia ? "Transferencia" : "Cobrar"}</p>
                  <p className="text-xl font-bold tabular-nums">{pesos(Number(o.total))}</p>
                </div>
              </div>

              {(notas.horario || notas.referencia) && (
                <p className="text-sm text-stone-700">{notas.horario && <>🕓 <b>{notas.horario}</b></>}{notas.horario && notas.referencia && " · "}{notas.referencia && <>🏠 {notas.referencia}</>}</p>
              )}
              <ul className="rounded-xl bg-stone-50 px-3 py-2 text-sm">
                {o.items.map((it) => <li key={it.id}>{it.cantidad} × {it.producto} <span className="text-stone-500">{it.presentacion}</span></li>)}
              </ul>
              {notas.resto.length > 0 && <p className="text-sm text-stone-700">📝 {notas.resto.join(" · ")}</p>}
              {avisos.map((e) => <p key={e.id} className="rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900">⚠️ {e.nota}</p>)}

              <div className="grid grid-cols-2 gap-2">
                {comoLlegar && <a href={comoLlegar} target="_blank" rel="noopener noreferrer" className={`${boton} bg-acopio-700 text-white`}>📍 Cómo llegar</a>}
                {tel && (
                  <form action={avisarRepartoAMano} className="contents">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="volver" value="reparto" />
                    <button className={`${boton} ${repartoAvisado ? "border border-acopio-700 bg-white text-acopio-900" : "bg-acopio-900 text-white"}`}>📣 {repartoAvisado ? "Reparto avisado · otra vez" : "Avisar reparto"}</button>
                  </form>
                )}
                {tel && (
                  <form action={avisarCincoMinutos} className="contents">
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="volver" value="reparto" />
                    <button className={`${boton} ${yaAvisado ? "border border-sol bg-white text-acopio-900" : "bg-sol text-acopio-900"}`}>🚗 {yaAvisado ? "Ya avisado · otra vez" : "Estoy a 5 minutos"}</button>
                  </form>
                )}
                {tel && <Link href={`/admin/whatsapp?c=${tel}`} className={`${boton} bg-[#25D366] text-white`}>💬 Chat</Link>}
                {tel && <a href={`tel:+${tel}`} className={`${boton} border border-stone-300 bg-white text-stone-800`}>📞 Llamar</a>}
              </div>

              {/* 15/12, Santiago: «déjamelo listo... o un link para tocar». Abre SU WhatsApp con el texto escrito; no sale nada solo. */}
              {tel && (
                <WhatsappListo tel={tel} plantillas={plantillasWa({ nombre: o.nombre, total: Number(o.total), pagado, alRecibir: o.medioPago === "AL_RECIBIR", kit: traeKit(o.items) })} />
              )}

              {tel && (
                <details className="rounded-xl border border-stone-200 px-3 py-2">
                  <summary className="cursor-pointer text-sm font-semibold text-stone-700">Mensajes rápidos al cliente</summary>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {Object.entries(PLANTILLAS_REPARTO).map(([clave, pl]) => (
                      <form key={clave} action={mensajeReparto} className="contents">
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="plantilla" value={clave} />
                        <button className={`${boton} border border-stone-300 bg-white text-stone-800`}>{pl.boton}</button>
                      </form>
                    ))}
                  </div>
                </details>
              )}

              <details className="text-right">
                <summary className="cursor-pointer text-xs text-stone-500 underline">No va más</summary>
                <form action={cambiarEstadoPedido} className="mt-2">
                  <input type="hidden" name="id" value={o.id} />
                  <input type="hidden" name="estado" value="CANCELADO" />
                  <input type="hidden" name="silencioso" value="1" />
                  <input type="hidden" name="volver" value="reparto" />
                  <button className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700">Cancelar {numeroPedido(o.id)} (sin avisarle al cliente)</button>
                </form>
              </details>
              <form action={cambiarEstadoPedido}>
                <input type="hidden" name="id" value={o.id} />
                <input type="hidden" name="estado" value="ENTREGADO" />
                <input type="hidden" name="volver" value="reparto" />
                <button className={`${boton} w-full bg-stone-900 text-white`}>✅ Entregado{!pagado ? ` · cobré ${pesos(Number(o.total))}` : ""}</button>
              </form>
            </li>
          );
        })}
      </ol>

      {aparte.filter(([, , l]) => l.length > 0).map(([titulo, ayuda, l]) => (
        <details key={titulo} className="tarjeta">
          <summary className="cursor-pointer font-semibold">{titulo} ({l.length})</summary>
          <p className="mt-1 text-xs text-stone-600">{ayuda}</p>
          <ul className="mt-2 divide-y divide-stone-200">
            {l.map((o) => {
              const f = grupo(o) === "programado" ? fechaAgendada(o.notas) : null;
              const guia = numeroDeGuia(o.notas);
              return (
                <li key={o.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                  <div className="min-w-0">
                    <Link href={`/admin/pedidos/${o.id}`} className="font-semibold text-acopio-700 underline">{numeroPedido(o.id)} · {o.nombre}</Link>
                    <p className="text-stone-600">{f ? `Desde el ${f.getUTCDate()}/${f.getUTCMonth() + 1} · ` : ""}{guia ? `Guía ${guia} · ` : ""}{/a confirmar/i.test(o.ciudad) ? o.calle : o.ciudad}</p>
                    <p className="text-stone-500">{o.items.map((it) => `${it.cantidad} × ${it.producto}`).join(", ")}</p>
                  </div>
                  <p className="shrink-0 font-semibold tabular-nums">{pesos(Number(o.total))}</p>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
