// Ahorcado espacial · adivina la palabra letra a letra para que el cohete despegue.
// Cada fallo gasta una celda de combustible (hay 6). Si se acaba, el cohete descansa y se prueba otra palabra:
// no hay ningún dibujo de ahorcado. Se juega con ratón, táctil o teclado físico (acepta ñ y tildes).
window.registerGame = function () {
  const K = GameKit, A = K.art;

  const ROUNDS = 5;                 // una ronda por categoría
  const FUEL = 6;                   // celdas de combustible por ronda
  const MIN_LEN = [3, 4, 5, 6, 6];  // longitud de las palabras por ronda (dificultad progresiva)
  const MAX_LEN = [6, 7, 8, 10, 10];
  const PRAISE = ['¡Genial!', '¡Muy bien!', '¡Fantástico!', '¡Así se hace!', '¡Bravo!', '¡Estupendo!'];
  const norm = ch => (ch === 'ñ' || ch === 'Ñ' ? 'ñ' : K.noAccent(ch));

  // Teclado en pantalla (QWERTY español): teclas de 56×56 con huecos de 8.
  const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
  const KX = 84, KW = 56, KG = 8, KY = [304, 368, 432];
  const PAD_X = 108, PAD_Y = 262;   // base del cohete sobre la plataforma
  const PANEL = { x: 16, y: 58, w: 254, h: 236 };

  // Categorías: [palabra, emoji opcional]. Animales y frutas salen de los datos comunes.
  const OWN = {
    paises: ['España', 'Francia', 'Italia', 'Portugal', 'México', 'Argentina', 'Chile', 'Perú', 'Colombia', 'Japón', 'China', 'Egipto', 'Brasil',
      'Cuba', 'Grecia', 'Alemania', 'Canadá', 'Ecuador', 'Uruguay', 'Noruega', 'Suiza', 'Irlanda', 'Marruecos', 'Inglaterra'].map(w => [w, '']),
    espacio: [['Luna', '🌙'], ['Sol', '☀️'], ['Marte', '🔴'], ['Cohete', '🚀'], ['Planeta', ''], ['Estrella', '⭐'], ['Galaxia', '🌌'], ['Cometa', '☄️'],
      ['Satélite', '🛰️'], ['Astronauta', ''], ['Tierra', '🌍'], ['Venus', ''], ['Saturno', ''], ['Júpiter', ''], ['Órbita', ''], ['Telescopio', '🔭'],
      ['Meteorito', ''], ['Eclipse', ''], ['Universo', '🌌'], ['Nebulosa', '']],
    cole: [['Lápiz', '✏️'], ['Libro', '📕'], ['Mochila', '🎒'], ['Pizarra', ''], ['Regla', '📏'], ['Tijeras', '✂️'], ['Cuaderno', '📓'], ['Borrador', ''],
      ['Estuche', ''], ['Profesor', ''], ['Maestra', ''], ['Recreo', ''], ['Pegamento', ''], ['Sacapuntas', ''], ['Rotulador', '🖍️'], ['Clase', ''],
      ['Examen', ''], ['Pupitre', ''], ['Tiza', ''], ['Deberes', ''], ['Biblioteca', '📚'], ['Pinturas', '🎨'], ['Compás', ''], ['Escuadra', '']]
  };
  const FALLBACK_ANIMALES = [['gato', '🐱'], ['perro', '🐶'], ['conejo', '🐰'], ['tortuga', '🐢'], ['elefante', '🐘']];
  const FALLBACK_FRUTAS = [['pera', '🍐'], ['fresa', '🍓'], ['naranja', '🍊'], ['plátano', '🍌'], ['melocotón', '🍑']];

  function buildCats() {
    const D = K.data || {};
    return [
      { id: 'animales', name: 'Animales', emoji: '🐶', words: D.animales || FALLBACK_ANIMALES },
      { id: 'frutas', name: 'Frutas', emoji: '🍎', words: D.frutas || FALLBACK_FRUTAS },
      { id: 'paises', name: 'Países', emoji: '🌍', words: OWN.paises },
      { id: 'espacio', name: 'Espacio', emoji: '🚀', words: OWN.espacio },
      { id: 'cole', name: 'Cosas del cole', emoji: '🎒', words: OWN.cole }
    ].map(c => Object.assign(c, { words: c.words.filter(([w]) => /^[a-záéíóúüñ]{3,10}$/i.test(w)) }));
  }

  // Estrellitas fijas del panel del cohete.
  const SPARKS = Array.from({ length: 16 }, (_, i) => ({ x: PANEL.x + 10 + ((i * 97) % 234), y: PANEL.y + 10 + ((i * 53) % 150), r: 1.2 + (i % 3) * 0.7, p: i * 1.7 }));

  function pickWord(cat, r) {
    let pool = cat.words.filter(([w]) => w.length >= MIN_LEN[r] && w.length <= MAX_LEN[r]);
    if (!pool.length) pool = cat.words;
    return K.pick(pool);
  }

  function layoutWord(s) {
    const n = s.word.length;
    s.bw = Math.min(52, Math.floor((498 - (n - 1) * 8) / n));
    s.x0 = 535 - (n * s.bw + (n - 1) * 8) / 2;
  }

  function startRound(s) {
    const cat = s.order[s.r];
    const [w, emoji] = pickWord(cat, s.r);
    s.cat = cat;
    s.word = [...w.toUpperCase()];
    s.keys = s.word.map(norm);
    s.emoji = emoji;
    s.rev = s.word.map(() => false);
    s.pops = [];
    s.used = {};
    s.fuel = FUEL;
    s.hintUsed = false;
    s.phase = 'play';
    s.win = false; s.endT = 0; s.launchT = 0; s.smokeIn = 0; s.shakeT = 0; s.cellFlash = -1; s.cellT = 0;
    s.msg = 'Toca una letra o pulsa una tecla';
    layoutWord(s);
  }

  function makeState() {
    const s = {
      order: K.shuffle(buildCats()), r: 0, score: 0, launched: 0, hints: 0, clock: 0,
      status: Array(ROUNDS).fill(null), sadT: 0, cheerT: 0
    };
    startRound(s);
    return s;
  }

  const boxX = (s, i) => s.x0 + i * (s.bw + 8);
  const remaining = s => new Set(s.keys.filter((k, i) => !s.rev[i]));

  // ---------- lógica ----------
  function guess(s, g, L, byHint) {
    if (s.phase !== 'play' || !L) return;
    const U = L.toUpperCase();
    if (s.used[L]) { s.msg = `Ya probaste la «${U}». ¡Elige otra!`; g.sound.play('tick'); return; }
    const idx = [];
    s.keys.forEach((k, i) => { if (k === L) idx.push(i); });
    if (idx.length) {
      s.used[L] = byHint ? 'hint' : 'ok';
      idx.forEach((i, n) => {
        s.rev[i] = true; s.pops[i] = s.clock + n * 0.08;
        g.fx.burst(boxX(s, i) + s.bw / 2, 137, { count: 9, speed: 80, life: 0.7, colors: ['#ffd23f', '#7bd88f', '#ffffff'] });
      });
      s.msg = byHint ? `💡 Pista: ¡hay una «${U}»!` : `${K.pick(PRAISE)} Hay ${idx.length === 1 ? 'una' : idx.length} «${U}»`;
      if (!byHint) { s.cheerT = 0.9; g.sound.play('good'); }
      if (s.rev.every(Boolean)) winRound(s, g);
    } else {
      s.used[L] = 'bad';
      s.fuel--; s.shakeT = 0.4; s.sadT = 0.9; s.cellFlash = s.fuel; s.cellT = 0.5;
      g.sound.play('bad');
      const cy = 272 - (s.fuel + 0.5) * 30;
      g.fx.burst(223, cy, { count: 10, speed: 60, gravity: 200, life: 0.7, colors: ['#ffa94d', '#ffe066', '#ff6b6b'] });
      if (s.fuel <= 0) loseRound(s, g);
      else s.msg = `No hay ninguna «${U}». Quedan ${s.fuel} celdas ⛽`;
    }
  }

  function useHint(s, g) {
    if (s.phase !== 'play' || s.hintUsed) return;
    const left = [...remaining(s)];
    if (left.length < 2) { s.msg = '¡Ya casi la tienes! Tú puedes'; return; }
    s.hintUsed = true; s.hints++;
    g.sound.play('tick');
    guess(s, g, K.pick(left), true);
  }

  function winRound(s, g) {
    const pts = 100 + 20 * s.fuel - (s.hintUsed ? 40 : 0);
    s.phase = 'end'; s.win = true; s.endT = 0; s.launchT = 0; s.smokeIn = 0;
    s.score += pts; s.launched++; s.status[s.r] = 'win'; s.cheerT = 3;
    s.msg = `¡Despegue! 🚀 ${s.emoji} ${s.word.join('')}  +${pts}`;
    g.sound.play('great');
    g.fx.confetti({ count: 40 });
    g.fx.float(535, 96, `+${pts}`, '#ffe066', 34);
  }

  function loseRound(s, g) {
    s.phase = 'end'; s.win = false; s.endT = 0;
    s.status[s.r] = 'rest'; s.sadT = 3;
    s.msg = `Sin combustible 😴 Era ${s.word.join('')}`;
    g.sound.play('lose');
    g.fx.shake(3, 0.25);
  }

  function next(s, g) {
    if (s.phase !== 'end') return;
    if (s.r < ROUNDS - 1) { s.r++; startRound(s); return; }
    const L = s.launched;
    const stars = L >= 5 ? 3 : L >= 4 ? 2 : L >= 2 ? 1 : 0;
    const t = L >= 5 ? ['¡Misión cumplida!', 'Los 5 cohetes han despegado']
      : L >= 4 ? ['¡Gran misión!', `${L} cohetes ya están en el espacio`]
      : L >= 2 ? ['¡Buen intento!', `${L} cohetes han despegado. ¡Prueba otra vez!`]
      : ['¡Casi despegamos!', 'Los cohetes necesitan más combustible. ¡Otra vez!'];
    g.finish({
      title: t[0], subtitle: t[1], stars, score: s.score, scoreLabel: 'Puntos', win: stars > 0,
      stats: [['Cohetes lanzados', `${L} de ${ROUNDS}  ·  Pistas usadas ${s.hints}`]]
    });
  }

  // ---------- dibujo ----------
  function rocketBody(ctx, mood, vt, flame) {
    if (flame > 0) {
      const fl = 22 + 78 * flame + Math.sin(vt * 40) * 5;
      const gr = ctx.createLinearGradient(0, 8, 0, 8 + fl);
      gr.addColorStop(0, '#fff7b0'); gr.addColorStop(0.45, '#ffb43a'); gr.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(-15, 8); ctx.quadraticCurveTo(-20, 8 + fl * 0.55, 0, 8 + fl); ctx.quadraticCurveTo(20, 8 + fl * 0.55, 15, 8); ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = 3; ctx.strokeStyle = '#2b3a67'; ctx.lineJoin = 'round';
    ctx.fillStyle = '#e8506a';
    [-1, 1].forEach(sx => {
      ctx.beginPath(); ctx.moveTo(sx * 24, -52); ctx.quadraticCurveTo(sx * 54, -34, sx * 52, 4); ctx.lineTo(sx * 24, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = '#4b5578';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(19, 10); ctx.lineTo(-19, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    const body = () => {
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-26, -70); ctx.quadraticCurveTo(-24, -112, 0, -134);
      ctx.quadraticCurveTo(24, -112, 26, -70); ctx.lineTo(26, 0); ctx.closePath();
    };
    body();
    const bg = ctx.createLinearGradient(-26, 0, 26, 0);
    bg.addColorStop(0, '#c9d6ff'); bg.addColorStop(0.45, '#ffffff'); bg.addColorStop(1, '#a9b9ee');
    ctx.fillStyle = bg; ctx.fill();
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = '#e8506a'; ctx.fillRect(-30, -140, 60, 56);
    ctx.fillStyle = '#4d7cff'; ctx.fillRect(-30, -24, 60, 14);
    ctx.restore();
    body(); ctx.stroke();
    // ventanilla con el panda asomado
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -64, 19, 0, K.TAU); ctx.fillStyle = '#8fd3ff'; ctx.fill(); ctx.clip();
    A.mascot(ctx, 'panda', 0, -62, 13, { mood, t: vt, look: 0 });
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, -64, 19, 0, K.TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
  }

  function drawRocketPanel(ctx, s, vt) {
    const P = PANEL;
    K.panel(ctx, P.x, P.y, P.w, P.h, { fill: 'rgba(14,26,78,.86)', stroke: '#8fb3ff', lineWidth: 3, radius: 18 });
    ctx.save();
    K.rr(ctx, P.x, P.y, P.w, P.h, 18); ctx.clip();
    SPARKS.forEach(p => { ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(vt * 2 + p.p)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, K.TAU); ctx.fill(); });
    ctx.globalAlpha = 1;
    // plataforma y torre
    ctx.fillStyle = '#6d7aa8'; ctx.fillRect(P.x, PAD_Y + 10, P.w, 24);
    ctx.fillStyle = '#ffd23f';
    for (let x = P.x - 10; x < P.x + P.w; x += 36) { ctx.beginPath(); ctx.moveTo(x, PAD_Y + 10); ctx.lineTo(x + 18, PAD_Y + 10); ctx.lineTo(x + 8, PAD_Y + 34); ctx.lineTo(x - 10, PAD_Y + 34); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#4b5578'; ctx.fillRect(P.x, PAD_Y + 8, P.w, 4);
    ctx.strokeStyle = '#8fa0d6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(30, 150); ctx.lineTo(30, PAD_Y + 8); ctx.moveTo(44, 150); ctx.lineTo(44, PAD_Y + 8); ctx.stroke();
    ctx.lineWidth = 2;
    for (let y = 150; y < PAD_Y; y += 22) { ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(44, y + 22); ctx.moveTo(44, y); ctx.lineTo(30, y + 22); ctx.stroke(); }
    // cohete
    let ox = 0, oy = 0, flame = 0, rot = 0;
    if (s.phase === 'play') {
      oy = Math.sin(s.clock * 2) * 1.5;
      if (s.shakeT > 0) ox = Math.sin(s.shakeT * 60) * 4 * (s.shakeT / 0.4);
    } else if (s.win) {
      const u = Math.max(0, s.launchT - 0.7);
      oy = -(140 * u * u + 40 * u);
      flame = Math.min(1, s.launchT / 0.7);
      ox = s.launchT < 0.7 ? Math.sin(s.launchT * 50) * 2 : 0;
    } else rot = 0.07;
    const mood = s.phase === 'end' ? (s.win ? 'cheer' : 'sad') : s.fuel <= 2 ? 'wow' : s.sadT > 0 ? 'sad' : 'happy';
    ctx.save();
    ctx.translate(PAD_X + ox, PAD_Y + oy); ctx.rotate(rot); ctx.scale(1.15, 1.15);
    rocketBody(ctx, mood, vt, flame);
    ctx.restore();
    if (s.phase === 'end' && !s.win) K.text(ctx, '💤', 156, 118 + Math.sin(vt * 2) * 4, { size: 30 });
    if (s.win && s.launchT > 1.5) {
      const a = K.clamp((s.launchT - 1.5) / 0.4, 0, 1);
      K.text(ctx, '¡Despegue!', 143, 150, { size: 32, color: '#ffe066', stroke: '#1d2f66', strokeW: 6, weight: 800, alpha: a });
    }
    ctx.restore();
    // depósito de combustible (6 celdas)
    K.panel(ctx, 202, 88, 42, 190, { fill: 'rgba(8,16,50,.7)', stroke: '#8fb3ff', lineWidth: 2, radius: 10, shadow: false });
    K.text(ctx, '⛽', 223, 76, { size: 22 });
    const col = s.fuel >= 4 ? '#3ddc84' : s.fuel >= 2 ? '#ffa94d' : '#ff5d6c';
    for (let i = 0; i < FUEL; i++) {
      const y = 272 - (i + 1) * 26 - i * 4;
      const on = i < s.fuel;
      const blink = s.fuel === 1 && i === 0 ? 0.6 + 0.4 * Math.sin(vt * 10) : 1;
      K.rr(ctx, 208, y, 30, 26, 6);
      ctx.fillStyle = on ? col : 'rgba(255,255,255,.08)'; ctx.globalAlpha = on ? blink : 1; ctx.fill(); ctx.globalAlpha = 1;
      if (!on && i === s.cellFlash && s.cellT > 0) { ctx.globalAlpha = s.cellT / 0.5; ctx.fillStyle = '#ff6b6b'; ctx.fill(); ctx.globalAlpha = 1; }
    }
  }

  function drawHeader(ctx, s) {
    K.panel(ctx, 286, 58, 200, 38, { fill: 'rgba(20,30,70,.7)', stroke: '#8fb3ff', lineWidth: 2, radius: 19, shadow: false });
    K.text(ctx, `${s.cat.emoji} ${s.cat.name}`, 386, 78, { size: 20, weight: 700 });
  }

  function drawLetters(ctx, s) {
    const bw = s.bw, y = 104, h = 66;
    s.word.forEach((ch, i) => {
      const rev = s.rev[i], shown = !rev && s.phase === 'end' && !s.win;
      const age = s.pops[i] === undefined ? 9 : s.clock - s.pops[i];
      const pop = rev && age >= 0 ? Math.max(0, 1 - age / 0.35) : 0;
      const bounce = s.phase === 'end' && s.win ? -Math.abs(Math.sin(s.clock * 6 + i * 0.6)) * 8 : 0;
      ctx.save();
      ctx.translate(boxX(s, i) + bw / 2, y + h / 2 + bounce);
      const sc = 1 + 0.3 * pop; ctx.scale(sc, sc);
      K.rr(ctx, -bw / 2, -h / 2, bw, h, 14);
      if (rev) { const gr = ctx.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d8e6ff'); ctx.fillStyle = gr; }
      else ctx.fillStyle = shown ? '#ffd9a0' : 'rgba(30,50,120,.78)';
      ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = rev ? (s.win && s.phase === 'end' ? '#ffd23f' : '#2fbf71') : shown ? '#ff9f1c' : '#8fb3ff'; ctx.stroke();
      if (rev || shown) K.text(ctx, ch, 0, 3, { size: Math.min(46, Math.round(bw * 0.85)), weight: 800, color: rev ? '#1d2f66' : '#a14a00' });
      else { K.rr(ctx, -bw / 2 + 9, h / 2 - 15, bw - 18, 5, 3); ctx.fillStyle = '#8fb3ff'; ctx.fill(); }
      ctx.restore();
    });
  }

  function drawBubble(ctx, s) {
    const x = 286, y = 184, w = 404, h = 58;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.96)';
    ctx.beginPath(); ctx.moveTo(x + w - 2, y + 14); ctx.lineTo(x + w + 22, y + h / 2 + 2); ctx.lineTo(x + w - 2, y + h - 12); ctx.closePath(); ctx.fill();
    ctx.restore();
    K.panel(ctx, x, y, w, h, { fill: 'rgba(255,255,255,.96)', stroke: '#8fb3ff', lineWidth: 3, radius: 20, shadow: false });
    let size = 22, lines = K.wrap(ctx, s.msg, w - 32, { size, weight: 700 });
    if (lines.length > 1) { size = 20; lines = K.wrap(ctx, s.msg, w - 32, { size, weight: 700 }).slice(0, 2); }
    lines.forEach((ln, i) => K.text(ctx, ln, x + w / 2, y + h / 2 + 1 + (i - (lines.length - 1) / 2) * 22, { size, color: '#1d2f66', weight: 700 }));
  }

  // Cinco cohetes de la misión: uno por categoría (amarillo = en curso, verde = despegó, rojo = descansa).
  function drawProgress(ctx, s, vt) {
    K.panel(ctx, 494, 58, 290, 38, { fill: 'rgba(20,30,70,.7)', stroke: '#8fb3ff', lineWidth: 2, radius: 19, shadow: false });
    s.order.forEach((cat, i) => {
      const cx = 494 + 29 + i * 58, cy = 77, st = s.status[i], cur = i === s.r && s.phase === 'play';
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, K.TAU);
      ctx.fillStyle = st === 'win' ? '#2fbf71' : st === 'rest' ? '#e46a7c' : cur ? '#ffd23f' : '#2b3f86'; ctx.fill();
      ctx.lineWidth = cur ? 3 : 2; ctx.strokeStyle = cur ? '#fff' : '#8fb3ff'; ctx.stroke();
      K.text(ctx, st === 'win' ? '🚀' : st === 'rest' ? '💤' : cat.emoji, cx, cy + 1, { size: 18 });
    });
  }

  function drawKeyboard(ctx, s, g) {
    const click = fn => () => { if (g.state === 'playing' && s.phase === 'play') fn(); };
    ROWS.forEach((row, ri) => [...row].forEach((ch, i) => {
      const st = s.used[ch];
      g.ui.button('k-' + ch, KX + i * (KW + KG), KY[ri], KW, KW, ch.toUpperCase(), {
        color: st === 'ok' ? '#2fbf71' : st === 'hint' ? '#d98a00' : st === 'bad' ? '#e46a7c' : '#4d7cff',
        size: 28, onClick: click(() => guess(s, g, ch, false))
      });
    }));
    const bx = KX + 7 * (KW + KG), by = KY[2];
    if (s.phase === 'end') {
      g.ui.button('next', bx, by, 184, KW, s.r === ROUNDS - 1 ? 'Ver resultado ▶' : 'Siguiente ▶', {
        color: '#ff7a59', size: 22, onClick: () => { if (g.state === 'playing') next(s, g); }
      });
    } else {
      const can = !s.hintUsed && remaining(s).size >= 2;
      g.ui.button('hint', bx, by, 184, KW, s.hintUsed ? 'Pista usada' : '💡 Pista', {
        color: '#f5a623', size: 24, disabled: !can, onClick: click(() => useHint(s, g))
      });
    }
  }

  return K.start({
    id: 'ahorcado', title: 'Ahorcado espacial', typing: true,
    best: { key: 'ahorcadoHigh' },
    init: makeState,
    update(s, dt, g) {
      s.clock += dt;
      s.shakeT = Math.max(0, s.shakeT - dt); s.sadT = Math.max(0, s.sadT - dt); s.cheerT = Math.max(0, s.cheerT - dt); s.cellT = Math.max(0, s.cellT - dt);
      if (s.phase !== 'end') return;
      s.endT += dt;
      if (s.win) {
        s.launchT += dt; s.smokeIn -= dt;
        if (s.launchT < 2.2 && s.smokeIn <= 0) {
          s.smokeIn = 0.1;
          g.fx.burst(PAD_X, PAD_Y + 6, { count: 5, speed: 70, gravity: 40, life: 0.9, size: 8, colors: ['#ffffff', '#cfd8ff', '#ffd23f'] });
        }
      }
      if (s.endT > (s.win ? 4.2 : 3.8)) next(s, g);
    },
    onKey(e, s, g) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') { if (s.phase === 'end') next(s, g); else useHint(s, g); return; }
      if (e.key.length !== 1) return;
      const k = norm(e.key);
      if (/^[a-zñ]$/.test(k)) guess(s, g, k, false);
    },
    render(ctx, s, g) {
      const vt = performance.now() / 1000;
      A.bg(ctx, 'space', vt);
      drawRocketPanel(ctx, s, vt);
      drawHeader(ctx, s);
      drawLetters(ctx, s);
      drawBubble(ctx, s);
      const m = s.phase === 'end' ? (s.win ? 'cheer' : 'sad') : s.sadT > 0 ? 'sad' : s.cheerT > 0 ? 'cheer' : 'happy';
      A.mascot(ctx, 'robot', 744, 214, 26, { mood: m, t: vt, wave: m === 'cheer', look: 0 });
      drawKeyboard(ctx, s, g);
      drawProgress(ctx, s, vt);
      g.ui.hud({ score: s.score, level: `Ronda ${s.r + 1} de ${ROUNDS}`, best: g.bestValue || undefined });
    }
  });
};
