// Piezas del mié 9/12/2026 (Lucas). Precios verificados hoy 9/12 en la web (200, InStock):
// /combos/despensa-4-kilos $30.500, ahorrás $5.400 → sueltos $35.900; $30.500 / 4 kg = $7.625 el kilo
// (mix clásico con cajú y girasol 1 kg · dátiles con carozo 1 kg · pasas sin semilla 1 kg · avena arrollada fina 1 kg) ·
// /combos/navidad-dulce $23.500, ahorrás $2.100 → sueltos $25.600 (nuez mariposa extra light 250 g · garrapiñada de maní 500 g ·
// mix clásico con cajú y girasol 500 g · pasas sin semilla 500 g · bolsa regalo navideña).
// Envío en Villa Carlos Paz: $5.000 en cualquier pedido desde el 8/12 (política del panel; antes $3.000).
// Pedidos: Paula 8/12 (Despensa por kilo, mié 9/12 9:00) · Juli 8/12 (Navidad dulce historia V02, mié 9/12 12 h; y
// «Regalo de último momento» feed + historia para el vie 11/12, adelantado).
// El brief guardado en la tarea (Despensa $28.500/$26.200, «sin cargo desde $20.000», dátiles $10.900) no rige: la web dice otra cosa.
// Uso: node scripts/piezas-2026-12-09-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;

const NOTA = "Lucas 9/12/2026 · precios verificados 9/12 en la web · sin aprobar ni publicar";
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#FFC83D"/><g transform="translate(50,50) scale(.78) translate(-50,-50)"><g fill="#10251C"><path transform="translate(36.7,50) rotate(23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/><path transform="translate(63.3,50) rotate(-23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/></g><circle cx="50" cy="68" r="8" fill="#FFC83D"/></g></svg>`;
const WA = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
const doc = (w, h, nota, body) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="acopio-piezas.css"><style>body,.c{width:${w}px;height:${h}px}.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.col>*{flex:none}</style></head><body><!-- ${NOTA} · ${nota} -->${body}</body></html>`;

const R = {
  mix: [`reales/real-mix.jpg`, "50% 62%", 1.5], granola: [`reales/real-granola.jpg`, "50% 55%", 1.4], nuez: [`reales/real-nuez.jpg`, "50% 50%", 1.2],
  nuezsin: [`reales/real-nuez.jpg`, "70% 80%", 1.7], mix500: [`reales/real-mix-500.jpg`, "50% 55%", 1.0], pasas: [`reales/real-pasas.jpg`, "50% 50%", 1.2], datiles: [`reales/real-datiles-v2.jpg`, "50% 50%", 1.0], semillas: [`reales/real-semillas.jpg`, "50% 45%", 1.25],
  caja: [`marketing/fuentes/recortes/kit-regalo-caja.jpg`, "50% 50%", 1.0], balanza: [`marketing/fuentes/recortes/kit-regalo-balanza.jpg`, "50% 85%", 1.0],
};
const foto = (k, w, h = w, rad = 22) => { const [f, pos, sc] = R[k]; return `<div class="foto" style="width:${w}px;height:${h}px;border-radius:${rad}px"><img class="real" src="../../${f}" style="object-position:${pos};transform:scale(${sc});transform-origin:${pos}"></div>`; };
// Sin foto real (mix con cajú sin girasol, garrapiñada, bolsa regalo) → tarjeta tipográfica, como en las piezas anteriores.
const tarjeta = (txt, s, bg = "var(--verde)", fg = "var(--amarillo)", f = Math.round(s / 6.2)) => `<div style="width:${s}px;height:${s}px;border-radius:22px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font:800 ${f}px/1.04 Brico;text-align:center;padding:12px">${txt}</div>`;
const card = (img, txt, f, color) => `<div>${img}<div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:${color}">${txt}</div></div>`;
const grid = (n, s, cards, gap = 16) => `<div style="display:grid;grid-template-columns:repeat(${n},${s}px);gap:${gap}px">${cards.join("")}</div>`;
const btn = (w, h, f, txt, extra = "") => `<div class="btn" style="width:${w}px;height:${h}px;font-size:${f}px;${extra}">${WA}${txt}</div>`;

