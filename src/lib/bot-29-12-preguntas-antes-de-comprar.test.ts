import { vaDirectoAlProducto } from "./producto-nombrado";
import { asentimientoSuelto, esperaSinIA } from "./respuestas-sin-ia";
import { abreSuper } from "./super-chat";
import { preguntaDondeEstan, pidePreciosPorKilo } from "./whatsapp-interactivo";
import { productoPreguntado, textoPrecioProductoSinIA } from "./precio-producto-sin-ia";
import { test } from "node:test";
import assert from "node:assert/strict";
import { respuestaSinIA, SIGUE_DIRECCION, graciasSuelto, saludoSuelto, quierePedir, PIDE_ZONA } from "./respuestas-sin-ia";
import { cierreTrioPorDireccion } from "./direccion-sin-ia";
import { textoCiudadSinIA } from "./ciudad-sin-ia";
import { pesos } from "./precios";
import { esReclamoParaPersona } from "./espejo";

const envioPropia = () => 5000;
const trio = { de: "acopio", texto: "¡Hola! El Trío de frutos secos trae…: $ 29.900.\n¿De qué ciudad sos? Tocá tu zona 👇" };
const charla = (ciudad: string) => [trio, { de: "yo", texto: ciudad }, { de: "acopio", texto: textoCiudadSinIA({ texto: ciudad, historial: [trio], nombre: null, envioPropia, pesos })! }];
const comun = <T extends { texto: string } | null>(x: T): T => (x ? { ...x, texto: x.texto.replace(/\u00a0/g, " ") } : x);
const crudo = (texto: string, historial = charla("Córdoba Capital")) => respuestaSinIA({ texto, historial, pesos });
const r = (texto: string, historial = charla("Córdoba Capital")) => comun(crudo(texto, historial));

test("29/12: cada pregunta de antes de comprar se contesta y vuelve a pedir la dirección", () => {
  const casos: [string, RegExp][] = [
    ["Puedo pagar con transferencia?", /cuando te llega, en efectivo o por transferencia/],
    ["Cuándo me llega?", /lunes a sábado desde el mediodía/],
    ["En qué horario pasan?", /lunes a sábado/],
    ["Es caro", /menos de \$ 10\.000 el kilo/],
    ["Uy el envío es muy caro", /uno solo por todo el pedido/],
    ["Es confiable? me da miedo que sea estafa", /No pagás nada por adelantado/],
    ["Puedo cambiar las pasas por nueces?", /no le podemos cambiar/],
  ];
  for (const [t, re] of casos) { const x = r(t)!; assert.ok(x, t); assert.match(x.texto, re, t); assert.ok(x.texto.endsWith(SIGUE_DIRECCION), t); }
});

test("29/12: después de preguntar, la dirección igual crea el pedido; con 2 Tríos, crea 2", () => {
  const h = [...charla("Córdoba Capital"), { de: "yo", texto: "Cuándo me llega?" }, { de: "acopio", texto: r("Cuándo me llega?")!.texto }];
  assert.equal(cierreTrioPorDireccion("Paysandú 1056 barrio América", h, envioPropia)?.cantidad, 1);
  const dos = crudo("Quiero 2 tríos")!.texto;
  assert.ok(dos.includes("\u00a0"));
  assert.match(dos.replace(/\u00a0/g, " "), /2 Tríos: \$ 59\.800 \+ \$ 5\.000 de envío = \$ 64\.800/);
  const c = cierreTrioPorDireccion("Alem 1012", [...charla("Carlos Paz"), { de: "yo", texto: "Quiero 2 tríos" }, { de: "acopio", texto: dos }], envioPropia);
  assert.deepEqual([c?.cantidad, c?.costo, c?.lugar], [2, 5000, "Carlos Paz"]);
  // Si en el medio escribió una persona con otro pedido (Alejandro), no se crea el Trío.
  assert.equal(cierreTrioPorDireccion("Alem 1012", [...charla("Córdoba"), { de: "acopio", texto: "Los cuatro kilos son $94.400. Pasame calle, número y barrio.\nNico, de Acopio" }], envioPropia), null);
});

test("29/12: afuera de Córdoba nunca ofrece pago al recibir, y el sí lleva al botón de datos", () => {
  const h = charla("Rosario");
  for (const t of ["Puedo pagar con transferencia?", "Cuándo llega?", "Es confiable?", "Dale lo quiero", "pasame el alias"]) {
    const x = r(t, h)!; assert.ok(x, t); assert.doesNotMatch(x.texto, /cuando te llega|cadete|calle, número/, t); assert.equal(x.botones?.[0].id, "transf|/carrito?p=c-trio-de-frutos-secos*1~~Rosario", t);
    assert.ok(x.botones![0].titulo.length <= 20);
  }
  assert.match(r("No quiero pagar antes", h)!.texto, /solo podemos despachar con el pago antes/);
  assert.match(r("Gracias, estamos lejos", h)!.texto, /Gracias por escribirnos/);
});

