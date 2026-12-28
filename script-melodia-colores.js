// Repite la melodía · juego de memoria tipo «Simón dice» con animales y notas (4–10 años).
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TAU = K.TAU;
  const ROUNDS = 15, CHANCES = 2, LEAD = 0.9, LIT = 0.45;
  const PADS = [
    { name: 'Rana', emoji: '🐸', color: '#2fbf71', note: 'do' },
    { name: 'Perro', emoji: '🐶', color: '#ff5a5f', note: 'mi' },
    { name: 'Pollito', emoji: '🐥', color: '#ffc233', note: 'sol' },
    { name: 'Delfín', emoji: '🐬', color: '#3d8bff', note: 'do2' },
    { name: 'Cerdito', emoji: '🐷', color: '#ff6fb5', note: 're' },
    { name: 'Gato', emoji: '🐱', color: '#9b5de5', note: 'la' }
  ];
  const KEYMAP = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, q: 0, w: 1, e: 2, r: 3, t: 4, y: 5 };
  const L4 = [0, 1, 2, 3].map(i => ({ x: 300 + (i % 2) * 246, y: 70 + Math.floor(i / 2) * 214, w: 232, h: 200 }));
  const L6 = [0, 1, 2, 3, 4, 5].map(i => ({ x: 300 + (i % 3) * 164, y: 70 + Math.floor(i / 3) * 214, w: 150, h: 200 }));

  // ---------- dibujo ----------
  // El color de relleno heredado apaga los emoji: se fija opaco antes de dibujarlos.
  function emo(ctx, ch, x, y, size) {
    ctx.save(); ctx.fillStyle = '#000';
    A.emoji(ctx, ch, x, y, size);
    ctx.restore();
  }

  function drawPad(ctx, P, key, r, sc, lit, o) {
    const cx = r.x + r.w / 2 + (o.dx || 0), cy = r.y + r.h / 2, w = r.w, h = r.h, m = Math.min(w, h);
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    ctx.shadowColor = lit > 0 ? P.color : 'rgba(0,0,0,.4)'; ctx.shadowBlur = 14 + 46 * lit; ctx.shadowOffsetY = lit > 0 ? 0 : 8;
    K.rr(ctx, -w / 2, -h / 2, w, h, 30);
    const gr = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    gr.addColorStop(0, K.shade(P.color, 0.18 + 0.4 * lit)); gr.addColorStop(1, K.shade(P.color, -0.18 + 0.12 * lit));
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 7; ctx.strokeStyle = lit > 0.2 ? '#fff' : K.shade(P.color, -0.38); ctx.stroke();
    // brillo superior
    ctx.save();
    K.rr(ctx, -w / 2 + 12, -h / 2 + 10, w - 24, h * 0.3, 20); ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.3 * lit})`; ctx.fill();
    ctx.restore();
    // disco con el animal
    const jump = -10 * Math.sin(Math.min(1, lit) * Math.PI / 2) * 1, dr = m * 0.28;
    ctx.beginPath(); ctx.arc(0, -h * 0.05 + jump, dr, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = K.shade(P.color, -0.25); ctx.stroke();
    emo(ctx, P.emoji, 0, -h * 0.05 + jump + dr * 0.06, dr * 1.45 * (1 + 0.14 * lit));
    K.text(ctx, P.name, 0, h / 2 - 28, { size: 22, weight: 700, color: '#fff', stroke: K.shade(P.color, -0.45), strokeW: 6 });
    // insignia de tecla
    ctx.beginPath(); ctx.arc(-w / 2 + 24, -h / 2 + 24, 16, 0, TAU); ctx.fillStyle = '#2b2160'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    K.text(ctx, String(key + 1), -w / 2 + 24, -h / 2 + 25, { size: 20, weight: 700 });
    if (o.cursor) {
      const pl = 0.5 + 0.5 * Math.sin(o.t * 8);
      K.rr(ctx, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 36);
      ctx.lineWidth = 6; ctx.strokeStyle = `rgba(255,255,255,${0.6 + 0.4 * pl})`; ctx.setLineDash([14, 9]); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function speech(ctx, x, y, w, h, str, edge, tailX) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(tailX - 14, y + h - 3); ctx.lineTo(tailX + 4, y + h + 34); ctx.lineTo(tailX + 18, y + h - 3); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    K.panel(ctx, x, y, w, h, { fill: '#fff', stroke: edge, lineWidth: 4, radius: 22 });
    const size = 22, lh = 26, lines = K.wrap(ctx, str, w - 28, { size });
    lines.forEach((ln, i) => K.text(ctx, ln, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh + 1, { size, color: '#2b3a67' }));
  }

  // ---------- diseño ----------
  function padRect(s, i) {
    if (s.nPads === 4) return L4[i];
    if (s.layT >= 1 || i >= 4) return L6[i];
    const e = K.easeOutCubic(s.layT), a = L4[i], b = L6[i];
    return { x: K.lerp(a.x, b.x, e), y: K.lerp(a.y, b.y, e), w: K.lerp(a.w, b.w, e), h: K.lerp(a.h, b.h, e) };
  }
  const padScale = (s, i) => (s.nPads === 6 && i >= 4 ? K.easeOutBack(K.clamp((s.layT - 0.35) / 0.65, 0, 1)) : 1);
  const period = s => K.clamp(0.8 - 0.03 * s.seq.length, 0.42, 0.8);

  function nextStep(s) {
    const n = s.nPads, last = s.seq.length;
    for (let k = 0; k < 20; k++) {
      const i = K.rint(0, n - 1);
      if (!(last >= 2 && s.seq[last - 1] === i && s.seq[last - 2] === i)) return i;
    }
    return K.rint(0, n - 1);
  }

  function beginRound(s) {
    s.chances = CHANCES; s.pos = 0; s.shown = 0; s.dots = []; s.cursor = -1;
    s.phase = 'intro'; s.pt = 0; s.mood = 'happy'; s.moodT = 0;
    if (s.round === 1) { s.seq = [nextStep(s)]; s.seq.push(nextStep(s)); s.introDur = 1.2; s.msg = '¡Escucha la melodía y repítela!'; return; }
    if (s.round === 6) {
      s.nPads = 6; s.layT = 0; s.seq.push(K.pick([4, 5])); s.introDur = 2.2; s.msg = '¡Llegan 2 amigos nuevos!'; s.mood = 'cheer'; s.moodT = 2;
    } else { s.seq.push(nextStep(s)); s.introDur = 1.0; s.msg = `Ronda ${s.round}: una nota más. ¡Escucha!`; }
  }

  function light(s, g, i) {
    const r = padRect(s, i), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    s.lit[i] = LIT;
    g.sound.note(PADS[i].note);
    g.fx.burst(cx, cy, { count: 10 });
    g.fx.float(cx + K.rnd(-20, 20), r.y + 36, '♪', '#ffffff', 34);
  }

  function startShow(s) {
    s.phase = 'show'; s.pt = 0; s.shown = 0; s.mood = 'happy'; s.msg = '¡Mira y escucha la melodía!';
  }

  function press(s, g, i) {
    if (s.phase !== 'turn' || i < 0 || i >= s.nPads) return;
    if (i === s.seq[s.pos]) {
      light(s, g, i); s.dots[s.pos] = i; s.pos++;
      if (s.pos >= s.seq.length) {
        s.phase = 'win'; s.pt = 0; s.done++; s.maxLen = Math.max(s.maxLen, s.seq.length);
        s.mood = 'cheer'; s.moodT = 3;
        s.msg = K.pick(['¡Muy bien!', '¡Perfecto!', '¡Genial!']) + ' ' + (s.done >= ROUNDS ? '¡Has llegado al final!' : '¡Ahora una nota más!');
        g.after(0.35, () => g.sound.play('good'));
        g.fx.confetti({ count: 34 });
        g.say(s.msg);
      }
      return;
    }
    const r = padRect(s, i);
    s.chances--; s.wrongPad = i; s.wrongT = 0.45;
    g.sound.play('bad'); g.fx.shake(5, 0.25);
    g.fx.float(r.x + r.w / 2, r.y + r.h / 2, '¡Casi!', '#ffd9b0', 34);
    s.mood = 'sad'; s.moodT = 3;
    if (s.chances <= 0) { s.phase = 'lose'; s.pt = 0; s.msg = '¡Casi! Esta vez no ha salido.'; }
    else { s.phase = 'oops'; s.pt = 0; s.msg = '¡Casi! Escucha otra vez.'; }
    g.say(s.msg);
  }

  function moveCursor(s, dx, dy) {
    const n = s.nPads, cols = n === 4 ? 2 : 3, rows = n / cols;
    s.kbd = true;
    if (s.cursor < 0) { s.cursor = 0; return; }
    let c = s.cursor % cols, r = Math.floor(s.cursor / cols);
    if (dx) c = (c + dx + cols) % cols; else r = (r + dy + rows) % rows;
    s.cursor = r * cols + c;
  }

  function finishGame(s, g) {
    const d = s.done, stars = d >= 10 ? 3 : d >= 7 ? 2 : d >= 4 ? 1 : 0;
    g.finish({
      title: d >= ROUNDS ? '¡Gran músico!' : stars >= 2 ? '¡Qué buen oído!' : stars === 1 ? '¡Buen trabajo!' : '¡Casi lo tienes!',
      subtitle: d >= ROUNDS ? 'Has repetido las 15 melodías sin parar.' : d > 0 ? `Has repetido ${d} melodías seguidas. ¡Otra vez saldrá mejor!` : 'La próxima vez la repetirás. ¡Otra vez!',
      stars, score: d, scoreLabel: 'Rondas', stats: [['Melodía más larga', `${s.maxLen} notas`]], win: stars > 0
    });
  }

  return K.start({
    id: 'melodia-colores', title: 'Repite la melodía', typing: false,
    best: { key: 'melodiaColoresHigh', nameKey: 'melodiaColoresHighName' },
    init() {
      const s = { round: 1, done: 0, maxLen: 0, seq: [], nPads: 4, layT: 1, lit: [0, 0, 0, 0, 0, 0], wrongPad: -1, wrongT: 0, kbd: false, cursor: -1, dots: [], chances: CHANCES };
      beginRound(s);
      return s;
    },
    update(s, dt, g) {
      for (let i = 0; i < 6; i++) if (s.lit[i] > 0) s.lit[i] = Math.max(0, s.lit[i] - dt);
      if (s.wrongT > 0) s.wrongT -= dt;
      if (s.layT < 1) s.layT = Math.min(1, s.layT + dt / 1.0);
      if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
      s.pt += dt;
      if (s.phase === 'intro') {
        if (s.pt >= s.introDur) startShow(s);
      } else if (s.phase === 'show') {
        const per = period(s), n = s.seq.length;
        while (s.shown < n && s.pt >= LEAD + s.shown * per) { light(s, g, s.seq[s.shown]); s.shown++; }
        if (s.shown >= n && s.pt >= LEAD + n * per + 0.3) { s.phase = 'turn'; s.pt = 0; s.pos = 0; s.dots = []; s.msg = '¡Tu turno! Repite la melodía.'; }
      } else if (s.phase === 'win') {
        if (s.pt > 1.8) {
          if (s.done >= ROUNDS) finishGame(s, g);
          else { s.round++; beginRound(s); }
        }
      } else if (s.phase === 'oops') {
        if (s.pt > 1.8) { s.pos = 0; s.dots = []; startShow(s); s.msg = '¡Escucha otra vez!'; }
      } else if (s.phase === 'lose') {
        if (s.pt > 2.2) finishGame(s, g);
      }
    },
    onKey(e, s, g) {
      if (s.phase !== 'turn') return;
      const k = String(e.key).toLowerCase();
      if (KEYMAP[k] !== undefined) { s.kbd = false; press(s, g, KEYMAP[k]); return; }
      if (k === 'arrowleft') moveCursor(s, -1, 0);
      else if (k === 'arrowright') moveCursor(s, 1, 0);
      else if (k === 'arrowup') moveCursor(s, 0, -1);
      else if (k === 'arrowdown') moveCursor(s, 0, 1);
      else if (k === 'enter' || k === ' ') {
        if (s.cursor < 0) moveCursor(s, 1, 0); else press(s, g, s.cursor);
      }
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down' || s.phase !== 'turn') return;
      for (let i = 0; i < s.nPads; i++) {
        const r = padRect(s, i);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { s.kbd = false; press(s, g, i); return; }
      }
    },
    render(ctx, s, g) {
      A.bg(ctx, 'night', g.t);
      const turn = s.phase === 'turn', anyLit = s.lit.some(v => v > 0);

      // escenario de la mascota
      ctx.save();
      const spot = ctx.createRadialGradient(150, 300, 10, 150, 300, 150);
      spot.addColorStop(0, 'rgba(255,240,170,.38)'); spot.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = spot; ctx.fillRect(0, 150, 300, 300);
      ctx.beginPath(); ctx.ellipse(150, 396, 112, 20, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.stroke();
      ctx.restore();
      const bob = anyLit ? Math.sin(g.t * 14) * 3 : 0;
      A.mascot(ctx, 'oso', 150, 286 + bob, 62, { mood: anyLit ? 'wow' : s.mood, t: g.t, wave: s.mood === 'cheer', look: turn ? 0.9 : 0.6 });
      speech(ctx, 16, 70, 268, 96, s.msg, s.mood === 'sad' ? '#ff9f43' : '#7048e8', 130);
      if (turn) emo(ctx, '👉', 272 + Math.sin(g.t * 6) * 5, 300, 34);
      else if (s.phase === 'show') emo(ctx, '🎵', 270, 250 + Math.sin(g.t * 5) * 6, 30);

      // marcador de notas
      const n = s.seq.length;
      K.panel(ctx, 16, 420, 268, 64, { fill: 'rgba(255,255,255,.14)', stroke: 'rgba(255,255,255,.4)', radius: 20 });
      K.text(ctx, `Melodía de ${n} notas`, 150, 436, { size: 18, weight: 700, color: '#fff' });
      const sp = Math.min(24, 236 / Math.max(n, 1)), x0 = 150 - sp * (n - 1) / 2;
      for (let i = 0; i < n; i++) {
        const filled = s.phase === 'show' ? i < s.shown : turn || s.phase === 'win' ? i < s.pos || s.phase === 'win' : false;
        ctx.beginPath(); ctx.arc(x0 + i * sp, 462, 6.5, 0, TAU);
        if (filled) {
          const dotPad = (turn || s.phase === 'win') && s.dots[i] !== undefined ? PADS[s.dots[i]].color : '#ffffff';
          ctx.fillStyle = dotPad; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        } else { ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.stroke(); }
      }

      // pads
      for (let i = 0; i < s.nPads; i++) {
        const sc = padScale(s, i);
        if (sc <= 0.01) continue;
        const r = padRect(s, i), hover = turn && g.pointer.inside && g.pointer.x >= r.x && g.pointer.x <= r.x + r.w && g.pointer.y >= r.y && g.pointer.y <= r.y + r.h;
        const lit = K.clamp(s.lit[i] / LIT, 0, 1);
        const pulse = 1 + 0.07 * lit + (hover ? 0.03 : 0);
        const dx = s.wrongT > 0 && s.wrongPad === i ? Math.sin(s.wrongT * 60) * 6 : 0;
        drawPad(ctx, PADS[i], i, r, sc * pulse, lit, { dx, cursor: s.kbd && turn && s.cursor === i, t: g.t });
      }
      g.ui.hud({ score: s.done, level: `Ronda ${s.round}`, lives: s.chances, maxLives: CHANCES, best: g.bestValue || undefined });
    }
  });
};
