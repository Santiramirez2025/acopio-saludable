// 15/12 (Santiago, por Cristina): pedido sin dirección → no se da por confirmado y se pide la ubicación con botón.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { conPedidoDeUbicacion, pedidoDeUbicacion, textoPedidoSinDireccion } from "./falta-direccion";
import type { Saliente } from "./whatsapp-interactivo";

const respuesta: Saliente[] = [{ tipo: "texto", texto: "¡Sí! Lleva la Alacena con nuez." }];
const base = { hayPedido: true, tieneCalle: false, estado: "PENDIENTE_PAGO", derivar: false, textoCliente: "Lleva nuez la alacena?", ultimoNuestro: "¡Ya casi! Te anoté el pedido AS-00279" };

test("Cristina: pedido sin dirección y ella escribe → la respuesta suma el botón de ubicación", () => {
  const out = conPedidoDeUbicacion(respuesta, base);
  assert.equal(out.length, 2);
  assert.equal(out[1].tipo, "ubicacion");
  assert.match(out[1].tipo === "ubicacion" ? out[1].cuerpo : "", /me falta tu dirección.*ubicación.*calle, número y barrio/);
});

test("no se pide cuando no hace falta", () => {
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, tieneCalle: true }).length, 1, "ya tiene calle");
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, hayPedido: false }).length, 1, "sin pedido tomado");
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, derivar: true }).length, 1, "pasa a una persona");
  for (const estado of ["ENVIADO", "ENTREGADO", "CANCELADO"]) assert.equal(conPedidoDeUbicacion(respuesta, { ...base, estado }).length, 1, estado);
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, textoCliente: "Te mando mi ubicación: Tupungato 245 (-31.41, -64.49)" }).length, 1, "manda la ubicación");
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, textoCliente: "San Martín 1234, barrio Centro" }).length, 1, "escribe la dirección");
  assert.equal(conPedidoDeUbicacion([{ tipo: "texto", texto: "Pasame calle y número y te lo dejo listo." }], base).length, 1, "la respuesta ya la pide");
  assert.equal(conPedidoDeUbicacion(respuesta, { ...base, ultimoNuestro: "Para confirmarlo me falta tu dirección…\n[Botón: Enviar ubicación]" }).length, 1, "no dos veces seguidas");
  assert.equal(conPedidoDeUbicacion([], base).length, 0, "sin respuesta no se manda nada suelto");
});

test("el pedido recién tomado sin dirección no dice «¡Listo!» y queda como anotado", () => {
  const t = textoPedidoSinDireccion({ nombre: "Cristina", numero: "AS-00279", total: "$42.500", envioTxt: "con envío sin cargo", resto: ". Lo pagás cuando lo recibís" });
  assert.equal(t, "¡Ya casi, Cristina! Te anoté el pedido AS-00279: $42.500 con envío sin cargo. Lo pagás cuando lo recibís.");
  assert.doesNotMatch(t, /listo/i);
  assert.equal(pedidoDeUbicacion().tipo, "ubicacion");
  assert.ok(pedidoDeUbicacion().tipo === "ubicacion" && (pedidoDeUbicacion() as { cuerpo: string }).cuerpo.length < 1024);
});

test("atencion.ts: al cerrar sin dirección va el botón de ubicación y no el recibo; pensar() lo suma después", () => {
  const src = readFileSync(new URL("./atencion.ts", import.meta.url), "utf8");
  assert.match(src, /const recibo = direccion \? await imagenRecibo/);
  assert.match(src, /\.\.\.\(direccion \? \[\] : \[pedidoDeUbicacion\(\)\]\)/);
  assert.match(src, /salientes = conPedidoDeUbicacion\(salientes, \{/);
  assert.doesNotMatch(src, /"Para llevártelo pasame en un mensaje/);
});
