// Piezas del vie 11/12/2026 (Lucas). Precios verificados hoy 11/12 en la web (200, InStock):
// /combos/navidad-dulce $23.500 · /combos/mesa-navidena $47.000 · /combos/trio-de-la-manana $24.000 ·
// /producto/LG-GARRAPMANI-500 $6.500 · /producto/LG-DATIL $14.000 · /producto/LG-DATIL-500 $7.200.
// Envío en Villa Carlos Paz $5.000 en cualquier pedido (política del panel, 8/12).
// Pedidos: Paula 9/12 (Regalos para tu equipo, atrasada) y 10/12 (Mesa navideña) · Juli 10/12 (Trío de la mañana V03 y garrapiñada +39%).
// El brief guardado en la tarea (Despensa $28.500/$26.200, «sin cargo desde $20.000», dátiles $10.900) no rige: la web dice otra cosa.
// Uso: node scripts/piezas-2026-12-11-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;

const NOTA = "Lucas 11/12/2026 · precios verificados 11/12 en la web · sin aprobar ni publicar";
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
const OSC = "#10251C", OSC2 = "#1E3329", BORDO = "#5c0815";
const tile = (txt, g, w, h, bg, fg, f) => `<div style="width:${w}px;height:${h}px;border-radius:22px;background:${bg};color:${fg};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:14px"><div style="font:800 ${f}px/1.02 Brico;letter-spacing:-.02em">${txt}</div><div style="font:800 ${Math.round(f * .5)}px Fig;margin-top:10px;opacity:.85">${g}</div></div>`;

