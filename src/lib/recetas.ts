// Recetario de Acopio (orden de Santiago, 12/11): «que cada producto tenga recetas, una guía para darle a los
// clientes, sin humo, súper educativa, con imágenes, para que se entienda fácil y enganchar al cliente».
// Reglas: medidas concretas, el porqué de cada paso que importa, nada de promesas de salud.
// Cada receta lista los códigos de los productos que usa: así aparece en la ficha de cada uno.
//
// Puro (sin base): se prueba sin gastar nada.

export type Ingrediente = { cantidad: string; que: string; codigo?: string; alternativa?: { codigo: string; que: string } };

export type Receta = {
  slug: string;
  titulo: string;
  bajada: string;
  momento: "Desayuno" | "Merienda" | "Snack" | "Almuerzo y cena" | "Básicos caseros" | "Panadería";
  minutos: number;
  /** Tiempo que no estás en la cocina (remojo, heladera, levado). */
  espera?: string;
  rinde: string;
  dificultad: "Fácil" | "Media";
  /** Foto de portada: una foto real o la del producto principal. Sin foto, la portada es tipográfica. */
  foto?: string;
  /** Códigos (sin la presentación) de los productos que lleva: el primero es el principal. */
  productos: string[];
  /** `alternativa`: lo que ofrecemos si el producto principal no está publicado hoy (sin stock o fuera de venta). */
  ingredientes: Ingrediente[];
  pasos: string[];
  /** Lo educativo: por qué funciona, el error común, el truco. */
  claves: string[];
  guardar: string;
};

