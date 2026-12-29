// Quiz de conocimiento · 10 preguntas al azar de 8 categorías, para 7–10 años.
// Elige la respuesta con 1–4, con las flechas + Enter o tocando la tarjeta. Tras cada respuesta aparece un dato curioso.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TOTAL = 10;

  const CATS = [
    { id: 'animales', name: 'Animales', icon: '🐾', color: '#2f9e44', bg: 'forest' },
    { id: 'planeta', name: 'Planeta y espacio', icon: '🪐', color: '#5f3dc4', bg: 'space' },
    { id: 'cuerpo', name: 'Cuerpo humano', icon: '🧠', color: '#e03131', bg: 'candy' },
    { id: 'geografia', name: 'Geografía de España', icon: '🗺️', color: '#e8590c', bg: 'desert' },
    { id: 'mates', name: 'Mates', icon: '🔢', color: '#1971c2', bg: 'city' },
    { id: 'lengua', name: 'Lengua', icon: '📖', color: '#c2255c', bg: 'paper' },
    { id: 'historia', name: 'Historia', icon: '🏰', color: '#845ef7', bg: 'sunset' },
    { id: 'deportes', name: 'Deportes', icon: '⚽', color: '#0b7285', bg: 'sky' }
  ];

  // [pregunta, respuesta correcta, incorrecta, incorrecta, incorrecta, dato curioso]
  const RAW = {
    animales: [
      ['¿Qué animal es el más grande del planeta?', 'La ballena azul', 'El elefante africano', 'La jirafa', 'El tiburón ballena', 'Es el animal más grande que ha existido jamás.'],
      ['¿Cuántas patas tiene una araña?', 'Ocho', 'Seis', 'Cuatro', 'Diez', 'Las arañas no son insectos: los insectos tienen seis patas.'],
      ['¿Cuál es el único mamífero capaz de volar?', 'El murciélago', 'El búho', 'La mariposa', 'La gaviota', 'Los murciélagos duermen colgados boca abajo.'],
      ['¿Qué insecto fabrica la miel?', 'La abeja', 'La hormiga', 'La mosca', 'El escarabajo', 'Para llenar un tarro de miel trabajan miles de abejas.'],
      ['¿Cómo se llaman los bebés de la rana?', 'Renacuajos', 'Gazapos', 'Polluelos', 'Cachorros', 'Los renacuajos respiran por branquias y luego les salen patas.'],
      ['¿Qué animal vive en la Antártida, en el Polo Sur?', 'El pingüino', 'El oso polar', 'La morsa', 'El reno', 'Los osos polares solo viven en el Polo Norte.'],
      ['¿Cuál es el ave más grande del mundo?', 'El avestruz', 'El águila real', 'El flamenco', 'El pavo real', 'Corre a más de 60 km por hora y no puede volar.'],
      ['¿Qué animal terrestre es el más veloz?', 'El guepardo', 'El león', 'El caballo', 'El lobo', 'Llega a unos 100 km/h, pero solo en carreras cortas.'],
      ['¿Cuántos corazones tiene un pulpo?', 'Tres', 'Uno', 'Dos', 'Ocho', 'Además, su sangre es de color azul.'],
      ['¿Qué animal del desierto guarda grasa en su joroba?', 'El camello', 'El caballo', 'La cebra', 'El oso', 'La joroba le sirve de reserva de energía, no de agua.'],
      ['¿En qué animal se transforma una oruga?', 'En mariposa', 'En libélula', 'En abeja', 'En escarabajo', 'Se envuelve en una crisálida y sale convertida en mariposa.'],
      ['¿Cuál de estos animales es un mamífero?', 'El delfín', 'El tiburón', 'El atún', 'El pulpo', 'Los delfines respiran aire y alimentan a sus crías con leche.'],
      ['¿Cómo se llaman los animales que solo comen plantas?', 'Herbívoros', 'Carnívoros', 'Insectívoros', 'Omnívoros', 'Las vacas, los conejos y las jirafas son herbívoros.'],
      ['¿Qué felino salvaje de orejas con pinceles vive en España?', 'El lince ibérico', 'El león', 'El tigre', 'El guepardo', 'Se alimenta sobre todo de conejos.']
    ],
    planeta: [
      ['¿Cuál es el planeta más grande del Sistema Solar?', 'Júpiter', 'Saturno', 'La Tierra', 'Neptuno', 'Dentro de Júpiter cabrían más de mil Tierras.'],
      ['¿Qué planeta se conoce como «el planeta rojo»?', 'Marte', 'Venus', 'Mercurio', 'Urano', 'Su color rojizo se debe al óxido de hierro de su suelo.'],
      ['¿Cuántos planetas tiene el Sistema Solar?', 'Ocho', 'Nueve', 'Siete', 'Diez', 'Plutón ahora se considera un planeta enano.'],
      ['¿Alrededor de qué gira la Tierra?', 'El Sol', 'La Luna', 'Marte', 'Saturno', 'La Tierra tarda un año en dar una vuelta completa.'],
      ['¿Qué planeta tiene anillos muy visibles?', 'Saturno', 'Marte', 'Venus', 'Mercurio', 'Sus anillos están hechos de hielo y rocas.'],
      ['¿Cómo se llama el satélite natural de la Tierra?', 'La Luna', 'Fobos', 'Titán', 'Europa', 'La Luna siempre nos enseña la misma cara.'],
      ['¿Qué planeta es el más cercano al Sol?', 'Mercurio', 'Venus', 'La Tierra', 'Marte', 'Un año en Mercurio dura solo 88 días terrestres.'],
      ['¿Qué gas del aire necesitamos para respirar?', 'El oxígeno', 'El helio', 'El hidrógeno', 'El dióxido de carbono', 'Las plantas lo producen con ayuda de la luz del sol.'],
      ['¿Cómo se llama el giro de la Tierra sobre sí misma, que causa el día y la noche?', 'Rotación', 'Traslación', 'Erosión', 'Evaporación', 'Da una vuelta completa en casi 24 horas.'],
      ['¿Cuál es el océano más grande de la Tierra?', 'El Pacífico', 'El Atlántico', 'El Índico', 'El Ártico', 'Es más grande que todas las tierras juntas.'],
      ['¿Cuánto tarda la luz del Sol en llegar a la Tierra?', 'Unos 8 minutos', 'Un segundo', 'Una hora', 'Un día entero', 'La luz es lo más rápido que existe.'],
      ['¿Cómo se llama el agua cuando está en forma de gas?', 'Vapor de agua', 'Hielo', 'Rocío', 'Granizo', 'Cuando el vapor sube y se enfría, forma las nubes.'],
      ['¿Qué fase de la Luna vemos cuando está toda iluminada?', 'Luna llena', 'Luna nueva', 'Cuarto creciente', 'Eclipse', 'La Luna completa todas sus fases cada 29 días y medio.']
    ],
    cuerpo: [
      ['¿Cuántos huesos tiene el esqueleto de un adulto?', '206', '106', '306', '56', 'Los bebés nacen con más huesos, que luego se van uniendo.'],
      ['¿Qué órgano bombea la sangre por todo el cuerpo?', 'El corazón', 'El estómago', 'Los pulmones', 'El hígado', 'Late unas 100.000 veces al día.'],
      ['¿Con qué órganos respiramos?', 'Con los pulmones', 'Con los riñones', 'Con el estómago', 'Con el corazón', 'Respiramos más de 15.000 veces al día.'],
      ['¿Cuántos sentidos tiene el ser humano?', 'Cinco', 'Tres', 'Cuatro', 'Seis', 'Son la vista, el oído, el olfato, el gusto y el tacto.'],
      ['¿Cuántos dientes de leche tiene un niño?', '20', '32', '28', '10', 'Se van cayendo entre los 6 y los 12 años.'],
      ['¿Qué parte del cuerpo controla lo que pensamos y hacemos?', 'El cerebro', 'El corazón', 'El estómago', 'El hígado', 'Está protegido dentro del cráneo.'],
      ['¿Cuál es el hueso más largo del cuerpo humano?', 'El fémur', 'El húmero', 'La tibia', 'La clavícula', 'Está en el muslo y es muy fuerte.'],
      ['¿Cuál es el órgano más grande del cuerpo?', 'La piel', 'El hígado', 'El cerebro', 'El corazón', 'Cubre todo el cuerpo y nos protege de los microbios.'],
      ['¿Qué vitamina fabrica nuestra piel con la luz del sol?', 'La vitamina D', 'La vitamina A', 'La vitamina C', 'La vitamina K', 'Ayuda a que los huesos se pongan fuertes.'],
      ['¿Qué transportan los glóbulos rojos por la sangre?', 'Oxígeno', 'Calcio', 'Sal', 'Luz', 'Por eso la sangre es de color rojo.'],
      ['¿Dónde empieza la digestión de la comida?', 'En la boca', 'En el estómago', 'En el intestino', 'En el hígado', 'La saliva ya empieza a deshacer los alimentos.'],
      ['¿Qué hueso protege nuestro cerebro?', 'El cráneo', 'La columna', 'Las costillas', 'La pelvis', 'El cráneo está formado por varios huesos unidos.'],
      ['¿Qué alimento nos aporta más calcio para los huesos?', 'La leche', 'La manzana', 'El arroz', 'El pollo', 'El queso y el yogur también tienen mucho calcio.']
    ],
    geografia: [
      ['¿Cuál es la capital de España?', 'Madrid', 'Barcelona', 'Sevilla', 'Valencia', 'Madrid está casi en el centro de la península.'],
      ['¿Cuántas comunidades autónomas tiene España?', '17', '15', '19', '12', 'Además tiene dos ciudades autónomas: Ceuta y Melilla.'],
      ['¿Qué río pasa por la ciudad de Zaragoza?', 'El Ebro', 'El Tajo', 'El Duero', 'El Guadalquivir', 'El Ebro es el río con más caudal de España.'],
      ['¿Cuál es la montaña más alta de España?', 'El Teide', 'El Mulhacén', 'El Aneto', 'El Almanzor', 'El Teide es un volcán y está en la isla de Tenerife.'],
      ['¿Qué mar baña la costa este de España?', 'El Mediterráneo', 'El Cantábrico', 'El Mar Rojo', 'El Mar Negro', 'Al norte está el Cantábrico, que forma parte del Atlántico.'],
      ['¿Qué archipiélago español está en el mar Mediterráneo?', 'Las Baleares', 'Las Canarias', 'Las Azores', 'Madeira', 'Sus islas principales son Mallorca, Menorca, Ibiza y Formentera.'],
      ['¿En qué ciudad está la Sagrada Familia?', 'Barcelona', 'Madrid', 'Valencia', 'Granada', 'Es una obra del arquitecto Antoni Gaudí.'],
      ['¿En qué ciudad está el palacio de la Alhambra?', 'Granada', 'Córdoba', 'Toledo', 'Burgos', 'Tiene patios con fuentes, jardines y salones decorados.'],
      ['¿Cuál es la capital de Andalucía?', 'Sevilla', 'Málaga', 'Almería', 'Cádiz', 'Andalucía es la comunidad con más habitantes de España.'],
      ['¿Qué ciudad es famosa por sus fiestas de las Fallas?', 'Valencia', 'Pamplona', 'Sevilla', 'Bilbao', 'Se celebran en marzo con enormes figuras artísticas.'],
      ['¿Cómo se llama el estrecho que separa España de África?', 'Estrecho de Gibraltar', 'Estrecho de Bering', 'Canal de la Mancha', 'Canal de Panamá', 'En su parte más estrecha solo mide unos 14 kilómetros.'],
      ['¿En qué océano están las islas Canarias?', 'En el Atlántico', 'En el Pacífico', 'En el Índico', 'En el Mediterráneo', 'Están muy cerca de la costa de África.'],
      ['¿Qué ciudad española tiene un famoso acueducto romano?', 'Segovia', 'Valencia', 'Santander', 'Vigo', 'El acueducto de Segovia tiene casi 2.000 años.'],
      ['¿A qué ciudad llegan los peregrinos del Camino de Santiago?', 'Santiago de Compostela', 'Salamanca', 'Santander', 'León', 'Está en Galicia, al noroeste de España.']
    ],
    mates: [
      ['¿Cuánto es 7 × 8?', '56', '54', '48', '63', 'Truco: 5, 6, 7, 8 → 56 = 7 × 8.'],
      ['¿Cuánto es 9 × 6?', '54', '56', '63', '45', 'En la tabla del 9 las cifras del resultado suman 9: 5 + 4.'],
      ['¿Cuánto es 100 − 37?', '63', '73', '67', '53', 'Truco: resta 40 y luego suma 3.'],
      ['¿Cuántos lados tiene un hexágono?', '6', '5', '8', '7', 'Las abejas construyen sus celdas con forma de hexágono.'],
      ['¿Cuál es la mitad de 50?', '25', '20', '30', '15', 'Calcular la mitad es lo mismo que dividir entre 2.'],
      ['¿Cuántos minutos hay en una hora y media?', '90', '80', '100', '75', 'Una hora son 60 minutos y media hora son 30.'],
      ['¿Qué número representa la letra X en números romanos?', '10', '5', '50', '100', 'La V vale 5, la L vale 50 y la C vale 100.'],
      ['¿Cuánto es 3 × 3 × 3?', '27', '9', '18', '33', 'Se lee «3 al cubo» y se escribe 3³.'],
      ['¿Cuántos días tiene un año que no es bisiesto?', '365', '366', '360', '364', 'Un año bisiesto tiene 366 días: febrero gana un día más.'],
      ['¿Qué número viene justo después del 999?', '1000', '9999', '100', '1001', 'Mil es un 1 seguido de tres ceros.'],
      ['¿Cuál de estos números es par?', '14', '9', '21', '35', 'Los números pares acaban en 0, 2, 4, 6 u 8.'],
      ['Si tienes 3 monedas de 2 €, ¿cuánto dinero tienes?', '6 €', '5 €', '8 €', '4 €', 'Multiplicar es sumar el mismo número varias veces.'],
      ['¿Cuántos centímetros hay en un metro?', '100', '10', '1000', '50', '«Centi» viene de «cien».'],
      ['¿Cuánto es 12 ÷ 3?', '4', '3', '6', '9', 'Dividir es repartir en partes iguales.']
    ],
    lengua: [
      ['¿Qué palabra está bien escrita?', 'Hormiga', 'Ormiga', 'Hormica', 'Hormija', 'La hache al principio de una palabra no se pronuncia.'],
      ['¿Cuántas vocales tiene el abecedario español?', 'Cinco', 'Seis', 'Cuatro', 'Siete', 'Son la a, la e, la i, la o y la u.'],
      ['¿Cuántas letras tiene el abecedario español?', '27', '26', '28', '29', 'La ñ es nuestra letra especial.'],
      ['¿Cuál es el contrario de «alto»?', 'Bajo', 'Grande', 'Fuerte', 'Ancho', 'Las palabras contrarias se llaman antónimos.'],
      ['¿Qué palabra significa lo mismo que «contento»?', 'Alegre', 'Triste', 'Cansado', 'Enfadado', 'Las palabras con igual significado se llaman sinónimos.'],
      ['¿Cuál de estas palabras es un verbo?', 'Saltar', 'Mesa', 'Rojo', 'Rápido', 'Los verbos dicen lo que hacemos: correr, comer, saltar…'],
      ['¿Cuál es el plural de «lápiz»?', 'Lápices', 'Lápizes', 'Lápizs', 'Lápiz', 'Si una palabra acaba en z, en plural la z cambia a c.'],
      ['¿Cuántas sílabas tiene la palabra «mariposa»?', 'Cuatro', 'Tres', 'Cinco', 'Dos', 'Se separa así: ma-ri-po-sa.'],
      ['¿Cuál de estas palabras es un nombre (sustantivo)?', 'Perro', 'Correr', 'Verde', 'Despacio', 'Los nombres sirven para nombrar personas, animales y cosas.'],
      ['¿Con qué signo empieza una pregunta en español?', '¿', '?', '!', '¡', 'En español, las preguntas llevan signo al principio y al final.'],
      ['¿Cuál de estas palabras es esdrújula?', 'Teléfono', 'Camión', 'Árbol', 'Pared', 'Las palabras esdrújulas siempre llevan tilde.'],
      ['¿Quién escribió «Don Quijote de la Mancha»?', 'Miguel de Cervantes', 'Gloria Fuertes', 'Lope de Vega', 'Gustavo Adolfo Bécquer', 'Se publicó por primera vez en 1605.']
    ],
    historia: [
      ['¿Quién llegó a América en 1492 con tres barcos?', 'Cristóbal Colón', 'Hernán Cortés', 'Fernando de Magallanes', 'Napoleón', 'Salió del puerto de Palos de la Frontera, en Huelva.'],
      ['¿Cómo se llamaban los tres barcos de Colón?', 'La Pinta, la Niña y la Santa María', 'La Victoria, la Trinidad y la Concepción', 'El Delfín, el Santiago y la Estrella', 'La Pinta, la Niña y la Gaviota', 'La Santa María era el barco más grande de los tres.'],
      ['¿Qué construyeron los antiguos egipcios para enterrar a sus faraones?', 'Pirámides', 'Castillos', 'Acueductos', 'Molinos', 'La Gran Pirámide de Guiza tiene más de 4.500 años.'],
      ['¿En qué época vivían los caballeros con armadura y los castillos?', 'La Edad Media', 'La Prehistoria', 'La Edad Moderna', 'La Edad Contemporánea', 'Duró unos mil años, entre los siglos V y XV.'],
      ['¿Qué invento de Gutenberg permitió hacer muchos libros más rápido?', 'La imprenta', 'La brújula', 'La bombilla', 'El reloj', 'Con ella los libros fueron más baratos y llegaron a más gente.'],
      ['¿Dónde se celebraron los primeros Juegos Olímpicos de la Antigüedad?', 'En Grecia', 'En Roma', 'En Egipto', 'En China', 'Empezaron hace más de 2.700 años en Olimpia.'],
      ['¿Cómo se llama el largo periodo anterior a la invención de la escritura?', 'La Prehistoria', 'La Edad Media', 'La Edad Moderna', 'La Edad Antigua', 'Las pinturas de Altamira, en Cantabria, tienen más de 14.000 años.'],
      ['¿Qué pintor español pintó «Las Meninas»?', 'Diego Velázquez', 'Francisco de Goya', 'Salvador Dalí', 'Joaquín Sorolla', 'Puedes verlo en el Museo del Prado, en Madrid.'],
      ['¿Cómo llamaban los romanos a la península ibérica?', 'Hispania', 'Germania', 'Britania', 'Galia', 'De «Hispania» viene el nombre de España.'],
      ['¿Quién fue la primera persona que pisó la Luna?', 'Neil Armstrong', 'Yuri Gagarin', 'Buzz Aldrin', 'John Glenn', 'Lo hizo en 1969, con la misión Apolo 11.'],
      ['Según la leyenda, ¿qué científico pensó en la gravedad al ver caer una manzana?', 'Isaac Newton', 'Albert Einstein', 'Galileo Galilei', 'Marie Curie', 'Explicó por qué todo lo que soltamos cae al suelo.'],
      ['¿Quién fue Cleopatra?', 'Una reina de Egipto', 'Una diosa griega', 'Una emperatriz romana', 'Una princesa china', 'Gobernó Egipto hace más de 2.000 años.'],
      ['¿Qué pueblo del norte de Europa navegaba en barcos llamados drakkars?', 'Los vikingos', 'Los romanos', 'Los egipcios', 'Los mayas', 'Los vikingos llegaron a América siglos antes que Colón.']
    ],
    deportes: [
      ['¿Cuántos jugadores de cada equipo juegan a la vez en un partido de fútbol?', '11', '9', '10', '12', 'Uno de ellos es el portero.'],
      ['¿Cada cuántos años se celebran los Juegos Olímpicos de verano?', 'Cada 4 años', 'Cada 2 años', 'Cada año', 'Cada 10 años', 'Los de invierno también se celebran cada cuatro años.'],
      ['¿Qué deporte se juega con una red alta y un balón que no puede tocar el suelo?', 'Voleibol', 'Baloncesto', 'Tenis', 'Balonmano', 'Cada equipo puede dar tres toques antes de pasar el balón.'],
      ['¿Cuántos puntos vale una canasta normal en baloncesto?', '2 puntos', '1 punto', '3 puntos', '5 puntos', 'Un triple, lanzado desde lejos, vale 3 puntos.'],
      ['¿Qué deporte practica el campeón español Rafa Nadal?', 'El tenis', 'El golf', 'La natación', 'El ciclismo', 'Ganó 14 veces el torneo de Roland Garros, en París.'],
      ['¿En qué deporte se usa un tatami?', 'El judo', 'La natación', 'El ciclismo', 'El golf', '«Judo» significa «camino suave» en japonés.'],
      ['¿Qué país organizó el Mundial de fútbol de 1982?', 'España', 'Brasil', 'Italia', 'Alemania', 'Su mascota era Naranjito, una naranja con camiseta.'],
      ['¿Cuántos anillos tiene la bandera olímpica?', 'Cinco', 'Cuatro', 'Seis', 'Siete', 'Representan los cinco continentes unidos.'],
      ['¿En qué deporte se hace un «mate»?', 'El baloncesto', 'El tenis', 'La natación', 'El fútbol', 'El jugador salta y mete el balón en el aro con las manos.'],
      ['¿De qué color es la camiseta del líder del Tour de Francia?', 'Amarillo', 'Rojo', 'Verde', 'Azul', 'Se llama «maillot amarillo».'],
      ['¿Cuántos estilos de natación hay en las competiciones?', 'Cuatro', 'Tres', 'Cinco', 'Seis', 'Son crol, espalda, braza y mariposa.'],
      ['¿Cuántas casillas tiene un tablero de ajedrez?', '64', '36', '81', '100', 'Son 8 filas por 8 columnas, mitad blancas y mitad negras.'],
      ['¿Qué deporte se juega con un bate y cuatro bases?', 'El béisbol', 'El hockey', 'El rugby', 'El pádel', 'Es muy popular en Estados Unidos, Japón y Cuba.']
    ]
  };

  const BANK = [];
  CATS.forEach(c => RAW[c.id].forEach(r => BANK.push({ id: BANK.length, cat: c, q: r[0], answers: r.slice(1, 5), fact: r[5] })));
  // Preguntas ya vistas: se recuerdan entre partidas para no repetirlas hasta agotar cada categoría.
  const SEEN_KEY = 'quizVistas';
  const seen = new Set(String(K.store.get(SEEN_KEY, '')).split(',').filter(Boolean).map(Number));

  const CARD = { x: 110, y: 74, w: 580, h: 154 };
  const ANS = { x: 110, y: 240, w: 284, h: 70, gx: 12, gy: 10 };
  const OPT = ['#e8546a', '#4b7bec', '#e8890c', '#1f9d96'];
  const FB = { x: 110, y: 420, w: 446, h: 72 };
  const ansRect = i => ({ x: ANS.x + (i % 2) * (ANS.w + ANS.gx), y: ANS.y + Math.floor(i / 2) * (ANS.h + ANS.gy), w: ANS.w, h: ANS.h });
  const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  function textW(ctx, str, size, weight) {
    ctx.save(); ctx.font = `${weight} ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }

  // Elige el mayor tamaño de letra con el que el texto cabe en la caja (ancho × alto).
  function fit(ctx, str, maxW, maxH, sizes, lhf, weight) {
    let best = null;
    for (const size of sizes) {
      const lines = K.wrap(ctx, str, maxW, { size, weight });
      const lh = size * lhf;
      const widest = Math.max(...lines.map(l => textW(ctx, l, size, weight)));
      best = { size, lines, lh, ok: lines.length * lh <= maxH && widest <= maxW + 0.5 };
      if (best.ok) return best;
    }
    return best;
  }

  function drawFit(ctx, f, x, top, h, o) {
    const y0 = top + (h - f.lines.length * f.lh) / 2 + f.lh / 2;
    f.lines.forEach((ln, i) => K.text(ctx, ln, x, y0 + i * f.lh, Object.assign({ size: f.size }, o)));
  }

  function fitsOf(ctx, q) {
    if (!q.fit) {
      q.fit = {
        card: fit(ctx, q.q, CARD.w - 48, CARD.h - 38, [30, 28, 26, 24, 22, 20], 1.2, 700),
        ans: q.answers.map(a => fit(ctx, a, ANS.w - 64, ANS.h - 12, [24, 22, 20, 18], 1.15, 700)),
        fact: fit(ctx, q.fact, FB.w - 70, FB.h - 12, [20, 19, 18], 1.2, 600)
      };
    }
    return q.fit;
  }

  function buildDeck() {
    const pools = CATS.map(c => {
      let pool = BANK.filter(q => q.cat === c && !seen.has(q.id));
      if (pool.length < 2) { BANK.filter(q => q.cat === c).forEach(q => seen.delete(q.id)); pool = BANK.filter(q => q.cat === c); }
      return K.shuffle(pool);
    });
    const picks = pools.map(p => p.shift());
    K.shuffle(pools.filter(p => p.length)).slice(0, TOTAL - CATS.length).forEach(p => picks.push(p.shift()));
    picks.forEach(q => seen.add(q.id));
    K.store.set(SEEN_KEY, [...seen].join(','));
    for (let tries = 0; tries < 40; tries++) {
      const d = K.shuffle(picks);
      if (d.every((q, i) => !i || q.cat !== d[i - 1].cat)) return d;
    }
    return K.shuffle(picks);
  }

  function load(s, g, animate) {
    const q = s.deck[s.idx];
    s.q = q;
    s.opts = K.shuffle([0, 1, 2, 3]).map(src => ({ src, text: q.answers[src], ok: src === 0 }));
    s.right = s.opts.findIndex(o => o.ok);
    s.phase = 'ask'; s.picked = -1; s.sel = -1; s.fbAge = 0; s.lastTick = 99;
    s.age = animate ? 0 : 1;
    const chars = q.q.length + q.answers.reduce((n, a) => n + a.length, 0);
    s.limit = K.clamp(Math.round(14 + chars / 9), 16, 30);
    s.left = s.limit;
    s.mood = 'happy'; s.say = '';
    g.say(q.q);
  }

  function answer(s, g, i) {
    if (s.phase !== 'ask' || s.age < 0.15) return;
    s.phase = 'feedback'; s.picked = i; s.fbAge = 0;
    const ok = i >= 0 && s.opts[i].ok;
    const r = ansRect(i >= 0 ? i : s.right);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (ok) {
      s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); s.correct++;
      const pts = 100 + Math.round(50 * s.left / s.limit) + (s.streak >= 3 ? 25 : 0);
      s.score += pts; s.marks.push('ok');
      s.mood = 'cheer'; s.say = s.streak >= 3 ? '¡Racha!' : K.pick(['¡Bien!', '¡Genial!', '¡Eso es!']);
      g.fx.burst(cx, cy, { count: 24, colors: ['#ffd23f', '#7bd88f', '#fff', '#ff9ff3'] });
      g.fx.float(cx, cy - 20, '+' + pts, '#ffe066', 34);
      g.sound.play(s.streak >= 3 ? 'great' : 'good');
    } else {
      s.streak = 0; s.marks.push('no');
      s.mood = i < 0 ? 'wow' : 'sad'; s.say = i < 0 ? '¡Tiempo!' : '¡Casi!';
      if (i >= 0) g.fx.shake(4, 0.22);
      g.fx.burst(cx, cy, { count: 10, colors: ['#ffffff', '#7bd88f'], speed: 60 });
      g.sound.play('bad');
    }
  }

  function finishGame(s, g) {
    const c = s.correct;
    const stars = c >= 9 ? 3 : c >= 7 ? 2 : c >= 4 ? 1 : 0;
    const win = c >= 4;
    g.finish({
      title: c === TOTAL ? '¡Sabelotodo!' : c >= 7 ? '¡Qué listo eres!' : win ? '¡Buen trabajo!' : '¡Casi lo logras!',
      subtitle: win ? `Has acertado ${c} de ${TOTAL} preguntas.` : `Has acertado ${c}. ¡Cada pregunta enseña algo nuevo, inténtalo otra vez!`,
      stars, score: s.score, scoreLabel: 'Puntos', win,
      stats: [['Mejor racha', s.bestStreak]]
    });
  }

  function next(s, g) {
    if (s.phase !== 'feedback' || s.fbAge < 0.35) return;
    if (s.idx >= TOTAL - 1) { finishGame(s, g); return; }
    s.idx++;
    load(s, g, true);
  }

  function moveSel(s, dx, dy) {
    if (s.sel < 0) { s.sel = 0; return; }
    const col = K.clamp((s.sel % 2) + dx, 0, 1), row = K.clamp(Math.floor(s.sel / 2) + dy, 0, 1);
    s.sel = row * 2 + col;
  }

  // ---------- dibujo ----------
  function drawCard(ctx, s) {
    const q = s.q, cat = q.cat, fits = fitsOf(ctx, q);
    const k = K.easeOutBack(K.clamp(s.age / 0.4, 0, 1)), a = K.clamp(s.age / 0.25, 0, 1);
    const cx = CARD.x + CARD.w / 2, cy = CARD.y + CARD.h / 2;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(cx, cy); ctx.scale(0.9 + 0.1 * k, 0.9 + 0.1 * k); ctx.translate(-cx, -cy);
    K.panel(ctx, CARD.x, CARD.y, CARD.w, CARD.h, { fill: '#ffffff', stroke: cat.color, lineWidth: 5, radius: 26 });
    A.emoji(ctx, cat.icon, CARD.x + CARD.w - 54, CARD.y + CARD.h - 42, 70, { alpha: 0.12, shadow: false });
    const tw = textW(ctx, cat.name, 20, 700), rw = tw + 62;
    ctx.save();
    ctx.shadowColor = 'rgba(15,25,60,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    K.rr(ctx, CARD.x + 22, CARD.y - 16, rw, 34, 17); ctx.fillStyle = cat.color; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
    A.emoji(ctx, cat.icon, CARD.x + 44, CARD.y + 1, 20, { shadow: false });
    K.text(ctx, cat.name, CARD.x + 62, CARD.y + 2, { size: 20, align: 'left', weight: 700 });
    drawFit(ctx, fits.card, cx, CARD.y + 28, CARD.h - 38, { color: '#26335f', weight: 700 });
    ctx.restore();
  }

  function drawAnswer(ctx, s, g, i) {
    const o = s.opts[i], r = ansRect(i), fb = s.phase === 'feedback';
    const a = K.clamp((s.age - 0.12 - i * 0.07) / 0.3, 0, 1);
    if (a <= 0) return;
    const hover = !fb && g.pointer.inside && inRect(g.pointer.x, g.pointer.y, r);
    const focus = !fb && s.sel === i;
    let base = OPT[i], dim = 1, mark = '';
    if (fb) {
      if (o.ok) { base = '#2fb85a'; mark = 'ok'; }
      else if (i === s.picked) { base = '#e0575f'; mark = 'no'; }
      else dim = 0.45;
    }
    let sc = K.easeOutBack(a), ox = 0;
    if (mark === 'ok') sc *= 1 + 0.06 * Math.max(0, 1 - s.fbAge * 2.5) * Math.abs(Math.sin(s.fbAge * 14));
    if (mark === 'no') ox = Math.sin(s.fbAge * 40) * 5 * Math.max(0, 1 - s.fbAge * 3);
    const cx = r.x + r.w / 2 + ox, cy = r.y + r.h / 2 + (hover || focus ? -3 : 0);
    ctx.save();
    ctx.globalAlpha = a * dim;
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-r.w / 2, -r.h / 2);
    K.rr(ctx, 0, 5, r.w, r.h, 20); ctx.fillStyle = K.shade(base, -0.32); ctx.fill();
    K.rr(ctx, 0, 0, r.w, r.h, 20);
    const gr = ctx.createLinearGradient(0, 0, 0, r.h);
    gr.addColorStop(0, K.shade(base, hover || focus ? 0.3 : 0.18)); gr.addColorStop(1, base);
    ctx.fillStyle = gr; ctx.fill();
    if (mark === 'ok') { ctx.lineWidth = 5; ctx.strokeStyle = '#ffe066'; ctx.stroke(); }
    else if (hover || focus) { ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(28, r.h / 2, 18, 0, K.TAU); ctx.fillStyle = '#fff'; ctx.fill();
    if (mark === 'ok') {
      ctx.strokeStyle = base; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(19, r.h / 2); ctx.lineTo(26, r.h / 2 + 7); ctx.lineTo(38, r.h / 2 - 7); ctx.stroke();
    } else if (mark === 'no') {
      ctx.strokeStyle = base; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(21, r.h / 2 - 7); ctx.lineTo(35, r.h / 2 + 7); ctx.moveTo(35, r.h / 2 - 7); ctx.lineTo(21, r.h / 2 + 7); ctx.stroke();
    } else {
      K.text(ctx, String(i + 1), 28, r.h / 2 + 1, { size: 24, color: K.shade(base, -0.25), weight: 700 });
    }
    drawFit(ctx, fitsOf(ctx, s.q).ans[o.src], 52 + (r.w - 64) / 2, 0, r.h, { color: '#fff', weight: 700, stroke: 'rgba(0,0,0,.22)', strokeW: 3 });
    ctx.restore();
  }

  function drawProgress(ctx, s) {
    for (let i = 0; i < TOTAL; i++) {
      const x = 750, y = 84 + i * 36, m = s.marks[i];
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, 13, 0, K.TAU);
      ctx.fillStyle = m === 'ok' ? '#34c76b' : m === 'no' ? '#f08a3c' : 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.lineWidth = i === s.idx ? 4 : 2; ctx.strokeStyle = i === s.idx ? '#ffe066' : '#fff'; ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (m === 'ok') { ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x - 1, y + 4); ctx.lineTo(x + 6, y - 4); ctx.stroke(); }
      if (m === 'no') { ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke(); }
      ctx.restore();
    }
  }

  function drawMascot(ctx, s, g) {
    const fb = s.phase === 'feedback';
    const mood = fb ? s.mood : s.left <= 5 ? 'wow' : 'happy';
    A.mascot(ctx, 'buho', 56, 268, 38, { mood, t: g.t, wave: fb && s.mood === 'cheer' });
    if (fb && s.say) {
      let size = 20;
      while (size > 18 && textW(ctx, s.say, size, 700) > 84) size--;
      const pop = K.easeOutBack(K.clamp(s.fbAge / 0.3, 0, 1));
      ctx.save();
      ctx.translate(56, 186); ctx.scale(pop, pop);
      K.rr(ctx, -50, -19, 100, 38, 16); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = s.mood === 'cheer' ? '#34c76b' : '#f08a3c'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(0, 30); ctx.lineTo(8, 18); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
      K.text(ctx, s.say, 0, 1, { size, color: '#26335f', weight: 700 });
      ctx.restore();
    }
    if (s.streak >= 2) {
      A.emoji(ctx, '🔥', 36, 354, 24);
      K.text(ctx, '×' + s.streak, 70, 355, { size: 22, color: '#fff', stroke: 'rgba(20,30,70,.85)', weight: 700 });
    }
  }

  function drawBottom(ctx, s, g) {
    const bar = { x: CARD.x, y: 400, w: CARD.w, h: 12 };
    const ratio = K.clamp(s.left / s.limit, 0, 1);
    K.rr(ctx, bar.x, bar.y, bar.w, bar.h, 6); ctx.fillStyle = 'rgba(20,30,70,.4)'; ctx.fill();
    if (ratio > 0) {
      K.rr(ctx, bar.x, bar.y, Math.max(12, bar.w * ratio), bar.h, 6);
      ctx.fillStyle = ratio > 0.5 ? '#46d17a' : ratio > 0.25 ? '#ffc83d' : '#ff6b6b'; ctx.fill();
    }
    if (s.phase === 'ask') {
      if (s.idx < 2) K.text(ctx, 'Pulsa 1, 2, 3 o 4 · o toca la respuesta', 400, 454, { size: 20, color: '#fff', stroke: 'rgba(20,30,70,.8)', strokeW: 5, weight: 700 });
      return;
    }
    const ok = s.picked >= 0 && s.opts[s.picked].ok;
    const k = K.easeOutBack(K.clamp((s.fbAge - 0.1) / 0.3, 0, 1));
    ctx.save();
    ctx.globalAlpha = K.clamp((s.fbAge - 0.05) / 0.2, 0, 1);
    ctx.translate(0, (1 - k) * 18);
    K.panel(ctx, FB.x, FB.y, FB.w, FB.h, { fill: 'rgba(255,255,255,.96)', stroke: ok ? '#34c76b' : '#f08a3c', lineWidth: 4, radius: 18 });
    A.emoji(ctx, '💡', FB.x + 30, FB.y + FB.h / 2, 30, { shadow: false });
    drawFit(ctx, fitsOf(ctx, s.q).fact, FB.x + 54 + (FB.w - 70) / 2, FB.y, FB.h, { color: '#26335f', weight: 600 });
    ctx.restore();
    g.ui.button('next', 566, 424, 124, 64, s.idx >= TOTAL - 1 ? 'Final ▶' : 'Siguiente ▶', { color: '#34b36b', size: 20, onClick: () => next(s, g) });
  }

  return K.start({
    id: 'quiz', title: 'Quiz de conocimiento',
    best: { key: 'quizHigh', nameKey: 'quizHighName' },
    init(g) {
      const s = { bank: BANK, deck: buildDeck(), idx: 0, score: 0, correct: 0, streak: 0, bestStreak: 0, marks: [] };
      load(s, g, false);
      return s;
    },
    update(s, dt, g) {
      s.age += dt;
      if (s.phase === 'ask') {
        s.left -= dt;
        const sec = Math.ceil(s.left);
        if (s.left <= 5 && sec > 0 && sec !== s.lastTick) { s.lastTick = sec; g.sound.play('tick'); }
        if (s.left <= 0) { s.left = 0; answer(s, g, -1); }
      } else {
        s.fbAge += dt;
      }
    },
    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'ask') {
        if (/^[1-4]$/.test(k)) { answer(s, g, Number(k) - 1); return; }
        const dir = { ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1] }[k];
        if (dir) { moveSel(s, dir[0], dir[1]); g.sound.play('click'); return; }
        if ((k === 'Enter' || k === ' ') && s.sel >= 0) answer(s, g, s.sel);
      } else if (k === 'Enter' || k === ' ') {
        next(s, g);
      }
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down' || s.phase !== 'ask') return;
      for (let i = 0; i < 4; i++) if (inRect(x, y, ansRect(i))) { answer(s, g, i); return; }
    },
    render(ctx, s, g) {
      A.bg(ctx, s.q.cat.bg, g.t);
      drawMascot(ctx, s, g);
      drawProgress(ctx, s);
      drawCard(ctx, s);
      for (let i = 0; i < 4; i++) drawAnswer(ctx, s, g, i);
      drawBottom(ctx, s, g);
      g.ui.hud({ score: s.score, level: `Pregunta ${s.idx + 1}/${TOTAL}`, time: s.left, best: g.bestValue || undefined });
    }
  });
};