// 1) REGALOS PARA TU EQUIPO (Paula 9/12, era para el jue 10/12; sirve hasta el mar 15/12). Nombres pedidos con fecha 10/12.
//    Navidad dulce $23.500 verificado hoy 11/12 en /combos/navidad-dulce. No hay foto de varias bolsas: van las fotos reales del contenido
//    repetidas en fila + lista. Nuez recortada para que no se lea «1 KG».
const filaND = (s, h) => `<div style="display:flex;gap:12px">${foto("nuezsin", s, h)}${foto("mix500", s, h)}${foto("pasas", s, h)}</div>`;
const contND = "Cada bolsa: nuez 250 g · garrapiñada 500 g · mix con cajú y girasol 500 g · pasas 500 g · bolsa regalo";
p["2026-12-10-anuncio-regalo-empresas-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_REGALO_EMPRESAS_FEED_V01 (Paula 9/12)",
  `<div class="c" style="background:${OSC}"><div class="col" style="padding:0 50px;color:#fff"><div class="logo" style="color:#fff;font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:88px;color:#fff;margin-top:20px">Regalos de fin de año<br><span style="color:var(--amarillo)">para tu equipo</span></h1>
<div style="margin-top:26px">${filaND(318, 220)}</div>
<div style="font:700 25px/1.3 Fig;color:#C9D6CF;margin-top:16px;max-width:900px">${contND}</div>
<div style="display:flex;align-items:baseline;gap:18px;margin-top:12px"><span style="font:800 40px Fig">Navidad dulce</span><span style="font:800 92px/1 Brico;color:var(--amarillo);letter-spacing:-.03em">$23.500</span><span style="font:800 32px Fig;color:#C9D6CF">cada una</span></div>
<div style="font:800 29px Fig;margin-top:14px">Decinos cuántos regalos y para cuándo: te armamos la propuesta</div>
${btn(980, 80, 34, "Pedí la propuesta: WhatsApp 3541 51-9630", "margin-top:20px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];
p["2026-12-10-anuncio-regalo-empresas-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_REGALO_EMPRESAS_STORY_V01 (Paula 9/12) · zona segura 250/300",
  `<div class="c" style="background:${OSC}"><div class="col" style="padding:250px 56px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:116px;color:#fff;margin-top:34px">Regalos de<br>fin de año<br><span style="color:var(--amarillo)">para tu equipo</span></h1>
<div style="margin-top:40px">${filaND(312, 280)}</div>
<div style="font:700 32px/1.35 Fig;color:#C9D6CF;margin-top:22px">${contND}</div>
<div style="font:800 44px Fig;margin-top:26px">Navidad dulce</div>
<div style="display:flex;align-items:baseline;gap:18px"><span style="font:800 140px/1 Brico;color:var(--amarillo);letter-spacing:-.03em">$23.500</span><span style="font:800 38px Fig;color:#C9D6CF">cada una</span></div>
<div style="font:800 36px/1.3 Fig;margin-top:22px">Decinos cuántos regalos y para cuándo:<br>te armamos la propuesta</div>
${btn(960, 96, 40, "Pedí la propuesta: WhatsApp 3541 51-9630", "margin-top:28px;background:var(--amarillo);color:var(--verde)")}</div></div>`)];

// 2) MESA NAVIDEÑA (Paula 10/12, vie 11/12 9:00). $47.000 verificado hoy en /combos/mesa-navidena (200, InStock).
//    Formato «checkerboard» (grilla de 6, densidad de información). No hay foto real de estos 6 productos: tarjetas tipográficas
//    (la foto del combo en la web es ilustrativa y no coincide con el contenido). Sin «diet» (pedido de Paula).
const MESA = [["Almendras<br>garrapiñadas", "250 g"], ["Garrapiñada<br>de maní", "500 g"], ["Pan dulce<br>con frutas", "400 g"], ["Pasas con<br>chocolate", "400 g"], ["Mix clásico<br>con cajú", "500 g"], ["Bolsa<br>regalo", "navideña"]];
const colores = [[BORDO, "#fff"], ["var(--amarillo)", OSC], [OSC, "var(--amarillo)"], [OSC, "var(--amarillo)"], [BORDO, "#fff"], ["var(--amarillo)", OSC]];
const mesa = (n, w, h, f, gap) => `<div style="display:grid;grid-template-columns:repeat(${n},${w}px);gap:${gap}px">${MESA.map(([t, g], i) => tile(t, g, w, h, colores[i][0], colores[i][1], f)).join("")}</div>`;
p["2026-12-11-anuncio-mesa-navidena-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_MESA_NAVIDENA_FEED_V01 (Paula 10/12)",
  `<div class="c"><div class="col" style="padding:0 50px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:84px;margin-top:18px">La mesa de Navidad,<br>resuelta: <em>$47.000</em></h1>
<div style="margin-top:28px">${mesa(3, 300, 200, 40, 16)}</div>
<div style="display:flex;gap:12px;margin-top:26px"><span class="chip a" style="font-size:28px;padding:12px 26px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:28px;padding:12px 26px">Reparto de lunes a sábado</span></div>
${btn(980, 80, 36, "Pedila: WhatsApp 3541 51-9630", "margin-top:22px")}</div></div>`)];
p["2026-12-11-anuncio-mesa-navidena-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_MESA_NAVIDENA_STORY_V01 (Paula 10/12) · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 56px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:104px;margin-top:24px">La mesa<br>de Navidad,<br>resuelta</h1>
<div style="font:800 136px/1 Brico;color:var(--rojo);letter-spacing:-.03em;margin-top:10px">$47.000</div>
<div style="margin-top:34px">${mesa(2, 470, 170, 48, 16)}</div>
<div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:24px"><span class="chip a" style="font-size:32px;padding:12px 30px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:32px;padding:12px 30px">Reparto de lunes a sábado</span></div>
${btn(960, 96, 44, "WhatsApp 3541 51-9630", "margin-top:26px")}</div></div>`)];

