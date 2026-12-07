// Piezas del lun 7/12/2026 (Lucas). Precios verificados hoy 7/12 en la web (200, InStock):
// /combos/alacena-de-frutos-secos $44.000 (mix clásico con cajú 1 kg · nuez mariposa blanca light 1 kg · pasas 1 kg) ·
// /combos/kit-semanal $27.000, sueltos $29.500 (dátiles con carozo 500 g · granola tradicional 1 kg · mix de semillas 500 g ·
// mix clásico con cajú y girasol 500 g) · /punto-de-acopio Kit Regalo $99.000 · /lista-precios.csv: garrapiñada de maní 500 g $6.500,
// bolsa regalo navideña $2.000, pasas 500 g $3.000, mix clásico con cajú y girasol 500 g $5.900.
// Pedidos: Paula 6/12 (Alacena Córdoba, lun 7/12 9:00) · Juli 5/12 (Amigo invisible con tope, lun 7/12 12 h) ·
// Juli 6/12 (Kit semanal, mar 8/12 18 h) · Paula 4-5/12 (Kit Regalo «lo que trae», vencido el 5/12).
// El brief guardado en la tarea (Despensa $28.500, «sin cargo desde $20.000», dátiles $10.900) no rige: ya se hizo el 4/12 con datos vigentes.
// Uso: node scripts/piezas-2026-12-07-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;

const NOTA = "Lucas 7/12/2026 · precios verificados 7/12 en la web · sin aprobar ni publicar";
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#FFC83D"/><g transform="translate(50,50) scale(.78) translate(-50,-50)"><g fill="#10251C"><path transform="translate(36.7,50) rotate(23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/><path transform="translate(63.3,50) rotate(-23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/></g><circle cx="50" cy="68" r="8" fill="#FFC83D"/></g></svg>`;
const WA = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
const doc = (w, h, nota, body) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="acopio-piezas.css"><style>body,.c{width:${w}px;height:${h}px}.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.col>*{flex:none}</style></head><body><!-- ${NOTA} · ${nota} -->${body}</body></html>`;

const R = {
  mix: [`reales/real-mix.jpg`, "50% 62%", 1.5], granola: [`reales/real-granola.jpg`, "50% 55%", 1.4], nuez: [`reales/real-nuez.jpg`, "50% 50%", 1.2],
  pasas: [`reales/real-pasas.jpg`, "50% 50%", 1.2], datiles: [`reales/real-datiles-v2.jpg`, "50% 50%", 1.0], semillas: [`reales/real-semillas.jpg`, "50% 45%", 1.25],
  caja: [`marketing/fuentes/recortes/kit-regalo-caja.jpg`, "50% 50%", 1.0], balanza: [`marketing/fuentes/recortes/kit-regalo-balanza.jpg`, "50% 85%", 1.0],
};
const foto = (k, w, h = w, rad = 22) => { const [f, pos, sc] = R[k]; return `<div class="foto" style="width:${w}px;height:${h}px;border-radius:${rad}px"><img class="real" src="../../${f}" style="object-position:${pos};transform:scale(${sc});transform-origin:${pos}"></div>`; };
// Sin foto real (mix con cajú sin girasol, garrapiñada, bolsa regalo) → tarjeta tipográfica, como en las piezas anteriores.
const tarjeta = (txt, s, bg = "var(--verde)", fg = "var(--amarillo)", f = Math.round(s / 6.2)) => `<div style="width:${s}px;height:${s}px;border-radius:22px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font:800 ${f}px/1.04 Brico;text-align:center;padding:12px">${txt}</div>`;
const card = (img, txt, f, color) => `<div>${img}<div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:${color}">${txt}</div></div>`;
const grid = (n, s, cards, gap = 16) => `<div style="display:grid;grid-template-columns:repeat(${n},${s}px);gap:${gap}px">${cards.join("")}</div>`;
const btn = (w, h, f, txt, extra = "") => `<div class="btn" style="width:${w}px;height:${h}px;font-size:${f}px;${extra}">${WA}${txt}</div>`;

const p = {};

