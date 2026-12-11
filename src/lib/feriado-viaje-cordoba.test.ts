import { test } from "node:test";
import assert from "node:assert/strict";
import { detalleEnvioCordoba, proximoViajeCordoba, textoViajeCordoba } from "./cordoba-viaje";
import { notaViajeCordoba, proximoViajeCordoba as proximoViajeTexto } from "./salida-reparto";

// 7/12: el martes 8/12 es feriado y Santiago pasó ese viaje al lunes 7 y al viernes 11. A las 12:46 el bot le seguía
// diciendo a Ana María «sale en el viaje de mañana martes 8/12», y de madrugada a Isabel, Patricia, Adberto y Segundo;
// Graciela quedó cargada para el martes (AS-00230) y Nico tuvo que reprogramarla.
const ar = (iso: string) => new Date(`${iso}-03:00`);




