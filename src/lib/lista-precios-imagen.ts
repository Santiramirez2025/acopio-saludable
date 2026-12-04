// La placa de la lista de precios: 2 columnas de productos con su foto, presentación y precio (ver lista-precios.ts).
// Sin JSX a propósito: se puede probar con tsx fuera de Next. Las fotos del catálogo son .webp y satori no las lee,
// así que cada una pasa por sharp a JPEG chico antes de entrar a la placa; la placa sale en JPEG (liviana para WhatsApp).

import { ImageResponse } from "next/og";
import sharp from "sharp";
import { i500, i700, s600, s700 } from "@/app/api/presupuesto-imagen/fuentes";

export type ItemLista = { nombre: string; detalle: string; precio: string; foto: Buffer | null };

const VERDE = "#10251C";
const VERDE_2 = "#1B3A2C";
const CREMA = "#F6EFDC";
const SOL = "#FFC83D";
const SUAVE = "rgba(246,239,220,0.66)";

type Nodo = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Nodo => ({ type, props: { style: { display: "flex", ...style }, ...(children === undefined ? {} : { children }), ...extra } });

const ANCHO = 1080;
const FOTO = 232;
const ALTO_FILA = FOTO + 28;

/** Foto cuadrada en JPEG para la placa; null si no se pudo leer. */
export async function fotoParaLista(origen: Buffer): Promise<Buffer | null> {
  try {
    // Las fotos propias traen su rótulo abajo y un sello arriba: se recorta esa franja para que no quede cortado.
    const m = await sharp(origen).metadata();
    const [w, alto] = [m.width ?? 0, m.height ?? 0];
    const base = w > 200 && alto > 200 ? sharp(origen).extract({ left: Math.round(w * 0.04), top: Math.round(alto * 0.07), width: Math.round(w * 0.92), height: Math.round(alto * 0.76) }) : sharp(origen);
    return await base.resize(FOTO * 2, FOTO * 2, { fit: "cover" }).jpeg({ quality: 78 }).toBuffer();
  } catch {
    return null;
  }
}

const corta = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`);

function tarjeta(it: ItemLista, key: string): Nodo {
  return h(
    "div",
    { width: 462, height: ALTO_FILA - 20, background: VERDE_2, borderRadius: 26, overflow: "hidden", alignItems: "stretch" },
    [
      it.foto
        ? { type: "img", props: { src: `data:image/jpeg;base64,${it.foto.toString("base64")}`, width: 190, height: ALTO_FILA - 20, style: { objectFit: "cover" } } }
        : h("div", { width: 190, height: ALTO_FILA - 20, background: "#254a39" }),
      h("div", { flexDirection: "column", justifyContent: "center", padding: "0 20px", flex: 1 }, [
        h("div", { fontFamily: "Serif", fontWeight: 600, fontSize: 31, lineHeight: 1.12, color: CREMA }, corta(it.nombre, 34)),
        h("div", { fontFamily: "Sans", fontWeight: 500, fontSize: 22, color: SUAVE, marginTop: 8 }, corta(it.detalle, 22)),
        h("div", { fontFamily: "Serif", fontWeight: 700, fontSize: 46, color: SOL, marginTop: 10 }, it.precio),
      ]),
    ],
    { key },
  );
}

export async function placaLista(a: { titulo: string; fecha: string; items: ItemLista[] }): Promise<Buffer> {
  const filas: ItemLista[][] = [];
  for (let i = 0; i < a.items.length; i += 2) filas.push(a.items.slice(i, i + 2));
  const alto = 300 + filas.length * ALTO_FILA + 150;
  const arbol = h("div", { width: "100%", height: "100%", flexDirection: "column", background: VERDE, padding: "56px 64px 48px", color: CREMA }, [
    h("div", { justifyContent: "space-between", alignItems: "center" }, [
      h("div", { flexDirection: "column" }, [
        h("div", { fontFamily: "Sans", fontWeight: 700, fontSize: 40, letterSpacing: -1 }, ["Acopio", h("span", { color: SOL }, ".")]),
        h("div", { fontFamily: "Sans", fontWeight: 500, fontSize: 22, color: SUAVE, marginTop: -2 }, "saludable · Villa Carlos Paz"),
      ]),
      h("div", { fontFamily: "Sans", fontWeight: 700, fontSize: 22, letterSpacing: 3, color: VERDE, background: SOL, padding: "12px 22px", borderRadius: 999 }, "LISTA DE PRECIOS"),
    ]),
    h("div", { flexDirection: "column", marginTop: 40 }, [
      h("div", { fontFamily: "Serif", fontWeight: 600, fontSize: 60, lineHeight: 1.08 }, a.titulo),
      h("div", { fontFamily: "Sans", fontWeight: 500, fontSize: 25, color: SUAVE, marginTop: 10 }, `Precios de hoy, ${a.fecha} · Fraccionado en el día`),
    ]),
    h(
      "div",
      { flexDirection: "column", marginTop: 34, gap: 28 },
      filas.map((f, i) => h("div", { gap: 28 }, f.map((it, j) => tarjeta(it, `t${i}-${j}`)), { key: `f${i}` })),
    ),
    h("div", { marginTop: 36, justifyContent: "space-between", alignItems: "center" }, [
      h("div", { fontFamily: "Sans", fontWeight: 700, fontSize: 28 }, "Decinos qué querés y te lo llevamos a tu casa"),
      h("div", { fontFamily: "Sans", fontWeight: 500, fontSize: 24, color: SUAVE }, "acopiosaludable.com"),
    ]),
  ]);
  const png = Buffer.from(
    await new ImageResponse(arbol as never, {
      width: ANCHO,
      height: alto,
      fonts: [
        { name: "Serif", data: s600(), weight: 600, style: "normal" },
        { name: "Serif", data: s700(), weight: 700, style: "normal" },
        { name: "Sans", data: i500(), weight: 500, style: "normal" },
        { name: "Sans", data: i700(), weight: 700, style: "normal" },
      ],
    }).arrayBuffer(),
  );
  return sharp(png).jpeg({ quality: 84 }).toBuffer();
}
