import { test } from "node:test";
import assert from "node:assert/strict";
import { gunzipSync, inflateRawSync } from "node:zlib";
import { crc32, tarGz, xlsx } from "./copia/archivos";
import { armarCopia, claveTelefono, clientes, type DatosCopia, type PedidoCopia } from "./copia/armar";
import { comandoMac } from "./copia/comando";
import { jsonSeguro } from "./copia/pagina";

const f = new Date("2026-12-24T15:30:00Z");
const pedido = (p: Partial<PedidoCopia>): PedidoCopia => ({
  id: 1, estado: "PAGADO", medioPago: "AL_RECIBIR", nombre: "Ana Prueba", email: "", telefono: "3510000001", calle: "Calle 1", ciudad: "Córdoba", provincia: "Córdoba", cp: "5000",
  notas: null, ubicacion: null, total: 24000, envioCobrado: 0, envioNombre: "", tracking: null, pagadoAt: null, createdAt: f, items: [{ codigo: "X", producto: "Trío", presentacion: "3 kg", cantidad: 1, precioUnitario: 24000 }], ...p,
});
const datos: DatosCopia = {
  fecha: f,
  pedidos: [pedido({}), pedido({ id: 2, nombre: "Ana P.", calle: "Calle Nueva 2", estado: "CANCELADO" })],
  charlas: [{ telefono: "5493510000001", nombre: "anita", baja: true, ultimoMensaje: f }],
  mensajes: [{ telefono: "5493510000001", de: "cliente", texto: '</script><img src=x onerror=alert(1)> =1+1 \u0007 ñ 🙌', fecha: f }],
  precios: [{ codigo: "C", producto: "Dátiles", presentacion: "1 kg", precio: 9000, enVenta: true }],
};

/** Lee un zip por su índice, como hace Excel. */
function abrirZip(b: Buffer): Record<string, string> {
  const r: Record<string, string> = {};
  let p = b.readUInt32LE(b.length - 6);
  for (let i = 0; i < b.readUInt16LE(b.length - 12); i++) {
    const crc = b.readUInt32LE(p + 16), comp = b.readUInt32LE(p + 20), largo = b.readUInt16LE(p + 28), local = b.readUInt32LE(p + 42);
    const nombre = b.toString("utf8", p + 46, p + 46 + largo);
    const d = inflateRawSync(b.subarray(local + 30 + largo, local + 30 + largo + comp));
    assert.equal(crc32(d), crc);
    r[nombre] = d.toString("utf8");
    p += 46 + largo;
  }
  return r;
}

test("el que compra como 351… y escribe como 549351… es un solo cliente, con su última dirección", () => {
  assert.equal(claveTelefono("+54 9 351 000-0001"), claveTelefono("3510000001"));
  const cs = clientes(datos);
  assert.equal(cs.length, 1);
  assert.deepEqual([cs[0].nombre, cs[0].telefono, cs[0].direccion, cs[0].pedidos.length, cs[0].mensajes.length, cs[0].baja], ["Ana P.", "5493510000001", "Calle Nueva 2, Córdoba, Córdoba", 2, 1, true]);
});

test("pedidos sin teléfono no se mezclan entre sí", () => {
  assert.equal(clientes({ ...datos, charlas: [], mensajes: [], pedidos: [pedido({ telefono: "" }), pedido({ id: 2, telefono: "" })] }).length, 2);
});

test("lo que escribe un cliente no puede cerrar la etiqueta ni volverse fórmula", () => {
  const { archivos } = armarCopia(datos, {});
  const html = archivos[0].datos.toString("utf8");
  assert.equal(html.match(/<\/script>/g)?.length, 2);
  assert.ok(html.trimEnd().endsWith("<!-- fin de la copia -->"));
  assert.deepEqual(JSON.parse(jsonSeguro(datos.mensajes[0].texto)), datos.mensajes[0].texto);
  const hoja = abrirZip(archivos[1].datos)["xl/worksheets/sheet3.xml"];
  assert.ok(hoja.includes("&lt;/script&gt;") && !hoja.includes("\u0007") && !hoja.includes("<f>"));
});

test("la planilla guarda la hora argentina y corta la celda en el tope de Excel", () => {
  const x = abrirZip(xlsx([{ nombre: "H", columnas: [{ titulo: "a", ancho: 9 }, { titulo: "b", ancho: 9 }], filas: [[new Date("2026-12-24T15:00:00Z"), "z".repeat(40_000)]] }]))["xl/worksheets/sheet1.xml"];
  assert.ok(x.includes("<v>46380.5</v>")); // 24/12/2026 12:00
  assert.equal(x.match(/z{1000,}/)![0].length, 32_767);
});

test("el tar trae los tres archivos enteros", () => {
  const t = gunzipSync(armarCopia(datos, { Order: [] }).paquete);
  const nombres: string[] = [];
  for (let p = 0; t[p]; ) {
    nombres.push(t.toString("ascii", p, t.indexOf(0, p)));
    p += 512 + Math.ceil(parseInt(t.toString("ascii", p + 124, p + 135), 8) / 512) * 512;
  }
  assert.deepEqual(nombres, ["Acopio sin internet.html", "Acopio.xlsx", "datos.json"]);
  assert.throws(() => tarGz([{ nombre: "ñ.txt", datos: Buffer.from("") }], f));
});

test("el comando de instalación lleva el código y nada más", () => {
  assert.equal(comandoMac("https://www.acopiosaludable.com", "ab12"), "curl -fsSL --retry 10 --retry-all-errors --retry-delay 5 https://www.acopiosaludable.com/copia-mac.sh | bash -s -- ab12");
});
