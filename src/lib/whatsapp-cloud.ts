// WhatsApp Cloud API: mandar mensajes y traducir la respuesta del vendedor a texto plano.
//
// En la web el vendedor devuelve tarjetas y botones. Acá no hay nada de eso: hay texto y links.
// Entonces lo que en la web es "botón para agregar" acá se convierte en el link al producto,
// que es lo más cerca que se puede estar de un toque para comprar.

import { urlSitio } from "./sitio";
import { enlacePedido } from "./pedido-enlace";
import type { Respuesta } from "./asistente-catalogo";
import { comoTexto, cuerpoGraph, type Saliente } from "./whatsapp-interactivo";
import { envioBloqueadoPorAgente } from "./envio-bloqueado";

const GRAPH = "https://graph.facebook.com/v21.0";

export function cloudActivo(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
}

type Resultado = { ok: boolean; codigo?: number };

async function graph(camino: string, cuerpo: unknown, etiqueta: string): Promise<Resultado> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return { ok: false };
  // El acceso de agente no les escribe a clientes: eso lo manda Santiago.
  if (await envioBloqueadoPorAgente()) {
    console.warn(`whatsapp: ${etiqueta} frenado (acceso de agente)`);
    return { ok: false };
  }
  try {
    const res = await fetch(`${GRAPH}/${id}/${camino}`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // El cuerpo del error de Meta dice exactamente qué falta (token vencido, número sin registrar,
      // ventana de 24 hs cerrada). Sin esto, depurar un webhook es adivinar.
      const texto = await res.text();
      let codigo: number | undefined;
      try {
        codigo = (JSON.parse(texto) as { error?: { code?: number } }).error?.code;
      } catch {
        /* no era JSON */
      }
      console.error(`whatsapp: ${etiqueta} rechazado`, res.status, texto.slice(0, 400));
      return { ok: false, codigo };
    }
    return { ok: true };
  } catch (e) {
    console.error(`whatsapp: ${etiqueta} falló`, e);
    return { ok: false };
  }
}

/**
 * Los celulares argentinos tienen dos escrituras: 549 + área + número (la que usa WhatsApp)
 * y 54 + área + número. Meta guarda una u otra según cómo se cargó, y en el modo de prueba
 * compara literal. Si rechaza una, se prueba la otra antes de darse por vencido.
 */
function variantesArgentinas(a: string): string[] {
  if (/^549\d{10}$/.test(a)) return [a, `54${a.slice(3)}`];
  if (/^54[1-9]\d{9}$/.test(a)) return [a, `549${a.slice(2)}`];
  return [a];
}

/** Un mensaje de texto. Los links van sin preview para que no tape la respuesta. */
export async function enviarTexto(a: string, texto: string): Promise<boolean> {
  if (!texto.trim()) return false;
  const cuerpo = (to: string) => ({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { body: texto.slice(0, 4000), preview_url: false },
  });
  for (const destino of variantesArgentinas(a)) {
    const r = await graph("messages", cuerpo(destino), "envío");
    if (r.ok) return true;
    // 131030: "destinatario no está en la lista de prueba". Solo ahí vale probar la otra escritura.
    if (r.codigo !== 131030) return false;
  }
  return false;
}

/**
 * Un mensaje con botones, lista, foto o botón con link. Si Meta lo rechaza (un tope mal medido,
 * una foto que no carga), se manda como texto: nunca se deja a nadie sin respuesta.
 */
export async function enviarSaliente(a: string, s: Saliente): Promise<boolean> {
  if (s.tipo === "texto") return enviarTexto(a, s.texto);
  for (const destino of variantesArgentinas(a)) {
    const r = await graph("messages", cuerpoGraph(s, destino), `envío ${s.tipo}`);
    if (r.ok) return true;
    if (r.codigo !== 131030) break;
  }
  if (s.tipo === "imagen") return false; // la foto es un extra: si no sale, sigue lo demás
  return enviarTexto(a, comoTexto(s));
}

/**
 * 15/12: tilde azul + «escribiendo…» (typing indicator de la Cloud API). Se ve hasta que sale la respuesta o hasta
 * 25 segundos. Si Meta no lo acepta, queda al menos el leído.
 */
