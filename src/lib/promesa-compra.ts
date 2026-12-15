// Volver a escribir cuando el cliente dijo que iba a poder (Santiago, 6/12: «aprovechar los clientes y los contactos
// que ya tenemos, que los pagamos encima porque los trajo Meta: enviarles justo cuando quieren, por ejemplo cuando
// cobran, o ahora en Navidad»).
//
// Si el último mensaje del cliente promete una fecha («cuando cobre», «cobro el 10», «te aviso el lunes», «la semana
// que viene», «a principio de mes», «el aguinaldo»), ese día le llega UN mensaje con la foto de lo que charlamos
// (Trío o Kit) y el botón «Sí, quiero». Cuidados (los mismos de la promo de la semana):
// - una sola vez por promesa: si no contesta, no se insiste;
// - nunca si escribió después (la charla siguió), si tiene un pedido sin entregar, si pidió la baja o «no me manden
//   promos», ni si en los últimos 2 días le escribimos algo o le llegó una promo;
// - nunca a los bloqueados.
// Se marca como promo (id «promo.vuelta.…»), así la promo de la semana no le cae encima los días siguientes.
const db = async () => (await import("./prisma")).prisma;
import { automaticoActivo, bloqueoAutomatico } from "./automaticos";
import { primerNombre } from "./whatsapp-interactivo";
import { PLANTILLA_PROMO, CUERPO_PROMO, BOTON_SI, BOTON_AHORA_NO, BOTON_NO_PROMOS, PLANTILLA_PROMO_LEADS, CUERPO_PROMO_LEADS } from "./promo-semanal";
import { frenarSiEsAgente } from "./envio-bloqueado";

const GRAPH = "https://graph.facebook.com/v21.0";
const NUNCA = ["5493515642516", "5493516147881"];
const SITIO = "https://www.acopiosaludable.com";
const DIA_MS = 864e5;

/** Lo que dispara la vuelta: promete comprar más adelante con una fecha que se puede calcular. */
export const PROMESA =
  /(cuando cobr|cobro (el|a fin|a principio|la semana)|me pagan|cuando me paguen|cuando tenga (la )?plata|aguinaldo|principio(s)? de mes|fin de mes|el mes que viene|(te|les) (aviso|escribo|confirmo)|(compro|pido|encargo|hablamos|veo) (el|la|después|despues|en)|la semana que viene|la pr[oó]xima semana|la otra semana|en enero|despu[eé]s de las fiestas)/i;

const DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const sinAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Fecha (00 h de Argentina) en formato AAAA-MM-DD, a partir de un instante. */
export function diaAR(ms: number): string {
  return new Date(ms - 3 * 3600_000).toISOString().slice(0, 10);
}
const desdeDia = (dia: string) => Date.parse(`${dia}T12:00:00-03:00`);
const sumar = (dia: string, n: number) => diaAR(desdeDia(dia) + n * DIA_MS);
/** Domingo no se escribe: pasa al lunes. */
const habil = (dia: string) => (new Date(desdeDia(dia)).getUTCDay() === 0 ? sumar(dia, 1) : dia);

/**
 * Qué día volver a escribirle, según lo que prometió. null si no promete nada con fecha.
 * - «cobro el 10», «el 5 cobro»: ese día (este mes o el que viene).
 * - «te aviso el lunes»: el día siguiente a ese lunes (le damos el día para que escriba él).
 * - «la semana que viene»: el martes siguiente.
 * - «a principio de mes», «a fin de mes», «el mes que viene»: el 2 del mes que viene.
 * - «aguinaldo»: el 19/12 (si ya pasó, el 2 del mes que viene).
 * - «cuando cobre» sin fecha: en los primeros 5 días del mes, 3 días después; en diciembre antes del 18, el 19/12
 *   (aguinaldo y jubilados); si no, el 2 del mes que viene.
 * - «en enero», «después de las fiestas»: el 5/1.
 */
