// Piezas del 29/11/2026 (Juli). Verificado hoy 29/11 en la web:
// /combos/navidad-dulce (200, InStock) $23.500: nuez mariposa extra light 250 g ($8.200) + garrapiñada de maní 500 g ($6.500)
// + mix clásico con cajú y girasol 500 g ($5.900) + pasas de uva negras sin semilla 500 g ($3.000) + bolsa regalo navideña ($2.000)
// → sueltos $25.600. Política: sin compra mínima en Carlos Paz, envío $3.000; nada de «sin cargo». Sin medio de pago, sin salud, sin «sin TACC».
// Uso: node scripts/piezas-2026-11-29-juli.mjs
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
const chips = (fs, ts) => `<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">${ts.map(t => `<span style="background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:10px 22px;font:800 ${fs}px Fig;white-space:nowrap">${t}</span>`).join("")}</div>`;
const sub = "#C9D6CF";
const foto = (src, w, h, o = "50% 55%", z = 1.35) => `<div class="foto" style="width:${w}px;height:${h}px;border-radius:22px"><img class="real" src="../../reales/${src}" style="object-position:${o};transform:scale(${z});transform-origin:${o}"></div>`;
const fotos = (w, h) => `<div style="display:flex;gap:14px">${foto("real-nuez.jpg", w, h, "60% 85%", 1.7)}${foto("real-mix-500.jpg", w, h)}${foto("real-pasas.jpg", w, h)}</div>`;
const ITEMS = [["250 g", "nuez mariposa"], ["500 g", "garrapiñada de maní"], ["500 g", "mix clásico con cajú y girasol"], ["500 g", "pasas de uva"], ["+", "bolsa regalo navideña"]];
const lista = (w, gf, tf) => `<div style="width:${w}px;background:rgba(255,255,255,.07);border-radius:24px;padding:12px 30px;text-align:left">${ITEMS.map(([g, t], i) => `<div style="display:flex;align-items:baseline;gap:22px;padding:7px 0;${i < ITEMS.length - 1 ? "border-bottom:1px solid rgba(255,255,255,.12)" : ""}"><span style="font:800 ${gf}px/1 Brico;color:var(--amarillo);min-width:${gf * 2.9}px">${g}</span><span style="font:700 ${tf}px/1.2 Fig">${t}</span></div>`).join("")}</div>`;
const precio = (fs, sf) => `<div style="display:flex;align-items:center;gap:22px;justify-content:center"><span style="font:800 ${sf}px Fig;color:${sub};text-decoration:line-through">Sueltos $25.600</span><span style="font:800 ${fs}px/1 Brico;color:var(--amarillo);letter-spacing:-.03em">$23.500</span></div>`;
const COND = ["Sin compra mínima en Carlos Paz", "Listo para regalar"];
const NOTA = "Juli 29/11/2026 · /combos/navidad-dulce $23.500 verificado 29/11 (200, InStock)";
const p = {};
p["2026-11-29-navidad-dulce-post-1080"] = [1080, 1080, doc(1080, 1080, `${NOTA} · NAVIDAD_DULCE_FEED_V01`, `<div class="c" style="background:var(--verde)"><div class="col" style="padding:0 50px;color:#fff"><div class="logo" style="color:#fff;font-size:26px">${logoA}Acopio Saludable</div>
<div style="font:800 34px Fig;color:${sub};margin-top:8px">Navidad dulce</div>
<h1 style="font-size:78px;margin-top:0">El regalo para el que<br><span style="color:var(--amarillo)">no sabés qué llevar</span></h1>
<div style="margin-top:12px">${fotos(250, 150)}</div>
<div style="margin-top:12px">${lista(800, 30, 26)}</div>
<div style="margin-top:10px">${precio(88, 30)}</div>
<div style="margin-top:8px">${chips(22, COND)}</div>
${btn(940, 64, 30, "Pedilo: WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);margin-top:10px")}
<div style="font:700 18px Fig;color:${sub};margin-top:8px">Envío en Carlos Paz $3.000 · reparto de lunes a sábado</div></div></div>`)];
p["2026-11-29-navidad-dulce-historia-1920"] = [1080, 1920, doc(1080, 1920, `${NOTA} · NAVIDAD_DULCE_STORY_V01 · zona segura 250/300`, `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${logoA}Acopio Saludable</div>
<div style="font:800 46px Fig;color:${sub};margin-top:20px">Navidad dulce</div>
<h1 style="font-size:104px;margin-top:4px">¿Amigo invisible?<br><span style="color:var(--amarillo)">Resuelto.</span></h1>
<div style="margin-top:24px">${fotos(300, 240)}</div>
<div style="margin-top:22px">${lista(960, 38, 34)}</div>
<div style="margin-top:22px">${precio(120, 38)}</div>
<div style="margin-top:18px">${chips(28, COND)}</div>
${btn(960, 90, 38, "Pedilo: WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);margin-top:20px")}
<div style="font:700 24px Fig;color:${sub};margin-top:12px">Pedí hoy y sale en el reparto del lunes · envío $3.000</div></div></div>`)];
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
