// La página de la copia: un solo archivo HTML con los datos adentro. No pide nada a internet (la CSP lo prohíbe),
// así que abre igual con el wifi apagado.
import { ESTADOS, numero, type ClienteCopia, type DatosCopia } from "./armar";

// Dentro de <script>, un «<» de un mensaje de cliente podría cerrar la etiqueta: va escapado.
export const jsonSeguro = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

const ESTILO = String.raw`
:root{color-scheme:light;--v:#10251C;--m:#5b6b62;--l:#dfe7e1;--f:#F1F6F2}
*{box-sizing:border-box}body{margin:0;font:16px/1.45 -apple-system,system-ui,"Segoe UI",sans-serif;background:var(--f);color:var(--v)}
header{position:sticky;top:0;background:var(--v);color:#fff;padding:14px 20px;z-index:2}
header h1{font-size:18px;margin:0}header p{margin:2px 0 10px;font-size:14px;opacity:.85}
#q{width:100%;font:inherit;padding:11px 14px;border:0;border-radius:10px}
nav{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
nav button{font:inherit;font-size:14px;border:1px solid #ffffff55;background:none;color:#fff;border-radius:99px;padding:6px 14px;cursor:pointer}
nav button[aria-pressed=true]{background:#fff;color:var(--v);font-weight:600}
main{max-width:980px;margin:0 auto;padding:16px 20px 60px}
.t{background:#fff;border:1px solid var(--l);border-radius:12px;margin-bottom:10px;overflow:hidden}
summary{cursor:pointer;padding:12px 16px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;list-style:none}
summary::-webkit-details-marker{display:none}summary b{font-size:16px}
.m{color:var(--m);font-size:14px}.d{margin-left:auto}.c{padding:0 16px 14px;border-top:1px solid var(--l)}
.c h3{font-size:14px;margin:14px 0 6px}a{color:#0b6b45}
.p{padding:8px 0;border-bottom:1px solid var(--l);white-space:pre-line}
.g{max-width:80%;width:fit-content;margin:6px 0;padding:8px 12px;border-radius:12px;background:var(--f);white-space:pre-wrap;overflow-wrap:anywhere}
.g.n{margin-left:auto;background:#d9f2e3}.g small{display:block;color:var(--m);font-size:12px}
table{width:100%;border-collapse:collapse;background:#fff}td{padding:8px 10px;border-bottom:1px solid var(--l)}td:last-child{text-align:right;white-space:nowrap}
#mas{font:inherit;display:block;margin:16px auto;padding:10px 20px;border:1px solid var(--v);border-radius:99px;background:none;cursor:pointer}`;