export const RECETAS: Receta[] = [
  {
    slug: "avena-nocturna-con-semillas-y-datiles",
    titulo: "Avena nocturna con semillas y dátiles",
    bajada: "La armás en 5 minutos a la noche y a la mañana está lista. Sin cocinar y sin azúcar agregada: endulzan los dátiles.",
    momento: "Desayuno",
    minutos: 5,
    espera: "toda la noche en la heladera",
    rinde: "1 frasco grande (2 desayunos)",
    dificultad: "Fácil",
    foto: "/img/reales/real-semillas.jpg",
    productos: ["LG-AVENA", "LG-MIXSEM", "LG-DATIL"],
    ingredientes: [
      { cantidad: "1 taza (90 g)", que: "Avena arrollada", codigo: "LG-AVENA" },
      { cantidad: "1 taza (250 ml)", que: "Leche o bebida vegetal" },
      { cantidad: "½ taza", que: "Yogur natural" },
      { cantidad: "2 cucharadas", que: "Mix de semillas (lino, chía y sésamo)", codigo: "LG-MIXSEM" },
      { cantidad: "4", que: "Dátiles sin carozo, picados", codigo: "LG-DATIL" },
      { cantidad: "1 pizca", que: "Sal y canela (opcional)" },
    ],
    pasos: [
      "Sacale el carozo a los dátiles (se abren con los dedos) y picalos chiquito.",
      "En un frasco mezclá la avena, las semillas, los dátiles, la leche y el yogur.",
      "Tapá y llevalo a la heladera toda la noche (mínimo 4 horas).",
      "A la mañana revolvé. Si quedó muy espesa, agregá un chorrito de leche. Arriba, fruta fresca o un puñado de mix.",
    ],
    claves: [
      "La avena no necesita cocción: en la heladera absorbe el líquido y se ablanda sola.",
      "La chía del mix de semillas forma un gel con el líquido: por eso a la mañana queda cremosa.",
      "Los dátiles picados se disuelven un poco durante la noche y endulzan toda la preparación.",
    ],
    guardar: "Hasta 3 días en la heladera, en frasco cerrado. Podés dejar armados 2 o 3 frascos el domingo.",
  },
  {
    slug: "bolitas-de-datiles-y-nuez-sin-horno",
    titulo: "Bolitas de dátiles y nuez (sin horno)",
    bajada: "Dos ingredientes principales, una procesadora y 15 minutos. El snack que más preguntan.",
    momento: "Snack",
    minutos: 15,
    rinde: "unas 20 bolitas",
    dificultad: "Fácil",
    foto: "/img/reales/real-datiles-v2.jpg",
    productos: ["LG-DATIL", "TG-NUEZ", "LG-COCO", "LG-CACAO"],
    ingredientes: [
      { cantidad: "200 g", que: "Dátiles sin carozo", codigo: "LG-DATIL" },
      { cantidad: "100 g", que: "Nuez", codigo: "TG-NUEZ" },
      { cantidad: "2 cucharadas", que: "Cacao amargo", codigo: "LG-CACAO" },
      { cantidad: "1 pizca", que: "Sal" },
      { cantidad: "½ taza", que: "Coco rallado, para rebozar", codigo: "LG-COCO" },
    ],
    pasos: [
      "Descarozá los dátiles. Si están duros, dejalos 10 minutos en agua caliente y escurrilos bien.",
      "Procesá la nuez unos segundos, hasta que quede picada gruesa.",
      "Sumá los dátiles, el cacao y la sal. Procesá hasta que la mezcla se junte sola como una masa.",
      "Armá bolitas del tamaño de una nuez con las manos húmedas y pasalas por coco rallado.",
    ],
    claves: [
      "El dátil hace de pegamento y de azúcar a la vez: no hace falta agregar nada más.",
      "La pizca de sal no se siente salada: hace que el chocolate y el dátil se sientan más.",
      "Si la masa queda seca y no se une, una cucharada de agua; si queda muy húmeda, más nuez.",
      "Cambiá la nuez por mix de frutos secos, almendras o cajú: la proporción es siempre 2 de dátil por 1 de fruto seco.",
    ],
    guardar: "Una semana en la heladera en un táper, o 3 meses en el freezer (se comen frías, no hace falta descongelar).",
  },
  {
    slug: "granola-casera-con-mix-de-frutos-secos",
    titulo: "Granola casera con mix de frutos secos",
    bajada: "Crocante, en una placa, y sabés exactamente qué tiene. El truco está en cuándo va cada cosa.",
    momento: "Desayuno",
    minutos: 35,
    rinde: "unos 700 g (un frasco grande)",
    dificultad: "Fácil",
    foto: "/img/reales/real-mix.jpg",
    productos: ["TG-MIXCG", "LG-AVENA", "LG-MIEL", "LG-MIXSEM", "TG-PASAS"],
    ingredientes: [
      { cantidad: "3 tazas (270 g)", que: "Avena arrollada", codigo: "LG-AVENA" },
      { cantidad: "1 taza (150 g)", que: "Mix de frutos secos (sin las pasas)", codigo: "TG-MIXCG" },
      { cantidad: "3 cucharadas", que: "Mix de semillas", codigo: "LG-MIXSEM" },
      { cantidad: "⅓ taza", que: "Miel", codigo: "LG-MIEL" },
      { cantidad: "¼ taza", que: "Aceite neutro" },
      { cantidad: "1 pizca", que: "Sal y canela" },
      { cantidad: "½ taza", que: "Pasas de uva (al final)", codigo: "TG-PASAS" },
    ],
    pasos: [
      "Prendé el horno a 160 °C. Separá las pasas del mix y dejalas aparte.",
      "Entibiá la miel con el aceite (10 segundos en el microondas) para que se mezcle fácil.",
      "En un bowl mezclá avena, frutos secos, semillas, sal y canela. Volcá la miel con aceite y revolvé hasta que todo quede brillante.",
      "Extendé en una placa en capa finita. Horneá 20 a 25 minutos, revolviendo a la mitad.",
      "Sacala cuando esté dorada. Dejala enfriar en la placa sin tocarla y recién ahí sumá las pasas.",
    ],
    claves: [
      "Las pasas y las frutas secas van al final: en el horno se queman y se ponen duras.",
      "Sale del horno blanda y se pone crocante al enfriarse. No la dejes de más esperando que cruja.",
      "Horno bajo (160 °C): la miel se quema rápido a más temperatura.",
      "Si no la revolvés al enfriar te quedan clusters, los trozos grandes que se venden caros.",
    ],
    guardar: "Un mes en frasco hermético, fuera de la heladera (la heladera la humedece).",
  },
  {
    slug: "leche-de-almendras-casera",
    titulo: "Leche de almendras casera",
    bajada: "Un litro con una taza de almendras, agua y una licuadora. Y la pulpa que sobra no se tira.",
    momento: "Básicos caseros",
    minutos: 10,
    espera: "8 a 12 horas de remojo",
    rinde: "1 litro",
    dificultad: "Fácil",
    foto: "/img/reales/real-almendras.jpg",
    productos: ["LG-ALMNP", "LG-DATIL"],
    ingredientes: [
      { cantidad: "1 taza (140 g)", que: "Almendras", codigo: "LG-ALMNP", alternativa: { codigo: "TG-ALMGUARA", que: "Almendras Guara" } },
      { cantidad: "4 tazas (1 litro)", que: "Agua fría, más agua para el remojo" },
      { cantidad: "2", que: "Dátiles sin carozo (opcional, para endulzar)", codigo: "LG-DATIL" },
      { cantidad: "1 pizca", que: "Sal" },
    ],
    pasos: [
      "Dejá las almendras en remojo en agua 8 a 12 horas (toda la noche).",
      "Tirá el agua del remojo y enjuagalas.",
      "Licuá las almendras con el litro de agua fría, los dátiles y la sal durante 1 a 2 minutos.",
      "Colá con un lienzo, una bolsa de tela o un colador muy fino, apretando bien para sacar todo el líquido.",
    ],
    claves: [
      "El remojo ablanda la almendra: la licuadora la tritura mejor y la leche sale más cremosa.",
      "El agua del remojo se tira: queda turbia y con gusto amargo.",
      "Es normal que se separe en la heladera: no tiene espesantes. Agitá antes de servir.",
      "La pulpa que queda en el lienzo sirve para budines, galletitas o la avena de la mañana.",
    ],
    guardar: "3 a 4 días en botella cerrada en la heladera. La pulpa, en el freezer.",
  },
  {
    slug: "crema-de-caju-untable",
    titulo: "Crema de cajú untable",
    bajada: "Un untable tipo queso crema, hecho con castañas de cajú. Para tostadas, sándwiches o para mojar.",
    momento: "Básicos caseros",
    minutos: 10,
    espera: "4 horas de remojo (o 15 minutos con agua hirviendo)",
    rinde: "1 frasco de 300 g",
    dificultad: "Fácil",
    foto: "/img/reales/real-caju.jpg",
    productos: ["TG-CAJU"],
    ingredientes: [
      { cantidad: "200 g", que: "Castañas de cajú", codigo: "TG-CAJU" },
      { cantidad: "½ taza", que: "Agua (de a poco)" },
      { cantidad: "Jugo de ½", que: "Limón" },
      { cantidad: "½ cucharadita", que: "Sal" },
      { cantidad: "1 diente", que: "Ajo, o ciboulette picada (opcional)" },
    ],
    pasos: [
      "Remojá el cajú 4 horas en agua fría. Apurado: 15 minutos en agua recién hervida.",
      "Escurrí y procesá con el limón, la sal y un chorrito de agua.",
      "Seguí procesando y sumando agua de a cucharadas hasta que quede liso, 3 a 5 minutos. Bajá lo que queda en las paredes.",
      "Probá y ajustá sal y limón. Llevalo a la heladera: espesa al enfriarse.",
    ],
    claves: [
      "El cajú es el fruto seco más blando y con menos cáscara: por eso queda liso sin colar.",
      "El agua va de a poco: si te pasás queda una salsa (que sirve para pastas, pero no para untar).",
      "El limón le da el toque ácido del queso crema.",
    ],
    guardar: "5 días en frasco cerrado en la heladera.",
  },
  {
    slug: "pudding-de-chia",
    titulo: "Pudding de chía",
    bajada: "Tres cucharadas de chía y una taza de leche. La proporción exacta para que no quede ni aguado ni piedra.",
    momento: "Desayuno",
    minutos: 5,
    espera: "2 horas en la heladera",
    rinde: "1 porción grande",
    dificultad: "Fácil",
    foto: "/img/productos/prov/lg-chia.webp",
    productos: ["LG-CHIA", "LG-MIEL", "TG-MIXCG"],
    ingredientes: [
      { cantidad: "3 cucharadas (30 g)", que: "Semillas de chía", codigo: "LG-CHIA" },
      { cantidad: "1 taza (250 ml)", que: "Leche o bebida vegetal" },
      { cantidad: "1 cucharadita", que: "Miel", codigo: "LG-MIEL" },
      { cantidad: "1 puñado", que: "Mix de frutos secos para arriba", codigo: "TG-MIXCG" },
    ],
    pasos: [
      "Mezclá la chía, la leche y la miel en un frasco.",
      "Esperá 5 minutos y volvé a revolver bien (este paso es el que evita los grumos).",
      "Tapá y a la heladera mínimo 2 horas o toda la noche.",
      "Serví con fruta y un puñado de mix arriba.",
    ],
    claves: [
      "La chía absorbe muchas veces su peso en líquido y forma un gel: eso es lo que espesa, no hay que cocinar nada.",
      "Si no revolvés a los 5 minutos, la chía se junta en el fondo en un bloque.",
      "¿Más firme? 4 cucharadas. ¿Más líquido? 2. Con eso lo ajustás a tu gusto.",
    ],
    guardar: "Hasta 4 días en la heladera (sin la fruta, que se agrega al servir).",
  },
  {
    slug: "hummus-de-garbanzos-casero",
    titulo: "Hummus de garbanzos casero",
    bajada: "Desde el garbanzo seco, que rinde el triple que la lata. Con el truco para que quede liso.",
    momento: "Snack",
    minutos: 20,
    espera: "12 horas de remojo y 1 hora de cocción",
    rinde: "unos 600 g",
    dificultad: "Media",
    foto: "/img/productos/prov/lg-garbanzo.webp",
    productos: ["LG-GARBANZO-1KG", "LG-SESAMO"],
    ingredientes: [
      { cantidad: "250 g", que: "Garbanzos secos", codigo: "LG-GARBANZO-1KG" },
      { cantidad: "3 cucharadas", que: "Sésamo (o pasta de sésamo)", codigo: "LG-SESAMO" },
      { cantidad: "Jugo de 1", que: "Limón" },
      { cantidad: "1 diente", que: "Ajo" },
      { cantidad: "3 cucharadas", que: "Aceite de oliva" },
      { cantidad: "1 cucharadita", que: "Sal, comino y pimentón" },
    ],
    pasos: [
      "Remojá los garbanzos 12 horas con el triple de agua. Tirá esa agua.",
      "Hervilos en agua nueva 1 hora a 1 hora y media, hasta que se aplasten fácil con los dedos. Guardá una taza del agua de cocción.",
      "Tostá el sésamo en una sartén seca 2 o 3 minutos, revolviendo, hasta que huela.",
      "Procesá el sésamo con el aceite hasta que sea una pasta. Sumá garbanzos, limón, ajo, sal y comino.",
      "Procesá agregando agua de cocción de a chorritos hasta que quede cremoso. Serví con un hilo de aceite y pimentón.",
    ],
    claves: [
      "El garbanzo tiene que estar muy cocido, más de lo que lo dejarías para una ensalada: es la clave del hummus liso.",
      "El agua de cocción (no la de la canilla) le da cuerpo y sabor.",
      "250 g de garbanzo seco se convierten en unos 600 g cocidos: rinde como 2 latas y media.",
      "Cociná el kilo entero y congelá en bolsas: tenés garbanzos listos para guisos y ensaladas.",
    ],
    guardar: "5 días en la heladera. Los garbanzos cocidos, 3 meses en el freezer.",
  },
  {
    slug: "ensalada-tibia-de-lentejas",
    titulo: "Ensalada tibia de lentejas, semillas y pasas",
    bajada: "Un plato completo en 25 minutos, sin remojo. Las pasas y las semillas son las que la hacen distinta.",
    momento: "Almuerzo y cena",
    minutos: 25,
    rinde: "3 porciones",
    dificultad: "Fácil",
    foto: "/img/productos/prov/lg-lenteja.webp",
    productos: ["LG-LENTEJA-1KG", "TG-PASAS", "LG-MIXSEM"],
    ingredientes: [
      { cantidad: "1 taza (200 g)", que: "Lentejas", codigo: "LG-LENTEJA-1KG" },
      { cantidad: "1", que: "Cebolla morada chica" },
      { cantidad: "1", que: "Zanahoria rallada" },
      { cantidad: "1 puñado", que: "Pasas de uva", codigo: "TG-PASAS" },
      { cantidad: "2 cucharadas", que: "Mix de semillas", codigo: "LG-MIXSEM" },
      { cantidad: "Al gusto", que: "Aceite de oliva, limón o vinagre, sal y comino" },
    ],
    pasos: [
      "Enjuagá las lentejas y hervilas en abundante agua 20 a 25 minutos, hasta que estén tiernas pero enteras.",
      "Mientras, picá la cebolla fina y dejala en el limón o el vinagre con un poco de sal.",
      "Escurrí las lentejas y aliñalas en caliente con aceite, sal y comino.",
      "Sumá la cebolla con su jugo, la zanahoria, las pasas y las semillas. Serví tibia.",
    ],
    claves: [
      "Las lentejas comunes no necesitan remojo: se cocinan directo.",
      "Aliñarlas en caliente hace que absorban el condimento; frías, el aceite queda por fuera.",
      "La cebolla en limón pierde el picor y queda crocante.",
      "Las pasas dan el dulce y las semillas el crocante: ese contraste es lo que la hace rica.",
    ],
    guardar: "3 días en la heladera. Rinde para la vianda.",
  },
  {
    slug: "galletitas-de-avena-pasas-y-nuez",
    titulo: "Galletitas de avena, pasas y nuez",
    bajada: "Las de la abuela, con medidas claras. Un bowl, sin batidora, 15 minutos de horno.",
    momento: "Merienda",
    minutos: 30,
    rinde: "unas 24 galletitas",
    dificultad: "Fácil",
    foto: "/img/reales/real-pasas.jpg",
    productos: ["TG-PASAS", "TG-NUEZ", "LG-AVENA", "LG-HINTEGRAL"],
    ingredientes: [
      { cantidad: "1 taza (150 g)", que: "Avena arrollada", codigo: "LG-AVENA" },
      { cantidad: "¾ taza (100 g)", que: "Harina integral o común", codigo: "LG-HINTEGRAL" },
      { cantidad: "½ taza (80 g)", que: "Azúcar mascabo o común" },
      { cantidad: "80 ml", que: "Aceite neutro (o 100 g de manteca derretida)" },
      { cantidad: "1", que: "Huevo" },
      { cantidad: "½ cucharadita", que: "Polvo de hornear y una pizca de sal" },
      { cantidad: "½ taza (60 g)", que: "Pasas de uva", codigo: "TG-PASAS" },
      { cantidad: "½ taza (50 g)", que: "Nuez picada", codigo: "TG-NUEZ" },
    ],
    pasos: [
      "Prendé el horno a 180 °C y aceitá una placa.",
      "Batí con un tenedor el huevo, el azúcar y el aceite.",
      "Sumá avena, harina, polvo de hornear y sal. Mezclá y al final agregá las pasas y la nuez.",
      "Armá montoncitos del tamaño de una cucharada, separados, y aplastalos un poco.",
      "Horneá 12 a 15 minutos, hasta que los bordes estén dorados. Dejalas enfriar en la placa.",
    ],
    claves: [
      "Salen blandas del horno y endurecen al enfriarse: si las dejás hasta que estén duras, se queman.",
      "Hidratá las pasas 10 minutos en agua tibia y secalas: quedan jugosas y no se queman en el borde.",
      "El mascabo las deja más húmedas y con gusto a caramelo.",
    ],
    guardar: "Una semana en lata o frasco cerrado.",
  },
  {
    slug: "budin-de-banana-endulzado-con-datiles",
    titulo: "Budín de banana endulzado con dátiles",
    bajada: "Para las bananas que se pasaron. Sin azúcar agregada: el dulzor sale de la banana madura y del dátil.",
    momento: "Merienda",
    minutos: 60,
    rinde: "1 budín (10 porciones)",
    dificultad: "Fácil",
    foto: "/img/reales/real-nuez.jpg",
    productos: ["LG-DATIL", "TG-NUEZ", "LG-HINTEGRAL"],
    ingredientes: [
      { cantidad: "3", que: "Bananas bien maduras (con pintitas negras)" },
      { cantidad: "120 g", que: "Dátiles sin carozo", codigo: "LG-DATIL" },
      { cantidad: "2", que: "Huevos" },
      { cantidad: "80 ml", que: "Aceite neutro" },
      { cantidad: "200 g", que: "Harina integral o común", codigo: "LG-HINTEGRAL" },
      { cantidad: "2 cucharaditas", que: "Polvo de hornear, canela y una pizca de sal" },
      { cantidad: "80 g", que: "Nuez picada", codigo: "TG-NUEZ" },
    ],
    pasos: [
      "Remojá los dátiles 10 minutos en agua caliente, escurrilos y pisalos (o procesalos) con las bananas hasta hacer un puré.",
      "Prendé el horno a 180 °C y enmantecá un molde de budín.",
      "Al puré sumale los huevos y el aceite, y mezclá.",
      "Agregá la harina con el polvo de hornear, la canela y la sal. Mezclá lo justo, hasta que no veas harina seca. Sumá la nuez.",
      "Horneá 40 a 45 minutos, hasta que un palillo salga seco. Dejalo enfriar antes de desmoldar.",
    ],
    claves: [
      "Cuanto más madura la banana, más dulce: las negras son las mejores para esto.",
      "Mezclar de más después de la harina deja el budín duro y con túneles: mezclá lo mínimo.",
      "Pasá la nuez por una cucharada de harina antes de sumarla para que no se vaya al fondo.",
    ],
    guardar: "4 días envuelto, fuera de la heladera. En porciones, 3 meses en el freezer.",
  },
  {
    slug: "pan-casero-con-semillas",
    titulo: "Pan casero con semillas",
    bajada: "Un pan de molde con semillas por dentro y por fuera. Sin amasadora y con tiempos claros.",
    momento: "Panadería",
    minutos: 30,
    espera: "1 hora y 40 de levado y 35 de horno",
    rinde: "1 pan de molde grande",
    dificultad: "Media",
    foto: "/img/productos/prov/lg-mixsem.webp",
    productos: ["LG-MIXSEM", "LG-HINTEGRAL", "TG-GIRASOL"],
    ingredientes: [
      { cantidad: "250 g", que: "Harina integral", codigo: "LG-HINTEGRAL" },
      { cantidad: "250 g", que: "Harina común 000" },
      { cantidad: "10 g (2 cucharaditas)", que: "Sal" },
      { cantidad: "7 g (1 sobre) o 25 g fresca", que: "Levadura" },
      { cantidad: "330 ml", que: "Agua tibia" },
      { cantidad: "80 g", que: "Mix de semillas, más un poco para arriba", codigo: "LG-MIXSEM" },
      { cantidad: "30 g", que: "Semillas de girasol", codigo: "TG-GIRASOL" },
    ],
    pasos: [
      "Mezclá las semillas con 50 ml de los 330 de agua y dejalas 15 minutos.",
      "En un bowl mezclá las harinas y la sal. Disolvé la levadura en el resto del agua tibia y volcala junto con las semillas.",
      "Mezclá y amasá 10 minutos, hasta que la masa esté lisa (al principio pega: no le agregues harina de más).",
      "Tapá y dejá levar 1 hora en un lugar tibio, hasta que duplique.",
      "Desgasificá, formá un cilindro, ponelo en el molde aceitado, pincelá con agua y cubrí con semillas. Levado 40 minutos más.",
      "Horno precalentado a 220 °C, 30 a 35 minutos. Dejalo enfriar sobre una rejilla antes de cortar.",
    ],
    claves: [
      "Hidratar las semillas antes evita que le roben agua a la masa y el pan quede seco.",
      "La harina integral absorbe más agua: la masa tiene que quedar un poco pegajosa.",
      "Si suena hueco al golpearle la base, está cocido.",
      "Cortarlo caliente hace que la miga quede gomosa: esperá por lo menos 1 hora.",
    ],
    guardar: "3 días en bolsa de tela. Feteado, 3 meses en el freezer (se tuesta directo congelado).",
  },
  {
    slug: "frutos-secos-tostados-con-especias",
    titulo: "Cajú y almendras tostados con especias",
    bajada: "Para la picada, mejor que los de paquete y en 15 minutos. Vos elegís cuánta sal.",
    momento: "Snack",
    minutos: 15,
    rinde: "300 g",
    dificultad: "Fácil",
    foto: "/img/reales/real-almendras-500.jpg",
    productos: ["TG-CAJU", "LG-ALMNP", "TG-GIRASOL"],
    ingredientes: [
      { cantidad: "150 g", que: "Castañas de cajú", codigo: "TG-CAJU" },
      { cantidad: "150 g", que: "Almendras", codigo: "LG-ALMNP", alternativa: { codigo: "TG-ALMGUARA", que: "Almendras Guara" } },
      { cantidad: "1 cucharada", que: "Aceite (o 1 clara de huevo batida)" },
      { cantidad: "½ cucharadita", que: "Sal fina" },
      { cantidad: "1 cucharadita", que: "Pimentón ahumado, curry o romero" },
    ],
    pasos: [
      "Prendé el horno a 170 °C.",
      "Mezclá los frutos secos con el aceite hasta que brillen. Sumá sal y especias y revolvé.",
      "Extendelos en una placa en una sola capa.",
      "Horneá 10 a 12 minutos, moviendo la placa a la mitad. Sacalos apenas se doren.",
      "Dejalos enfriar del todo: ahí se ponen crocantes.",
    ],
    claves: [
      "El aceite (o la clara) es lo que hace que la sal y la especia se peguen.",
      "Siguen cocinándose con su propio calor al salir del horno: sacalos un punto antes.",
      "El cajú se dora antes que la almendra: si los hacés por separado, el cajú lleva 2 minutos menos.",
    ],
    guardar: "2 semanas en frasco hermético.",
  },
  {
    slug: "datiles-rellenos",
    titulo: "Dátiles rellenos (3 versiones en 5 minutos)",
    bajada: "El bocado dulce más fácil que existe. Para la mesa de fiestas o para cuando pinta algo dulce.",
    momento: "Snack",
    minutos: 5,
    rinde: "12 dátiles",
    dificultad: "Fácil",
    foto: "/img/galeria/producto-datiles.jpg",
    productos: ["LG-DATIL", "TG-NUEZ", "LG-ALMNP", "LG-COCO"],
    ingredientes: [
      { cantidad: "12", que: "Dátiles", codigo: "LG-DATIL" },
      { cantidad: "6 mitades", que: "Nuez", codigo: "TG-NUEZ" },
      { cantidad: "6", que: "Almendras", codigo: "LG-ALMNP", alternativa: { codigo: "TG-ALMGUARA", que: "Almendras Guara" } },
      { cantidad: "Opcional", que: "Pasta de maní, coco rallado, chocolate amargo, sal en escamas", codigo: "LG-COCO" },
    ],
    pasos: [
      "Hacé un corte a lo largo de cada dátil, sin partirlo en dos, y sacá el carozo.",
      "Versión 1: media nuez adentro y cerralo.",
      "Versión 2: una almendra y una pizca de sal en escamas.",
      "Versión 3: una cucharadita de pasta de maní, y pasá la punta por coco rallado o chocolate derretido.",
    ],
    claves: [
      "El dátil con carozo se abre fácil con los dedos: no hace falta cuchillo.",
      "El contraste es la gracia: dulce y blando afuera, crocante adentro.",
      "Fríos de la heladera quedan como un bombón.",
    ],
    guardar: "Una semana en la heladera, tapados.",
  },
  {
    slug: "bowl-de-yogur-con-granola-y-frutos-secos",
    titulo: "Cómo armar un bowl de yogur que llene",
    bajada: "No es una receta: es una fórmula. Base, crocante, dulce y semillas, en cantidades que podés repetir todos los días.",
    momento: "Desayuno",
    minutos: 3,
    rinde: "1 bowl",
    dificultad: "Fácil",
    foto: "/img/reales/real-granola.jpg",
    productos: ["LG-GTRAD", "TG-MIXCG", "LG-MIXSEM", "LG-MIEL", "TG-BANANA"],
    ingredientes: [
      { cantidad: "1 taza (200 g)", que: "Yogur natural" },
      { cantidad: "3 cucharadas (30 g)", que: "Granola", codigo: "LG-GTRAD" },
      { cantidad: "1 puñado (25 g)", que: "Mix de frutos secos", codigo: "TG-MIXCG" },
      { cantidad: "1 cucharada", que: "Mix de semillas", codigo: "LG-MIXSEM" },
      { cantidad: "½", que: "Fruta fresca, o banana chips", codigo: "TG-BANANA" },
      { cantidad: "1 cucharadita", que: "Miel (opcional)", codigo: "LG-MIEL" },
    ],
    pasos: [
      "Yogur en el fondo.",
      "Fruta en el medio.",
      "Arriba granola, frutos secos y semillas, recién en el momento de comer.",
      "Si querés, un hilo de miel.",
    ],
    claves: [
      "Un puñado de frutos secos son unos 25 g: lo que entra en la palma cerrada.",
      "La granola va al final: si la ponés antes, se ablanda con el yogur.",
      "Con 1 kilo de mix tenés 40 puñados: más de un mes de desayunos.",
    ],
    guardar: "Se arma en el momento. Lo que sí podés dejar listo: frascos con la mezcla seca (granola, mix y semillas) para toda la semana.",
  },
  {
    slug: "como-cocinar-quinoa",
    titulo: "Cómo cocinar quinoa (y que no quede amarga)",
    bajada: "El paso que casi nadie hace y cambia todo: lavarla. Después, 15 minutos y lista para ensaladas o guarnición.",
    momento: "Almuerzo y cena",
    minutos: 20,
    rinde: "3 tazas cocidas (3 o 4 porciones)",
    dificultad: "Fácil",
    productos: ["LG-QUINOA", "LG-MIXSEM", "TG-PASAS"],
    ingredientes: [
      { cantidad: "1 taza (170 g)", que: "Quinoa en semilla", codigo: "LG-QUINOA", alternativa: { codigo: "LG-001261", que: "Quinoa en semilla x 500 g" } },
      { cantidad: "2 tazas", que: "Agua o caldo" },
      { cantidad: "1 pizca", que: "Sal" },
      { cantidad: "Para la ensalada", que: "Tomate, pepino, cebolla morada, limón y aceite" },
      { cantidad: "2 cucharadas", que: "Mix de semillas, para arriba", codigo: "LG-MIXSEM" },
    ],
    pasos: [
      "Poné la quinoa en un colador fino y lavala bajo la canilla 1 o 2 minutos, frotándola con la mano, hasta que el agua deje de hacer espuma.",
      "En una olla, la quinoa escurrida con las 2 tazas de agua y la sal. Cuando hierva, bajá el fuego al mínimo y tapá.",
      "Cociná 15 minutos sin destapar. Apagá y dejala tapada 5 minutos más.",
      "Desgranala con un tenedor. Para ensalada, dejala enfriar y mezclala con las verduras picadas, limón, aceite y las semillas.",
    ],
    claves: [
      "La quinoa viene cubierta de saponina, una sustancia natural que la hace amarga y hace espuma: por eso se lava.",
      "Está lista cuando se ve un hilito blanco alrededor de cada grano: es el germen que se separa.",
      "La proporción es siempre 1 de quinoa por 2 de agua. Una taza cruda rinde tres cocidas.",
    ],
    guardar: "Cocida, 4 días en la heladera. Se congela bien en bolsas para sacar de a porción.",
  },
  {
    slug: "como-cocinar-arroz-yamani",
    titulo: "Arroz yamaní: cómo cocinarlo bien",
    bajada: "El integral que más gusta: más sabor y textura que el blanco. Lleva más agua y más tiempo, y acá están las medidas.",
    momento: "Almuerzo y cena",
    minutos: 45,
    espera: "remojo opcional de 1 hora",
    rinde: "3 tazas cocidas (4 porciones)",
    dificultad: "Fácil",
    productos: ["LG-ARROZYAMANI", "LG-LENTEJA-1KG"],
    ingredientes: [
      { cantidad: "1 taza (200 g)", que: "Arroz yamaní", codigo: "LG-ARROZYAMANI" },
      { cantidad: "2 ½ tazas", que: "Agua" },
      { cantidad: "½ cucharadita", que: "Sal" },
      { cantidad: "1 cucharada", que: "Aceite (opcional)" },
    ],
    pasos: [
      "Enjuagá el arroz en un colador. Si tenés tiempo, dejalo 1 hora en remojo y escurrilo: se cocina más parejo y más rápido.",
      "En una olla poné el arroz, el agua, la sal y el aceite. Llevá a hervor.",
      "Bajá el fuego al mínimo, tapá y cociná 40 a 45 minutos (30 si lo remojaste), sin revolver.",
      "Apagá y dejalo tapado 10 minutos. Después soltalo con un tenedor.",
    ],
    claves: [
      "Es arroz integral: conserva la cáscara (el salvado), por eso necesita más agua y casi el triple de tiempo que el blanco.",
      "No lo revuelvas mientras se cocina: rompe el grano y se pega.",
      "Queda apenas firme al morderlo: así es el yamaní, no está crudo.",
      "Con lentejas cocidas y verduras salteadas es un plato completo.",
    ],
    guardar: "Cocido, 4 días en la heladera. Se congela en porciones.",
  },
  {
    slug: "crema-de-lentejas-rojas",
    titulo: "Crema de lentejas rojas en 25 minutos",
    bajada: "Las lentejas rojas no se remojan y se deshacen solas: la sopa cremosa más rápida que hay, sin licuadora.",
    momento: "Almuerzo y cena",
    minutos: 25,
    rinde: "4 platos",
    dificultad: "Fácil",
    productos: ["LG-LENTEJAROJA"],
    ingredientes: [
      { cantidad: "1 taza (200 g)", que: "Lentejas rojas", codigo: "LG-LENTEJAROJA" },
      { cantidad: "1", que: "Cebolla y 1 zanahoria picadas" },
      { cantidad: "1 diente", que: "Ajo" },
      { cantidad: "1 litro", que: "Caldo o agua" },
      { cantidad: "1 cucharadita", que: "Comino, cúrcuma o curry" },
      { cantidad: "Al final", que: "Jugo de ½ limón, sal y aceite de oliva" },
    ],
    pasos: [
      "En una olla con un poco de aceite, rehogá la cebolla, la zanahoria y el ajo 5 minutos.",
      "Sumá las especias y revolvé 30 segundos, hasta que perfumen.",
      "Agregá las lentejas enjuagadas y el caldo. Cociná 15 a 20 minutos a fuego medio, revolviendo de vez en cuando.",
      "Cuando estén deshechas, batí con un batidor de mano. Salá, sumá el limón y serví con un hilo de aceite.",
    ],
    claves: [
      "La lenteja roja viene pelada: por eso se cocina en la mitad de tiempo y se deshace sola.",
      "Las especias se tuestan un momento en el aceite antes del líquido: así sueltan todo el aroma.",
      "El limón al final levanta el sabor: sin él queda chata.",
      "Si espesa mucho al recalentar, agregá un chorrito de agua.",
    ],
    guardar: "4 días en la heladera o 3 meses en el freezer.",
  },
  {
    slug: "porotos-negros-guisados",
    titulo: "Porotos negros guisados",
    bajada: "Desde el poroto seco, con remojo y cocción explicados para que queden tiernos y no se desarmen.",
    momento: "Almuerzo y cena",
    minutos: 30,
    espera: "12 horas de remojo y 1 hora y media de cocción",
    rinde: "6 porciones",
    dificultad: "Media",
    productos: ["LG-POROTONEGRO", "LG-ARROZYAMANI"],
    ingredientes: [
      { cantidad: "500 g", que: "Porotos negros", codigo: "LG-POROTONEGRO" },
      { cantidad: "1", que: "Cebolla, 1 morrón y 2 dientes de ajo" },
      { cantidad: "1 cucharadita", que: "Comino y pimentón" },
      { cantidad: "1 hoja", que: "Laurel" },
      { cantidad: "Al gusto", que: "Sal, aceite y cilantro o perejil" },
    ],
    pasos: [
      "Remojá los porotos 12 horas en el triple de agua. Tirá esa agua y enjuagalos.",
      "Hervilos en agua nueva con el laurel, 1 hora a 1 hora y media, hasta que se aplasten fácil. Reservá una taza del caldo.",
      "En una sartén rehogá cebolla, morrón y ajo picados con aceite. Sumá comino y pimentón.",
      "Agregá los porotos escurridos y el caldo reservado. Cociná 10 minutos más, aplastando algunos para que espese. Salá al final.",
    ],
    claves: [
      "El remojo acorta la cocción a la mitad y hace que se cocinen parejo.",
      "Aplastar una parte de los porotos es lo que le da el caldo espeso, sin agregar harina.",
      "Con arroz yamaní es un plato completo, al estilo de Brasil o Cuba.",
      "Cociná el medio kilo entero y congelá en porciones: es lo que más rinde.",
    ],
    guardar: "4 días en la heladera. Cocidos, 3 meses en el freezer.",
  },
  {
    slug: "pasta-de-mani-casera",
    titulo: "Pasta de maní casera (un solo ingrediente)",
    bajada: "Maní y una procesadora. Sin aceite agregado, sin azúcar. Lo único que lleva es paciencia: unos 10 minutos.",
    momento: "Básicos caseros",
    minutos: 15,
    rinde: "1 frasco de 450 g",
    dificultad: "Fácil",
    productos: ["LG-MANISS", "LG-DATIL"],
    ingredientes: [
      { cantidad: "500 g", que: "Maní repelado sin sal", codigo: "LG-MANISS" },
      { cantidad: "1 pizca", que: "Sal (opcional)" },
      { cantidad: "2", que: "Dátiles, si la querés dulce (opcional)", codigo: "LG-DATIL" },
    ],
    pasos: [
      "Si el maní no está tostado, horneálo 10 minutos a 180 °C, moviéndolo a la mitad, y dejalo entibiar.",
      "Procesalo. Primero queda como arena, después como una pasta seca que se hace bola.",
      "Seguí procesando con pausas cada 1 o 2 minutos para bajar lo de las paredes. A los 8 a 12 minutos se vuelve líquida y brillante.",
      "Sumá la sal (y los dátiles si querés) y procesá 30 segundos más. Pasala a un frasco.",
    ],
    claves: [
      "No le agregues aceite: el maní tiene el suyo y lo suelta solo cuando se calienta en la procesadora.",
      "La etapa de «bola seca» asusta, pero es normal: seguí procesando.",
      "Las pausas cuidan el motor de la procesadora.",
      "Si se separa un poco de aceite arriba con los días, revolvé: es señal de que no tiene aditivos.",
    ],
    guardar: "Un mes fuera de la heladera en frasco cerrado; en la heladera dura más y queda más firme.",
  },
  {
    slug: "barritas-de-amaranto-y-miel",
    titulo: "Barritas de amaranto, miel y frutos secos",
    bajada: "Sin horno, en un molde, listas en una hora de heladera. El amaranto pop las hace livianas y crocantes.",
    momento: "Snack",
    minutos: 15,
    espera: "1 hora de heladera",
    rinde: "12 barritas",
    dificultad: "Fácil",
    productos: ["LG-AMARANTOPOP", "LG-MIEL", "TG-MIXCG", "TG-QUINOAPOP"],
    ingredientes: [
      { cantidad: "2 tazas (60 g)", que: "Amaranto popeado", codigo: "LG-AMARANTOPOP", alternativa: { codigo: "TG-QUINOAPOP", que: "Quinoa pop" } },
      { cantidad: "1 taza (120 g)", que: "Mix de frutos secos picado", codigo: "TG-MIXCG" },
      { cantidad: "⅓ taza", que: "Miel", codigo: "LG-MIEL" },
      { cantidad: "2 cucharadas", que: "Pasta de maní", codigo: "LG-PMANI-NATURAL" },
      { cantidad: "1 pizca", que: "Sal" },
    ],
    pasos: [
      "Forrá un molde chico (unos 20 x 20 cm) con papel manteca.",
      "En una ollita calentá la miel con la pasta de maní y la sal. Cuando empiece a burbujear, contá 1 minuto revolviendo y apagá.",
      "Volcala sobre el amaranto y los frutos secos picados, y mezclá rápido hasta que todo quede cubierto.",
      "Pasalo al molde y apretá fuerte con el dorso de una cuchara mojada. Heladera 1 hora y cortá en barritas.",
    ],
    claves: [
      "El minuto de hervor de la miel es lo que hace que las barritas se peguen y no se desarmen.",
      "Apretar fuerte en el molde es la otra mitad del truco.",
      "Cortalas frías con un cuchillo grande y firme, de un solo golpe.",
    ],
    guardar: "Una semana en la heladera, separadas con papel manteca.",
  },
  {
    slug: "compota-de-ciruelas-y-damascos",
    titulo: "Compota de ciruelas y damascos secos",
    bajada: "La de toda la vida: fruta seca, agua y canela. Para el yogur, la avena o sola, fría de la heladera.",
    momento: "Desayuno",
    minutos: 25,
    rinde: "1 frasco de 600 g",
    dificultad: "Fácil",
    productos: ["LG-CIRUELASC", "LG-DAMASCO", "TG-PASAS"],
    ingredientes: [
      { cantidad: "200 g", que: "Ciruelas sin carozo", codigo: "LG-CIRUELASC" },
      { cantidad: "100 g", que: "Damascos secos", codigo: "LG-DAMASCO" },
      { cantidad: "1 puñado", que: "Pasas de uva (opcional)", codigo: "TG-PASAS" },
      { cantidad: "500 ml", que: "Agua" },
      { cantidad: "1 rama", que: "Canela y 2 clavos de olor (o cáscara de naranja)" },
    ],
    pasos: [
      "Poné la fruta seca, el agua y las especias en una olla.",
      "Llevá a hervor y cociná a fuego bajo 15 a 20 minutos, hasta que la fruta esté tierna e hinchada.",
      "Apagá y dejala enfriar en la olla: el almíbar se espesa solo al enfriarse.",
      "Sacá la canela y los clavos y pasala a un frasco.",
    ],
    claves: [
      "No hace falta agregar azúcar: la fruta seca ya está concentrada y endulza el líquido.",
      "Al hidratarse, cada ciruela casi duplica su tamaño: 300 g de fruta seca llenan un frasco grande.",
      "Si el almíbar quedó muy líquido, hervilo 5 minutos más sin la fruta.",
    ],
    guardar: "Dos semanas en la heladera, en frasco cerrado.",
  },
  {
    slug: "higos-con-queso-y-nuez",
    titulo: "Higos con queso y nuez (picada en 5 minutos)",
    bajada: "Dulce, salado y crocante en un bocado. Lo que convierte una picada común en una de restaurante.",
    momento: "Snack",
    minutos: 5,
    rinde: "12 bocados",
    dificultad: "Fácil",
    productos: ["LG-HIGOS", "TG-NUEZ", "LG-MIEL"],
    ingredientes: [
      { cantidad: "12", que: "Higos negros secos", codigo: "LG-HIGOS" },
      { cantidad: "100 g", que: "Queso crema, azul o de cabra" },
      { cantidad: "12 mitades", que: "Nuez", codigo: "TG-NUEZ" },
      { cantidad: "1 cucharada", que: "Miel y pimienta negra", codigo: "LG-MIEL" },
    ],
    pasos: [
      "Si los higos están muy secos, dejalos 10 minutos en agua tibia (o en té) y secalos.",
      "Cortales el cabito y abrilos con un corte en cruz desde arriba, sin llegar a la base.",
      "Rellenalos con una cucharadita de queso y media nuez.",
      "Antes de servir, un hilo de miel y una vuelta de pimienta.",
    ],
    claves: [
      "El contraste es todo: el higo dulce, el queso salado y la nuez crocante.",
      "La pimienta negra parece rara y es la que hace que se coman todos.",
      "Con queso azul quedan intensos; con queso crema, para todo público.",
    ],
    guardar: "Armados, 2 días en la heladera. Los higos secos, meses en frasco cerrado.",
  },
  {
    slug: "ensalada-con-arandanos-nueces-y-semillas",
    titulo: "Ensalada verde con arándanos, nueces y semillas",
    bajada: "Una ensalada de hojas que llena y tiene gracia, con una vinagreta que vas a repetir para todo.",
    momento: "Almuerzo y cena",
    minutos: 10,
    rinde: "2 platos",
    dificultad: "Fácil",
    productos: ["LG-ARANDANOS", "TG-NUEZ", "TG-ZAPALLO"],
    ingredientes: [
      { cantidad: "2 puñados", que: "Hojas verdes (rúcula, espinaca, lechuga)" },
      { cantidad: "2 cucharadas", que: "Arándanos deshidratados", codigo: "LG-ARANDANOS" },
      { cantidad: "1 puñado", que: "Nueces", codigo: "TG-NUEZ" },
      { cantidad: "1 cucharada", que: "Semillas de zapallo", codigo: "TG-ZAPALLO" },
      { cantidad: "Vinagreta", que: "3 cdas aceite de oliva, 1 de vinagre o limón, ½ cdita de mostaza y ½ de miel, sal" },
    ],
    pasos: [
      "Tostá las nueces y las semillas de zapallo en una sartén seca 3 minutos, moviendo, hasta que huelan.",
      "Batí la vinagreta en un frasco tapado: sacudilo 10 segundos.",
      "Lavá y secá bien las hojas.",
      "Mezclá las hojas con la vinagreta justo antes de servir y terminá con los arándanos, las nueces y las semillas arriba.",
    ],
    claves: [
      "La proporción de la vinagreta es 3 de aceite por 1 de ácido: con eso nunca falla.",
      "La mostaza hace que el aceite y el vinagre se unan y no se separen.",
      "Las hojas tienen que estar bien secas: mojadas, la vinagreta resbala y queda aguada.",
      "Tostar los frutos secos 3 minutos les cambia el sabor por completo.",
    ],
    guardar: "Se arma en el momento. La vinagreta dura una semana en la heladera.",
  },
  {
    slug: "semillas-de-zapallo-tostadas",
    titulo: "Semillas de zapallo tostadas con especias",
    bajada: "El snack salado de 5 minutos: en sartén, crocantes, para picar o para ensaladas y sopas.",
    momento: "Snack",
    minutos: 5,
    rinde: "1 taza",
    dificultad: "Fácil",
    productos: ["TG-ZAPALLO", "TG-GIRASOL"],
    ingredientes: [
      { cantidad: "1 taza (130 g)", que: "Semillas de zapallo peladas", codigo: "TG-ZAPALLO" },
      { cantidad: "1 cucharadita", que: "Aceite" },
      { cantidad: "½ cucharadita", que: "Sal y pimentón (o 1 cda de salsa de soja)" },
      { cantidad: "Opcional", que: "Semillas de girasol", codigo: "TG-GIRASOL" },
    ],
    pasos: [
      "Calentá una sartén a fuego medio, sin aceite.",
      "Poné las semillas y movelas seguido 3 a 4 minutos: se van a inflar y algunas van a saltar.",
      "Apagá, sumá el aceite, la sal y el pimentón (o la salsa de soja) y revolvé fuera del fuego.",
      "Pasalas a un plato y dejalas enfriar: ahí se ponen crocantes.",
    ],
    claves: [
      "Cuando empiezan a inflarse y a «explotar», están listas: un minuto más y se queman.",
      "Las especias van fuera del fuego: el pimentón en la sartén caliente se quema y amarga.",
      "La salsa de soja se evapora sobre la semilla caliente y deja una capa salada y crocante.",
    ],
    guardar: "2 semanas en frasco hermético.",
  },
  {
    slug: "cocadas-caseras",
    titulo: "Cocadas caseras",
    bajada: "Tres ingredientes, un bowl y 15 minutos de horno. Crocantes por fuera y húmedas por dentro.",
    momento: "Merienda",
    minutos: 25,
    rinde: "20 cocadas",
    dificultad: "Fácil",
    productos: ["LG-COCO", "LG-CACAO"],
    ingredientes: [
      { cantidad: "200 g", que: "Coco rallado", codigo: "LG-COCO" },
      { cantidad: "2", que: "Claras de huevo" },
      { cantidad: "100 g", que: "Azúcar" },
      { cantidad: "Opcional", que: "50 g de chocolate amargo o 1 cda de cacao para bañar la base", codigo: "LG-CACAO" },
    ],
    pasos: [
      "Prendé el horno a 180 °C y forrá una placa con papel manteca.",
      "Mezclá las claras con el azúcar (sin batir a nieve: solo integrar) y sumá el coco hasta formar una pasta húmeda.",
      "Armá montoncitos con dos cucharas o con las manos mojadas, del tamaño de una nuez.",
      "Horneá 15 a 18 minutos, hasta que las puntas estén doradas. Dejalas enfriar en la placa antes de despegarlas.",
    ],
    claves: [
      "La clara es la que une: no hace falta batirla, solo mezclarla.",
      "Las puntas doradas y la base clara es el punto justo: por dentro siguen húmedas.",
      "Si querés, bañá la base en chocolate derretido y dejalas en la heladera 10 minutos.",
    ],
    guardar: "Una semana en lata o frasco cerrado.",
  },
];

