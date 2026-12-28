// Cuenta animales · reto de contar para 4–7 años. Cuenta los animalitos y elige el número.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TOTAL = 15, MAX_LIVES = 5, STEP = 0.42;
  const STAGE = { x: 28, y: 110, w: 744, h: 232 };
  const OPT = { x0: 131, y: 368, w: 118, h: 90, gap: 22 };
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 1975.5];
  const BTN_COLORS = ['#ff6b6b', '#4dabf7', '#40c057', '#ffa94d'];
  const BADGE = ['#ff6b6b', '#ff922b', '#f59f00', '#40c057', '#15aabf', '#4c6ef5', '#9c36b5', '#e64980', '#2f9e44', '#1c7ed6', '#f76707', '#d6336c'];
  const FEM = ['vaca', 'rana', 'mariposa', 'abeja', 'tortuga', 'jirafa'];
  const PLURAL = { pez: 'peces', 'león': 'leones', 'delfín': 'delfines' };
  const ALLOWED = ['gato', 'perro', 'conejo', 'vaca', 'cerdo', 'rana', 'mono', 'pollito', 'pingüino', 'panda', 'mariposa', 'abeja', 'pez', 'tortuga', 'elefante', 'jirafa', 'búho'];
  const SPECIES = K.data.animales.filter(a => ALLOWED.includes(a[0]))
    .map(([name, ch]) => ({ name, ch, plural: PLURAL[name] || name + 's', fem: FEM.includes(name) }));
  const MAX_BY_ROUND = [3, 4, 5, 5, 6, 7, 8, 9, 10];

  function textW(ctx, str, size) {
    ctx.save(); ctx.font = `700 ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }

  // Reparte n puntos sin solaparse (mejor candidato) con una rejilla de reserva que siempre cabe.
  function scatter(n, size) {
    const minD = size * 1.12 + 8, pad = size / 2;
    const x0 = STAGE.x + pad + 12, x1 = STAGE.x + STAGE.w - pad - 12;
    const y0 = STAGE.y + pad + 26, y1 = STAGE.y + STAGE.h - pad - 10;
    const minPair = pts => {
      let m = Infinity;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) m = Math.min(m, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
      return m;
    };
    for (let attempt = 0; attempt < 40; attempt++) {
      const pts = [];
      for (let i = 0; i < n; i++) {
        let best = null, bestD = -1;
        for (let k = 0; k < 24; k++) {
          const p = { x: K.rnd(x0, x1), y: K.rnd(y0, y1) };
          const d = pts.length ? Math.min(...pts.map(q => Math.hypot(q.x - p.x, q.y - p.y))) : 999;
          if (d > bestD) { best = p; bestD = d; }
        }
        pts.push(best);
      }
      if (minPair(pts) >= minD) return pts;
    }
    const rows = Math.max(1, Math.min(2, Math.floor((y1 - y0) / minD) + 1)), cols = Math.ceil(n / rows);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const r = i % rows, c = Math.floor(i / rows);
      pts.push({
        x: cols === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * c / (cols - 1),
        y: rows === 1 ? (y0 + y1) / 2 : y0 + (y1 - y0) * r / (rows - 1)
      });
    }
    return pts;
  }

  function makeRound(n, prev) {
    const sp = K.pick(prev ? SPECIES.filter(a => a.name !== prev.sp.name) : SPECIES);
    const mixed = n >= MAX_BY_ROUND.length;
    const list = [];
    let answer;
    if (!mixed) {
      const max = MAX_BY_ROUND[n], min = n < 4 ? 1 : max - 3, choices = [];
      for (let c = min; c <= max; c++) if (!prev || c !== prev.answer) choices.push(c);
      answer = K.pick(choices);
      for (let i = 0; i < answer; i++) list.push({ sp, tgt: true });
    } else {
      answer = K.rint(2, Math.min(8, 3 + (n - MAX_BY_ROUND.length)));
      for (let i = 0; i < answer; i++) list.push({ sp, tgt: true });
      const extras = K.shuffle(SPECIES.filter(a => a.name !== sp.name)).slice(0, n < 12 ? 1 : 2);
      const counts = extras.map(() => K.rint(1, 3));
      while (answer + counts.reduce((a, b) => a + b, 0) > 12) counts[0] = Math.max(1, counts[0] - 1);
      extras.forEach((e, i) => { for (let k = 0; k < counts[i]; k++) list.push({ sp: e, tgt: false }); });
    }
    return { sp, answer, mixed, list };
  }

  function makeOptions(answer) {
    const near = [];
    for (let v = Math.max(1, answer - 3); v <= Math.min(10, answer + 3); v++) if (v !== answer) near.push(v);
    const far = [];
    for (let v = 1; v <= 10; v++) if (v !== answer && !near.includes(v)) far.push(v);
    const picked = K.shuffle(near).concat(K.shuffle(far)).slice(0, 3);
    return picked.concat(answer).sort((a, b) => a - b);
  }

  function loadRound(s, g) {
    const r = makeRound(s.round, s.prev);
    s.prev = r;
    const total = r.list.length;
    const size = total <= 3 ? 100 : total <= 5 ? 88 : total <= 7 ? 76 : total <= 10 ? 66 : 60;
    const pts = scatter(total, size);
    s.animals = K.shuffle(r.list).map((a, i) => ({
      ch: a.sp.ch, tgt: a.tgt, x: pts[i].x, y: pts[i].y, size, ph: K.rnd(6.3), flip: Math.random() < 0.5,
      age: 0, delay: i * 0.07, pop: 0, marked: 0, markT: 0, hop: 0
    }));
    s.answer = r.answer;
    s.target = r.mixed ? r.sp : null;
    s.q = r.mixed ? `¿Cuánt${r.sp.fem ? 'as' : 'os'} ${r.sp.plural} hay?` : '¿Cuántos animales hay?';
    s.options = makeOptions(r.answer);
    s.wrong = new Set();
    s.focus = -1; s.msg = null; s.phase = 'ask'; s.leaveT = 0; s.enterT = 0;
    g.say(s.q);
  }

  function countAnimals(g, s, done) {
    const order = s.animals.filter(a => a.tgt).sort((a, b) => a.x - b.x);
    s.phase = 'counting';
    s.animals.forEach(a => { a.marked = 0; });
    order.forEach((a, i) => g.after(0.35 + i * STEP, () => {
      a.marked = i + 1; a.markT = 0; a.pop = 1;
      g.sound.noteFreq(NOTES[Math.min(i, NOTES.length - 1)], 0.28);
      g.fx.burst(a.x, a.y - a.size * 0.2, { count: 7, speed: 70, life: 0.6, size: 7, shape: 's' });
    }));
    g.after(0.35 + order.length * STEP + 0.2, done);
  }

  function nextRound(g, s) {
    s.phase = 'leave'; s.leaveT = 0;
    g.after(0.4, () => { s.round++; loadRound(s, g); });
  }

  function winGame(g, s) {
    g.finish({
      title: '¡Qué bien cuentas!', subtitle: '¡Has contado todos los animales!',
      stars: s.mistakes <= 1 ? 3 : s.mistakes <= 3 ? 2 : 1, score: s.solved, scoreLabel: 'Aciertos',
      stats: [['Rondas', `${s.solved}/${TOTAL}`], ['Fallos', s.mistakes]]
    });
  }

  function choose(g, s, opt) {
    if (g.state !== 'playing' || s.phase !== 'ask' || s.wrong.has(opt)) return;
    const i = s.options.indexOf(opt);
    const bx = OPT.x0 + i * (OPT.w + OPT.gap) + OPT.w / 2;
    if (opt === s.answer) {
      s.solved++; s.mood = 'cheer'; s.moodT = 3;
      g.sound.play('good');
      countAnimals(g, s, () => {
        s.msg = { text: `¡Hay ${s.answer}!`, age: 0 };
        s.mood = 'cheer'; s.moodT = 1.6;
        g.sound.play('great');
        g.fx.confetti({ count: 36 });
        g.after(1.3, () => { if (s.round + 1 >= TOTAL) winGame(g, s); else nextRound(g, s); });
      });
      return;
    }
    s.wrong.add(opt); s.lives--; s.mistakes++;
    s.mood = 'sad'; s.moodT = 1.3;
    g.sound.play('bad'); g.fx.shake(3, 0.2);
    g.fx.burst(bx, OPT.y + 20, { count: 8, speed: 60, life: 0.5, colors: ['#adb5bd', '#ced4da'], shape: 'c' });
    if (s.lives <= 0) {
      s.phase = 'counting';
      s.msg = { text: 'Vamos a contar juntos', age: 0 };
      countAnimals(g, s, () => {
        s.msg = { text: `¡Hay ${s.answer}!`, age: 0 };
        g.after(1.2, () => g.finish({
          win: false, title: '¡Buen intento!', subtitle: '¡Has contado muy bien! Prueba otra vez.',
          stars: s.solved >= 8 ? 1 : 0, score: s.solved, scoreLabel: 'Aciertos', stats: [['Rondas', `${s.solved}/${TOTAL}`]]
        }));
      });
    } else {
      s.msg = { text: '¡Casi! Cuenta otra vez', age: 0, hold: 2.2 };
    }
  }

  function toggleMark(g, s, a) {
    const top = s.animals.reduce((m, x) => Math.max(m, x.marked), 0);
    if (a.marked) {
      if (a.marked === top) { a.marked = 0; g.sound.play('tick'); } else a.hop = 1;
      return;
    }
    a.marked = top + 1; a.markT = 0; a.pop = 1;
    g.sound.noteFreq(NOTES[Math.min(top, NOTES.length - 1)], 0.22);
  }

  function drawAnimal(ctx, s, g, a) {
    const e = K.easeOutBack(K.clamp((a.age - a.delay) / 0.5, 0, 1));
    const leave = s.phase === 'leave' ? 1 - K.easeOutCubic(K.clamp(s.leaveT / 0.35, 0, 1)) : 1;
    const sc = e * leave * (1 + Math.sin(a.pop * Math.PI) * 0.28);
    if (sc <= 0.01) return;
    const bob = Math.sin(g.t * 1.7 + a.ph) * 5 - Math.sin(a.hop * Math.PI) * 18;
    const rot = Math.sin(g.t * 1.3 + a.ph * 1.7) * 0.07;
    const dim = s.target && !a.tgt && (s.phase === 'counting' || s.phase === 'leave');
    ctx.save();
    ctx.fillStyle = 'rgba(40,90,40,.2)';
    ctx.beginPath(); ctx.ellipse(a.x, a.y + a.size * 0.46, a.size * 0.34 * sc, a.size * 0.1 * sc, 0, 0, K.TAU); ctx.fill();
    if (a.pop > 0.05) {
      const glow = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, a.size * 0.8);
      glow.addColorStop(0, `rgba(255,226,102,${0.75 * a.pop})`); glow.addColorStop(1, 'rgba(255,226,102,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(a.x, a.y, a.size * 0.8, 0, K.TAU); ctx.fill();
    }
    ctx.restore();
    A.emoji(ctx, a.ch, a.x, a.y + bob, a.size, { rotate: rot, scale: sc, flip: a.flip, alpha: dim ? 0.5 : 1 });
    if (a.marked && leave > 0.2) {
      const k = K.easeOutBack(K.clamp(a.markT / 0.3, 0, 1)) * leave;
      ctx.save(); ctx.translate(a.x, a.y - a.size * 0.56 + bob * 0.4); ctx.scale(k, k);
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, K.TAU); ctx.fillStyle = BADGE[(a.marked - 1) % BADGE.length]; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      K.text(ctx, String(a.marked), 0, 1, { size: 22, weight: 700 });
      ctx.restore();
    }
  }

  function drawQuestion(ctx, s) {
    const str = s.msg ? s.msg.text : s.q;
    const size = 28, hasEmoji = !s.msg && s.target;
    const w = textW(ctx, str, size) + 56 + (hasEmoji ? 52 : 0);
    const x = (K.W - w) / 2;
    const pop = s.msg ? K.easeOutBack(K.clamp(s.msg.age / 0.3, 0, 1)) : 1;
    ctx.save(); ctx.translate(K.W / 2, 82); ctx.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop); ctx.translate(-K.W / 2, -82);
    K.panel(ctx, x, 58, w, 48, { radius: 24, fill: s.msg && /^¡Hay/.test(s.msg.text) ? '#fff3bf' : 'rgba(255,255,255,.96)' });
    if (hasEmoji) {
      A.emoji(ctx, s.target.ch, x + 36, 83, 34, { shadow: false });
      K.text(ctx, str, x + 60 + (w - 60) / 2, 83, { size, color: '#2b3a67', weight: 700 });
    } else K.text(ctx, str, K.W / 2, 83, { size, color: '#2b3a67', weight: 700 });
    ctx.restore();
  }

  return K.start({
    id: 'cuenta-animales', title: 'Cuenta animales', typing: false,
    best: { key: 'cuentaAnimalesHigh', nameKey: 'cuentaAnimalesHighName' },
    init(g) {
      const s = { round: 0, solved: 0, lives: MAX_LIVES, mistakes: 0, prev: null, mood: 'happy', moodT: 0 };
      loadRound(s, g);
      return s;
    },
    update(s, dt) {
      s.moodT = Math.max(0, s.moodT - dt);
      if (s.msg) { s.msg.age += dt; if (s.msg.hold && s.msg.age > s.msg.hold) s.msg = null; }
      for (const a of s.animals) {
        a.age += dt; a.pop = Math.max(0, a.pop - dt * 2.4); a.hop = Math.max(0, a.hop - dt * 3);
        if (a.marked) a.markT += dt;
      }
      if (s.phase === 'leave') s.leaveT += dt;
    },
    onKey(e, s, g) {
      if (s.phase !== 'ask') return;
      const n = s.options.length, k = e.key;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') s.focus = s.focus < 0 ? 0 : (s.focus + 1) % n;
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.focus = s.focus < 0 ? n - 1 : (s.focus + n - 1) % n;
      else if ((k === 'Enter' || k === ' ') && s.focus >= 0) choose(g, s, s.options[s.focus]);
      else if (/^\d$/.test(k)) g.sound.play('tick');
      else return;
      if (k.startsWith('Arrow') || 'adAD'.includes(k)) g.sound.play('click');
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down' || s.phase !== 'ask') return;
      let hit = null;
      for (const a of s.animals) if (Math.hypot(a.x - x, a.y - y) < a.size * 0.55 && (!hit || a.y > hit.y)) hit = a;
      if (hit) toggleMark(g, s, hit);
    },
    render(ctx, s, g) {
      A.bg(ctx, 'sky', g.t);
      drawQuestion(ctx, s);
      K.panel(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, { radius: 30, fill: 'rgba(255,255,255,.72)' });
      ctx.save();
      K.rr(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, 30); ctx.clip();
      const grass = ctx.createLinearGradient(0, STAGE.y + STAGE.h - 84, 0, STAGE.y + STAGE.h);
      grass.addColorStop(0, 'rgba(150,220,110,.35)'); grass.addColorStop(1, 'rgba(98,190,84,.75)');
      ctx.fillStyle = grass;
      ctx.beginPath(); ctx.moveTo(STAGE.x, STAGE.y + STAGE.h);
      for (let x = STAGE.x; x <= STAGE.x + STAGE.w; x += 24) ctx.lineTo(x, STAGE.y + STAGE.h - 66 + Math.sin(x * 0.021) * 7);
      ctx.lineTo(STAGE.x + STAGE.w, STAGE.y + STAGE.h); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 16; i++) {
        const gx = STAGE.x + 26 + i * 46 + (i % 3) * 7, gy = STAGE.y + STAGE.h - 12 - (i % 4) * 7;
        ctx.strokeStyle = 'rgba(46,140,60,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx - 6, gy); ctx.lineTo(gx - 9, gy - 11); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 14); ctx.moveTo(gx + 6, gy); ctx.lineTo(gx + 9, gy - 11); ctx.stroke();
        if (i % 4 === 1) { ctx.fillStyle = i % 8 === 1 ? '#ffd43b' : '#ffa8c5'; ctx.beginPath(); ctx.arc(gx + 14, gy - 4, 5, 0, K.TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx + 14, gy - 4, 2, 0, K.TAU); ctx.fill(); }
      }
      ctx.restore();
      s.animals.slice().sort((a, b) => a.y - b.y).forEach(a => drawAnimal(ctx, s, g, a));

      s.options.forEach((opt, i) => {
        const isRight = opt === s.answer && s.phase !== 'ask';
        g.ui.button('opt' + opt, OPT.x0 + i * (OPT.w + OPT.gap), OPT.y, OPT.w, OPT.h, String(opt), {
          color: isRight ? '#2f9e44' : BTN_COLORS[i], size: 58, key: opt === 10 ? '0' : String(opt),
          disabled: s.wrong.has(opt), selected: isRight || s.focus === i, onClick: () => choose(g, s, opt)
        });
      });
      const mood = s.moodT > 0 ? s.mood : 'happy';
      A.mascot(ctx, 'bruno', 70, 408, 34, { mood, t: g.t, wave: mood === 'cheer' });
      A.mascot(ctx, 'vega', 730, 408, 34, { mood, t: g.t + 1, flip: true, wave: mood === 'cheer' });
      if (s.round < 3 && s.phase === 'ask') {
        K.text(ctx, '👆 Toca los animales para ir contando', K.W / 2, 483, { size: 20, color: '#2b3a67', stroke: 'rgba(255,255,255,.95)', strokeW: 6, weight: 700 });
      }
      g.ui.hud({ score: s.solved, level: `Ronda ${Math.min(s.round + 1, TOTAL)}/${TOTAL}`, lives: s.lives, maxLives: MAX_LIVES, best: g.bestValue || undefined });
    }
  });
};
