// Freno por origen para rutas públicas que escriben (medición, formularios): tantos pedidos por IP
// en una ventana de tiempo. Vive en memoria de la instancia, así no le suma consultas a la base por
// cada visita: es un tope por instancia de Vercel, no un contador global. Alcanza para que nadie
// llene una tabla desde una sola máquina sin esfuerzo; contra un ataque distribuido grande hace falta
// un WAF, no esto.

import { timingSafeEqual } from "node:crypto";

type Ventana = { n: number; hasta: number };
const ventanas = new Map<string, Ventana>();
const MAX_CLAVES = 5000;

/** true si este origen todavía tiene cupo en la ventana (cuenta el intento); false si hay que frenarlo. */
export function admiteFreno(clave: string, max: number, ventanaMs: number, ahora = Date.now()): boolean {
  let v = ventanas.get(clave);
  if (!v || v.hasta <= ahora) {
    if (ventanas.size >= MAX_CLAVES) limpiar(ahora);
    v = { n: 0, hasta: ahora + ventanaMs };
    ventanas.set(clave, v);
  }
  v.n += 1;
  return v.n <= max;
}

function limpiar(ahora: number) {
  for (const [k, v] of ventanas) if (v.hasta <= ahora) ventanas.delete(k);
  // Si siguen todas vivas (ataque con muchas IPs), se vacía: mejor dejar pasar un rato que crecer sin tope.
  if (ventanas.size >= MAX_CLAVES) ventanas.clear();
}

/** IP del visitante según Vercel (x-forwarded-for la pone el proxy, el cliente no la elige). */
export function ipDe(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  const ip = (xff?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "").trim();
  return ip || "desconocida";
}

/**
 * Tope global de la medición: cuántos eventos por minuto acepta la tienda entera, contados en la base
 * (que sí es compartida entre instancias). Hoy el sitio registra decenas de eventos por DÍA; 300 por
 * minuto deja margen a un pico real (una publicación viral) y acota cuánto puede crecer la tabla si
 * alguien la quiere llenar desde muchas IPs.
 */
export const MEDICION_MAX_MINUTO = 300;
export function admiteMedicion(eventosUltimoMinuto: number): boolean {
  return eventosUltimoMinuto < MEDICION_MAX_MINUTO;
}

/**
 * Rutas públicas que disparan algo caro o hacia afuera, por IP y por instancia:
 * - POST /api/pedidos crea un pedido y manda un mail al email que escriba quien lo envía (Resend, con
 *   nuestro dominio) más el aviso de venta a Santiago. Sin tope, un script usa la tienda para mandar mails
 *   a terceros y llena la base de pedidos falsos. Hoy entra cerca de un pedido web por día: 6 intentos en
 *   10 minutos desde una IP alcanzan para quien se equivoca y reintenta.
 * - POST /api/asistente llama a la IA (se paga por mensaje). Pasado el tope no se corta la charla: contesta
 *   el asistente de reglas, que no gasta. 30 mensajes en 10 minutos es más de lo que escribe una persona.
 */
export const PEDIDOS_MAX_POR_IP = 6;
export const ASISTENTE_IA_MAX_POR_IP = 30;
export const VENTANA_PUBLICA_MS = 10 * 60_000;

/**
 * GET /api/lista-precios arma una imagen con fotos (sharp + placa): es lo más caro que se puede pedir sin sesión.
 * La CDN sirve casi todo; a la función llegan solo los fallos de caché (2 placas por hora y por región). 20 en 10
 * minutos por IP deja margen de sobra a Meta y a quien abre el link, y corta a un script que la pida en bucle.
 */
export const LISTA_PRECIOS_MAX_POR_IP = 20;

/**
 * POST /api/recomendacion (pública, sin sesión): dado un teléfono o email dice si tiene premio por recomendar.
 * Cada consulta recorre todos los pedidos de la base, y la respuesta revela si ese teléfono ya compró y si un
 * amigo suyo compró con su link. El checkout la llama al salir de los campos de contacto (2 a 6 veces por
 * compra). 20 en 10 minutos por IP sobra para quien compra o corrige su número y corta a un script que pruebe
 * una lista de teléfonos. Pasado el tope contesta «sin beneficio»: no cambia lo que se cobra, porque el
 * servidor vuelve a calcular el beneficio al confirmar el pedido.
 */
export const RECOMENDACION_MAX_POR_IP = 20;
export const SIN_BENEFICIO = { pct: 0, texto: null } as const;
export function respuestaRecomendacion<T>(admite: boolean, calcular: () => Promise<T>): Promise<T | typeof SIN_BENEFICIO> {
  return admite ? calcular() : Promise.resolve(SIN_BENEFICIO);
}

/**
 * Freno del login con contraseña, sobre los fallos de los últimos 15 minutos (contados en la base).
 * Por IP corta a quien prueba desde una máquina sin afectar a Santiago; el tope global acota un ataque
 * desde muchas IPs. Hace falta más de una IP para llegar al aviso, así un error de tipeo propio no avisa.
 */
export const LOGIN_MAX_POR_IP = 5;
export const LOGIN_AVISO_TOTAL = 10;
export const LOGIN_MAX_TOTAL = 30;
export function decidirLogin(fallos: { total: number; ip: number }): { admite: boolean; avisar: boolean } {
  return {
    admite: fallos.ip < LOGIN_MAX_POR_IP && fallos.total < LOGIN_MAX_TOTAL,
    avisar: fallos.total + 1 === LOGIN_AVISO_TOTAL, // este fallo es el que llega al umbral: avisa una sola vez
  };
}

/**
 * Códigos para vincular una TV (/api/tv/codigo, ruta pública): cada pedido escribe una fila en la base.
 * Una TV pide uno cada 9 minutos (cada 5 s si falla). Por IP: 10 cada 10 minutos. Global: hasta 60 códigos
 * vivos (los últimos 10 minutos) en toda la tienda, así un script desde muchas IPs no llena la tabla.
 */
export const TV_CODIGO_MAX_POR_IP = 10;
export const TV_CODIGO_VENTANA_MS = 10 * 60_000;
export const TV_CODIGO_MAX_GLOBAL = 60;
export function admiteCodigoTv(codigosUltimos10Min: number): boolean {
  return codigosUltimos10Min < TV_CODIGO_MAX_GLOBAL;
}

/**
 * Pedido de acceso al panel (POST /api/acceso sin código, pública): cada pedido le manda a Santiago un WhatsApp con
 * un link para aprobar. El tope global (5 cada 15 min, en lib/acceso) lo puede agotar una sola máquina y dejarlo
 * afuera, o usarlo para mandarle pedidos falsos hasta que apruebe uno sin mirar. Por IP: 2 cada 15 minutos alcanza
 * para Santiago (pide, y si se le venció, pide otra vez). Consultar el estado con el código no tiene tope: el
 * código tiene 192 bits de azar y el login lo consulta cada pocos segundos.
 */
export const ACCESO_MAX_POR_IP = 2;
export const ACCESO_VENTANA_MS = 15 * 60_000;

/** Compara una firma o clave que llega de afuera con la esperada sin que el tiempo de respuesta delate cuántos caracteres acertó. */
export function igualesSeguro(recibida: string, esperada: string): boolean {
  const a = Buffer.from(String(recibida));
  const b = Buffer.from(String(esperada));
  return a.length === b.length && b.length > 0 && timingSafeEqual(a, b);
}

/** Solo para tests. */
export function _reiniciarFreno() {
  ventanas.clear();
}
