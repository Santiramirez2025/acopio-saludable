// Simulador del vendedor de WhatsApp, solo para el administrador.
//
// POST { pasos: [{ texto, toque? }], anuncio?: { titulo, texto }, nombre? }
//
// Corre la charla paso a paso con el mismo código que atiende a los clientes (pensar()), pero
// sin mandar nada ni guardar nada: devuelve lo que vería la persona, con los botones y la lista.
// Sirve para probar cambios en el vendedor antes de que les lleguen a los clientes reales.

import { esAdmin } from "@/lib/admin-acceso";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { armarSuma, pensar, planCobroLink, planPosventa } from "@/lib/atencion";
import { leerToque, textoParaPanel, tieneDireccion } from "@/lib/whatsapp-interactivo";
import { contextoProspecto } from "@/lib/whatsapp-plantillas";
import type { Turno } from "@/lib/vendedor";
import { cierreTrioPorDireccion } from "@/lib/direccion-sin-ia";
import { pideListaDePrecios, planListaDePrecios } from "@/lib/lista-precios";
import { esSpamConLink } from "@/lib/spam-link";
import { productosTienda } from "@/lib/tienda";
import { abreSuper, leerGuardadoSuper, leerToqueSuper, saludoDeNuevo } from "@/lib/super-chat";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Paso = { texto?: unknown; toque?: unknown };

export async function POST(req: Request) {
  if (!(await esAdmin())) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  let cuerpo: { pasos?: unknown; anuncio?: { titulo?: string; texto?: string } | null; nombre?: string; prospecto?: { rubro?: string; negocio?: string } | null; historial?: { de?: string; texto?: string }[]; telefono?: string };
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const pasos = (Array.isArray(cuerpo.pasos) ? cuerpo.pasos : []).slice(0, 8) as Paso[];
  if (!pasos.length) return NextResponse.json({ error: "Faltan pasos" }, { status: 400 });

  // 1/1: se puede arrancar con una charla real ya empezada, para ver qué contestaría hoy el bot.
  const historial: Turno[] = (Array.isArray(cuerpo.historial) ? cuerpo.historial : []).slice(-12).map((h) => ({ de: h.de === "yo" ? "yo" : "acopio", texto: String(h.texto ?? "").slice(0, 2000) }));
  let pedido: string | null = null;
  const salida = [];
  for (const [i, p] of pasos.entries()) {
    const texto = String(p.texto ?? "").slice(0, 400);
    const toque = leerToque(typeof p.toque === "string" ? p.toque : null);
    const inicio = Date.now();
    if (toque?.tipo === "pagar") {
      const salientes = await planCobroLink(toque.camino);
      salida.push({ entrada: texto || p.toque, cierre: "pagar", salientes, vio: salientes.map(textoParaPanel) });
      break;
    }
    if (toque?.tipo === "transferencia") {
      salida.push({ entrada: texto || p.toque, cierre: "transferencia", camino: toque.camino, vio: ["[Total con descuento + datos para transferir; la charla pasa a una persona]"] });
      break;
    }
    // 1/1/2027: sumar un producto con el botón y después la dirección, con el catálogo de verdad y sin guardar nada.
    const sup = leerToqueSuper(typeof p.toque === "string" ? p.toque : null);
    if (sup?.paso === "suma" || sup?.paso === "elige") {
      const prod = (await productosTienda({ where: { codigo: sup.codigo }, take: 1 }))[0];
      if (prod) {
        const s = await armarSuma({ producto: prod, camino: leerGuardadoSuper(pedido)?.camino ?? (pedido?.startsWith("/carrito?p=") ? pedido : null), hist: historial });
        pedido = s.guardar ?? pedido;
        const vio = s.salientes.map(textoParaPanel);
        salida.push({ entrada: texto || p.toque, suma: true, guardado: pedido, vio });
        historial.push({ de: "yo", texto }, { de: "acopio", texto: vio.join("\n") });
        continue;
      }
    }
    const estadoSup = leerGuardadoSuper(pedido);
    if (!toque && estadoSup && tieneDireccion(texto)) {
      salida.push({ entrada: texto, cierre: "al-recibir", vio: [`[Crea pedido al recibir: ${estadoSup.camino} a ${texto}, ${estadoSup.zona}, envío ${estadoSup.costo}]`] });
      break;
    }
    const pv = await planPosventa({ clave: String(cuerpo.telefono ?? ""), texto, toque: typeof p.toque === "string" ? p.toque : null, historial });
    if (pv) {
      const vio = pv.cerrar ? [`[Crea pedido al recibir: ${pv.cerrar.camino} a ${pv.cerrar.direccion}, envío ${pv.cerrar.envio.costo}]`] : pv.salientes.map(textoParaPanel);
      salida.push({ entrada: texto, posventa: true, aviso: pv.aviso ?? null, aPersona: pv.aPersona ?? false, salientes: pv.salientes, vio });
      historial.push({ de: "yo", texto }, { de: "acopio", texto: vio.join("\n") });
      continue;
    }
    // 29/12: la dirección crea el pedido antes de pensar(); acá se muestra qué pedido saldría, sin crearlo.
    const cierre = toque ? null : cierreTrioPorDireccion(texto, historial, () => 0);
    if (cierre) {
      const vio = [`[Crea pedido al recibir: ${cierre.cantidad} Trío(s) a ${cierre.direccion}, ${cierre.lugar}, envío ${cierre.costo}]`];
      salida.push({ entrada: texto, cierre: "al-recibir", ...cierre, vio });
      break;
    }
    // Igual que en la atención real: las góndolas, el saludo nuevo y la lista con fotos salen sin pasar por pensar().
    if (!toque && abreSuper(texto)) { salida.push({ entrada: texto, super: true, vio: ["[Menú de góndolas]"] }); historial.push({ de: "yo", texto }, { de: "acopio", texto: "Bienvenido al súper" }); continue; }
    if (!toque && !historial.length && !cuerpo.anuncio && saludoDeNuevo(texto)) { salida.push({ entrada: texto, super: true, vio: ["[Saludo con el súper]"] }); continue; }
    if (!toque && esSpamConLink(texto)) { salida.push({ entrada: texto, vio: [] }); continue; }
    if (!toque && pideListaDePrecios(texto) && !historial.some((h) => h.de === "acopio" && h.texto.includes("Lista de precios ·"))) { salida.push({ entrada: texto, lista: true, vio: planListaDePrecios().map(textoParaPanel) }); continue; }
    const r = await pensar({
      canal: "whatsapp",
      texto,
      toque,
      historial: [...historial],
      anuncio: i === 0 && cuerpo.anuncio ? { titulo: cuerpo.anuncio.titulo ?? null, texto: cuerpo.anuncio.texto ?? null } : null,
      nombre: cuerpo.nombre ?? null,
      negocio: cuerpo.prospecto?.rubro ? contextoProspecto(cuerpo.prospecto.rubro, cuerpo.prospecto.negocio ?? null) : "",
      pedidoGuardado: pedido,
    });
    if (r.guardarPedido) pedido = r.guardarPedido;
    const vio = r.salientes.map(textoParaPanel);
    salida.push({ entrada: texto, toque: p.toque ?? null, conIA: r.conIA, ms: Date.now() - inicio, salientes: r.salientes, vio });
    historial.push({ de: "yo", texto }, { de: "acopio", texto: vio.join("\n") });
  }
  return NextResponse.json(salida);
}