test("29/12: con alergia o celiaquía no se vende", () => {
  for (const t of ["Tiene maní? soy alérgica", "Mi hijo es alérgico a los frutos secos", "Es sin TACC?", "Sirve para celíacos?"]) {
    const x = r(t)!; assert.match(x.texto, /no te lo recomendamos/, t); assert.doesNotMatch(x.texto, /calle|agendado/, t);
  }
});

test("29/12: no pisa la dirección, la ciudad ni el primer mensaje", () => {
  for (const t of ["Paysandú 1056 barrio América", "Córdoba", "Rosario", "Villa Allende", "Alem 1012 casa 2", "Ok", "Gracias", "9 de julio 1200", "Buenos Aires 450 2 piso"]) assert.equal(r(t), null, t);
  assert.equal(r("¡Hola! Quiero el Trío de 3 kilos. Cómo se paga?", []), null);
  assert.equal(textoCiudadSinIA({ texto: "Río Cuarto", historial: [trio], nombre: null, envioPropia, pesos })?.startsWith("¡Genial! Al interior de Córdoba te lo mandamos por Vía Cargo"), true);
});

test("29/12: frases reales que confundían", () => {
  assert.match(r("O sea abono cuando llega?")!.texto, /lo pagás cuando te llega|Lo pagás cuando te llega/);
  assert.match(r("No no es muy caro..graciasss")!.texto, /^¡Gracias por escribirnos/);
  assert.equal(r("Ok", charla("Entre Ríos")), null);
  assert.equal(r("Si...mándame también el kg de avena......cuando me llega?"), null);
  assert.match(r("Las castañas de caju me caen mal. No sé pueden reemplazar?")!.texto, /no te lo recomendamos/);
});

test("29/12: con el precio tal como sale de verdad (espacio duro), la dirección crea el pedido y no se repregunta la ciudad", () => {
  const h = charla("Córdoba Capital");
  assert.ok(h[2].texto.includes("$\u00a029.900"));
  assert.deepEqual(cierreTrioPorDireccion("Paysandú 1056 barrio Residencial América", h, envioPropia), { direccion: "Paysandú 1056 barrio Residencial América", costo: 5000, lugar: "Córdoba Capital", cantidad: 1 });
  assert.doesNotMatch(r("Es caro")!.texto, /De qué ciudad/);
});

test("29/12: la duda por estafa no es un reclamo; el reclamo sí", () => {
  assert.equal(esReclamoParaPersona("Es confiable? me da miedo que sea estafa"), false);
  for (const t of ["Esto es una estafa", "me estafaron", "no me trajeron el pedido, son una estafa"]) assert.equal(esReclamoParaPersona(t), true, t);
});

test("29/12: un gracias suelto no recibe «En un rato te escribimos»", () => {
  for (const t of ["Ok muchas gracias", "Gracias!!!!", "Gracias 🙏", "Perfecto, gracias Nico"]) assert.ok(graciasSuelto(t), t);
  for (const t of ["Gracias, cuánto sale?", "Dale", "Gracias, quiero uno", "Río Cuarto", "Gracias soy de Alta Gracia"]) assert.ok(!graciasSuelto(t), t);
});

test("29/12 (Mabel, Azul; Norma, Río Grande): se despide y no recibe «En un rato te escribimos»", () => {
  for (const t of ["Hola....no...pensé eran de más cerca....igual gracias...se ven tentadores !!", "No me conviene, gracias por tu tiempo"])
    assert.match(crudo(t, [trio])!.texto, /^¡Gracias por escribirnos! Cualquier cosa, acá estamos\.$/, t);
});

test("29/12 (Susana): «¿vendés pistachos?» es una pregunta de precio de un producto", () => {
  for (const t of ["¡Hola! buen día vendes pistachos ? Precio por favor gracias", "Vendés pistachos?", "Manejan pistachos?", "Trabajan pistachos?"])
    assert.deepEqual(productoPreguntado(t), ["pistacho"], t);
});

