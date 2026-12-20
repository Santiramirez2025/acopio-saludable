// Lo que hace el webhook de WhatsApp con cada mensaje entrante. Vive acá (y no en la ruta) para que el cron de la
// cola (20/12) lo pueda volver a correr con un mensaje que quedó pendiente.
import { atender } from "./atencion";
import { cloudActivo, enviarTexto } from "./whatsapp-cloud";
import { AVISOS_WHATSAPP } from "./avisos";
import { aplicarListaPdf, resumenLista } from "./listas-aplicar";
import { leerEntrante, type Entrante as EntranteMedia } from "./whatsapp-media";

// "referral" llega en el primer mensaje cuando la persona tocó un anuncio "clic a WhatsApp".
type Referral = { source_id?: string; source_type?: string; source_url?: string; headline?: string; body?: string; ctwa_clid?: string };
export type Entrante = EntranteMedia & { from: string; id: string; referral?: Referral };

/** El id del botón o la fila que tocó: dice qué eligió sin depender del texto del botón. */
export function toqueDe(m: Entrante): string | null {
  if (m.type !== "interactive") return null;
  return m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id ?? null;
}
type Contacto = { wa_id?: string; profile?: { name?: string } };
export type Cambio = { field?: string; value?: { messages?: Entrante[]; contacts?: Contacto[] } };


export async function atenderWhatsapp(m: Entrante, nombre: string | null, reintento = false): Promise<void> {
  // Santiago reenvía la lista de precios en PDF al número de Acopio: se lee y se aplica sola.
  if (m.type === "document" && m.from === AVISOS_WHATSAPP && /pdf/i.test(m.document?.mime_type ?? m.document?.filename ?? "")) {
    await listaPorWhatsapp(m);
    return;
  }
  if (!cloudActivo()) {
    console.error("whatsapp: faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_ID, no se contesta");
    return;
  }
  const ref = m.referral;
  const leido = leerEntrante(m);
  await atender({
    clave: m.from,
    idMensaje: m.id,
    nombre,
    texto: leido.texto,
    guardar: leido.guardar,
    silencioso: leido.silencioso,
    toque: toqueDe(m),
    tipo: m.type,
    reintento,
    anuncio: ref ? { id: ref.source_id ?? null, titulo: ref.headline ?? null, texto: ref.body ?? null, ctwaClid: ref.ctwa_clid ?? null } : null,
  });
}

async function listaPorWhatsapp(m: Entrante): Promise<void> {
  const id = m.document?.id;
  const token = process.env.WHATSAPP_TOKEN;
  if (!id || !token) return;
  const auth = { authorization: `Bearer ${token}` };
  try {
    const meta = (await fetch(`https://graph.facebook.com/v21.0/${id}`, { headers: auth }).then((r) => r.json())) as { url?: string };
    if (!meta.url) throw new Error("sin url");
    const buf = await fetch(meta.url, { headers: auth, signal: AbortSignal.timeout(60_000) }).then((r) => r.arrayBuffer());
    const r = await aplicarListaPdf(new Uint8Array(buf), m.document?.filename ?? "", "whatsapp");
    await enviarTexto(m.from, "error" in r ? `No pude leer la lista: ${r.error}` : r.cambios.length ? resumenLista(r) : `📋 Lista leída (${r.mapeados} productos nuestros): sin cambios de precio.`);
  } catch (e) {
    console.error("lista por whatsapp falló", e);
    await enviarTexto(m.from, "No pude leer el PDF. Probá de nuevo o subilo desde el panel.");
  }
}
