// Piezas del 2/12/2026 (Lucas). Precios verificados hoy 2/12 en la web (200, InStock):
// /combos/trio-de-la-manana $24.000 (avena fina 1 kg · granola tradicional 1 kg · mix clásico con cajú y girasol 1 kg) ·
// /combos/picada-de-navidad $40.500 · /producto/LG-MANISS $4.900 (maní repelado sin sal x 1 kg).
// Pedidos del panel: Paula 1/12 (Trío anuncio feed+story), Paula 30/11 (Picada empresas feed+story),
// Juli 1/12 (historia «sin compra mínima» con foto de pedido real + historia maní $4.900).
// Política vigente del panel: sin medio de pago, sin «sin cargo/gratis», sin salud ni sin TACC, sin dátiles en el Trío.
// Uso: node scripts/piezas-2026-12-02-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;
const F = (n) => readFileSync(`${DIR}fuentes/${n}.html`, "utf8");

const PRECIO = { trio: "$24.000", picada: "$40.500", mani: "$4.900" };
const NOTA = "Lucas 2/12/2026 · precios verificados 2/12 en la web · sin aprobar ni publicar";
const todos = (h, a, b) => { if (!h.includes(a)) throw new Error(`no encontré «${a}»`); return h.split(a).join(b); };

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#FFC83D"/><g transform="translate(50,50) scale(.78) translate(-50,-50)"><g fill="#10251C"><path transform="translate(36.7,50) rotate(23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/><path transform="translate(63.3,50) rotate(-23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/></g><circle cx="50" cy="68" r="8" fill="#FFC83D"/></g></svg>`;
const WA = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>`;
const doc = (w, h, nota, body, extraCss = "") => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="acopio-piezas.css"><style>body,.c{width:${w}px;height:${h}px}.col{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.col>*{flex:none}${extraCss}</style></head><body><!-- ${NOTA} · ${nota} -->${body}</body></html>`;

// Tarjetas del Trío: fotos reales de mix y granola; la avena no tiene foto real → tarjeta tipográfica (igual que V02).
const tarjetas = (s, f) => `<div style="display:grid;grid-template-columns:repeat(3,${s}px);gap:16px">
<div><div class="foto" style="width:${s}px;height:${s}px;border-radius:22px"><img class="real" src="../../reales/real-mix.jpg" style="object-position:50% 62%;transform:scale(1.5);transform-origin:50% 62%"></div><div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:#fff">1 kg mix con cajú<br>y girasol</div></div>
<div><div style="width:${s}px;height:${s}px;border-radius:22px;background:var(--amarillo);color:var(--verde);display:flex;align-items:center;justify-content:center;font:800 ${Math.round(s / 6)}px/1.02 Brico;text-align:center">Avena<br>arrollada</div><div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:#fff">1 kg avena<br>arrollada fina</div></div>
<div><div class="foto" style="width:${s}px;height:${s}px;border-radius:22px"><img class="real" src="../../reales/real-granola.jpg" style="object-position:50% 55%;transform:scale(1.4);transform-origin:50% 55%"></div><div style="font:800 ${f}px/1.15 Fig;margin-top:8px;color:#fff">1 kg granola<br>tradicional</div></div></div>`;