/** Código base sin la presentación: «LG-DATIL-500» → «LG-DATIL», «LG-GARBANZO-1KG» → «LG-GARBANZO». */
export const codigoBase = (codigo: string) => codigo.replace(/-(\d+(KG|G)?)$/i, "");

// Productos que en la cocina son lo mismo: la receta de granola con «el mix» sirve para cualquier mix de frutos secos.
const FAMILIAS: [RegExp, string][] = [
  [/^(TG-MIX(C|CG|GIR|T|TG|P|TSM|XP)|LG-MIX(PREMIUM|ENERG))$/, "mix"],
  [/^(TG-ALMGUARA|LG-ALMNP)$/, "almendra"],
  [/^LG-DATIL(SC)?$/, "datil"],
  [/^(TG-PASAS|LG-PASASRUBIAS|LG-PASAS)$/, "pasas"],
  [/^(TG|LG)-NUEZ$/, "nuez"],
  [/^(TG|LG)-CAJU$/, "caju"],
  [/^(TG|LG)-G(TRAD|PMANI|CACAO|PROTE|ALMENDRA|STEVIA)$/, "granola"],
  [/^LG-LENTEJA(ROJA)?$/, "lenteja"],
  [/^(TG|LG)-ZAPALLO$/, "zapallo"],
  [/^LG-CIRUELA(SC)?$/, "ciruela"],
  [/^LG-(CACAO|COCO|MIEL|AVENA|CHIA|SESAMO|MIXSEM|GARBANZO)$/, ""],
];
const familia = (codigo: string) => {
  const base = codigoBase(codigo);
  const f = FAMILIAS.find(([re]) => re.test(base));
  return f && f[1] ? f[1] : base;
};