export async function mostrarEscribiendo(idMensaje: string): Promise<boolean> {
  const r = await graph("messages", { messaging_product: "whatsapp", status: "read", message_id: idMensaje, typing_indicator: { type: "text" } }, "escribiendo");
  return r.ok || marcarLeido(idMensaje);
}

/** El tilde azul. Barato y hace que no parezca un robot que ignora. Si falla, no importa. */
export async function marcarLeido(idMensaje: string): Promise<boolean> {
  return (await graph("messages", { messaging_product: "whatsapp", status: "read", message_id: idMensaje }, "marcar leído")).ok;
}

/**
 * La respuesta del vendedor, en texto plano para WhatsApp.
 *
 * Cuando el vendedor armó un pedido (acciones), no se manda un link por producto: se manda
 * UNO que abre el carrito con todo cargado. "Cerrar" tiene que ser un toque, no tres.
 * Se saca el link de wa.me: mandarle a alguien un link de WhatsApp dentro de WhatsApp no tiene sentido.
 */
export function paraWhatsapp(r: Respuesta): string {
  const base = urlSitio();
  const abs = (href: string) => (href.startsWith("http") ? href : `${base}${href}`);
  const partes = [r.texto.trim()];

  if (r.acciones?.length) {
    const lineas = r.acciones.map((a) => ({ tipo: a.clase, id: a.id, cantidad: a.cantidad }));
    partes.push(r.acciones.map((a) => `• ${a.cantidad > 1 ? `${a.cantidad} x ` : ""}${a.nombre} — ${a.precio}`).join("\n"));
    partes.push(`Tocá acá y te queda el pedido armado, listo para pagar:\n${abs(enlacePedido(lineas))}`);
  } else {
    // El detalle de un combo es la lista entera de lo que trae: en WhatsApp es un ladrillo.
    // Lo ve tocando el link.
    const detalle = (d?: string) => (d && !d.startsWith("Trae:") ? ` · ${d}` : "");
    const productos = (r.fichas ?? []).slice(0, 3).map((f) => `${f.nombre}${detalle(f.detalle)} — ${f.precio}\n${abs(f.href)}`);
    if (productos.length) partes.push(productos.join("\n\n"));
  }

  const enlaces = (r.enlaces ?? []).filter((e) => !e.href.includes("wa.me")).map((e) => `${e.texto}: ${abs(e.href)}`);
  if (enlaces.length) partes.push(enlaces.join("\n"));

  if (r.aviso) partes.push(r.aviso);
  return partes.filter(Boolean).join("\n\n");
}

// ---------- Archivos salientes (foto o documento desde el panel) ----------

/** Sube un archivo a Meta y devuelve su id (sirve para mandarlo y, después, para verlo en el panel). */
export async function subirMedia(bytes: ArrayBuffer, mime: string, nombre: string): Promise<string | null> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return null;
  const fd = new FormData();
  fd.append("messaging_product", "whatsapp");
  fd.append("type", mime);
  fd.append("file", new Blob([bytes], { type: mime }), nombre);
  const res = await fetch(`${GRAPH}/${id}/media`, { method: "POST", headers: { authorization: `Bearer ${token}` }, body: fd, signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!res?.ok) {
    console.error("media: Meta rechazó la subida", res?.status, res ? (await res.text()).slice(0, 300) : "sin respuesta");
    return null;
  }
  const j = (await res.json()) as { id?: string };
  return j.id ?? null;
}

/** Manda una foto (con texto opcional) o un documento ya subido. */
export async function enviarMedia(a: string, tipo: "image" | "document" | "video", mediaId: string, caption: string, nombreArchivo?: string): Promise<boolean> {
  const media = tipo !== "document" ? { id: mediaId, ...(caption ? { caption: caption.slice(0, 1024) } : {}) } : { id: mediaId, filename: nombreArchivo ?? "archivo", ...(caption ? { caption: caption.slice(0, 1024) } : {}) };
  for (const destino of variantesArgentinas(a)) {
    const r = await graph("messages", { messaging_product: "whatsapp", recipient_type: "individual", to: destino, type: tipo, [tipo]: media }, "archivo");
    if (r.ok) return true;
    if (r.codigo !== 131030) return false;
  }
  return false;
}
