// Piezas del 4/12/2026 (Lucas). Precios verificados hoy 4/12 en la web (200, InStock):
// /combos/trio-de-la-manana $24.000 · /combos/alacena-de-frutos-secos $44.000 · /combos/despensa-4-kilos $30.500 ·
// /producto/LG-DATIL $14.000 (1 kg) · /producto/LG-DATIL-500 $7.200.
// Pedidos: Juli 2/12 y 3/12 (finde largo historia+feed; promo semanal «¿Se te terminó el desayuno?» 1080 para WhatsApp),
// tarea programada (Despensa «sin compra mínima» 1080+1920 y dátiles con carozo). El brief guardado del 3/11 traía precios
// y «sin cargo desde $20.000» que ya no rigen (23/11: envío $3.000 en todo pedido; Despensa $30.500; dátiles $14.000): se usan los vigentes.
// Uso: node scripts/piezas-2026-12-04-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;

const P = { trio: "$24.000", alacena: "$44.000", despensa: "$30.500", datil: "$14.000", datil500: "$7.200" };
const NOTA = "Lucas 4/12/2026 · precios verificados 4/12 en la web · sin aprobar ni publicar";
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#FFC83D"/><g transform="translate(50,50) scale(.78) translate(-50,-50)"><g fill="#10251C"><path transform="translate(36.7,50) rotate(23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/><path transform="translate(63.3,50) rotate(-23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/></g><circle cx="50" cy="68" r="8" fill="#FFC83D"/></g></svg>`;
const WA = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
const doc = (w, h, nota, body) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="acopio-piezas.css"><style>body,.c{width:${w}px;height:${h}px}.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.col>*{flex:none}</style></head><body><!-- ${NOTA} · ${nota} -->${body}</body></html>`;

// Fotos reales de public/img/reales. La avena no tiene foto real → tarjeta tipográfica (igual que las piezas anteriores).
const R = {
  mix: [`real-mix.jpg`, "50% 62%", 1.5], granola: [`real-granola.jpg`, "50% 55%", 1.4], nuez: [`real-nuez.jpg`, "50% 50%", 1.2],
  pasas: [`real-pasas.jpg`, "50% 50%", 1.2], datiles: [`real-datiles-v2.jpg`, "50% 50%", 1.0],
};
const foto = (k, s, rad = 22) => { const [f, pos, sc] = R[k]; return `<div class="foto" style="width:${s}px;height:${s}px;border-radius:${rad}px"><img class="real" src="../../reales/${f}" style="object-position:${pos};transform:scale(${sc});transform-origin:${pos}"></div>`; };
const avena = (s, bg = "var(--amarillo)", fg = "var(--verde)") => `<div style="width:${s}px;height:${s}px;border-radius:22px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font:800 ${Math.round(s / 6)}px/1.02 Brico;text-align:center">Avena<br>arrollada</div>`;
const card = (img, txt, f, color) => `<div>${img}<div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:${color}">${txt}</div></div>`;
const grid = (n, s, cards) => `<div style="display:grid;grid-template-columns:repeat(${n},${s}px);gap:16px">${cards.join("")}</div>`;
const trio = (s, f, c = "#fff") => grid(3, s, [card(foto("mix", s), "1 kg mix con cajú<br>y girasol", f, c), card(avena(s), "1 kg avena<br>arrollada fina", f, c), card(foto("granola", s), "1 kg granola<br>tradicional", f, c)]);

const p = {};
// 1) FINDE LARGO (Juli 2/12 y 3/12) · lo publica Juli el sáb 5/12. Sin medio de pago, sin «sin cargo», sin dátiles,
//    sin prometer domingo 6 ni el feriado del 8/12: solo «reparto el sábado desde las 16».
const findeTxt = (a, b) => `¿Venís a la Villa<br>el finde largo?</h1><div style="font:800 ${a}px/1.15 Fig;color:#fff;margin-top:${b}px">Te lo llevamos a la cabaña o al depto</div>`;
p["2026-12-04-finde-largo-trio-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_FINDE_LARGO_TRIO_FEED_V01 (Juli 2/12 y 3/12, sale sáb 5/12)",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:0 50px;color:#fff"><div class="logo" style="color:#fff;font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:84px;margin-top:16px;color:var(--amarillo)">${findeTxt(34, 10)}
<div style="display:flex;align-items:baseline;gap:18px;margin-top:20px"><span style="font:800 30px Fig;color:#C9D6CF">Trío de la mañana</span><span style="font:800 68px/1 Brico;color:var(--amarillo)">${P.trio}</span><span style="font:800 40px Brico">= 3 kilos</span></div>
<div style="margin-top:18px">${trio(230, 22)}</div>
<div style="display:flex;gap:12px;margin-top:20px"><span class="chip a" style="font-size:24px;padding:10px 22px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:24px;padding:10px 22px">Envío $3.000</span></div>
<div class="btn" style="width:940px;height:72px;font-size:32px;background:var(--amarillo);color:var(--verde);margin-top:16px">${WA}Pedilo: WhatsApp 3541 51-9630</div>
<div style="font:700 22px Fig;color:#C9D6CF;margin-top:10px">Reparto el sábado desde las 16</div></div></div>`)];
p["2026-12-04-finde-largo-trio-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_FINDE_LARGO_TRIO_STORY_V01 (Juli 2/12 y 3/12, sale sáb 5/12) · zona segura 250/300",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:122px;margin-top:30px;color:var(--amarillo)">${findeTxt(48, 18)}
<div style="font:800 46px Fig;color:#C9D6CF;margin-top:46px">Trío de la mañana</div>
<div style="font:800 150px/1 Brico;letter-spacing:-.03em;color:var(--amarillo);margin-top:4px">${P.trio}<span style="color:#fff;font-size:84px"> = 3 kilos</span></div>
<div style="margin-top:30px">${trio(290, 30)}</div>
<div style="display:flex;gap:14px;margin-top:34px"><span class="chip a">Sin compra mínima en Carlos Paz</span></div>
<div style="font:800 38px Fig;margin-top:16px">Envío $3.000 · reparto el sábado desde las 16</div>
<div class="btn" style="width:960px;height:100px;font-size:46px;background:var(--amarillo);color:var(--verde);margin-top:30px">${WA}WhatsApp 3541 51-9630</div></div></div>`)];