export function fechaVuelta(texto: string, enviadoMs: number): string | null {
  const t = sinAcento(texto);
  if (!PROMESA.test(t)) return null;
  const hoy = diaAR(enviadoMs);
  const [anio, mes, dia] = hoy.split("-").map(Number);
  const mesQueViene = (d: number) => {
    const m = mes === 12 ? 1 : mes + 1;
    const a = mes === 12 ? anio + 1 : anio;
    return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };
  let r: string | null = null;
  const nro = t.match(/(?:\bel|\bdia|cobro el|cobro|el dia)\s+(\d{1,2})\b(?!\s*(kg|kilo|gr|mil|pesos|\$|de (enero|febrero)))/);
  const diaSemana = DIAS.findIndex((d, i) => i > 0 && new RegExp(`\\b${d}\\b`).test(t));
  if (/en enero|despues de las fiestas/.test(t)) r = `${mes === 12 ? anio + 1 : anio}-01-05`;
  else if (nro && /cobr|pag|plata|el \d{1,2}\b/.test(t) && +nro[1] >= 1 && +nro[1] <= 31) {
    const d = +nro[1];
    r = d > dia ? `${anio}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}` : mesQueViene(d);
  } else if (diaSemana > 0) {
    const hoySem = new Date(desdeDia(hoy)).getUTCDay();
    const faltan = ((diaSemana - hoySem + 7) % 7) || 7;
    r = sumar(hoy, faltan + 1);
  } else if (/la semana que viene|la proxima semana|la otra semana/.test(t)) {
    const hoySem = new Date(desdeDia(hoy)).getUTCDay();
    r = sumar(hoy, ((1 - hoySem + 7) % 7 || 7) + 1);
  } else if (/aguinaldo/.test(t)) r = mes === 12 && dia < 19 ? `${anio}-12-19` : mesQueViene(2);
  else if (/principio(s)? de mes|fin de mes|el mes que viene/.test(t)) r = mesQueViene(2);
  else if (/cuando cobr|me pagan|cuando me paguen|cuando tenga (la )?plata/.test(t)) {
    if (dia <= 5) r = sumar(hoy, 3);
    else if (mes === 12 && dia < 18) r = `${anio}-12-19`;
    else r = mesQueViene(2);
  }
  if (!r) return null;
  // Nunca antes de 2 días ni más de 45 días después.
  const dif = (desdeDia(r) - desdeDia(hoy)) / DIA_MS;
  if (dif < 2 || dif > 45) return null;
  return habil(r);
}

type Fila = { telefono: string; nombre: string | null; texto: string; fecha: Date; kit: boolean; compro: boolean };

/** Quiénes tienen la vuelta hoy (o en los 2 días anteriores, por si un día no corrió). */
export async function candidatosVuelta(ahoraMs = Date.now()): Promise<(Fila & { dia: string })[]> {
  const prisma = await db();
  const filas = await prisma.$queryRaw<Fila[]>`
    SELECT c."telefono", c."nombre", u."texto", u."fecha",
      EXISTS (SELECT 1 FROM "WhatsappMensaje" k WHERE k."telefono" = c."telefono" AND k."texto" ILIKE '%Kit Regalo%') AS "kit",
      EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10) AND o."estado" = 'ENTREGADO') AS "compro"
    FROM "WhatsappConversacion" c
    JOIN LATERAL (SELECT m."texto", m."fecha" FROM "WhatsappMensaje" m WHERE m."telefono" = c."telefono" AND m."de" = 'cliente'
                  ORDER BY m."fecha" DESC LIMIT 1) u ON true
    WHERE c."baja" = false AND c."prospecto" IS NULL AND c."telefono" ~ '^[0-9]+$' AND c."estado" <> 'persona'
      AND NOT (c."telefono" = ANY(${NUNCA}))
      AND u."fecha" > now() - interval '46 days' AND u."fecha" < now() - interval '36 hours'
      -- Pedido sin entregar o comprado después de la promesa: no.
      AND NOT EXISTS (SELECT 1 FROM "Order" o WHERE right(regexp_replace(o."telefono", '[^0-9]', '', 'g'), 10) = right(c."telefono", 10)
                        AND o."estado" <> 'CANCELADO' AND (o."estado" <> 'ENTREGADO' OR o."createdAt" > u."fecha"))
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" n WHERE n."telefono" = c."telefono" AND n."id" LIKE 'promo-no.%')
      -- Una vuelta por promesa, y nada nuestro en los últimos 2 días.
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" v WHERE v."telefono" = c."telefono" AND v."id" LIKE 'promo.vuelta.%' AND v."fecha" > u."fecha")
      AND NOT EXISTS (SELECT 1 FROM "WhatsappMensaje" a WHERE a."telefono" = c."telefono" AND a."de" IN ('bot', 'persona') AND a."fecha" > now() - interval '2 days')`;
  const hoy = diaAR(ahoraMs);
  const out: (Fila & { dia: string })[] = [];
  for (const f of filas) {
    const dia = fechaVuelta(f.texto, new Date(f.fecha).getTime());
    if (!dia) continue;
    if (dia <= hoy && dia >= sumar(hoy, -2)) out.push({ ...f, dia });
  }
  return out;
}

