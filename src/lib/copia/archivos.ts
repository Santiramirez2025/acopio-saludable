// Los formatos de la copia, sin librerías: una planilla .xlsx (zip), y el .tar.gz que baja la Mac (trae tar, no hace
// falta instalar nada). Funciones puras, sin base de datos.
import { deflateRawSync, gzipSync } from "node:zlib";

export type Archivo = { nombre: string; datos: Buffer };

const TABLA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABLA_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(archivos: Archivo[]): Buffer {
  const partes: Buffer[] = [];
  const indice: Buffer[] = [];
  let pos = 0;
  for (const a of archivos) {
    const nombre = Buffer.from(a.nombre, "utf8");
    const comp = deflateRawSync(a.datos);
    const comun = Buffer.alloc(26);
    comun.writeUInt16LE(20, 0); // versión
    comun.writeUInt16LE(0x0800, 2); // nombres en UTF-8
    comun.writeUInt16LE(8, 4); // deflate
    comun.writeUInt16LE(0, 6);
    comun.writeUInt16LE(0x21, 8); // 1/1/1980
    comun.writeUInt32LE(crc32(a.datos), 10);
    comun.writeUInt32LE(comp.length, 14);
    comun.writeUInt32LE(a.datos.length, 18);
    comun.writeUInt16LE(nombre.length, 22);
    const local = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), comun, nombre]);
    const cola = Buffer.alloc(14);
    cola.writeUInt32LE(pos, 10);
    indice.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), comun, cola, nombre]));
    partes.push(local, comp);
    pos += local.length + comp.length;
  }
  const dir = Buffer.concat(indice);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(dir.length, 12);
  fin.writeUInt32LE(pos, 16);
  return Buffer.concat([...partes, dir, fin]);
}

export function tarGz(archivos: Archivo[], fecha: Date): Buffer {
  const partes: Buffer[] = [];
  for (const a of archivos) {
    if (!/^[\x20-\x7e]{1,99}$/.test(a.nombre)) throw new Error(`Nombre no apto para tar: ${a.nombre}`);
    const h = Buffer.alloc(512);
    h.write(a.nombre, 0, "ascii");
    h.write("0000600\0", 100, "ascii"); // solo el dueño lo lee
    h.write("0000000\0", 108, "ascii");
    h.write("0000000\0", 116, "ascii");
    h.write(`${a.datos.length.toString(8).padStart(11, "0")}\0`, 124, "ascii");
    h.write(`${Math.floor(fecha.getTime() / 1000).toString(8).padStart(11, "0")}\0`, 136, "ascii");
    h.write("        ", 148, "ascii");
    h.write("0", 156, "ascii");
    h.write("ustar\0" + "00", 257, "ascii");
    let suma = 0;
    for (const x of h) suma += x;
    h.write(`${suma.toString(8).padStart(6, "0")}\0 `, 148, "ascii");
    partes.push(h, a.datos, Buffer.alloc((512 - (a.datos.length % 512)) % 512));
  }
  partes.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(partes));
}

export type Celda = string | number | Date | null | undefined;
export type Hoja = { nombre: string; columnas: { titulo: string; ancho: number }[]; filas: Celda[][] };

const MAX_CELDA = 32_767; // tope de Excel por celda
// Saca lo que XML no acepta (controles y medios emojis cortados): un solo carácter así deja la planilla sin abrir.
const xml = (s: string) =>
  s.toWellFormed().replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const letra = (i: number): string => (i < 26 ? "" : letra(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));
// Excel no tiene zona horaria: la fecha va en hora argentina (UTC−3, sin cambio de horario).
const serie = (d: Date) => (d.getTime() - 3 * 3_600_000) / 86_400_000 + 25_569;

function celda(v: Celda, ref: string, estilo: number): string {
  if (v === null || v === undefined || v === "") return "";
  if (v instanceof Date) return `<c r="${ref}" s="2"><v>${serie(v)}</v></c>`;
  if (typeof v === "number") return Number.isFinite(v) ? `<c r="${ref}" s="${estilo}"><v>${v}</v></c>` : "";
  // Siempre como texto: un nombre de cliente que empiece con «=» no se vuelve una fórmula.
  return `<c r="${ref}" t="inlineStr" s="${estilo}"><is><t xml:space="preserve">${xml(v.slice(0, MAX_CELDA))}</t></is></c>`;
}

export function xlsx(hojas: Hoja[]): Buffer {
  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const t = (nombre: string, s: string): Archivo => ({ nombre, datos: Buffer.from(cab + s, "utf8") });
  const hoja = (h: Hoja) => {
    const filas = [h.columnas.map((c) => c.titulo), ...h.filas].map((f, r) => `<row r="${r + 1}">${f.map((v, c) => celda(v, `${letra(c)}${r + 1}`, r === 0 ? 1 : 0)).join("")}</row>`);
    return `<worksheet ${ns}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${h.columnas
      .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho}" customWidth="1"/>`)
      .join("")}</cols><sheetData>${filas.join("")}</sheetData><autoFilter ref="A1:${letra(h.columnas.length - 1)}${h.filas.length + 1}"/></worksheet>`;
  };
  return zip([
    t("[Content_Types].xml", `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`),
    t("_rels/.rels", `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
    t("xl/workbook.xml", `<workbook ${ns} xmlns:r="${rel}"><sheets>${hojas.map((h, i) => `<sheet name="${xml(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`),
    t("xl/_rels/workbook.xml.rels", `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${hojas.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`),
    t("xl/styles.xml", `<styleSheet ${ns}><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`),
    ...hojas.map((h, i) => t(`xl/worksheets/sheet${i + 1}.xml`, hoja(h))),
  ]);
}