const p = {};
// 1) TRÍO ANUNCIO (Paula 1/12): titular «$24.000 = 3 kilos». Precio como protagonista (devolución de Juli 1/12).
p["2026-12-02-anuncio-trio-manana-1080"] = [1080, 1080, doc(1080, 1080, "ACOPIO_TRIO_MANANA_ANUNCIO_FEED_V01 (pedido de Paula 1/12) · sin dátiles, sin medio de pago",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:0 50px;color:#fff"><div class="logo" style="color:#fff;font-size:28px">${LOGO}Acopio Saludable</div>
<div style="font:800 36px Fig;color:#C9D6CF;margin-top:14px">Trío de la mañana</div>
<h1 style="font-size:150px;line-height:.95;margin-top:4px;color:var(--amarillo)">${PRECIO.trio}<br><span style="color:#fff">= 3 kilos</span></h1>
<div style="margin-top:26px">${tarjetas(250, 24)}</div>
<div class="btn" style="width:940px;height:74px;font-size:32px;background:var(--amarillo);color:var(--verde);margin-top:24px">${WA}Pedilo: WhatsApp 3541 51-9630</div>
<div style="font:700 22px Fig;color:#C9D6CF;margin-top:12px">Te lo llevamos a tu casa en Carlos Paz y la zona</div></div></div>`)];
p["2026-12-02-anuncio-trio-manana-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_TRIO_MANANA_ANUNCIO_STORY_V01 (pedido de Paula 1/12) · zona segura 250/300",
  `<div class="c" style="background:var(--verde)"><div class="col" style="padding:250px 50px 300px;color:#fff"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<div style="font:800 50px Fig;color:#C9D6CF;margin-top:26px">Trío de la mañana</div>
<h1 style="font-size:210px;line-height:.92;margin-top:6px;color:var(--amarillo)">${PRECIO.trio}<br><span style="color:#fff">= 3 kilos</span></h1>
<div style="margin-top:40px">${tarjetas(300, 30)}</div>
<div class="btn" style="width:960px;height:96px;font-size:42px;background:var(--amarillo);color:var(--verde);margin-top:40px">${WA}WhatsApp 3541 51-9630</div>
<div style="font:700 30px/1.3 Fig;color:#C9D6CF;margin-top:16px">Te lo llevamos a tu casa<br>en Carlos Paz y la zona</div></div></div>`)];

// 2) PICADA EMPRESAS (Paula 30/11): parte de la V02 del 28/11, título nuevo, sin línea de envío ni pago.
for (const [t, a] of [["1080", "post-1080-v02"], ["1920", "historia-1920-v02"]]) {
  let h = F(`2026-11-28-picada-navidad-${a}`);
  h = h.replace(/<!--.*?-->/s, `<!-- ${NOTA} · ACOPIO_PICADA_EMPRESAS_${t === "1080" ? "FEED" : "STORY"}_V01 (pedido de Paula 30/11, base 2026-11-28-picada-navidad-${a}) -->`);
  h = t === "1080"
    ? todos(h, `La picada de las fiestas,<br><span style="color:var(--amarillo)">resuelta</span>`, `Regalá la picada<br><span style="color:var(--amarillo)">de las fiestas</span>`)
    : todos(h, `La picada<br>de las fiestas,<br><span style="color:var(--amarillo)">resuelta</span>`, `Regalá<br>la picada<br><span style="color:var(--amarillo)">de las fiestas</span>`);
  h = todos(h, ">Picada de Navidad<", ">Regalo empresarial · Picada de Navidad<");
  h = t === "1080"
    ? h.replace(/<div style="margin-top:10px"><div style="font:700 20px Fig;color:#C9D6CF">.*?<\/div><\/div>/s, `<div style="margin-top:12px"><div style="font:700 24px Fig;color:#C9D6CF">Para tu equipo, tus clientes o tu familia</div></div>`)
    : h.replace(/<div style="margin-top:14px"><div style="display:flex.*?<\/div><\/div>(?=<\/div><\/div><\/body>)/s, `<div style="margin-top:18px"><div style="font:700 34px/1.3 Fig;color:#C9D6CF">Para tu equipo, tus clientes<br>o tu familia</div></div>`);
  if (/Envío|compra mínima/.test(h)) throw new Error(`picada ${t}: quedó línea de envío`);
  if (!h.includes(PRECIO.picada)) throw new Error("picada sin precio vigente");
  p[`2026-12-02-anuncio-picada-empresas-${t}`] = [1080, t === "1080" ? 1080 : 1920, h];
}

// 3) SIN COMPRA MÍNIMA (Juli 1/12): foto real de las bolsas del reparto en la camioneta (frames/camioneta.jpg).
p["2026-12-02-sin-minimo-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_SIN_MINIMO_STORY_V01 (pedido de Juli 1/12) · foto real: bolsas del reparto en la camioneta · zona segura 250/300",
  `<div class="c" style="background:var(--verde)"><img src="frames/camioneta.jpg" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%">
<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(16,37,28,.92) 0%,rgba(16,37,28,.55) 34%,rgba(16,37,28,0) 48%,rgba(16,37,28,0) 58%,rgba(16,37,28,.9) 74%,rgba(16,37,28,.97) 100%)"></div>
<div style="position:absolute;left:60px;right:60px;top:230px;color:#fff;text-align:left"><div class="logo" style="color:#fff">${LOGO}Acopio Saludable</div>
<h1 style="font-size:104px;margin-top:26px">Pedí lo que necesites:<br><span style="color:var(--amarillo)">sin compra mínima en Carlos Paz</span></h1></div>
<div style="position:absolute;left:60px;right:60px;bottom:290px;color:#fff;text-align:left">
<div style="display:inline-block;background:var(--amarillo);color:var(--verde);border-radius:18px;padding:14px 26px;font:800 44px Fig">Envío $3.000</div>
<div style="font:700 40px/1.25 Fig;margin-top:16px">Sale el reparto a las 16</div>
<div class="btn" style="width:960px;height:110px;font-size:50px;background:var(--amarillo);color:var(--verde);margin-top:30px">${WA}3541 51-9630</div></div></div>`)];

// 4) MANÍ SIN SAL (Juli 1/12): tipográfica, no hay foto real del maní (SIN_FOTO_PROPIA). Precio domina sobre el nombre.
p["2026-12-02-mani-4900-historia-1920"] = [1080, 1920, doc(1080, 1920, "ACOPIO_MANI_STORY_V01 (pedido de Juli 1/12, apoya el reel de Fran del 3/12) · /producto/LG-MANISS $4.900 · tipográfica: sin foto real del maní",
  `<div class="c" style="background:var(--crema)"><div class="col" style="padding:250px 60px 300px"><div class="logo">${LOGO}Acopio Saludable</div>
<div class="ceja" style="margin-top:40px">Para las fiestas</div>
<div style="font:800 64px/1.05 Brico;margin-top:36px">Maní repelado<br>sin sal</div>
<div style="font:800 250px/1 Brico;letter-spacing:-.04em;color:var(--rojo);margin-top:20px">${PRECIO.mani}</div>
<div style="font:800 52px Fig;margin-top:4px">el kilo</div>
<div style="font:600 44px/1.25 Fig;color:#33473C;margin-top:44px">para la garrapiñada<br>de las fiestas</div>
<div class="btn" style="width:960px;height:100px;font-size:44px;background:var(--verde);color:var(--crema);margin-top:56px">${WA}WhatsApp 3541 51-9630</div></div></div>`)];

const PROHIBIDO = /al recibir|contra entrega|cuando llega|cuando te llega|antes de pagar|sin cargo|gratis|transferencia|mercado ?pago|sin TACC|cel[ií]ac|saludable para|Deglet|Argelia|d[aá]til/i;
const nav = await chromium.launch();
for (const [base, [w, h, html]] of Object.entries(p)) {
  const texto = html.replace(/<!--.*?-->/gs, "").replace(/<svg.*?<\/svg>/gs, "").replace(/<style.*?<\/style>/gs, "").replace(/<[^>]+>/g, " ").replace(/Acopio Saludable|acopiosaludable/g, "");
  if (PROHIBIDO.test(texto)) throw new Error(`${base}: texto prohibido «${texto.match(PROHIBIDO)[0]}»`);
  const src = `${DIR}fuentes/${base}.html`; writeFileSync(src, html);
  const pg = await nav.newPage({ viewport: { width: w, height: h } });
  await pg.goto(`file://${src}`); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
  const over = await pg.evaluate(([W, H]) => [...document.querySelectorAll("h1,div,span")].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 || r.bottom > H + 1 || r.top < -1; }).filter(e => !e.querySelector("img") && !e.matches("img") && !e.style.inset).length, [w, h]);
  await pg.screenshot({ path: `${DIR}${base}.jpg`, type: "jpeg", quality: 85 });
  console.log(base, "desbordes:", over);
}
await nav.close();
