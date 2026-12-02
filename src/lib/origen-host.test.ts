import { test } from "node:test";
import assert from "node:assert/strict";
import { esBuscadorGoogle, hostReferer } from "./origen-host";

test("2/12: la app de Google en Android cuenta como www.google.com (Search Central, identify Google Search traffic)", () => {
  assert.equal(hostReferer("android-app://com.google.android.googlequicksearchbox/https/www.google.com"), "www.google.com");
  assert.equal(hostReferer("https://www.google.com/"), "www.google.com");
  assert.equal(hostReferer("https://www.google.com.ar/"), "www.google.com.ar");
});

test("Gmail y otras apps Android no son Google orgánico", () => {
  assert.equal(hostReferer("android-app://com.google.android.gm"), "app:com.google.android.gm");
  assert.equal(esBuscadorGoogle("app:com.google.android.gm"), false);
  assert.equal(esBuscadorGoogle("com.google.android.gm"), false);
  assert.equal(esBuscadorGoogle("mail.google.com"), false);
});

test("el buscador de Google en cualquier dominio local sí", () => {
  for (const h of ["www.google.com", "google.com", "www.google.com.ar", "www.google.co.uk", "www.google.es"]) assert.equal(esBuscadorGoogle(h), true, h);
});

test("Referer vacío o roto: null", () => {
  assert.equal(hostReferer(""), null);
  assert.equal(hostReferer("no es url"), null);
});