/** Recetas que usan el producto (o uno de su familia), primero las que lo tienen como principal. */
export function recetasDe(codigo: string): Receta[] {
  const f = familia(codigo);
  return RECETAS.filter((r) => r.productos.some((p) => familia(p) === f)).sort(
    (a, b) => Number(familia(b.productos[0]) === f) - Number(familia(a.productos[0]) === f),
  );
}

export const MOMENTOS = ["Desayuno", "Merienda", "Snack", "Almuerzo y cena", "Básicos caseros", "Panadería"] as const;

/**
 * Qué se vende hoy de cada ingrediente: el producto de la receta si está publicado; si no, su alternativa;
 * si no hay ninguno, nada (y la página no dice «lo tenemos»). `disponibles` son los códigos publicados.
 */
export function ingredientesEnVenta(ingredientes: Ingrediente[], disponibles: Set<string>) {
  return ingredientes.map((i) => {
    if (i.codigo && disponibles.has(i.codigo)) return { ...i, venta: { codigo: i.codigo, que: i.que, reemplazo: false } };
    if (i.alternativa && disponibles.has(i.alternativa.codigo)) return { ...i, venta: { ...i.alternativa, reemplazo: true } };
    return { ...i, venta: undefined };
  });
}

/** Todos los códigos que una receta puede ofrecer (principales y alternativas), para pedirlos de una vez. */
export const codigosDeReceta = (r: Receta) =>
  [...new Set(r.ingredientes.flatMap((i) => [i.codigo, i.alternativa?.codigo]).filter((c): c is string => !!c))];

export const tiempoTexto = (r: Receta) => `${r.minutos} min${r.espera ? ` + ${r.espera}` : ""}`;