test("29/12 (Pedro, Capilla del Monte): la localidad y dos productos juntos", () => {
  assert.match(textoCiudadSinIA({ texto: "Capilla del monte", historial: [trio], nombre: null, envioPropia, pesos })!, /interior de Córdoba.*Correo Argentino/);
  assert.equal(textoCiudadSinIA({ texto: "Cosquín", historial: [trio], nombre: null, envioPropia, pesos }), null);
  const productos = [
    { producto: "Nuez Mariposa blanca light", presentacion: "x 1 kg", precio: 24500, contenido: 1, unidad: "kg", categoria: "a" },
    { producto: "Almendras Guara", presentacion: "x 1 kg", precio: 39000, contenido: 1, unidad: "kg", categoria: "a" },
  ];
  const t = textoPrecioProductoSinIA({ texto: "Nueces y almendras también venden", historial: [], productos, pesos })!;
  assert.match(t, /Nuez Mariposa/); assert.match(t, /Almendras Guara/);
});

test("29/12 (Noe, dátiles): pregunta por un producto y después «¿Cuáles tienen?»", () => {
  const productos = [
    { producto: "Dátiles con carozo", presentacion: "x 1 kg", precio: 14000, contenido: 1, unidad: "kg", categoria: "f" },
    { producto: "Dátiles con carozo", presentacion: "x 500 g", precio: 7200, contenido: 500, unidad: "g", categoria: "f" },
  ];
  const f = (texto: string, historial: { de: string; texto: string }[] = []) => textoPrecioProductoSinIA({ texto, historial, productos, pesos });
  for (const t of ["Quiero preguntar por los dátiles", "Hola quiero dátiles", "Me interesan los dátiles"]) assert.match(f(t)!, /Dátiles con carozo x 1 kg/, t);
  assert.match(f("Cuáles tienen ?", [{ de: "yo", texto: "Quiero preguntar por los dátiles" }])!, /Dátiles/);
  assert.equal(f("Cuáles tienen ?", [{ de: "yo", texto: "dátiles?" }, { de: "acopio", texto: "Sí, tenemos: …" }]), null);
  for (const t of ["Quiero el Trío de 3 kilos", "Me interesa", "Quiero uno", "Quiero comprar"]) assert.equal(f(t), null, t);
  for (const t of ["¡Hola! buenas tardes", "Hola", "Buen día"]) assert.ok(saludoSuelto(t), t);
  assert.ok(!saludoSuelto("Hola quiero el Trío"));
});

test("29/12: «¡En qué lugar se encuentran» pregunta dónde estamos", () => {
  for (const t of ["¡En qué lugar se encuentran", "En qué ciudad están?", "Dónde se ubican?"]) assert.ok(preguntaDondeEstan(t), t);
});

test("29/12 (Jorge, Juan): quieren pagar al recibir desde afuera", () => {
  const h = charla("Chajari Entre Rios");
  for (const t of ["Cuando me llege", "Al recibirlo", "Me estafaron tantas veces que solo compro si lo pago cuando llega. No es mi intención ofenderte, solo quiero me comprendas. Muchas gracias. Un abrazo."])
    assert.match(r(t, h)!.texto, /solo podemos hacerlo en Córdoba y Carlos Paz/, t);
  assert.ok(!esReclamoParaPersona("Me estafaron tantas veces que solo compro si lo pago cuando llega."));
  assert.ok(esReclamoParaPersona("Me estafaron, transferí y no llegó mi pedido"));
});

test("29/12 (Gra): «soy de capital» se pregunta cuál, y las dos respuestas siguen la venta", () => {
  const f = (texto: string, historial = [trio]) => textoCiudadSinIA({ texto, historial, nombre: null, envioPropia, pesos });
  assert.match(f("A no soy de capital")!, /Córdoba Capital o Capital Federal/);
  const h = [trio, { de: "yo", texto: "soy de capital" }, { de: "acopio", texto: "¿De cuál Capital sos: Córdoba Capital o Capital Federal?" }];
  assert.match(f("Capital Federal", h)!, /A Buenos Aires te lo mandamos/);
  assert.match(f("Córdoba Capital", h)!, /calle, número y barrio/);
});

test("29/12 (Isabel): «mi marido solo come eso» no pregunta qué más hay", () => {
  assert.equal(r("Mi marido no come pan y solo come eso"), null);
  for (const t of ["¿O sólo tenés esos?", "Solo eso?"]) assert.match(r(t)!.texto, /Tenemos mucho más/, t);
});

