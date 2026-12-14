"use client";

import { leerOrigen } from "./Origen";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { pesosCliente, useCarrito } from "./Carrito";
import { envioQueSeCobra } from "@/lib/pedido-calculos";
import { PedirWhatsapp } from "./PedirWhatsapp";
import { registrar } from "@/lib/medicion";
import { datosCompletos } from "@/lib/embudo-checkout";

type Opcion = { id: string; nombre: string; modalidad: string; precio: number; plazo: string; masBarata: boolean };
type Envio = { opciones: Opcion[]; pesoTotalKg: number; bultos: number; puedePagar: boolean; compraMinima: number; falta: number };

export function Checkout({ provincias, mpDisponible, descuentoTransferenciaPct, comisionPagoPct, whatsapp }: { provincias: string[]; mpDisponible: boolean; descuentoTransferenciaPct: number; comisionPagoPct: number; whatsapp?: string | null }) {
  const { lineas, listo, cotizacion } = useCarrito();
  const [provincia, setProvincia] = useState("");
  const [cp, setCp] = useState("");
  const [ciudad, setCiudad] = useState("");
  // 1/12: 4 de 4 que entraron al checkout se fueron en los datos, y 9 de cada 10 pedidos son de Carlos Paz.
  // Un toque completa localidad, provincia y CP; el envío aparece solo. Se puede corregir a mano.
  const soyDeCarlosPaz = () => {
    setCiudad("Villa Carlos Paz");
    if (provincias.includes("Córdoba")) setProvincia("Córdoba");
    setCp("5152");
    paso("checkout_atajo_zona");
  };
  // 14/12: los anuncios van a Córdoba Capital; el atajo de Carlos Paz solo les servía a los de acá.
  const soyDeCordoba = () => {
    setCiudad("Córdoba");
    if (provincias.includes("Córdoba")) setProvincia("Córdoba");
    setCp("5000");
    paso("checkout_atajo_zona");
  };
  const esAtajo = (ciudad === "Villa Carlos Paz" && cp === "5152") || (ciudad === "Córdoba" && cp === "5000");
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [opcionId, setOpcionId] = useState("");
  const [errorEnvio, setErrorEnvio] = useState("");
  const [cotizandoEnvio, setCotizandoEnvio] = useState(false);
  const [medio, setMedio] = useState(mpDisponible ? "MERCADOPAGO" : "TRANSFERENCIA");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const consulta = useRef(0);
  // Un evento por paso y por visita al checkout (solo el registro propio, no Meta): mide dónde se va la gente.
  const medidos = useRef(new Set<string>());
  const paso = (e: string) => {
    if (medidos.current.has(e)) return;
    medidos.current.add(e);
    registrar(e);
  };
  // Beneficio por recomendación: se consulta cuando ya hay email o WhatsApp, y el servidor lo vuelve a calcular al confirmar.
  const [contacto, setContacto] = useState({ email: "", telefono: "" });
  const [beneficio, setBeneficio] = useState<{ pct: number; texto: string | null; tipo?: string | null }>({ pct: 0, texto: null });
  const [traeAmigo, setTraeAmigo] = useState(false);
  useEffect(() => setTraeAmigo(/\bamigo-[a-z0-9]{4,12}\b/i.test(leerOrigen())), []);
  useEffect(() => {
    if (!contacto.email.includes("@") && contacto.telefono.replace(/\D/g, "").length < 8) return setBeneficio({ pct: 0, texto: null });
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/recomendacion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...contacto, origen: leerOrigen() }) });
        setBeneficio(await r.json());
      } catch {
        setBeneficio({ pct: 0, texto: null });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [contacto]);
  const leerContacto = (e: React.FocusEvent<HTMLInputElement>) => setContacto((c) => ({ ...c, [e.target.name]: e.target.value.trim() }));
  // Paso 1 completo cuando nombre y WhatsApp están cargados (el email es opcional) (se mira al salir de cualquiera de los tres).
  const verDatos = (e: React.FocusEvent<HTMLInputElement>) => {
    const f = e.target.form;
    if (!f) return;
    const v = (n: string) => String((f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "");
    if (datosCompletos(v("nombre"), v("email"), v("telefono"))) paso("checkout_datos");
  };
  const cpValido = /^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(cp.trim());

  // El envío se calcula solo apenas hay provincia y código postal, y se recalcula si cambia el carrito.
  useEffect(() => {
    if (!listo || !provincia || !cpValido || !lineas.length) {
      setEnvio(null);
      return;
    }
    const n = ++consulta.current;
    setCotizandoEnvio(true);
    setErrorEnvio("");
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/envio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lineas, cp, provincia }) });
        const datos = await r.json();
        if (n !== consulta.current) return;
        if (!r.ok) throw new Error(datos.error);
        setEnvio(datos);
        paso(datos.puedePagar ? "checkout_envio" : "checkout_bajo_minimo");
        setOpcionId((previa) => (datos.opciones.some((o: Opcion) => o.id === previa) ? previa : (datos.opciones.find((o: Opcion) => o.masBarata)?.id ?? "")));
      } catch (e) {
        if (n !== consulta.current) return;
        setEnvio(null);
        paso("checkout_error_envio");
        setErrorEnvio(e instanceof Error && e.message ? e.message : "No pudimos calcular el envío");
      } finally {
        if (n === consulta.current) setCotizandoEnvio(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [listo, lineas, provincia, cp, cpValido]);

  const modalidadElegida = envio?.opciones.find((o) => o.id === opcionId)?.modalidad;
  const elegidoAMano = useRef(false);
  useEffect(() => {
    if (modalidadElegida === "propia" && !elegidoAMano.current) setMedio("AL_RECIBIR");
    if (modalidadElegida && modalidadElegida !== "propia") setMedio((m) => (m === "AL_RECIBIR" ? (mpDisponible ? "MERCADOPAGO" : "TRANSFERENCIA") : m));
  }, [modalidadElegida, mpDisponible]);
  const elegirMedio = (m: string) => {
    elegidoAMano.current = true;
    setMedio(m);
  };

  if (!listo || (lineas.length > 0 && !cotizacion)) return <p className="text-stone-600">Cargando…</p>;
  // Antes de saber el código postal se frena solo si no llega ni al mínimo de Carlos Paz; con el CP, el servidor decide.
  if (!cotizacion?.puedePagarEnZona) {
    return (
      <div className="rounded-xl border border-tierra-200 bg-white p-6">
        <p className="font-medium">{lineas.length ? `Te faltan ${pesosCliente(Math.max(0, (cotizacion?.compraMinimaPropia ?? 0) - (cotizacion?.subtotal ?? 0)))} para llegar a la compra mínima.` : "Tu carrito está vacío."}</p>
        <Link href={lineas.length ? "/carrito" : "/catalogo"} className="btn mt-3">{lineas.length ? "Volver al carrito" : "Ver catálogo"}</Link>
      </div>
    );
  }

  const opcion = envio?.opciones.find((o) => o.id === opcionId);
  // Experimento B (28/11): con reparto propio se ofrece pagar al recibir, y va preseleccionado (política del 21/11).
  const propia = opcion?.modalidad === "propia";
  // Si cambió a correo, «al recibir» no corre: el pedido sale con el medio de antes.
  const medioFinal = medio === "AL_RECIBIR" && !propia ? (mpDisponible ? "MERCADOPAGO" : "TRANSFERENCIA") : medio;
  // Antes de elegir el envío el medio todavía no está decidido: el email recién se pide si termina en Mercado Pago.
  const emailPedido = Boolean(opcion) && medioFinal === "MERCADOPAGO";
  const subtotal = cotizacion.subtotal;
  const descuento = medioFinal === "TRANSFERENCIA" ? Math.round((cotizacion.subtotalTransferible ?? subtotal) * descuentoTransferenciaPct) / 100 : 0;
  const descuentoAmigo = beneficio.pct > 0 ? Math.round(subtotal * beneficio.pct) / 100 : 0;
  // Mismo cálculo que el servidor: con tarjeta el envío lleva la comisión adentro.
  const precioEnvio = (p: number, fijo = false) => envioQueSeCobra(p, medioFinal === "MERCADOPAGO" ? "MERCADOPAGO" : "TRANSFERENCIA", comisionPagoPct, fijo);
  const envioCobrado = precioEnvio(opcion?.precio ?? 0, opcion?.modalidad === "propia");
  // Igual que el servidor: total redondo a $100 para abajo (la diferencia es descuento).
  const totalExacto = subtotal - descuento - descuentoAmigo + envioCobrado;
  const total = totalExacto >= 1000 ? Math.floor(totalExacto / 100) * 100 : totalExacto;

  async function confirmar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!opcion) return setError("Elegí una opción de envío");
    if (envio && !envio.puedePagar) return setError(`El pedido no llega a la compra mínima de ${pesosCliente(envio.compraMinima)} para tu zona`);
    setEnviando(true);
    paso("checkout_confirmar");
    const f = new FormData(e.currentTarget);
    const cliente = Object.fromEntries(["nombre", "email", "telefono", "calle", "ciudad", "notas"].map((k) => [k, f.get(k)]));
    try {
      const r = await fetch("/api/pedidos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lineas, cliente: { ...cliente, provincia, cp }, envioOpcionId: opcion.id, medioPago: medioFinal, origen: leerOrigen() }) });
      const datos = await r.json();
      if (!r.ok) throw new Error(datos.error);
      paso("checkout_pedido");
      paso(medioFinal === "MERCADOPAGO" ? "checkout_a_mp" : medioFinal === "AL_RECIBIR" ? "checkout_al_recibir" : "checkout_transferencia");
      window.location.href = datos.url;
    } catch (err) {
      registrar("checkout_error_pedido");
      setError(err instanceof Error && err.message ? err.message : "No pudimos registrar el pedido");
      setEnviando(false);
    }
  }

  const radio = (activo: boolean) => `flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${activo ? "border-acopio-600 bg-acopio-50" : "border-tierra-200 bg-white"}`;

  return (
    <form onSubmit={confirmar} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {/* En el celular el resumen (y su botón de WhatsApp) queda abajo de todo el formulario, y 11 de 15 se iban
            en «datos» sin completarlo (7 días al 19/11). Esta caja ofrece la salida a la charla antes del formulario. */}
        {whatsapp && (
          <div className="rounded-xl border border-acopio-100 bg-acopio-50 p-4 lg:hidden">
            <p className="font-medium text-acopio-900">¿Preferís terminarlo por WhatsApp?</p>
            <p className="mb-3 mt-1 text-sm text-stone-700">Te abrimos la charla con tu pedido ({pesosCliente(subtotal)}) ya escrito y ahí coordinamos la entrega y el pago.</p>
            <PedirWhatsapp numero={whatsapp} lineas={cotizacion.lineas} subtotal={subtotal} medirComo="checkout_whatsapp" texto="Seguir por WhatsApp" />
          </div>
        )}
        <fieldset className="rounded-xl border border-tierra-200 bg-white p-4">
          <legend className="px-1 font-display text-lg font-semibold">1. Tus datos</legend>
          {/* En el celular la franja de arriba no se ve: lo que más tranquiliza (cuánto sale el envío y cuándo se paga) va antes de los campos. */}
          {cotizacion.envioBajoMinimo > 0 && (
            <p className="mb-3 rounded-lg bg-acopio-50 px-3 py-2 text-sm text-acopio-800">
              📍 En Villa Carlos Paz: envío {pesosCliente(cotizacion.envioBajoMinimo)}, sin compra mínima, y pagás cuando te llega. Solo necesitamos tu nombre, tu WhatsApp y la dirección.
            </p>
          )}
          {traeAmigo && beneficio.tipo !== "premio" && (
            <p className="mb-3 rounded-lg bg-acopio-50 px-3 py-2 text-sm text-acopio-800">Te recomendó un amigo: si es tu primera compra, tenés 5% de descuento. Se aplica solo al poner tu email o WhatsApp.</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="etiqueta" htmlFor="nombre">Nombre y apellido o razón social</label><input className="campo" id="nombre" name="nombre" autoComplete="name" required minLength={3} onBlur={verDatos} /></div>
            <div><label className="etiqueta" htmlFor="telefono">WhatsApp (con código de área)</label><input className="campo" id="telefono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" required onBlur={(e) => { leerContacto(e); verDatos(e); }} /></div>
            {/* 8/12: 4 de 5 se iban acá. El email es opcional (coordinamos por WhatsApp); Mercado Pago sí lo pide. */}
            <div><label className="etiqueta" htmlFor="email">{emailPedido ? "Email (lo pide Mercado Pago)" : "Email (opcional)"}</label><input className="campo" id="email" name="email" type="email" autoComplete="email" required={emailPedido} onBlur={(e) => { leerContacto(e); verDatos(e); }} /></div>
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-tierra-200 bg-white p-4">
          <legend className="px-1 font-display text-lg font-semibold">2. Entrega</legend>
          {!esAtajo && (
            <button type="button" onClick={soyDeCarlosPaz} className="mb-3 w-full rounded-lg border border-acopio-200 bg-acopio-50 px-3 py-2 text-left text-sm font-medium text-acopio-800">
              📍 Soy de Villa Carlos Paz <span className="font-normal text-stone-600">· completar localidad y código postal</span>
            </button>
          )}
          {!esAtajo && (
            <button type="button" onClick={soyDeCordoba} className="mb-3 w-full rounded-lg border border-acopio-200 bg-acopio-50 px-3 py-2 text-left text-sm font-medium text-acopio-800">
              📍 Soy de Córdoba Capital <span className="font-normal text-stone-600">· completar localidad y código postal</span>
            </button>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="etiqueta" htmlFor="calle">Calle y número</label><input className="campo" id="calle" name="calle" autoComplete="street-address" required minLength={4} /></div>
            <div><label className="etiqueta" htmlFor="ciudad">Localidad</label><input className="campo" id="ciudad" name="ciudad" autoComplete="address-level2" required value={ciudad} onChange={(e) => setCiudad(e.target.value)} /></div>
            <div>
              <label className="etiqueta" htmlFor="provincia">Provincia</label>
              <select className="campo" id="provincia" required value={provincia} onChange={(e) => setProvincia(e.target.value)}>
                <option value="">Elegí</option>
                {provincias.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div><label className="etiqueta" htmlFor="cp">Código postal</label><input className="campo" id="cp" inputMode="numeric" autoComplete="postal-code" required value={cp} onChange={(e) => setCp(e.target.value)} /></div>
            <div><label className="etiqueta" htmlFor="notas">Aclaraciones (opcional)</label><input className="campo" id="notas" name="notas" maxLength={500} /></div>
          </div>

          <div className="mt-4" aria-live="polite">
            {!provincia || !cpValido ? (
              <p className="text-sm text-stone-600">Completá provincia y código postal para ver las opciones de envío.</p>
            ) : errorEnvio ? (
              <p className="text-sm text-red-700">{errorEnvio}</p>
            ) : !envio ? (
              <p className="text-sm text-stone-600">Calculando envío…</p>
            ) : !envio.puedePagar ? (
              <p className="text-sm text-red-700">
                Para tu zona la compra mínima es {pesosCliente(envio.compraMinima)}: te faltan {pesosCliente(envio.falta)}. En Villa Carlos Paz y el sur de Punilla {cotizacion.envioBajoMinimo > 0 ? <>no hay mínimo (envío {pesosCliente(cotizacion.envioBajoMinimo)})</> : <>es {pesosCliente(cotizacion.compraMinimaPropia)}</>}. <Link href="/carrito" className="underline">Volver al carrito</Link>
              </p>
            ) : (
              <div className={`space-y-2 ${cotizandoEnvio ? "opacity-60" : ""}`}>
                <p className="text-xs text-stone-600">{envio.bultos} {envio.bultos === 1 ? "bulto" : "bultos"} · {envio.pesoTotalKg} kg aprox.</p>
                {envio.opciones.map((o) => (
                  <label key={o.id} className={radio(o.id === opcionId)}>
                    <input type="radio" name="envio" className="mt-1" checked={o.id === opcionId} onChange={() => setOpcionId(o.id)} />
                    <span className="flex-1">
                      <span className="block text-sm font-medium">{o.nombre} {o.masBarata && <span className="chip ml-1 bg-acopio-100 text-acopio-700">La más barata</span>}</span>
                      <span className="block text-xs text-stone-600">{o.plazo}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{o.precio > 0 ? pesosCliente(precioEnvio(o.precio, o.modalidad === "propia")) : "Sin cargo"}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-tierra-200 bg-white p-4">
          <legend className="px-1 font-display text-lg font-semibold">3. Pago</legend>
          <div className="space-y-2">
            {propia && (
              <label className={radio(medioFinal === "AL_RECIBIR")}>
                <input type="radio" name="medio" className="mt-1" checked={medioFinal === "AL_RECIBIR"} onChange={() => elegirMedio("AL_RECIBIR")} />
                <span><span className="block text-sm font-medium">Pagás cuando te llega</span><span className="block text-xs text-stone-600">En efectivo o por transferencia, cuando te lo entregamos. Te escribimos por WhatsApp para coordinar.</span></span>
              </label>
            )}
            {mpDisponible && (
              <label className={radio(medioFinal === "MERCADOPAGO")}>
                <input type="radio" name="medio" className="mt-1" checked={medioFinal === "MERCADOPAGO"} onChange={() => elegirMedio("MERCADOPAGO")} />
                <span><span className="block text-sm font-medium">Mercado Pago</span><span className="block text-xs text-stone-600">Tarjeta, débito o dinero en cuenta. Te llevamos a Mercado Pago para pagar.</span></span>
              </label>
            )}
            <label className={radio(medioFinal === "TRANSFERENCIA")}>
              <input type="radio" name="medio" className="mt-1" checked={medioFinal === "TRANSFERENCIA"} onChange={() => elegirMedio("TRANSFERENCIA")} />
              <span>
                <span className="block text-sm font-medium">Transferencia bancaria {descuentoTransferenciaPct > 0 && (cotizacion.subtotalTransferible ?? subtotal) > 0 && <span className="chip ml-1 bg-acopio-100 text-acopio-700">{descuentoTransferenciaPct}% de descuento</span>}</span>
                <span className="block text-xs text-stone-600">Te mostramos los datos al confirmar y nos mandás el comprobante.{comisionPagoPct > 0 && " Además, el envío te sale más barato."}</span>
              </span>
            </label>
          </div>
          {/* El envío cambia según cómo pague: si no se dice, parece un cargo escondido. */}
          {comisionPagoPct > 0 && opcion && opcion.precio > 0 && opcion.modalidad !== "propia" && (
            <p className="mt-3 text-xs text-stone-600">
              Pagando por transferencia el envío sale {pesosCliente(opcion.precio)} en vez de {pesosCliente(precioEnvio(opcion.precio))}: con tarjeta se suma el costo de la operación.
            </p>
          )}
        </fieldset>
      </div>

      <aside className="h-fit space-y-3 rounded-xl border border-tierra-200 bg-white p-5 lg:sticky lg:top-28">
        <h2 className="font-display text-lg font-semibold">Resumen</h2>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between"><dt>Productos ({cotizacion.unidades})</dt><dd className="tabular-nums">{pesosCliente(subtotal)}</dd></div>
          {descuento > 0 && <div className="flex justify-between text-acopio-700"><dt>Descuento por transferencia</dt><dd className="tabular-nums">− {pesosCliente(descuento)}</dd></div>}
          {descuentoAmigo > 0 && <div className="flex justify-between text-acopio-700"><dt>{beneficio.texto}</dt><dd className="tabular-nums">− {pesosCliente(descuentoAmigo)}</dd></div>}
          <div className="flex justify-between"><dt>Envío</dt><dd className="tabular-nums">{opcion ? (envioCobrado > 0 ? pesosCliente(envioCobrado) : "Sin cargo") : "A calcular"}</dd></div>
          <div className="flex justify-between border-t border-tierra-200 pt-2 text-xl font-semibold"><dt>Total</dt><dd className="tabular-nums">{pesosCliente(total)}</dd></div>
        </dl>
        {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="btn w-full" disabled={enviando || !opcion || cotizandoEnvio}>{enviando ? "Confirmando…" : medioFinal === "MERCADOPAGO" ? "Confirmar y pagar" : "Confirmar pedido"}</button>
        <PedirWhatsapp numero={whatsapp} lineas={cotizacion.lineas} subtotal={subtotal} medirComo="checkout_whatsapp" />
        <Link href="/carrito" className="block text-center text-sm text-stone-600 underline">Volver al carrito</Link>
      </aside>
    </form>
  );
}