/** Lo que va en {{2}} de la plantilla y la foto de arriba. */
export function ofertaVuelta(kit: boolean): { titulo: string; imagen: string; contexto: string } {
  return kit
    ? {
        titulo: "el Kit Regalo de Navidad que nos consultaste: 10 kg de frutos secos + balanza a $99.000",
        imagen: `${SITIO}/img/kit/kit-regalo-navidad.jpg?v=3`,
        contexto: "Volvemos a escribirle porque dijo que compraba cuando pudiera. Si dice que sí, seguí el flujo del Kit (zona, Lo quiero).",
      }
    : {
        titulo: "el Trío de frutos secos que nos consultaste: 3 kilos (mix con cajú, dátiles y pasas) a $24.000",
        imagen: `${SITIO}/img/galeria/combo-trio-de-frutos-secos.jpg`,
        contexto: "Volvemos a escribirle porque dijo que compraba cuando cobrara. Si dice que sí, armá el Trío (c-trio-de-frutos-secos) y pedí o confirmá la dirección.",
      };
}

async function enviar(tel: string, nombre: string, compro: boolean, o: ReturnType<typeof ofertaVuelta>): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const id = process.env.WHATSAPP_PHONE_ID;
  if (!token || !id) return { ok: false, error: "faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_ID" };
  await frenarSiEsAgente();
  const res = await fetch(`${GRAPH}/${id}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: tel,
      type: "template",
      template: {
        name: compro ? PLANTILLA_PROMO : PLANTILLA_PROMO_LEADS,
        language: { code: "es_AR" },
        components: [
          { type: "header", parameters: [{ type: "image", image: { link: o.imagen } }] },
          { type: "body", parameters: [{ type: "text", text: nombre }, { type: "text", text: o.titulo }] },
        ],
      },
    }),
  }).catch(() => null);
  if (res?.ok) return { ok: true };
  return { ok: false, error: res ? `${res.status} ${(await res.text()).slice(0, 300)}` : "sin respuesta" };
}

/** Manda las vueltas del día. `simular`: solo dice a quién le saldría. */
export async function correrVueltas(opts: { simular?: boolean } = {}): Promise<{ enviados: string[]; fallidos: number; error?: string; candidatos: number }> {
  const lista = await candidatosVuelta();
  if (opts.simular) return { enviados: lista.map((c) => `${c.nombre ?? c.telefono.slice(-4)} (${c.dia}: «${c.texto.slice(0, 40)}»)`), fallidos: 0, candidatos: lista.length };
  const enviados: string[] = [];
  let fallidos = 0;
  let error: string | undefined;
  const prisma = await db();
  for (const c of lista.slice(0, 40)) {
    // 14/12: un automático sin respuesta y no sale otro; nunca a quien atiende Santiago o tiene un pedido sin entregar.
    if (!automaticoActivo("vueltas") || (await bloqueoAutomatico(c.telefono))) { continue; }
    const nombre = primerNombre(c.nombre) || "¿cómo estás?";
    const o = ofertaVuelta(c.kit);
    const r = await enviar(c.telefono, nombre, c.compro, o);
    if (r.ok) {
      const cuerpo = (c.compro ? CUERPO_PROMO : CUERPO_PROMO_LEADS).replace("{{1}}", nombre).replace("{{2}}", o.titulo);
      const texto =
        `[Promo semanal] ${cuerpo} [Botones: ${BOTON_SI} · ${BOTON_AHORA_NO} · ${BOTON_NO_PROMOS}] ` +
        `[Para el vendedor: ${o.contexto} Había dicho: «${c.texto.slice(0, 120)}».]`;
      await prisma.$executeRaw`INSERT INTO "WhatsappMensaje" ("id", "telefono", "de", "texto") VALUES (${`promo.vuelta.${c.telefono}.${Date.now()}`}, ${c.telefono}, 'bot', ${texto})`;
      enviados.push(c.nombre ?? c.telefono.slice(-4));
    } else {
      fallidos++;
      error ??= r.error;
    }
    await new Promise((ok) => setTimeout(ok, 400));
  }
  return { enviados, fallidos, error, candidatos: lista.length };
}
