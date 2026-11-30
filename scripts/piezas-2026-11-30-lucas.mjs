// Piezas del 30/11/2026 (Lucas). Versiones nuevas de diseños ya usados, con el PRECIO COMO VARIABLE
// (devolución de Juli 29/11: re-renderizar el día que sale). Verificado hoy 30/11 en la web (200, InStock)
// y en /lista-precios.csv:
// /combos/alacena-de-frutos-secos $44.000 (mix clásico con cajú, nuez mariposa blanca light, pasas; 1 kg c/u) ·
// /combos/despensa-4-kilos $30.500, sueltos $35.900 (avena fina, dátiles con carozo, mix con girasol, pasas; 1 kg c/u) ·
// /combos/mesa-navidena $47.000 · /combos/trio-de-la-manana $24.000, sueltos $29.700 (avena $4.500 + granola $13.700 + mix $11.500) ·
// mix clásico con cajú y girasol 1 kg $11.500 · mix clásico con cajú 1 kg $14.000.
// Política del panel: sin compra mínima en Carlos Paz, envío $3.000; sin «sin cargo», sin medio de pago, sin salud.
// DESPENSA: HOY NO HAY DÁTILES (panel 30/11). Las piezas de Despensa quedan listas pero NO se publican hasta que vuelvan.
// Uso: node scripts/piezas-2026-11-30-lucas.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, writeFileSync } from "node:fs";
const DIR = new URL("../public/img/marketing/", import.meta.url).pathname;
const F = (n) => readFileSync(`${DIR}fuentes/${n}.html`, "utf8");

const PRECIO = {
  alacena: "$44.000",
  despensa: "$30.500", despensaSueltos: "$35.900", despensaAhorro: "$5.400",
  mesa: "$47.000",
  trioSueltos: "$29.700",
  mixGirasol: "$11.500", mixCaju: "$14.000",
};
const NOTA = "Lucas 30/11/2026 · precios verificados 30/11 en la web · sin aprobar ni publicar";
const nota = (h, extra) => h.replace(/<!--.*?-->/s, `<!-- ${NOTA} · ${extra} -->`);
const todos = (h, a, b) => { if (!h.includes(a)) throw new Error(`no encontré «${a}»`); return h.split(a).join(b); };

const p = {};
// 1) ALACENA V02 (Paula 29/11): $41.000 → $44.000; nombre exacto de la nuez del combo.
for (const t of ["1080", "1920"]) {
  let h = F(`2026-11-27-anuncio-alacena-${t}`);
  h = todos(h, "$41.000", PRECIO.alacena);
  h = h.split("Nuez mariposa light").join("Nuez mariposa blanca");
  p[`2026-11-30-anuncio-alacena-${t}-v02`] = [1080, t === "1080" ? 1080 : 1920, nota(h, `ACOPIO_ALACENA_${t === "1080" ? "FEED" : "STORY"}_V02 (reemplaza 2026-11-27-anuncio-alacena-${t}, bloqueada a $41.000)`)];
}
// 2) DESPENSA 4 KG V03 (Paula 29/11 + prompt): $28.000 → $30.500, sueltos $31.800 → $35.900. EN ESPERA: sin dátiles.
for (const t of ["1080", "1920"]) {
  let h = F(`2026-11-25-anuncio-despensa-avena-${t}-v02`);
  h = todos(h, "$28.000", PRECIO.despensa);
  h = todos(h, "$31.800", PRECIO.despensaSueltos);
  p[`2026-11-30-anuncio-despensa-${t}-v03`] = [1080, t === "1080" ? 1080 : 1920, nota(h, `ACOPIO_DESPENSA_${t === "1080" ? "FEED" : "STORY"}_V03 (reemplaza 2026-11-25-anuncio-despensa-avena-${t}-v02) · EN ESPERA hasta que vuelvan los dátiles`)];
}
// 2b) DESPENSA variante B (A/B de titular: cantidad vs. ahorro), 1080. Misma foto, mismo precio.
{
  let h = p["2026-11-30-anuncio-despensa-1080-v03"][2];
  h = todos(h, `4 kilos de despensa<br><em>por ${PRECIO.despensa}</em>`, `Ahorrás ${PRECIO.despensaAhorro}<br><em>llevando los 4 kilos</em>`);
  p["2026-11-30-anuncio-despensa-ahorro-1080"] = [1080, 1080, nota(h, "ACOPIO_DESPENSA_AHORRO_FEED_V01 · variante B (titular ahorro) de la V03 (titular cantidad) · EN ESPERA hasta que vuelvan los dátiles")];
}
// 3) REGALO EMPRESAS V02 (Paula 28/11): $46.000 → $47.000.
for (const t of ["1080", "1920"]) {
  const h = todos(F(`2026-11-25-anuncio-regalo-empresas-${t}`), "$46.000", PRECIO.mesa);
  p[`2026-11-30-anuncio-regalo-empresas-${t}-v02`] = [1080, t === "1080" ? 1080 : 1920, nota(h, `ACOPIO_REGALO_EMPRESAS_V02 (reemplaza 2026-11-25-anuncio-regalo-empresas-${t})`)];
}
// 4) DOS MIXES V02 (Juli 29/11): $10.500 → $11.500 y $12.500 → $14.000.
for (const [a, t, w] of [["post", "1080", 1080], ["historia", "1920", 1920]]) {
  let h = F(`2026-11-27-dos-mixes-${a}-${t}`);
  h = todos(h, "$10.500", PRECIO.mixGirasol);
  h = todos(h, "$12.500", PRECIO.mixCaju);
  p[`2026-11-30-dos-mixes-${a}-${t}-v02`] = [1080, w, nota(h, `ACOPIO_DOS_MIXES_${a === "post" ? "FEED" : "STORY"}_V02 (reemplaza 2026-11-27-dos-mixes-${a}-${t})`)];
}
// 5) TRÍO DE LA MAÑANA FEED V02 (Juli 29/11): sueltos $28.700 → $29.700; sigue $24.000.
p["2026-11-30-trio-manana-post-1080-v02"] = [1080, 1080, nota(todos(F("2026-11-27-trio-manana-post-1080"), "$28.700", PRECIO.trioSueltos), "ACOPIO_TRIO_MANANA_FEED_V02 (reemplaza 2026-11-27-trio-manana-post-1080)")];

const PROHIBIDO = /al recibir|contra entrega|cuando llega|cuando te llega|antes de pagar|sin cargo|gratis|sin TACC|cel[ií]ac|saludable para|Deglet|Argelia/i;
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
