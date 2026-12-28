// ¿Qué sigue? · patrones y secuencias para 4–10 años. Descubre qué va en el hueco «?».
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TAU = K.TAU;
  const ROUNDS = 10, LIVES = 3;
  const THEMES = ['candy', 'sky', 'sunset', 'forest'];
  const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#fb923c'];
  const NUM_COLORS = ['#3b82f6', '#22c55e', '#a855f7', '#fb923c', '#ef4444'];
  const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];
  const SETS = [
    ['🍎', '🍌', '🍇', '🍓', '🍊', '🍉'],
    ['🐶', '🐱', '🐸', '🐥', '🐷', '🐮'],
    ['🚗', '🚌', '🚲', '✈️', '🚀', '⛵'],
    ['🌞', '🌙', '⭐', '🌈', '🌸', '🍀'],
    ['🍪', '🍩', '🍦', '🍰', '🍭', '🧁'],
    ['⚽', '🏀', '🎾', '🥁', '🧸', '🎈']
  ];
  const OPT_TINT = [['#fff0f4', '#ffd6e2'], ['#eef6ff', '#cfe4ff'], ['#effcf3', '#cdf3d8'], ['#fff9de', '#ffeeaa']];
  const OPT_EDGE = ['#ff6b8b', '#4d9dff', '#34c26b', '#ffb703'];
  const COUNT_POS = {
    1: [[0, 0]],
    2: [[-0.22, 0], [0.22, 0]],
    3: [[0, -0.2], [-0.24, 0.2], [0.24, 0.2]],
    4: [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]],
    5: [[-0.27, -0.25], [0.27, -0.25], [0, 0], [-0.27, 0.25], [0.27, 0.25]],
    6: [[-0.27, -0.2], [0, -0.2], [0.27, -0.2], [-0.27, 0.2], [0, 0.2], [0.27, 0.2]]
  };
  const DESC = {
    AB: 'Van de dos en dos: uno, otro, uno, otro.',
    AAB: 'Dos iguales y uno distinto, una y otra vez.',
    ABB: 'Uno y luego dos iguales, una y otra vez.',
    ABC: 'Van de tres en tres, siempre en el mismo orden.',
    AABB: 'Van de dos en dos: dos iguales y luego otros dos.',
    ABBC: 'El mismo grupo de cuatro se repite.',
    ABAC: 'El mismo grupo de cuatro se repite.',
    ABCD: 'Van de cuatro en cuatro, siempre en el mismo orden.'
  };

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
    else if (it.k === 'n') {
      const w = S * 0.66;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
      K.rr(ctx, cx - w / 2, cy - w / 2, w, w, w * 0.28);
      const gr = ctx.createLinearGradient(0, cy - w / 2, 0, cy + w / 2);
      gr.addColorStop(0, K.shade(it.c, 0.35)); gr.addColorStop(1, it.c);
      ctx.fillStyle = gr; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.lineWidth = 4; ctx.strokeStyle = K.shade(it.c, -0.3); ctx.stroke();
      ctx.restore();
      K.text(ctx, String(it.v), cx, cy + 2, { size: S * (it.v >= 10 ? 0.36 : 0.46), weight: 700, color: '#fff', stroke: K.shade(it.c, -0.4), strokeW: 5 });
    } else {
      const size = it.n === 1 ? S * 0.5 : it.n > 4 ? S * 0.3 : S * 0.34;
      COUNT_POS[it.n].forEach(([px, py]) => emo(ctx, it.v, cx + px * S, cy + py * S + S * 0.02, size));
    }
  }

  function card(ctx, x, y, w, h, o = {}) {
    ctx.save();
    ctx.shadowColor = 'rgba(40,20,90,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 7;
    K.rr(ctx, x, y, w, h, o.radius || Math.min(w, h) * 0.2);
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, o.top || '#ffffff'); gr.addColorStop(1, o.bottom || '#efeaff');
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

  // ---------- patrones ----------
  const keyOf = it => `${it.k}|${it.v}|${it.c || ''}|${it.z || ''}|${it.n || ''}`;

  function buildOptions(answer, plausible, extras, count) {
    const seen = new Set([keyOf(answer)]), opts = [answer];
    for (const c of [...plausible, ...K.shuffle(extras)]) {
      if (opts.length >= count) break;
      const key = keyOf(c);
      if (!seen.has(key)) { seen.add(key); opts.push(c); }
    }
    const options = K.shuffle(opts);
    return { options, correct: options.indexOf(answer) };
  }

  function themePool(kind) {
    if (kind === 'emoji') return K.shuffle(K.pick(SETS)).map(v => ({ k: 'e', v }));
    if (kind === 'color') return K.shuffle(COLORS).map(c => ({ k: 's', v: 'circle', c }));
    const mono = Math.random() < 0.5, c0 = K.pick(COLORS), cols = K.shuffle(COLORS);
    return K.shuffle(SHAPES).map((v, i) => ({ k: 's', v, c: mono ? c0 : cols[i] }));
  }

  function repeating(pat, kind, vis) {
    const pool = themePool(kind), nUnits = new Set(pat).size, units = pool.slice(0, nUnits), items = [];
    for (let i = 0; i <= vis; i++) items.push(units[pat.charCodeAt(i % pat.length) - 65]);
    const answer = items[vis];
    return { items, answer, plausible: K.shuffle(units.filter(u => u !== answer)), extras: pool.slice(nUnits), desc: DESC[pat] };
  }

  function numbers(start, step, vis, doubling) {
    const color = K.pick(NUM_COLORS), mk = v => ({ k: 'n', v, c: color });
    const vals = Array.from({ length: vis + 1 }, (_, i) => doubling ? start * Math.pow(2, i) : start + step * i);
    const ans = vals[vis], prev = vals[vis - 1];
    const near = doubling ? [prev + (prev - vals[vis - 2]), ans + 2, ans - 2, ans + 4] : [ans + 1, ans - 1, ans + Math.abs(step), ans - Math.abs(step), ans + 2];
    const far = [ans + 3, ans - 3, ans + 5, ans + 10, ans - 5];
    let desc;
    if (doubling) desc = 'Cada número es el doble del anterior.';
    else if (step === 1) desc = 'Cada número es uno más que el anterior.';
    else if (step === -1) desc = 'Cada número es uno menos que el anterior.';
    else if (step === 5 || step === 10) desc = `Contamos de ${step} en ${step}.`;
    else desc = step > 0 ? `Sumamos ${step} cada vez.` : `Restamos ${-step} cada vez.`;
    return { items: vals.map(mk), answer: mk(ans), plausible: near.filter(v => v >= 0).map(mk), extras: far.filter(v => v >= 0).map(mk), desc };
  }

  function growth(mode) {
    const emo = K.pick(K.pick(SETS));
    if (mode === 'count') {
      const down = Math.random() < 0.5, counts = down ? [5, 4, 3, 2] : [1, 2, 3, 4];
      const mk = n => ({ k: 'c', v: emo, n });
      const ans = counts[3];
      return { items: counts.map(mk), answer: mk(ans), plausible: [mk(ans + (down ? 1 : -1)), mk(ans + (down ? -1 : 1))], extras: [mk(down ? 4 : 2), mk(down ? 6 : 6)], desc: down ? 'Cada vez hay uno menos.' : 'Cada vez hay uno más.' };
    }
    const lv = [0.4, 0.58, 0.76, 0.94], seq = mode === 'size' ? lv : lv.slice().reverse();
    const items = seq.map(z => ({ k: 'e', v: emo, z }));
    return { items, answer: items[3], plausible: items.slice(0, 3), extras: [], desc: mode === 'size' ? 'Cada uno es más grande que el anterior.' : 'Cada uno es más pequeño que el anterior.' };
  }

  const TIERS = [
    () => repeating('AB', 'emoji', 3),
    () => repeating('AB', K.pick(['emoji', 'color']), 4),
    () => repeating(K.pick(['AAB', 'ABB']), 'emoji', 5),
    () => repeating(K.pick(['AAB', 'ABB', 'AB']), K.pick(['color', 'shape']), 5),
    () => repeating('ABC', K.pick(['emoji', 'shape']), 5),
    () => repeating(K.pick(['AABB', 'ABC']), K.pick(['color', 'shape']), 6),
    () => growth(K.pick(['size', 'count', 'shrink'])),
    () => K.pick([() => numbers(1, 1, 4), () => numbers(2, 2, 4), () => numbers(5, 5, 3)])(),
    () => repeating(K.pick(['ABBC', 'ABAC', 'ABCD']), K.pick(['emoji', 'shape']), 6),
    () => K.pick([() => numbers(10, -2, 4), () => numbers(1, 0, 4, true), () => numbers(3, 3, 4), () => numbers(20, -5, 3)])()
  ];

  function makeRound(r) {
    const p = TIERS[r - 1](), { options, correct } = buildOptions(p.answer, p.plausible, p.extras, r <= 3 ? 3 : 4);
    return { items: p.items, vis: p.items.length - 1, options, correct, desc: p.desc };
  }

  // ---------- disposición ----------
  function rowLayout(n) {
    const gap = n > 6 ? 8 : 12, size = Math.min(130, Math.floor((760 - gap * (n - 1)) / n)), total = size * n + gap * (n - 1);
    return { size, gap, total, x0: (800 - total) / 2, cy: 186 };
  }
  function slotRect(L, i) { return { x: L.x0 + i * (L.size + L.gap), y: L.cy - L.size / 2, w: L.size, h: L.size }; }
  function optLayout(count) {
    const size = count === 3 ? 122 : 110, gap = count === 3 ? 32 : 22, total = size * count + gap * (count - 1), x0 = (800 - total) / 2 + 30;
    return Array.from({ length: count }, (_, i) => ({ x: x0 + i * (size + gap), y: 288, w: size, h: size }));
  }
  const pop = (t, delay) => K.easeOutBack(K.clamp((t - delay) / 0.4, 0, 1));
  const introDur = c => c.items.length * 0.09 + 0.2 + c.options.length * 0.08 + 0.3;

  function promptFor(s) {
    if (s.round === 1) return '¿Qué va en el hueco? Toca la respuesta o pulsa 1, 2 o 3.';
    const first = s.cur.items[0];
    return first.k === 'n' ? '¿Qué número va en el hueco?' : '¿Qué va en el hueco? Fíjate en lo que se repite.';
  }

  function newRound(s, r) {
    s.round = r; s.cur = makeRound(r);
    s.dead = new Set(); s.cursor = -1; s.chosen = -1; s.fillT = 0; s.wave = -1; s.idle = 0; s.slipped = false;
    s.introT = r === 1 ? 99 : 0; s.phase = r === 1 ? 'ask' : 'in'; s.pt = 0;
    s.mood = 'happy'; s.moodT = 0; s.msg = promptFor(s);
  }

  function setMood(s, mood, dur) { s.mood = mood; s.moodT = dur; }

  function choose(s, g, i) {
    if (s.phase !== 'ask' || i < 0 || i >= s.cur.options.length || s.dead.has(i)) return;
    s.idle = 0;
    if (i === s.cur.correct) {
      const first = !s.slipped;
      s.chosen = i; s.phase = 'fill'; s.fillT = 0; s.solved++;
      if (first) s.perfect++;
      s.score += first ? 10 : 5;
      setMood(s, 'cheer', 3);
      s.msg = K.pick(['¡Muy bien!', '¡Genial!', '¡Exacto!', '¡Bravo!']) + ' ' + s.cur.desc;
      g.sound.play('good'); g.say(s.msg);
      return;
    }
    const r = optLayout(s.cur.options.length)[i];
    s.dead.add(i); s.lives--; s.slipped = true; s.wave = 0;
    g.sound.play('bad'); g.fx.shake(4, 0.2);
    g.fx.float(r.x + r.w / 2, r.y + 20, '¡Casi!', '#ffd9b0', 30);
    if (s.lives <= 0) {
      s.lost = true; s.chosen = s.cur.correct; s.phase = 'fill'; s.fillT = 0;
      setMood(s, 'sad', 4); s.msg = '¡Casi! Esta era la respuesta. ¡Inténtalo otra vez!';
    } else {
      setMood(s, 'sad', 1.5); s.msg = '¡Casi! Mira otra vez.';
      if (s.cursor === i) s.cursor = -1;
    }
    g.say(s.msg);
  }

  function moveCursor(s, dir) {
    const n = s.cur.options.length;
    s.kbd = true;
    let i = s.cursor < 0 ? (dir > 0 ? -1 : n) : s.cursor;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (!s.dead.has(i)) { s.cursor = i; return; }
    }
  }

  function finishGame(s, g) {
    const lost = s.lost, stars = lost ? (s.solved >= 6 ? 1 : 0) : s.lives >= 3 ? 3 : s.lives === 2 ? 2 : 1;
    g.finish({
      title: lost ? '¡Casi lo tienes!' : stars === 3 ? '¡Gran detective!' : '¡Lo has logrado!',
      subtitle: lost ? `Has resuelto ${s.solved} de ${ROUNDS} patrones. ¡Otra vez saldrá mejor!` : `Has descubierto los ${ROUNDS} patrones.`,
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['A la primera', `${s.perfect} de ${ROUNDS}`]], win: stars > 0
    });
  }

  return K.start({
    id: 'que-sigue', title: '¿Qué sigue?', typing: false,
    best: { key: 'queSigueHigh', nameKey: 'queSigueHighName' },
    init() {
      const s = { round: 1, lives: LIVES, solved: 0, perfect: 0, score: 0, lost: false, kbd: false, cur: null };
      newRound(s, 1);
      return s;
    },
    update(s, dt, g) {
      s.introT = Math.min(99, s.introT + dt);
      if (s.moodT > 0) {
        s.moodT -= dt;
        if (s.moodT <= 0) { s.mood = 'happy'; if (s.phase === 'ask') s.msg = promptFor(s); }
      }
      if (s.wave >= 0) { s.wave += dt; if (s.wave > 1.8) s.wave = -1; }
      if (s.phase === 'in') {
        if (s.introT >= introDur(s.cur)) s.phase = 'ask';
      } else if (s.phase === 'ask') {
        s.idle += dt;
        if (s.idle > 9) { s.idle = 0; s.wave = 0; s.msg = 'Fíjate bien en lo que se repite.'; setMood(s, 'wow', 2.5); }
      } else if (s.phase === 'fill') {
        s.fillT = Math.min(1, s.fillT + dt / 0.6);
        if (s.fillT >= 1) {
          s.phase = 'cele'; s.pt = 0;
          const L = rowLayout(s.cur.items.length), h = slotRect(L, s.cur.vis);
          g.fx.burst(h.x + h.w / 2, h.y + h.h / 2, { count: 26 });
          if (!s.lost) { g.fx.confetti({ count: 40 }); g.sound.play('great'); }
        }
      } else if (s.phase === 'cele') {
        s.pt += dt;
        if (s.pt > 2.4) {
          if (s.lost || s.round >= ROUNDS) finishGame(s, g);
          else newRound(s, s.round + 1);
        }
      }
    },
    onKey(e, s, g) {
      if (s.phase !== 'ask') return;
      const k = e.key;
      if (/^[1-9]$/.test(k)) { choose(s, g, Number(k) - 1); return; }
      if (k === 'ArrowLeft' || k === 'ArrowUp') moveCursor(s, -1);
      else if (k === 'ArrowRight' || k === 'ArrowDown') moveCursor(s, 1);
      else if (k === 'Enter' || k === ' ') {
        if (s.cursor < 0) moveCursor(s, 1); else choose(s, g, s.cursor);
      }
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down' || s.phase !== 'ask') return;
      const idx = optLayout(s.cur.options.length).findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
      if (idx >= 0) { s.kbd = false; choose(s, g, idx); }
    },
    render(ctx, s, g) {
      const c = s.cur, vis = c.vis, L = rowLayout(c.items.length), opts = optLayout(c.options.length);
      A.bg(ctx, THEMES[Math.floor((s.round - 1) / 3) % THEMES.length], g.t);
      for (let i = 0; i < 9; i++) {
        const a = 0.35 + 0.35 * Math.sin(g.t * 2 + i * 1.7);
        K.star(ctx, 40 + (i * 97) % 720, 70 + (i * 53) % 190, 5 + (i % 3) * 3, `rgba(255,255,255,${a})`);
      }
      // título
      ctx.save();
      K.rr(ctx, 292, 58, 216, 44, 22);
      const tg = ctx.createLinearGradient(0, 58, 0, 102); tg.addColorStop(0, '#9a78ff'); tg.addColorStop(1, '#6a44e0');
      ctx.shadowColor = 'rgba(40,20,90,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
      ctx.fillStyle = tg; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.restore();
      K.text(ctx, '¿Qué sigue?', 400, 81, { size: 28, weight: 700, color: '#fff', stroke: 'rgba(60,30,140,.6)', strokeW: 4 });

      // fila de patrón
      K.panel(ctx, L.x0 - 18, L.cy - L.size / 2 - 16, L.total + 36, L.size + 32, { fill: 'rgba(255,255,255,.42)', stroke: 'rgba(255,255,255,.85)', radius: 30 });
      const filled = s.phase === 'cele';
      c.items.forEach((it, i) => {
        const r = slotRect(L, i), p = pop(s.introT, i * 0.09);
        if (p <= 0) return;
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        if (i < vis || filled) {
          const wp = s.wave - i * 0.12, bump = wp > 0 && wp < 0.5 ? Math.sin(wp / 0.5 * Math.PI) : 0;
          const last = i === vis, settle = last ? 1 + 0.22 * (1 - K.easeOutCubic(K.clamp(s.pt / 0.45, 0, 1))) : 1;
          ctx.save(); ctx.translate(cx, cy - bump * 8); ctx.scale(p * (1 + 0.14 * bump) * settle, p * (1 + 0.14 * bump) * settle);
          card(ctx, -r.w / 2, -r.h / 2, r.w, r.h, { edge: last ? (s.lost ? '#ff9f43' : '#34c26b') : bump > 0 ? '#ffb703' : '#a999ff' });
          drawItem(ctx, it, 0, 0, r.w);
          ctx.restore();
        } else {
          const glow = s.phase === 'fill' ? 1 : 0.5 + 0.5 * Math.sin(g.t * 4);
          ctx.save(); ctx.translate(cx, cy); ctx.scale(p, p);
          ctx.shadowColor = `rgba(112,72,232,${0.25 + 0.4 * glow})`; ctx.shadowBlur = 24;
          K.rr(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.w * 0.2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.setLineDash([12, 9]); ctx.lineDashOffset = -g.t * 24; ctx.lineWidth = 5; ctx.strokeStyle = '#7048e8'; ctx.stroke(); ctx.setLineDash([]);
          K.text(ctx, '?', 0, 4, { size: r.w * 0.6 * (1 + 0.06 * Math.sin(g.t * 4)), weight: 700, color: '#7048e8', stroke: '#fff', strokeW: 8 });
          ctx.restore();
        }
      });

      // opciones
      c.options.forEach((it, i) => {
        const r = opts[i], p = pop(s.introT, c.items.length * 0.09 + 0.2 + i * 0.08);
        if (p <= 0) return;
        const hidden = (s.phase === 'fill' || s.phase === 'cele') && i === s.chosen;
        const dead = s.dead.has(i), dimmed = (s.phase === 'fill' || s.phase === 'cele') && !hidden;
        const hover = s.phase === 'ask' && !dead && g.pointer.inside && g.pointer.x >= r.x && g.pointer.x <= r.x + r.w && g.pointer.y >= r.y && g.pointer.y <= r.y + r.h;
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
        ctx.save(); ctx.translate(cx, cy - (hover ? 5 : 0)); ctx.scale(p * (hover ? 1.05 : 1), p * (hover ? 1.05 : 1));
        if (hidden) {
          ctx.setLineDash([10, 8]); K.rr(ctx, -r.w / 2, -r.h / 2, r.w, r.h, r.w * 0.2); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke(); ctx.setLineDash([]);
        } else {
          ctx.globalAlpha = dead ? 0.38 : dimmed ? 0.6 : 1;
          card(ctx, -r.w / 2, -r.h / 2, r.w, r.h, { top: OPT_TINT[i % 4][0], bottom: OPT_TINT[i % 4][1], edge: OPT_EDGE[i % 4], lineWidth: 6 });
          drawItem(ctx, it, 0, 0, r.w);
          ctx.beginPath(); ctx.arc(-r.w / 2 + 20, -r.h / 2 + 20, 15, 0, TAU); ctx.fillStyle = '#4c32b8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
          K.text(ctx, String(i + 1), -r.w / 2 + 20, -r.h / 2 + 21, { size: 19, weight: 700 });
          if (s.kbd && s.cursor === i && s.phase === 'ask') {
            const pulse = 0.5 + 0.5 * Math.sin(g.t * 8);
            K.rr(ctx, -r.w / 2 - 8, -r.h / 2 - 8, r.w + 16, r.h + 16, r.w * 0.22);
            ctx.lineWidth = 5; ctx.strokeStyle = `rgba(76,50,184,${0.6 + 0.4 * pulse})`; ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
          }
          if (dead) K.text(ctx, '✖', 0, 0, { size: 44, color: '#fff', stroke: '#6b5a99', strokeW: 6 });
        }
        ctx.restore();
      });

      // objeto que vuela al hueco
      if (s.phase === 'fill') {
        const o = opts[s.chosen], h = slotRect(L, vis), p = K.easeOutCubic(s.fillT);
        const x = K.lerp(o.x + o.w / 2, h.x + h.w / 2, p), y = K.lerp(o.y + o.h / 2, h.y + h.h / 2, p) - Math.sin(Math.PI * p) * 50;
        const size = K.lerp(o.w, h.w, p);
        ctx.save(); ctx.translate(x, y); ctx.scale(size / h.w, size / h.w);
        card(ctx, -h.w / 2, -h.h / 2, h.w, h.h, { edge: s.lost ? '#ff9f43' : '#34c26b', lineWidth: 6 });
        drawItem(ctx, c.options[s.chosen], 0, 0, h.w);
        ctx.restore();
      }

      // mascota y mensaje
      A.mascot(ctx, 'buho', 62, 440, 28, { mood: s.mood, t: g.t, wave: s.mood === 'cheer', look: 0.8 });
      bubble(ctx, 120, 418, 650, 60, s.msg, s.mood === 'sad' ? '#ff9f43' : '#7048e8');
      g.ui.hud({ score: s.score, level: `Ronda ${s.round}/${ROUNDS}`, lives: s.lives, maxLives: LIVES, best: g.bestValue || undefined });
    }
  });
};
