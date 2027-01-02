// Atender un mensaje entrante, venga de WhatsApp, Messenger o Instagram.
//
// Los tres canales llegan por webhooks distintos pero se atienden igual: se guarda el mensaje
// (el id de Meta es clave primaria, así una reentrega no se contesta dos veces), se respeta si
// una persona tomó la charla o si el prospecto pidió la baja, y contesta el mismo vendedor.
// Lo único que cambia por canal es cómo se manda la respuesta.

import { diaElegidoKit, planGuiaReventaKit, preguntaReventaKit } from "./kit-chat";
import { notaSaldoPendiente } from "./saldos-pendientes";
import { direccionParaMostrar } from "./direccion-mostrar";
import { imagenRecibo } from "./presupuesto-firma";
import { barrioPagoAntes, detalleEnvioCordoba, envioCordobaPara, ENVIO_CORDOBA_AL_RECIBIR, ENVIO_CORDOBA_TRANSFERENCIA, textoViajeCordobaPedido, respaldoViajeCordoba } from "./cordoba-viaje";
import { PAGO_AL_RECIBIR } from "./politica";
import { botPasaAlRecibir } from "./cobro-permiso";
import { avisoDelEquipo } from "./dicho-equipo";
import { esSpamConLink } from "./spam-link";
import { conFirma, conPresentacion } from "./whatsapp-saludo";
import { hablaDeFueraDeZona, zonaDeLugar } from "./envio-zona";
import { detectar, esAutorespuestaEnRedes, esRespuestaAutomatica, pideAsesorSeco, pidePersona, pideSuspender, preguntaSiEsHumano, RESPUESTA_NO_SOY_HUMANO, yaDijoAvisoSalud } from "./asistente";
import { BOTON_CERRADOR, pideHumano } from "./cerrador";
import { buscarEnCatalogo, comboDelAnuncio, comboDelAnuncioAgotado, type Accion, type EnvioCotizado, type Respuesta } from "./asistente-catalogo";
import { cotizarEnvioChat, envioZonaPropia } from "./envio-chat";
import { KIT_REGALO } from "./punto-acopio";
import { argumentoCombo } from "./combos-tema";
import { responderComoVendedor, vendedorActivo, precioEnChat, type Turno } from "./vendedor";
import { lineasConPrecioChat } from "./precio-chat";
import { enviarSaliente, enviarTexto, marcarLeido, mostrarEscribiendo, paraWhatsapp } from "./whatsapp-cloud";
import { faltaEsperarMs } from "./demora-humana";
import { TRIO_SLUG, hablaDelTrio, instruccionTrioSinStock, reemplazarCombos } from "./trio-sin-stock";
import { ordenarParaVer, primerNombre, leerToque, pagaAlRecibir, confirmaPedido, asienteAlCierre, aceptamosAlRecibir, hablaDeComoSePaga, pideDatosTransferencia, vaATransferir, ultimaEleccionPago, planDeNada, planSinApuro, soloAgradece, esAgradecimiento, tieneDireccion, soloDireccion, sinFrasePago, planTrae, planVer, planWhatsapp, postergaCompra, noPorAhora, CIERRE_NO_POR_AHORA, pidePreciosPorKilo, textoPreciosPorKilo, MARCA_PRECIOS_POR_KILO, esPrimerPedidoDePrecios, esToqueReactivacion, textoPrimeraListaPorKilo, OPCIONES_ZONA_PRIMERA_LISTA, quiereVer, textoParaPanel, sinRepreguntarCiudad, nombraElTrio, anuncioDelTrio, textoComboSinIA, MARCA_COMBO_SIN_IA, BOTONES_ZONA_SIN_IA, preguntaQueTraeElCombo, textoQueTraeSinIA, preguntaDondeEstan, textoDondeEstanSinIA, aceptaComboOfrecido, textoPideDireccionSinIA, type PedidoArmado, type Saliente, listaDeProductos } from "./whatsapp-interactivo";
import { enlacePedido, leerPedido } from "./pedido-enlace";
import { lugarCotizado } from "./lugar-cotizado";
import { cotizamosViajeCordoba, envioCotizadoEnCharla, lugarDelHistorial, ultimoEnvioFuePorCorreo, clienteNombraFueraDeZona, pideCambioDePedido, sumarLineas, zonaQueDijoElCliente, dijoDeDonde, vecinaQueDijoElCliente } from "./pedido-charla";
import { combosTienda, cotizarCarrito, productosTienda } from "./tienda";
import { abreSuper, saludoDeNuevo, gondolaDe, guardadoSuper, leerGuardadoSuper, leerToqueSuper, planGondola, planMenuSuper, planNoEsta, planOtraDireccion, planPideDireccion, planCualDeEstos, planSeguirPorGondolas, planPresentaciones, planSumado, planSumadoAlTrio, MARCA_TOTAL_CON_ENVIO, planTerminar, planVerPedido, presentacionesDe, productosDeGondola, regaloDe, sumarAlCamino, vendibleEnSuper, LUGAR_SUPER } from "./super-chat";
import { NOTA_LISTA_ENVIADA, listaPorVarios, pideListaDePrecios, planListaDeGrupo, planListaDePrecios } from "./lista-precios";
import { dichoPorElCliente, palabras, productosNombrados, vaDirectoAlProducto } from "./producto-nombrado";
import { esReclamoParaPersona, espejarLargo, juntarListaConRespuesta, sinMediaSiReclama, textoReclamoPersona } from "./espejo";
import { leerCoordenadas, ubicacionExacta } from "./mapa";
import { preguntaCuandoLlega, respuestaCuandoLlega } from "./cuando-llega";
import { grupoReparto, leerNotas } from "./tablero";
import { conPedidoDeUbicacion, direccionParaCargar, lePedimosDireccion, pedidoDePunto, pedidoDeUbicacion, respuestaAlPunto, textoPuntoGuardado, textoDireccionCargada, textoPedidoSinDireccion } from "./falta-direccion";
import { NOTA_NO_ENTIENDE, OPCIONES_NO_ENTIENDE, noEntiende, planRepararCarrito, textoNoEntiendeOtraVez, yaNoEntendioAntes } from "./no-entiende";
import { completarEntrega, comproKit, crearPedidoKit, kitAbierto, crearPedidoWhatsapp, numeroPedido, reemplazarOrden, sumarAOrden } from "./pedidos";
import { guardadoKit, leerGuardadoKit, leerToqueKit, planConfirmaDireccionKit, planConfirmaKit, planOtraCiudadKit, planPresentaKit, planPreguntaZonaKit, planPresupuestoKit, planTraeKit, primerMensajeKit, provinciaCorreoKit, hablaDeOtroProducto, quiereElKit, textoPideDireccionKit, tocaPresentarKit, zonaKitDeTexto, zonaKitDelHistorial, MARCA_PRESENTACION } from "./kit-chat";
import { avisarCambioNoCargado, conTotalReal, esCambioDeCantidad, textoTrasSumar } from "./sumar-pedido";
import { superaTopeIA } from "./tope-ia";
import { ordenarYPartir, pausasDeTanda, sinFraseColgada } from "./envio-pausado";
import { esTengoUnaDuda } from "./pedido-charla";
import { aceptaPresupuesto, cierraPresupuestoAlRecibir } from "./presupuesto-aceptado";
import { envioSegunDireccion } from "./localidad";
import { dioPorCerrada } from "./whatsapp-recordatorio";
import { AVISOS_WHATSAPP, avisarSantiago } from "./avisos";
import { fotosOportunas, fotoComboSinIA } from "./galeria";
import { esPedidoWeb, leerPedidoWeb, resolverPedidoWeb } from "./pedido-web";
import { catalogo } from "./asistente-catalogo";
import { leerConfig } from "./config";
import { MINIMO_ZONA_PAGA } from "./envios/tabla";
import { pesos, precioTransferencia, renglonCombo } from "./precios";
import { baseTransferencia, esPrecioFijo, pctTransferenciaCombo, PRECIO_FIJO_DESDE } from "./precio-fijo";
import { sinLoEnEspera } from "./recompra-reglas";
import { zonaSinMinimo, envioPropioPara } from "./minimo-zona";
import { cargoVecinaPorLugar } from "./envios/vecinas";

/** Transferencia de la Despensa redondeada a $100, la misma que ya cotizan el bot y el equipo ($35.500 → $32.700). */
const transferenciaAlCien = (precio: number, pct: number) => (pct > 0 ? Math.round((precio * (1 - pct / 100)) / 100) * 100 : null);
import { urlSitio } from "./sitio";
import { canalDe, enviarMeta, marcarVistoMeta } from "./meta-mensajes";
import { quitarPregunta } from "./quitar-pregunta";
import { cambiarEstado, estadoDe, guardarPedido, respuestasRecientes, entrantesRecientes, historialDe, pedidoGuardado, ultimoDelCliente, registrarAnuncio, registrarEntrante, registrarSalida, anuncioSinContestar } from "./whatsapp-memoria";
import { bajaDePromos, esMensajeDeOferta, leerPromo, pideNoPromos, promoVigente } from "./promo-semanal";
import { contextoProspecto, darDeBaja, datosProspecto, enviarProspecto, esBaja } from "./whatsapp-prospectos";
import { derivacion } from "./derivacion";
import { AVISO_SUPLEMENTOS } from "./sitio";
import { NOMBRE_MEDIO, respuestaMedio } from "./whatsapp-media";
import { describirFotoConMotivo } from "./ver-foto";
import { transcribirAudio } from "./oir-audio";
import { aplicarComprobante, leerComprobante, type ResultadoComprobante } from "./comprobante";
import { nombraLoNegado, niegaProducto, notaDeCambios } from "./negacion";
import { pedidoIncompleto, totalDicho } from "./total-coherente";
import { medioDeCierre, textoDescuentoTransferencia } from "./cobro";
import { anuncioDatiles5kg, instruccionDatiles5kg } from "./datiles-5kg";
import { anuncioDeMixes, instruccionTrioMixes, pideTrioDeMixes, textoTrioMixes, trioMixesSeVende, TRIO_MIXES_SLUG, type EstadoTrioMixes } from "./trio-mixes";
import { contestaEste, esperaRafagaMs, ESPERA_MEDIO_MS, textoDeRafaga } from "./espera-rafaga";
import { esReclamoDeProducto, textoReclamo, charlaTieneComprobante, clienteDiceQuePago, equipoDijoQueVa, notaEquipoDijoQueVa, esDudaDeConfianza, esperaElPedido, hoyEnArgentina, llegaAlVendedor, notaPedidoQueSalio, notaPedidoSinPagar, notaPlazoEntrega, soloAcuse, rechazaOferta, yaMandoComprobante, sinPreguntaDeCortesia, cierraLaCharla, preguntaDeCierre, yaLeDijimos, yaLeDijimosQueVaPorCorreo } from "./atencion-reglas";
import { completarDireccion, coordenadasDeUbicacion, guardarUbicacion, direccionDeUbicacion, leerDireccionDeFoto } from "./direccion-cliente";
import { prisma } from "./prisma";
import { MARCA_PROVEEDOR } from "./whatsapp-proveedores";
import { telefonoFin } from "./telefono";
import { textoCiudadSinIA, nombraOtraProvincia } from "./ciudad-sin-ia";
import { NO_LO_ENCONTRE, productoPreguntado, productosQueCoinciden, preguntaCorta, productoPendiente, productoQueNoEsta, textoPrecioProductoSinIA } from "./precio-producto-sin-ia";
import { PEDIDO_CERRADO, vuelveAComprar } from "./vuelve-a-comprar";
import { ID_REPETIR, ID_REPITE, ID_REPITE_OTRA, leerRespuesta, leerToqueRepetir, lineasParaRepetir, TEXTO_BIEN, TEXTO_CAMBIAR, TEXTO_MAL, TEXTO_MAL_DETALLE, TEXTO_OTRA_DIRECCION, TEXTO_REPETIR_A_MANO, textoRepetir, ultimoAutomatico } from "./posventa-chat";
import { asentimientoSuelto, ciudadDelPrimerMensaje, diceQueSi, pideProductoSuelto, preguntaDelTrio, respuestaPrimera, ES_ESPERA_SIN_IA, esperaSinIA, etapaDeVenta, graciasSuelto, PIDE_ZONA, quierePedir, respuestaSinIA, RESPUESTA_SALUDO, saludoSuelto, SIGUE_DIRECCION } from "./respuestas-sin-ia";
import { cierreTrioDeLaTanda, caminoTrio, trioCotizado } from "./direccion-sin-ia";
import { envioPedidoZonaPropia as envioPropiaSinIA } from "./envio-zona";
import { PRECIO_CHAT as PRECIO_CHAT_SIN_IA } from "./precio-chat";
import { sinPerfecto } from "./sin-perfecto";
import { diaPedidoPorCliente, entregaCortaPedida, horaSalidaPactada, respaldoReparto, textoSalidaRepartoPedida } from "./salida-reparto";
import { montoPagandoAntes, montoTransferenciaAlRecibir, respuestaTransferencia, textoDatosSinApuro, textoTransferirAlRecibir } from "./transferencia-zona";

const SALUD =
  "Entiendo, y qué bueno que te estés cuidando 💚 Sobre salud no te puedo aconsejar, eso lo ve mejor tu médico o nutricionista. " +
  "Lo que sí puedo es contarte qué productos son sin azúcar agregada y pasarte precios. ¿Querés que te los pase?";

const DERIVADO = "Dale, ya le paso tu mensaje al equipo y te escribimos por acá en un rato 🙌";

// Un identificador no va entero a los logs: con los últimos cuatro alcanza para seguir una charla.

export const cola = (n: string) => `…${n.slice(-4)}`;

/** Manda un texto por el canal que corresponda a la charla. */
export async function enviarPorCanal(clave: string, texto: string): Promise<boolean> {
  return canalDe(clave) === "whatsapp" ? enviarTexto(clave, texto) : enviarMeta(clave, texto);
}

export type Entrada = {
  clave: string; // teléfono, o fb./ig. + id
  idMensaje: string;
  nombre: string | null;
  texto: string | null; // null: no es texto ni botón (audio, foto, sticker...)
  toque?: string | null; // id del botón o fila que tocó, en WhatsApp
  tipo: string;
  guardar?: string; // lo que queda en la charla, si no es el texto (foto, audio, reacción)
  silencioso?: boolean; // reacción o sticker: se guarda y no se contesta
  anuncio?: { id: string | null; titulo: string | null; texto: string | null; ctwaClid: string | null } | null;
  // 20/12: viene de la cola del webhook (cola-webhook.ts). Si el mensaje ya estaba guardado pero nadie le contestó, se atiende.
  reintento?: boolean;
};

const limpiarSaliente = (m: Saliente): Saliente =>
  m.tipo === "texto" ? { ...m, texto: sinFraseColgada(sinPerfecto(m.texto)) } : m.tipo === "botones" || m.tipo === "lista" || m.tipo === "cta" || m.tipo === "ubicacion" ? { ...m, cuerpo: sinPerfecto(m.cuerpo) } : m;

// 15/12: desde cuándo ve «escribiendo…» cada charla (en esta misma ejecución). La primera respuesta espera lo que
// tardaría una persona en escribirla (2 a 6 s, demora-humana.ts) y después se borra: lo que sigue sale seguido.
const escribiendoDesde = new Map<string, number>();
// 18/12: el último mensaje del cliente, para volver a mostrar «escribiendo…» entre un mensaje y el siguiente.
const ultimoEntrante = new Map<string, string>();
async function demoraHumana(clave: string, largo: number): Promise<void> {
  const desde = escribiendoDesde.get(clave);
  if (desde === undefined) return;
  escribiendoDesde.delete(clave);
  const ms = faltaEsperarMs(desde, Date.now(), largo);
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
}

async function responder(clave: string, texto0: string): Promise<boolean> {
  const texto = sinPerfecto(texto0);
  await demoraHumana(clave, texto.length);
  const enviado = await enviarPorCanal(clave, texto);
  console.log("chat: envío", { canal: canalDe(clave), de: cola(clave), enviado });
  if (enviado) await registrarSalida(clave, "bot", texto);
  // Messenger o Instagram rechazó la respuesta (hoy: la app de Meta todavía no tiene pages_messaging aprobado).
  // El cliente queda sin contestar: a Santiago le llega un aviso por charla y por día para que conteste a mano.
  else if (canalDe(clave) !== "whatsapp" && (await primeraVezHoy(`meta-sin-envio-${clave}`).catch(() => false))) {
    const donde = canalDe(clave) === "messenger" ? "Messenger" : "Instagram";
    await avisarSantiago(
      `${donde}: no se pudo contestar`,
      `💬 Te escribieron por ${donde} y el bot no pudo responder (Meta bloquea el envío hasta que la app tenga el permiso de mensajes aprobado). Contestá a mano desde la bandeja: https://business.facebook.com/latest/inbox/all\nÚltimo mensaje que quería mandar: «${texto.slice(0, 200)}»`,
      { mail: false },
    ).catch(() => false);
  }
  return enviado;
}

/** El mismo envío de texto, para quien escribe fuera de una charla entrante (seguimientos de Marcos). */
export const responderTexto = responder;

/** Manda una tanda de mensajes de WhatsApp en orden y deja cada uno en el panel. */
// 23/12 (Mariela): dos mensajes del cliente casi juntos armaron dos respuestas iguales al mismo tiempo. Un texto igual al
// último que mandamos (en la última hora) no sale de nuevo; el candado evita la carrera dentro de la misma instancia.
const enviandoA = new Map<string, Set<string>>();
async function yaSeMando(clave: string, texto: string): Promise<boolean> {
  if (texto.trim().length < 15) return false;
  const filas = await prisma.$queryRaw<{ texto: string }[]>`SELECT "texto" FROM "WhatsappMensaje" WHERE "telefono" = ${clave} AND "de" IN ('bot','persona') AND "fecha" > now() - interval '1 hour' ORDER BY "fecha" DESC LIMIT 3`.catch(() => []);
  return filas.some((f: { texto: string }) => f.texto.trim() === texto.trim());
}

export async function responderWhatsapp(clave: string, salientes0: Saliente[]): Promise<void> {
  const salientes = ordenarYPartir(salientes0.map(limpiarSaliente));
  const pausas = pausasDeTanda(salientes);
  await demoraHumana(clave, textoParaPanel(salientes[0] ?? { tipo: "texto", texto: "" }).length);
  for (const [i, m] of salientes.entries()) {
    if (pausas[i] > 0) {
      const id = ultimoEntrante.get(clave);
      if (id && canalDe(clave) === "whatsapp") await mostrarEscribiendo(id).catch(() => false);
      await new Promise((r) => setTimeout(r, pausas[i]));
    }
    const tx = textoParaPanel(m);
    const enCurso = enviandoA.get(clave) ?? new Set<string>();
    if (enCurso.has(tx) || (await yaSeMando(clave, tx))) {
      console.log("chat: no se repite un mensaje igual", { de: cola(clave) });
      continue;
    }
    enCurso.add(tx); enviandoA.set(clave, enCurso);
    const enviado = await enviarSaliente(clave, m).finally(() => setTimeout(() => enCurso.delete(tx), 60_000));
    console.log("chat: envío", { canal: "whatsapp", tipo: m.tipo, de: cola(clave), enviado });
    if (enviado) await registrarSalida(clave, "bot", textoParaPanel(m));
  }
}

/** El pedido armado, cotizado por el servidor: los precios nunca salen del modelo. Con el envío si ya se sabe la zona. */
/** 18/12 (revisión): «¿qué tienen sin TACC?» pedía productos para celíacos y le salían los combos del mes. */
const BUSCA_UN_TIPO = /tacc|cel[ií]ac|gluten|diab[eé]t|vegan|sin az[uú]car|sin sal|keto|org[aá]nic/i;

/** El Trío de Mixes en el panel: si está activo, si se puede armar hoy y qué le falta (trio-mixes.ts). */
async function estadoTrioMixes(): Promise<{ combo: Awaited<ReturnType<typeof combosTienda>>[number]; estado: EstadoTrioMixes } | null> {
  const fila = await prisma.combo.findUnique({ where: { slug: TRIO_MIXES_SLUG }, select: { activo: true } });
  const [combo] = await combosTienda({ slug: TRIO_MIXES_SLUG });
  if (!fila || !combo) return null;
  return { combo, estado: { activo: fila.activo, disponible: combo.disponible, faltan: combo.faltan ?? [] } };
}

async function pedidoDe(lineas: { tipo: "producto" | "combo"; id: string; cantidad: number }[], envio?: EnvioCotizado | null, yaRevisado = false): Promise<PedidoArmado | null> {
  if (!lineas.length) return null;
  // Lo que no aseguramos (almendra) no se cotiza con botones de pago: sale y entra lo seguro (recompra-reglas).
  if (!yaRevisado) {
    const { lineas: seguras, quitados } = sinLoEnEspera(lineas, (await cotizarCarrito(lineas)).lineas);
    if (quitados.length) {
      console.log("chat: pedido con lo que no aseguramos, se cambia por lo seguro", quitados);
      const p = await pedidoDe(seguras, envio, true);
      return p ? { ...p, quitados } : null;
    }
  }
  const cfg = await leerConfig();
  // Si ya se sabe que entrega en Carlos Paz, rige el mínimo de la zona propia. Si todavía no se sabe la zona,
  // también: la mayoría es de Carlos Paz y decirle «te faltan $10.000» cuando ya llega le corta la compra
  // (pasó con Vilma). Si después resulta de otra zona, al cotizar el envío rige el mínimo general.
  // Con envío fijo bajo mínimo, en la zona no hay mínimo: se cotiza con 0 y el envío sale según el subtotal.
  const enZonaPropia = !envio || envio.zonaPropia === true || (envio.propia && envio.costo === 0);
  // Córdoba Capital y Malagueño (entrega propia con cargo): mínimo de la ruta, no el del correo (15/11).
  const enRuta = Boolean(envio && envio.propia && !envio.zonaPropia && (envio.costo ?? 0) > 0);
  const cotWeb = await cotizarCarrito(lineas, enZonaPropia ? (zonaSinMinimo(cfg) ? 0 : cfg.compraMinimaPropia) : enRuta ? Math.min(MINIMO_ZONA_PAGA, cfg.compraMinima) : undefined);
  if (!cotWeb.lineas.length) return null;
  // El resumen del carrito con el mismo precio que el resto del chat (Trío $24.000): ver precio-chat.ts.
  const chat = lineasConPrecioChat(cotWeb.lineas);
  const cot = chat.rebaja > 0
    ? { ...cotWeb, lineas: chat.lineas, subtotal: cotWeb.subtotal - chat.rebaja, conTransferencia: cotWeb.conTransferencia === null ? null : cotWeb.conTransferencia - chat.rebaja }
    : cotWeb;
  // El envío propio depende del subtotal real del pedido, no del que se sabía cuando se cotizó el lugar.
  if (envio?.zonaPropia) envio = envioZonaPropia(cfg, envio.lugar, cot.subtotal);
  return {
    camino: enlacePedido(lineas),
    renglones: cot.lineas.filter((l) => l.disponible).map((l) => `${l.cantidad > 1 ? `${l.cantidad} x ` : ""}${l.nombre} — ${pesos(l.subtotal)}`),
    total: pesos(cot.subtotal),
    conTransferencia: cot.conTransferencia ? pesos(cot.conTransferencia) : null,
    falta: cot.falta > 0 ? pesos(cot.falta) : null,
    envio: envio
      ? {
          ...envio,
          totalConEnvio: envio.costo !== null && envio.costo > 0 ? pesos(cot.subtotal + envio.costo) : null,
          transferenciaConEnvio:
            cot.conTransferencia && cfg.descuentoTransferenciaPct > 0 ? `${pesos(cot.conTransferencia + (envio.costo ?? 0))}${envio.costo === null ? " + envío" : ""}` : null,
        }
      : null,
  };
}

const lineasDeAcciones = (acciones?: Accion[]) => (acciones ?? []).map((a) => ({ tipo: a.clase, id: a.id, cantidad: a.cantidad }));
const lineasDeCamino = (camino: string) => leerPedido(camino.replace(/^\/carrito\?p=/, ""));

/** Tocó «Mercado Pago»: recién ahí va el link, dentro de un botón y explicado. Sin pasar por el modelo. */
async function cobrarConLink(clave: string, camino: string): Promise<void> {
  if (await cambiadoPorEspera(clave, camino)) return;
  await responderWhatsapp(clave, await planCobroLink(camino));
}

/**
 * Un botón de pago viejo (o el pedido guardado de antes) con algo que hoy no aseguramos: no se cobra. Se le explica,
 * se guarda el pedido seguro y vuelve a elegir zona y pago con eso. true si hubo que cambiarlo.
 */
async function cambiadoPorEspera(clave: string, camino: string): Promise<boolean> {
  const pedido = await pedidoDe(lineasDeCamino(camino));
  if (!pedido?.quitados?.length) return false;
  console.log("chat: botón de pago con lo que no aseguramos, no se cobra", cola(clave), pedido.quitados);
  await guardarPedido(clave, pedido.camino);
  await responderWhatsapp(clave, planWhatsapp({ texto: "" }, pedido));
  return true;
}

/** El mensaje con el botón «Pagar mi pedido». Separado para que el simulador muestre lo mismo. */
export async function planCobroLink(camino: string): Promise<Saliente[]> {
  const cot = await cotizarCarrito(leerPedido(camino.replace(/^\/carrito\?p=/, "")));
  return [
    {
      tipo: "cta",
      cuerpo: `¡Buenísimo! 🙌 Te dejo el pedido armado${cot.subtotal ? ` (${pesos(cot.subtotal)})` : ""} en nuestra web. Ahí ponés el código postal, ves el envío y pagás con Mercado Pago, que es seguro. Cualquier duda me escribís por acá.`,
      texto: "Pagar mi pedido",
      url: `${urlSitio()}${camino}`,
      pie: "acopiosaludable.com",
    },
  ];
}

/** Tocó «Transferencia»: total con descuento, datos para transferir y la charla pasa a una persona. */
/**
 * Cerró la venta: Transferencia o Pago al recibir. Se crea el pedido en el panel (con lista de compra
 * a Distrimay), se le avisa a Santiago y el vendedor le pide nombre, dirección y horario para entregar.
 */
/** Pagar al recibir solo en la zona de entrega sin cargo (Carlos Paz y alrededores). */
// 22/11 (Santiago): Córdoba Capital y Malagueño también pagan al recibir (lo lleva él en el viaje a Córdoba).
function recibeEnZonaPropia(lugar: string | undefined | null): boolean {
  const z = Boolean(lugar) ? zonaDeLugar(String(lugar), null)?.tipo : null;
  return z === "propia" || z === "capital";
}

/**
 * 2/12: ¿la zona que nombró el cliente deja cerrar al recibir? «fuera» (correo) nunca; Capital sí, salvo los barrios
 * donde Santiago pide la transferencia antes (BARRIOS_PAGO_ANTES). Si es Capital, el envío es el del viaje ($9.000 al
 * recibir): antes el cierre caía en «Villa Carlos Paz» o en un costo 0 y el pedido salía sin envío.
 */
function cierreAlRecibirPorZona(
  hist: { de: "yo" | "acopio"; texto: string }[],
  texto: string,
): { permite: boolean; capital: boolean } {
  // 5/12 (Hilda, AS-00217): sin zona a la vista, vale la que le cotizamos (viaje a Córdoba), no Carlos Paz por defecto.
  const dicha = zonaQueDijoElCliente(hist, texto);
  // 27/12 (Josecito, «ishuaia», AS-00383): el cliente escribió la ciudad con un error y no se leyó, pero nosotros ya le
  // dijimos que iba por Vía Cargo y se pagaba antes: es fuera de la zona del reparto, nunca al recibir en Carlos Paz.
  if (dicha === null && yaLeDijimosQueVaPorCorreo(hist)) return { permite: false, capital: false };
  const zona = dicha === null && cotizamosViajeCordoba(hist) ? "capital" : dicha;
  if (zona === "fuera") return { permite: false, capital: false };
  if (zona !== "capital") return { permite: true, capital: false };
  const barrio = barrioPagoAntes([texto, ...hist.filter((h) => h.de === "yo").map((h) => h.texto)].join(" \n "));
  return { permite: !barrio, capital: true };
}
/** Lo último que escribió el cliente (para leer el día que pidió). Si la base falla, nada: queda el día de siempre. */
async function textosDelCliente(clave: string): Promise<string[]> {
  // 16/12 (Clara, AS-00310): pidió «el viernes», siguió charlando y al cerrar ese mensaje ya era el 13°: salió «jueves».
  return (await historialDe(clave, 18).catch(() => [])).filter((h) => h.de === "yo").map((h) => h.texto);
}
const esCapital = (lugar: string | null | undefined) => Boolean(lugar) && zonaDeLugar(String(lugar), null)?.tipo === "capital";

