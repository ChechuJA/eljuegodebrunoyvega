// Constelaciones · une las estrellas en orden (1, 2, 3…) para dibujar cada figura del cielo.
// Ratón o toque sobre la estrella; con teclado: flechas o Tab para elegir estrella y Enter/Espacio para unirla.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const LIVES = 6, PER_TIER = 2, HIT = 34, SEG = 0.28;

  // Figuras: pts en orden de unión; closeTo = estrella a la que se cierra la figura; extras = líneas finales; fills = siluetas.
  const penta = [0, 1, 2, 3, 4].map(k => {
    const a = (-90 + 72 * k) * Math.PI / 180;
    return [Math.round(400 + 130 * Math.cos(a)), Math.round(255 + 130 * Math.sin(a))];
  });
  const FIGS = [
    { id: 'estrella', tier: 1, name: 'La Estrella', emoji: '⭐', color: '#ffd23f', closeTo: 0,
      pts: [penta[0], penta[2], penta[4], penta[1], penta[3]], fills: [[0, 3, 1, 4, 2]],
      fact: 'Las estrellas son enormes bolas de gas que brillan solas. ¡El Sol es una de ellas!' },
    { id: 'casa', tier: 1, name: 'La Casa', emoji: '🏠', color: '#ff8fab', closeTo: 0,
      pts: [[300, 335], [300, 235], [400, 150], [500, 235], [500, 335]], fills: [[0, 1, 2, 3, 4]],
      fact: 'Hace miles de años, la gente unía las estrellas para dibujar figuras en el cielo.' },
    { id: 'casiopea', tier: 1, name: 'Casiopea', emoji: '👑', color: '#c77dff', closeTo: null,
      pts: [[190, 305], [285, 195], [395, 280], [505, 180], [610, 270]], fills: [],
      fact: 'Casiopea parece una W o una M, según la hora de la noche en que la mires.' },
    { id: 'pez', tier: 2, name: 'El Pez', emoji: '🐟', color: '#4cc9f0', closeTo: 0,
      pts: [[200, 250], [285, 185], [395, 178], [485, 235], [575, 172], [575, 328], [485, 268], [340, 325]], fills: [[0, 1, 2, 3, 4, 5, 6, 7]],
      fact: 'En el cielo hay constelaciones de peces, como Piscis, que significa «peces».' },
    { id: 'osa', tier: 2, name: 'La Osa Mayor', emoji: '🐻', color: '#ffb36b', closeTo: 3,
      pts: [[175, 150], [265, 205], [355, 238], [445, 268], [455, 340], [600, 352], [610, 278]], fills: [[3, 4, 5, 6]],
      fact: 'Las dos estrellas del borde del cazo señalan hacia la Estrella Polar, que marca el norte.' },
    { id: 'barco', tier: 2, name: 'El Barco', emoji: '⛵', color: '#74c0fc', closeTo: 4,
      pts: [[200, 305], [260, 352], [520, 352], [580, 305], [400, 305], [400, 138], [525, 270]], extras: [[4, 0]], fills: [[0, 1, 2, 3], [4, 5, 6]],
      fact: 'Los marineros de antes se orientaban de noche mirando las estrellas.' },
    { id: 'gato', tier: 3, name: 'El Gato', emoji: '🐱', color: '#ffa94d', closeTo: 0,
      pts: [[260, 130], [225, 230], [300, 325], [400, 352], [500, 325], [575, 230], [540, 130], [470, 185], [330, 185]], fills: [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
      fact: 'Los gatos ven muy bien con poca luz. ¡Son cazadores de noche!' },
    { id: 'cohete', tier: 3, name: 'El Cohete', emoji: '🚀', color: '#ff6b6b', closeTo: 0,
      pts: [[400, 128], [448, 198], [448, 275], [515, 335], [448, 328], [400, 358], [352, 328], [285, 335], [352, 275], [352, 198]], fills: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
      fact: 'Para dar vueltas a la Tierra, un cohete viaja a unos 28.000 kilómetros por hora.' },
    { id: 'mariposa', tier: 3, name: 'La Mariposa', emoji: '🦋', color: '#f06595', closeTo: 0,
      pts: [[400, 205], [540, 130], [590, 200], [520, 265], [545, 335], [465, 350], [400, 290], [335, 350], [255, 335], [280, 265], [210, 200], [260, 130]], fills: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
      fact: 'Las alas de las mariposas están cubiertas de diminutas escamas de colores.' }
  ];
  const TIER_NAME = { 1: 'Fácil', 2: 'Media', 3: 'Difícil' };

  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const lerp = K.lerp;

  function textW(ctx, str, size, weight) {
    ctx.save(); ctx.font = `${weight} ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }
  function fitText(ctx, str, maxW, maxH, sizes, weight) {
    let best = null;
    for (const size of sizes) {
      const lines = K.wrap(ctx, str, maxW, { size, weight });
      const lh = size * 1.2;
      const ok = lines.length * lh <= maxH && Math.max(...lines.map(l => textW(ctx, l, size, weight))) <= maxW + 0.5;
      best = { size, lines, lh, ok };
      if (ok) return best;
    }
    return best;
  }

  // Fondo con estrellitas propias que titilan, y estrellas fugaces ocasionales.
  const rnd = A.seeded(77);
  const dust = Array.from({ length: 46 }, () => ({ x: rnd() * 800, y: 60 + rnd() * 310, r: 0.8 + rnd() * 1.8, ph: rnd() * 6.28, sp: 1 + rnd() * 2.5 }));

  function pickFigures() {
    const out = [];
    [1, 2, 3].forEach(t => K.shuffle(FIGS.filter(f => f.tier === t)).slice(0, PER_TIER).forEach(f => out.push(f)));
    return out;
  }

  function startFig(s, g) {
    const f = s.figs[s.fi];
    const xs = f.pts.map(p => p[0]), ys = f.pts.map(p => p[1]);
    s.fig = f;
    s.n = f.pts.length;
    s.cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    s.cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    s.span = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    s.linked = 0; s.lt = []; s.fa = 0; s.phase = 'play'; s.doneAt = 0; s.focus = 0;
    s.errs = 0; s.hint = 0; s.shake = f.pts.map(() => 0); s.msg = ''; s.msgT = 0; s.segs = [];
    s.rings = [];
    g.say(`Figura ${s.fi + 1} de ${s.figs.length}. Une las ${s.n} estrellas en orden.`);
  }

  function say(s, text, dur) { s.msg = text; s.msgT = dur || 2.6; }

  function tryLink(s, g, i) {
    if (s.phase !== 'play' || i < 0 || i >= s.n) return;
    if (i < s.linked) { g.sound.play('click'); return; }
    const [x, y] = s.fig.pts[i];
    if (i === s.linked) {
      s.lt[i] = s.fa;
      if (i > 0) s.segs.push({ a: i - 1, b: i, t0: s.fa });
      s.linked++;
      s.score += 10; s.mood = 'happy'; s.moodT = 0.9;
      g.fx.burst(x, y, { count: 10, colors: ['#ffe066', '#fff', '#ffd6a5'], speed: 70, gravity: 120 });
      g.fx.float(x + 20, y - 24, '+10', '#ffe066', 24);
      g.sound.play('pop');
      s.hint = 0;
      if (s.linked === s.n) completeFig(s, g);
    } else {
      s.errs++; s.errsTotal++; s.lives--; s.hint = 3;
      s.shake[i] = 0.45; s.mood = 'sad'; s.moodT = 1.6;
      say(s, `¡Casi! Esa es la ${i + 1}. Busca la ${s.linked + 1}.`, 3);
      g.fx.burst(x, y, { count: 8, colors: ['#9bb4ff', '#ffffff'], speed: 50, gravity: 0 });
      g.sound.play('bad');
      if (s.lives <= 0) {
        s.phase = 'lost';
        g.after(1.1, () => g.finish({
          title: '¡Casi lo logras!', subtitle: 'Se han apagado las estrellas de la suerte. ¡Prueba otra vez!',
          stars: 0, score: s.score, scoreLabel: 'Puntos', win: false,
          stats: [['Figuras completas', s.done]]
        }));
      }
    }
  }

  function completeFig(s, g) {
    const f = s.fig, n = s.n, t0 = s.fa + SEG;
    if (f.closeTo !== null && f.closeTo !== undefined) s.segs.push({ a: n - 1, b: f.closeTo, t0 });
    (f.extras || []).forEach(e => s.segs.push({ a: e[0], b: e[1], t0 }));
    s.phase = 'done'; s.doneAt = s.fa; s.done++;
    const bonus = 50 + (s.errs === 0 ? 50 : 0);
    s.score += bonus;
    s.mood = 'cheer'; s.moodT = 99;
    g.fx.confetti({ count: 60 });
    g.fx.float(s.cx, s.cy - s.span / 2 - 10, '+' + bonus, '#ffe066', 36);
    g.sound.play('win');
  }

  function finishGame(s, g) {
    const stars = s.errsTotal === 0 ? 3 : s.errsTotal <= 2 ? 2 : 1;
    g.finish({
      title: stars === 3 ? '¡Astrónomo estelar!' : '¡Cielo completo!',
      subtitle: `Has dibujado ${s.figs.length} figuras en el cielo.`,
      stars, score: s.score, scoreLabel: 'Puntos', win: true,
      stats: [['Errores', s.errsTotal]]
    });
  }

  function nextFig(s, g) {
    if (s.phase !== 'done' || s.fa - s.doneAt < 1.1) return;
    if (s.fi >= s.figs.length - 1) { finishGame(s, g); return; }
    s.fi++; s.mood = 'happy'; s.moodT = 0;
    startFig(s, g);
  }

  function nearest(s, x, y) {
    let best = -1, bd = HIT * HIT;
    s.fig.pts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d <= bd) { bd = d; best = i; } });
    return best;
  }

  function moveFocus(s, dx, dy) {
    const [fx, fy] = s.fig.pts[s.focus];
    let best = -1, bs = Infinity;
    s.fig.pts.forEach((p, i) => {
      if (i === s.focus) return;
      const vx = p[0] - fx, vy = p[1] - fy, d = Math.hypot(vx, vy);
      const along = (vx * dx + vy * dy) / d;
      if (along < 0.35) return;
      const score = d / along;
      if (score < bs) { bs = score; best = i; }
    });
    if (best >= 0) s.focus = best;
  }
  function tabFocus(s, dir) {
    const order = s.fig.pts.map((p, i) => i).sort((a, b) => s.fig.pts[a][0] - s.fig.pts[b][0] || s.fig.pts[a][1] - s.fig.pts[b][1]);
    const pos = order.indexOf(s.focus);
    s.focus = order[(pos + dir + order.length) % order.length];
  }

  // ---------- dibujo ----------
  function segLine(ctx, f, sg, fa, glow) {
    const p = K.clamp((fa - sg.t0) / SEG, 0, 1);
    if (p <= 0) return;
    const A0 = f.pts[sg.a], B0 = f.pts[sg.b];
    const ex = lerp(A0[0], B0[0], K.easeOutCubic(p)), ey = lerp(A0[1], B0[1], K.easeOutCubic(p));
    ctx.beginPath(); ctx.moveTo(A0[0], A0[1]); ctx.lineTo(ex, ey);
    if (glow) { ctx.shadowColor = 'rgba(255,214,90,.95)'; ctx.shadowBlur = 14; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,214,90,.55)'; }
    else { ctx.shadowBlur = 0; ctx.lineWidth = 2.6; ctx.strokeStyle = '#fffbe6'; }
    ctx.stroke();
  }

  function drawSilhouette(ctx, s) {
    const f = s.fig, t = K.clamp((s.fa - s.doneAt - SEG * 2) / 0.6, 0, 1);
    if (t <= 0) return;
    (f.fills || []).forEach(idx => {
      ctx.beginPath();
      idx.forEach((k, j) => ctx[j ? 'lineTo' : 'moveTo'](f.pts[k][0], f.pts[k][1]));
      ctx.closePath();
      const gr = ctx.createRadialGradient(s.cx, s.cy, 10, s.cx, s.cy, s.span * 0.8);
      gr.addColorStop(0, rgba(f.color, 0.55 * t)); gr.addColorStop(1, rgba(f.color, 0.22 * t));
      ctx.fillStyle = gr; ctx.fill();
    });
  }

  function drawStarPoint(ctx, s, g, i) {
    const f = s.fig, [x0, y0] = f.pts[i];
    const linked = i < s.linked, next = s.phase === 'play' && i === s.linked;
    const tw = 0.5 + 0.5 * Math.sin(g.t * 2.4 + i * 1.7);
    const pop = K.easeOutBack(K.clamp((s.fa - i * 0.06) / 0.4, 0, 1));
    const sh = s.shake[i] > 0 ? Math.sin(s.shake[i] * 60) * 7 * (s.shake[i] / 0.45) : 0;
    const x = x0 + sh, y = y0;
    const hover = s.phase === 'play' && g.pointer.inside && !s.kbd && nearest(s, g.pointer.x, g.pointer.y) === i;
    const focus = s.phase === 'play' && s.kbd && s.focus === i;
    ctx.save();
    ctx.translate(x, y); ctx.scale(pop * (hover ? 1.15 : 1), pop * (hover ? 1.15 : 1));
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, linked ? 38 : 30);
    halo.addColorStop(0, linked ? 'rgba(255,230,120,.65)' : `rgba(190,215,255,${0.3 + 0.2 * tw})`); halo.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, linked ? 38 : 30, 0, K.TAU); ctx.fill();
    ctx.rotate(Math.sin(g.t * 0.8 + i) * 0.12);
    K.star(ctx, 0, 0, 24 + tw * 2, linked ? '#ffd23f' : '#dce9ff', linked ? '#f59f00' : 'rgba(150,180,255,.9)');
    ctx.rotate(-Math.sin(g.t * 0.8 + i) * 0.12);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, K.TAU);
    ctx.fillStyle = linked ? '#fff3b0' : '#27386e'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = linked ? '#f59f00' : '#9fb8ff'; ctx.stroke();
    K.text(ctx, String(i + 1), 0, 1, { size: 18, color: linked ? '#6b4500' : '#fff', weight: 700 });
    ctx.restore();
    if (next) {
      const ph = (g.t * 0.9) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(255,183,3,${(1 - ph) * (s.hint > 0 ? 1 : 0.95)})`; ctx.lineWidth = s.hint > 0 ? 5 : 4;
      ctx.beginPath(); ctx.arc(x0, y0, 22 + ph * (s.hint > 0 ? 26 : 18), 0, K.TAU); ctx.stroke();
      ctx.restore();
      if (s.hint > 0) {
        const bob = Math.sin(g.t * 7) * 5;
        K.text(ctx, '👇', x0, y0 - 46 + bob, { size: 28 });
      }
    }
    if (focus) {
      ctx.save();
      ctx.setLineDash([7, 6]); ctx.lineDashOffset = -g.t * 22;
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x0, y0, 33, 0, K.TAU); ctx.stroke();
      ctx.restore();
    }
  }

  function drawGuide(ctx, s, g) {
    if (s.phase !== 'play' || s.linked < 1 || s.linked >= s.n) return;
    const [ax, ay] = s.fig.pts[s.linked - 1];
    let bx, by;
    if (s.kbd) { [bx, by] = s.fig.pts[s.focus]; }
    else if (g.pointer.inside) { bx = g.pointer.x; by = g.pointer.y; }
    else return;
    ctx.save();
    ctx.setLineDash([6, 9]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.restore();
  }

  function drawDoneArt(ctx, s, g) {
    const f = s.fig, age = s.fa - s.doneAt;
    const pop = K.easeOutBack(K.clamp((age - 0.25) / 0.6, 0, 1));
    if (pop > 0) A.emoji(ctx, f.emoji, s.cx, s.cy, K.clamp(s.span * 0.62, 90, 150), { scale: pop, alpha: 0.92, rotate: Math.sin(g.t * 2) * 0.05 });
  }

  function drawLabel(ctx, s, g) {
    const f = s.fig, age = s.fa - s.doneAt;
    const k = K.easeOutBack(K.clamp((age - 0.4) / 0.5, 0, 1));
    if (k <= 0) return;
    const w = textW(ctx, f.name, 36, 700) + 70;
    ctx.save();
    ctx.translate(400, 76); ctx.scale(k, k);
    K.rr(ctx, -w / 2, -24, w, 48, 24); ctx.fillStyle = 'rgba(20,28,70,.82)'; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = f.color; ctx.stroke();
    K.text(ctx, f.name, 0, 2, { size: 36, color: '#fff', weight: 700 });
    ctx.restore();
  }

  function drawBottom(ctx, s, g) {
    if (s.phase === 'done') {
      const age = s.fa - s.doneAt;
      const k = K.easeOutBack(K.clamp((age - 0.7) / 0.4, 0, 1));
      if (k <= 0) return;
      const fit = fitText(ctx, s.fig.fact, 352, 72, [20, 19, 18], 600);
      ctx.save();
      ctx.globalAlpha = K.clamp(k, 0, 1); ctx.translate(0, (1 - k) * 20);
      K.panel(ctx, 118, 408, 442, 84, { fill: 'rgba(255,255,255,.96)', stroke: s.fig.color, lineWidth: 4, radius: 18 });
      A.emoji(ctx, '💡', 150, 450, 30, { shadow: false });
      const y0 = 450 - (fit.lines.length - 1) * fit.lh / 2;
      fit.lines.forEach((ln, i) => K.text(ctx, ln, 358, y0 + i * fit.lh, { size: fit.size, color: '#26335f', weight: 600 }));
      ctx.restore();
      if (age > 1.1) g.ui.button('next', 574, 420, 118, 66, s.fi >= s.figs.length - 1 ? 'Final ▶' : 'Siguiente ▶', { color: '#34b36b', size: 20, onClick: () => nextFig(s, g) });
      return;
    }
    if (s.msgT > 0 && s.msg) {
      const w = textW(ctx, s.msg, 22, 700) + 44, a = K.clamp(s.msgT / 0.3, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      K.rr(ctx, 118, 410, w, 52, 20); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#8aa4ff'; ctx.stroke();
      K.text(ctx, s.msg, 118 + w / 2, 437, { size: 22, color: '#26335f', weight: 700 });
      ctx.restore();
    } else if (s.phase === 'play') {
      const txt = s.linked === 0 ? 'Toca la estrella 1 y sigue el orden: ¿qué dibujarán?' : `Ahora busca la estrella ${s.linked + 1} · ${s.linked}/${s.n}`;
      K.text(ctx, txt, 410, 452, { size: 22, color: '#fff', stroke: 'rgba(10,15,50,.85)', strokeW: 6, weight: 700 });
    }
  }

  return K.start({
    id: 'constelaciones', title: 'Constelaciones',
    best: { key: 'constelMejor', nameKey: 'constelMejorName' },
    init(g) {
      const s = { all: FIGS, figs: pickFigures(), fi: 0, score: 0, lives: LIVES, errsTotal: 0, done: 0, mood: 'happy', moodT: 0, kbd: false, shoots: [], shootIn: 3 };
      startFig(s, g);
      return s;
    },
    update(s, dt, g) {
      s.fa += dt;
      if (s.msgT > 0) s.msgT -= dt;
      if (s.hint > 0) s.hint -= dt;
      for (let i = 0; i < s.shake.length; i++) if (s.shake[i] > 0) s.shake[i] -= dt;
      if (s.moodT > 0 && s.phase !== 'done') { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
      s.shootIn -= dt;
      if (s.shootIn <= 0) {
        s.shootIn = K.rnd(4, 8);
        s.shoots.push({ x: K.rnd(100, 600), y: K.rnd(70, 180), vx: K.rnd(260, 360), vy: K.rnd(90, 150), age: 0 });
      }
      s.shoots.forEach(p => { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; });
      s.shoots = s.shoots.filter(p => p.age < 1);
    },
    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'done') { if (k === 'Enter' || k === ' ') nextFig(s, g); return; }
      if (s.phase !== 'play') return;
      if (k === 'Tab') { e.preventDefault(); s.kbd = true; tabFocus(s, e.shiftKey ? -1 : 1); g.sound.play('click'); return; }
      const dir = { ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1] }[k];
      if (dir) { if (!s.kbd) { s.kbd = true; s.focus = Math.min(s.linked, s.n - 1); } else moveFocus(s, dir[0], dir[1]); g.sound.play('click'); return; }
      if (k === 'Enter' || k === ' ') { s.kbd = true; tryLink(s, g, s.focus); }
    },
    onPointer(type, x, y, s, g) {
      if (type === 'move') { if (s.kbd && Math.hypot(x - (s.px || x), y - (s.py || y)) > 6) s.kbd = false; s.px = x; s.py = y; return; }
      if (type !== 'down') return;
      s.kbd = false; s.px = x; s.py = y;
      if (s.phase !== 'play') return;
      const i = nearest(s, x, y);
      if (i >= 0) { s.focus = i; tryLink(s, g, i); }
    },
    render(ctx, s, g) {
      A.bg(ctx, 'night', g.t);
      dust.forEach(d => {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(g.t * d.sp + d.ph));
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, K.TAU); ctx.fill();
      });
      s.shoots.forEach(p => {
        const a = 1 - p.age, len = 0.22;
        const gr = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * len, p.y - p.vy * len);
        gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len); ctx.stroke();
      });
      const f = s.fig;
      if (s.phase === 'done') { drawSilhouette(ctx, s); drawDoneArt(ctx, s, g); }
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      s.segs.forEach(sg => segLine(ctx, f, sg, s.fa, true));
      ctx.shadowBlur = 0;
      s.segs.forEach(sg => segLine(ctx, f, sg, s.fa, false));
      ctx.restore();
      drawGuide(ctx, s, g);
      for (let i = 0; i < s.n; i++) drawStarPoint(ctx, s, g, i);
      if (s.phase === 'done') drawLabel(ctx, s, g);
      drawBottom(ctx, s, g);
      const mood = s.phase === 'done' ? 'cheer' : s.mood;
      A.mascot(ctx, 'panda', 62, 432, 34, { mood, t: g.t, wave: s.phase === 'done' });
      g.ui.hud({ score: s.score, level: `Figura ${s.fi + 1}/${s.figs.length} · ${TIER_NAME[f.tier]}`, lives: s.lives, maxLives: LIVES, best: g.bestValue || undefined });
    }
  });
};
