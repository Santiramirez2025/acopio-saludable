import { test } from "node:test";
import assert from "node:assert/strict";
import { planWhatsapp } from "./whatsapp-interactivo";

test("21/12 Pecas: sin envío cotizado el total aclara «+ envío»", () => {
  const s = planWhatsapp({ texto: "Dale, lo pagás cuando te llega. ¿Me pasás calle y número?" }, { renglones: ["Trío de frutos secos — $ 24.000", "Nuez 250 g — $ 7.400"], total: "$ 31.400", envio: null } as never);
  const t = JSON.stringify(s);
  assert.match(t, /Total: \$ 31\.400 \+ envío/);
});