async function cerrarVenta(
  clave: string,
  nombre: string | null,
  medio: "TRANSFERENCIA" | "AL_RECIBIR",
  camino: string,
  envio: { costo: number | null; lugar: string } | null,
  direccion?: string,
): Promise<void> {
  // 29/12 (Ana, Berisso, AS-00416): ningún camino crea un pedido al recibir si la dirección nombra otra provincia.
  // Fuera de Córdoba se paga antes: se le dice eso y la venta queda para que la sigamos, sin pedido.
  const afuera = medio === "AL_RECIBIR" && direccion ? nombraOtraProvincia(direccion) : null;
  if (afuera) {
    console.log("chat: dirección de otra provincia, no se crea al recibir", cola(clave), afuera);
    await responder(clave, `${primerNombre(nombre) ? `${primerNombre(nombre)}, a` : "A"} ${afuera} no llegamos con reparto propio, así que no se puede pagar al recibir. Te lo mandamos por Vía Cargo o Correo Argentino: se paga por transferencia antes de despachar y el envío va a tu cargo. ¿Te lo preparo así?`);
    await avisarSantiago("Quiso pagar al recibir desde otra provincia", `${nombre ?? clave} (${afuera}) mandó dirección para pagar al recibir. No se creó pedido; se le ofreció Vía Cargo o Correo con pago antes.\n${urlSitio()}/admin/whatsapp?c=${clave}`, { mail: false }).catch(() => undefined);
    return;
  }
  const cfg = await leerConfig();
  // 20/12: la localidad y el envío salen de la dirección real (Río Ceballos no es Córdoba Capital; nunca $0 afuera de la zona sin cargo).
  envio = envioSegunDireccion(envio, direccion);
  // Doble toque o un botón viejo: si ya hizo un pedido hace un rato, no se crea otro (antes salían dos AS-… distintos).
  const fin = telefonoFin(clave);
  const reciente = (await prisma.order.findMany({ where: { createdAt: { gte: new Date(Date.now() - 2 * 3_600_000) }, estado: { not: "CANCELADO" } }, orderBy: { id: "desc" }, take: 30 })).find((o) => telefonoFin(o.telefono) === fin);
  if (reciente) {
    console.log("chat: ya tiene pedido reciente, no se duplica", cola(clave), reciente.id);
    await responder(clave, `Tu pedido ya está hecho: es el ${numeroPedido(reciente.id)} por ${pesos(Number(reciente.total))}. Si querés cambiar algo, decime qué y lo ajusto.`);
    return;
  }
  if (await cambiadoPorEspera(clave, camino)) return;
  // 18/12 (Santiago): el Trío de Mixes se cobra antes (transferencia o Mercado Pago), salvo que el cliente pida al recibir.
  medio = medioDeCierre(medio, camino, await textosDelCliente(clave).catch(() => []));
  const lineas = leerPedido(camino.replace(/^\/carrito\?p=/, ""));
  // 17/12 (Sara 318, Alejandra 320): el carrito trae mucho menos de lo que se habló → no se confirma solo.
  {
    const hist = await historialDe(clave, 14).catch(() => []);
    const dicho = totalDicho(hist.filter((h) => h.de === "acopio").map((h) => h.texto));
    const previo = await pedidoDe(lineas).catch(() => null);
    const aCobrar = previo ? Number(previo.total.replace(/[^\d,]/g, "").replace(",", ".")) + (envio?.costo ?? 0) : null;
    if (pedidoIncompleto(dicho, aCobrar)) {
      console.log("chat: el carrito no coincide con el total hablado, pasa a persona", cola(clave), dicho, aCobrar);
      await responder(clave, "Dame un momento que reviso tu pedido completo y te confirmo el total por acá 🙌");
      await avisarSantiago("Pedido para revisar a mano", `${nombre ?? clave}: se habló de ${pesos(dicho ?? 0)} y en el carrito hay ${pesos(aCobrar ?? 0)}. No se creó el pedido: armalo a mano.\n${urlSitio()}/admin/whatsapp?c=${clave}`);
      await cambiarEstado(clave, "persona");
      return;
    }
  }
  let pedido;
  try {
    pedido = await crearPedidoWhatsapp({ lineas, medioPago: medio, nombre: nombre ?? "", telefono: clave, envio: envio ?? { lugar: "A confirmar", costo: null } });
  } catch (e) {
    console.error("chat: no se pudo crear el pedido", cola(clave), e);
    await responder(clave, "¡Genial! Ya le paso tu pedido al equipo y te escribimos enseguida para coordinar.");
    await avisarSantiago("Venta por WhatsApp sin pedido", `No se pudo crear el pedido de ${nombre ?? clave} (${clave}). Revisá la charla en el panel.`);
    await cambiarEstado(clave, "persona");
    return;
  }
  // 18/12 (revisión): lo que pidió sacar («sin dátiles») queda escrito en el pedido, para armar la bolsa bien.
  {
    const histC = await historialDe(clave, 20).catch(() => []);
    const nota = notaDeCambios(histC.filter((h) => h.de === "yo").map((h) => h.texto));
    if (nota) await prisma.order.update({ where: { id: pedido.id }, data: { notas: [nota, pedido.notas].filter(Boolean).join(" · ") } }).catch(() => null);
  }
  const total = pesos(Number(pedido.total));
  // 26/11 (María Ilda, Nancy, Sandra…): «$27.000 con envío sin cargo» con los $3.000 adentro. Manda lo que cobró el pedido.
  const envioPedido = Number(pedido.envioCobrado);
  const envioTxt = envioPedido > 0 ? `con ${pesos(envioPedido)} de envío incluidos` : envio?.costo === 0 ? "con envío sin cargo" : envio?.costo ? "con el envío incluido" : "más el envío, que te confirmo con la dirección";
  // 18/11: a Cris (Av. Cárcano, Carlos Paz) le llegó «$22.000 más el envío, que te confirmo» después de que el bot le dijo «sin cargo».
  // 17/11 (Santiago): dos precios según CUÁNDO paga. Al recibir, el de lista; pagando antes por transferencia, con descuento.
  // 21/11 (Santiago): «no cobramos más 22mil de ninguna manera». El Trío no tiene precio por transferencia: solo lleva descuento el resto.
  const subA = Number(pedido.subtotal);
  const baseA = baseTransferencia(pedido.items.map((i) => ({ comboSlug: i.comboSlug, importe: Number(i.precioUnitario) * i.cantidad })));
  // 8/12 (Gloria, AS-00241): sobre el pedido real (con el Trío respetado a $24.000), nunca más caro que al recibir.
  const antes =
    medio === "AL_RECIBIR"
      ? montoPagandoAntes({ subtotal: subA, base: baseA, baseConDescuento: precioTransferencia(baseA, cfg.descuentoTransferenciaPct) ?? baseA, envio: Number(pedido.envioCobrado), descuento: Number(pedido.descuento), total: Number(pedido.total) })
      : null;
  // 20/12 (Santiago: «en el pago, ofrecer una sola opción según el pedido, no las dos mezcladas»): al recibir es al recibir.
  void antes;
  const ahorroAntes = "";
  // 2/12: Córdoba Capital no sale en el reparto de las 16: va en el viaje a Córdoba (martes y viernes). No se le promete
  // el envío de $6.000 por transferir: el pedido ya quedó con $9.000 y el alias cobraría ese total (no otro número).
  // 15/12: el día que pidió el cliente manda sobre «mañana» (antes decía «sale mañana martes» aunque pidió el jueves).
  const pidio = diaPedidoPorCliente(await textosDelCliente(clave), Date.now());
  const viajeCba = medio === "AL_RECIBIR" && envio && zonaDeLugar(envio.lugar, null)?.tipo === "capital" ? textoViajeCordobaPedido(new Date(), pidio) : null;
  const ahorroCba = "";
  // Ya pasó la dirección: no se le vuelve a pedir nada. Se confirma y listo.
  const diaParaElCadete = viajeCba ?? textoSalidaRepartoPedida(Date.now(), pidio);
  // 15/12 (Santiago: «por hoy, ya agendalo para mañana… vemos si podemos en el reparto de hoy, pero si no, sería para
  // mañana»): lo que cierra para hoy queda agendado para el día siguiente, con el de hoy como intento.
  const respaldo = viajeCba ? respaldoViajeCordoba(new Date(), pidio) : respaldoReparto(Date.now(), pidio);
  const horario = respaldo ? `Agendado ${respaldo} (si entra, va en el de hoy)` : pidio !== null ? `Pidió el día: ${diaParaElCadete}` : null;
  if (direccion) await completarEntrega(pedido.id, horario ? { direccion, horario } : { direccion });
  // 29/12: si ya mandó su ubicación en la charla, el punto queda en el pedido; si no, se la pide una vez con el botón.
  const puntoDicho = (await historialDe(clave, 12).catch(() => [])).filter((h) => h.de === "yo" && h.texto.startsWith("📍")).map((h) => leerCoordenadas(h.texto.match(/\(([^)]*)\)$/)?.[1])).filter(Boolean).pop() ?? null;
  const punto = puntoDicho ? await guardarUbicacion(clave, puntoDicho).catch(() => null) : null;
  const pidePunto = Boolean(direccion) && medio === "AL_RECIBIR" && !punto && !ubicacionExacta(direccion, null);
  const partes = direccion
    ? [
        medio === "TRANSFERENCIA"
          ? `¡Listo${primerNombre(nombre) ? `, ${primerNombre(nombre)}` : ""}! Tu pedido es el ${numeroPedido(pedido.id)}: ${total} ${envioTxt}${textoDescuentoTransferencia(cfg.descuentoTransferenciaPct, baseA)}. Va a ${direccionParaMostrar(direccion)}: apenas se acredita la transferencia, ${envio && zonaDeLugar(envio.lugar, null)?.tipo === "capital" ? textoViajeCordobaPedido(new Date(), pidio) : pidio !== null ? textoSalidaRepartoPedida(Date.now(), pidio) : "sale en el próximo reparto"} 🙌`
          : `¡Listo${primerNombre(nombre) ? `, ${primerNombre(nombre)}` : ""}! Tu pedido es el ${numeroPedido(pedido.id)}: ${total} ${envioTxt}. Va a ${direccionParaMostrar(direccion)}: ${diaParaElCadete} y lo pagás ahí, en efectivo o por transferencia${viajeCba ? ahorroCba : ahorroAntes} 🙌`,
        pidePunto ? "" : conFirma(medio === "TRANSFERENCIA" && cfg.transferenciaDatos ? `Los datos para transferir:\n${cfg.transferenciaDatos}\nMandame el comprobante por acá.` : "Si tenés un horario que te quede mejor, decime y lo anoto."),
      ]
    : medio === "TRANSFERENCIA"
      ? [
          // 15/12 (Cristina): sin dirección el pedido no se da por confirmado; la ubicación se pide abajo, con su botón.
          textoPedidoSinDireccion({ nombre: primerNombre(nombre), numero: numeroPedido(pedido.id), total, envioTxt, resto: textoDescuentoTransferencia(cfg.descuentoTransferenciaPct, baseA) }),
          cfg.transferenciaDatos ? `Los datos para transferir:\n${cfg.transferenciaDatos}\nCuando transfieras, mandame el comprobante por acá 🙌` : "",
        ]
      : [
          textoPedidoSinDireccion({ nombre: primerNombre(nombre), numero: numeroPedido(pedido.id), total, envioTxt, resto: `${viajeCba ? `. ${viajeCba[0].toUpperCase()}${viajeCba.slice(1)}` : ""}. Lo pagás cuando lo recibís, en efectivo o por transferencia${viajeCba ? ahorroCba : ahorroAntes}` }),
        ];
  // 30/11 (Santiago): la venta cerrada sale también como recibo en imagen, con fecha, entrega y pago. Nada con dátiles
  // mientras faltan (la foto después no serviría).
  // 15/12: sin dirección no va el recibo (se lee como pedido confirmado): va el pedido de ubicación con su botón.
  const recibo = direccion ? await imagenRecibo(pedido, camino, nombre, medio, envio?.lugar ?? "", envio?.costo ?? null, Date.now(), entregaCortaPedida(Date.now(), pidio)).catch(() => null) : null;
  await responderWhatsapp(clave, [...(recibo ? [recibo] : []), { tipo: "texto" as const, texto: partes.filter(Boolean).join("\n\n") }, ...(pidePunto ? [pedidoDePunto()] : []), ...(direccion ? [] : [pedidoDeUbicacion()])]);
  // La charla queda atada al pedido: lo que mande ahora (dirección, horario) se guarda ahí.
  await guardarPedido(clave, `orden:${pedido.id}`);
}

/** El pedido abierto del cliente que pregunta por la hora: en qué día va y si hoy quedan entregas en Córdoba antes. */
async function cuandoLlegaElPedido(orden: number, texto: string): Promise<string | null> {
  const ahora = new Date();
  const dia = (o: { notas: string | null }) => grupoReparto(leerNotas(o.notas).horario, ahora, o.notas ?? "");
  const o = await prisma.order.findUnique({ where: { id: orden }, select: { estado: true, notas: true, ciudad: true, provincia: true, medioPago: true } });
  if (!o || ["ENTREGADO", "CANCELADO"].includes(o.estado) || !["propia", "capital"].includes(zonaDeLugar(o.ciudad, o.provincia)?.tipo ?? "")) return null;
  const esCordoba = zonaDeLugar(o.ciudad, o.provincia)?.tipo === "capital";
  const otros = await prisma.order.findMany({ where: { id: { not: orden }, estado: { notIn: ["ENTREGADO", "CANCELADO"] }, medioPago: "AL_RECIBIR" }, select: { notas: true, ciudad: true, provincia: true }, take: 100 });
  const quedan = otros.filter((x: { notas: string | null; ciudad: string; provincia: string }) => zonaDeLugar(x.ciudad, x.provincia)?.tipo === "capital" && dia(x) === "hoy").length;
  return respuestaCuandoLlega({ texto, dia: dia(o), hora: new Date(ahora.getTime() - 3 * 3_600_000).getUTCHours(), esCordoba, quedanEnCordoba: quedan });
}

/** Lo que lleva, el total de hoy y la dirección del pedido anterior. null: no se puede repetir solo. */
async function repeticion(orden: number, clave: string) {
  const o = await prisma.order.findUnique({ where: { id: orden }, include: { items: { orderBy: { id: "asc" } } } });
  if (!o || telefonoFin(o.telefono) !== telefonoFin(clave)) return null;
  const lineas = lineasParaRepetir(o.items.map((i: { codigo: string; cantidad: number; comboSlug: string | null }) => ({ codigo: i.codigo, cantidad: i.cantidad, comboSlug: i.comboSlug })));
  const direccion = [o.calle, o.ciudad].filter(Boolean).join(", ");
  if (!lineas || !o.calle || !/\d/.test(o.calle) || nombraOtraProvincia(direccion)) return null;
  const zona = zonaDeLugar(o.ciudad, o.provincia)?.tipo ?? zonaDeLugar(direccion, null)?.tipo;
  if (zona !== "propia" && zona !== "capital") return null;
  const cot = await cotizarCarrito(lineas, 0);
  if (!cot.lineas.length || cot.lineas.length < lineas.length || cot.lineas.some((l) => !l.disponible)) return null;
  const chat = lineasConPrecioChat(cot.lineas);
  const subtotal = cot.subtotal - Math.max(0, chat.rebaja);
  const costo = zona === "capital" ? envioCordobaPara(direccion) : envioPropiaSinIA(await leerConfig(), o.ciudad, subtotal);
  return { o, direccion, subtotal, envio: { lugar: o.ciudad, costo }, camino: enlacePedido(lineas), renglones: chat.lineas.map((l) => `${l.cantidad > 1 ? `${l.cantidad} x ` : ""}${l.nombre}`) };
}

export type PlanPosventa = { salientes: Saliente[]; aviso?: string; aPersona?: boolean; cerrar?: { camino: string; envio: { costo: number | null; lugar: string }; direccion: string } };

/** Qué se contesta a la postventa, la recompra o la promo. Lo usa también el simulador. null: no es para esto. */
export async function planPosventa(o: { clave: string; texto: string; toque: string | null | undefined; historial: Turno[] }): Promise<PlanPosventa | null> {
  const t = leerToqueRepetir(o.toque);
  const solo = (texto: string): Saliente[] => [{ tipo: "texto" as const, texto }];
  const ofrecer = async (orden: number | null): Promise<PlanPosventa> => {
    const r = orden ? await repeticion(orden, o.clave).catch((x) => (console.error("posventa: no se pudo armar la repetición", x), null)) : null;
    if (!r) return { salientes: solo(TEXTO_REPETIR_A_MANO), aviso: "quiere comprar de nuevo y el bot no lo pudo armar solo: pasale el total", aPersona: true };
    return {
      salientes: [{
        tipo: "botones" as const,
        cuerpo: textoRepetir({ renglones: r.renglones, subtotal: r.subtotal, envio: r.envio.costo, calle: r.o.calle, ciudad: r.o.ciudad, pesos }),
        botones: [{ id: `${ID_REPITE}${r.o.id}`, titulo: "Sí, ahí mismo" }, { id: `${ID_REPITE_OTRA}${r.o.id}`, titulo: "A otra dirección" }, { id: "op|Quiero cambiar algo", titulo: "Quiero cambiar algo" }],
      }],
    };
  };
  if (t?.paso === "ofrecer") return ofrecer(t.orden);
  if (t?.paso === "otra-direccion") return { salientes: solo(TEXTO_OTRA_DIRECCION), aviso: "repite el pedido pero a otra dirección: la va a mandar ahora", aPersona: true };
  if (t?.paso === "confirmar") {
    const r = await repeticion(t.orden, o.clave).catch(() => null);
    if (!r) return ofrecer(null);
    return { salientes: [], cerrar: { camino: r.camino, envio: r.envio, direccion: r.direccion } };
  }
  const ultimo = [...o.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  if (/^quiero cambiar algo$/i.test(o.texto.trim()) && /Te llevamos lo mismo:/.test(ultimo)) return { salientes: solo(TEXTO_CAMBIAR), aviso: "quiere repetir el pedido con cambios" };
  const auto = ultimoAutomatico(o.historial);
  if (!auto) return null;
  const que = leerRespuesta(o.texto, auto.tipo);
  if (!que) return null;
  if (que === "mal") return { salientes: solo(TEXTO_MAL), aviso: "no le gustó algo del pedido", aPersona: true };
  if (que === "mal-detalle") return { salientes: solo(TEXTO_MAL_DETALLE), aviso: "se queja del pedido", aPersona: true };
  if (que === "cambiar") return { salientes: solo(TEXTO_CAMBIAR), aviso: "quiere repetir el pedido con cambios" };
  if (que === "bien") return { salientes: [{ tipo: "botones" as const, cuerpo: TEXTO_BIEN, botones: [{ id: `${ID_REPETIR}${auto.orden}`, titulo: "Quiero repetir" }] }] };
  // «Sí, quiero» a la promo lleva regalo o precio propio: la confirma una persona (Chochi, 24/12, esperó seis días).
  return ofrecer(auto.tipo === "promo" ? null : auto.orden);
}

async function atenderPosventa(e: Entrada, texto: string): Promise<boolean> {
  if (!leerToqueRepetir(e.toque) && e.toque && leerToque(e.toque) && leerToque(e.toque)?.tipo !== "opcion") return false;
  const p = await planPosventa({ clave: e.clave, texto, toque: e.toque, historial: (await historialDe(e.clave, 6).catch(() => [])) as Turno[] });
  if (!p) return false;
  console.log("chat: posventa", { de: cola(e.clave), aviso: p.aviso ?? null, cerrar: Boolean(p.cerrar) });
  if (p.cerrar) await cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", p.cerrar.camino, p.cerrar.envio, p.cerrar.direccion);
  else await responderWhatsapp(e.clave, p.salientes);
  if (p.aviso) await avisarSantiago("Posventa para vos", `🛒 ${e.nombre ?? e.clave} ${p.aviso}.\nDijo: «${texto.slice(0, 200)}»\n${urlSitio()}/admin/whatsapp?c=${e.clave}`, { mail: false }).catch(() => false);
  if (p.aPersona) await cambiarEstado(e.clave, "persona");
  return true;
}

/** 28/12: dirección después de «¿Me pasás calle, número y barrio?» del bot sin IA → pedido del Trío al recibir. true si cerró. */
async function atenderDireccionTrioSinIA(e: Entrada, texto: string): Promise<boolean> {
  const guardado = await pedidoGuardado(e.clave).catch(() => null);
  // 2/1/2027: quien ya recibió (o canceló) un pedido anterior puede volver a comprar.
  if (guardado?.startsWith("orden:")) {
    const previa = await prisma.order.findUnique({ where: { id: Number(guardado.slice(6)) || 0 }, select: { estado: true } }).catch(() => null);
    if (!PEDIDO_CERRADO.includes(previa?.estado ?? "")) return false;
  }
  const hist = await historialDe(e.clave, 16).catch(() => []);
  const cfg = await leerConfig();
  const c = cierreTrioDeLaTanda(texto, hist, (lugar) => envioPropiaSinIA(cfg, lugar, PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0));
  if (!c) return false;
  console.log("trío sin IA: cierra por dirección", cola(e.clave), c.lugar, c.costo);
  await cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", caminoTrio(c.cantidad), { costo: c.costo, lugar: c.lugar }, c.direccion);
  const orden = (await pedidoGuardado(e.clave).catch(() => null))?.match(/^orden:(\d+)$/)?.[1];
  await avisarSantiago(
    orden ? "Pedido nuevo (bot sin IA)" : "Dirección sin pedido (bot sin IA)",
    `${e.nombre ?? e.clave}: ${c.cantidad > 1 ? `${c.cantidad} Tríos` : "Trío"} al recibir en ${c.direccion} (${c.lugar}), envío ${pesos(c.costo)}.${orden ? ` Pedido ${numeroPedido(Number(orden))}.` : " No se creó el pedido: revisalo."}\n${urlSitio()}/admin/whatsapp?c=${e.clave}`,
    { mail: false },
  ).catch(() => undefined);
  return true;
}

/**
 * 1/1/2027: sumar un producto al pedido. Si ya se le había cotizado el Trío y todavía no estaba en el carrito, entra primero (antes
 * el pedido quedaba solo con las nueces) y, como ya sabemos la zona y el envío, va el total final y se pide la dirección.
 * No guarda ni manda nada: lo usa también el simulador.
 */
export async function armarSuma(o: { producto: Parameters<typeof planSumado>[0]; camino: string | null; hist: Turno[] }): Promise<{ salientes: Saliente[]; guardar: string | null }> {
  const lineas = o.camino ? lineasDeCamino(o.camino) : [];
  const cfg = await leerConfig();
  const cotizado = trioCotizado(o.hist, (lugar) => envioPropiaSinIA(cfg, lugar, PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0));
  const conTrio = lineas.some((l) => l.tipo === "combo" && l.id === "trio-de-frutos-secos");
  const agregaTrio = Boolean(cotizado) && !conTrio && !lineas.length;
  const base = agregaTrio ? [{ tipo: "combo" as const, id: "trio-de-frutos-secos", cantidad: cotizado!.cantidad }] : lineas;
  const pd = await pedidoDe(sumarAlCamino(base, o.producto.codigo));
  if (!pd) return { salientes: planNoEsta(), guardar: null };
  const carrito = { renglones: pd.renglones, total: pd.total, falta: pd.falta, subtotal: Number(pd.total.replace(/[^\d,]/g, "").replace(",", ".")), camino: pd.camino };
  if (cotizado && cotizado.costo > 0 && !carrito.falta && (conTrio || agregaTrio)) {
    return { salientes: planSumadoAlTrio(o.producto, carrito, cotizado.costo, pesos), guardar: guardadoSuper({ zona: cotizado.zona, costo: cotizado.costo, camino: carrito.camino }) };
  }
  return { salientes: planSumado(o.producto, carrito), guardar: carrito.camino };
}

/**
 * El súper por WhatsApp (12/12): góndolas → producto → presentación → pedido a la vista → terminar → zona.
 * Todo con toques y sin modelo (super-chat.ts). Devuelve true si contestó; false, y sigue el camino de siempre.
 */
async function atenderSuper(e: Entrada, texto: string): Promise<boolean> {
  const t = leerToqueSuper(e.toque);
  const guardado = await pedidoGuardado(e.clave);
  const estado = leerGuardadoSuper(guardado);
  const numero = (pesosTxt: string) => Number(pesosTxt.replace(/[^\d,]/g, "").replace(",", "."));
  const cerrar = async (est: NonNullable<typeof estado>, direccion: string) => {
    const previo = await pedidoDe(lineasDeCamino(est.camino));
    const regalo = previo ? regaloDe(numero(previo.total)) : null;
    console.log("súper: cierra", cola(e.clave), est.zona, regalo?.regalo ?? "sin regalo");
    await cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", est.camino, { costo: est.costo, lugar: LUGAR_SUPER[est.zona] }, direccion);
    const queda = await pedidoGuardado(e.clave);
    const orden = queda?.match(/^orden:(\d+)$/)?.[1];
    // No se creó (ya tenía un pedido reciente, o falló): el estado del súper no queda colgado.
    if (!orden && leerGuardadoSuper(queda)) await guardarPedido(e.clave, est.camino);
    // El regalo queda escrito en el pedido: es lo que mira Santiago para armar la bolsa.
    if (!regalo || !orden) return;
    const o = await prisma.order.findUnique({ where: { id: Number(orden) }, select: { notas: true } });
    if (o && !/REGALO/.test(o.notas ?? "")) await prisma.order.update({ where: { id: Number(orden) }, data: { notas: [`🎁 REGALO: ${regalo.regalo} (súper)`, o.notas].filter(Boolean).join(" · ") } });
    await responder(e.clave, `🎁 Y va con tu regalo: ${regalo.regalo}.`);
  };
  // Esperábamos la dirección: la escribió o mandó la ubicación → pedido creado. Si escribió otra cosa (una duda),
  // el pedido vuelve a quedar como carrito y lo sigue el vendedor, que lo ve.
  if (!e.toque && estado) {
    const ubic = direccionDeUbicacion(texto);
    if (ubic || tieneDireccion(texto)) {
      await cerrar(estado, ubic ?? soloDireccion(sinFrasePago(texto)));
      return true;
    }
    await guardarPedido(e.clave, estado.camino);
    return false;
  }
  // 1/1/2027: sumó un producto al Trío ya cotizado, preguntó algo en el medio y ahora manda la dirección: el pedido va con todo.
  if (!e.toque && !estado && guardado?.startsWith("/carrito?p=") && tieneDireccion(texto) && !texto.includes("?") && !nombraOtraProvincia(texto)) {
    const hist = (await historialDe(e.clave, 16).catch(() => [])) as Turno[];
    const iSuma = hist.map((h) => h.de === "acopio" && /^✅ Sumé /.test(h.texto) && h.texto.includes(MARCA_TOTAL_CON_ENVIO)).lastIndexOf(true);
    const cfg = iSuma >= 0 ? await leerConfig() : null;
    const ya = cfg ? trioCotizado(hist, (lugar) => envioPropiaSinIA(cfg, lugar, PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0)) : null;
    if (ya) {
      await cerrar({ zona: ya.zona, costo: ya.costo, camino: guardado }, soloDireccion(sinFrasePago(texto)));
      return true;
    }
  }
  // «Ver el súper» como opción del vendedor (op|…) también entra. Y el que escribe por primera vez sin venir de un
  // anuncio (un recomendado) y solo saluda o pide info: lo recibe el súper (12/12, Santiago: «¿cómo se entera?»).
  const pideSuper = (!e.toque || e.toque.startsWith("op|")) && abreSuper(texto);
  const nuevoSinAnuncio =
    !e.toque && !e.anuncio && !guardado && saludoDeNuevo(texto) && (await historialDe(e.clave, 3).catch(() => [{}, {}])).length <= 1 && !(await anuncioSinContestar(e.clave).catch(() => null));
  // 14/12 (Santiago, por voz: «hablar el idioma de ellos, menos texto y más conversión»): nombró un producto o su precio
  // («quería el mix con pasas, almendras, cajú y girasol que estaba a 12.500») → la foto y el botón con el precio para
  // sumarlo, sin modelo. Si se parecen varios, una lista corta para tocar. Si no hay ninguno claro, sigue el vendedor.
  if (!t && !pideSuper && !nuevoSinAnuncio && !e.toque && (!guardado || guardado.startsWith("/carrito?p="))) {
    const crudo = dichoPorElCliente(texto);
    // 1/1/2027: «Sumame 1 kg de nueces», «puedo llevar solo los dátiles?» → la ficha de ese producto. Y una pregunta sobre el
    // Trío («el mix tiene maní?») no es pedir otro producto: la contesta respuestas-sin-ia.
    const delTrio = preguntaDelTrio(crudo) && (Boolean(e.anuncio) || (await historialDe(e.clave, 8).catch(() => [])).some((h) => h.de === "acopio" && /\bTr[ií]o\b/.test(h.texto)));
    const dicho = delTrio ? "" : (pideProductoSuelto(crudo) ?? crudo);
    // 16/12 (Sebas R): pide una categoría, nombra varios o sigue nombrando → primero la lista con fotos y precios.
    if (!niegaProducto(dicho) && !pideTrioDeMixes(dicho) && palabras(dicho).length && !tieneDireccion(dicho) && !pideListaDePrecios(dicho) && !listaDeProductos(dicho).length && listaPorVarios(dicho, 9, 9)) {
      const hist = await historialDe(e.clave, 8).catch(() => []);
      if (!hist.some((h) => h.de === "acopio" && h.texto.includes("Lista de precios ·"))) {
        const junto = textoDeRafaga(hist, dicho).replace(/\n/g, " ");
        const filasL = await productosTienda({ take: 800 }).catch(() => []);
        const nombradosL = productosNombrados(junto, filasL, vendibleEnSuper);
        const familias = new Set(nombradosL.map((x) => x.producto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/)[0])).size;
        const sueltas = hist.filter((h) => h.de === "acopio" && /¿Cuál preferís\?|cuánto te sumo|Tocá «Ver opciones»|Cuál de estos/.test(h.texto)).length;
        const grupo = listaPorVarios(dicho, familias, sueltas);
        if (grupo) {
          console.log("súper: lista con fotos por varios productos", cola(e.clave), grupo, familias);
          await responderWhatsapp(e.clave, [planListaDeGrupo(grupo), ...(nombradosL.length ? planCualDeEstos(nombradosL, true) : planSeguirPorGondolas())]);
          return true;
        }
      }
    }
    // 17/12 (Maru: «el mix de frutos secos pero sin pasas» → le salió la foto de las pasas): si dice que NO quiere algo,
    // no va la ficha de ese producto; lo atiende el vendedor, que entiende la negación y ofrece otra cosa.
    if (!niegaProducto(dicho) && !pideTrioDeMixes(dicho) && palabras(dicho).length && vaDirectoAlProducto(dicho) && !listaDeProductos(dicho).length && !tieneDireccion(dicho) && !pideListaDePrecios(dicho)) {
      const filas = await productosTienda({ take: 800 }).catch(() => []);
      const nombrados = productosNombrados(dicho, filas, vendibleEnSuper);
      if (nombrados.length === 1) {
        const p = nombrados[0];
        const opciones = presentacionesDe(p, filas);
        console.log("súper: nombró un producto", cola(e.clave), p.codigo);
        await responderWhatsapp(e.clave, planPresentaciones(p, opciones.length ? opciones : [p]));
        return true;
      }
      if (nombrados.length > 1) {
        console.log("súper: nombró varios parecidos", cola(e.clave), nombrados.map((x) => x.codigo).join(","));
        await responderWhatsapp(e.clave, planCualDeEstos(nombrados));
        return true;
      }
    }
  }
  if (!t && !pideSuper && !nuevoSinAnuncio) {
    // Tocó un botón que no es del súper («Otra localidad») mientras esperábamos la dirección: sigue con su carrito.
    if (estado) await guardarPedido(e.clave, estado.camino);
    return false;
  }
  const camino = estado?.camino ?? (guardado?.startsWith("/carrito?p=") ? guardado : null);
  const lineas = camino ? lineasDeCamino(camino) : [];
  const carritoDe = async (ls: typeof lineas) => {
    const p = ls.length ? await pedidoDe(ls) : null;
    return p ? { renglones: p.renglones, total: p.total, falta: p.falta, subtotal: numero(p.total), camino: p.camino } : null;
  };
  const nombre = primerNombre(e.nombre);
  if (!t || t.paso === "menu") {
    console.log("súper: menú", cola(e.clave));
    await responderWhatsapp(e.clave, planMenuSuper(nombre, await carritoDe(lineas)));
    return true;
  }
  if (t.paso === "gondola") {
    const g = gondolaDe(t.slug)!;
    const filas = await productosTienda({ where: { categoria: { in: g.categorias } }, take: 150 });
    await responderWhatsapp(e.clave, planGondola(g, productosDeGondola(g, filas)));
    return true;
  }
  if (t.paso === "elige" || t.paso === "suma") {
    const p = (await productosTienda({ where: { codigo: t.codigo }, take: 1 }))[0];
    if (!p || !vendibleEnSuper(p)) {
      await responderWhatsapp(e.clave, planNoEsta());
      return true;
    }
    if (t.paso === "elige") {
      const opciones = presentacionesDe(p, await productosTienda({ where: { categoria: p.categoria }, take: 150 }));
      if (opciones.length > 1) {
        await responderWhatsapp(e.clave, planPresentaciones(p, opciones));
        return true;
      }
    }
    const suma = await armarSuma({ producto: p, camino, hist: (await historialDe(e.clave, 16).catch(() => [])) as Turno[] });
    await responderWhatsapp(e.clave, suma.salientes);
    if (suma.guardar) await guardarPedido(e.clave, suma.guardar);
    console.log("súper: sumó", cola(e.clave), p.codigo, suma.guardar ?? "no se pudo");
    return true;
  }
  if (t.paso === "vaciar") {
    await guardarPedido(e.clave, null);
    await responderWhatsapp(e.clave, planMenuSuper(nombre));
    return true;
  }
  if (t.paso === "misma" || t.paso === "otra") {
    if (!estado) {
      await responderWhatsapp(e.clave, planTerminar(await carritoDe(lineas)));
      return true;
    }
    const anterior = t.paso === "misma" ? await direccionAnterior(e.clave, estado.zona) : null;
    if (anterior) await cerrar(estado, anterior);
    else await responderWhatsapp(e.clave, planOtraDireccion());
    return true;
  }
  const carrito = await carritoDe(lineas);
  if (t.paso === "zona" && carrito && !carrito.falta) {
    const lugar = LUGAR_SUPER[t.zona];
    const envio = await cotizarEnvioChat(lugar, null, carrito.subtotal);
    const pedido = envio && envio.costo !== null && !envio.faltaMinimo ? await pedidoDe(lineas, envio) : null;
    // Si algo no cierra (mínimo de la ruta, envío sin precio), sigue el camino de siempre con el carrito a la vista.
    if (!envio || !pedido?.envio?.totalConEnvio) {
      await guardarPedido(e.clave, carrito.camino);
      const p = await pensar({ canal: "whatsapp", texto: lugar, toque: { tipo: "zona", lugar }, historial: [], anuncio: null, nombre: e.nombre, negocio: "", pedidoGuardado: carrito.camino, telefono: e.clave });
      await responderWhatsapp(e.clave, p.salientes ?? [{ tipo: "texto", texto: p.respuesta.texto }]);
      return true;
    }
    await guardarPedido(e.clave, guardadoSuper({ zona: t.zona, costo: envio.costo!, camino: carrito.camino }));
    console.log("súper: zona", cola(e.clave), t.zona, pedido.envio.totalConEnvio);
    await responderWhatsapp(e.clave, planPideDireccion({ detalle: envio.detalle, total: pedido.envio.totalConEnvio, subtotal: carrito.subtotal, anterior: await direccionAnterior(e.clave, t.zona) }));
    return true;
  }
  if (carrito) await guardarPedido(e.clave, carrito.camino);
  console.log("súper:", t.paso, cola(e.clave), carrito?.total ?? "vacío");
  await responderWhatsapp(e.clave, t.paso === "ver" ? planVerPedido(carrito) : planTerminar(carrito));
  return true;
}

