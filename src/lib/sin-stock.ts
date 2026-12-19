// 19/12 (Santiago: «para los que no les podés escribir armá una plantilla… y ya nos queda lista»).
// Cuando falta un producto (dátiles el sábado 19/12) y el cliente ya no está en la ventana de 24 h de WhatsApp,
// se le avisa con esta plantilla de servicio: qué falta, para qué día pasa el pedido y que, si no quiere esperar,
// se lo llevamos antes con un reemplazo al mismo precio. Dos botones: «Espero» y «Quiero el reemplazo».
export const PLANTILLA_SIN_STOCK = "acopio_pedido_reprogramado_v1";
const GRAPH = "https://graph.facebook.com/v21.0";

export const CUERPO_SIN_STOCK =
  "Hola {{1}}, te escribimos de Acopio Saludable por tu pedido {{2}}. Nos quedamos sin {{3}} y vuelve a entrar el {{4}}, así que tu pedido pasa para ese día. Si no querés esperar, te lo llevamos antes con un reemplazo, al mismo precio. ¿Qué preferís?";
export const BOTONES_SIN_STOCK = ["Espero", "Quiero el reemplazo"];

/** Pura: el texto como le llega al cliente, para guardarlo en la charla. */
export function textoSinStock(nombre: string, pedido: string, falta: string, dia: string): string {
  return CUERPO_SIN_STOCK.replace("{{1}}", nombre).replace("{{2}}", pedido).replace("{{3}}", falta).replace("{{4}}", dia);
}

export async function crearPlantillaSinStock(): Promise<unknown> {
  const token = process.env.WHATSAPP_TOKEN;
  const waba = process.env.WHATSAPP_WABA_ID;
  if (!token || !waba) return { error: "faltan WHATSAPP_TOKEN o WHATSAPP_WABA_ID" };
  const res = await fetch(`${GRAPH}/${waba}/message_templates`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      name: PLANTILLA_SIN_STOCK,
      language: "es_AR",
      category: "UTILITY",
      components: [
        { type: "BODY", text: CUERPO_SIN_STOCK, example: { body_text: [["Soledad", "AS-00307", "dátiles", "martes 22/12"]] } },
        { type: "BUTTONS", buttons: BOTONES_SIN_STOCK.map((text) => ({ type: "QUICK_REPLY", text })) },
      ],
    }),
  });
  return res.json();
}

export async function enviarSinStock(tel: string, nombre: string, pedido: string, falta: string, dia: string): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return { ok: false, error: "faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_ID" };
  const p = (text: string) => ({ type: "text", text });
  const res = await fetch(`${GRAPH}/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ messaging_product: "whatsapp", to: tel, type: "template", template: { name: PLANTILLA_SIN_STOCK, language: { code: "es_AR" }, components: [{ type: "body", parameters: [p(nombre), p(pedido), p(falta), p(dia)] }] } }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (res?.ok) return { ok: true };
  return { ok: false, error: res ? (await res.text()).slice(0, 300) : "sin respuesta de Meta" };
}