// 1) ALACENA CÓRDOBA (Paula 6/12). Titular, línea y pie como los pidió. Base pedida: combos/v3/alacena (es un montaje con fotos
//    de catálogo, y la del mix muestra almendras que el mix no trae): uso las fotos reales de nuez y pasas y el mix en tarjeta.
const alacena = (s, f, c) => grid(3, s, [card(tarjeta("Mix<br>clásico<br>con cajú", s), "Mix clásico<br>con cajú · 1 kg", f, c), card(foto("nuez", s), "Nuez mariposa<br>light · 1 kg", f, c), card(foto("pasas", s), "Pasas sin<br>semilla · 1 kg", f, c)]);
p["2026-12-07-anuncio-alacena-cordoba-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_ALACENA_CORDOBA_FEED_V01 (Paula 6/12)",
  `<div class="c"><div class="col" style="padding:0 50px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:88px;margin-top:16px">3 kilos para la mesa<br><em>de las fiestas</em></h1>
<div style="margin-top:26px">${alacena(286, 24, "var(--verde)")}</div>
<div style="display:flex;align-items:baseline;gap:18px;margin-top:22px"><span style="font:800 28px Fig;color:var(--gris)">Mix con cajú · nuez mariposa · pasas</span><span style="font:800 76px/1 Brico;letter-spacing:-.03em;color:var(--rojo)">$44.000</span></div>
<div style="display:flex;gap:12px;margin-top:16px"><span class="chip a" style="font-size:27px;padding:11px 26px">Te lo llevamos a Córdoba Capital</span></div>
${btn(960, 74, 33, "Pedila: WhatsApp 3541 51-9630", "margin-top:18px")}</div></div>`)];
p["2026-12-07-anuncio-alacena-cordoba-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_ALACENA_CORDOBA_STORY_V01 (Paula 6/12) · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 50px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:124px;margin-top:34px">3 kilos<br>para la mesa<br><em>de las fiestas</em></h1>
<div style="margin-top:40px">${alacena(300, 27, "var(--verde)")}</div>
<div style="font:800 38px Fig;color:var(--gris);margin-top:36px">Mix con cajú · nuez mariposa · pasas</div>
<div style="font:800 160px/1 Brico;letter-spacing:-.03em;color:var(--rojo);margin-top:6px">$44.000</div>
<div style="margin-top:26px"><span class="chip a" style="font-size:36px;padding:16px 34px">Te lo llevamos a Córdoba Capital</span></div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:30px")}</div></div>`)];

// 2) AMIGO INVISIBLE CON TOPE (Juli 5/12). Dos opciones que entran en $10.000 (la nuez + bolsa da $10.200: queda afuera).
const opcion = (img1, img2, txt, precio, s, f, fp) => `<div style="background:#fff;border-radius:30px;padding:20px;box-shadow:inset 0 0 0 3px rgba(16,37,28,.1);display:flex;flex-direction:column;align-items:center">
<div style="display:flex;align-items:center;gap:10px">${img1}<span style="font:800 ${Math.round(s / 3)}px Brico;color:var(--rojo)">+</span>${img2}</div>
<div style="font:800 ${f}px/1.2 Fig;margin-top:12px">${txt}</div><div style="font:800 ${fp}px/1 Brico;letter-spacing:-.03em;color:var(--rojo);margin-top:8px">${precio}</div></div>`;
const amigo = (s, f, fp) => `<div style="display:flex;gap:22px">${opcion(tarjeta("Garra-<br>piñada<br>de maní", s, "var(--amarillo)", "var(--verde)"), tarjeta("Bolsa<br>regalo<br>navideña", s, "var(--rojo)", "#fff"), "Garrapiñada de maní 500 g<br>+ bolsa regalo navideña", "$8.500", s, f, fp)}
${opcion(foto("pasas", s), foto("mix", s), "Pasas sin semilla 500 g<br>+ mix con cajú y girasol 500 g", "$8.900", s, f, fp)}</div>`;
p["2026-12-07-amigo-invisible-tope-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_AMIGO_INVISIBLE_TOPE_FEED_V01 (Juli 5/12, sale mar 8/12)",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:0 40px;color:#fff"><div class="logo" style="color:#fff;font-size:28px">${LOGO}Acopio Saludable</div>
<div class="ceja" style="margin-top:18px">Amigo invisible</div>
<h1 style="font-size:96px;margin-top:16px;color:#fff">¿El tope es <span style="color:var(--amarillo)">$10.000</span>?<br>Armado.</h1>
<div style="margin-top:26px;color:var(--verde)">${amigo(200, 23, 66)}</div>
<div style="display:flex;gap:12px;margin-top:22px"><span class="chip a" style="font-size:25px;padding:10px 22px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:25px;padding:10px 22px">Envío $3.000</span></div>
${btn(960, 72, 32, "Pedilo: WhatsApp 3541 51-9630", "margin-top:16px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];
p["2026-12-07-amigo-invisible-tope-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_AMIGO_INVISIBLE_TOPE_STORY_V01 (Juli 5/12, sale mar 8/12) · zona segura 250/300",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 40px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<div class="ceja" style="margin-top:30px;font-size:30px">Amigo invisible</div>
<h1 style="font-size:100px;margin-top:16px;color:#fff">¿El tope es<br><span style="color:var(--amarillo)">$10.000</span>?<br>Armado.</h1>
<div style="margin-top:32px;color:var(--verde);display:flex;flex-direction:column;gap:18px;align-items:center">${opcion(tarjeta("Garra-<br>piñada<br>de maní", 170, "var(--amarillo)", "var(--verde)"), tarjeta("Bolsa<br>regalo<br>navideña", 170, "var(--rojo)", "#fff"), "Garrapiñada de maní 500 g + bolsa regalo", "$8.500", 170, 27, 64)}
${opcion(foto("pasas", 170), foto("mix", 170), "Pasas 500 g + mix con cajú y girasol 500 g", "$8.900", 170, 27, 64)}</div>
<div style="margin-top:26px"><span class="chip a" style="font-size:32px">Sin compra mínima en Carlos Paz</span></div>
<div style="font:800 38px Fig;margin-top:16px">Envío $3.000</div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:26px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];

// 3) KIT SEMANAL (Juli 6/12). Mensaje único y jerarquía de «Reponelo»: precio grande = qué trae.
const semanal = (s, f, c) => grid(4, s, [card(foto("datiles", s), "Dátiles con<br>carozo · 500 g", f, c), card(foto("granola", s), "Granola<br>tradicional · 1 kg", f, c), card(foto("semillas", s), "Mix de<br>semillas · 500 g", f, c), card(foto("mix", s), "Mix con cajú<br>y girasol · 500 g", f, c)], 14);
p["2026-12-07-kit-semanal-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_KIT_SEMANAL_FEED_V01 (Juli 6/12, sale mié 9/12)",
  `<div class="c"><div class="col" style="padding:0 40px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:84px;margin-top:16px">Desayuno y colación<br>de la semana, <em>resuelto</em></h1>
<div style="display:flex;align-items:baseline;gap:18px;margin-top:20px"><span style="font:800 30px Fig;color:var(--gris)">Kit semanal · 2,5 kg</span><span style="font:800 84px/1 Brico;letter-spacing:-.03em;color:var(--rojo)">$27.000</span><span style="font:700 28px Fig;color:var(--gris);text-decoration:line-through">sueltos $29.500</span></div>
<div style="margin-top:20px">${semanal(238, 21, "var(--verde)")}</div>
<div style="display:flex;gap:12px;margin-top:20px"><span class="chip v" style="font-size:25px;padding:10px 22px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:25px;padding:10px 22px">Envío $3.000</span></div>
${btn(980, 72, 32, "Pedilo: WhatsApp 3541 51-9630", "margin-top:16px")}</div></div>`)];
p["2026-12-07-kit-semanal-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_KIT_SEMANAL_STORY_V01 (Juli 6/12, sale mié 9/12) · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 50px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:90px;margin-top:20px">Desayuno<br>y colación<br>de la semana,<br><em>resuelto</em></h1>
<div style="margin-top:28px">${grid(2, 420, [card(foto("datiles", 420, 215), "Dátiles con carozo · 500 g", 30, "var(--verde)"), card(foto("granola", 420, 215), "Granola tradicional · 1 kg", 30, "var(--verde)"), card(foto("semillas", 420, 215), "Mix de semillas · 500 g", 30, "var(--verde)"), card(foto("mix", 420, 215), "Mix con cajú y girasol · 500 g", 30, "var(--verde)")], 20)}</div>
<div style="font:800 40px Fig;color:var(--gris);margin-top:30px">Kit semanal · 2,5 kg · <span style="text-decoration:line-through">sueltos $29.500</span></div>
<div style="font:800 130px/1 Brico;letter-spacing:-.03em;color:var(--rojo);margin-top:4px">$27.000</div>
<div style="font:800 36px Fig;margin-top:18px">Sin compra mínima en Carlos Paz · envío $3.000</div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:26px")}</div></div>`)];

// 4) KIT REGALO «LO QUE TRAE» (Paula 4-5/12). Contesta sola «¿qué trae?» y «¿dónde están?». Fotos reales del kit armado
//    (recortadas de img/kit/kit-regalo-navidad.jpg, sin su texto viejo). Sin promesas de ganancia ni medio de pago.
const BORDO = "#5c0815";
const lista = (f, gap) => ["4 kg mix de frutos secos", "2 kg maní tostado", "2 kg pasas", "1,5 kg granola", "½ kg nuez mariposa", "Balanza con bowl y bolsas para fraccionar"].map((t, i) => `<div style="display:flex;align-items:center;gap:14px;font:800 ${f}px/1.15 Fig;color:#fff;margin-top:${i ? gap : 0}px"><span style="width:${Math.round(f * .55)}px;height:${Math.round(f * .55)}px;border-radius:50%;background:var(--amarillo);flex:none"></span>${t}</div>`).join("");
p["2026-12-07-anuncio-kit-que-trae-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_KIT_REGALO_QUE_TRAE_FEED_V01 (Paula 4-5/12; vencía sáb 5/12)",
  `<div class="c" style="background:${BORDO}"><div style="position:absolute;left:50px;top:50px"><div class="logo" style="color:#fff;font-size:28px">${LOGO}Acopio Saludable</div></div>
<div style="position:absolute;left:50px;top:130px;right:50px"><h1 style="font-size:78px;color:#fff">Kit Regalo · <span style="color:var(--amarillo)">10 kg + balanza</span></h1><div style="font:800 96px/1 Brico;letter-spacing:-.03em;color:var(--amarillo);margin-top:10px">$99.000</div></div>
<div style="position:absolute;left:50px;top:380px;width:470px">${lista(31, 22)}</div>
<div style="position:absolute;right:50px;top:350px;display:flex;flex-direction:column;gap:16px">${foto("caja", 440, 290, 24)}${foto("balanza", 440, 290, 24)}</div>
<div style="position:absolute;left:50px;right:50px;bottom:50px">${btn(980, 80, 33, "Lo armamos en Villa Carlos Paz · WhatsApp 3541 51-9630", "background:var(--amarillo);color:var(--verde);width:100%;font-size:31px")}</div></div>`)];
p["2026-12-07-anuncio-kit-que-trae-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_KIT_REGALO_QUE_TRAE_STORY_V01 (Paula 4-5/12) · zona segura 250/300",
  `<div class="c" style="background:${BORDO}"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:118px;margin-top:28px;color:#fff">Kit Regalo<br><span style="color:var(--amarillo)">10 kg + balanza</span></h1>
<div style="font:800 150px/1 Brico;letter-spacing:-.03em;color:var(--amarillo);margin-top:14px">$99.000</div>
<div style="display:flex;gap:18px;margin-top:30px">${foto("caja", 480, 350, 26)}${foto("balanza", 480, 350, 26)}</div>
<div style="text-align:left;margin-top:28px">${lista(38, 12)}</div>
<div style="font:800 38px Fig;color:#F1C9CE;margin-top:30px">Lo armamos en Villa Carlos Paz</div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:18px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];

const PROHIBIDO = /al recibir|contra entrega|cuando llega|antes de pagar|sin cargo|gratis|transferencia|mercado ?pago|descuento|sin TACC|cel[ií]ac|saludable para|Deglet|Argelia|Egipto|se paga solo|ganancia|ganás|últimas|solo por hoy|\$28\.500|\$10\.900|\$26\.200|\$20\.000/i;
const nav = await chromium.launch();
for (const [base, [w, h, html]] of Object.entries(p)) {
  const texto = html.replace(/<!--.*?-->/gs, "").replace(/<svg.*?<\/svg>/gs, "").replace(/<style.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ").replace(/Acopio Saludable|acopiosaludable/g, "");
  if (PROHIBIDO.test(texto)) throw new Error(`${base}: texto prohibido «${texto.match(PROHIBIDO)[0]}»`);
  if (base.includes("amigo") && /d[aá]til/i.test(texto)) throw new Error(`${base}: no lleva dátiles`);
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
