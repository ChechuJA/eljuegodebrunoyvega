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

  K.data = { palabras, frases, trabalenguas, animales, frutas, colores, formas };
})();