test("29/12 (Armando): repite que lo quiere y sigue la venta", () => {
  for (const t of ["¡Hola! Quiero el Trío de 3 kilos", "Hola! Quiero hacer un pedido 🛒", "Quiero comprar"]) assert.ok(quierePedir(t), t);
  for (const t of ["Quiero el Kit", "Quiero saber el envío", "Ok"]) assert.ok(!quierePedir(t), t);
  const h = [trio, { de: "yo", texto: "Quiero hacer un pedido" }, { de: "acopio", texto: PIDE_ZONA }];
  assert.match(textoCiudadSinIA({ texto: "Córdoba Capital", historial: h, nombre: null, envioPropia, pesos })!, /calle, número y barrio/);
});

test("29/12 (Bautista, Oscar): origen de los dátiles, costo del envío afuera y «me comunico»", () => {
  const h = charla("Rosario");
  assert.match(r("Los dátiles de donde son", h)!.texto, /importados/);
  assert.match(r("El envío cuanto estará hasta aquí", h)!.texto, /19\.700/);
  assert.doesNotMatch(r("Cuánto sale el envío?")?.texto ?? "", /19\.700/);
  for (const t of ["Gracias por la información estoy de viaje llego y me comunico", "Ya me fijo y te aviso"]) assert.match(r(t, [trio])!.texto, /Cuando quieras/, t);
  assert.equal(preguntaDondeEstan("De donde son?"), true);
});

test("29/12 (Rosa): «Nueces ?» pregunta el precio", () => {
  const productos = [{ producto: "Nuez Mariposa blanca light", presentacion: "x 1 kg", precio: 24500, contenido: 1, unidad: "kg", categoria: "a" }];
  assert.match(textoPrecioProductoSinIA({ texto: "Nueces ?", historial: [trio], productos, pesos })!, /24\.500/);
  for (const t of ["Rosario?", "Hoy?", "Nico?"]) assert.equal(textoPrecioProductoSinIA({ texto: t, historial: [trio], productos, pesos }), null, t);
});

test("29/12 (Dioni y Ruta 26): «dactiles», «Hola, quiero» y «se paga al momento, por la estafa»", () => {
  assert.deepEqual(productoPreguntado("Precio de dactiles?"), ["datil"]);
  assert.deepEqual(productoPreguntado("Cuanto las nueses"), ["nuez"]);
  assert.ok(saludoSuelto("¡Hola! Quiero"));
  assert.ok(!saludoSuelto("Quiero"));
  assert.ok(!esReclamoParaPersona("Yo no paga ante.sepaga al momento.por la estafa"));
  assert.ok(esReclamoParaPersona("Esto es una estafa, pagué y no llegó"));
});

test("29/12 (Daniel, Carlos Paz): «Ya se lo había enviado» usa la dirección que ya dio", () => {
  const h = [
    { de: "yo", texto: "Avda Libertad 370 5to \"B\" Carlos Paz." },
    { de: "acopio", texto: "¡Genial, Daniel! Ahí te lo llevamos nosotros: el envío son $ 5.000 y lo pagás cuando te llega. ¿Qué querés llevar?" },
    { de: "yo", texto: "Carlos Paz y zona" },
    { de: "acopio", texto: "¡Genial, Daniel! Ahí te lo llevamos nosotros. Son $ 29.900 + $ 5.000 de envío = $ 34.900, y lo pagás cuando te llega. ¿Me pasás calle, número y barrio?" },
  ];
  const c = cierreTrioPorDireccion("Ya se lo había enviado.", h, () => 5000);
  assert.match(c?.direccion ?? "", /Libertad 370/);
  assert.equal(c?.lugar, "Carlos Paz");
  assert.equal(cierreTrioPorDireccion("Ya te aviso", h, () => 5000), null);
  assert.equal(cierreTrioPorDireccion("Ya se lo había enviado.", h.slice(2), () => 5000), null);
});

test("29/12 (Chichina, General Deheza): el costo del envío afuera nunca queda sin respuesta", () => {
  const afuera = charla("General Deheza pcia Córdoba");
  for (const t of ["Ah no ah mi cargo no", "No se lo que me cobrarian  para enviarlos", "Cuánto sale el flete"]) assert.match(r(t, afuera)?.texto ?? "", /entre \$ 16\.400 y \$ 23\.000/, t);
  assert.doesNotMatch(r("Cuándo me llega?", afuera)?.texto ?? "", /19\.700/);
});

test("29/12 (Armando y Arminda): el flete antes de decir la zona, y la despedida de quien no transfiere", () => {
  assert.match(r("Mira yo soy de San Luis (cspotal) tenes idea del flete cuanto sale ? No vaya ser que arranquen la cabeza", [trio])?.texto ?? "", /5\.000.*19\.700/);
  assert.match(r("Ok gracias. .no hago transferencias gracias x su tiempo", [{ de: "acopio", texto: "¡Genial! A Tucumán te lo mandamos" }])?.texto ?? "", /Gracias por escribirnos/);
  assert.equal(/Gracias por escribirnos/.test(r("No tengo transferencia, puedo pagar en efectivo? gracias")?.texto ?? ""), false);
});

