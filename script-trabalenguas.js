// Trabalenguas locos · mecanografía (8–10 años).
// Copia trabalenguas letra a letra. Un error no avanza hasta pulsar la tecla correcta. Rondas de 5 frases con precisión y palabras por minuto.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const NAVY = '#2b3a67', GREEN = '#1fa35c';
  const ROUND = 5;
  const SIZE = 30, LINE_H = 46, MAXW = 664;
  const EXTRAS = [
    'Erre con erre cigarro, erre con erre barril',
    'Pancha plancha con cuatro planchas',
    'Como poco coco como, poco coco compro',
    'Mi mamá me mima mucho y yo mimo a mi mamá',
    'Parra tenía una perra y Guerra tenía una parra',
    'Si mi gusto gustara del gusto que gusta tu gusto',
    'Pedro Pérez Pereira pinta paisajes por poca plata',
    'Pepe pide pipas y Pepa pide papas',
    'Cuatro cuentos cuentan cuatro cuentistas'
  ];
  const POOL = Array.from(new Set(K.data.trabalenguas.concat(EXTRAS)));

  const norm = ch => { const c = String(ch).toLowerCase(); return c === 'ñ' ? 'ñ' : K.noAccent(c); };

  // ---------- maquetación del texto ----------
  const mctx = document.createElement('canvas').getContext('2d');
  function layout(phrase) {
    mctx.font = `700 ${SIZE}px ${K.FONT}`;
    const sp = 16, words = phrase.split(' ');
    const wInfo = words.map(w => { const ws = [...w].map(ch => mctx.measureText(ch).width + 1.5); return { w, ws, total: ws.reduce((a, b) => a + b, 0) }; });
    const lines = []; let cur = null;
    wInfo.forEach(wi => {
      if (cur && cur.width + sp + wi.total <= MAXW) { cur.words.push(wi); cur.width += sp + wi.total; }
      else { cur = { words: [wi], width: wi.total }; lines.push(cur); }
    });
    const cells = [];
    const blockH = lines.length * LINE_H, y0 = 222 - blockH / 2 + LINE_H / 2;
    let idx = 0;
    lines.forEach((ln, li) => {
      let x = W / 2 - ln.width / 2; const y = y0 + li * LINE_H;
      ln.words.forEach((wi, wj) => {
        [...wi.w].forEach((ch, k) => { cells.push({ ch, x, w: wi.ws[k], y, i: idx++ }); x += wi.ws[k]; });
        const last = li === lines.length - 1 && wj === ln.words.length - 1;
        if (!last) { cells.push({ ch: ' ', x, w: sp, y, i: idx++ }); x += sp; }
      });
    });
    return cells;
  }

  function pickRound() {
    return K.shuffle(POOL).slice(0, ROUND).sort((a, b) => a.length - b.length);
  }

  function startPhrase(s) {
    s.phrase = s.round[s.n];
    s.cells = layout(s.phrase);
    s.pos = 0; s.phase = 'typing'; s.cheerT = 0; s.bad = 0;
  }

  // ---------- cálculo de estadísticas ----------
  const minutes = s => Math.max(s.time, 1) / 60;
  const accuracy = s => { const tot = s.correct + s.errors; return tot ? s.correct / tot : 1; };
  const wpm = s => Math.round((s.correct / 5) / minutes(s));
  const kpm = s => Math.round((s.correct + s.errors) / minutes(s));

  function finishRound(s, g) {
    const acc = accuracy(s), speed = (s.correct / 5) / minutes(s);
    const sa = acc >= 0.97 ? 3 : acc >= 0.92 ? 2 : acc >= 0.85 ? 1 : 0;
    const sv = speed >= 20 ? 3 : speed >= 12 ? 2 : speed >= 6 ? 1 : 0;
    const stars = Math.max(1, Math.round((sa + sv) / 2));
    g.finish({
      title: stars === 3 ? '¡Lengua de campeón!' : '¡Ronda terminada!',
      subtitle: stars === 3 ? '¡Rápido y sin fallos!' : 'Cada ronda te sale mejor.',
      stars, score: wpm(s), scoreLabel: 'Palabras por minuto',
      stats: [['Precisión', Math.round(acc * 100) + '%  ·  ' + kpm(s) + ' pulsaciones/min']], win: true
    });
  }

  function typeKey(e, s, g) {
    const k = e.key;
    if (s.phase !== 'typing' || k.length !== 1) return;
    s.started = true;
    const cell = s.cells[s.pos];
    if (norm(k) === norm(cell.ch)) {
      s.correct++; s.streak++; s.pos++; s.good = 0.25;
      g.fx.burst(cell.x + cell.w / 2, cell.y, { count: 6, colors: ['#7be0a2', '#ffe066', '#ffffff'], speed: 70, life: 0.5, size: 6 });
      if (s.pos >= s.cells.length) {
        s.phase = 'cheer'; s.cheerT = 1.15; s.mood = { kind: 'cheer', t: 1.15 };
        g.fx.confetti({ count: 40 }); g.sound.play('great');
        g.fx.float(W / 2, 300, K.pick(['¡Bien dicho!', '¡Qué lengua!', '¡Perfecto!', '¡Sin enredos!']), '#fff2a8', 34);
      } else g.sound.play('pop');
      if (s.streak > 0 && s.streak % 15 === 0) { s.mood = { kind: 'cheer', t: 0.9 }; g.fx.float(W / 2, 372, `¡Racha de ${s.streak}!`, '#ffe066', 28); }
    } else {
      s.errors++; s.streak = 0; s.bad = 0.4; s.mood = { kind: 'sad', t: 0.6 };
      g.sound.play('bad');
    }
  }

  // ---------- dibujo ----------
  function chip(ctx, x, y, w, label, color) {
    K.rr(ctx, x, y + 4, w, 42, 21); ctx.fillStyle = K.shade(color, -0.28); ctx.fill();
    K.rr(ctx, x, y, w, 42, 21); ctx.fillStyle = color; ctx.fill();
    K.text(ctx, label, x + w / 2, y + 22, { size: 22, color: '#fff', weight: 700, stroke: K.shade(color, -0.4), strokeW: 4 });
  }

  function drawCard(ctx, s, g) {
    ctx.save(); ctx.shadowColor = 'rgba(80,30,90,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    K.rr(ctx, 36, 88, 728, 232, 26); ctx.fillStyle = '#fffdfa'; ctx.fill(); ctx.restore();
    K.rr(ctx, 36, 88, 728, 232, 26); ctx.lineWidth = 5; ctx.strokeStyle = '#ff8fb3'; ctx.stroke();
    // puntos de frases
    for (let i = 0; i < ROUND; i++) {
      const x = W / 2 + (i - (ROUND - 1) / 2) * 30, y = 112, done = i < s.n || (i === s.n && s.phase === 'cheer');
      ctx.beginPath(); ctx.arc(x, y, i === s.n ? 10 : 8, 0, TAU);
      ctx.fillStyle = done ? '#34b36b' : i === s.n ? '#ffd23f' : '#e6dff0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = done ? '#1f7a47' : '#b8a9cc'; ctx.stroke();
    }
    // letras
    ctx.save();
    ctx.beginPath(); K.rr(ctx, 46, 126, 708, 188, 16); ctx.clip();
    s.cells.forEach(c => {
      const done = c.i < s.pos, cur = c.i === s.pos && s.phase === 'typing';
      if (cur) {
        const bob = Math.sin(g.t * 8) * 1.5, bad = s.bad > 0, dx = bad ? Math.sin(g.t * 70) * 4 : 0;
        K.rr(ctx, c.x - 3 + dx, c.y - 25 + bob, c.w + 6, 50, 10);
        ctx.fillStyle = bad ? '#ff6b6b' : '#ffe066'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = bad ? '#c62828' : '#ff9800'; ctx.stroke();
        if (c.ch === ' ') {
          ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = bad ? '#fff' : '#c2410c';
          ctx.beginPath(); ctx.moveTo(c.x + 1 + dx, c.y - 2 + bob); ctx.lineTo(c.x + 1 + dx, c.y + 8 + bob); ctx.lineTo(c.x + c.w - 1 + dx, c.y + 8 + bob); ctx.lineTo(c.x + c.w - 1 + dx, c.y - 2 + bob); ctx.stroke();
        } else K.text(ctx, c.ch, c.x + dx, c.y + bob, { size: SIZE, color: bad ? '#fff' : NAVY, weight: 700, align: 'left', baseline: 'middle' });
      } else if (c.ch === ' ') {
        ctx.fillStyle = done ? 'rgba(52,179,107,.6)' : 'rgba(43,58,103,.25)'; ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 8, 2.8, 0, TAU); ctx.fill();
      } else {
        K.text(ctx, c.ch, c.x, c.y, { size: SIZE, color: done ? GREEN : NAVY, weight: 700, align: 'left', baseline: 'middle' });
      }
    });
    ctx.restore();
  }

  return K.start({
    id: 'trabalenguas', title: 'Trabalenguas locos', typing: true,
    best: { key: 'trabalenguasWpm', nameKey: 'trabalenguasWpmName' },
    init: () => {
      const s = { round: pickRound(), n: 0, correct: 0, errors: 0, streak: 0, time: 0, started: false, good: 0, mood: { kind: 'happy', t: 0 }, phrase: '', cells: [], pos: 0, phase: 'typing', cheerT: 0, bad: 0 };
      startPhrase(s);
      return s;
    },
    update(s, dt, g) {
      s.good = Math.max(0, s.good - dt); s.bad = Math.max(0, s.bad - dt); s.mood.t = Math.max(0, s.mood.t - dt);
      if (s.phase === 'typing' && s.started) s.time += dt;
      if (s.phase === 'cheer') {
        s.cheerT -= dt;
        if (s.cheerT <= 0) {
          if (s.n + 1 < ROUND) { s.n++; startPhrase(s); } else finishRound(s, g);
        }
      }
    },
    onKey(e, s, g) { typeKey(e, s, g); },
    render(ctx, s, g) {
      A.bg(ctx, 'candy', g.t);
      drawCard(ctx, s, g);
      // chips de estadísticas
      const chips = [[`🎯 ${Math.round(accuracy(s) * 100)}%`, '#ef6c8a'], [`⚡ ${s.started && s.time > 1 ? wpm(s) : 0} ppm`, '#4b7bec'], [`👆 ${s.started && s.time > 1 ? kpm(s) : 0} pul/min`, '#8854d0'], [`🔥 ${s.streak}`, '#f08a24']];
      const cw = [128, 140, 190, 100], gap = 12, total = cw.reduce((a, b) => a + b, 0) + gap * 3;
      let x = W / 2 - total / 2;
      chips.forEach((c, i) => { chip(ctx, x, 334, cw[i], c[0], c[1]); x += cw[i] + gap; });
      // progreso de la frase
      const f = s.cells.length ? s.pos / s.cells.length : 0;
      K.text(ctx, `Letra ${Math.min(s.pos + (s.phase === 'typing' ? 1 : 0), s.cells.length)} de ${s.cells.length}`, W / 2, 402, { size: 20, color: NAVY, weight: 700, stroke: 'rgba(255,255,255,.9)', strokeW: 5 });
      K.rr(ctx, 230, 418, 340, 18, 9); ctx.fillStyle = 'rgba(43,58,103,.18)'; ctx.fill();
      if (f > 0) { K.rr(ctx, 230, 418, Math.max(18, 340 * f), 18, 9); ctx.fillStyle = '#34b36b'; ctx.fill(); }
      K.rr(ctx, 230, 418, 340, 18, 9); ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();
      // mascotas
      const mood = s.mood.t > 0 ? s.mood.kind : s.streak >= 15 ? 'cheer' : 'happy';
      A.mascot(ctx, 'bruno', 120, 428, 38, { mood, t: g.t, wave: mood === 'cheer' });
      A.mascot(ctx, 'vega', 680, 428, 38, { mood, t: g.t + 1, wave: mood === 'cheer', flip: true });
      g.ui.hud({ level: `Frase ${s.n + 1}/${ROUND}`, best: g.bestValue || undefined });
    }
  });
};
