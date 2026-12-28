// El intruso · observa la cuadrícula y encuentra el dibujo que no pertenece (4–8 años).
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TAU = K.TAU;
  const ROUNDS = 12, LIVES = 3;
  const THEMES = ['sky', 'forest', 'sunset', 'candy'];

  // Categorías: cada elemento lleva su nombre con artículo para explicar el porqué.
  const CATS = {
    fruta: { art: 'una fruta', fam: 'comida', items: [['🍎', 'la manzana'], ['🍌', 'el plátano'], ['🍐', 'la pera'], ['🍓', 'la fresa'], ['🍊', 'la naranja'], ['🍉', 'la sandía'], ['🍋', 'el limón'], ['🍑', 'el melocotón']] },
    verdura: { art: 'una verdura', fam: 'comida', items: [['🥕', 'la zanahoria'], ['🥦', 'el brócoli'], ['🥔', 'la patata'], ['🧅', 'la cebolla'], ['🌽', 'el maíz'], ['🥬', 'la lechuga']] },
    dulce: { art: 'un dulce', fam: 'comida', items: [['🍪', 'la galleta'], ['🍩', 'el donut'], ['🍦', 'el helado'], ['🍰', 'la tarta'], ['🍭', 'la piruleta'], ['🧁', 'el pastelito'], ['🍫', 'el chocolate'], ['🍬', 'el caramelo']] },
    granja: { art: 'un animal de granja', fam: 'animal', items: [['🐮', 'la vaca'], ['🐷', 'el cerdo'], ['🐔', 'la gallina'], ['🐑', 'la oveja'], ['🐴', 'el caballo'], ['🐐', 'la cabra'], ['🦆', 'el pato']] },
    salvaje: { art: 'un animal salvaje', fam: 'animal', items: [['🦁', 'el león'], ['🐯', 'el tigre'], ['🐘', 'el elefante'], ['🦒', 'la jirafa'], ['🐵', 'el mono'], ['🐻', 'el oso'], ['🦓', 'la cebra'], ['🦏', 'el rinoceronte']] },
    mar: { art: 'un animal del mar', fam: 'animal', items: [['🐟', 'el pez'], ['🐙', 'el pulpo'], ['🐬', 'el delfín'], ['🐳', 'la ballena'], ['🦀', 'el cangrejo'], ['🦈', 'el tiburón'], ['🦑', 'el calamar']] },
    vehiculo: { art: 'un vehículo', fam: 'objeto', items: [['🚗', 'el coche'], ['🚌', 'el autobús'], ['🚲', 'la bici'], ['🚂', 'el tren'], ['✈️', 'el avión'], ['🚀', 'el cohete'], ['⛵', 'el velero'], ['🚁', 'el helicóptero'], ['🚒', 'el camión de bomberos']] },
    instrumento: { art: 'un instrumento musical', fam: 'objeto', items: [['🥁', 'el tambor'], ['🎸', 'la guitarra'], ['🎹', 'el piano'], ['🎺', 'la trompeta'], ['🎻', 'el violín'], ['🎷', 'el saxofón']] },
    ropa: { art: 'una prenda de ropa', fam: 'objeto', items: [['👕', 'la camiseta'], ['👖', 'el pantalón'], ['🧦', 'el calcetín'], ['🧢', 'la gorra'], ['👗', 'el vestido'], ['🧤', 'el guante'], ['🧣', 'la bufanda'], ['👟', 'la zapatilla']] },
    juguete: { art: 'un juguete', fam: 'objeto', items: [['🧸', 'el osito de peluche'], ['🎈', 'el globo'], ['🧩', 'el puzle'], ['🎲', 'el dado'], ['⚽', 'el balón'], ['🪀', 'el yoyó']] },
    planta: { art: 'una planta', fam: 'planta', items: [['🌸', 'la flor rosa'], ['🌻', 'el girasol'], ['🌷', 'el tulipán'], ['🌹', 'la rosa'], ['🌼', 'la margarita'], ['🌳', 'el árbol'], ['🌵', 'el cactus'], ['🍀', 'el trébol']] }
  };
  const COLORS = [
    { c: '#ef4444', n: 'rojo', p: 'rojos' }, { c: '#3b82f6', n: 'azul', p: 'azules' }, { c: '#22c55e', n: 'verde', p: 'verdes' },
    { c: '#facc15', n: 'amarillo', p: 'amarillos' }, { c: '#a855f7', n: 'morado', p: 'morados' }, { c: '#fb923c', n: 'naranja', p: 'naranjas' }
  ];
  const CONTRAST = [[0, 1], [1, 3], [2, 4], [5, 1], [3, 4], [0, 2]];
  const SIMILAR = [[0, 5], [1, 4], [3, 5], [2, 3], [0, 4]];
  const SHAPES = {
    circle: { one: 'un círculo', many: 'círculos' }, square: { one: 'un cuadrado', many: 'cuadrados' },
    triangle: { one: 'un triángulo', many: 'triángulos' }, star: { one: 'una estrella', many: 'estrellas' },
    heart: { one: 'un corazón', many: 'corazones' }, diamond: { one: 'un rombo', many: 'rombos' }
  };
  const SHAPE_KEYS = Object.keys(SHAPES);
  const COUNT_EMOJI = ['🍎', '🐥', '⭐', '🐸', '🍪', '🚗', '🌸', '🐟'];
  const COUNT_POS = {
    1: [[0, 0]],
    2: [[-0.22, 0], [0.22, 0]],
    3: [[0, -0.2], [-0.24, 0.2], [0.24, 0.2]],
    4: [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]],
    5: [[-0.27, -0.25], [0.27, -0.25], [0, 0], [-0.27, 0.25], [0.27, 0.25]],
    6: [[-0.27, -0.2], [0, -0.2], [0.27, -0.2], [-0.27, 0.2], [0, 0.2], [0.27, 0.2]]
  };
  const GRIDS = {
    4: { cols: 4, w: 170, h: 190, gx: 20, gy: 0 },
    6: { cols: 3, w: 216, h: 140, gx: 20, gy: 20 },
    8: { cols: 4, w: 168, h: 144, gx: 18, gy: 18 },
    9: { cols: 3, w: 206, h: 96, gx: 16, gy: 12 }
  };

  const cap = str => str.charAt(0).toUpperCase() + str.slice(1);
  const pickN = (arr, n) => K.shuffle(arr).slice(0, n);

  // ---------- dibujo ----------
  function shapePath(ctx, shape, r) {
    ctx.beginPath();
    if (shape === 'circle') ctx.arc(0, 0, r, 0, TAU);
    else if (shape === 'square') K.rr(ctx, -r * 0.86, -r * 0.86, r * 1.72, r * 1.72, r * 0.3);
    else if (shape === 'triangle') { ctx.moveTo(0, -r * 1.02); ctx.lineTo(r * 1.05, r * 0.8); ctx.lineTo(-r * 1.05, r * 0.8); ctx.closePath(); }
    else if (shape === 'diamond') { ctx.moveTo(0, -r * 1.1); ctx.lineTo(r * 0.85, 0); ctx.lineTo(0, r * 1.1); ctx.lineTo(-r * 0.85, 0); ctx.closePath(); }
    else if (shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 ? r * 0.5 : r * 1.12, a = -Math.PI / 2 + i * Math.PI / 5;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
    } else {
      ctx.moveTo(0, r * 0.95);
      ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.85, -r * 1.1, 0, -r * 0.4);
      ctx.bezierCurveTo(r * 0.85, -r * 1.1, r * 1.5, -r * 0.1, 0, r * 0.95);
      ctx.closePath();
    }
  }

  function drawShape(ctx, shape, x, y, r, color) {
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = r * 0.3; ctx.shadowOffsetY = r * 0.12;
    shapePath(ctx, shape, r);
    const gr = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.25);
    gr.addColorStop(0, K.shade(color, 0.5)); gr.addColorStop(0.55, color); gr.addColorStop(1, K.shade(color, -0.22));
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, r * 0.09); ctx.strokeStyle = K.shade(color, -0.35); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.4, r * 0.2, r * 0.12, -0.7, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // El color de relleno heredado (p. ej. estrellas semitransparentes) apaga los emoji: se fija opaco.
  function emo(ctx, ch, x, y, size) {
    ctx.save(); ctx.fillStyle = '#000';
    A.emoji(ctx, ch, x, y, size);
    ctx.restore();
  }

  function drawItem(ctx, it, cx, cy, S) {
    const z = it.z || 1;
    if (it.k === 'e') emo(ctx, it.v, cx, cy + S * 0.035, S * 0.6 * z);
    else if (it.k === 's') drawShape(ctx, it.v, cx, cy, S * 0.3 * z, it.c);
    else {
      const size = it.n === 1 ? S * 0.5 : it.n > 4 ? S * 0.3 : S * 0.34;
      COUNT_POS[it.n].forEach(([px, py]) => emo(ctx, it.v, cx + px * S, cy + py * S + S * 0.02, size));
    }
  }

  function card(ctx, x, y, w, h, o = {}) {
    ctx.save();
    ctx.shadowColor = 'rgba(40,20,90,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7;
    K.rr(ctx, x, y, w, h, o.radius || Math.min(w, h) * 0.2);
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, o.top || '#ffffff'); gr.addColorStop(1, o.bottom || '#f1edff');
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = o.lineWidth || 5; ctx.strokeStyle = o.edge || '#a999ff'; ctx.stroke();
    ctx.restore();
  }

  function bubble(ctx, x, y, w, h, str, edge) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x + 4, y + h / 2 - 12); ctx.lineTo(x - 18, y + h / 2 + 8); ctx.lineTo(x + 4, y + h / 2 + 12); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    K.panel(ctx, x, y, w, h, { fill: '#fff', stroke: edge, lineWidth: 4, radius: 20 });
    const size = 22, lh = 25;
    const lines = K.wrap(ctx, str, w - 32, { size });
    lines.forEach((ln, i) => K.text(ctx, ln, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh + 1, { size, color: '#2b3a67' }));
  }

  // ---------- generación de rondas ----------
  const emojiItem = (v, z) => ({ k: 'e', v, z: z || 1 });
  const shapeItem = (v, c, z) => ({ k: 's', v, c, z: z || 1 });

  // Plan de las 12 rondas: tamaño de cuadrícula y criterio (algo de variedad en cada partida).
  function makePlan() {
    const plan = [{ n: 4, kind: 'cat' }];
    K.shuffle(['color', 'cat', 'tamano']).forEach(kind => plan.push({ n: 4, kind }));
    K.shuffle(['cat', 'forma', 'cantidad', 'color']).forEach(kind => plan.push({ n: 6, kind }));
    K.shuffle(['cat', 'tamano', 'cantidad']).slice(0, 2).forEach(kind => plan.push({ n: 8, kind }));
    plan.push({ n: 9, kind: K.pick(['forma', 'color']) });
    plan.push({ n: 9, kind: 'cat' });
    return plan;
  }

  function roundCat(r, n) {
    const mains = Object.keys(CATS).filter(k => CATS[k].items.length >= n - 1);
    const main = K.pick(mains), fam = CATS[main].fam;
    const others = Object.keys(CATS).filter(k => k !== main);
    const same = others.filter(k => CATS[k].fam === fam), diff = others.filter(k => CATS[k].fam !== fam);
    const pool = r >= 9 && same.length ? same : diff;
    const intr = K.pick(pool);
    const odd = K.pick(CATS[intr].items);
    const group = pickN(CATS[main].items, n - 1);
    return { odd, group: group.map(g => emojiItem(g[0])), oddItem: emojiItem(odd[0]), why: `¡${cap(odd[1])} no es ${CATS[main].art}!` };
  }

  function roundColor(r, n) {
    const pair = K.pick(r <= 4 ? CONTRAST : SIMILAR), flip = Math.random() < 0.5;
    const cm = COLORS[pair[flip ? 1 : 0]], co = COLORS[pair[flip ? 0 : 1]];
    const mixed = r >= 8, base = K.pick(['circle', 'square', 'heart', 'star']);
    const shapeAt = () => (mixed ? K.pick(['circle', 'square', 'heart', 'star', 'diamond']) : base);
    return {
      group: Array.from({ length: n - 1 }, () => shapeItem(shapeAt(), cm.c)), oddItem: shapeItem(shapeAt(), co.c),
      why: `¡Éste es ${co.n} y los demás son ${cm.p}!`
    };
  }

  function roundSize(r, n) {
    const bigger = Math.random() < 0.4, subtle = r >= 9;
    const small = subtle ? 0.74 : 0.55, big = 1;
    const useShape = Math.random() < 0.4;
    const kind = useShape ? K.pick(['circle', 'heart', 'star', 'square']) : null, col = K.pick(COLORS).c;
    const emo1 = K.pick(CATS[K.pick(Object.keys(CATS))].items)[0];
    const make = z => (useShape ? shapeItem(kind, col, z) : emojiItem(emo1, z));
    const zMain = bigger ? (subtle ? 0.74 : 0.6) : big, zOdd = bigger ? big : small;
    return {
      group: Array.from({ length: n - 1 }, () => make(zMain)), oddItem: make(zOdd),
      why: bigger ? '¡Éste es más grande que los demás!' : '¡Éste es más pequeño que los demás!'
    };
  }

  function roundShape(r, n) {
    const col = K.pick(COLORS).c;
    const pair = pickN(r <= 6 ? ['circle', 'square', 'triangle', 'star'] : SHAPE_KEYS, 2);
    const mixedColor = r >= 11;
    const colorAt = () => (mixedColor ? K.pick(COLORS).c : col);
    return {
      group: Array.from({ length: n - 1 }, () => shapeItem(pair[0], colorAt())), oddItem: shapeItem(pair[1], colorAt()),
      why: `¡Hay ${SHAPES[pair[1]].one} y los demás son ${SHAPES[pair[0]].many}!`
    };
  }

  function roundCount(r, n) {
    const v = K.pick(COUNT_EMOJI);
    const pairs = r <= 8 ? [[3, 1], [1, 3], [2, 4], [4, 2], [5, 2], [2, 5], [3, 5]] : [[4, 5], [5, 4], [3, 4], [4, 3], [5, 6], [6, 5]];
    const [a, b] = K.pick(pairs);
    return {
      group: Array.from({ length: n - 1 }, () => ({ k: 'c', v, n: a })), oddItem: { k: 'c', v, n: b },
      why: `¡Éste tiene ${b} y los demás tienen ${a}!`
    };
  }

  function makeRound(r, spec) {
    const gen = { cat: roundCat, color: roundColor, tamano: roundSize, forma: roundShape, cantidad: roundCount }[spec.kind];
    const g = gen(r, spec.n);
    const odd = K.rint(0, spec.n - 1), items = g.group.slice();
    items.splice(odd, 0, g.oddItem);
    return {
      n: spec.n, kind: spec.kind, items, odd, why: g.why,
      tMax: Math.max(12, 25 - r) + (spec.n >= 8 ? 4 : 0)
    };
  }

  // ---------- diseño ----------
  function gridRects(n) {
    const G = GRIDS[n], rows = n / G.cols;
    const totalW = G.cols * G.w + (G.cols - 1) * G.gx, totalH = rows * G.h + (rows - 1) * G.gy;
    const x0 = (800 - totalW) / 2, y0 = 92 + (312 - totalH) / 2;
    return {
      cols: G.cols, rows,
      rects: Array.from({ length: n }, (_, i) => ({ x: x0 + (i % G.cols) * (G.w + G.gx), y: y0 + Math.floor(i / G.cols) * (G.h + G.gy), w: G.w, h: G.h }))
    };
  }

  const pop = (t, delay) => K.easeOutBack(K.clamp((t - delay) / 0.4, 0, 1));
  const introDur = c => c.n * 0.06 + 0.5;

  function askText(s) {
    if (s.round === 1) return `¿Cuál es el intruso? Toca el que no es como los demás o pulsa un número del 1 al ${s.cur.n}.`;
    return '¿Cuál es el intruso? Fíjate bien en cada dibujo.';
  }

  function newRound(s, r) {
    s.round = r; s.cur = makeRound(r, s.plan[r - 1]);
    s.dead = new Set(); s.cursor = -1; s.pt = 0; s.lastTick = 99;
    s.tLeft = s.cur.tMax; s.introT = r === 1 ? 99 : 0; s.phase = r === 1 ? 'ask' : 'in';
    s.mood = 'happy'; s.moodT = 0; s.msg = askText(s);
  }

  function setMood(s, mood, dur) { s.mood = mood; s.moodT = dur; }

  function cardCenter(s, i) {
    const r = gridRects(s.cur.n).rects[i];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2, r };
  }

  function reveal(s, g, result) {
    s.phase = 'reveal'; s.pt = 0; s.result = result;
    const c = cardCenter(s, s.cur.odd);
    if (result === 'ok') {
      s.solved++;
      setMood(s, 'cheer', 3); s.msg = s.cur.why;
      g.sound.play('great'); g.fx.burst(c.x, c.y, { count: 28 }); g.fx.confetti({ count: 36 });
      g.fx.float(c.x, c.r.y + 14, '¡Muy bien!', '#b8ffd0', 30);
    } else if (result === 'time') {
      s.lives--;
      setMood(s, s.lives > 0 ? 'wow' : 'sad', 3); s.msg = `¡Se acabó el tiempo! ${s.cur.why}`;
      g.sound.play('bad'); g.fx.burst(c.x, c.y, { count: 14 });
      if (s.lives <= 0) s.lost = true;
    } else {
      setMood(s, 'sad', 3); s.msg = `¡Casi! Era éste. ${s.cur.why}`;
      s.lost = true; g.fx.burst(c.x, c.y, { count: 14 });
    }
    g.say(s.msg);
  }

  function choose(s, g, i) {
    if (s.phase !== 'ask' || i < 0 || i >= s.cur.n || s.dead.has(i)) return;
    if (i === s.cur.odd) { reveal(s, g, 'ok'); return; }
    const c = cardCenter(s, i);
    s.dead.add(i); s.lives--;
    g.sound.play('bad'); g.fx.shake(4, 0.2);
    g.fx.float(c.x, c.r.y + 16, '¡Casi!', '#ffd9b0', 28);
    if (s.cursor === i) s.cursor = -1;
    if (s.lives <= 0) { reveal(s, g, 'fail'); return; }
    setMood(s, 'sad', 1.6); s.msg = '¡Casi! Prueba con otro.';
    g.say(s.msg);
  }

  function moveCursor(s, dx, dy) {
    const { cols, rows } = gridRects(s.cur.n), n = s.cur.n;
    s.kbd = true;
    if (s.cursor < 0) {
      for (let i = 0; i < n; i++) if (!s.dead.has(i)) { s.cursor = i; return; }
      return;
    }
    let c = s.cursor % cols, r = Math.floor(s.cursor / cols);
    for (let k = 0; k < n; k++) {
      if (dx) c = (c + dx + cols) % cols;
      else if (rows === 1) c = (c + dy + cols) % cols;
      else r = (r + dy + rows) % rows;
      const j = r * cols + c;
      if (j < n && !s.dead.has(j)) { s.cursor = j; return; }
    }
  }

  function finishGame(s, g) {
    const sol = s.solved, stars = sol >= 11 ? 3 : sol >= 8 ? 2 : sol >= 4 ? 1 : 0;
    const lost = s.lost;
    g.finish({
      title: lost ? (stars > 0 ? '¡Buen trabajo!' : '¡Casi lo tienes!') : stars === 3 ? '¡Gran detective!' : '¡Lo has logrado!',
      subtitle: lost ? `Has encontrado ${sol} de ${ROUNDS} intrusos. ¡Otra vez saldrá mejor!` : `Has encontrado ${sol} de ${ROUNDS} intrusos.`,
      stars, score: sol, scoreLabel: 'Aciertos', stats: [['Corazones que quedan', `${s.lives} de ${LIVES}`]], win: stars > 0
    });
  }

  function timeColors(frac) {
    if (frac > 0.5) return ['#7ee787', '#34c26b'];
    if (frac > 0.25) return ['#ffe27a', '#ffc233'];
    return ['#ffbe7a', '#ff9f43'];
  }

  return K.start({
    id: 'intruso', title: 'El intruso', typing: false,
    best: { key: 'intrusoHigh', nameKey: 'intrusoHighName' },
    init() {
      const s = { round: 1, lives: LIVES, solved: 0, lost: false, kbd: false, plan: makePlan(), cur: null };
      newRound(s, 1);
      return s;
    },
    update(s, dt, g) {
      s.introT = Math.min(99, s.introT + dt);
      if (s.moodT > 0) {
        s.moodT -= dt;
        if (s.moodT <= 0) { s.mood = 'happy'; if (s.phase === 'ask') s.msg = askText(s); }
      }
      if (s.phase === 'in') {
        if (s.introT >= introDur(s.cur)) s.phase = 'ask';
      } else if (s.phase === 'ask') {
        s.tLeft -= dt;
        const sec = Math.ceil(s.tLeft);
        if (sec <= 3 && sec > 0 && sec < s.lastTick) { s.lastTick = sec; g.sound.play('tick'); }
        if (s.tLeft <= 0) { s.tLeft = 0; reveal(s, g, 'time'); }
      } else if (s.phase === 'reveal') {
        s.pt += dt;
        if (s.pt > (s.result === 'ok' ? 2.2 : 3)) {
          if (s.lost || s.round >= ROUNDS) finishGame(s, g);
          else newRound(s, s.round + 1);
        }
      }
    },
    onKey(e, s, g) {
      if (s.phase !== 'ask') return;
      const k = e.key;
      if (/^[1-9]$/.test(k)) { choose(s, g, Number(k) - 1); return; }
      if (k === 'ArrowLeft') moveCursor(s, -1, 0);
      else if (k === 'ArrowRight') moveCursor(s, 1, 0);
      else if (k === 'ArrowUp') moveCursor(s, 0, -1);
      else if (k === 'ArrowDown') moveCursor(s, 0, 1);
      else if (k === 'Enter' || k === ' ') {
        if (s.cursor < 0) moveCursor(s, 1, 0); else choose(s, g, s.cursor);
      }
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down' || s.phase !== 'ask') return;
      const idx = gridRects(s.cur.n).rects.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (idx >= 0) { s.kbd = false; choose(s, g, idx); }
    },
    render(ctx, s, g) {
      const c = s.cur, { rects } = gridRects(c.n), rev = s.phase === 'reveal';
      A.bg(ctx, THEMES[Math.floor((s.round - 1) / 3) % THEMES.length], g.t);

      // barra de tiempo amable (sin rojo)
      const frac = K.clamp(s.tLeft / c.tMax, 0, 1), cols = timeColors(frac);
      ctx.save();
      K.rr(ctx, 78, 60, 650, 18, 9);
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      if (frac > 0.005) {
        const fw = Math.max(18, 650 * frac);
        K.rr(ctx, 78, 60, fw, 18, 9);
        const bg = ctx.createLinearGradient(0, 60, 0, 78); bg.addColorStop(0, cols[0]); bg.addColorStop(1, cols[1]);
        ctx.fillStyle = bg; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; K.rr(ctx, 84, 63, Math.max(6, fw - 12), 4, 2); ctx.fill();
      }
      ctx.restore();
      emo(ctx, '⏳', 50, 69, 34 + (frac < 0.25 && s.phase === 'ask' ? 3 * Math.sin(g.t * 9) : 0));

      // tarjetas
      c.items.forEach((it, i) => {
        const r = rects[i], p = pop(s.introT, i * 0.06);
        if (p <= 0) return;
        const isOdd = i === c.odd, dead = s.dead.has(i);
        const hover = s.phase === 'ask' && !dead && g.pointer.inside && g.pointer.x >= r.x && g.pointer.x <= r.x + r.w && g.pointer.y >= r.y && g.pointer.y <= r.y + r.h;
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2, S = Math.min(r.w, r.h * 1.2);
        const pulse = rev && isOdd ? 1 + 0.04 * Math.sin(g.t * 7) : 1;
        ctx.save();
        ctx.translate(cx, cy - (hover ? 4 : 0));
        const sc = p * (hover ? 1.04 : 1) * pulse; ctx.scale(sc, sc);
        ctx.globalAlpha = dead ? 0.38 : rev && !isOdd ? 0.5 : 1;
        card(ctx, -r.w / 2, -r.h / 2, r.w, r.h, {
          edge: rev && isOdd ? (s.result === 'ok' ? '#34c26b' : '#ff9f43') : hover ? '#ffb703' : '#a999ff',
          top: rev && isOdd ? '#f2fff6' : undefined, lineWidth: rev && isOdd ? 8 : 5
        });
        drawItem(ctx, it, 0, 0, S);
        ctx.beginPath(); ctx.arc(-r.w / 2 + 19, -r.h / 2 + 19, 14, 0, TAU); ctx.fillStyle = '#4c32b8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
        K.text(ctx, String(i + 1), -r.w / 2 + 19, -r.h / 2 + 20, { size: 18, weight: 700 });
        if (s.kbd && s.cursor === i && s.phase === 'ask') {
          const pl = 0.5 + 0.5 * Math.sin(g.t * 8);
          K.rr(ctx, -r.w / 2 - 7, -r.h / 2 - 7, r.w + 14, r.h + 14, S * 0.22);
          ctx.lineWidth = 5; ctx.strokeStyle = `rgba(76,50,184,${0.6 + 0.4 * pl})`; ctx.stroke();
          ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        }
        if (dead) K.text(ctx, '✖', 0, 0, { size: Math.min(44, S * 0.5), color: '#fff', stroke: '#6b5a99', strokeW: 6 });
        if (rev && isOdd) {
          ctx.beginPath(); ctx.arc(r.w / 2 - 19, -r.h / 2 + 19, 15, 0, TAU); ctx.fillStyle = s.result === 'ok' ? '#34c26b' : '#ff9f43'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
          K.text(ctx, s.result === 'ok' ? '✔' : '!', r.w / 2 - 19, -r.h / 2 + 20, { size: 20, weight: 700 });
        }
        ctx.restore();
      });

      // mascota con lupa y mensaje
      A.mascot(ctx, 'gato', 62, 440, 28, { mood: s.mood, t: g.t, wave: s.mood === 'cheer', look: 0.8 });
      emo(ctx, '🔍', 98, 464 + Math.sin(g.t * 3) * 2, 30);
      bubble(ctx, 132, 418, 638, 60, s.msg, s.mood === 'sad' ? '#ff9f43' : '#7048e8');
      g.ui.hud({ score: s.solved, level: `Ronda ${s.round}/${ROUNDS}`, lives: s.lives, maxLives: LIVES, best: g.bestValue || undefined });
    }
  });
};