const PROGRAMA = String.raw`
"use strict";
const D = JSON.parse(document.getElementById("datos").textContent);
const $ = (id) => document.getElementById(id);
const sin = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plata = (n) => "$" + Math.round(n).toLocaleString("es-AR");
const F = new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Cordoba", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const fecha = (t) => F.format(new Date(t));
// Todo se escribe como texto (textContent): lo que mandó un cliente nunca se interpreta como código.
function el(tag, clase, ...hijos) { const e = document.createElement(tag); if (clase) e.className = clase; e.append(...hijos.filter((h) => h !== null && h !== "")); return e; }
function tel(t) { const d = t.replace(/\D/g, ""); if (!d) return ""; const a = el("a", "", t); a.href = "tel:" + (d.length > 10 ? "+" : "") + d; return a; }
const texto = (c) => sin([c.n, c.t, c.t.replace(/\D/g, ""), c.d, c.e, ...c.p.map((p) => p.c + " " + Number(p.c.replace(/\D/g, "")) + " " + p.l + " " + (p.o || ""))].join(" "));
D.c.forEach((c) => { c.b = texto(c); });
const abiertos = D.c.flatMap((c) => c.p.filter((p) => p.a).map((p) => ({ c, p }))).sort((a, b) => b.p.f - a.p.f);
let vista = abiertos.length ? "abiertos" : "clientes", tope = 60;

function detallePedido(p) {
  return el("div", "p", el("b", "", p.c), " · " + p.s + " · " + fecha(p.f) + "\n" + p.l + "\nTotal " + plata(p.v) + (p.g ? " · pagado" : p.a ? " · a cobrar" : "") + (p.m ? " · " + p.m : "") + (p.o ? "\n" + p.o : ""));
}
function tarjeta(c, titulo, derecha) {
  const s = el("summary", "", el("b", "", titulo), el("span", "m", tel(c.t)), el("span", "m d", derecha));
  const d = el("details", "t", s);
  d.addEventListener("toggle", () => {
    if (!d.open || d.dataset.ok) return;
    d.dataset.ok = "1";
    const x = el("div", "c");
    if (c.d) x.append(el("h3", "", "Dirección"), c.d);
    if (c.x) x.append(el("h3", "", "Pidió no recibir mensajes"));
    if (c.p.length) x.append(el("h3", "", "Pedidos"), ...c.p.map(detallePedido));
    if (c.w.length) x.append(el("h3", "", "Charla de WhatsApp"), ...c.w.map((m) => el("div", "g" + (m[0] ? " n" : ""), m[1], el("small", "", fecha(m[2])))));
    d.append(x);
  });
  return d;
}
function pintar() {
  const q = sin($("q").value).trim(), palabras = q.split(/\s+/).filter(Boolean), numeros = q.replace(/[\s()+-]/g, "");
  const va = (b) => palabras.every((p) => b.includes(p)) || (/^\d{6,}$/.test(numeros) && b.includes(numeros));
  document.querySelectorAll("nav button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === vista)));
  let filas;
  if (vista === "abiertos") filas = abiertos.filter((x) => va(x.c.b)).map((x) => () => tarjeta(x.c, x.p.c + " · " + (x.c.n || "Sin nombre"), x.p.s + " · " + plata(x.p.v)));
  else if (vista === "clientes") {
    let cs = D.c.filter((c) => va(c.b));
    // Si no aparece por nombre, teléfono o pedido, se busca adentro de las charlas.
    if (q.length > 2 && !cs.length) cs = D.c.filter((c) => c.w.some((m) => sin(m[1]).includes(q)));
    filas = cs.map((c) => () => tarjeta(c, c.n || "Sin nombre", (c.p.length ? c.p.length + (c.p.length === 1 ? " pedido · " : " pedidos · ") : "") + fecha(c.u)));
  } else filas = D.r.filter((r) => palabras.every((p) => sin(r[0]).includes(p))).map((r) => () => el("tr", "", el("td", "", r[0]), el("td", "", plata(r[1]))));
  const lista = filas.slice(0, tope).map((f) => f());
  $("lista").replaceChildren(...(vista === "precios" ? [el("table", "", el("tbody", "", ...lista))] : lista));
  $("cuantos").textContent = filas.length ? "" : "No hay nada con esa búsqueda.";
  $("mas").hidden = filas.length <= tope;
}
document.querySelectorAll("nav button").forEach((b) => b.addEventListener("click", () => { vista = b.dataset.v; tope = 60; pintar(); }));
$("q").addEventListener("input", () => { tope = 60; pintar(); });
$("mas").addEventListener("click", () => { tope += 200; pintar(); });
const dias = Math.floor((Date.now() - D.f) / 864e5);
$("fecha").textContent = "Copia del " + fecha(D.f) + (dias > 1 ? " (hace " + dias + " días)" : "") + ". Funciona sin internet.";
pintar();`;

export function pagina(d: DatosCopia, cs: ClienteCopia[]): string {
  const datos = {
    f: d.fecha.getTime(),
    c: cs.map((c) => ({
      n: c.nombre, t: c.telefono, d: c.direccion, e: c.email, x: c.baja ? 1 : 0, u: c.ultimo.getTime(),
      p: [...c.pedidos].reverse().map((p) => ({
        c: numero(p.id), s: ESTADOS[p.estado] ?? p.estado, a: p.estado !== "ENTREGADO" && p.estado !== "CANCELADO" ? 1 : 0, f: p.createdAt.getTime(), v: p.total, g: p.pagadoAt ? 1 : 0, o: p.notas ?? "",
        m: p.medioPago === "AL_RECIBIR" ? "paga al recibir" : p.medioPago === "TRANSFERENCIA" ? "transferencia" : "Mercado Pago",
        l: p.items.map((i) => `${i.cantidad}× ${i.producto} ${i.presentacion}`.trim()).join("\n"),
      })),
      w: [...c.mensajes].sort((a, b) => a.fecha.getTime() - b.fecha.getTime()).map((m) => [m.de === "cliente" ? 0 : 1, m.texto, m.fecha.getTime()]),
    })),
    r: d.precios.filter((p) => p.enVenta).map((p) => [`${p.producto} ${p.presentacion}`.trim(), p.precio]),
  };
  return `<!doctype html>
<html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Acopio sin internet</title><style>${ESTILO}</style></head><body>
<header><h1>Acopio sin internet</h1><p id="fecha"></p>
<input id="q" type="search" placeholder="Buscar por nombre, teléfono, número de pedido o producto" aria-label="Buscar">
<nav><button data-v="abiertos">Pedidos abiertos</button><button data-v="clientes">Clientes y charlas</button><button data-v="precios">Precios</button></nav></header>
<main><p id="cuantos" class="m"></p><div id="lista"></div><button id="mas" hidden>Ver más</button></main>
<script type="application/json" id="datos">${jsonSeguro(datos)}</script>
<script>${PROGRAMA}</script>
</body></html>
<!-- fin de la copia -->
`;
}
