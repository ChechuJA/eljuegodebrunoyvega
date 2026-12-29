// GameKit.data · listas de palabras y emoji compartidas (apropiadas para 4–10 años).
// En los juegos de teclado se compara sin tildes (GameKit.noAccent), pero se muestran con tilde.
(function () {
  'use strict';
  const K = window.GameKit;
  if (!K) { console.error('game-data.js necesita game-kit.js'); return; }

  const palabras = {
    // 3–4 letras
    cortas: ['sol', 'mar', 'pan', 'luz', 'pie', 'ojo', 'oso', 'uva', 'ala', 'sal', 'red', 'rey', 'mano', 'casa', 'mesa', 'pato', 'lobo', 'rosa', 'luna', 'nube', 'flor', 'gato', 'vaca', 'pez', 'tren', 'pelo', 'cama', 'moto', 'dado', 'cola', 'rana', 'taza', 'bola', 'pera', 'copa', 'foca', 'nido', 'ropa', 'sopa', 'tigre'],
    // 5–6 letras
    medias: ['perro', 'conejo', 'árbol', 'playa', 'queso', 'coche', 'libro', 'leche', 'tomate', 'banana', 'pelota', 'jirafa', 'tortuga', 'cohete', 'camión', 'abeja', 'ratón', 'delfín', 'ardilla', 'castillo', 'cabra', 'caballo', 'manzana', 'naranja', 'fresa', 'galleta', 'bosque', 'estrella', 'nieve', 'viento', 'hormiga', 'pirata'],
    // 7+ letras
    largas: ['mariposa', 'elefante', 'bicicleta', 'chocolate', 'cocodrilo', 'helicóptero', 'dinosaurio', 'murciélago', 'arcoíris', 'ordenador', 'carretera', 'cumpleaños', 'astronauta', 'rinoceronte', 'hipopótamo', 'mermelada', 'campamento', 'telescopio', 'aventura', 'maravilla']
  };

  const frases = [
    'El sol sale por la mañana',
    'Mi gato duerme en el sofá',
    'Bruno y Vega juegan al fútbol',
    'La luna brilla en la noche',
    'Me gusta leer cuentos',
    'Hoy hace un día genial',
    'El perro corre por el parque',
    'Cuidamos el planeta entre todos',
    'La tortuga llega la última',
    'Vamos a la playa en verano',
    'Una abeja visita la flor',
    'Comemos fruta de postre',
    'El tren pasa por el puente',
    'Mi abuela hace tortitas',
    'Reciclar ayuda a la Tierra'
  ];

  const trabalenguas = [
    'Tres tristes tigres tragaban trigo en un trigal',
    'Pablito clavó un clavito en la calva de un calvito',
    'Pepe Pecas pica papas con un pico',
    'El perro de San Roque no tiene rabo',
    'Compré pocas copas y pocas copas compré',
    'Cuando cuentes cuentos cuenta cuántos cuentos cuentas',
    'Poco a poco Paco empaca poco ropa'
  ];

  // [nombre, emoji]
  const animales = [
    ['gato', '🐱'], ['perro', '🐶'], ['conejo', '🐰'], ['oso', '🐻'], ['vaca', '🐮'], ['cerdo', '🐷'], ['rana', '🐸'], ['mono', '🐵'],
    ['pollito', '🐥'], ['pingüino', '🐧'], ['zorro', '🦊'], ['león', '🦁'], ['tigre', '🐯'], ['panda', '🐼'], ['koala', '🐨'], ['búho', '🦉'],
    ['mariposa', '🦋'], ['abeja', '🐝'], ['pez', '🐟'], ['delfín', '🐬'], ['tortuga', '🐢'], ['caballo', '🐴'], ['elefante', '🐘'], ['jirafa', '🦒']
  ];
  const frutas = [['manzana', '🍎'], ['pera', '🍐'], ['naranja', '🍊'], ['limón', '🍋'], ['plátano', '🍌'], ['sandía', '🍉'], ['uvas', '🍇'], ['fresa', '🍓'], ['cerezas', '🍒'], ['piña', '🍍'], ['melocotón', '🍑'], ['kiwi', '🥝']];
  const colores = [['rojo', '#ef4444'], ['azul', '#3b82f6'], ['verde', '#22c55e'], ['amarillo', '#facc15'], ['naranja', '#fb923c'], ['morado', '#a855f7'], ['rosa', '#f472b6'], ['marrón', '#92613a']];
  const formas = ['⭐', '❤️', '🔵', '🟩', '🔺', '🌙', '☀️', '🍀'];

  // Padrón a 1 de enero de 2025. Fuentes por localidad en el README.
  // Cada pareja contiene la lectura real y una broma exclusiva del cuestionario.
  const lugares = {
    morasverdes: {
      nombre: 'MORASVERDES', provincia: 'SALAMANCA', habitantes: '230',
      pistas: [
        ['EN 2025, MORASVERDES TENÍA 230 HABITANTES. ¡TANTOS COMO CAÑAVERAS!', 'EN 2025 VIVÍAN EN MORASVERDES 230 GIGANTES CON PATINES.'],
        ['¡HAY UN RÍO QUE SE LLAMA MORASVERDES! SUS AGUAS VAN AL RÍO YELTES.', 'POR EL RÍO MORASVERDES CORRE BATIDO DE MORA.'],
        ['CERCA DE ALBA DE YELTES, EL CAMINO TORRES CRUZA EL RÍO MORASVERDES.', 'EL CAMINO TORRES CRUZA EL RÍO A LOMOS DE UN PATO GIGANTE.'],
        ['DESDE LA MURALLA DE CIUDAD RODRIGO SE PUEDEN VER TIERRAS DE PORTUGAL.', 'LA MURALLA DE CIUDAD RODRIGO SE ENROLLA COMO UNA BUFANDA.'],
        ['EN LA PLAZA DEL CASTILLO DE CIUDAD RODRIGO HAY UN ANIMAL DE PIEDRA. ¡LO LLAMAN VERRACO!', 'EL VERRACO DE CIUDAD RODRIGO ES DE GELATINA Y BAILA AL SOL.']
      ]
    },
    canaveras: {
      nombre: 'CAÑAVERAS', provincia: 'CUENCA', habitantes: '230',
      pistas: [
        ['EN CAÑAVERAS HAY CUEVAS EN LA ROCA. ¡ANTES VIVÍA GENTE EN ELLAS!', 'LAS CUEVAS DE CAÑAVERAS LAS CAVARON TOPOS CON CUCHARILLAS.'],
        ['DESDE EL CERRO DEL CASTILLO SE VEN CAÑAVERAS Y LOS CAMPOS DE LA ALCARRIA.', 'EL CERRO DEL CASTILLO SE PONE DE PUNTILLAS PARA VER EL MAR.'],
        ['LA IGLESIA DE SAN MARTÍN DE CAÑAVERAS TIENE UNA TORRE CUADRADA.', 'LA TORRE DE SAN MARTÍN TIENE FORMA DE PLÁTANO.'],
        ['EN CAÑAVERAS HAY CAMINOS PARA PASEAR ENTRE PINOS.', 'LOS PINOS DE CAÑAVERAS DAN PIÑAS CON CREMALLERA.'],
        ['JUNTO AL PANTANO DE BUENDÍA HAY CARAS GIGANTES TALLADAS EN LA ROCA.', 'LAS CARAS DE ROCA DE BUENDÍA ESTORNUDAN CUANDO LLUEVE.']
      ]
    },
    alcala: {
      nombre: 'ALCALÁ DE HENARES', provincia: 'MADRID', habitantes: '203 208',
      pistas: [
        ['EN 2024 SE CONTARON 105 PAREJAS DE CIGÜEÑAS BLANCAS EN ALCALÁ.', 'EN 2024 LAS CIGÜEÑAS DE ALCALÁ FUERON AL COLE EN PATINETE.'],
        ['EN LA RUTA DE LAS CIGÜEÑAS DE ALCALÁ PUEDES VER NIDOS SOBRE LOS EDIFICIOS.', 'LAS CIGÜEÑAS DE ALCALÁ HACEN SUS NIDOS DENTRO DE LOS ZAPATOS.'],
        ['MIGUEL DE CERVANTES, EL AUTOR DEL QUIJOTE, NACIÓ EN ALCALÁ DE HENARES.', 'CERVANTES ESCRIBIÓ EL QUIJOTE CON UN MACARRÓN MOJADO EN TOMATE.'],
        ['EN ALCALÁ QUEDAN RESTOS DE UNA CIUDAD ROMANA LLAMADA COMPLUTUM.', 'LA CIUDAD ROMANA DE ALCALÁ SE LLAMABA CHICLEPLÚM.'],
        ['EN ALCALÁ HAY UN MOSAICO ROMANO QUE MUESTRA UNA ESCENA DE PESCA.', 'EN EL MOSAICO ROMANO DE ALCALÁ LOS PECES JUEGAN AL FÚTBOL.']
      ]
    },
    sonseca: {
      nombre: 'SONSECA', provincia: 'TOLEDO', habitantes: '11 452',
      pistas: [
        ['EN SONSECA SE HACE MAZAPÁN CON ALMENDRAS Y AZÚCAR.', 'EL MAZAPÁN DE SONSECA SE HACE CON CALCETINES Y PURPURINA.'],
        ['LA TORRE TOLANCA SERVÍA PARA VIGILAR EL VALLE Y ENVIAR SEÑALES.', 'LA TORRE TOLANCA ERA UN TOBOGÁN PARA GALLINAS.'],
        ['PARA LLEGAR A LA TORRE TOLANCA PUEDES SEGUIR EL CAMINO DE LA ESTRELLA.', 'PARA LLEGAR A LA TORRE TOLANCA HAY QUE VIAJAR EN ALFOMBRA VOLADORA.'],
        ['EN LA PLAZA MAYOR DE SONSECA HAY CASAS DE LADRILLO DE DOS PLANTAS.', 'LAS CASAS DE LA PLAZA MAYOR DE SONSECA TIENEN TEJADOS DE NATILLAS.'],
        ['CERCA DE SONSECA ESTÁN LAS RUINAS DE SAN PEDRO DE LA MATA. ¡TIENEN MÁS DE MIL AÑOS!', 'SAN PEDRO DE LA MATA SE CONSTRUYÓ AYER CON PIEZAS DE PUZLE.']
      ]
    }
  };

  K.data = { palabras, frases, trabalenguas, animales, frutas, colores, formas, lugares };
})();
