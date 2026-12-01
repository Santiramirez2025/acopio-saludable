import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { igualesTiempoConstante, leerComprobante, urlComprobante, type Comprobante } from "./presupuesto-imagen";
import { urlComprobanteSync } from "./presupuesto-firma";

const c: Comprobante = { t: "p", fecha: "1 de diciembre", items: [["Mix 500 g", "$10.000"]], total: "$10.000" };
const partes = (url: string) => { const u = new URL(url); return [u.searchParams.get("d"), u.searchParams.get("s")] as const; };

test("igualesTiempoConstante: iguales, distintos y largos distintos", () => {
  assert.equal(igualesTiempoConstante("abc", "abc"), true);
  assert.equal(igualesTiempoConstante("abc", "abd"), false);
  assert.equal(igualesTiempoConstante("abc", "ab"), false);
  assert.equal(igualesTiempoConstante("", ""), true);
});

test("comprobante: firma válida se lee; alterada, cortada o con otro secreto no", async () => {
  const url = await urlComprobante(c, "https://x.test", "secreto-prueba");
  assert.ok(url);
  const [d, s] = partes(url!);
  assert.deepEqual(await leerComprobante(d, s, "secreto-prueba"), c);
  const otra = (s![0] === "A" ? "B" : "A") + s!.slice(1);
  assert.equal(await leerComprobante(d, otra, "secreto-prueba"), null);
  assert.equal(await leerComprobante(d, s!.slice(0, 21), "secreto-prueba"), null);
  assert.equal(await leerComprobante(d, s, "otro-secreto"), null);
  assert.equal(await leerComprobante(d, s, ""), null);
});

test("comprobante: la firma de Node (bot) y la de Web Crypto (ruta) coinciden", async () => {
  const url = urlComprobanteSync(c, "https://x.test", "secreto-prueba");
  const [d, s] = partes(url!);
  assert.deepEqual(await leerComprobante(d, s, "secreto-prueba"), c);
});

test("guardia: la ruta no vuelve a comparar la firma con !==", () => {
  const src = readFileSync(new URL("./presupuesto-imagen.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /firma\([^)]*\)\)\s*!==/);
});
