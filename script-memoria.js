// Memoria de animales · da la vuelta a las cartas y encuentra todas las parejas con el menor número de fallos.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const LEVELS = [
    { rows: 2, cols: 3, theme: 'candy', preview: 3 },
    { rows: 3, cols: 4, theme: 'sky', preview: 4 },
    { rows: 4, cols: 4, theme: 'forest', preview: 5 },
    { rows: 4, cols: 5, theme: 'sunset', preview: 6 }
  ];
  const FLIP = 0.28, WAIT = 0.9, BOARD = { x: 136, w: 528, y: 62, h: 428 };
  const ANIMALS = (K.data.animales || []).filter(a => a[0].length <= 8);

  const hue = i => (i * 47 + 12) % 360;

  function layout(lv) {
    const { rows, cols } = LEVELS[lv], gap = rows >= 4 ? 12 : 14;
    const size = Math.floor(Math.min(120, (BOARD.h - gap * (rows - 1)) / rows, (BOARD.w - gap * (cols - 1)) / cols));
    const w = cols * size + (cols - 1) * gap, h = rows * size + (rows - 1) * gap;
    return { size, gap, x0: BOARD.x + (BOARD.w - w) / 2, y0: BOARD.y + (BOARD.h - h) / 2 + 2 };
  }

  function deal(s, lv) {
    const { rows, cols } = LEVELS[lv], pairs = rows * cols / 2;
    const picks = K.shuffle(ANIMALS.slice()).slice(0, pairs);
    const cards = K.shuffle(picks.flatMap((a, i) => [0, 1].map(() => ({ id: i, name: a[0], emoji: a[1] }))));
    s.cards = cards.map(c => Object.assign(c, { f: 1, up: true, done: false, delay: 0, shake: 0, pop: 0 }));
    s.lay = layout(lv);
    s.open = []; s.wait = 0; s.cur = 0; s.hover = -1;
    s.phase = 'preview'; s.previewT = LEVELS[lv].preview; s.levelTries = 0; s.levelPairs = 0; s.clearT = 0;
  }

  function cardRect(s, i) {
    const { cols } = LEVELS[s.lv], { size, gap, x0, y0 } = s.lay;
    return { x: x0 + (i % cols) * (size + gap), y: y0 + Math.floor(i / cols) * (size + gap), w: size, h: size };
  }
  function cardAt(s, px, py) {
    for (let i = 0; i < s.cards.length; i++) {
      const r = cardRect(s, i);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
    }
    return -1;
  }

  function mood(s, kind, secs) { s.mood = kind; s.moodT = secs; }

  function startPlay(g, s) {
    if (s.phase !== 'preview') return;
    s.phase = 'play';
    s.cards.forEach((c, i) => { c.up = false; c.delay = i * 0.03; });
    g.sound.play('whoosh');
  }

  function resolveWrong(s) {
    s.open.forEach(k => { s.cards[k].up = false; });
    s.open = []; s.wait = 0;
  }

  function flipCard(g, s, i) {
    const c = s.cards[i];
    if (g.state !== 'playing' || s.phase !== 'play' || !c || c.done || c.up) return;
    if (s.wait > 0) resolveWrong(s);
    c.up = true; c.delay = 0; s.open.push(i);
    g.sound.play('click');
    if (s.open.length < 2) return;
    s.tries++; s.levelTries++;
    const [a, b] = s.open.map(k => s.cards[k]);
    if (a.id === b.id) {
      const r0 = cardRect(s, s.open[0]), r1 = cardRect(s, s.open[1]);
      [[a, r0], [b, r1]].forEach(([card, r]) => {
        card.done = true; card.pop = 0.5;
        g.fx.burst(r.x + r.w / 2, r.y + r.h / 2, { colors: ['#ffd23f', '#fff6b0', '#ff9ff3', '#7bd88f'], count: 16, shape: 's' });
      });
      g.fx.float((r0.x + r1.x + r0.w) / 2, (r0.y + r1.y) / 2, '¡Pareja!', '#fff3a0', 30);
      s.open = []; s.pairs++; s.levelPairs++;
      mood(s, 'cheer', 1.2);
      g.sound.play('good');
      if (s.levelPairs === s.cards.length / 2) {
        s.phase = 'clear'; s.clearT = 1.9;
        g.after(0.35, () => { g.fx.confetti({ count: 40 }); g.sound.play('great'); });
      }
    } else {
      s.fails++; s.wait = WAIT;
      s.open.forEach(k => { s.cards[k].shake = 0.4; });
      mood(s, 'wow', 0.9);
      g.sound.play('bad');
    }
  }

  function nextLevel(g, s) {
    if (s.lv + 1 >= LEVELS.length) {
      const stars = s.fails <= 10 ? 3 : s.fails <= 24 ? 2 : 1;
      g.finish({
        title: stars === 3 ? '¡Memoria de campeón!' : '¡Todas las parejas!',
        subtitle: s.fails === 0 ? '¡Sin ningún fallo! ¡Increíble!' : stars === 3 ? '¡Qué buena memoria tienes!' : 'Con práctica tendrás cada vez menos fallos.',
        stars, score: s.fails, scoreLabel: 'Fallos', stats: [['Intentos', s.tries]]
      });
      return;
    }
    s.lv++; deal(s, s.lv);
    g.sound.play('whoosh');
  }

  // ----- dibujo -----
  function drawPaw(ctx, w) {
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    ctx.beginPath(); ctx.ellipse(0, w * 0.1, w * 0.17, w * 0.14, 0, 0, K.TAU); ctx.fill();
    [[-0.22, -0.1, 0.07], [-0.08, -0.22, 0.075], [0.08, -0.22, 0.075], [0.22, -0.1, 0.07]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.ellipse(x * w, y * w + w * 0.06, r * w, r * w * 1.25, 0, 0, K.TAU); ctx.fill();
    });
  }
  function drawBack(ctx, w, t, i) {
    K.rr(ctx, -w / 2, -w / 2, w, w, w * 0.16);
    const gr = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
    gr.addColorStop(0, '#9a73ff'); gr.addColorStop(1, '#5a3fd6');
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.save();
    K.rr(ctx, -w / 2 + 7, -w / 2 + 7, w - 14, w - 14, w * 0.11);
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    for (let k = -4; k <= 4; k++) { ctx.save(); ctx.rotate(-0.6); ctx.fillRect(-w, k * w * 0.26 - w * 0.04, w * 2, w * 0.08); ctx.restore(); }
    ctx.restore();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], n) => K.star(ctx, sx * w * 0.31, sy * w * 0.31, w * 0.07 + (n === i % 4 ? Math.sin(t * 4) * 1.2 : 0), 'rgba(255,255,255,.55)'));
    drawPaw(ctx, w);
  }
  function drawFace(ctx, c, w, t) {
    K.rr(ctx, -w / 2, -w / 2, w, w, w * 0.16);
    ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = c.done ? '#ffc61a' : `hsl(${hue(c.id)},75%,62%)`; ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = `hsl(${hue(c.id)},90%,92%)`;
    ctx.beginPath(); ctx.arc(0, -w * 0.1, w * 0.36, 0, K.TAU); ctx.fill();
    A.emoji(ctx, c.emoji, 0, -w * 0.1, w * 0.5, { shadow: false });
    K.text(ctx, c.name, 0, w * 0.34, { size: 18, color: '#2b3a67', weight: 700 });
    if (c.done) {
      ctx.save(); ctx.globalAlpha = 0.3 + 0.18 * Math.sin(t * 5);
      K.rr(ctx, -w / 2, -w / 2, w, w, w * 0.16); ctx.fillStyle = '#fff3a0'; ctx.fill(); ctx.restore();
      for (let n = 0; n < 3; n++) {
        const a = t * 1.5 + n * 2.1 + c.id;
        K.star(ctx, Math.cos(a) * w * 0.4, -w * 0.12 + Math.sin(a) * w * 0.24, 4 + 2 * Math.sin(t * 6 + n), '#fff7b0');
      }
    }
  }
  function drawCard(ctx, s, g, i) {
    const c = s.cards[i], r = cardRect(s, i);
    const sx = Math.abs(Math.cos(c.f * Math.PI)), lift = Math.sin(c.f * Math.PI) * 10;
    const hovered = s.phase === 'play' && !c.done && !c.up && (s.hover === i || (s.kb && s.cur === i));
    const pop = 1 + Math.sin(Math.max(0, c.pop) / 0.5 * Math.PI) * 0.12 + (hovered ? 0.05 : 0);
    const shakeX = c.shake > 0 ? Math.sin(c.shake * 55) * 5 * Math.min(1, c.shake * 4) : 0;
    ctx.save();
    ctx.translate(r.x + r.w / 2 + shakeX, r.y + r.h / 2 - lift - (hovered ? 3 : 0));
    ctx.scale(Math.max(0.02, sx) * pop, pop);
    ctx.shadowColor = c.done ? 'rgba(255,200,0,.75)' : 'rgba(15,25,60,.3)'; ctx.shadowBlur = c.done ? 20 : 10; ctx.shadowOffsetY = c.done ? 0 : 4;
    if (c.f > 0.5) drawFace(ctx, c, r.w, g.t); else drawBack(ctx, r.w, g.t, i);
    ctx.restore();
    if (s.kb && s.cur === i && s.phase === 'play') {
      ctx.save(); K.rr(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, r.w * 0.2); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#2b3a67'; ctx.setLineDash([8, 5]); ctx.stroke(); ctx.restore();
    }
  }
  function sidePanel(ctx, x, y, w, h, rows) {
    K.panel(ctx, x, y, w, h, { fill: 'rgba(255,255,255,.92)', radius: 18 });
    rows.forEach(([label, value, color], n) => {
      const yy = y + 22 + n * 56;
      K.text(ctx, label, x + w / 2, yy, { size: 18, color: '#5a6b99', weight: 600 });
      K.text(ctx, String(value), x + w / 2, yy + 26, { size: 32, color: color || '#2b3a67', weight: 700 });
    });
  }
  function banner(ctx, text, color) {
    ctx.save(); ctx.font = `700 22px ${K.FONT}`; const w = Math.min(380, ctx.measureText(text).width + 40); ctx.restore();
    K.rr(ctx, 470 - w / 2, 12, w, 40, 20); ctx.fillStyle = color; ctx.fill();
    K.text(ctx, text, 470, 33, { size: 22, color: '#fff', stroke: 'rgba(0,0,0,.2)', strokeW: 3, weight: 700 });
  }

  return K.start({
    id: 'memoria', title: 'Memoria de animales',
    best: { key: 'memoriaFallosBest', nameKey: 'memoriaFallosBestName', lowerIsBetter: true },
    init() {
      const s = { lv: 0, tries: 0, fails: 0, pairs: 0, mood: 'happy', moodT: 0, kb: false, hasBest: K.store.get('memoriaFallosBest', null) !== null };
      deal(s, 0);
      return s;
    },
    update(s, dt, g) {
      if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
      s.cards.forEach(c => {
        if (c.delay > 0) c.delay -= dt; else c.f = K.clamp(c.f + (c.up ? 1 : -1) * dt / FLIP, 0, 1);
        if (c.shake > 0) c.shake -= dt;
        if (c.pop > 0) c.pop -= dt;
      });
      if (s.phase === 'preview') {
        s.previewT -= dt;
        if (s.previewT <= 0) startPlay(g, s);
      } else if (s.phase === 'play' && s.wait > 0) {
        s.wait -= dt;
        if (s.wait <= 0) resolveWrong(s);
      } else if (s.phase === 'clear') {
        s.clearT -= dt;
        if (s.clearT <= 0) nextLevel(g, s);
      }
    },
    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'preview') { if (k === 'Enter' || k === ' ') startPlay(g, s); return; }
      if (s.phase !== 'play') return;
      const cols = LEVELS[s.lv].cols, n = s.cards.length;
      let nc = s.cur;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') nc = s.cur % cols === 0 ? s.cur + cols - 1 : s.cur - 1;
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') nc = s.cur % cols === cols - 1 ? s.cur - cols + 1 : s.cur + 1;
      else if (k === 'ArrowUp' || k === 'w' || k === 'W') nc = s.cur - cols < 0 ? s.cur + n - cols : s.cur - cols;
      else if (k === 'ArrowDown' || k === 's' || k === 'S') nc = s.cur + cols >= n ? s.cur % cols : s.cur + cols;
      else if (k === 'Enter' || k === ' ') { s.kb = true; flipCard(g, s, s.cur); return; }
      else return;
      s.kb = true; s.cur = nc; g.sound.play('tick');
    },
    onPointer(type, x, y, s, g) {
      if (type === 'move') { s.hover = cardAt(s, x, y); return; }
      if (type !== 'down') return;
      s.kb = false;
      if (s.phase === 'preview') { startPlay(g, s); return; }
      const i = cardAt(s, x, y);
      if (i >= 0) { s.cur = i; s.hover = i; flipCard(g, s, i); }
    },
    render(ctx, s, g) {
      A.bg(ctx, LEVELS[s.lv].theme, g.t);
      g.ui.hud({ score: s.pairs, level: `Nivel ${s.lv + 1} de ${LEVELS.length}`, best: s.hasBest ? String(g.bestValue) : undefined });
      for (let i = 0; i < s.cards.length; i++) drawCard(ctx, s, g, i);
      if (s.phase === 'preview') banner(ctx, `👀 ¡Memoriza! ${Math.ceil(s.previewT)}`, '#ff7a29');
      else if (s.phase === 'clear') banner(ctx, '🎉 ¡Nivel completo!', '#34b36b');
      else banner(ctx, 'Encuentra las parejas', '#4d8bff');
      A.mascot(ctx, 'bruno', 70, 178, 38, { mood: s.mood, t: g.t, look: 0.7, wave: s.mood === 'cheer' });
      A.mascot(ctx, 'vega', 730, 178, 38, { mood: s.mood, t: g.t, look: -0.7, wave: s.mood === 'cheer' });
      sidePanel(ctx, 14, 270, 112, 136, [['Intentos', s.levelTries], ['Fallos', s.fails, s.fails ? '#d9480f' : '#2f9e44']]);
      sidePanel(ctx, 674, 270, 112, 84, [['Parejas', `${s.levelPairs}/${s.cards.length / 2}`]]);
    }
  });
};