// 3) TRÍO DE LA MAÑANA (Juli 10/12, reemplaza a las del 30/11 y 4/12 que decían «Envío $3.000»). $24.000 verificado hoy en
//    /combos/trio-de-la-manana: mix con cajú y girasol 1 kg + avena arrollada fina 1 kg + granola tradicional 1 kg.
const avena = (w, h, f) => `<div style="width:${w}px;height:${h}px;border-radius:22px;background:var(--verde);color:var(--amarillo);display:flex;align-items:center;justify-content:center;font:800 ${f}px/1.04 Brico;text-align:center">Avena<br>arrollada</div>`;
const trio = (s, h, f) => grid(3, s, [card(foto("mix", s, h), "Mix con cajú<br>y girasol · 1 kg", f, "var(--verde)"), card(avena(s, h, Math.round(s / 5.6)), "Avena arrollada<br>fina · 1 kg", f, "var(--verde)"), card(foto("granola", s, h), "Granola<br>tradicional · 1 kg", f, "var(--verde)")], 16);
const ENV = "Sin compra mínima en Carlos Paz · envío $5.000 · de lunes a sábado desde las 16";
p["2026-12-11-trio-manana-desayunos-1350"] = [1080, 1350, doc(1080, 1350, "ACOPIO_TRIO_MANANA_FEED_V03 (Juli 10/12) · reemplaza a 2026-11-30-trio-manana-post-1080-v02 y las del 4/12",
  `<div class="c"><div class="col" style="padding:0 50px"><div class="logo" style="font-size:30px">${LOGO}Acopio Saludable</div>
<div style="font:800 38px Fig;color:var(--gris);margin-top:22px">Trío de la mañana</div>
<h1 style="font-size:104px;margin-top:8px">3 kilos para los<br>desayunos del mes</h1>
<div style="font:800 170px/1 Brico;color:var(--rojo);letter-spacing:-.04em;margin-top:18px">$24.000</div>
<div style="margin-top:26px">${trio(310, 300, 26)}</div>
<div style="font:800 28px/1.3 Fig;margin-top:24px;background:var(--amarillo);border-radius:999px;padding:12px 28px">${ENV}</div>
${btn(980, 104, 50, "WhatsApp 3541 51-9630", "margin-top:22px")}</div></div>`)];
p["2026-12-11-trio-manana-desayunos-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_TRIO_MANANA_STORY_V03 (Juli 10/12) · reemplaza a 2026-11-30-trio-manana-historia-1920-v02 · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 50px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<div style="font:800 44px Fig;color:var(--gris);margin-top:26px">Trío de la mañana</div>
<h1 style="font-size:112px;margin-top:8px">3 kilos para<br>los desayunos<br>del mes</h1>
<div style="font:800 180px/1 Brico;color:var(--rojo);letter-spacing:-.04em;margin-top:16px">$24.000</div>
<div style="margin-top:28px">${trio(316, 280, 28)}</div>
<div style="font:800 34px/1.35 Fig;margin-top:30px;background:var(--amarillo);border-radius:28px;padding:16px 30px">Sin compra mínima en Carlos Paz<br>envío $5.000 · de lunes a sábado desde las 16</div>
${btn(960, 110, 54, "WhatsApp 3541 51-9630", "margin-top:28px")}</div></div>`)];

// 4) GARRAPIÑADA +39% (Juli 10/12). Dato verificado hoy: iProfesional 4/12/2026, relevamiento de Focus Market para Naranja X
//    («Las garrapiñadas de maní también tuvieron una suba importante del 39%»). Garrapiñada de maní 500 g $6.500 en
//    /producto/LG-GARRAPMANI-500 y Navidad dulce $23.500 (200, InStock). Sin comparación de precio con otros.
const FUENTE = "Fuente: relevamiento de Focus Market para Naranja X, publicado por iProfesional el 4/12/2026.";
p["2026-12-11-garrapinada-39-1350"] = [1080, 1350, doc(1080, 1350, "ACOPIO_GARRAPINADA_39_FEED_V01 (Juli 10/12)",
  `<div class="c" style="background:${BORDO}"><div class="col" style="padding:0 60px;color:#fff"><div class="logo" style="color:#fff;font-size:30px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:104px;color:#fff;margin-top:34px">La garrapiñada<br>subió</h1>
<div style="font:800 300px/0.9 Brico;color:var(--amarillo);letter-spacing:-.05em;margin-top:6px">39%</div>
<div style="font:800 52px Brico;color:#fff">este año</div>
<div style="background:#fff;color:var(--verde);border-radius:30px;padding:28px 40px;margin-top:40px;width:100%">
<div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font:800 40px Fig">Garrapiñada de maní 500 g</span><span style="font:800 72px/1 Brico;color:var(--rojo)">$6.500</span></div>
<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:14px;border-top:2px solid rgba(16,37,28,.12);padding-top:14px"><span style="font:800 36px Fig;color:var(--gris)">o en el Navidad dulce</span><span style="font:800 56px/1 Brico">$23.500</span></div></div>
${btn(960, 92, 42, "WhatsApp 3541 51-9630", "margin-top:30px;background:var(--amarillo);color:var(--verde)")}
<div style="font:600 21px/1.3 Fig;color:#E5B8BE;margin-top:22px">${FUENTE}</div></div></div>`)];
p["2026-12-11-garrapinada-39-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_GARRAPINADA_39_STORY_V01 (Juli 10/12) · zona segura 250/300",
  `<div class="c" style="background:${BORDO}"><div class="col" style="padding:250px 60px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:124px;color:#fff;margin-top:40px">La garrapiñada<br>subió</h1>
<div style="font:800 360px/0.9 Brico;color:var(--amarillo);letter-spacing:-.05em;margin-top:10px">39%</div>
<div style="font:800 64px Brico;color:#fff">este año</div>
<div style="background:#fff;color:var(--verde);border-radius:30px;padding:30px 36px;margin-top:50px;width:100%">
<div style="font:800 42px Fig">Garrapiñada de maní 500 g</div><div style="font:800 110px/1 Brico;color:var(--rojo);margin-top:6px">$6.500</div>
<div style="border-top:2px solid rgba(16,37,28,.12);margin-top:20px;padding-top:18px;font:800 40px Fig;color:var(--gris)">o en el Navidad dulce <span style="color:var(--verde)">$23.500</span></div></div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:34px;background:var(--amarillo);color:var(--verde)")}
<div style="font:600 24px/1.3 Fig;color:#E5B8BE;margin-top:24px">${FUENTE}</div></div></div>`)];

// 5) DÁTILES CON CAROZO (brief de la tarea). El $10.900 del 3/11 venció: precio de la web hoy 11/12 → 1 kg $14.000 · 500 g $7.200
//    (/producto/LG-DATIL y LG-DATIL-500, 200, InStock). Ángulo: uso (mesa y pan dulce), un número grande, foto real.
p["2026-12-11-anuncio-datiles-carozo-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_DATILES_FEED_V02 (brief de la tarea, precio web 11/12)",
  `<div class="c"><div class="col" style="padding:0 50px"><div class="logo" style="font-size:28px">${LOGO}Acopio Saludable</div>
<h1 style="font-size:96px;margin-top:16px">Dátiles con carozo</h1>
<div style="font:700 34px Fig;color:var(--gris);margin-top:10px">Para la mesa dulce, el pan dulce y la picada</div>
<div style="margin-top:26px">${foto("datiles", 980, 430, 30)}</div>
<div style="display:flex;gap:40px;align-items:baseline;margin-top:22px"><span style="font:800 40px Fig">1 kg <span style="font:800 88px/1 Brico;color:var(--rojo)">$14.000</span></span><span style="font:800 40px Fig">½ kg <span style="font:800 64px/1 Brico">$7.200</span></span></div>
<div style="display:flex;gap:12px;margin-top:18px"><span class="chip a" style="font-size:27px;padding:11px 24px">Sin compra mínima en Carlos Paz</span><span class="chip b" style="font-size:27px;padding:11px 24px">Reparto de lunes a sábado</span></div>
${btn(980, 76, 34, "Pedilos: WhatsApp 3541 51-9630", "margin-top:16px")}</div></div>`)];
p["2026-12-11-anuncio-datiles-carozo-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_DATILES_STORY_V01 (brief de la tarea, precio web 11/12) · zona segura 250/300",
  `<div class="c"><div class="col" style="padding:250px 50px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<h1 style="font-size:116px;margin-top:24px">Dátiles<br>con carozo</h1>
<div style="font:700 40px/1.3 Fig;color:var(--gris);margin-top:14px">Para la mesa dulce,<br>el pan dulce y la picada</div>
<div style="margin-top:34px">${foto("datiles", 980, 470, 30)}</div>
<div style="font:800 46px Fig;margin-top:30px">1 kg <span style="font:800 130px/1 Brico;color:var(--rojo)">$14.000</span></div>
<div style="font:800 46px Fig;margin-top:6px">½ kg <span style="font:800 80px/1 Brico">$7.200</span></div>
<div style="margin-top:26px"><span class="chip a" style="font-size:36px;padding:16px 34px">Sin compra mínima en Carlos Paz</span></div>
${btn(960, 100, 46, "WhatsApp 3541 51-9630", "margin-top:26px")}</div></div>`)];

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
