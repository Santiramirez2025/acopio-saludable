// Piezas del 30/11/2026 (Juli). Verificado hoy 30/11 en la web (/combos 200 y /lista-precios.csv 200):
// Trío de la mañana $24.000 por 3 kg: mix clásico con cajú y girasol 1 kg ($11.500) + avena arrollada fina 1 kg
// + granola tradicional 1 kg → sueltos $29.700 (según /combos). Pasas de uva negras sin semilla 1 kg $5.900.
// Política (PRIORIDAD panel 23/11): sin compra mínima en Carlos Paz, envío $3.000; nada de «sin cargo».
// Sin medio de pago, sin salud ni «sin TACC». Sin dátiles (sin stock).
// Uso: node scripts/piezas-2026-11-30-juli.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;
const pas = readFileSync(DIR + "fuentes/2026-11-05-pasas-historia.html", "utf8");
const logoV = pas.match(/<svg.*?<\/svg>/s)[0];
const wa = pas.match(/<div class="btn"[^>]*>(<svg.*?<\/svg>)/s)[1];
const logoA = logoV.replace(/#10251C/g, "#FFC83D").replace(/fill="#fff"/, 'fill="#10251C"');
const doc = (w, h, nota, b) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="acopio-piezas.css"><style>body,.c{width:${w}px;height:${h}px}.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.col>*{flex:none}</style></head><body><!-- ${nota} -->${b}</body></html>`;
const btn = (w, h, t, txt, st = "") => `<div class="btn" style="width:${w}px;height:${h}px;font-size:${t}px;${st}">${wa}${txt}</div>`;
const chips = (fs, fondo, color, ts) => `<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${ts.map(t => `<span style="background:${fondo};color:${color};border-radius:999px;padding:10px 22px;font:800 ${fs}px Fig;white-space:nowrap">${t}</span>`).join("")}</div>`;
const COND = ["Sin compra mínima en Carlos Paz", "Te lo llevamos a tu casa"];
const sub = "#C9D6CF";
const pie = (fs) => `<div style="font:700 ${fs}px Fig;color:${sub}">Envío en Carlos Paz $3.000 · reparto de lunes a sábado</div>`;
const NOTA = "Juli 30/11/2026 · precios verificados 30/11 en la web";
const p = {};
// ---------- TRÍO DE LA MAÑANA ----------
const foto = (src, pos, w, h) => `<div class="foto" style="width:${w}px;height:${h}px;border-radius:22px"><img class="real" src="${src}" style="object-position:${pos}"></div>`;
const tipo = (txt, w, h) => `<div style="width:${w}px;height:${h}px;border-radius:22px;background:var(--amarillo);color:var(--verde);display:flex;align-items:center;justify-content:center;font:800 ${Math.round(Math.min(w, h * 1.6) / 6)}px/1.02 Brico;text-align:center">${txt}</div>`;
const celda = (inner, t, fs) => `<div>${inner}<div style="font:800 ${fs}px/1.15 Fig;margin-top:8px;color:#fff">${t}<br><span style="color:var(--amarillo)">1 kg</span></div></div>`;
const trio = (w, h, fs) => `<div style="display:grid;grid-template-columns:repeat(3,${w}px);gap:16px">${celda(foto("../../reales/real-mix.jpg", "50% 62%;transform:scale(1.5);transform-origin:50% 62%", w, h), "Mix con cajú<br>y girasol", fs)}${celda(tipo("Avena<br>arrollada", w, h), "Avena<br>arrollada fina", fs)}${celda(foto("../../reales/real-granola.jpg", "50% 55%;transform:scale(1.4);transform-origin:50% 55%", w, h), "Granola<br>tradicional", fs)}</div>`;
const juntos = (fs) => `<div style="display:inline-flex;align-items:center;gap:14px;font:800 ${fs}px Fig;color:#fff"><span style="text-decoration:line-through;color:${sub}">Sueltos $29.700</span><span>→</span><span style="background:var(--amarillo);color:var(--verde);padding:4px 16px;border-radius:12px">Juntos $24.000</span></div>`;
p["2026-11-30-trio-manana-post-1080-v02"] = [1080, 1080, doc(1080, 1080, `${NOTA} · TRIO_MANANA_FEED_V02`, `<div class="c" style="background:var(--verde)"><div class="col" style="padding:0 50px;color:#fff"><div class="logo" style="color:#fff;font-size:28px">${logoA}Acopio Saludable</div>
<div style="font:800 38px Fig;color:${sub};margin-top:12px">Trío de la mañana · 3 kg</div>
<h1 style="font-size:84px;margin-top:2px">Mix, avena y granola<br><span style="color:var(--amarillo)">$24.000 los tres</span></h1>
<div style="margin-top:16px">${trio(290, 200, 24)}</div>
<div style="margin-top:16px">${juntos(32)}</div>
<div style="margin-top:14px">${chips(24, "rgba(255,255,255,.12)", "#fff", COND)}</div>
${btn(940, 70, 32, "Pedilo: WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);margin-top:14px")}
<div style="margin-top:10px">${pie(19)}</div></div></div>`)];
p["2026-11-30-trio-manana-historia-1920-v02"] = [1080, 1920, doc(1080, 1920, `${NOTA} · TRIO_MANANA_STORY_V02 · zona segura 250/300`, `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${logoA}Acopio Saludable</div>
<div style="font:800 50px Fig;color:${sub};margin-top:22px">Trío de la mañana · 3 kg</div>
<h1 style="font-size:112px;margin-top:4px">Mix, avena<br>y granola<br><span style="color:var(--amarillo)">$24.000</span></h1>
<div style="margin-top:26px">${trio(300, 300, 30)}</div>
<div style="margin-top:24px">${juntos(38)}</div>
<div style="margin-top:20px">${chips(28, "rgba(255,255,255,.12)", "#fff", COND)}</div>
${btn(960, 90, 38, "Pedilo: WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);margin-top:22px")}
<div style="margin-top:14px">${pie(24)}</div></div></div>`)];

// ---------- PASAS (historia de la noche) ----------
p["2026-11-30-pasas-5900-historia-1920"] = [1080, 1920, doc(1080, 1920, `${NOTA} · PASAS_5900_STORY_V01 · zona segura 250/300`, `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${logoA}Acopio Saludable</div>
<div style="font:800 50px Fig;color:${sub};margin-top:22px">¿Este año hacés el pan dulce?</div>
<h1 style="font-size:116px;margin-top:6px">Pasas de uva<br><span style="color:var(--amarillo)">$5.900 el kilo</span></h1>
<div style="margin-top:30px">${foto("../../reales/real-pasas.jpg", "50% 55%;transform:scale(1.3);transform-origin:50% 55%", 860, 620)}</div>
<div style="font:800 40px Fig;margin-top:26px">Negras, sin semilla · fraccionadas en el día</div>
<div style="margin-top:22px">${chips(28, "rgba(255,255,255,.12)", "#fff", COND)}</div>
${btn(960, 90, 38, "Pedilas: WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);margin-top:22px")}
<div style="margin-top:14px">${pie(24)}</div></div></div>`)];

const nav = await chromium.launch();
for (const [base, [w, h, html]] of Object.entries(p)) {
  const src = `${DIR}fuentes/${base}.html`; writeFileSync(src, html);
  const pg = await nav.newPage({ viewport: { width: w, height: h } });
  await pg.goto(`file://${src}`); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
  const [top, bottom] = await pg.evaluate(() => { const r = [...document.querySelectorAll(".col > *")].map(e => e.getBoundingClientRect()); return [Math.min(...r.map(x => x.top)), Math.max(...r.map(x => x.bottom))]; });
  await pg.screenshot({ path: `${DIR}${base}.jpg`, type: "jpeg", quality: 85 });
  console.log(base, "contenido:", Math.round(top), "-", Math.round(bottom), "/", h);
}
await nav.close();