// La Alacena lleva mix con cajú SIN girasol: no hay foto real de ese mix, así que solo van nuez y pasas (no se muestra el otro mix).
// 2) PROMO SEMANAL WhatsApp lun 7/12 (Juli 3/12, orden de Martín): «¿Se te terminó el desayuno? Reponelo».
//    Trío $24.000 = 3 kilos y abajo Alacena $44.000. Sin descuento, sin medio de pago, sin «sin cargo», sin dátiles.
p["2026-12-04-reponelo-desayuno-whatsapp-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_REPONELO_DESAYUNO_WA_V01 (Juli 3/12, promo semanal del lun 7/12)",
  `<div class="c" style="background:var(--crema)"><div class="col" style="padding:0 50px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:80px;margin-top:14px">¿Se te terminó<br>el desayuno? <em>Reponelo</em></h1>
<div style="display:flex;align-items:center;gap:26px;margin-top:22px;background:var(--verde);border-radius:30px;padding:20px 26px;color:#fff;width:980px">
<div style="text-align:left;flex:1"><div style="font:800 26px Fig;color:#C9D6CF">Trío de la mañana</div><div style="font:800 84px/1 Brico;letter-spacing:-.03em;color:var(--amarillo);margin-top:4px">${P.trio}</div><div style="font:800 42px Brico;margin-top:2px">= 3 kilos</div><div style="font:700 19px/1.3 Fig;color:#C9D6CF;margin-top:8px">mix con cajú y girasol · avena fina<br>· granola tradicional (1 kg c/u)</div></div>
<div style="display:flex;gap:10px">${foto("mix", 170, 18)}${avena(170)}${foto("granola", 170, 18)}</div></div>
<div style="display:flex;align-items:center;gap:26px;margin-top:16px;background:#fff;border-radius:30px;padding:16px 26px;width:980px;box-shadow:inset 0 0 0 3px rgba(16,37,28,.12)">
<div style="text-align:left;flex:1"><div style="font:800 24px Fig;color:var(--gris)">Alacena de frutos secos · 3 kilos</div><div style="font:800 64px/1 Brico;letter-spacing:-.03em;color:var(--rojo);margin-top:4px">${P.alacena}</div><div style="font:700 19px/1.3 Fig;color:var(--gris);margin-top:6px">mix con cajú · nuez mariposa · pasas (1 kg c/u)</div></div>
<div style="display:flex;gap:10px">${foto("nuez", 130, 16)}${foto("pasas", 130, 16)}</div></div>
<div class="btn" style="width:980px;height:78px;font-size:34px;margin-top:22px">${WA}Pedilo: WhatsApp 3541 51-9630</div></div></div>`)];

