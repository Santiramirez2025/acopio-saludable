import test from "node:test";
import assert from "node:assert/strict";
import { respuestaSinIA } from "./respuestas-sin-ia";
const pesos = (n: number) => `$ ${n}`;
const trio = [{ de: "acopio" as const, texto: "El Trío de frutos secos: $ 29.900. ¿De qué ciudad sos?" }];
const r = (texto: string, historial: any[] = []) => respuestaSinIA({ texto, historial, pesos })?.texto ?? "";
test("tarjeta de año nuevo larga con foto", () => {
  assert.match(r("[foto·1684095102553080] ✨ ¡FELIZ AÑO NUEVO!\nQueremos agradecerles por acompañarnos un año más, por la confianza y por ser parte de este proyecto que crece gracias a ustedes. Deseamos que este nuevo año llegue con abundancia, salud, trabajo, buenos proyectos y grandes cosechas. Que nunca nos falten las ganas."), /felices fiestas/);
  assert.doesNotMatch(r("Feliz año! Quiero el trío", trio), /felices fiestas/);
});
test("tamaño de los dátiles", () => {
  assert.match(r("Y tengo otra pregunta los datile son como en el vídeo o son las seca chiquita", trio), /importados con carozo/);
  assert.match(r("los dátiles son grandes?", trio), /Medjool/);
});