const p = {};

// 1) DESPENSA POR KILO (Paula 8/12). Titular, línea y píldora como los pidió; base: despensa-sin-minimo del 4/12.
//    Sin envío con monto (cambió el 8/12) para que la pieza no vuelva a vencer por eso.
const despensa = (s, f, c, h = s) => grid(4, s, [card(foto("mix", s, h), "Mix con cajú<br>y girasol · 1 kg", f, c), card(foto("datiles", s, h), "Dátiles con<br>carozo · 1 kg", f, c), card(foto("pasas", s, h), "Pasas sin<br>semilla · 1 kg", f, c), card(h === s ? tarjeta("Avena<br>arrollada", s) : `<div style="width:${s}px;height:${h}px;border-radius:22px;background:var(--verde);color:var(--amarillo);display:flex;align-items:center;justify-content:center;font:800 ${Math.round(s / 6.2)}px/1.04 Brico;text-align:center">Avena<br>arrollada</div>`, "Avena<br>arrollada · 1 kg", f, c)], 14);
p["2026-12-09-anuncio-despensa-kilo-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_DESPENSA_KILO_FEED_V01 (Paula 8/12)",
  `<div class="c"><div class="col" style="padding:0 40px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:104px;margin-top:16px">4 kilos a <em>$7.625</em><br>el kilo</h1>
<div style="display:flex;align-items:baseline;gap:16px;margin-top:20px"><span style="font:800 36px Fig">Despensa de 4 kilos <span style="color:var(--rojo)">$30.500</span></span><span style="font:700 30px Fig;color:var(--gris);text-decoration:line-through">sueltos $35.900</span></div>
<div style="margin-top:24px">${despensa(236, 22, "var(--verde)")}</div>
<div style="display:flex;gap:12px;margin-top:22px"><span class="chip a" style="font-size:27px;padding:11px 26px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:27px;padding:11px 26px">Reparto de lunes a sábado</span></div>
${btn(980, 76, 33, "Pedila: WhatsApp 3541 51-9630", "margin-top:18px")}</div></div>`)];
p["2026-12-09-anuncio-despensa-kilo-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_DESPENSA_KILO_STORY_V01 (Paula 8/12) · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 50px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:132px;margin-top:30px">4 kilos<br>a <em>$7.625</em><br>el kilo</h1>
<div style="margin-top:36px">${grid(2, 440, [card(foto("mix", 440, 230), "Mix con cajú y girasol · 1 kg", 30, "var(--verde)"), card(foto("datiles", 440, 230), "Dátiles con carozo · 1 kg", 30, "var(--verde)"), card(foto("pasas", 440, 230), "Pasas sin semilla · 1 kg", 30, "var(--verde)"), card(`<div style="width:440px;height:230px;border-radius:22px;background:var(--verde);color:var(--amarillo);display:flex;align-items:center;justify-content:center;font:800 64px/1.04 Brico;text-align:center">Avena<br>arrollada</div>`, "Avena arrollada · 1 kg", 30, "var(--verde)")], 20)}</div>
<div style="font:800 44px Fig;margin-top:34px">Despensa de 4 kilos <span style="color:var(--rojo)">$30.500</span></div>
<div style="font:700 36px Fig;color:var(--gris);text-decoration:line-through;margin-top:6px">sueltos $35.900</div>
<div style="margin-top:26px"><span class="chip a" style="font-size:36px;padding:16px 34px">Sin compra mínima en Carlos Paz</span></div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:28px")}</div></div>`)];

// 2) NAVIDAD DULCE HISTORIA V02 (Juli 8/12). Reemplaza a 2026-11-29-navidad-dulce-historia-1920.jpg (decía «sale en el reparto
//    del lunes» y envío $3.000). Misma estructura; pie nuevo sin días puntuales y con el envío vigente.
const OSC = "#10251C", OSC2 = "#1E3329";
const items = [["250 g", "nuez mariposa"], ["500 g", "garrapiñada de maní"], ["500 g", "mix clásico con cajú y girasol"], ["500 g", "pasas de uva"], ["+", "bolsa regalo navideña"]];
const listaND = (f, pad) => `<div style="background:${OSC2};border-radius:26px;padding:${pad}px 30px;width:100%;text-align:left">${items.map(([g, t], i) => `<div style="display:flex;gap:26px;font:800 ${f}px/1.2 Fig;color:#fff;padding:${Math.round(f * .3)}px 0;${i ? "border-top:2px solid rgba(255,255,255,.08)" : ""}"><span style="color:var(--amarillo);width:${Math.round(f * 3.6)}px;flex:none">${g}</span>${t}</div>`).join("")}</div>`;
const fotosND = (s, h) => `<div style="display:flex;gap:14px">${foto("nuezsin", s, h)}${foto("mix500", s, h)}${foto("pasas", s, h)}</div>`;
p["2026-12-09-navidad-dulce-historia-1920-v02"] = [1080, 1920, doc(1080, 1920, "ACOPIO_NAVIDAD_DULCE_STORY_V02 (Juli 8/12) · reemplaza a 2026-11-29-navidad-dulce-historia-1920 · zona segura 250/300",
  `<div class="c" style="background:${OSC}"><div class="col" style="padding:250px 60px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<div style="font:800 42px Fig;color:#C9D6CF;margin-top:22px">Navidad dulce</div>
<h1 style="font-size:104px;color:#fff;margin-top:8px">¿Amigo invisible?<br><span style="color:var(--amarillo)">Resuelto.</span></h1>
<div style="margin-top:34px">${fotosND(298, 238)}</div>
<div style="margin-top:22px;width:100%">${listaND(32, 16)}</div>
<div style="display:flex;align-items:center;gap:26px;margin-top:28px"><span style="font:800 38px Fig;color:#C9D6CF;text-decoration:line-through">Sueltos $25.600</span><span style="font:800 124px/1 Brico;letter-spacing:-.03em;color:var(--amarillo)">$23.500</span></div>
<div style="display:flex;gap:12px;margin-top:22px"><span class="chip" style="background:${OSC2};color:#fff;font-size:28px">Sin compra mínima en Carlos Paz</span><span class="chip" style="background:${OSC2};color:#fff;font-size:28px">Listo para regalar</span></div>
${btn(960, 92, 40, "Pedilo: WhatsApp 3541 51-9630", "margin-top:22px;background:var(--amarillo);color:var(--verde)")}
<div style="font:700 26px Fig;color:#C9D6CF;margin-top:16px">Envío en Carlos Paz $5.000 · reparto de lunes a sábado</div></div></div>`)];

// La foto de nuez se recorta para que no se lea la etiqueta «1 KG» del paquete (el combo trae 250 g).
// 3) REGALO DE ÚLTIMO MOMENTO (Juli 8/12, para el vie 11/12; adelantado). Gancho situacional: «¿Te acordaste tarde?».
const BORDO = "#5c0815";
p["2026-12-09-ultimo-momento-navidad-dulce-1350"] = [1080, 1350, doc(1080, 1350, "ACOPIO_ULTIMO_MOMENTO_FEED_V01 (Juli 8/12, sale vie 11/12)",
  `<div class="c" style="background:${BORDO}"><div class="col" style="padding:0 60px;color:#fff"><div class="logo" style="color:#fff;font-size:30px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:112px;color:#fff;margin-top:26px">¿Te acordaste<br>tarde?</h1>
<div style="font:800 54px/1.1 Brico;color:var(--amarillo);margin-top:16px">Te lo llevamos a tu casa.</div>
<div style="margin-top:34px">${fotosND(300, 250)}</div>
<div style="font:800 32px/1.3 Fig;color:#F1C9CE;margin-top:24px">Navidad dulce: nuez, garrapiñada, mix con cajú,<br>pasas y bolsa regalo</div>
<div style="display:flex;align-items:center;gap:24px;margin-top:14px"><span style="font:800 34px Fig;color:#F1C9CE;text-decoration:line-through">Sueltos $25.600</span><span style="font:800 108px/1 Brico;letter-spacing:-.03em;color:var(--amarillo)">$23.500</span></div>
<div style="font:800 30px Fig;margin-top:18px">Reparto en Carlos Paz de lunes a sábado · envío $5.000</div>
${btn(960, 86, 38, "Pedilo: WhatsApp 3541 51-9630", "margin-top:22px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];
p["2026-12-09-ultimo-momento-navidad-dulce-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_ULTIMO_MOMENTO_STORY_V01 (Juli 8/12, sale vie 11/12) · zona segura 250/300",
  `<div class="c" style="background:${BORDO}"><div class="col" style="padding:250px 60px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:136px;color:#fff;margin-top:34px">¿Te<br>acordaste<br>tarde?</h1>
<div style="font:800 64px/1.1 Brico;color:var(--amarillo);margin-top:20px">Te lo llevamos<br>a tu casa.</div>
<div style="margin-top:40px">${fotosND(300, 260)}</div>
<div style="font:800 38px/1.3 Fig;color:#F1C9CE;margin-top:30px">Navidad dulce · con bolsa regalo</div>
<div style="font:800 140px/1 Brico;letter-spacing:-.03em;color:var(--amarillo);margin-top:8px">$23.500</div>
<div style="font:800 34px Fig;margin-top:20px">Envío en Carlos Paz $5.000<br>reparto de lunes a sábado</div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:28px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];

const PROHIBIDO = /al recibir|contra entrega|cuando llega|antes de pagar|sin cargo|gratis|transferencia|mercado ?pago|descuento|sin TACC|cel[ií]ac|saludable para|Deglet|Argelia|Egipto|se paga solo|ganancia|ganás|últimas|solo por hoy|\$28\.500|\$10\.900|\$26\.200|\$20\.000|\$3\.000|lunes\b(?! a)/i;
const nav = await chromium.launch();
for (const [base, [w, h, html]] of Object.entries(p)) {
  const texto = html.replace(/<!--.*?-->/gs, "").replace(/<svg.*?<\/svg>/gs, "").replace(/<style.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ").replace(/Acopio Saludable|acopiosaludable/g, "");
  if (PROHIBIDO.test(texto)) throw new Error(`${base}: texto prohibido «${texto.match(PROHIBIDO)[0]}»`);
  if (base.includes("navidad") && /d[aá]til|avena/i.test(texto)) throw new Error(`${base}: Navidad dulce no lleva dátiles ni avena`);
  const src = `${DIR}fuentes/${base}.html`; writeFileSync(src, html);
  const pg = await nav.newPage({ viewport: { width: w, height: h } });
  await pg.goto(`file://${src}`); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
  const over = await pg.evaluate(([W, H]) => [...document.querySelectorAll("h1,div,span")].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1; }).filter(e => !e.querySelector("img") && !e.matches("img") && !e.style.inset).length, [w, h]);
  const rotas = await pg.evaluate(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.src));
  const bajo = await pg.evaluate(() => { const b = document.querySelector(".btn"); return b ? Math.round(b.getBoundingClientRect().bottom) : 0; });
  await pg.screenshot({ path: `${DIR}${base}.jpg`, type: "jpeg", quality: 85 });
  console.log(base, "desbordes:", over, "fotos rotas:", rotas.length, "fin CTA:", bajo);
}
await nav.close();