/** La dirección del último pedido que le llevamos en esa zona (para ofrecérsela con un botón, sin que la escriba). */
async function direccionAnterior(clave: string, zona: "cba" | "vcp"): Promise<string | null> {
  const fin = telefonoFin(clave);
  const es = zona === "cba" ? /c[oó]rdoba/i : /carlos paz/i;
  const o = (await prisma.order.findMany({ where: { estado: { not: "CANCELADO" } }, orderBy: { id: "desc" }, take: 400, select: { telefono: true, calle: true, ciudad: true } }).catch(() => [])).find(
    (x) => telefonoFin(x.telefono) === fin && x.calle && /\d/.test(x.calle) && x.calle.length >= 6 && es.test(x.ciudad ?? ""),
  );
  return o ? direccionParaMostrar(o.calle) : null;
}

/**
 * El Kit Regalo, de punta a punta con botones e imágenes: presentación con foto → zona → presupuesto en imagen →
 * «Lo quiero» → dirección → pedido creado con su recibo. Devuelve true si contestó; false, y sigue el vendedor.
 */
async function atenderKit(e: Entrada, texto: string): Promise<boolean> {
  const nombre = primerNombre(e.nombre);
  const t = leerToqueKit(e.toque);
  // 8/12 (Nina): el día que eligió el cliente («la semana que viene», «lunes») manda sobre «mañana».
  const elegido = diaElegidoKit(await historialDe(e.clave, 14).catch(() => []));
  if (t?.paso === "zona") {
    console.log("kit: eligió zona", cola(e.clave), t.zona);
    await responderWhatsapp(e.clave, t.zona === "otra" ? planOtraCiudadKit() : planPresupuestoKit(t.zona, Date.now(), t.lugar ?? "", elegido));
    return true;
  }
  if (t?.paso === "trae") {
    await responderWhatsapp(e.clave, planTraeKit(t.zona));
    return true;
  }
  if (t?.paso === "quiero") {
    console.log("kit: lo quiere", cola(e.clave), t.zona, t.caja);
    // Ya tiene su pedido (tocó dos veces o volvió a un botón viejo): no se le pide de nuevo la dirección.
    const ya = await kitAbierto(e.clave).catch(() => null);
    if (ya) {
      await responder(e.clave, `Tu Kit Regalo ya está agendado: es el pedido ${numeroPedido(ya.id)}. Si querés cambiar algo, decime y lo ajusto.`);
      return true;
    }
    const previo = await historialDe(e.clave, 12);
    const lugar = zonaKitDelHistorial(previo)?.lugar ?? "";
    // Ya había pasado la dirección en esta charla (después de ver el kit): no se le pide de nuevo, se crea el pedido.
    const desde = previo.findIndex((h) => h.de === "acopio" && h.texto.includes(MARCA_PRESENTACION));
    const dada = desde >= 0 ? [...previo.slice(desde)].reverse().find((h) => h.de === "yo" && tieneDireccion(h.texto))?.texto : undefined;
    if (dada) {
      try {
        const { pedido } = await crearPedidoKit({ telefono: e.clave, nombre: e.nombre, direccion: soloDireccion(sinFrasePago(dada)), zona: t.zona, caja: t.caja, lugar , elegido });
        await guardarPedido(e.clave, `orden:${pedido.id}`);
        console.log("kit: pedido creado con la dirección que ya había pasado", cola(e.clave), pedido.id);
        await responderWhatsapp(e.clave, planConfirmaKit({ numero: numeroPedido(pedido.id), nombre, direccion: pedido.calle, estado: t, total: Number(pedido.total), envio: Number(pedido.envioCobrado), elegido }));
        return true;
      } catch (x) {
        console.error("kit: no se pudo crear el pedido con la dirección previa", cola(e.clave), x);
      }
    }
    await guardarPedido(e.clave, guardadoKit(t));
    await responder(e.clave, textoPideDireccionKit(t, lugar));
    return true;
  }
  if (e.toque && !e.toque.startsWith("op|")) return false;
  if (e.texto === null) return false;
  const estado = leerGuardadoKit(await pedidoGuardado(e.clave));
  // 11/12: 10 mensajes alcanzan (el pedido y la entrega van aparte en el contexto); cada mensaje de más se paga en cada respuesta.
  const historial = (await historialDe(e.clave, 10)).slice(0, -1);
  // 15/12 (Santiago, Norma 284): quien ya compró el Kit y pregunta cómo venderlo recibe la guía con lo que trae de verdad,
  // no lo que invente el modelo (le dijo «pasas rubias», bolsitas de 250 g y lo que nos cuesta a nosotros).
  if (preguntaReventaKit(texto) && (await comproKit(e.clave).catch(() => false))) {
    console.log("kit: guía de reventa", cola(e.clave));
    await responder(e.clave, planGuiaReventaKit(historial));
    return true;
  }
  const cotizado = zonaKitDelHistorial(historial);
  // Ya dijo «Lo quiero» y ahora pasa la dirección: se crea el pedido.
  if (estado && tieneDireccion(texto)) {
    const direccion = soloDireccion(sinFrasePago(texto));
    try {
      const { pedido, repetido } = await crearPedidoKit({ telefono: e.clave, nombre: e.nombre, direccion, zona: estado.zona, caja: estado.caja, lugar: cotizado?.lugar , elegido });
      await guardarPedido(e.clave, `orden:${pedido.id}`);
      console.log("kit: pedido creado", cola(e.clave), pedido.id, { repetido });
      await responderWhatsapp(e.clave, planConfirmaKit({ numero: numeroPedido(pedido.id), nombre, direccion: pedido.calle, estado, total: Number(pedido.total), envio: Number(pedido.envioCobrado), elegido }));
    } catch (x) {
      console.error("kit: no se pudo crear el pedido", cola(e.clave), x);
      await responder(e.clave, "¡Genial! Ya le paso tu pedido al equipo y te escribimos enseguida para confirmarlo 🙌");
      await avisarSantiago("Kit Regalo sin pedido", `No se pudo crear el pedido del Kit Regalo de ${e.nombre ?? e.clave} (+${e.clave}). Dirección: ${direccion}. Cargalo a mano: ${urlSitio()}/admin/whatsapp?c=${e.clave}`);
      await cambiarEstado(e.clave, "persona");
    }
    return true;
  }
  // Dijo que sí (o tocó «Sí, cerrémoslo» del recordatorio) pero todavía no pasó la dirección: se le pide de nuevo, corto.
  if (estado && (confirmaPedido(texto) || quiereElKit(texto))) {
    await responder(e.clave, "¡Dale! Pasame calle y número y barrio, y te lo dejo agendado 🎁");
    return true;
  }
  if (estado) return false;
  // Llega por el anuncio del kit o lo nombra, y todavía no se lo presentamos: foto y tres botones.
  if (tocaPresentarKit({ texto, anuncio: e.anuncio, historial })) {
    console.log("kit: presentación", cola(e.clave));
    // Un carrito viejo de otra cosa ya no corre: Olga (4/12) preguntó por el kit y a la hora le llegó el recordatorio
    // de un Trío que había dejado antes.
    if ((await pedidoGuardado(e.clave))?.startsWith("/carrito")) await guardarPedido(e.clave, null);
    // 15/12: si en el primer mensaje ya dijo a dónde va o preguntó qué trae, se le contesta eso (foto + respuesta).
    const primero = primerMensajeKit(texto);
    if (primero && "trae" in primero) {
      await responderWhatsapp(e.clave, [planPresentaKit(nombre, texto)[0], ...planTraeKit(null)]);
      return true;
    }
    if (primero && primero.zona !== "otra") {
      await responderWhatsapp(e.clave, planPresupuestoKit(primero.zona, Date.now(), texto, elegido));
      return true;
    }
    if (primero && primero.zona === "otra") {
      const provincia = provinciaCorreoKit(texto);
      if (provincia) {
        const correo = (await cotizarEnvioChat(texto, provincia, KIT_REGALO.precio, 12).catch(() => null))?.costo ?? null;
        await responderWhatsapp(e.clave, planOtraCiudadKit(provincia, correo));
        return true;
      }
    }
    await responderWhatsapp(e.clave, planPresentaKit(nombre, texto));
    return true;
  }
  // De acá para abajo, solo charlas donde el kit ya se presentó y todavía no hay pedido.
  // 15/12: también cuenta si de entrada le mandamos el presupuesto o lo que trae (primerMensajeKit).
  const presentado = historial.some((h) => h.de === "acopio" && (h.texto.includes(MARCA_PRESENTACION) || /^Kit Regalo: \$|El Kit Regalo trae:/m.test(h.texto)));
  if (!presentado || (await kitAbierto(e.clave).catch(() => null))) return false;
  const ultimoNuestro = [...historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  // Le preguntamos a dónde y lo escribió en vez de tocar el botón («soy de Tanti», «Córdoba capital», «de Rosario»).
  // También si la pregunta la repitió el vendedor (botones «Carlos Paz y zona · Córdoba Capital · Otra ciudad») y
  // todavía no le cotizamos: Irma (4/12) tocó «Carlos Paz y zona» y siguió el modelo en vez del presupuesto.
  if ((ultimoNuestro.includes(MARCA_PRESENTACION) || (!cotizado && /Carlos Paz y zona/.test(ultimoNuestro) && !hablaDeOtroProducto(ultimoNuestro))) && texto.length <= 80) {
    const z = zonaKitDeTexto(texto);
    if (z) {
      console.log("kit: escribió la zona", cola(e.clave), z);
      const provincia = z === "otra" ? provinciaCorreoKit(texto) : null;
      // 14/12: ya le pedimos la ciudad y escribió «del interior» / «por correo» sin decir cuál: que siga el vendedor
      // en vez de repetirle la misma pregunta.
      if (z === "otra" && !provincia && ultimoNuestro.includes("Escribime tu ciudad")) return false;
      const correo = provincia ? ((await cotizarEnvioChat(texto, provincia, KIT_REGALO.precio, 12).catch(() => null))?.costo ?? null) : null;
      await responderWhatsapp(e.clave, z === "otra" ? planOtraCiudadKit(provincia, correo) : planPresupuestoKit(z, Date.now(), texto, elegido));
      return true;
    }
  }
  // Ya tiene su presupuesto y manda la dirección sin tocar «Lo quiero». Una dirección no es un sí (Javier, 4/12: pasó
  // la suya y después «no, yo te aviso»): se le confirma a dónde y cuándo, y el pedido se crea cuando toca «Lo quiero».
  if (cotizado && tieneDireccion(texto) && /\bkit\b|agendad/i.test(historial.filter((h) => h.de === "acopio").slice(-3).map((h) => h.texto).join(" ")) && !(await pedidoGuardado(e.clave))?.startsWith("/carrito")) {
    const direccion = soloDireccion(sinFrasePago(texto));
    // Es un sí cuando la dirección se la pedimos nosotros («¿Me pasás calle y número…?») o cuando ya le confirmamos una
    // dirección y la vuelve a mandar (4/12, Argüello: mandó la dirección dos veces y las dos le volvimos a preguntar
    // «¿Te lo dejo agendado?»). Solo una dirección suelta, sin que se la pidiéramos, se confirma antes.
    const nuestros = historial.filter((h) => h.de === "acopio");
    const ultimo = nuestros.at(-1)?.texto ?? "";
    const laPedimos = /calle y n[uú]mero|tu direcci[oó]n|la direcci[oó]n|a d[oó]nde te lo (llevamos|mando)|domicilio/i.test(ultimo);
    const yaConfirmada = nuestros.slice(-2).some((h) => /Te lo llevamos .* a .*¿Te lo dejo agendado\?/s.test(h.texto));
    if (laPedimos || yaConfirmada) {
      const est = { zona: cotizado.zona, caja: /\bcon (la )?caja\b/i.test(texto) };
      try {
        const { pedido } = await crearPedidoKit({ telefono: e.clave, nombre: e.nombre, direccion, zona: est.zona, caja: est.caja, lugar: cotizado.lugar , elegido });
        await guardarPedido(e.clave, `orden:${pedido.id}`);
        console.log("kit: pedido creado con la dirección", cola(e.clave), pedido.id, { laPedimos, yaConfirmada });
        await responderWhatsapp(e.clave, planConfirmaKit({ numero: numeroPedido(pedido.id), nombre, direccion: pedido.calle, estado: est, total: Number(pedido.total), envio: Number(pedido.envioCobrado), elegido }));
        return true;
      } catch (x) {
        console.error("kit: no se pudo crear el pedido", cola(e.clave), x);
        await responder(e.clave, "¡Genial! Ya le paso tu pedido al equipo y te escribimos enseguida para confirmarlo 🙌");
        await avisarSantiago("Kit Regalo sin pedido", `No se pudo crear el pedido del Kit Regalo de ${e.nombre ?? e.clave} (+${e.clave}). Dirección: ${direccion}. Cargalo a mano: ${urlSitio()}/admin/whatsapp?c=${e.clave}`);
        await cambiarEstado(e.clave, "persona");
        return true;
      }
    }
    await responderWhatsapp(e.clave, planConfirmaDireccionKit(cotizado.zona, direccion, cotizado.lugar, Date.now(), elegido));
    return true;
  }
  // Escribió «lo quiero» (o tocó un botón del vendedor) en vez de tocar el del presupuesto.
  // Solo si veníamos hablando del kit (nuestros dos últimos mensajes) y no hay un carrito de otra cosa armado.
  const hablandoDelKit = /\bkit\b|agendad/i.test(historial.filter((h) => h.de === "acopio").slice(-2).map((h) => h.texto).join(" "));
  // Un «ok», «dale» o «listo» suelto solo vale como sí si le acabamos de preguntar «¿Te lo dejo agendado?»; si no, es
  // una despedida (Angélica, 4/12: «Ok» después de «te aviso cuando cobre» y le volvimos a preguntar a dónde).
  const explicito = /\b(lo quiero|quiero (el|un|ese) kit|me lo llevo|lo llevo|agendalo|reservalo|separalo|cerremoslo)\b/i.test(texto.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  const preguntamos = /agendad[oa]\?|lo quer[eé]s\?|lo llev[aá]s\?/i.test(ultimoNuestro);
  if (quiereElKit(texto) && (explicito || preguntamos) && hablandoDelKit && !(await pedidoGuardado(e.clave))?.startsWith("/carrito")) {
    // La dirección que ya pasó en esta charla (Pochi, 5/12: la dio, el bot se equivocó con el envío y después le
    // corregimos a mano): con ella sale la zona si no hay presupuesto, y el pedido se crea sin pedírsela de nuevo.
    const dirPrevia = [...historial].reverse().slice(0, 14).find((h) => h.de === "yo" && tieneDireccion(h.texto))?.texto;
    const zonaDir = dirPrevia ? zonaKitDeTexto(dirPrevia) : null;
    const cot = cotizado ?? (zonaDir && zonaDir !== "otra" ? { zona: zonaDir, lugar: dirPrevia ?? "" } : null);
    if (!cot) {
      await responderWhatsapp(e.clave, planPreguntaZonaKit());
      return true;
    }
    const caja = /\bcaja\b/i.test(texto);
    if (dirPrevia) {
      try {
        const est = { zona: cot.zona, caja };
        const { pedido } = await crearPedidoKit({ telefono: e.clave, nombre: e.nombre, direccion: soloDireccion(sinFrasePago(dirPrevia)), zona: est.zona, caja, lugar: cot.lugar , elegido });
        await guardarPedido(e.clave, `orden:${pedido.id}`);
        console.log("kit: pedido creado con el sí y la dirección previa", cola(e.clave), pedido.id);
        await responderWhatsapp(e.clave, planConfirmaKit({ numero: numeroPedido(pedido.id), nombre, direccion: pedido.calle, estado: est, total: Number(pedido.total), envio: Number(pedido.envioCobrado), elegido }));
        return true;
      } catch (x) {
        console.error("kit: no se pudo crear el pedido con la dirección previa", cola(e.clave), x);
      }
    }
    await guardarPedido(e.clave, guardadoKit({ zona: cot.zona, caja }));
    await responder(e.clave, textoPideDireccionKit({ zona: cot.zona, caja }, cot.lugar));
    return true;
  }
  return false;
}

/** 20/12: ¿el mensaje quedó guardado sin que después saliera nada nuestro? (un reintento de la cola lo contesta). */
async function sinRespuestaDespues(clave: string, idMensaje: string): Promise<boolean> {
  const r = await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM "WhatsappMensaje" a JOIN "WhatsappMensaje" m ON m."id" = ${idMensaje}
    WHERE a."telefono" = ${clave} AND a."de" <> 'cliente' AND a."fecha" > m."fecha"`.catch(() => [{ n: 1 }]);
  return (r[0]?.n ?? 1) === 0;
}

export async function atender(e: Entrada): Promise<void> {
  const canal = canalDe(e.clave);
  let texto = e.texto !== null ? e.texto.trim().slice(0, 1200) : `[${e.tipo}]`;
  const nuevo = await registrarEntrante(e.idMensaje, e.clave, e.nombre, (e.guardar ?? texto).slice(0, 1200));
  if (!nuevo && !(e.reintento && (await sinRespuestaDespues(e.clave, e.idMensaje)))) {
    console.log("chat: repetido, se ignora", e.idMensaje);
    return;
  }
  if (canal === "whatsapp") await marcarLeido(e.idMensaje);
  else await marcarVistoMeta(e.clave);

  const ref = e.anuncio;
  if (ref && (ref.id || ref.ctwaClid)) {
    await registrarAnuncio(e.clave, { anuncioId: ref.id, titulo: ref.titulo ?? ref.texto?.slice(0, 120) ?? null, ctwaClid: ref.ctwaClid });
    console.log("chat: viene de un anuncio", { canal, de: cola(e.clave), anuncio: ref.id });
  }

  // Una reacción o un sticker: queda en el panel y no se contesta.
  if (e.silencioso) return;

  // Santiago le escribe al número de Acopio: le contesta su asistente (pedidos, cobros, boletas), no el vendedor.
  if (canal === "whatsapp" && e.clave === AVISOS_WHATSAPP && process.env.ASISTENTE_SANTIAGO !== "0") {
    let dicho = e.texto ?? "";
    const audio = /^\[audio·([^\]\s]+)\]/.exec(e.guardar ?? "")?.[1];
    if (audio) {
      const r = await transcribirAudio(audio);
      dicho = r.texto ? `(audio) ${r.texto}` : "(mandó un audio que no se pudo transcribir)";
      if (r.texto) await prisma.$executeRaw`UPDATE "WhatsappMensaje" SET "texto" = "texto" || ${` 🎤 «${r.texto}»`} WHERE "id" = ${e.idMensaje}`.catch(() => null);
    }
    const media = /^\[(?:foto|archivo)·([^\]\s]+)\]/.exec(e.guardar ?? "")?.[1] ?? null;
    const { atenderSantiago } = await import("./asistente-santiago");
    await atenderSantiago(e.clave, dicho, media).catch((x) => console.error("asistente de Santiago falló", x));
    return;
  }

  // Una persona tomó la charla: el bot no se mete. El mensaje queda guardado y suma no leídos.
  if ((await estadoDe(e.clave)) === "persona") {
    // 15/12 (Olga 283): tocó «Ver las góndolas» del gracias y no le salió nada, porque la charla había quedado en
    // manos de una persona (el cadete le había escrito antes). Un botón del súper lo contesta siempre el súper:
    // es un toque, no una charla, y la charla vuelve al bot.
    if (canal === "whatsapp" && leerToqueSuper(e.toque)) {
      console.log("chat: tocó el súper con la charla en manos de una persona, vuelve al bot", cola(e.clave));
      await cambiarEstado(e.clave, "bot");
    } else {
      // 18/12: aunque la charla la tenga una persona, un «BAJA» o «no me manden promos» queda anotado (sin contestar:
      // contesta la persona), así ningún automático le vuelve a escribir.
      if (e.texto !== null && pideNoPromos(texto)) await bajaDePromos(e.clave).catch((x) => console.error("baja de promos falló", x));
      console.log("chat: en manos de una persona, el bot se calla", cola(e.clave));
      return;
    }
  }

  // Un dueño de empresa que viene por el equipo de agentes (anuncio o /agentes): lo atiende Marcos,
  // que vende el sistema, no el vendedor de la dietética. Una vez marcado, toda la charla es de Marcos.
  const prospecto = await datosProspecto(e.clave);
  {
    const { MARCA_SISTEMA, pareceLeadSistema, marcarLeadSistema, atenderLeadSistema } = await import("./vendedor-sistema");
    const yaEs = prospecto.prospecto === MARCA_SISTEMA;
    if (yaEs || (e.texto !== null && pareceLeadSistema(texto, ref?.titulo ?? ref?.texto))) {
      if (!yaEs) await marcarLeadSistema(e.clave);
      if (e.texto === null) {
        const audio = /^\[audio·([^\]\s]+)\]/.exec(e.guardar ?? "")?.[1];
        const r = audio ? await transcribirAudio(audio) : { texto: null };
        if (r.texto) await prisma.$executeRaw`UPDATE "WhatsappMensaje" SET "texto" = ${`(audio) ${r.texto}`} WHERE "id" = ${e.idMensaje}`.catch(() => null);
        // Sin transcripción (por ejemplo, sin crédito en OpenAI): Marcos igual contesta y le pide que lo escriba.
        else if (audio) await prisma.$executeRaw`UPDATE "WhatsappMensaje" SET "texto" = ${"(mandó un audio que no se pudo escuchar: pedile, amable y en una línea, que te lo escriba)"} WHERE "id" = ${e.idMensaje}`.catch(() => null);
        else if (e.tipo !== "image") return;
      }
      await atenderLeadSistema(e.clave, e.nombre ?? null, e.idMensaje, responder).catch((x) => console.error("Marcos falló", x));
      return;
    }
  }
  // Prospecto que dice que no: se le da de baja, se le agradece una vez y nunca más.
  // Un proveedor: no le habla el vendedor. Queda para Santiago y le llega el aviso.
  if (prospecto.prospecto === MARCA_PROVEEDOR) {
    await avisarSantiago(`Proveedor: ${prospecto.negocio ?? e.clave}`, `📦 ${prospecto.negocio ?? e.nombre ?? e.clave} contestó:\n${(e.guardar ?? texto).slice(0, 300)}\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
    return;
  }
  if (prospecto.baja) {
    console.log("chat: dado de baja, no se contesta", cola(e.clave));
    return;
  }
  // Promo semanal: «No me manden promos» corta solo las promos; si escribe, se lo atiende igual.
  if (!prospecto.prospecto && e.texto !== null && pideNoPromos(texto)) {
    await bajaDePromos(e.clave);
    await responder(e.clave, "Listo, no te mandamos más promos. Si algún día necesitás algo, escribinos por acá 🙌");
    return;
  }
  // 28/11 (Olga): «Ahora no» a la promo semanal o a la recompra se agradece en una frase, sin hablar del pedido ni del cadete.
  if (!prospecto.prospecto && e.texto !== null && noPorAhora(texto)) {
    const ultimoNuestro = [...(await historialDe(e.clave, 4))].reverse().find((h) => h.de === "acopio")?.texto;
    if (esMensajeDeOferta(ultimoNuestro)) {
      await responder(e.clave, CIERRE_NO_POR_AHORA);
      return;
    }
  }
  if (prospecto.prospecto && e.texto !== null && esBaja(texto)) {
    await darDeBaja(e.clave);
    await responder(e.clave, "Listo, no le escribimos más. ¡Gracias por responder y que tengan una buena temporada!");
    return;
  }
  // El negocio nos deriva al dueño o a quien compra: si manda el número, se le escribe a esa persona
  // con el mismo mensaje; si solo avisa que lo va a pasar, se le pide. Nunca se le vende al que deriva.
  if (prospecto.prospecto && e.texto !== null) {
    const d = derivacion(texto);
    if (d) {
      if (d.telefono) {
        const r = await enviarProspecto(d.telefono, `${prospecto.negocio ?? e.nombre ?? ""}${d.nombre ? ` (${d.nombre})` : ""}`.trim(), prospecto.prospecto, true);
        await responder(e.clave, r.ok ? `¡Gracias! Le escribo ${d.nombre ? `a ${d.nombre}` : "directo"} ahora mismo. Buen día.` : `¡Gracias! Le escribo ${d.nombre ? `a ${d.nombre}` : "a ese número"} en un rato. Buen día.`);
        if (!r.ok) await avisarSantiago("Derivación sin enviar", `🏪 ${prospecto.negocio ?? e.clave} pasó el contacto ${d.nombre ?? ""} ${d.telefono} pero no se pudo escribir (${r.motivo ?? "error"}).\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
      } else {
        await responder(e.clave, `¡Gracias! Pasame el número${d.nombre ? ` de ${d.nombre}` : ""} y le escribo directo, así no te molesto más por acá.`);
      }
      return;
    }
  }

  // Audio, foto sin texto, video, archivo: el vendedor no lo puede leer. Se le pide que lo escriba
  // y le llega el aviso a Santiago, que lo puede escuchar o ver en el panel.

  // Una foto sin texto (la captura del anuncio, un producto): el vendedor la mira y sigue la charla.
  if (e.texto === null && e.tipo === "image") {
    const id = /^\[foto·(\d+)\]/.exec(e.guardar ?? "")?.[1];
    const r = id ? await describirFotoConMotivo(id) : { texto: null, motivo: "sin id" };
    const vista = r.texto;
    if (!vista) {
      console.log("chat: no se pudo ver la foto", cola(e.clave), r.motivo);
      // Sin vista igual se sigue la charla con lo que venía diciendo (no un «contame qué buscás» suelto).
      texto = "[Mandó una foto: no la pudiste ver. Si por lo que venía hablando se entiende qué es, seguí con eso; si no, pedile en una frase el nombre o la marca del producto.]";
    }
    if (vista) {
      texto = `[Mandó una foto: ${vista}]`;
      console.log("chat: foto descripta", cola(e.clave), vista.slice(0, 80));
      // Un comprobante: se lee el monto y queda anotado en su pedido; el pago lo confirma Santiago contra su cuenta.
      if (id && /comprobante|transferencia|transferi|pago|mercado pago|alias|cvu|cbu|motivo|operaci[oó]n/i.test(vista)) {
        const r = await procesarComprobante(e.clave, e.nombre, id);
        if (r) {
          texto = r;
          await anotarEnMensaje(e.idMensaje, r);
        } else if (/alias|cvu|cbu|transferencia|transferi|comprobante/i.test(vista)) {
          // Parece un comprobante pero no se pudo leer el monto: nunca se trata como lista de productos.
          texto = "[Mandó una foto que parece el comprobante de la transferencia. Agradecé en una frase y decile que verificamos la acreditación y le confirmamos por acá. No confirmes el pago vos. No pidas nada más.]";
          await anotarEnMensaje(e.idMensaje, "[foto: parece comprobante, monto sin leer]");
          await avisarSantiago("Comprobante para revisar", `🧾 ${e.nombre ?? e.clave} mandó una foto que parece un comprobante, pero no se pudo leer el monto. Revisalo y fijate la acreditación.\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
        }
      }
      // Una captura de Maps o algo con su dirección: si su pedido no tiene dirección, se carga sola.
      if (id && /mapa|maps|ubicaci|direcci|calle|domicilio/i.test(vista)) {
        const dir = await leerDireccionDeFoto(id).catch(() => null);
        const cod = dir ? await completarDireccion(e.clave, dir).catch(() => null) : null;
        if (dir && cod) {
          texto = `[Mandó una captura con su dirección: ${dir}. Ya quedó cargada en su pedido ${cod}: confirmale en una frase que la tenemos.]`;
          await anotarEnMensaje(e.idMensaje, `[dirección cargada en ${cod}: ${dir}]`);
        }
      }
    }
  }
  // Un audio: se transcribe y entra a la charla como texto. Si no se pudo (sin clave, falló), se le pide que lo escriba, como antes.
  let motivoAudio = "";
  if (e.texto === null && e.tipo === "audio") {
    const id = /^\[audio·([^\]\s]+)\]/.exec(e.guardar ?? "")?.[1];
    let r = id ? await transcribirAudio(id) : { texto: null, motivo: "sin id" };
    // Un segundo intento: a veces Meta tarda en tener el archivo listo o la API corta una vez.
    if (!r.texto && id) {
      await new Promise((x) => setTimeout(x, 3000));
      r = await transcribirAudio(id);
    }
    if (!r.texto) motivoAudio = r.motivo ?? "sin motivo";
    if (r.texto) {
      texto = `[Mandó un audio que dice: «${r.texto}»]`;
      console.log("chat: audio transcripto", cola(e.clave), r.texto.slice(0, 80));
      // Queda en el mensaje del cliente, así Santiago lo lee en el panel sin escucharlo y el vendedor lo ve en el historial.
      await prisma.$executeRaw`UPDATE "WhatsappMensaje" SET "texto" = "texto" || ${` 🎤 «${r.texto}»`} WHERE "id" = ${e.idMensaje}`.catch(() => null);
    } else console.log("chat: no se pudo oír el audio", cola(e.clave), r.motivo);
  }
  // Un archivo (casi siempre el comprobante en PDF): el vendedor sigue la charla sabiendo qué es,
  // en vez de un «contame qué buscás» suelto, y a Santiago le llega el aviso para revisarlo.
  if (e.texto === null && e.tipo === "document") {
    const nombre = (e.guardar ?? "").replace(/^\[archivo·[^\]\s]+\]\s?/, "").trim().slice(0, 80);
    const idDoc = /^\[archivo·([^\]\s]+)\]/.exec(e.guardar ?? "")?.[1];
    const leido = idDoc ? await procesarComprobante(e.clave, e.nombre, idDoc) : null;
    if (leido) {
      texto = leido;
      await anotarEnMensaje(e.idMensaje, leido);
    }
    else texto = `[Mandó un archivo${nombre ? ` «${nombre}»` : ""}. No lo podés abrir. Si venían hablando de pagar, transferir o del comprobante, es el comprobante: agradecé y decile que lo revisamos y le confirmamos por acá (no confirmes el pago vos). Si no, seguí con lo que venían hablando.]`;
    if (!leido) await avisarSantiago("Mandó un archivo", `📎 ${e.nombre ?? e.clave} mandó un archivo${nombre ? ` (${nombre})` : ""}: si es un comprobante, revisá la transferencia y pasá el pedido a Pagado.\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
  }
  // Ráfaga: «Hola» + «quiero precios», o la foto del comprobante + «ahí te lo mandé». Lo de arriba (leer el
  // comprobante, la dirección, el audio) ya se hizo; ahora se espera un momento y, si entró otro mensaje
  // después de este, contesta ese (que ve todo en el historial) y este se calla.
  if (e.texto === null) {
    await new Promise((r) => setTimeout(r, ESPERA_MEDIO_MS));
    const masNuevo = await ultimoDelCliente(e.clave).catch(() => null);
    if (masNuevo && masNuevo !== e.idMensaje) {
      console.log("chat: llegó otro mensaje enseguida, contesta ese", cola(e.clave));
      return;
    }
  }
  if (e.texto === null && !llegaAlVendedor(texto)) {
    await responder(e.clave, respuestaMedio(e.tipo));
    const que = NOMBRE_MEDIO[e.tipo as keyof typeof NOMBRE_MEDIO] ?? e.tipo;
    await avisarSantiago(`Mandó ${que}`, `📎 ${e.nombre ?? e.clave} mandó ${que === "foto" ? "una foto" : `un ${que}`}${motivoAudio ? ` y no se pudo transcribir (${motivoAudio.slice(0, 160)})` : ""}. Miralo en el panel:\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
    return;
  }
  if (!texto) return;

  // Mandó su ubicación de WhatsApp: si su pedido no tiene dirección, queda cargada (el reparto usa el mapa).
  const ubic = e.texto ? direccionDeUbicacion(e.texto) : null;
  const ubicCargada = ubic ? await completarDireccion(e.clave, ubic).catch(() => null) : null;
  // 29/12: el punto exacto se guarda aunque el pedido ya tenga la calle (antes se perdía).
  const puntoGuardado = e.texto ? await guardarUbicacion(e.clave, coordenadasDeUbicacion(e.texto)).catch(() => null) : null;

  // Del otro lado contestó un bot (el «gracias por comunicarte» de un hotel): no se le contesta y
  // no se avisa a nadie. La charla sigue en manos del vendedor: cuando escriba una persona, la atiende.
  // 30/12 («Lara»): «Ya recibí $150.000, ¡probalo! https://…buzz» recibió el Kit con foto. Un link ajeno con promesa de plata no se contesta.
  if (esSpamConLink(texto)) {
    console.log("chat: spam con link, no se contesta", cola(e.clave));
    return;
  }
  if (esRespuestaAutomatica(texto)) {
    console.log("chat: respuesta automática, no se contesta", cola(e.clave));
    return;
  }
  // Instagram y Messenger: la autorespuesta de un negocio («reservas únicamente por…») o el mismo texto
  // repetido en 24 h tampoco se contesta (30/11, Martín: bot contra bot con @elbajobar y @elverraco.vcp).
  if (canal !== "whatsapp" && e.texto !== null) {
    const anteriores = await entrantesRecientes(e.clave, 24, e.idMensaje).catch(() => [] as string[]);
    if (esAutorespuestaEnRedes(texto, anteriores)) {
      console.log("chat: autorespuesta en redes, no se contesta", cola(e.clave));
      return;
    }
  }
  // Freno de bucles: 40 mensajes en 10 minutos es que algo se trabó. Se calla en silencio y retoma
  // solo a las RETOMA_HORAS (antes le llegaba un aviso a Santiago por cada una y molestaba).
  if ((await respuestasRecientes(e.clave, 10)) >= 40) {
    console.log("chat: demasiados mensajes seguidos, se pausa", cola(e.clave));
    await cambiarEstado(e.clave, "persona");
    return;
  }

  // Código de la tarjeta que va en cada pedido: el vendedor lo reconoce y Santiago aplica el 10%.
  // Pide que lo llamen: eso solo lo puede hacer Santiago. Le llega el aviso con el número para llamar.
  if (/\b(llam(ar|ame|ás|as|en|arte|arme|en)|me (podés|podes|puede) llamar|hablar por tel)/i.test(texto)) {
    await avisarSantiago("Pide que lo llamen", `📞 ${e.nombre ?? e.clave} pide que lo llamen: +${e.clave}\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
  }
  // Solo el código (en mayúsculas o «código vuelvo»): «ya vuelvo» no es el descuento.
  if (/\bVUELVO\b/.test(texto) || /c[oó]digo\s+vuelvo/i.test(texto)) {
    await avisarSantiago("Código VUELVO", `🎟️ ${e.nombre ?? e.clave} usó el código VUELVO (10% en su segunda compra). Aplicalo al pedido:\n${urlSitio()}/admin/whatsapp?c=${e.clave}`);
  }

  // El aviso de salud sale una vez por charla: si ya salió, sigue la atención normal (4/12, Mario lo recibió dos veces igual).
  if (detectar(texto) === "salud") {
    const recientes = await historialDe(e.clave, 8).catch(() => []);
    if (!yaDijoAvisoSalud(recientes.filter((x) => x.de === "acopio").map((x) => x.texto))) {
      await responder(e.clave, `${SALUD}\n\n${AVISO_SUPLEMENTOS}`);
      return;
    }
  }

  // 2/1/2027 (Cristina): volvió después de dos meses con medio kilo de dátiles guardado en el carrito; pidió el Trío de $ 34.900, el total
  // no coincidía y la charla quedó frenada. Si lo anterior de la charla tiene más de 4 días, el carrito viejo se descarta.
  if (canal === "whatsapp") {
    const g = await pedidoGuardado(e.clave).catch(() => null);
    if (g && !g.startsWith("orden:")) {
      const dos = await prisma.whatsappMensaje.findMany({ where: { telefono: e.clave, id: { not: e.idMensaje } }, orderBy: { fecha: "desc" }, take: 1, select: { fecha: true } }).catch(() => []);
      if (dos[0] && Date.now() - new Date(dos[0].fecha).getTime() > 4 * 86_400_000) {
        console.log("chat: carrito viejo descartado", cola(e.clave));
        await guardarPedido(e.clave, null);
      }
    }
  }

  // La gente escribe en ráfagas: «Hola», «¿hay almendras?», «para casa». Se espera un momento y,
  // si llegó otro mensaje después de este, se deja que conteste ese, que ya ve toda la ráfaga.
  // Antes se contestaba cada uno por separado: tres respuestas casi iguales seguidas, como un robot.
  if (!e.toque) {
    await new Promise((r) => setTimeout(r, esperaRafagaMs(texto)));
    const ultimo = await ultimoDelCliente(e.clave);
    if (!contestaEste(e.idMensaje, ultimo)) {
      console.log("chat: llegó otro después, contesta ese", cola(e.clave));
      return;
    }
  }

  // 15/12 (Santiago): ya es el último mensaje de la ráfaga y le vamos a contestar: ve «escribiendo…» mientras se
  // piensa, y la respuesta sale como de una persona (2 a 6 s desde acá, según el largo).
  if (canal === "whatsapp") ultimoEntrante.set(e.clave, e.idMensaje);
  if (canal === "whatsapp" && (await mostrarEscribiendo(e.idMensaje).catch(() => false))) escribiendoDesde.set(e.clave, Date.now());

  // 15/12 (Santiago, por Cristina): el pedido ya está tomado sin dirección (también si una persona tomó la charla, se
  // la pidió y se la devolvió al bot) y ahora la manda → queda cargada en ese pedido y se le confirma en una línea,
  // sin modelo y sin volver a pedirla. Con un carrito o el súper abiertos sigue el camino de siempre (ahí se crea el pedido).
  if (canal === "whatsapp" && !e.toque) {
    const g = await pedidoGuardado(e.clave).catch(() => null);
    if (!g || g.startsWith("orden:")) {
      let numero = ubicCargada;
      if (!numero && !ubic) {
        const ultimoNuestro = [...(await historialDe(e.clave, 8).catch(() => []))].reverse().find((h) => h.de === "acopio")?.texto ?? "";
        const dir = direccionParaCargar(texto, { pideProductos: listaDeProductos(texto).length > 0, limpiar: (t) => soloDireccion(sinFrasePago(t)) });
        if (dir && (g || lePedimosDireccion(ultimoNuestro))) numero = await completarDireccion(e.clave, dir).catch(() => null);
      }
      if (numero) {
        console.log("chat: dirección cargada en el pedido", numero, cola(e.clave));
        await responder(e.clave, textoDireccionCargada({ nombre: primerNombre(e.nombre), numero }));
        return;
      }
      if (puntoGuardado) {
        console.log("chat: ubicación exacta guardada", puntoGuardado, cola(e.clave));
        await responder(e.clave, textoPuntoGuardado(primerNombre(e.nombre)));
        return;
      }
      const orden = Number(g?.match(/^orden:(\d+)$/)?.[1]);
      if (orden && !ubic) {
        // 29/12: «¿a qué hora llega?» con el pedido ya tomado: el motivo real de la demora, y le avisa a Santiago.
        const llega = preguntaCuandoLlega(texto) ? await cuandoLlegaElPedido(orden, texto).catch(() => null) : null;
        if (llega) {
          await responder(e.clave, llega);
          await avisarSantiago(`${numeroPedido(orden)} pregunta a qué hora llegás`, `${e.nombre ?? e.clave}: «${texto.slice(0, 120)}». Ya le contesté que el cadete le escribe 5 minutos antes.\n${urlSitio()}/admin/pedidos/${orden}`, { mail: false }).catch(() => undefined);
          return;
        }
        const nuestro = [...(await historialDe(e.clave, 8).catch(() => []))].reverse().find((h) => h.de === "acopio")?.texto ?? "";
        const r = respuestaAlPunto(texto, nuestro);
        if (r) {
          if (r.referencia) await completarEntrega(orden, { referencia: r.referencia }).catch(() => null);
          await responder(e.clave, r.respuesta);
          return;
        }
      }
    }
  }

  // 16/12 (Esther 299, José María 287 · Santiago: «si te dicen suspenderlo, lo suspendemos, no le damos vuelta»):
  // el pedido abierto y sin pagar se cancela en el momento y se le confirma en una línea. Si ya está pago, sigue al equipo.
  if (canal === "whatsapp" && !e.toque && pideSuspender(texto)) {
    const abierto = await prisma.order
      .findFirst({ where: { telefono: e.clave, pagadoAt: null, estado: { notIn: ["ENTREGADO", "CANCELADO"] } }, orderBy: { id: "desc" }, select: { id: true, nombre: true } })
      .catch(() => null);
    if (abierto) {
      const { aplicarEstadoPedido } = await import("./pedido-estado");
      const hecho = await aplicarEstadoPedido(abierto.id, "CANCELADO", { nota: `El cliente pidió suspenderlo por WhatsApp: «${texto.slice(0, 120)}»`, silencioso: true }).then(() => true).catch(() => false);
      if (hecho) {
        console.log("chat: pedido suspendido a pedido del cliente", cola(e.clave), abierto.id);
        const n = (abierto.nombre ?? "").trim().split(/\s+/)[0];
        await responder(e.clave, `Listo${n ? `, ${n}` : ""}, tu pedido ${numeroPedido(abierto.id)} quedó suspendido. Gracias por avisar 🙏`);
        return;
      }
    }
  }

  // 15/12 (Leoncito): «¿sos humano o no?» se contesta con la verdad, en una línea y sin modelo.
  // 18/12 (Santiago): nunca dice que es una persona; contesta corto y honesto y la charla pasa a una persona.
  if (canal === "whatsapp" && !e.toque && preguntaSiEsHumano(texto)) {
    console.log("chat: preguntó si es humano, pasa a persona", cola(e.clave));
    await responder(e.clave, RESPUESTA_NO_SOY_HUMANO);
    await cambiarEstado(e.clave, "persona");
    await avisarSantiago("Preguntó si es un bot", `${e.nombre ?? e.clave} preguntó si le responde un bot o una persona. La charla pasó a vos.\n${urlSitio()}/admin/whatsapp?c=${e.clave}`).catch(() => false);
    return;
  }

  // Botones que no necesitan al modelo: cobrar es un paso fijo, no una charla.
  const toque = canal === "whatsapp" ? leerToque(e.toque) : null;
  if (toque?.tipo === "pagar") return cobrarConLink(e.clave, toque.camino);
  if (toque?.tipo === "transferencia") return cerrarVenta(e.clave, e.nombre, "TRANSFERENCIA", toque.camino, toque.envio);
  // Un botón viejo de «Pago al recibir» fuera de Carlos Paz y alrededores se cierra por transferencia: se cobra antes de salir.
  if (toque?.tipo === "recibir") return cerrarVenta(e.clave, e.nombre, PAGO_AL_RECIBIR && recibeEnZonaPropia(toque.envio?.lugar) ? "AL_RECIBIR" : "TRANSFERENCIA", toque.camino, toque.envio);

  // 1/1: la respuesta a la postventa, la recompra o la promo, fija y corta (posventa-chat.ts).
  if (canal === "whatsapp" && (e.toque || e.texto !== null) && (await atenderPosventa(e, texto))) return;

  // 12/12: el súper con góndolas y botones, sin modelo (super-chat.ts). Solo entra quien lo toca o escribe «súper».
  if (canal === "whatsapp" && (await atenderSuper(e, texto))) return;

  // 3/12 (campaña del Kit Regalo publicada): el kit se vende con foto y botones, sin modelo (kit-chat.ts).
  // 8/12 (Nina): el kit mira la ráfaga entera (dirección en un mensaje, nombre en el siguiente).
  const textoKit = canal === "whatsapp" && !e.toque ? textoDeRafaga(await historialDe(e.clave, 6).catch(() => []), texto) : texto;
  if (canal === "whatsapp" && (await atenderKit(e, textoKit))) return;

  // 28/12: el Trío sin IA de punta a punta. El bot preguntó la dirección (ciudad-sin-ia.ts) y el cliente la mandó: pedido al recibir.
  if (canal === "whatsapp" && !e.toque && e.texto !== null && (await atenderDireccionTrioSinIA(e, texto))) return;

  // «Pago aquí» con el pedido armado: se cierra al recibir, sin preguntar zona (pagar al recibir
  // es solo en Carlos Paz y alrededores). Si en el mismo mensaje viene la dirección, queda anotada.
  // 19/12 (Santiago, 2deabril y «.»): «Tengo una duda» recibía el pedido entero y el botón de la web. Se le pregunta la duda y nada más.
  if (canal === "whatsapp" && esTengoUnaDuda(texto)) {
    await responder(e.clave, "Dale, contame tu duda 🙂");
    return;
  }
  let guardado = canal === "whatsapp" ? await pedidoGuardado(e.clave) : null;
  // El estado del kit («kit:vcp:0») no es un carrito: si llegó hasta acá, lo sigue el vendedor sin carrito.
  if (leerGuardadoKit(guardado)) guardado = null;
  // 26/11 (Bety, Comuna San Roque): pidió el Trío del anuncio, dio la dirección y tocó «Sí, dejalo listo» dos veces, pero
  // nunca había tocado «Lo quiero» y no había carrito guardado: el pedido no se creó y el bot siguió preguntando.
  // Si la charla es del Trío y no hay nada guardado, lo que confirma es el Trío.
  if (canal === "whatsapp" && !guardado && texto.length <= 60 && (confirmaPedido(texto) || pagaAlRecibir(texto) || /^\s*(ok|okey|dale|bueno|si|sí)\b/i.test(texto))) {
    const h = await historialDe(e.clave, 12);
    if (hablaDelTrio(h.map((x) => x.texto))) guardado = reemplazarCombos(`/carrito?p=c-${TRIO_SLUG}*1`);
  }
  // Solo si el último envío que le dijimos no es de otra zona (Córdoba capital, correo): ahí lo ve el vendedor.
  const ultimoEnvio = lugarCotizado([...(await historialDe(e.clave, 9))].reverse().find((h) => h.de === "acopio" && lugarCotizado(h.texto))?.texto) ?? undefined;
  // 14/11 (Graciela, San Antonio): el bot le ofreció pagar al recibir, ella eligió «Pago en efectivo al recibir»
  // y el bot volvió a preguntar «¿Te lo dejo listo?». Si nuestro último mensaje ya le ofrecía pagar al recibir
  // (solo se ofrece en la zona propia), su elección cierra el pedido aunque no haya una línea «Envío a …».
  const histRecibir = PAGO_AL_RECIBIR && guardado?.startsWith("/carrito?p=") && pagaAlRecibir(texto) ? await historialDe(e.clave, 12) : [];
  // 15/11 (seguridad): si en la charla quedó una ciudad fuera de la zona propia («Córdoba capital»), no hay pago al recibir.
  const lugarCharla = histRecibir.length ? lugarDelHistorial(histRecibir) : null;
  const zonaRecibir = cierreAlRecibirPorZona(histRecibir, texto);
  const ofrecimosRecibir =
    aceptamosAlRecibir([...histRecibir].reverse().find((h) => h.de === "acopio")?.texto ?? "") && (!lugarCharla || recibeEnZonaPropia(lugarCharla)) && zonaRecibir.permite;
  if (PAGO_AL_RECIBIR && guardado?.startsWith("/carrito?p=") && pagaAlRecibir(texto) && (ultimoEnvio ? recibeEnZonaPropia(ultimoEnvio) : ofrecimosRecibir)) {
    const crudo = tieneDireccion(texto)
      ? sinFrasePago(texto)
      : [...histRecibir].reverse().find((h) => h.de === "yo" && tieneDireccion(h.texto))?.texto;
    const direccion = crudo ? soloDireccion(crudo) : undefined;
    console.log("chat: paga al recibir, se cierra sin preguntar zona", cola(e.clave));
    // 2/12: Capital (lo dijo el cliente o se le cotizó) va en el viaje a Córdoba con $9.000 al recibir.
    const capitalPR = esCapital(ultimoEnvio) || (!ultimoEnvio && (esCapital(lugarCharla) || (!lugarCharla && zonaRecibir.capital)));
    if (capitalPR) {
      const lugarCap = esCapital(ultimoEnvio) ? String(ultimoEnvio) : esCapital(lugarCharla) ? String(lugarCharla) : "Córdoba Capital";
      return cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", guardado, { costo: envioCordobaPara(lugarCap), lugar: lugarCap }, direccion || undefined);
    }
    // 8/12 (Gloria, AS-00241): si después del botón «Carlos Paz y zona» escribió «Bialet Masse», vale Bialet ($5.000).
    const vecinaPR = vecinaQueDijoElCliente(histRecibir, texto);
    const lugarPR0 = ultimoEnvio ?? lugarCharla ?? "Villa Carlos Paz";
    const lugarPR = vecinaPR && vecinaPR.cargo > cargoVecinaPorLugar(lugarPR0) ? vecinaPR.lugar : lugarPR0;
    // Sin lugar dicho, vale el envío que ya le cotizamos en la charla (Bialet, Tanti…): no se le promete «sin cargo» después de cotizarle $3.000.
    // 28/11 (Carlos, AS-193): sin lugar dicho, «Villa Carlos Paz» por defecto tapaba el «Cabalango» de la dirección ($3.000 en vez de $4.000).
    const cargoPR = Math.max(cargoVecinaPorLugar(ultimoEnvio || lugarCharla ? `${lugarPR} ${direccion ?? ""}` : (direccion ?? lugarPR)), ultimoEnvio || lugarCharla ? 0 : (envioCotizadoEnCharla(histRecibir) ?? 0), vecinaPR?.cargo ?? 0);
    return cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", guardado, { costo: cargoPR, lugar: lugarPR }, direccion || undefined);
  }

  // 20/12 (Gabriel, Valle Escondido): aceptó el Trío a $34.900 al recibir con la dirección dada («Listo , lo espero ,
  // buenas noches») y el pedido no se creó. Si aceptó, se le ofreció al recibir y ya tenemos la dirección, se crea ahora.
  if (PAGO_AL_RECIBIR && canal === "whatsapp" && texto.length <= 80 && !guardado?.startsWith("orden:")) {
    const h20 = await historialDe(e.clave, 20).catch(() => []);
    const dec = cierraPresupuestoAlRecibir(h20, texto);
    const carrito = guardado?.startsWith("/carrito?p=") ? guardado : dec.crear && hablaDelTrio(h20.map((x) => x.texto)) ? reemplazarCombos(`/carrito?p=c-${TRIO_SLUG}*1`) : null;
    if (dec.crear && carrito) {
      if (!guardado) guardado = carrito;
      if (dec.capital) {
        const crudo = tieneDireccion(texto) ? sinFrasePago(texto) : [...h20].reverse().find((h) => h.de === "yo" && tieneDireccion(h.texto))?.texto;
        console.log("chat: aceptó el presupuesto con dirección, se cierra al recibir (Córdoba)", cola(e.clave));
        return cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", carrito, { costo: ENVIO_CORDOBA_AL_RECIBIR, lugar: "Córdoba Capital" }, crudo ? soloDireccion(crudo) : undefined);
      }
    }
  }

  // 12/11: «Sí, dejalo listo» después de que le aceptamos pagar al recibir: se crea el pedido AL_RECIBIR en el acto.
  // Antes la IA contestaba «quedó agendado» y el pedido no existía en el panel (Carlos Taborda, Martha Penfold).
  // 15/11 (Viki, Tanti: «Los espero 🩷»; Lilian: «Saavedra 165, avisame y bajo»): después de aceptarle pagar al recibir,
  // la dirección o un «los espero» también confirman. El bot repreguntaba «¿Lo dejamos listo?» y el pedido no llegaba al panel.
  // 22/11 (Andrés): «Ok bueno 👍» a «¿Te lo dejo listo?» también confirma (solo si esa fue nuestra última pregunta).
  const previoCierre =
    PAGO_AL_RECIBIR && canal === "whatsapp" && guardado?.startsWith("/carrito?p=") && texto.length <= 60
      ? ([...(await historialDe(e.clave, 6))].reverse().find((h) => h.de === "acopio")?.texto ?? "")
      : "";
  const confirmaAlRecibir =
    confirmaPedido(texto) || asienteAlCierre(texto, previoCierre) || aceptaPresupuesto(texto, previoCierre) || (!texto.includes("?") && (tieneDireccion(texto) || /\b(los|te|lo|las?) esper[oa]\b/i.test(texto)));
  if (PAGO_AL_RECIBIR && canal === "whatsapp" && guardado?.startsWith("/carrito?p=") && confirmaAlRecibir) {
    // 16/12 (Clara, AS-00310): mandó la dirección y el bot siguió preguntando «¿a nombre de quién?» y «¿te lo dejo listo?»
    // 3 veces más: entre el «lo pagás cuando te llega» y la dirección habían hablado del día, y con 12 mensajes ya no se
    // veían ni la oferta de pago ni la zona. Santiago: «cuando el cliente pasa la dirección ya agendamos el pedido».
    const hist = await historialDe(e.clave, 20);
    const previo = [...hist].reverse().find((h) => h.de === "acopio")?.texto ?? "";
    // 16/11 (seguridad): una dirección de Córdoba Capital o Malagueño confirma, pero ahí se paga antes: no se cierra al recibir.
    const lugarHist = lugarDelHistorial(hist);
    // 19/11 (Marcos, Tanti): el último mensaje era «Anotamos la dirección… ¿Lo dejamos así?» y el «al recibir» se había
    // ofrecido antes; vale el último mensaje nuestro que habla de cómo se paga.
    // 15/12 (Silvio, Córdoba Capital): «lo pagás cuando te llega» no contaba como oferta de pago al recibir; tocó «Sí, dejalo listo»,
    // el bot dijo «Listo, Silvio» y el pedido no se creó.
    const ofertaPago = [...hist].reverse().slice(0, 16).find((h) => h.de === "acopio" && hablaDeComoSePaga(h.texto))?.texto ?? previo;
    const zonaAR = cierreAlRecibirPorZona(hist, texto);
    // 19/12 (Luis Fernando, Kuka): «Sí, dejalo listo» en Córdoba Capital o Carlos Paz, sin que el bot hubiera dicho
    // «lo pagás cuando te llega», dejaba el Trío «para sumar» y ofrecía avena: no se creaba el pedido ni se pedía la
    // dirección. En la zona del reparto se paga al recibir siempre (política del 21/11): el «sí» arma el pedido.
    const zonaReparto = Boolean((ultimoEnvio && recibeEnZonaPropia(ultimoEnvio)) || (lugarHist && recibeEnZonaPropia(lugarHist)));
    if ((aceptamosAlRecibir(previo) || aceptamosAlRecibir(ofertaPago) || (zonaReparto && confirmaPedido(texto))) && (!ultimoEnvio || recibeEnZonaPropia(ultimoEnvio)) && (!lugarHist || recibeEnZonaPropia(lugarHist)) && zonaAR.permite) {
      const crudoAR = [...hist].reverse().find((h) => h.de === "yo" && tieneDireccion(h.texto))?.texto;
      const direccion = crudoAR ? soloDireccion(crudoAR) : undefined;
      console.log("chat: confirma el pedido al recibir, se cierra", cola(e.clave));
      // 19/11: a las vecinas con cargo (Tanti, Bialet…) el envío se cobra también al recibir.
      // 2/12 (AS-00210): Capital va en el viaje a Córdoba, $9.000 al recibir (nunca «Villa Carlos Paz» ni $0).
      if (esCapital(ultimoEnvio) || (!ultimoEnvio && (esCapital(lugarHist) || (!lugarHist && zonaAR.capital)))) {
        const lugarCap = esCapital(ultimoEnvio) ? String(ultimoEnvio) : esCapital(lugarHist) ? String(lugarHist) : "Córdoba Capital";
        // 6/12 (Adriana, AS-00223): si eligió transferir, va por transferencia con $6.000 de envío, no al recibir con $9.000.
        if (ultimaEleccionPago(hist) === "transferencia")
          return cerrarVenta(e.clave, e.nombre, "TRANSFERENCIA", guardado, { costo: ENVIO_CORDOBA_TRANSFERENCIA, lugar: lugarCap }, direccion || undefined);
        return cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", guardado, { costo: envioCordobaPara(lugarCap), lugar: lugarCap }, direccion || undefined);
      }
      // 8/12 (Gloria, AS-00241): botón «Carlos Paz y zona», después «Bialet Masse» y la dirección → Bialet, $5.000 (no $3.000).
      const vecinaAR = vecinaQueDijoElCliente(hist, texto);
      // 8/12 (Roxi, AS-00243): dijo «San Antonio de Arredondo» y el pedido quedó «Villa Carlos Paz»: el cadete no sabía a dónde ir.
      const dijoSanAntonio = [...hist.filter((h) => h.de === "yo").map((h) => h.texto), texto].some((t) => /san antonio|arredondo/i.test(t));
      const lugarAR0 = ultimoEnvio && !/carlos paz/i.test(ultimoEnvio) ? ultimoEnvio : dijoSanAntonio ? "San Antonio de Arredondo" : (ultimoEnvio ?? lugarHist ?? "Villa Carlos Paz");
      // 8/12 (Roxi, AS-00243): escribió «San Antonio de Arredondo» (mismo $3.000) y el pedido quedó como «Villa Carlos Paz»:
      // la localidad que nombró el cliente va al pedido aunque el envío cueste lo mismo.
      const lugarAR = vecinaAR && (vecinaAR.cargo > cargoVecinaPorLugar(lugarAR0) || /carlos paz/i.test(lugarAR0)) ? vecinaAR.lugar : lugarAR0;
      const cargoAR = Math.max(cargoVecinaPorLugar(ultimoEnvio || lugarHist ? lugarAR : (direccion ?? lugarAR)), ultimoEnvio || lugarHist ? 0 : (envioCotizadoEnCharla(hist) ?? 0), vecinaAR?.cargo ?? 0);
      return cerrarVenta(e.clave, e.nombre, "AL_RECIBIR", guardado, { costo: cargoAR, lugar: lugarAR }, direccion || undefined);
    }
  }

  // 13/11 (Santiago, con Yol): con el pedido YA creado y sin pagar, quien dice que transfiere o pide el alias
  // recibe el monto final y los datos en el acto. Nada de «en el link elegís transferencia»: es un cliente
  // que ya compra, hay que hacérselo fácil.
  if (canal === "whatsapp" && guardado?.startsWith("orden:")) {
    // 17/11: con el pedido por transferencia y en la zona, «lo pago al recibir» pasa el pedido a cobrar al entregar
    // (la respuesta la sigue dando el vendedor con la regla del 16/11). Queda un evento con la frase del cliente.
    if (PAGO_AL_RECIBIR && pagaAlRecibir(texto)) {
      const id = Number(guardado.slice(6)) || 0;
      const o = await prisma.order
        .findUnique({ where: { id }, select: { estado: true, medioPago: true, pagadoAt: true, ciudad: true, provincia: true, subtotal: true, envioCobrado: true, total: true } })
        .catch(() => null);
      if (o && botPasaAlRecibir({ estado: o.estado, medioPago: o.medioPago, pagado: !!o.pagadoAt }, zonaDeLugar(o.ciudad ?? "", o.provincia)?.tipo ?? null)) {
        await prisma.order.update({ where: { id }, data: { medioPago: "AL_RECIBIR" } }).catch(() => null);
        const efectivo = Number(o.subtotal) + Number(o.envioCobrado);
        await prisma.orderEvent
          .create({ data: { orderId: id, estado: "PENDIENTE_PAGO", nota: `Pasa a cobrar al entregar (bot, el cliente dijo: «${texto.replace(/\s+/g, " ").trim().slice(0, 80)}») · ${pesos(Number(o.total))} si transfiere en el momento / ${pesos(Math.max(efectivo, Number(o.total)))} en efectivo` } })
          .catch(() => null);
        console.log("chat: pedido por transferencia pasa a cobrar al entregar", cola(e.clave), id);
      }
    }
    const previo = [...(await historialDe(e.clave, 9)).slice(0, -1)].reverse().find((h) => h.de === "acopio")?.texto ?? "";
    if (vaATransferir(texto) || pideDatosTransferencia(texto, previo)) {
      const cfg = await leerConfig();
      const orden = await prisma.order.findUnique({ where: { id: Number(guardado.slice(6)) || 0 }, include: { items: true } }).catch(() => null);
      if (orden && orden.estado === "PENDIENTE_PAGO" && cfg.transferenciaDatos) {
        // Combos de precio único (Trío, 16/11): sin descuento por transferencia. A los pedidos anteriores se les respeta lo prometido.
        const sub = Number(orden.subtotal);
        // 19/11 (Miguel): los renglones del Trío no suman exacto el subtotal y salía «$22.112,50». Sin combos de
        // precio único en el pedido, la base es el subtotal entero.
        const hayPrecioFijo = orden.items.some((i) => esPrecioFijo(i.comboSlug));
        const base = !hayPrecioFijo ? sub : orden.createdAt >= PRECIO_FIJO_DESDE ? baseTransferencia(orden.items.map((i) => ({ comboSlug: i.comboSlug, importe: Number(i.precioUnitario) * i.cantidad }))) : sub;
        const monto =
          orden.medioPago === "TRANSFERENCIA"
            ? Number(orden.total)
            : montoTransferenciaAlRecibir({ subtotal: sub, base, baseConDescuento: precioTransferencia(base, cfg.descuentoTransferenciaPct) ?? base, envio: Number(orden.envioCobrado), descuento: Number(orden.descuento), total: Number(orden.total) });
        const pn = e.nombre ? primerNombre(e.nombre) : null;
        const quien = pn ? `, ${pn}` : "";
        // 26/11 (María Ilda, AS-00180): en la zona y el viaje a Córdoba se paga al recibir; «te transfiero» no es «mandame el CVU ya».
        const zonaOrden = zonaDeLugar(orden.ciudad ?? "", orden.provincia)?.tipo ?? (hablaDeFueraDeZona(orden.ciudad ?? "") ? "correo" : null);
        const que = respuestaTransferencia({ zona: zonaOrden, pidioDatos: pideDatosTransferencia(texto, previo) });
        const nro = numeroPedido(orden.id);
        console.log("chat: va a transferir con pedido hecho", que, cola(e.clave), orden.id);
        await responder(
          e.clave,
          que === "al_recibir"
            ? textoTransferirAlRecibir({ quien, monto: pesos(monto), pedido: nro })
            : que === "datos_sin_apuro"
              ? textoDatosSinApuro({ quien, monto: pesos(monto), pedido: nro, datos: cfg.transferenciaDatos })
              : `¡Dale${quien}! Son ${pesos(monto)} por transferencia (pedido ${nro}).\n\n${cfg.transferenciaDatos}\n\nMandame el comprobante por acá y ${hablaDeFueraDeZona(orden.ciudad ?? "") || nombraOtraProvincia(orden.ciudad ?? "") || !(recibeEnZonaPropia(orden.ciudad ?? "") || esCapital(orden.ciudad ?? "")) ? "lo despachamos apenas se acredite; te paso el número de guía" : textoSalidaRepartoPedida(Date.now(), diaPedidoPorCliente(await textosDelCliente(e.clave), Date.now()))} 🙌`,
        );
        return;
      }
    }
  }

  // Pide el alias o los datos con el pedido armado: se cierra por transferencia en el acto (total con
  // descuento + datos), igual que el botón «Transferencia». Sin esto la IA repreguntaba y derivaba.
  if (canal === "whatsapp" && guardado?.startsWith("/carrito?p=")) {
    const historialPrevio = (await historialDe(e.clave, 9)).slice(0, -1);
    const previo = [...historialPrevio].reverse().find((h) => h.de === "acopio")?.texto ?? "";
    if (pideDatosTransferencia(texto, previo)) {
      // El envío se cotiza de nuevo con el lugar que ya le dijimos y el subtotal real, como el botón:
      // así un envío pago (Capital, correo) entra en el total y no queda «a confirmar» (observación de Rodri).
      const lugar = lugarCotizado([...(await historialDe(e.clave, 9))].reverse().find((h) => h.de === "acopio" && lugarCotizado(h.texto))?.texto) ?? lugarDelHistorial(historialPrevio);
      const subtotal = lugar ? (await cotizarCarrito(leerPedido(guardado.replace(/^\/carrito\?p=/, ""))).catch(() => null))?.subtotal ?? 0 : 0;
      const cot = lugar ? await cotizarEnvioChat(lugar, null, subtotal).catch(() => null) : null;
      const envio = cot ? { lugar: cot.lugar, costo: cot.costo } : lugar ? { lugar, costo: null } : null;
      console.log("chat: pide los datos para transferir, se cierra por transferencia", cola(e.clave));
      return cerrarVenta(e.clave, e.nombre, "TRANSFERENCIA", guardado, envio);
    }
  }

  // 4/12 (Rodri): tope de mensajes por cliente antes de llamar al modelo (tope-ia.ts). Pasado el tope, la charla
  // pasa a una persona y a Santiago le llega un aviso por día; el modelo no contesta (gasto sin límite).
  const conteo = await prisma.$queryRaw<{ hora: number; dia: number }[]>`
    SELECT count(*) FILTER (WHERE "fecha" > now() - interval '1 hour')::int AS hora, count(*)::int AS dia
    FROM "WhatsappMensaje" WHERE "telefono" = ${e.clave} AND "de" = 'cliente' AND "fecha" > now() - interval '24 hours'`.catch(() => []);
  if (superaTopeIA({ hora: conteo[0]?.hora ?? 0, dia: conteo[0]?.dia ?? 0 })) {
    console.warn("chat: tope de mensajes al modelo, pasa a una persona", cola(e.clave), conteo[0]);
    await cambiarEstado(e.clave, "persona");
    if (await primeraVezHoy(`aviso-tope-ia-${e.clave}`)) {
      await avisarSantiago(
        `Charla pasada a mano: ${e.nombre ?? cola(e.clave)}`,
        `Este cliente mandó ${conteo[0]?.hora ?? 0} mensajes en la última hora y ${conteo[0]?.dia ?? 0} en 24 h. El bot dejó de contestar para no gastar de más: contestale a mano si es una charla real. ${urlSitio()}/admin/whatsapp?c=${e.clave}`,
      ).catch(() => false);
    }
    return;
  }

  // El historial se lee sin el mensaje recién guardado: el vendedor lo recibe aparte.
  const historial = (await historialDe(e.clave, 9)).slice(0, -1);
  const inicio = Date.now();
  // 4/12 (Santiago, por Fernando): quien pide la lista de precios o «qué más tienen» recibe la lista con foto de cada
  // producto (dos placas y el botón al catálogo), una vez por charla; el vendedor contesta solo lo otro que preguntó.
  const mandaLista = canal === "whatsapp" && !toque && e.texto !== null && pideListaDePrecios(texto) && !guardado?.startsWith("orden:") && !historial.some((h) => h.de === "acopio" && h.texto.includes("Lista de precios ·"));
  const p = await pensar({
    telefono: e.clave,
    nota: mandaLista ? NOTA_LISTA_ENVIADA : undefined,
    pedidoGuardado: guardado,
    canal,
    texto,
    toque,
    historial,
    // 9/12 (Lia): en una ráfaga, el anuncio viene solo en el primer mensaje; el último lo hereda si no le contestamos.
    anuncio: ref ? { titulo: ref.titulo, texto: ref.texto } : canal === "whatsapp" ? await anuncioSinContestar(e.clave).catch(() => null) : null,
    nombre: e.nombre,
    negocio: prospecto.prospecto ? contextoProspecto(prospecto.prospecto, prospecto.negocio) : "",
  });
  console.log("chat: respuesta armada", { canal, de: cola(e.clave), conIA: p.conIA, ms: Date.now() - inicio, derivar: p.derivar, tipos: p.salientes.map((x) => x.tipo) });

  // Dice «agendado» pero no hay pedido creado (no llegó al mínimo o no eligió cómo pagar): a Lilita le
  // pasó eso y el pedido nunca llegó al panel. Que Santiago se entere y lo cierre a mano.
  const dichoAhora = p.salientes.map((x) => textoParaPanel(x)).join(" ");
  if (!guardado?.startsWith("orden:") && dioPorCerrada(dichoAhora) && (await primeraVezHoy(`aviso-cerrar-${e.clave}`))) {
    await avisarSantiago(
      `Venta por cerrar: ${e.nombre ?? e.clave}`,
      `🛒 El vendedor le dijo a ${e.nombre ?? e.clave} que el pedido queda agendado, pero no hay pedido creado en el panel (falta llegar al mínimo o elegir cómo paga). Revisalo: ${urlSitio()}/admin/whatsapp?c=${e.clave}`,
    ).catch((err) => console.error("aviso de venta por cerrar falló", err));
    // 27/11 (Santiago): «que te avise a vos también, así la cerrás vos». El aviso queda como orden para el
    // Cerrador, que la toma primero en su próxima corrida (cada 30 minutos), sin que Santiago tenga que reenviarla.
    await import("./agentes-chat")
      .then(({ guardarOrden }) =>
        guardarOrden(
          "ventas",
          `PRIORIDAD: ventas — VENTA POR CERRAR ${e.clave} (${e.nombre ?? "sin nombre"}): el bot le dijo que queda agendado y no hay pedido. Leé la charla y cerrala (crear el pedido o pedir lo que falte, un solo mensaje). Bot dijo: «${dichoAhora.slice(0, 220)}»`,
        ),
      )
      .catch((err) => console.error("orden de venta por cerrar falló", err));
  }

  if (p.derivar && p.sinIA) {
    // Bot sin IA (29/10). Regla: no molestar. El cliente recibe UN mensaje de espera solo si es una charla
    // nueva sin atender; nunca si ya hay pedido, si una persona o un agente le escribió en las últimas 24 h,
    // ni si ya se le mandó la espera hoy. A Sara le llegó dos veces mientras esperábamos su transferencia.
    // La charla NO pasa a «persona»: cuando vuelve la IA, el vendedor sigue solo.
    // Si llegaron dos mensajes juntos, contesta solo el último (sin esto salían dos esperas iguales).
    const ultimo = await ultimoDelCliente(e.clave).catch(() => null);
    // 2/1/2027 (Marta): «Bialet Massé» y «Estoy en zona» casi juntos: se descartó el primero, que tenía respuesta (el total con envío),
    // y el segundo no la tenía. Solo se descarta la espera; una respuesta concreta sale igual (si es idéntica a la anterior, no se repite).
    if (ultimo && ultimo !== e.idMensaje && ES_ESPERA_SIN_IA.test(p.respuesta.texto ?? "")) return;
    // 28/12: la espera ya mandada frena otra espera, no una respuesta concreta (precio, ciudad): Fany preguntó el kilo de nuez
    // después de la espera y no le contestó nadie.
    const esEspera = ES_ESPERA_SIN_IA.test(p.respuesta.texto ?? "");
    const [vistos] = await prisma.$queryRaw<{ persona: number; espera: number }[]>`
      SELECT count(*) FILTER (WHERE "de" = 'persona')::int AS persona,
             count(*) FILTER (WHERE "de" = 'bot' AND ("texto" ILIKE '%en un rato te escrib%' OR "texto" ILIKE '%ya te contesto por ac%'))::int AS espera
      FROM "WhatsappMensaje"
      WHERE "telefono" = ${e.clave} AND "fecha" > now() - interval '24 hours'`.catch(() => [{ persona: 1, espera: 1 }]);
    // 2/1/2027 (María Teresa): le contestó un agente y el bot quedó mudo 24 h: ni «¿lo entregan hoy?» ni su dirección tuvieron
    // respuesta. Solo calla del todo si el que escribió fue Santiago; si fue un agente, calla la espera y no la respuesta concreta.
    const callaPorPersona = (vistos?.persona ?? 0) > 0 && (esEspera || (await import("./automaticos").then((m) => m.santiagoLoAtiende(e.clave)).catch(() => true)));
    const atendida = { n: (callaPorPersona ? 1 : 0) + (esEspera ? (vistos?.espera ?? 0) : 0) };
    // 30/12 (Eva): el pedido anterior ya entregado no la deja sin respuesta cuando pregunta para comprar de nuevo.
    const ordenPrevia = guardado?.startsWith("orden:") ? await prisma.order.findUnique({ where: { id: Number(guardado.slice(6)) || 0 }, select: { estado: true } }).catch(() => null) : null;
    // 1/1: con el pedido ya cerrado, una pregunta tampoco queda muda aunque no la sepamos: recibe la espera y el aviso a Santiago.
    const preguntaConPedidoCerrado = esEspera && PEDIDO_CERRADO.includes(ordenPrevia?.estado ?? "") && /[?¿]/.test(texto);
    const conPedido = Boolean(guardado?.startsWith("orden:")) && !preguntaConPedidoCerrado && !(!esEspera && vuelveAComprar(texto, ordenPrevia?.estado));
    // 28/12: si la respuesta trae foto o botones (el Trío con sus zonas), sale tal cual; antes sin IA solo salía el texto.
    // 1/1: sin IA, «¿qué otros frutos tienen?» o «pasame la lista» recibía una espera o dos mixes: va la lista con fotos.
    if (mandaLista && !callaPorPersona) {
      await responderWhatsapp(e.clave, planListaDePrecios());
      return;
    }
    // «Salsipuedes, Córdoba» → total; y enseguida «Provincia de Córdoba»: no es una pregunta, y ya le contestamos recién. Sin espera.
    const recienContestado = esEspera && !/[?¿]/.test(texto) && !/^\s*\[/.test(e.guardar ?? "") && Boolean(await prisma.whatsappMensaje.findFirst({ where: { telefono: e.clave, de: "bot", fecha: { gte: new Date(Date.now() - 60_000) } }, select: { id: true } }).catch(() => null));
    if (p.respuesta.texto && !atendida?.n && !conPedido && !recienContestado) {
      if (canal === "whatsapp" && p.salientes.some((x) => x.tipo !== "texto")) await responderWhatsapp(e.clave, p.salientes);
      else await responder(e.clave, p.respuesta.texto);
    }
    // A Santiago, un aviso por charla por día (no uno por mensaje).
    // 29/12: aviso solo cuando el bot no supo o piden una persona (antes, uno por cada charla nueva).
    if ((!p.respuesta.texto || esEspera || /^(Ya lo busco|Dale, te escribe una persona|Ese no lo encontré)/.test(p.respuesta.texto)) && (await primeraVezHoy(`sin-ia-${e.clave}`))) {
      await avisarSantiago("Charla sin IA para vos", `⏳ ${e.nombre ?? "Alguien"} (${e.clave}) escribió y el bot está sin IA.\nÚltimo mensaje: «${texto.slice(0, 200)}»\n${urlSitio()}/admin/whatsapp?c=${e.clave}`, { mail: false });
    }
    return;
  }
  if (p.derivar) {
    await responder(e.clave, p.textoDerivado ?? DERIVADO);
    await cambiarEstado(e.clave, "persona");
    await avisarSantiago(
      p.reclamo ? "Reclamo de un cliente" : p.noEntiende ? "Un cliente no entiende al bot" : "Charla para vos",
      p.reclamo
        ? `⚠️ ${e.nombre ?? "Alguien"} (${e.clave}) reclama. El bot no le vende, no le explica y no le promete día: le dijo que lo ven con el equipo y le escriben por acá. La charla quedó en tus manos.\nÚltimo mensaje: «${texto.slice(0, 200)}»\n${urlSitio()}/admin/whatsapp?c=${e.clave}`
        : p.noEntiende
          ? `❓ ${e.nombre ?? "Alguien"} (${e.clave}) dijo dos veces que no entiende al bot. El bot le pidió perdón y le dijo que le escribe alguien del equipo. La charla quedó en tus manos.\nÚltimo mensaje: «${texto.slice(0, 200)}»\n${urlSitio()}/admin/whatsapp?c=${e.clave}`
          : `💬 ${e.nombre ?? "Alguien"} (${e.clave}) quiere hablar con una persona.\nÚltimo mensaje: «${texto.slice(0, 200)}»\n${urlSitio()}/admin/whatsapp?c=${e.clave}`,
    );
    return;
  }
  // Mientras se pensaba la respuesta llegó otro mensaje (un botón, la ubicación): contesta ese, que ve todo.
  // Si no, salían dos respuestas casi iguales seguidas (Nancy, 26/10).
  const masNuevo = await ultimoDelCliente(e.clave).catch(() => null);
  if (masNuevo && masNuevo !== e.idMensaje) {
    console.log("chat: llegó otro mientras pensaba, contesta ese", cola(e.clave));
    if (p.guardarPedido) await guardarPedido(e.clave, p.guardarPedido);
    return;
  }
  if (canal === "whatsapp") {
    // Con la lista en imagen, las fotos sueltas que hubiera elegido la respuesta sobran: primero la lista, después el texto.
    // 14/12 (revisión de chats): con la lista, el link del catálogo va dentro de la respuesta (3 mensajes, no 4); y si
    // reclama, sin fotos ni videos.
    const dichoAhora = dichoPorElCliente(texto);
    await responderWhatsapp(e.clave, mandaLista ? juntarListaConRespuesta(planListaDePrecios(), p.salientes) : sinMediaSiReclama(p.salientes, dichoAhora));
    if (p.guardarPedido) await guardarPedido(e.clave, p.guardarPedido);
    // Ya pasó los datos de entrega: el aviso le llegó a Santiago, pero la charla sigue con el vendedor,
    // que contesta las dudas de posventa («¿venden algo más?») sin volver a vender ni a pedir datos.
    void p.aPersona;
    return;
  }
  const salida = paraWhatsapp(p.respuesta);
  if (salida) await responder(e.clave, salida);
}

export type Pensado = { salientes: Saliente[]; respuesta: Respuesta; derivar: boolean; conIA: boolean; guardarPedido?: string; aPersona?: boolean; sinIA?: boolean; textoDerivado?: string; reclamo?: boolean; noEntiende?: boolean };

/** Tiene un pedido recibido o en camino de los últimos 30 días (para tratar «no venían nueces» como reclamo). */
async function recibioHacePoco(telefono: string): Promise<boolean> {
  const fin = telefonoFin(telefono);
  const pedidos = await prisma.order
    .findMany({ where: { estado: { in: ["ENTREGADO", "ENVIADO"] }, createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } }, select: { telefono: true }, orderBy: { id: "desc" }, take: 300 })
    .catch(() => []);
  return pedidos.some((o) => telefonoFin(o.telefono) === fin);
}

/**
 * Qué contestar, sin mandar nada ni tocar la base de mensajes. Lo usa atender() y lo usa el
 * simulador del panel, así lo que se prueba es exactamente lo que recibe el cliente.
 */
const normalizar = (t: string) => t.toLowerCase().replace(/\[.*?\]/g, "").replace(/[^a-záéíóúñ0-9$]+/g, " ").trim();

/**
 * 2/1/2027 (Mercedes): «Quiero el Trío de 3 kilos» y enseguida «Precios»: el bot atendió «Precios» y le mandó los combos del mes. Si lo
 * suelto viene detrás del pedido del Trío (o del anuncio del Trío, sin nada contestado), se atiende el Trío.
 */
export function textoConTrio(c: { texto: string; historial: Turno[]; anuncio?: { titulo: string | null; texto: string | null } | null; toque?: unknown }): string {
  if (c.toque || !/^\W*(hola\W*)?(precios?|info|informacion|información|cu[aá]nto (sale|cuesta|es)|valor(es)?)\W*$/i.test(c.texto)) return c.texto;
  const corte = c.historial.map((h) => h.de).lastIndexOf("acopio");
  const pidio = c.historial.slice(corte + 1).find((h) => h.de === "yo" && /quiero el tr[ií]o/i.test(h.texto));
  if (pidio) return pidio.texto;
  return corte < 0 && anuncioDelTrio(`${c.anuncio?.titulo ?? ""} ${c.anuncio?.texto ?? ""}`) ? "¡Hola! Quiero el Trío de 3 kilos" : c.texto;
}

export async function pensar(c: {
  canal: ReturnType<typeof canalDe>;
  texto: string;
  toque: ReturnType<typeof leerToque>;
  historial: Turno[];
  anuncio: { titulo: string | null; texto: string | null } | null;
  nombre: string | null;
  negocio: string;
  pedidoGuardado?: string | null;
  telefono?: string;
  /** Aviso para el vendedor sobre lo que sale junto con su respuesta (p. ej. la lista de precios en imagen). */
  nota?: string;
}): Promise<Pensado> {
  c = { ...c, texto: textoConTrio(c) };
  // Tocó su zona (Carlos Paz, Córdoba Capital) con el pedido ya armado: envío y botones de pago, sin modelo.
  if (c.toque?.tipo === "zona" && c.pedidoGuardado) {
    const lineas = lineasDeCamino(c.pedidoGuardado);
    const previo = await pedidoDe(lineas);
    const envio = await cotizarEnvioChat(c.toque.lugar, null, previo ? Number(previo.total.replace(/[^\d,]/g, "").replace(",", ".")) : 0);
    const pedido = envio ? await pedidoDe(lineas, envio) : null;
    if (pedido) {
      const texto = `¡Buenísimo! ${envio!.detalle} Te dejo el resumen 👇`;
      return { salientes: planWhatsapp({ texto }, pedido), respuesta: { texto }, derivar: false, conIA: false, guardarPedido: pedido.camino };
    }
  }
  // «Lo veo tranquila y te escribo»: se le da tiempo. Nada de armarle el pedido ni ponerle las zonas.
  // «Gracias» solo: se contesta corto y sin volver a ofrecer.
  // Lo que mandó seguido antes de este mensaje, sin respuesta nuestra en el medio. «¿Con quién confirmo lo del maní?» + «?»
  // es una pregunta, no un gracias: los atajos miran toda la ráfaga, no solo el último mensaje.
  const rafaga: string[] = [];
  for (let i = c.historial.length - 1; i >= 0 && c.historial[i].de === "yo"; i--) rafaga.unshift(c.historial[i].texto);
  const todoGracias = esAgradecimiento([...rafaga, c.texto], [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "");
  const preguntaAbierta = rafaga.some((t) => t.includes("?") || /^(con quien|cuando|donde|como|cuanto|que|cual)\b/i.test(t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^[¿¡\s]+/, "")));
  // 19/11 (Marina: «No vino el cadete», «¿Entonces viene o no?»; Mónica: «estará lejos?»): alguien espera en la
  // puerta. Se le contesta cálido, sin horarios de atención, y se avisa a Santiago al toque.
  // 25/11 (Beatriz AS-156, Ricardo AS-153): reclamo de alguien que ya recibió → una persona, sin vender ni explicar.
  if (!c.toque && c.canal === "whatsapp" && c.telefono && esReclamoDeProducto([...rafaga, c.texto].join(" ")) && (await recibioHacePoco(c.telefono))) {
    const texto = textoReclamo(primerNombre(c.nombre));
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, textoDerivado: texto, reclamo: true };
  }
  // 28/11 (Olga y Norberto, «Ahora no» a la promo semanal): la IA contestó «acá por el chat no vemos dónde está el
  // cadete» y «que disfrutes el pedido». Un «no» corto a un mensaje automático nuestro (promo, seguimiento, recompra,
  // recordatorio) se contesta fijo, sin IA, y no se le insiste.
  const ultimoAuto = [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  if (!c.toque && c.texto.length <= 60 && /^\[(Promo semanal|Seguimiento|Recompra|Recordatorio|Promo)/.test(ultimoAuto) && rechazaOferta(c.texto)) {
    const pn = primerNombre(c.nombre);
    const texto = `¡Dale${pn ? `, ${pn}` : ""}! Cuando quieras, nos escribís por acá 💚`;
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: false, conIA: false };
  }
  // 15/12 (Luis Carlos, «qué pasó que no trajeron el pedido»): reclamo por la entrega o la atención → una persona.
  // Texto corto y fijo: sin fotos, sin videos, sin prometer día; avisa a Santiago en el panel.
  if (!c.toque && c.canal === "whatsapp" && esReclamoParaPersona([...rafaga, c.texto].join(" \n "))) {
    const texto = textoReclamoPersona(primerNombre(c.nombre));
    // 23/12 (Mariela, AS-00379): «Ya lo estoy viendo con el equipo» salió dos veces seguidas y se enojó («Ya 3 vez me
    // mandas lo mismo»). Si ya se lo dijimos en las últimas horas, no se repite: queda para una persona y se avisa.
    if (yaLeDijimos(c.historial, "Ya lo estoy viendo con el equipo")) {
      if (c.telefono) await avisarSantiago("URGENTE: cliente reclama otra vez", `${c.nombre ?? c.telefono ?? ""} (${c.telefono ?? ""}) volvió a reclamar: «${c.texto.slice(0, 160)}». El bot ya le pidió disculpas: escribile vos.`).catch(() => null);
      return { salientes: [], respuesta: { texto: "" }, derivar: true, conIA: false, reclamo: true };
    }
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, textoDerivado: texto, reclamo: true };
  }
  // 15/12 (Santiago, por Elvira: «quiero hablar con alguien del equipo porque no te entiendo»; Ernesto: «No te
  // entiendo» y se perdió). No quiere una persona: nos explicamos mal. La primera vez se repara acá: perdón, lo
  // último dicho simple con el total y botones. Si lo vuelve a decir, ahí sí pasa a Santiago con aviso en el panel.
  const noEntiendeAhora = !c.toque && c.canal === "whatsapp" && noEntiende(c.texto);
  if (noEntiendeAhora && yaNoEntendioAntes(c.historial)) {
    const texto = textoNoEntiendeOtraVez(primerNombre(c.nombre));
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, textoDerivado: texto, noEntiende: true };
  }
  if (noEntiendeAhora && c.pedidoGuardado?.startsWith("/carrito")) {
    const lugar = lugarDelHistorial(c.historial);
    const sinEnvio = await pedidoDe(lineasDeCamino(c.pedidoGuardado)).catch(() => null);
    const envio = sinEnvio && lugar ? await cotizarEnvioChat(lugar, null, Number(sinEnvio.total.replace(/\D/g, ""))).catch(() => null) : null;
    const p = envio ? ((await pedidoDe(lineasDeCamino(c.pedidoGuardado), envio).catch(() => null)) ?? sinEnvio) : sinEnvio;
    if (p?.renglones.length) {
      const salientes = planRepararCarrito({ renglones: p.renglones, total: p.total, totalConEnvio: p.envio?.totalConEnvio ?? null, envioGratis: p.envio?.costo === 0, lugar: p.envio?.lugar ?? null });
      const texto = salientes[0].tipo === "botones" ? salientes[0].cuerpo : "";
      return { salientes, respuesta: { texto }, derivar: false, conIA: false };
    }
  }
  // 1/1: «¿cuánto tarda?» de quien todavía no compró es una pregunta de antes de comprar: le salía «Perdón por la espera, ya
  // le aviso al cadete». Si no tiene pedido y el bot sabe contestarla, la contesta más abajo.
  const preguntaAntesDeComprar = !c.pedidoGuardado?.startsWith("orden:") && etapaDeVenta(c.historial).tipo !== "sin-ciudad" && respuestaSinIA({ texto: c.texto, historial: c.historial, pesos }) !== null;
  if (!c.toque && c.canal === "whatsapp" && esperaElPedido(c.texto) && !preguntaAntesDeComprar) {
    const pn = primerNombre(c.nombre);
    // 23/12 (Mariela, AS-00379): le salió tres veces «Ya le aviso al cadete» en dos horas y nadie le escribió. La segunda
    // vez no se repite la promesa: pasa a una persona con aviso urgente.
    if (yaLeDijimos(c.historial, "Ya le aviso al cadete")) {
      if (c.telefono) await avisarSantiago("URGENTE: cliente sigue esperando el pedido", `${c.nombre ?? c.telefono ?? ""} (${c.telefono ?? ""}) volvió a escribir: «${c.texto.slice(0, 160)}». Ya le dijimos que le avisábamos al cadete: escribile vos ahora.`).catch(() => null);
      return { salientes: [], respuesta: { texto: "" }, derivar: true, conIA: false };
    }
    const texto = `¡Perdón por la espera${pn ? `, ${pn}` : ""}! Ya le aviso al cadete y te escribimos enseguida por acá 🙏`;
    if (c.telefono) await avisarSantiago("Cliente esperando el pedido", `${c.nombre ?? c.telefono ?? ""} (${c.telefono ?? ""}) escribió: «${c.texto.slice(0, 160)}». Escribile o avisale cuánto falta.`).catch(() => null);
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: false, conIA: false };
  }
  // 19/11 (Móni): «Dale», «Si dale», «Bueno dale» después de un mensaje nuestro que no pregunta nada: no se contesta.
  const ultimoNuestroAcuse = [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
  if (!c.toque && c.historial.length && [...rafaga, c.texto].every((t) => soloAcuse(t)) && !ultimoNuestroAcuse.includes("?") && !/\bOPCIONES:|\[Botones/.test(ultimoNuestroAcuse)) {
    return { salientes: [], respuesta: { texto: "" }, derivar: false, conIA: false };
  }
  if (!c.toque && c.historial.length && todoGracias) {
    // Si ya le dijimos «de nada» y vuelve a agradecer (o reacciona), no se contesta otra vez lo mismo.
    const ultimoNuestro = [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
    const salientes = /^¡De nada/.test(ultimoNuestro) ? [] : planDeNada(c.nombre);
    return { salientes, respuesta: { texto: salientes[0] ? textoParaPanel(salientes[0]) : "" }, derivar: false, conIA: false };
  }
  if (!c.toque && !preguntaAbierta && postergaCompra(c.texto)) {
    // La zona del cliente, si ya la dijo (la última que nombró) o si ya le cotizamos el envío.
    const dichos = [...c.historial.filter((h) => h.de === "yo").map((h) => h.texto), c.texto].reverse();
    const lugarDicho = dichos.map((t) => zonaDeLugar(t, null)).find((z) => z !== null) ?? null;
    const lugarCotizado = lugarDelHistorial(c.historial);
    const zonaVista = (lugarDicho ?? (lugarCotizado ? zonaDeLugar(lugarCotizado, null) : null))?.tipo ?? null;
    // 7/12 (Osmar, Alta Gracia por correo): si lo último que le cotizamos fue por correo, es correo; y si nombró un lugar
    // fuera de la zona, nunca «En Carlos Paz y la zona… lo pagás cuando te llega».
    const zona = ultimoEnvioFuePorCorreo(c.historial) ? "correo" : cotizamosViajeCordoba(c.historial) ? "capital" : zonaVista === "propia" && clienteNombraFueraDeZona(c.historial, c.texto) ? null : zonaVista;
    const salientes = planSinApuro(c.nombre, urlSitio(), zona);
    return { salientes, respuesta: { texto: textoParaPanel(salientes[0]) }, derivar: false, conIA: false };
  }
  // 22/11 (Selva): tocó «Ver el carrito» y la IA le preguntó «¿qué es lo que lo hace pensarlo?». Se le manda el link.
  if (/^\s*ver (el |mi )?(carrito|pedido)\s*[.!]?\s*$/i.test(c.texto) && c.pedidoGuardado && !c.pedidoGuardado.startsWith("orden:")) {
    const salientes = await planCobroLink(c.pedidoGuardado);
    return { salientes, respuesta: { texto: textoParaPanel(salientes[0]) }, derivar: false, conIA: false };
  }
  // «Ver los productos»: se muestran, sin preguntar ni gastar el modelo. Primero los que vendemos, después por precio.
  if (quiereVer(c.texto) && !BUSCA_UN_TIPO.test(c.texto) && !(preguntaCorta(c.texto) && productoPendiente(c.historial, c.texto))) {
    const cfgArg = await leerConfig();
    const combos = ordenarParaVer((await combosTienda({ activo: true, tipo: "COMBO" })).filter((x) => x.disponible))
      .map((x) => ({ slug: x.slug, nombre: x.nombre, precio: pesos(precioEnChat(x.slug, x.precio)), argumento: argumentoCombo(x, cfgArg.descuentoTransferenciaPct, pesos).corto }));
    if (combos.length) return { salientes: planVer(combos, `${urlSitio()}/combos`), respuesta: { texto: "" }, derivar: false, conIA: false };
  }

  // «¿Qué trae?» de un combo: la lista completa, fija, sin gastar el modelo.
  if (c.toque?.tipo === "trae") {
    const combo = (await combosTienda({ slug: c.toque.slug, tipo: "COMBO" }))[0];
    if (combo?.disponible) {
      const salientes = planTrae({
        slug: combo.slug,
        nombre: combo.nombre,
        precio: pesos(Math.round(combo.precio)),
        argumento: argumentoCombo(combo, (await leerConfig()).descuentoTransferenciaPct, pesos).transferencia ?? "",
        renglones: combo.items.map(({ producto, cantidad }) => renglonCombo(producto, cantidad)),
      });
      return { salientes, respuesta: { texto: "" }, derivar: false, conIA: false };
    }
  }

  // Lo que prometió el anuncio, quién es y qué tocó van pegados al mensaje y no a las
  // instrucciones, para no romper el caché del prompt.
  const textoAnuncio = c.anuncio ? [c.anuncio.titulo, c.anuncio.texto].filter(Boolean).join(" — ").slice(0, 300) : "";
  // 18/12: el Trío de Mixes (prueba, trio-mixes.ts). Si el anuncio o el cliente lo piden y se vende (activo y con los
  // tres mixes), es ESE combo; si no, se dice que vuelve en unos días y se ofrece el Trío de dátiles.
  const pideMixes = anuncioDeMixes(textoAnuncio) || pideTrioDeMixes(c.texto) || c.historial.slice(-6).some((h) => pideTrioDeMixes(h.texto));
  const mixes = pideMixes ? await estadoTrioMixes().catch(() => null) : null;
  const mixesSeVende = mixes ? trioMixesSeVende(mixes.estado) : false;
  const datiles5 = anuncioDatiles5kg(textoAnuncio);
  const combo = mixes && mixesSeVende ? mixes.combo : textoAnuncio && !anuncioDeMixes(textoAnuncio) && !datiles5 ? await comboDelAnuncio(textoAnuncio) : null;
  const agotado = textoAnuncio && !combo && !pideMixes && !datiles5 ? await comboDelAnuncioAgotado(textoAnuncio).catch(() => null) : null;
  // 6/12 (calidad: GASPAR «En cordoba» recibió el Kit; Graciela «De dónde son» recibió «Así llega tu pedido»): los
  // anuncios «3 kilos por $24.000» no nombran el combo, comboDelAnuncio no lo encontraba y ni el vendedor ni la foto
  // sabían que era el Trío. Ahora ese anuncio es el Trío para las instrucciones y para la foto de la primera respuesta.
  const trioDelAnuncio = !combo && !agotado && !datiles5 && ((textoAnuncio && anuncioDelTrio(textoAnuncio)) || (pideMixes && !mixesSeVende))
    ? ((await combosTienda({ slug: TRIO_SLUG, tipo: "COMBO" }).catch(() => [])).find((d) => d.disponible) ?? null)
    : null;
  const cordoba351 = !!c.telefono?.startsWith("549351") && !c.historial.some((h) => h.de === "yo") && !zonaDeLugar(c.texto, null);
  const mixesTxt = mixes ? instruccionTrioMixes({ estado: mixes.estado, cordoba351, precioTrio: trioDelAnuncio ? precioEnChat(trioDelAnuncio.slug, trioDelAnuncio.precio) : undefined }) : "";
  const anuncio = mixes && !textoAnuncio
    ? `<trio_de_mixes>${mixesTxt.trim()}</trio_de_mixes>\n\n`
    : mixes
    ? `<anuncio>Tocó un anuncio que decía: ${textoAnuncio}.${mixesTxt} Si su mensaje es una pregunta (dirección, envío, pago, un producto), contestala PRIMERO en una frase y recién después ofrecé lo del anuncio.</anuncio>\n\n`
    : textoAnuncio
    ? `<anuncio>Tocó un anuncio que decía: ${textoAnuncio}.${
        datiles5
          ? instruccionDatiles5kg(!!c.telefono?.startsWith("549351") && !c.historial.some((h) => h.de === "yo") && !zonaDeLugar(c.texto, null))
          : combo
          ? ` Es el combo slug ${combo.slug} «${combo.nombre}», hoy a ${pesos(Math.round(combo.precio))} (lista ${pesos(Math.round(combo.precioLista))}), trae: ${combo.items.map((i) => `${i.cantidad} x ${i.producto.producto} ${i.producto.presentacion}`).join(", ")}.`
          : agotado
            ? ` El combo del anuncio («${agotado.agotado.nombre}») HOY NO HAY. No le preguntes para qué lo buscaba: en ESE MISMO mensaje decí en media frase que ese hoy no está y ofrecé el combo slug ${agotado.reemplazo.slug} «${agotado.reemplazo.nombre}», lo más parecido que hay hoy, a ${pesos(Math.round(agotado.reemplazo.precio))}, que trae: ${agotado.reemplazo.items.map((i) => `${i.cantidad} x ${i.producto.producto} ${i.producto.presentacion}`).join(", ")}. Cerrá ofreciendo dejárselo listo. No prometas cuándo vuelve el otro.`
            : trioDelAnuncio
              ? ` Es el anuncio del Trío: combo slug ${TRIO_SLUG} «${trioDelAnuncio.nombre}», a $29.900. Ofrecé ESE combo (no el Kit Regalo ni otro).`
              : ""
      } Si su mensaje es una pregunta (dirección, envío, pago, un producto), contestala PRIMERO en una frase y recién después ofrecé lo del anuncio. Si no pregunta nada concreto, arrancá por el anuncio: qué trae y por qué conviene, y ofrecé dejárselo listo.${
        // 13/12 (campaña en Córdoba): el número es de Córdoba (351) y todavía no dijo de dónde es. 15/12: si en el primer
        // mensaje ya dijo su ciudad, se le contesta para esa ciudad (no el precio de Capital). Se le da el precio a la
        // puerta de entrada, como en el anuncio que más vendió («3 kilos a tu casa: $34.900»), sin dar por hecho dónde vive.
        trioDelAnuncio && c.telefono?.startsWith("549351") && !c.historial.some((h) => h.de === "yo") && !zonaDeLugar(c.texto, null)
          ? ` Su número es de Córdoba (351): en ESTE mensaje decí el precio a la puerta, «$34.900 con envío a tu casa en Córdoba, ${detalleEnvioCordoba("Córdoba Capital").replace(/^Envío a Córdoba Capital \$10\.900\. Te lo llevamos /, "te lo llevamos ").replace(/ y lo pagás cuando te llega\.$/, "")}, y lo pagás cuando te llega», y preguntá si es para Córdoba Capital con OPCIONES: Córdoba Capital | Otra ciudad. No des por hecho que vive en Capital.`
          : ""
      }</anuncio>\n\n`
    : "";
  // 20/11 (Damián): escribió «Perito moreno 751 fantacio ... soy damian» y el bot le preguntó «¿A nombre de quién
  // lo dejo?». Si en la charla dijo «soy X», ese es su nombre.
  const dijoSoy = [...c.historial.filter((h) => h.de !== "acopio").map((h) => h.texto), c.texto]
    .map((t) => /(?:^|[\s.,!])soy (?:la |el )?([a-záéíóúñ]{3,15})\b/i.exec(t)?.[1])
    .filter((n): n is string => !!n && !/^(de|del|nuevo|nueva|cliente|yo|vecino|vecina|celiac[oa]|vegan[oa]|vegetarian[oa]|diabetic[oa]|mam[aá]|pap[aá]|profe|docente|maestr[oa]|jubilad[oa]|nutricionista|due[ñn][oa]|el|la|una?|muy|re|tu|su)$/i.test(n))
    .pop();
  if (dijoSoy && !primerNombre(c.nombre)) c = { ...c, nombre: dijoSoy.charAt(0).toUpperCase() + dijoSoy.slice(1).toLowerCase() };
  const cliente = c.nombre ? `<cliente>${primerNombre(c.nombre) ? `Se llama ${primerNombre(c.nombre)}` : `Su perfil de WhatsApp dice «${c.nombre.slice(0, 40)}», que puede ser un apodo o un alias: NO lo llames por ningún nombre hasta que te diga cómo se llama (al cerrar el pedido, preguntá «¿A nombre de quién lo dejo?»)`}${c.historial.length ? " (ya lo saludaste: no lo saludes de nuevo)" : ""}.</cliente>\n` : "";
  const eligio =
    c.toque?.tipo === "quiero"
      ? `<eligio>Tocó «Lo quiero» en el ${c.toque.clase} ${c.toque.clase === "combo" ? "slug" : "codigo"} ${c.toque.id}. Agregalo YA con agregar_al_pedido (junto con lo que ya había elegido antes) y en una frase ofrecé sumar algo chico o dejarlo listo para pagar.</eligio>\n`
      : "";
  // Venta ya cerrada: lo que mande ahora (dirección, horario) va al pedido.
  const ordenId = c.pedidoGuardado?.startsWith("orden:") ? Number(c.pedidoGuardado.slice(6)) || undefined : undefined;
  // Lo que lleva el pedido guardado: con eso el envío de la zona se cotiza con el subtotal real, no con 0.
  const subtotalPedido = c.pedidoGuardado && !ordenId ? (await cotizarCarrito(lineasDeCamino(c.pedidoGuardado)).catch(() => null))?.subtotal : undefined;
  // En qué anda el pedido: si ya salió o ya lo recibió, no se le habla de agendar ni de «te avisamos cuando salga».
  const orden = ordenId ? await prisma.order.findUnique({ where: { id: ordenId }, select: { estado: true, nombre: true, calle: true, ciudad: true, notas: true, medioPago: true } }).catch(() => null) : null;
  const estadoOrden = orden?.estado ?? null;
  // Lo que ya nos dio: no se le vuelve a pedir (a Nancy se le pidió el nombre dos veces el 26/10).
  const tieneCalle = Boolean(orden?.calle && orden.calle.trim().length > 4 && !/a confirmar/i.test(orden.calle));
  const horario = orden?.notas?.match(/Horario:\s*([^·]+)/i)?.[1]?.trim();
  let yaTenemos = orden
    ? ` Datos que YA tenemos: nombre ${orden.nombre}${tieneCalle ? `, dirección ${orden.calle}, ${orden.ciudad}` : ", FALTA la dirección"}${horario ? `, horario ${horario}` : ""}. No vuelvas a pedir lo que ya está; si falta algo, pedí solo eso y una sola vez.${notaPlazoEntrega(estadoOrden, orden.ciudad, orden.medioPago)}`
    : "";
  const eventosComprobante = ordenId && estadoOrden && !["ENTREGADO", "CANCELADO"].includes(estadoOrden) ? await prisma.orderEvent.findMany({ where: { orderId: ordenId }, select: { nota: true } }).catch(() => []) : [];
  // 21/11 (Miguel, AS-00139): ya había pagado y el bot le decía «lo pagás al recibirlo». Comprobante en el pedido,
  // en la charla o «ya pagué» del cliente: pagó, y eso manda sobre el medio de pago guardado.
  const yaPagoOComprobante =
    yaMandoComprobante(eventosComprobante.map((x) => x.nota)) ||
    charlaTieneComprobante(c.historial) ||
    clienteDiceQuePago([c.texto, ...c.historial.filter((h) => h.de !== "acopio").map((h) => h.texto)]);
  if (orden && yaPagoOComprobante && estadoOrden !== "PENDIENTE_PAGO" && estadoOrden !== "ENTREGADO") {
    yaTenemos = yaTenemos.replace(notaPlazoEntrega(estadoOrden, orden.ciudad, orden.medioPago), notaPlazoEntrega(estadoOrden, orden.ciudad, "TRANSFERENCIA"));
    yaTenemos += " YA PAGÓ POR TRANSFERENCIA (mandó el comprobante): NUNCA le digas que lo paga al recibir ni le hables de pagos, montos o transferencias. Si dice «ya pagué», agradecé corto y confirmá solo la entrega.";
  }
  let enQueAnda =
    estadoOrden === "ENTREGADO" || estadoOrden === "ENVIADO"
      ? notaPedidoQueSalio(estadoOrden)
      : estadoOrden === "CANCELADO"
        ? " Ese pedido se canceló."
        : estadoOrden === "PENDIENTE_PAGO"
          ? notaPedidoSinPagar(
              orden?.medioPago,
              yaPagoOComprobante,
            )
          : "";
  // 17/11: Myriam dijo «Lo recibí ayer» y el bot le contestó que su pedido iba en el reparto de hoy. Lo que dice ella manda.
  const RECIBIO = /\b(lo|la|los|las)? ?(recib[ií]|tengo)\b|ya (me )?(lleg[oó]|lo tengo|est[aá] ac[aá])|me lleg[oó]|lleg[oó] (todo|bien|perfecto)/i;
  const diceQueLoRecibio = [c.texto, ...c.historial.filter((h) => h.de !== "acopio").slice(-3).map((h) => h.texto)].some((t) => RECIBIO.test(t) && !/no (lo |me )?(recib|lleg)/i.test(t));
  const yaLoTiene = diceQueLoRecibio && estadoOrden !== "ENTREGADO" ? " Ella/él acaba de decir que YA LO RECIBIÓ: creele. No digas que está en el reparto, que sale hoy ni mañana. Agradecé corto y nada más." : "";
  // 18/11 (Darío): el equipo le dijo «va hoy, antes de las 17» y el bot, por la regla de las 15 h, le contestó tres
  // veces «mañana jueves» mientras el cadete lo llamaba en camino. Lo que escribió una persona del equipo en las
  // últimas 8 h manda sobre el día y el horario: el bot no lo contradice.
  const dichoPorElEquipo = c.telefono
    ? await prisma.whatsappMensaje
        .findFirst({ where: { telefono: c.telefono, de: "persona", fecha: { gte: new Date(Date.now() - 8 * 3600_000) } }, orderBy: { fecha: "desc" }, select: { texto: true } })
        .catch(() => null)
    : null;
  // 19/11 (Rodri): «persona» también lo registran los agentes con la clave compartida: entra como dato, sin
  // etiquetas ni datos de cobro (dicho-equipo.ts).
  const loQueDijoElEquipo = avisoDelEquipo(dichoPorElEquipo?.texto);
  // 19/11 (Sandra): el equipo dijo «el cadete va para allá» y el bot, por la regla del pago, le contestó «si lo
  // pagás ahora, te lo llevamos mañana». Si el equipo ya lo mandó, no se habla de pago, días ni reparto.
  if (equipoDijoQueVa(dichoPorElEquipo?.texto) && estadoOrden !== "ENTREGADO" && estadoOrden !== "CANCELADO") {
    // 5/12 (Estela AS-200, 12:48): «va hoy» no es «va en camino» antes de la hora de salida.
    const local = new Date(Date.now() - 3 * 3_600_000);
    enQueAnda = notaEquipoDijoQueVa(dichoPorElEquipo?.texto, estadoOrden, local.getUTCHours() + local.getUTCMinutes() / 60, horaSalidaPactada(orden?.notas));
    yaTenemos = yaTenemos.replace(/ Si pregunta cuándo se lo llevan[\s\S]*$/, "");
  }
  const cerrado = ordenId
    ? `<pedido_cerrado>Hoy es ${hoyEnArgentina()}. Ya cerró la compra (pedido ${numeroPedido(ordenId)}).${enQueAnda}${yaLoTiene}${loQueDijoElEquipo}${yaTenemos} Si te pasa nombre, dirección, referencia u horario, guardalos con datos_de_entrega. No le vuelvas a ofrecer productos salvo que los pida.</pedido_cerrado>\n`
    : "";
  // El carrito de la web llega armado: se carga exacto, sin IA y sin ofrecer otra cosa.
  const web = esPedidoWeb(c.texto) && !ordenId ? await armarPedidoWeb(c.texto, Boolean(c.historial.some((h) => h.de === "acopio"))) : null;
  // Experimento B (1-7/11): al «Quiero precios de frutos secos por kilo» del anuncio, la lista y la zona, sin IA.
  // Lo mismo al botón «Sí, pasame precios» de la reactivación, que promete esos precios.
  const primeraLista =
    !web && !ordenId && c.canal === "whatsapp" && (esPrimerPedidoDePrecios({ texto: c.texto, historial: c.historial, deAnuncio: Boolean(textoAnuncio), negocio: c.negocio }) || esToqueReactivacion({ texto: c.texto, historial: c.historial, negocio: c.negocio }))
      ? textoPrimeraListaPorKilo(await catalogo(), primerNombre(c.nombre), pesos)
      : null;
  // 21/11 (Santiago: «hacemos hincapié en las promociones semanales, ahí es el foco donde quiero que más se venda»).
  const promo = c.canal === "whatsapp" ? await leerPromo().catch(() => null) : null;
  const promoYaDicha = c.historial.some((h) => h.de === "acopio" && /promo de la semana/i.test(h.texto));
  const promoTxt =
    promo && promoVigente(promo) && !promoYaDicha
      ? `<promo_semana>PROMO DE LA SEMANA (el foco de ventas, hasta ${promo.hasta}): ${promo.titulo}. ${promo.contexto} Nombrala UNA vez en esta charla, con las palabras «promo de la semana», cuando venga al caso: al pasar precios, si pregunta qué hay o qué conviene,. Al confirmar el pedido NO la ofrezcas como agregado: ahí va el agregado barato de la regla UN AGREGADO AL CERRAR (2/12: la promo cara como agregado tuvo 0 de 5). Sin insistir: si no le interesa, no se vuelve a nombrar.</promo_semana>\n`
      : "";
  // 26/11 (Laura, P1): sin dátiles, el Trío no se promete con día (ver trio-sin-stock.ts).
  const trioSinStock = !web && hablaDelTrio([c.texto, textoAnuncio, ...c.historial.slice(-6).map((h) => h.texto)])
    ? await combosTienda({ slug: TRIO_SLUG }).then((x) => (x[0] && !x[0].disponible ? x[0] : null)).catch(() => null)
    : null;
  const stockTxt = trioSinStock ? `<stock>${instruccionTrioSinStock(pesos(Math.round(trioSinStock.precio)))}</stock>\n` : "";
  // 29/11 (Santiago): en ciertos barrios de Córdoba no se va a cobrar a la puerta: ahí se pide la transferencia antes.
  const barrioAntes = barrioPagoAntes([c.texto, ...c.historial.filter((h) => h.de === "yo").slice(-8).map((h) => h.texto)].join(" \n "));
  const cobroTxt = barrioAntes
    ? `<cobro>En ${barrioAntes} el pedido se paga ANTES por transferencia (no se cobra en la puerta). Decilo amable y sin explicar el motivo: «para tu zona lo coordinamos con el pago por transferencia antes del viaje», con el envío de $10.900, y pasale alias y monto. No ofrezcas pagar al recibir.</cobro>\n`
    : "";
  // 14/12: la respuesta del vendedor, del largo de lo que escribió la persona (espejo.ts). No a negocios ni a una lista pedida.
  const espejar = c.canal === "whatsapp" && !c.negocio && !listaDeProductos(c.texto).length && !pidePreciosPorKilo(c.texto);
  // 18/12 (revisión): del anuncio de mixes con el combo que hoy no se vende, el modelo ofrecía el Trío sin decir que el
  // de mixes vuelve en unos días. La primera vez va la respuesta fija; después sigue el vendedor con la instrucción.
  if (mixes && !mixesSeVende && !c.negocio && !c.historial.some((h) => h.de === "acopio" && /tr[ií]o de mixes/i.test(h.texto))) {
    const texto = textoTrioMixes({ estado: mixes.estado, zona: null, nombre: primerNombre(c.nombre) || null, precioTrio: trioDelAnuncio ? precioEnChat(trioDelAnuncio.slug, trioDelAnuncio.precio) : undefined });
    return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: false, conIA: false };
  }
  const crudo = web ?? (primeraLista ? { texto: primeraLista, opciones: OPCIONES_ZONA_PRIMERA_LISTA } : null) ?? (vendedorActivo() ? await responderComoVendedor(`${c.negocio}${cliente}${notaSaldoPendiente(c.telefono)}${anuncio}${stockTxt}${cobroTxt}${cerrado}${promoTxt}${eligio}${c.nota ? `${c.nota}\n` : ""}${noEntiendeAhora ? `${NOTA_NO_ENTIENDE}\n` : ""}${c.texto}`, c.historial, null, "whatsapp", { ordenId, subtotalPedido }).then((x) => (x && espejar ? { ...x, texto: espejarLargo(x.texto, dichoPorElCliente(c.texto)) } : x)) : null);
  // Con calle y número ya dados (o un «Envío a X:» ya cotizado) no se repregunta la ciudad (Carlos Taborda, Martha Penfold, 12/11).
  const r = crudo ? sinRepreguntarCiudad(crudo, c.historial, c.texto) : null;

  let respuesta: Respuesta;
  if (r) respuesta = r;
  else if (c.canal === "whatsapp") {
    // Sin IA (29/10: se acabó el saldo y el bot contestó «Contame qué estás buscando» a todos, también al
    // hotel que tocó «Sí, pasame precios»). Nunca más el saludo genérico: el cliente recibe un mensaje de
    // espera útil y la charla pasa a Santiago («Te esperan»), que ya recibió la alerta de IA caída.
    // Un «Más adelante» / «No, gracias» no espera a nadie: se cierra amable y no pasa a Santiago.
    if (!c.negocio && noPorAhora(c.texto)) {
      const yaCerro = c.historial.slice(-2).some((h) => h.de === "acopio" && h.texto === CIERRE_NO_POR_AHORA);
      return {
        salientes: yaCerro ? [] : [{ tipo: "texto" as const, texto: CIERRE_NO_POR_AHORA }],
        respuesta: { texto: yaCerro ? "" : CIERRE_NO_POR_AHORA },
        derivar: false,
        conIA: false,
        sinIA: true,
      };
    }
    // 28/12 (Yris): un 👍 recibió «En un rato te escribimos con los precios». Una reacción, un sticker o un emoji suelto
    // no pide nada: no se contesta ni pasa a nadie.
    if (/^\s*\[(reacci[oó]n|sticker)[^\]]*\]\s*$/i.test(c.texto) || (c.texto.trim().length <= 12 && !/[\p{L}\p{N}]/u.test(c.texto))) {
      return { salientes: [], respuesta: { texto: "" }, derivar: false, conIA: false, sinIA: true };
    }
    // 29/12: las preguntas de antes de comprar (pago, cuándo llega, es caro, 2 Tríos, alergia), fijas y sin IA.
    if (!c.negocio && !c.toque) {
      // 1/1/2027: «¿Me mandás foto?» quedaba en «Ya te contesto». Va la del Trío, que es lo que se está hablando.
      if (/\b(fotos?|imagen(es)?|videos?)\b/i.test(c.texto) && !/\bd[aá]tile?s?\b.*\bcomo\b/i.test(c.texto) && !/^\s*\[/.test(c.texto) && !/\b(mand[eé]|envi[eé]|te (paso|mando))\b/i.test(c.texto) && c.texto.length < 90 && c.historial.slice(-8).some((h) => h.de === "acopio" && /\bTr[ií]o\b/.test(h.texto))) {
        const foto = fotoComboSinIA({ slug: "trio-de-frutos-secos", nombre: "Trío de frutos secos", precioTexto: pesos(PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0), historial: [] });
        if (foto) {
          const et = etapaDeVenta(c.historial).tipo;
          const texto = `Así es el Trío: los 3 kilos, cada producto en su bolsa. ${et === "local" ? SIGUE_DIRECCION : et === "afuera" ? "¿Te lo preparo?" : "¿De qué ciudad sos?"}`;
          const imagen: Saliente = { tipo: "imagen" as const, url: `${urlSitio()}${foto.url}`, pie: foto.pie };
          return { salientes: [imagen, et === "sin-ciudad" ? { tipo: "botones" as const, cuerpo: texto, botones: BOTONES_ZONA_SIN_IA } : { tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
        }
      }
      const f = respuestaSinIA({ texto: c.texto, historial: c.historial, pesos });
      if (f && !c.historial.slice(-4).some((h) => h.de === "acopio" && h.texto.startsWith(f.texto))) {
        const botonesF = f.botones?.length ? f.botones : f.texto.endsWith("¿De qué ciudad sos?") ? BOTONES_ZONA_SIN_IA : null; // 1/1: la ciudad, a un toque
        const salientes: Saliente[] = [botonesF ? { tipo: "botones" as const, cuerpo: f.texto, botones: botonesF } : { tipo: "texto" as const, texto: f.texto }];
        return { salientes, respuesta: { texto: f.texto }, derivar: true, conIA: false, sinIA: true };
      }
    }
    // 29/12 (Río Cuarto): «Ok muchas gracias» recibió «En un rato te escribimos». Un gracias suelto no pide nada.
    if (!c.negocio && graciasSuelto(c.texto)) return { salientes: [], respuesta: { texto: "" }, derivar: false, conIA: false, sinIA: true };
    // «Quiero precios de frutos secos por kilo» (el anuncio): la lista de hoy y la Despensa, sin esperar a nadie.
    // La charla igual pasa a Santiago para el cierre.
    if (!c.negocio && pidePreciosPorKilo(c.texto) && !c.historial.slice(-4).some((h) => h.de === "acopio" && h.texto.includes(MARCA_PRECIOS_POR_KILO))) {
      const [productos, despensas, cfg] = await Promise.all([catalogo(), combosTienda({ slug: "despensa-4-kilos" }), leerConfig()]);
      const despensa = despensas.find((d) => d.disponible) ?? null;
      const lista = textoPreciosPorKilo(productos, despensa, cfg.descuentoTransferenciaPct, pesos, transferenciaAlCien);
      if (lista) {
        return { salientes: [{ tipo: "texto" as const, texto: lista }], respuesta: { texto: lista }, derivar: true, conIA: false, sinIA: true };
      }
    }
    // «¿Qué trae el Trío?» (Rocío 20/11): la composición, sin esperar a nadie. La charla igual pasa a Santiago.
    if (!c.negocio && preguntaQueTraeElCombo(c.texto, c.historial)) {
      const elegido = combo ?? (await combosTienda({ slug: "trio-de-frutos-secos" })).find((d) => d.disponible) ?? null;
      const texto = elegido ? textoQueTraeSinIA({ combo: elegido, nombre: primerNombre(c.nombre) || null, pesos }) : null;
      if (texto && !c.historial.slice(-4).some((h) => h.de === "acopio" && h.texto === texto)) {
        return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
      }
    }
    // 18/12: el Trío de Mixes con precio por zona (o «vuelve en unos días» y el Trío), sin esperar a nadie.
    if (!c.negocio && mixes) {
      const dijo = [c.texto, ...c.historial.filter((h) => h.de === "yo").slice(-6).map((h) => h.texto)].join(" \n ");
      const z = zonaDeLugar(dijo, null);
      const cfgM = z?.tipo === "propia" ? await leerConfig() : null;
      const texto = textoTrioMixes({
        estado: mixes.estado,
        zona: z?.tipo === "capital" ? "capital" : z?.tipo === "propia" ? "propia" : z ? "otra" : null,
        envio: z?.tipo === "capital" ? ENVIO_CORDOBA_AL_RECIBIR : cfgM ? envioPropioPara(cfgM, 29000) : null,
        nombre: primerNombre(c.nombre) || null,
        precioTrio: trioDelAnuncio ? precioEnChat(trioDelAnuncio.slug, trioDelAnuncio.precio) : undefined,
      });
      if (!c.historial.slice(-4).some((h) => h.de === "acopio" && h.texto === texto)) {
        return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
      }
    }
    // 28/12 (Fany): «El kilo de nuez cuánto está» → el precio de la lista, sin esperar a nadie. Lo que no está en la lista no se inventa.
    // Va antes del Trío: quien llega por el anuncio y pregunta por otro producto recibe ese precio, no el Trío.
    if (!c.negocio && !nombraElTrio(c.texto)) {
      const dichoP = pideProductoSuelto(c.texto) ?? c.texto;
      const texto = preguntaDelTrio(c.texto) ? null : textoPrecioProductoSinIA({ texto: dichoP, historial: c.historial, productos: await catalogo(), pesos });
      const recientes = c.historial.slice(-4).filter((h) => h.de === "acopio").map((h) => h.texto);
      if (texto && !recientes.includes(texto)) {
        // 1/1: el precio en texto no llevaba a ningún lado («1 kilo» y la dirección quedaban sin respuesta). Con la ficha y sus
        // botones el cliente arma el pedido solo: suma, pasa la dirección y queda hecho.
        const filas = c.canal === "whatsapp" && !niegaProducto(c.texto) ? await productosTienda({ take: 800 }).catch(() => []) : [];
        const buscado = productoPreguntado(dichoP, c.historial);
        const vistos = new Set<string>();
        const nombrados = (buscado ? productosQueCoinciden(buscado, filas) : []).filter(vendibleEnSuper).filter((x) => !vistos.has(x.producto) && Boolean(vistos.add(x.producto))).slice(0, 10);
        const fichas = nombrados.length === 1 ? planPresentaciones(nombrados[0], ((o) => (o.length ? o : [nombrados[0]]))(presentacionesDe(nombrados[0], filas))) : nombrados.length > 1 ? planCualDeEstos(nombrados) : null;
        return { salientes: fichas ?? [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
      }
    }
    // El Trío (o el combo del anuncio) con precio y link, sin esperar a nadie (14/11). La charla igual pasa a Santiago.
    if (!c.negocio && !anuncioDatiles5kg(textoAnuncio) && (combo || nombraElTrio(c.texto) || anuncioDelTrio(textoAnuncio))) {
      const elegido = combo ?? (await combosTienda({ slug: "trio-de-frutos-secos" })).find((d) => d.disponible) ?? null;
      if (elegido && !c.historial.some((h) => h.de === "acopio" && (h.texto.includes(`c-${elegido.slug}*`) || h.texto.includes(MARCA_COMBO_SIN_IA)))) {
        const cfg = await leerConfig();
        const pct = pctTransferenciaCombo(elegido.slug, cfg.descuentoTransferenciaPct);
        const texto = textoComboSinIA({
          combo: elegido,
          conTransferencia: pct > 0 ? Math.floor((elegido.precio * (1 - pct / 100)) / 100) * 100 : null,
          nombre: primerNombre(c.nombre) || null,
          sinCargoDesde: cfg.compraMinimaPropia,
          envioZona: envioPropioPara(cfg, elegido.precio) || undefined,
          sitio: urlSitio(),
          pesos,
          texto: c.texto,
        });
        if (texto) {
          const foto = fotoComboSinIA({ slug: elegido.slug, nombre: elegido.nombre, precioTexto: pesos(precioEnChat(elegido.slug, elegido.precio)), historial: c.historial });
          // 1/1/2027: «Soy de Rosario, ¿hacen envío?» en el primer mensaje: ya dijo la ciudad. La foto con lo que trae y la
          // respuesta para su ciudad, sin volver a preguntarla.
          const cfgC = cfg;
          const enSuCiudad = (texto: string) => textoCiudadSinIA({ texto, historial: [{ de: "acopio", texto: "Trío. ¿De qué ciudad sos?" }], nombre: null, envioPropia: (lugar) => envioPropiaSinIA(cfgC, lugar, PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0), pesos });
          const deSuCiudad = elegido.slug === "trio-de-frutos-secos" ? ciudadDelPrimerMensaje(c.texto, enSuCiudad) : null;
          if (deSuCiudad && !/^Al resto del país/.test(deSuCiudad)) {
            const trae = texto.split("\n")[0];
            const primero: Saliente = foto ? { tipo: "imagen" as const, url: `${urlSitio()}${foto.url}`, pie: trae } : { tipo: "texto" as const, texto: trae };
            return { salientes: [primero, { tipo: "texto" as const, texto: deSuCiudad }], respuesta: { texto: deSuCiudad }, derivar: true, conIA: false, sinIA: true };
          }
          // Y si preguntó algo («¿aceptan tarjeta?», «¿es con carozo?»), primero eso, en el mismo mensaje.
          const antes = respuestaPrimera(c.texto, pesos);
          const cuerpoOferta = antes ? texto.replace(/^([^\n]*)\n/, (_, l1: string) => `${l1}\n${antes}\n`) : texto;
          // 28/12: un solo mensaje: la foto arriba, el texto y los tres botones de zona. Sin link.
          const salientes: Saliente[] = [{ tipo: "botones" as const, cuerpo: cuerpoOferta, botones: BOTONES_ZONA_SIN_IA, ...(foto ? { imagen: `${urlSitio()}${foto.url}` } : {}) }];
          return { salientes, respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
        }
      }
    }
    // 28/12: «¿De qué ciudad sos?» → «Cba capital» / «Catamarca capital» ya no espera a la IA: total con envío y pedido
    // de dirección, o Vía Cargo con pago antes. Con la IA sin crédito eran 8 de cada 10 «En un rato te escribimos».
    if (!c.negocio) {
      const cfgCiudad = await leerConfig();
      const enCiudad = (texto: string, historial: Turno[]) => textoCiudadSinIA({
        texto,
        historial,
        nombre: primerNombre(c.nombre) || null,
        envioPropia: (lugar) => envioPropiaSinIA(cfgCiudad, lugar, PRECIO_CHAT_SIN_IA["trio-de-frutos-secos"] ?? 0),
        pesos,
      });
      let texto = enCiudad(c.texto, c.historial);
      // 2/1/2027 (Marta): «Bialet Massé» y «Estoy en zona» en la misma tanda: la ciudad está en el mensaje anterior.
      if (!texto) {
        const corte = c.historial.map((h) => h.de).lastIndexOf("acopio");
        for (const h of c.historial.slice(corte + 1).filter((x) => x.de === "yo" && x.texto.trim() !== c.texto.trim() && x.texto.length <= 40).reverse()) {
          texto = enCiudad(h.texto, c.historial.slice(0, corte + 1));
          if (texto) break;
        }
      }
      const recientes = c.historial.slice(-4).filter((h) => h.de === "acopio").map((h) => h.texto);
      if (texto && !recientes.includes(texto)) return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
    }
    // «¿Dónde están? Vamos a buscarlo» y «El de 22.000» después del combo, sin esperar a nadie (14/11). La charla igual pasa a Santiago.
    if (!c.negocio) {
      const recientes = c.historial.slice(-4).filter((h) => h.de === "acopio").map((h) => h.texto);
      const cfgZona = preguntaDondeEstan(c.texto) || aceptaComboOfrecido(c.texto, c.historial) ? await leerConfig() : null;
      const texto = !cfgZona
        ? null
        : preguntaDondeEstan(c.texto)
          ? textoDondeEstanSinIA({ nombre: primerNombre(c.nombre) || null, sinCargoDesde: cfgZona.compraMinimaPropia, envioZona: envioPropioPara(cfgZona, 1) || undefined, pesos, texto: c.texto, telefono: c.telefono })
          : textoPideDireccionSinIA(primerNombre(c.nombre) || null);
      if (texto && !recientes.includes(texto)) return { salientes: [{ tipo: "texto" as const, texto }], respuesta: { texto }, derivar: true, conIA: false, sinIA: true };
    }
    if (!c.negocio && (quierePedir(c.texto) || (diceQueSi(c.texto) && /¿(De qué ciudad|Dónde te lo llevamos)/.test([...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? ""))) && etapaDeVenta(c.historial).tipo === "sin-ciudad" && !c.historial.slice(-2).some((h) => h.de === "acopio" && h.texto.startsWith(PIDE_ZONA))) {
      return { salientes: [{ tipo: "botones" as const, cuerpo: PIDE_ZONA, botones: BOTONES_ZONA_SIN_IA }], respuesta: { texto: PIDE_ZONA }, derivar: true, conIA: false, sinIA: true };
    }
    if (!c.negocio && saludoSuelto(c.texto) && !c.historial.some((h) => h.de === "acopio")) {
      return { salientes: [{ tipo: "texto" as const, texto: RESPUESTA_SALUDO }], respuesta: { texto: RESPUESTA_SALUDO }, derivar: true, conIA: false, sinIA: true };
    }
    if (!c.negocio && !c.historial.slice(-4).some((h) => h.de === "acopio" && h.texto.startsWith(NO_LO_ENCONTRE)) && productoQueNoEsta(c.texto, c.historial, await catalogo())) {
      return { salientes: [{ tipo: "botones" as const, cuerpo: NO_LO_ENCONTRE, botones: [{ id: "op|Ver las góndolas", titulo: "Ver las góndolas" }] }], respuesta: { texto: NO_LO_ENCONTRE }, derivar: true, conIA: false, sinIA: true };
    }
    const yaEspera = c.historial.slice(-4).some((h) => h.de === "acopio" && ES_ESPERA_SIN_IA.test(h.texto));
    const texto = c.negocio
      ? `¡Gracias! Te dejo la lista por mayor con fotos y precios: ${urlSitio()}/mayorista\nEn un rato te escribimos para armarte el pedido.`
      : esperaSinIA(c.historial, `¡Gracias por escribirnos! En un rato te escribimos por acá con los precios. Mientras, podés ver todo en ${urlSitio()}`);
    return {
      salientes: yaEspera || (!c.negocio && asentimientoSuelto(c.texto)) ? [] : [{ tipo: "texto" as const, texto }],
      // 2/1/2027 (Olivia): «Perfecto.» recibía «Ya te contesto» aunque salientes iba vacío: el envío sin IA mira este texto.
      respuesta: { texto: yaEspera || (!c.negocio && asentimientoSuelto(c.texto)) ? "" : texto },
      derivar: true,
      conIA: false,
      sinIA: true,
    };
  } else {
    // Web sin IA: el buscador, dicho como lo diría una persona.
    const b = await buscarEnCatalogo(c.texto);
    respuesta = b.fichas?.length
      ? { ...b, texto: "¡Hola! Te paso lo que tengo de eso, tocá el que te interese y lo sumamos a tu pedido 👇", enlaces: undefined, opciones: ["Ver combos", "Hablar con alguien"] }
      : { texto: "¡Hola! Contame qué estás buscando y te paso precio al toque. Tenemos frutos secos, semillas, cereales y combos armados.", opciones: ["Frutos secos", "Ver combos"] };
  }

  // Vino del anuncio de un combo y todavía no lo eligió: la respuesta lleva la tarjeta del combo,
  // con «Lo quiero» a un toque. Sin esto, el texto lo ofrecía pero no había botón para tomarlo.
  // Solo si el texto habla del combo: si contestó precios por kilo y preguntó otra cosa, la tarjeta
  // pisaba la pregunta con botones que no tenían nada que ver.
  const nombraCombo = combo ? normalizar(respuesta.texto).includes(normalizar(combo.nombre).split(" ")[0]) : false;
  if (combo && nombraCombo && !respuesta.fichas?.length && !respuesta.acciones?.length) {
    respuesta = {
      ...respuesta,
      fichas: [{ href: `/combos/${combo.slug}`, nombre: `Combo ${combo.nombre}`, detalle: "Trae: combo", precio: pesos(Math.round(combo.precio)), foto: combo.fotoUrl }],
    };
  }

  // Pedir una persona: la primera vez contesta el cerrador con la verdad («soy el asistente; te lo armo ya o te
  // escribe alguien del equipo»). Si insiste (ya lo había pedido antes), pasa a una persona como siempre (2/12).
  const anterioresCliente = c.historial.filter((h) => h.de === "yo").map((h) => h.texto);
  const insistePersona = pidePersona(c.texto) && anterioresCliente.slice(-6).some((t) => pidePersona(t) || pideHumano(t));
  // 15/12: «quiero hablar con alguien porque no te entiendo» no se deriva la primera vez: se repara (no-entiende.ts).
  const derivar = !noEntiendeAhora && (Boolean(respuesta.derivar) || insistePersona || pideAsesorSeco(c.texto) || (pidePersona(c.texto) && c.canal !== "whatsapp"));
  if (noEntiendeAhora) {
    respuesta = { ...respuesta, fotos: undefined, fichas: undefined, opciones: respuesta.opciones?.length ? respuesta.opciones.slice(0, 3) : OPCIONES_NO_ENTIENDE };
  }
  // Botón «Armame el pedido» en los momentos justos: la primera respuesta y cuando tocó «Tengo una duda».
  if (c.canal === "whatsapp" && !derivar && !respuesta.opciones?.length && !estadoOrden && respuesta.texto) {
    const primera = !c.historial.some((h) => h.de === "acopio");
    const duda = /^\s*tengo una duda\s*$/i.test(c.texto);
    if (primera || duda) respuesta = { ...respuesta, opciones: [BOTON_CERRADOR] };
  }
  // 22/11: «Hola, quiero el Trío» → «El Trío sale $24.000: …» y nada más. Andrés, Alejandra, Sil y Verónica quedaron
  // sin una pregunta que contestar y la charla murió. Si todavía no hay pedido ni sabemos de dónde es, la respuesta
  // termina con la pregunta que lleva a la venta (salvo que el cliente solo haya agradecido o despedido).
  // 22/11 tarde: no a quien se despide o lo deja para después («por ahora no», «te aviso», «chau»: Roque, José Juan,
  // Beba, Cris), y si ya dijo de dónde es, no se le vuelve a preguntar.
  const cierraCharla = cierraLaCharla(c.texto, respuesta.texto ?? "");
  const yaDijoLugar = [...c.historial.filter((h) => h.de === "yo").map((h) => h.texto), c.texto].some((t) => zonaDeLugar(t, null) !== null || dijoDeDonde(t));
  if (!derivar && respuesta.texto && !/\?/.test(respuesta.texto) && !estadoOrden && !soloAcuse(c.texto) && !cierraCharla && c.canal === "whatsapp") {
    const sabeLugar = yaDijoLugar || Boolean(respuesta.envio) || Boolean(lugarDelHistorial([...c.historial, { de: "yo", texto: c.texto }]));
    const yaDioDireccion = [...c.historial.filter((h) => h.de === "yo").slice(-14).map((h) => h.texto), c.texto].some((t) => tieneDireccion(t));
    const hablaDelKit = /\bkit\b/i.test([respuesta.texto, ...c.historial.filter((h) => h.de === "acopio").slice(-2).map((h) => h.texto)].join(" "));
    respuesta = { ...respuesta, texto: `${respuesta.texto.trimEnd()} ${preguntaDeCierre({ sabeLugar, yaDioDireccion, hablaDelKit })}` };
  }
  // 24/11: con el pedido ya tomado (y sin entregar), la respuesta no termina con una pregunta de cortesía.
  if (!derivar && respuesta.texto && estadoOrden && !["ENTREGADO", "CANCELADO"].includes(estadoOrden) && c.canal === "whatsapp") {
    respuesta = { ...respuesta, texto: sinPreguntaDeCortesia(respuesta.texto) };
  }
  // Primera respuesta de la charla: se presenta como asistente con IA, sin cortar la venta.
  if (!derivar && respuesta.texto && !c.historial.some((h) => h.de === "acopio")) respuesta = { ...respuesta, texto: conPresentacion(respuesta.texto, c.telefono ?? c.nombre) };
  // El pedido: el que acaba de armar, o el guardado si recién ahora cotizó el envío.
  // Lo nuevo se suma a lo que ya tenía guardado (a Julieta el mix cervecero le borró el resto del pedido);
  // solo se arma de nuevo si el vendedor dijo que quitó o cambió algo.
  const previas = c.pedidoGuardado ? lineasDeCamino(c.pedidoGuardado) : [];
  let nuevas = respuesta.acciones?.length ? lineasDeAcciones(respuesta.acciones) : [];
  // 26/11 (María Ilda, AS-180: «te confirmo 2 tríos» → «Quedan 2 Tríos, $51.000» y se entregó uno): con el pedido ya
  // tomado y sin salir, lo que suma va al MISMO pedido. Antes armaba un carrito aparte y el pedido quedaba igual.
  // 27/11 (seguridad): solo a un pedido sin cobrar. A uno PAGADO lo agregado saldría como pagado sin cobrarse: va el aviso.
  if (ordenId && nuevas.length && estadoOrden === "PENDIENTE_PAGO" && c.canal === "whatsapp") {
    // 19/12 (Ana, AS-00328): si cambió la cantidad («en vez de 3, 2»), el pedido se reemplaza; si no, se suma.
    const ultimoAcopio = [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "";
    const reemplaza = respuesta.reemplazaPedido === true || esCambioDeCantidad(c.texto, ultimoAcopio);
    const sumado = await (reemplaza ? reemplazarOrden(ordenId, nuevas) : sumarAOrden(ordenId, nuevas)).catch((e) => { console.error("sumar al pedido", e); return null; });
    if (sumado) {
      nuevas = [];
      // 9/12 (Olga): ya quedó en el pedido y los botones se sacan: el texto no puede mandarla a «tocar el botón».
      respuesta = { ...respuesta, acciones: [], reemplazaPedido: false, texto: respuesta.texto ? conTotalReal(textoTrasSumar(respuesta.texto, sumado.total), sumado.total) : respuesta.texto };
    }
  } else if (ordenId && avisarCambioNoCargado(estadoOrden) && ((estadoOrden === "PAGADO" && nuevas.length) || (!nuevas.length && pideCambioDePedido(c.texto)))) {
    // Pidió cambiar el pedido y el vendedor no lo sumó con la herramienta (o el pedido ya está cobrado): que no se
    // pierda. Queda escrito en el pedido y le llega el aviso a Santiago para revisarlo (y cobrar la diferencia) antes del reparto.
    await prisma.orderEvent.create({ data: { orderId: ordenId, estado: estadoOrden as "PENDIENTE_PAGO" | "PAGADO", nota: `⚠️ CAMBIO A REVISAR${estadoOrden === "PAGADO" ? " (pedido ya cobrado: falta cobrar lo nuevo)" : ""}: «${c.texto.slice(0, 200)}»` } }).catch(() => null);
    const { avisarSantiago } = await import("./avisos");
    await avisarSantiago(`Cambio en AS-${String(ordenId).padStart(5, "0")}`, `⚠️ AS-${String(ordenId).padStart(5, "0")}: el cliente pidió un cambio y no quedó cargado: «${c.texto.slice(0, 200)}». Revisalo antes del reparto.`, { mail: false }).catch(() => false);
  }
  const lineas = nuevas.length ? (respuesta.reemplazaPedido ? nuevas : sumarLineas(previas, nuevas)) : respuesta.envio && previas.length ? previas : [];
  // Si ya dijo de dónde es, el envío sale solo: no se le vuelve a preguntar la ciudad.
  const lugarSabido = respuesta.envio ? null : lugarDelHistorial(c.historial);
  const envio = respuesta.envio ?? (lineas.length && lugarSabido ? await cotizarEnvioChat(lugarSabido, null, 0).catch(() => null) : null) ?? undefined;
  if (!respuesta.envio && envio) respuesta = { ...respuesta, envio };
  const pedido = await pedidoDe(lineas, envio);
  // Imágenes en el momento justo (duda, combo nombrado, producto cotizado, pedido agendado), sin saturar.
  // 26/11 (María Ilda: «soy jubilada con la mínima», se despedía y le llegó la Alacena de $41.000): a quien se despide, ninguna foto.
  if (c.canal === "whatsapp" && !web && !derivar && !cierraCharla && !respuesta.fotos?.length && !listaDeProductos(c.texto).length && estadoOrden !== "ENTREGADO" && estadoOrden !== "ENVIADO") {
    const combos = [
      ...(respuesta.acciones ?? []).filter((a) => a.clase === "combo").map((a) => a.id),
      ...(respuesta.fichas ?? []).map((f) => f.href.match(/^\/combos\/(.+)$/)?.[1]).filter((x): x is string => Boolean(x)),
    ];
    const mixClasicoDisponible = (await productosTienda({ where: { codigo: "TG-MIXC" }, take: 1 })).length > 0; // productosTienda solo devuelve lo publicado (ACTIVO con margen)
    // Sin tarjeta del combo en la respuesta, la gráfica del combo del anuncio va igual en la primera (6/12). Con tarjeta, ya lleva su foto.
    const delAnuncio = combo ?? trioDelAnuncio;
    const comboAnuncio = delAnuncio && !respuesta.fichas?.length ? { slug: delAnuncio.slug, nombre: delAnuncio.nombre } : null;
    const oportunas = fotosOportunas({ entrante: c.texto, respuesta: respuesta.texto, combos, historial: c.historial, mixClasicoDisponible, comboAnuncio });
    if (oportunas.length) {
      // {precio:CODIGO} en el pie de un video → precio del día (nunca un precio viejo quemado en el video).
      const codigos = [...new Set(oportunas.flatMap((f) => [...f.pie.matchAll(/\{precio:([A-Z0-9-]+)\}/g)].map((m) => m[1])))];
      const precios = codigos.length ? new Map((await productosTienda({ where: { codigo: { in: codigos } } })).map((p) => [p.codigo, p.precio])) : new Map<string, number>();
      // {combo:slug} → precio del día del combo. Las gráficas no llevan precio impreso: el precio va siempre en el pie (25/11).
      const slugs = [...new Set(oportunas.flatMap((f) => [...f.pie.matchAll(/\{combo:([a-z0-9-]+)\}/g)].map((m) => m[1])))];
      const preciosCombo = new Map<string, number>();
      for (const slug of slugs) {
        const cb = (await combosTienda({ slug, tipo: "COMBO" }))[0];
        if (cb?.disponible) preciosCombo.set(slug, precioEnChat(slug, cb.precio));
      }
      const plata = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;
      const pie = (t: string) => {
        const sinPrecio = [...t.matchAll(/\{precio:([A-Z0-9-]+)\}/g)].some((m) => !precios.has(m[1])) || [...t.matchAll(/\{combo:([a-z0-9-]+)\}/g)].some((m) => !preciosCombo.has(m[1]));
        if (sinPrecio) return t.split(" · ")[0];
        return t.replace(/\{precio:([A-Z0-9-]+)\}/g, (_, c: string) => plata(precios.get(c)!)).replace(/\{combo:([a-z0-9-]+)\}/g, (_, c: string) => plata(preciosCombo.get(c)!));
      };
      respuesta = { ...respuesta, fotos: oportunas.map((f) => ({ url: `${urlSitio()}${f.url}`, pie: pie(f.pie) })) };
    }
    // La gráfica de la promo va la vez que el vendedor la nombra (una sola vez por charla), en lugar de otra foto.
    if (promo && promoVigente(promo) && !promoYaDicha && /promo de la semana/i.test(respuesta.texto) && promo.imagen) {
      // 25/11: la promo va primero y no pisa las demás gráficas (si pidió ver qué más hay, van juntas; como mucho 3).
      respuesta = { ...respuesta, fotos: [{ url: promo.imagen, pie: `Promo de la semana · ${promo.titulo}` }, ...(respuesta.fotos ?? []).filter((f) => !/\.mp4$/i.test(f.url))].slice(0, 3) };
    }
  }
  // A una duda de confianza se le contesta la duda: sin el resumen ni los botones de pago en ese mensaje
  // (salvo que en ese mismo mensaje haya pedido algo nuevo). El pedido guardado no cambia.
  // 27/11 (auditoría, Santiago: «escribimos mucho, mareamos al cliente»): el resumen «• … Total: $X» salía en cada
  // mensaje aunque el pedido no cambiara (Myriam, Isabel, Cristina, Angie). Si ese mismo total ya se le mostró en
  // los últimos mensajes y no sumó nada, no se repite.
  const totalYaMostrado = Boolean(pedido && !nuevas.length && c.historial.slice(-6).some((h) => h.de === "acopio" && h.texto.includes(`Total: ${pedido.total}`)));
  const pedidoParaMostrar = (esDudaDeConfianza(c.texto) && !nuevas.length) || totalYaMostrado ? null : pedido;
  let salientes = derivar ? [{ tipo: "texto" as const, texto: DERIVADO }] : planWhatsapp(respuesta, pedidoParaMostrar);
  // Sin repetir: si el resumen del pedido o la pregunta de la zona ya salieron en los últimos
  // mensajes, no se mandan de nuevo. A Juan le llegó tres veces lo mismo y eso molesta.
  const recientes = c.historial.slice(-6).filter((h) => h.de === "acopio").map((h) => normalizar(h.texto));
  const repetido = (s: Saliente) => {
    const t = normalizar(textoParaPanel(s));
    return recientes.some((h) => h === t || (t.length > 60 && (h.includes(t) || t.includes(h))));
  };
  if (salientes.length > 1) {
    const sinRepetir = salientes.filter((s) => !repetido(s));
    if (sinRepetir.length) salientes = sinRepetir;
  }
  // 26/11 (auditoría: 40 de 281 charlas recibieron la MISMA foto o video dos o tres veces; a Nancy, el Trío 3 veces):
  // venga del vendedor, de la promo o de las oportunas, una imagen que ya salió en la charla no se manda de nuevo.
  const nombreMedia = (t: string) => t.replace(/^\[(Foto|Video)\]\s*/, "").split(/ · |: /)[0].trim().slice(0, 40).toLowerCase();
  const mediaYa = new Set(c.historial.filter((h) => h.de === "acopio" && /^\[(Foto|Video)\]/.test(h.texto)).map((h) => nombreMedia(h.texto)));
  salientes = salientes.filter((s) => {
    const t = textoParaPanel(s);
    if (!/^\[(Foto|Video)\]/.test(t)) return true;
    const n = nombreMedia(t);
    if (mediaYa.has(n)) return false;
    mediaYa.add(n);
    return true;
  });
  // 27/11 (auditoría de 163 charlas: a 10 se les volvió a preguntar la ciudad que ya habían dicho, y a 15 el mismo
  // «¿Te lo dejo listo?» dos a cuatro veces). Pasada final sobre lo que sale:
  //  - si ya sabemos de dónde es (lo dijo, o ya hay un envío cotizado o un pedido con ciudad), fuera «¿de qué barrio/ciudad sos?»;
  //  - si el mensaje anterior nuestro ya terminaba con la misma pregunta de cierre y no sumó nada, no se repite;
  //  - a quien se despide o lo deja para después, ninguna pregunta.
  const sabeLugarFinal =
    yaDijoLugar || Boolean(respuesta.envio) || Boolean(lugarDelHistorial([...c.historial, { de: "yo", texto: c.texto }])) || Boolean(orden?.ciudad && !/a confirmar/i.test(orden.ciudad));
  const PREG_LUGAR = /\s*¿[^?]*\b(de qu[eé] (barrio|ciudad|zona|localidad)|en qu[eé] (barrio|ciudad|zona)|sos de (villa )?carlos paz|de d[oó]nde (sos|son|me escrib))[^?]*\?/gi;
  const PREG_CIERRE = /\s*¿[^?]*\b(te lo (dejo|dejamos) (listo|armado|as[ií])|lo (dejamos|dejo) (listo|armado|as[ií])|te lo armo|te lo armamos|lo cerramos|te lo separo|te lo separamos|lo confirmamos)[^?]*\?/gi;
  const ultimoNuestro = [...c.historial].reverse().find((h) => h.de === "acopio" && !/^\[(Foto|Video)\]/.test(h.texto))?.texto ?? "";
  const yaPreguntoCierre = new RegExp(PREG_CIERRE.source, "i").test(ultimoNuestro);
  const limpiar = (t: string) => {
    let x = t;
    if (sabeLugarFinal) x = quitarPregunta(x, PREG_LUGAR);
    if (yaPreguntoCierre && !nuevas.length) x = quitarPregunta(x, PREG_CIERRE);
    if (cierraCharla) x = quitarPregunta(x, /\s*¿[^?]*\?\s*$/g);
    return x.replace(/[ \t]+\n/g, "\n").trim();
  };
  salientes = salientes
    .map((s) => (s.tipo === "texto" ? { ...s, texto: limpiar(s.texto) } : s.tipo === "botones" || s.tipo === "cta" ? { ...s, cuerpo: limpiar(s.cuerpo) } : s))
    .filter((s) => (s.tipo === "texto" ? s.texto.length > 0 : s.tipo === "botones" || s.tipo === "cta" ? s.cuerpo.length > 0 : true));
  // Si ya se sabe el lugar, los botones de zona sobran: queda el texto solo.
  if (sabeLugarFinal) {
    salientes = salientes.map((s) =>
      s.tipo === "botones" && s.botones.some((b) => b.id.startsWith("zona|")) ? { tipo: "texto" as const, texto: s.cuerpo } : s,
    );
  }
  // Una imagen por respuesta como mucho, y ninguna si la respuesta anterior nuestra ya fue una imagen
  // (a Isabel, que preguntó si abrimos los domingos, le llegó el video de los dátiles). Salvo que pida verlas.
  const pideVer = /\b(foto|fotos|imagen|imagenes|im[aá]genes|video|ver como|mostrame|muestra|mostra)\b/i.test(c.texto);
  if (!pideVer) {
    const anteriorFueMedia = /^\[(Foto|Video)\]/.test([...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "") && c.historial.slice(-3).filter((h) => h.de === "yo").length <= 1;
    let medias = 0;
    salientes = salientes.filter((s) => {
      if (!/^\[(Foto|Video)\]/.test(textoParaPanel(s))) return true;
      if (anteriorFueMedia) return false;
      medias++;
      return medias <= 1;
    });
  }
  // Con la dirección ya en el pedido, nunca se vuelve a pedir (17 charlas la recibieron dos veces; a Clau, con el pedido cargado).
  if (tieneCalle) {
    salientes = salientes.map((s) => (s.tipo === "texto" && /calle y n[uú]mero/i.test(s.texto) ? { ...s, texto: quitarPregunta(s.texto, /\s*¿[^?]*calle y n[uú]mero[^?]*\?/gi).trim() } : s)).filter((s) => s.tipo !== "texto" || s.texto.length > 0);
  }
  // 18/12 (revisión): venga de donde venga la imagen (vendedor u oportunas), no se muestra lo que dijo que no quiere
  // («trío sin dátiles» → foto del Trío con dátiles), ni un combo fraccionado a quien pregunta por sin TACC.
  const preguntaSinTacc = /tacc|cel[ií]ac|gluten/i.test(c.texto);
  salientes = salientes.filter((s) => {
    const t = textoParaPanel(s);
    if (!/^\[(Foto|Video)\]/.test(t)) return true;
    // Lo negado en los últimos mensajes del cliente («sin dátiles» y después «Córdoba Capital»).
    if ([c.texto, ...c.historial.filter((h) => h.de === "yo").slice(-4).map((h) => h.texto)].some((x) => nombraLoNegado(t, x))) return false;
    if (preguntaSinTacc && /tr[ií]o|mix|d[aá]til|pasas|despensa|alacena|kit regalo|el m[aá]s pedido/i.test(t)) return false;
    return true;
  });
  // 18/12 (Lorena, Santa María de Punilla): tocó «Sí, el Trío» y le llegó SOLO el video de los dátiles. El texto (que
  // repetía el «¿Te lo armamos?» anterior) se filtró como repetido y quedó la imagen sola. Nunca sale una imagen sin texto.
  if (salientes.length && salientes.every((s) => /^\[(Foto|Video)\]/.test(textoParaPanel(s)))) {
    const texto = respuesta.texto.trim() || "¡Dale! ¿Te lo dejo agendado? Pasame calle, número y barrio, y te confirmo el total con el envío.";
    salientes = [...salientes, { tipo: "texto" as const, texto }];
  }
  // 15/12 (Cristina): pedido tomado y sin dirección → en la misma respuesta se le pide la ubicación, con el botón.
  salientes = conPedidoDeUbicacion(salientes, {
    hayPedido: Boolean(orden),
    tieneCalle: tieneCalle || Boolean(r?.entregaGuardada),
    estado: estadoOrden,
    derivar,
    textoCliente: c.texto,
    ultimoNuestro: [...c.historial].reverse().find((h) => h.de === "acopio")?.texto ?? "",
  });
  return { salientes, respuesta, derivar, conIA: Boolean(r) && !primeraLista, guardarPedido: pedido?.camino, aPersona: Boolean(r?.entregaGuardada) };
}




/** Arma el pedido que viene de la web tal cual. Si algo no se encuentra, igual arma el resto y lo dice. */
async function armarPedidoWeb(texto: string, yaSaludo: boolean): Promise<Respuesta | null> {
  const lineas = leerPedidoWeb(texto);
  if (!lineas.length) return null;
  const [productos, combos] = await Promise.all([catalogo(), combosTienda({ activo: true, tipo: "COMBO" })]);
  const { elegidos, faltan } = resolverPedidoWeb(lineas, productos, combos);
  if (!elegidos.length) return null;
  const total = elegidos.reduce((s, e) => s + e.precio, 0);
  const acciones: Accion[] = elegidos.map((e) => ({ tipo: "agregar", clase: e.clase, id: e.id, nombre: e.nombre, cantidad: e.cantidad, precio: pesos(e.precio) }));
  const falta = faltan.length ? ` No encontré ${faltan.join(" y ")} con el precio de hoy: ¿lo cambiamos por otro o seguimos sin eso?` : "";
  return {
    texto: `${yaSaludo ? "¡Listo!" : "¡Hola! Listo,"} ya te armé el pedido de la web tal cual (${elegidos.length} ${elegidos.length === 1 ? "producto" : "productos"}, ${pesos(total)}).${falta} ¿De qué ciudad sos así te digo el envío?`,
    acciones,
    reemplazaPedido: true,
  };
}


/** Lee un comprobante y lo aplica al pedido. Devuelve la nota para el vendedor (o null si no era un comprobante). */
async function procesarComprobante(clave: string, nombre: string | null, mediaId: string): Promise<string | null> {
  const c = await leerComprobante(mediaId).catch(() => null);
  if (!c?.esComprobante) return null;
  const r: ResultadoComprobante = await aplicarComprobante(clave, c).catch(() => ({ tipo: "sin-pedido" as const, monto: c.monto }));
  const quien = nombre ?? clave;
  const monto = r.monto ? pesos(r.monto) : "un monto que no se lee";
  console.log("chat: comprobante", cola(clave), r.tipo, r.monto);
  if (r.tipo === "coincide") {
    // Coincide el monto, pero una captura no es plata acreditada: el pedido sigue pendiente hasta que Santiago lo confirme.
    await avisarSantiago(
      "Comprobante para verificar",
      `💸 ${quien} mandó el comprobante por ${monto}: coincide con el pedido ${r.codigo}, pero sigue PENDIENTE hasta que lo confirmes. Fijate que esté acreditado en tu cuenta y, si está, pasalo a Pagado (panel o «marcá pagado ${r.codigo}» por acá). No lo despaches antes.\n${urlSitio()}/admin/whatsapp?c=${clave}`,
    );
    return `[Mandó el comprobante de pago por ${monto} por su pedido ${r.codigo}. Agradecé en una frase y decile que verificamos la acreditación y le confirmamos por acá; recién con el pago acreditado sale el pedido. No digas que ya quedó pagado ni que no debe nada. No confirmes el pago vos. No pidas nada más.]`;
  }
  if (r.tipo === "revisar") {
    await avisarSantiago("Comprobante para revisar", `🧾 ${quien} mandó un comprobante por ${monto}, pero el pedido ${r.codigo} debe ${pesos(r.debe)}. Revisalo antes de cobrar.\n${urlSitio()}/admin/whatsapp?c=${clave}`);
    return `[Mandó un comprobante por ${monto}, pero su pedido ${r.codigo} es de ${pesos(r.debe)}. Agradecé y decile que lo revisamos y le confirmamos por acá. No confirmes el pago vos.]`;
  }
  await avisarSantiago("Comprobante sin pedido", `🧾 ${quien} mandó un comprobante por ${monto} y no tiene un pedido abierto. Revisalo.\n${urlSitio()}/admin/whatsapp?c=${clave}`);
  return `[Mandó un comprobante por ${monto}. Agradecé y decile que lo revisamos y le confirmamos por acá.]`;
}


/** Deja escrito en el mensaje del cliente qué se sacó de su foto o archivo: así el próximo mensaje (y el panel) lo ve. */
async function anotarEnMensaje(idMensaje: string, nota: string): Promise<void> {
  const corta = nota.replace(/^\[|\]$/g, "").replace(/:\s*agradecé[\s\S]*$|\. Agradecé[\s\S]*$/i, "").slice(0, 200);
  await prisma.$executeRaw`UPDATE "WhatsappMensaje" SET "texto" = "texto" || ${` 🧾 «${corta}»`} WHERE "id" = ${idMensaje}`.catch(() => null);
}


/** true la primera vez en el día para esa clave (un aviso por charla por día, no uno por respuesta). */
async function primeraVezHoy(clave: string): Promise<boolean> {
  const ya = await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM "CronCorrida" WHERE "nombre" = ${clave} AND "fecha" > now() - interval '20 hours'`.catch(() => [{ n: 0 }]);
  if ((ya[0]?.n ?? 0) > 0) return false;
  await prisma.$executeRaw`INSERT INTO "CronCorrida" ("nombre", "ok", "detalle") VALUES (${clave}, true, 'aviso')`.catch(() => undefined);
  return true;
}

/**
 * El vendedor retoma una charla que estaba en manos de una persona (o de un agente) y contesta el último
 * mensaje del cliente si quedó sin respuesta. Lo usa «Devolvérsela al vendedor» en el panel.
 */
export async function retomarCharla(clave: string): Promise<boolean> {
  await cambiarEstado(clave, "bot");
  const ultimos = await prisma.$queryRaw<{ de: string; texto: string }[]>`SELECT "de", "texto" FROM "WhatsappMensaje" WHERE "telefono" = ${clave} AND "texto" NOT LIKE '[reacción%' ORDER BY "fecha" DESC LIMIT 1`;
  if (ultimos[0]?.de !== "cliente") return false;
  const texto = ultimos[0].texto.slice(0, 400);
  const guardado = await pedidoGuardado(clave);
  const historial = (await historialDe(clave, 10)).slice(0, -1);
  const conv = await prisma.$queryRaw<{ nombre: string | null; anuncioTitulo: string | null }[]>`SELECT "nombre", "anuncioTitulo" FROM "WhatsappConversacion" WHERE "telefono" = ${clave}`;
  const p = await pensar({ canal: canalDe(clave), texto, toque: null, historial, anuncio: conv[0]?.anuncioTitulo ? { titulo: conv[0].anuncioTitulo, texto: null } : null, nombre: conv[0]?.nombre ?? null, negocio: "", pedidoGuardado: guardado, telefono: clave });
  if (p.derivar) return false;
  if (canalDe(clave) === "whatsapp") {
    await responderWhatsapp(clave, p.salientes);
    if (p.guardarPedido) await guardarPedido(clave, p.guardarPedido);
  } else {
    const salida = paraWhatsapp(p.respuesta);
    if (salida) await responder(clave, salida);
  }
  return true;
}

/**
 * 17/11 (Santiago, por Virginia: «hay mensajes sin contestar, eso no puede pasar»). Virginia pidió hablar con una
 * persona, la charla quedó «en manos de una persona» y cuando pasó la dirección y pidió el alias nadie le contestó
 * en dos horas: el bot estaba callado y ninguna persona la miraba.
 *
 * Red de seguridad: cada 15 minutos, toda charla de WhatsApp en manos de una persona cuyo último mensaje es del
 * cliente y lleva más de 20 minutos sin respuesta vuelve al vendedor, que contesta en el acto. De 8 a 21 y con la
 * ventana de 24 h abierta. Un «gracias», un «ok» o un emoji no se contestan: solo vuelve al vendedor.
 */
/**
 * 28/12 (Santiago: «el del kit pasó toda la info y lo dejamos ahí esperando»; Nico Nicolas AS-00403 confirmó con la
 * dirección y nadie le contestó; Martín «<<si>>»; Blanca, Roque, Susana): charlas que tiene el BOT donde el último mensaje
 * es del cliente y quedó sin respuesta. Cada 15 min (cron radar), de 8 a 22, entre 6 y 60 minutos después del mensaje:
 * se vuelve a pensar la respuesta. Las que tiene una persona no se tocan (eso es rescate-mudas, apagado).
 */
export async function rescatarBotMudo(ahora = new Date()): Promise<{ revisadas: number; contestadas: number }> {
  const hora = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Argentina/Cordoba", hour: "numeric", hour12: false }).format(ahora)) % 24;
  if (hora < 8 || hora >= 22) return { revisadas: 0, contestadas: 0 };
  const mudas = await prisma.$queryRaw<{ telefono: string; texto: string }[]>`
    SELECT c."telefono", m."texto"
    FROM "WhatsappConversacion" c
    JOIN LATERAL (
      SELECT "de", "texto", "fecha" FROM "WhatsappMensaje"
      WHERE "telefono" = c."telefono" AND "texto" NOT LIKE '[reacción%' AND "texto" NOT LIKE '[sacó la reacción%'
      ORDER BY "fecha" DESC LIMIT 1
    ) m ON true
    WHERE c."estado" = 'bot' AND COALESCE(c."baja", false) = false
      AND c."telefono" NOT LIKE 'fb.%' AND c."telefono" NOT LIKE 'ig.%'
      AND m."de" = 'cliente' AND m."fecha" < now() - interval '6 minutes' AND m."fecha" > now() - interval '60 minutes'
    LIMIT 10`;
  let contestadas = 0;
  for (const c of mudas) {
    if (soloAgradece(c.texto) || c.texto.trim().length < 2 || /^\[(sticker|foto|audio)/i.test(c.texto)) continue;
    const ok = await retomarCharla(c.telefono).catch((e) => {
      console.error("rescate de bot mudo falló", cola(c.telefono), e);
      return false;
    });
    if (ok) contestadas++;
    else await avisarSantiago("Charla sin respuesta", `💬 El bot no le contestó a ${cola(c.telefono)}: «${c.texto.slice(0, 120)}». Contestale desde el panel: https://www.acopiosaludable.com/admin/whatsapp`, { mail: false }).catch(() => false);
  }
  return { revisadas: mudas.length, contestadas };
}

export async function rescatarCharlasMudas(ahora = new Date()): Promise<{ revisadas: number; contestadas: number }> {
  const hora = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Argentina/Cordoba", hour: "numeric", hour12: false }).format(ahora)) % 24;
  if (hora < 8 || hora >= 21) return { revisadas: 0, contestadas: 0 };
  const mudas = await prisma.$queryRaw<{ telefono: string; texto: string }[]>`
    SELECT c."telefono", m."texto"
    FROM "WhatsappConversacion" c
    JOIN LATERAL (
      SELECT "de", "texto", "fecha" FROM "WhatsappMensaje"
      WHERE "telefono" = c."telefono" AND "texto" NOT LIKE '[reacción%'
      ORDER BY "fecha" DESC LIMIT 1
    ) m ON true
    WHERE c."estado" = 'persona' AND c."telefono" NOT LIKE 'fb.%' AND c."telefono" NOT LIKE 'ig.%'
      AND m."de" = 'cliente' AND m."fecha" < now() - interval '20 minutes' AND m."fecha" > now() - interval '20 hours'
    LIMIT 15`;
  let contestadas = 0;
  for (const c of mudas) {
    if (soloAgradece(c.texto) || c.texto.trim().length < 3) {
      await cambiarEstado(c.telefono, "bot");
      continue;
    }
    const ok = await retomarCharla(c.telefono).catch((e) => {
      console.error("rescate de charla muda falló", cola(c.telefono), e);
      return false;
    });
    if (ok) contestadas++;
  }
  return { revisadas: mudas.length, contestadas };
}