// 3) DESPENSA «SIN COMPRA MÍNIMA» (tarea programada): gancho = sin mínimo, precio vigente $30.500 (no $28.500).
//    A/B contra la V03 del 30/11 (gancho «4 kilos por $30.500»): una sola variable, el titular.
const desp = (s, f, c) => grid(4, s, [card(foto("mix", s), "Mix con cajú<br>y girasol · 1 kg", f, c), card(foto("datiles", s), "Dátiles con<br>carozo · 1 kg", f, c), card(foto("pasas", s), "Pasas sin<br>semilla · 1 kg", f, c), card(avena(s, "var(--verde)", "var(--amarillo)"), "Avena<br>arrollada · 1 kg", f, c)]);
p["2026-12-04-anuncio-despensa-sin-minimo-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_DESPENSA_SIN_MINIMO_FEED_V01 (A/B del titular vs. 2026-11-30-anuncio-despensa-1080-v03)",
  `<div class="c" style="background:var(--crema)"><div class="col" style="padding:0 46px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:96px;margin-top:16px">Sin compra mínima<br><em>en Carlos Paz</em></h1>
<div style="font:800 34px Fig;margin-top:18px">Y si querés llenar la alacena: <span style="color:var(--rojo)">Despensa de 4 kilos ${P.despensa}</span></div>
<div style="margin-top:22px">${desp(232, 22, "var(--verde)")}</div>
<div style="display:flex;gap:12px;margin-top:20px"><span class="chip v" style="font-size:26px;padding:11px 24px">Envío $3.000 en Carlos Paz</span><span class="chip b" style="font-size:26px;padding:11px 24px">Reparto de lunes a sábado</span></div>
<div class="btn" style="width:960px;height:74px;font-size:33px;margin-top:18px">${WA}Pedila: WhatsApp 3541 51-9630</div></div></div>`)];
p["2026-12-04-anuncio-despensa-sin-minimo-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_DESPENSA_SIN_MINIMO_STORY_V01 · zona segura 250/300",
  `<div class="c" style="background:var(--crema)"><div class="col" style="padding:250px 46px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:132px;margin-top:34px">Sin compra<br>mínima<br><em>en Carlos Paz</em></h1>
<div style="font:800 44px/1.25 Fig;margin-top:34px">Y si querés llenar la alacena:</div>
<div style="font:800 46px Fig;color:var(--gris);margin-top:14px">Despensa de 4 kilos</div>
<div style="font:800 150px/1 Brico;letter-spacing:-.03em;color:var(--rojo)">${P.despensa}</div>
<div style="margin-top:28px">${desp(232, 24, "var(--verde)")}</div>
<div style="font:800 38px Fig;margin-top:30px">Envío $3.000 · reparto de lunes a sábado</div>
<div class="btn" style="width:960px;height:100px;font-size:46px;margin-top:24px">${WA}WhatsApp 3541 51-9630</div></div></div>`)];

// 4) DÁTILES CON CAROZO (tarea programada): $14.000 el kilo (no $10.900) · 500 g $7.200. Foto real protagonista (un tercio+).
p["2026-12-04-anuncio-datiles-carozo-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_DATILES_CAROZO_FEED_V03 · foto real real-datiles-v2 · sin origen ni variedad",
  `<div class="c" style="background:var(--crema)"><div style="position:absolute;left:0;top:0;bottom:0;width:520px"><img class="real" src="../../reales/real-datiles-v2.jpg" style="width:100%;height:100%;object-fit:cover"></div>
<div style="position:absolute;left:560px;right:50px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center"><div class="logo" style="font-size:26px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:86px;margin-top:30px">Dátiles<br>con carozo</h1>
<div style="font:600 30px/1.3 Fig;color:#33473C;margin-top:16px">Dulces y carnosos,<br>fraccionados por nosotros</div>
<div style="font:800 128px/1 Brico;letter-spacing:-.04em;color:var(--rojo);margin-top:26px">${P.datil}</div>
<div style="font:800 36px Fig;margin-top:2px">el kilo</div>
<div style="font:700 28px Fig;color:var(--gris);margin-top:12px">Medio kilo ${P.datil500}</div>
<div class="btn" style="height:74px;font-size:30px;margin-top:34px">${WA}3541 51-9630</div>
<div style="font:700 21px Fig;color:var(--gris);margin-top:12px">Envío $3.000 en Carlos Paz</div></div></div>`)];

const PROHIBIDO = /al recibir|contra entrega|cuando llega|antes de pagar|sin cargo|gratis|transferencia|mercado ?pago|descuento|sin TACC|cel[ií]ac|saludable para|Deglet|Argelia|Egipto|domingo|feriado|lunes 7|\$28\.500|\$10\.900|\$26\.200/i;
const SIN_DATIL = new Set(["2026-12-04-finde-largo-trio-1080", "2026-12-04-finde-largo-trio-historia-1920", "2026-12-04-reponelo-desayuno-whatsapp-1080"]);
const nav = await chromium.launch();
for (const [base, [w, h, html]] of Object.entries(p)) {
  const texto = html.replace(/<!--.*?-->/gs, "").replace(/<svg.*?<\/svg>/gs, "").replace(/<style.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ").replace(/Acopio Saludable|acopiosaludable/g, "");
  if (PROHIBIDO.test(texto)) throw new Error(`${base}: texto prohibido «${texto.match(PROHIBIDO)[0]}»`);
  if (SIN_DATIL.has(base) && (/d[aá]til/i.test(texto) || html.includes("datiles"))) throw new Error(`${base}: no lleva dátiles`);
  const src = `${DIR}fuentes/${base}.html`; writeFileSync(src, html);
  const pg = await nav.newPage({ viewport: { width: w, height: h } });
  await pg.goto(`file://${src}`); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
  const over = await pg.evaluate(([W, H]) => [...document.querySelectorAll("h1,div,span")].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1; }).filter(e => !e.querySelector("img") && !e.matches("img") && !e.style.inset).length, [w, h]);
  const bajo = await pg.evaluate(() => { const b = document.querySelector(".btn"); return b ? Math.round(b.getBoundingClientRect().bottom) : 0; });
  await pg.screenshot({ path: `${DIR}${base}.jpg`, type: "jpeg", quality: 85 });
  console.log(base, "desbordes:", over, "fin CTA:", bajo);
}
await nav.close();
