// Imagen del presupuesto o del recibo que el bot manda por WhatsApp (ver lib/comprobante.ts).
import { ImageResponse } from "next/og";
import { leerComprobante } from "@/lib/presupuesto-imagen";
import { i500 as fI500, i700 as fI700, s400 as fS400, s600 as fS600, s700 as fS700 } from "./fuentes";

export const runtime = "edge";

const VERDE = "#10251C";
const VERDE_2 = "#1B3A2C";
const CREMA = "#F6EFDC";
const SOL = "#FFC83D";
const SUAVE = "rgba(246,239,220,0.62)";
const LINEA = "rgba(246,239,220,0.16)";


const ISOTIPO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#F6EFDC"/><g transform="translate(50,50) scale(.78) translate(-50,-50)"><g fill="#10251C"><path transform="translate(36.7,50) rotate(23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/><path transform="translate(63.3,50) rotate(-23)" d="M0,-34 C17,-17 17,15 0,34 C-17,15 -17,-17 0,-34Z"/></g><circle cx="50" cy="68" r="8" fill="#0F6B4F"/></g></svg>',
  );

export async function GET(req: Request) {
  const u = new URL(req.url);
  const c = await leerComprobante(u.searchParams.get("d"), u.searchParams.get("s"));
  if (!c) return new Response("No encontrado", { status: 404 });

  const [s400, s600, s700, i500, i700] = [fS400(), fS600(), fS700(), fI500(), fI700()];

  const entregado = c.t === "e";
  const recibo = c.t === "r" || entregado;
  const caja = c.t === "n";
  const items = c.items.slice(0, 12);
  // Alto según renglones: un nombre largo ocupa dos líneas.
  const altoItems = items.reduce((a, [n]) => a + (n.length > 30 ? 128 : 92), 0);
  const alto = 470 + altoItems + (c.envio ? 92 : 0) + (caja && c.antes ? 92 : 0) + (caja && c.precioCaja ? 92 : 0) + 130 + (c.entrega || c.pago ? 60 + (c.entrega ? 70 : 0) + (c.pago ? 70 : 0) : 0) + 120;

  const fila = (izq: string, der: string, opts: { fuerte?: boolean; tenue?: boolean; key?: string } = {}) => (
    <div
      key={opts.key}
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: 40,
        padding: opts.fuerte ? "30px 0 10px" : "22px 0",
        borderBottom: opts.fuerte ? "none" : `1.5px solid ${LINEA}`,
      }}
    >
      <div style={{ display: "flex", flex: 1, fontFamily: "Serif", fontWeight: opts.fuerte ? 700 : 400, fontSize: opts.fuerte ? 54 : 42, lineHeight: 1.2, color: opts.tenue ? SUAVE : CREMA }}>
        {izq}
      </div>
      <div style={{ display: "flex", fontFamily: "Serif", fontWeight: opts.fuerte ? 700 : 600, fontSize: opts.fuerte ? 64 : 42, lineHeight: 1.2, color: opts.fuerte ? SOL : opts.tenue ? SUAVE : CREMA }}>
        {der}
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: VERDE, padding: "64px 72px 56px", color: CREMA }}>
        {/* Marca y tipo de comprobante */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ISOTIPO} width={76} height={76} alt="" />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 700, fontSize: 40, letterSpacing: -1 }}>
                Acopio<span style={{ color: SOL }}>.</span>
              </div>
              <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 500, fontSize: 22, color: SUAVE, marginTop: -2 }}>saludable · Villa Carlos Paz</div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Sans",
              fontWeight: 700,
              fontSize: 22,
              letterSpacing: 3,
              color: VERDE,
              background: SOL,
              padding: "12px 22px",
              borderRadius: 999,
            }}
          >
            {entregado ? "PAGADO Y ENTREGADO" : recibo ? "PEDIDO CONFIRMADO" : caja ? "CAJA NAVIDEÑA" : "PRESUPUESTO"}
          </div>
        </div>

        {/* Título */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 600, fontSize: 62, lineHeight: 1.1 }}>
            {entregado ? `Tu recibo${c.para ? `, ${c.para}` : ""}` : recibo ? `Tu pedido${c.para ? `, ${c.para}` : ""}` : caja ? `Tu Caja Navideña${c.para ? `, ${c.para}` : ""}` : `Tu presupuesto${c.para ? `, ${c.para}` : ""}`}
          </div>
          <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 500, fontSize: 26, color: SUAVE, marginTop: 14 }}>
            {[c.nro, c.fecha.charAt(0).toUpperCase() + c.fecha.slice(1), recibo ? null : caja ? "Armada con lo que más te gustó · vale hasta el 23/12" : "Precios válidos por 48 h"].filter(Boolean).join("  ·  ")}
          </div>
        </div>

        {/* Tabla */}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 40, background: VERDE_2, borderRadius: 28, padding: "18px 40px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderBottom: `1.5px solid ${LINEA}` }}>
            <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 700, fontSize: 40 }}>Producto</div>
            <div style={{ display: "flex", fontFamily: "Serif", fontWeight: 700, fontSize: 40 }}>Precio</div>
          </div>
          {items.map(([n, p], i) => fila(n, p, { key: `i${i}` }))}
          {caja && c.antes ? fila("Por separado", c.antes, { tenue: true }) : null}
          {caja && c.precioCaja ? fila("Precio de caja", c.precioCaja) : null}
          {c.envio ? fila("Envío", c.envio, { tenue: true }) : null}
          {fila(entregado ? "Total pagado" : "Total", c.total, { fuerte: true })}
        </div>

        {/* Entrega y pago */}
        {c.entrega || c.pago ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 36, gap: 18 }}>
            {c.entrega ? (
              <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: "Sans", fontWeight: 500, fontSize: 30 }}>
                <div style={{ display: "flex", width: 14, height: 14, borderRadius: 7, background: SOL }} />
                <span style={{ color: SUAVE, marginRight: 8 }}>Entrega</span>
                <span>{c.entrega}</span>
              </div>
            ) : null}
            {c.pago ? (
              <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: "Sans", fontWeight: 500, fontSize: 30 }}>
                <div style={{ display: "flex", width: 14, height: 14, borderRadius: 7, background: SOL }} />
                <span style={{ color: SUAVE, marginRight: 8 }}>Pago</span>
                <span>{c.pago}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Pie */}
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "center", paddingTop: 28, borderTop: `1.5px solid ${LINEA}` }}>
          <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 500, fontSize: 24, color: SUAVE }}>{entregado ? "Comprobante interno · No válido como factura" : "Fraccionado en el día · Te lo llevamos a tu casa"}</div>
          <div style={{ display: "flex", fontFamily: "Sans", fontWeight: 700, fontSize: 24, color: SOL }}>acopiosaludable.com</div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: Math.min(Math.max(alto, 1080), 2400),
      fonts: [
        { name: "Serif", data: s400, weight: 400, style: "normal" },
        { name: "Serif", data: s600, weight: 600, style: "normal" },
        { name: "Serif", data: s700, weight: 700, style: "normal" },
        { name: "Sans", data: i500, weight: 500, style: "normal" },
        { name: "Sans", data: i700, weight: 700, style: "normal" },
      ],
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
  );
}