test("29/12 (Walter): el norte cordobés va por correo", () => {
  for (const t of ["Soy del norte cordobés llegan .. estoy en Simbolar pasando las peñas", "Ahí te pase soy del norte cordobés"]) assert.match(textoCiudadSinIA({ texto: t, historial: [trio], nombre: null, envioPropia, pesos }) ?? "", /interior de Córdoba.*Correo Argentino/, t);
  assert.doesNotMatch(textoCiudadSinIA({ texto: "Córdoba, zona norte", historial: [trio], nombre: null, envioPropia, pesos }) ?? "", /interior de Córdoba/);
});

test("29/12 (io): «list de precios» es la lista", () => {
  assert.ok(pidePreciosPorKilo("¡Hola! Quiero list de precios"));
  assert.ok(!pidePreciosPorKilo("estoy listo"));
});

test("29/12 (Cris): pedir el catálogo abre las góndolas", () => {
  assert.ok(abreSuper("Buenas tardes, tienen algun catálogo disponible?"));
  assert.ok(!abreSuper("Tienen catálogo mayorista?"));
});

test("29/12 (Edelmira, Berta): «De done es», «Ok» y la espera cuando ya tiene el precio", () => {
  assert.ok(preguntaDondeEstan("De done es"));
  assert.ok(asentimientoSuelto("Ok"));
  assert.ok(!asentimientoSuelto("Ok, cuánto sale?"));
  assert.doesNotMatch(esperaSinIA([trio], "En un rato"), /precios|http|En un rato/);
  assert.equal(esperaSinIA([], "En un rato"), "En un rato");
});

test("29/12 (Eduardo): «Lo pago contra entrega» después de «Otra ciudad»", () => {
  const h = [trio, { de: "yo", texto: "Otra ciudad" }, { de: "acopio", texto: textoCiudadSinIA({ texto: "Otra ciudad", historial: [trio], nombre: null, envioPropia, pesos })! }];
  assert.match(r("Lo pago contra entrega", h)?.texto ?? "", /Contra entrega solo podemos en Córdoba/);
});

test("29/12 (Cristina y Dani): «C.A.B.A», «Feliz año nuevo», «soy de Río tercero» y «¿Cobran envío?» de entrada", () => {
  const ciudad = (texto: string, historial: { de: string; texto: string }[] = [trio]) => textoCiudadSinIA({ texto, historial, nombre: null, envioPropia, pesos }) ?? "";
  assert.match(ciudad("Estoy en C.A.B.A"), /A Buenos Aires te lo mandamos/);
  assert.match(ciudad("No uo soy de plottier nqn"), /A Neuquén/);
  assert.match(ciudad("Hola soy de Río tercero", []), /interior de Córdoba/);
  assert.equal(ciudad("Hola quiero nueces", []), "");
  assert.match(r("Ok. FELIZ AÑO NUEVO")?.texto ?? "", /felices fiestas/);
  assert.match(r("Cobran envío?", [])?.texto ?? "", /5\.000.*19\.700/);
});

test("29/12 (Salta): «Ok. Gracias por la info» no recibe una espera", () => {
  assert.ok(graciasSuelto("Ok. Gracias por la info"));
  assert.ok(!graciasSuelto("Gracias por la info, quiero uno"));
});

test("29/12 (Jorge y Neuquén): las góndolas pedidas de cualquier forma y el precio del envío a otra provincia", () => {
  for (const t of ["Pásame góndola así vemos bien", "Bueno espero que me pases el ver las góndolas, gracias Jorge", "Ver las góndolas"]) assert.ok(abreSuper(t), t);
  assert.match(textoCiudadSinIA({ texto: "¿Cuál es el precio del envío a Neuquén?", historial: [trio], nombre: null, envioPropia, pesos }) ?? "", /19\.700/);
  assert.doesNotMatch(textoCiudadSinIA({ texto: "Neuquén", historial: [trio], nombre: null, envioPropia, pesos }) ?? "", /19\.700/);
});

test("30/12 (Liliana): elabora para vender y pide cantidad, no se le ofrece el producto que hace", () => {
  assert.ok(!vaDirectoAlProducto("Lo q pasa q hago pan dulces para vender,  y necesito bastante nueces y busco precio"));
  assert.ok(vaDirectoAlProducto("Necesito nueces"));
});
