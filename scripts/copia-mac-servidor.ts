// Servidor de mentira para probar public/copia-mac.sh en una Mac de verdad, con datos inventados. Lo usa
// scripts/copia-mac-prueba.sh. El archivo $MODO dice cómo contesta: ok, frenado (403 las dos primeras), cortada, quitada.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { armarCopia, type DatosCopia } from "../src/lib/copia/armar";

const CLAVE = `copia_${"a1".repeat(32)}`; // secretos:ignorar (inventada)
const CODIGO = "0123456789abcdef".repeat(2);
let usado = false, script = 0, copias = 0, frenos = 0;

createServer(async (req, res) => {
  const fin = (estado: number, cuerpo: string | Buffer = "") => res.writeHead(estado).end(cuerpo);
  let cuerpo = "";
  for await (const x of req) cuerpo += x;
  if (req.url === "/copia-mac.sh") return script++ === 0 ? fin(403, "checkpoint") : fin(200, readFileSync("public/copia-mac.sh"));
  if (req.url === "/api/copia/vincular") {
    const b = new URLSearchParams(cuerpo);
    if (usado || b.get("codigo") !== CODIGO || !b.get("equipo")) return fin(410, "vencido");
    usado = true;
    return fin(200, `${CLAVE}\n`);
  }
  if (req.url === "/api/admin/copia") {
    const modo = readFileSync(process.env.MODO!, "utf8").trim();
    if (modo === "quitada" || req.headers.authorization !== `Bearer ${CLAVE}`) return fin(401);
    if (modo === "frenado" && frenos++ < 2) return fin(403, "checkpoint");
    const fecha = new Date();
    const datos: DatosCopia = {
      fecha, pedidos: [], precios: [], charlas: [{ telefono: "5493510000001", nombre: `Cliente inventado ${++copias}`, baja: false, ultimoMensaje: fecha }],
      mensajes: Array.from({ length: 2000 }, (_, i) => ({ telefono: "5493510000001", de: "cliente", texto: `Mensaje inventado ${i} ${Math.random()}`, fecha })),
    };
    const { paquete } = armarCopia(datos, { copias });
    return fin(200, modo === "cortada" ? paquete.subarray(0, paquete.length / 2) : paquete);
  }
  fin(404);
}).listen(3999, "127.0.0.1", () => console.log("listo"));
