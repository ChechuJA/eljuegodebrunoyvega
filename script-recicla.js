// Recicla y gana · los residuos viajan por una cinta: arrástralos (o usa 1–6) al contenedor correcto y la ciudad se va limpiando.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, TAU = K.TAU;
  const clamp = K.clamp, rnd = K.rnd;
  const GOAL = 30, MAX_HEARTS = 5, BELT_Y = 224, BELT_H = 56, BIN_TOP = 352, ITEM_R = 38;
  const BINS = [
    { k: 'yellow', name: 'Envases', color: '#f2c230', dark: '#a87a00', to: 'al contenedor amarillo', why: 'es un envase' },
    { k: 'blue', name: 'Papel', color: '#3b82f6', dark: '#1c4fb8', to: 'al contenedor azul', why: 'es papel o cartón' },
    { k: 'brown', name: 'Orgánico', color: '#9a6540', dark: '#5b3a24', to: 'al contenedor marrón', why: 'es materia orgánica' },
    { k: 'green', name: 'Vidrio', color: '#2fa84f', dark: '#1b6b32', to: 'al contenedor verde', why: 'es de vidrio' },
    { k: 'gray', name: 'Resto', color: '#8a94a6', dark: '#4f586b', to: 'al contenedor gris', why: 'no se puede reciclar' },
    { k: 'red', name: 'Pilas', color: '#e5484d', dark: '#9b2226', to: 'al punto limpio', why: 'lleva sustancias que contaminan' }
  ];
  const ITEMS = {
    yellow: [['🧴', 'bote de plástico', 'El'], ['🥫', 'lata', 'La'], ['🧃', 'brik', 'El'], ['🛍️', 'bolsa de plástico', 'La']],
    blue: [['📰', 'periódico', 'El'], ['📦', 'caja de cartón', 'La'], ['📄', 'folio', 'El'], ['✉️', 'sobre', 'El']],
    brown: [['🍌', 'cáscara de plátano', 'La'], ['🍎', 'resto de manzana', 'El'], ['🥕', 'zanahoria', 'La'], ['🍞', 'pan duro', 'El']],
    green: [['🍯', 'tarro de miel vacío', 'El'], ['🫙', 'tarro de cristal', 'El']],
    gray: [['🧽', 'esponja', 'La'], ['🎈', 'globo', 'El'], ['🩹', 'tirita', 'La'], ['🍽️', 'plato roto', 'El']],
    red: [['🔋', 'pila', 'La']]
  };
  const NEW_BIN = { 3: '¡Nuevo: contenedor verde!', 4: '¡Nuevo: contenedor gris!', 5: '¡Nuevo: punto limpio!' };
  const FACTS = [
    '¿Sabías que el vidrio se puede reciclar infinitas veces sin perder calidad?',
    '¿Sabías que reciclar aluminio ahorra casi toda la energía de fabricarlo?',
    '¿Sabías que las pilas se llevan al punto limpio porque contaminan si se tiran?',
    '¿Sabías que con restos de comida se puede hacer compost, un abono natural?'
  ];
  const levelOf = s => 1 + Math.min(3, Math.floor(s.correct / 8));
  const nBinsOf = lv => lv === 1 ? 3 : lv === 2 ? 4 : lv === 3 ? 5 : 6;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

  function binRect(n, i) {
    const slotW = 760 / n, x0 = 20 + slotW * i, bw = Math.min(132, slotW - 16);
    return { cx: x0 + slotW / 2, x: x0 + slotW / 2 - bw / 2, w: bw, slotX: x0, slotW };
  }
  const binAt = (s, x, y) => {
    if (y < 326) return -1;
    for (let i = 0; i < s.nBins; i++) { const r = binRect(s.nBins, i); if (x >= r.slotX && x < r.slotX + r.slotW) return i; }
    return -1;
  };

  function spawn(s) {
    const bin = BINS[K.rint(0, s.nBins - 1)].k;
    let pick = K.pick(ITEMS[bin]);
    for (let k = 0; k < 3 && pick[0] === s.lastE; k++) pick = K.pick(ITEMS[bin]);
    s.lastE = pick[0];
    s.items.push({ e: pick[0], n: pick[1], art: pick[2], bin, bx: -44, x: -44, y: BELT_Y, st: 'belt', tw: 0, ph: rnd(TAU), fromX: 0, fromY: 0, to: -1 });
  }
  const front = s => s.items.filter(it => it.st === 'belt').sort((a, b) => b.bx - a.bx)[0];

  function sendTo(s, g, it, bi) {
    if (!it || bi < 0 || bi >= s.nBins) return;
    it.st = 'fly'; it.tw = 0; it.fromX = it.x; it.fromY = it.y; it.to = bi; s.cur = bi;
    g.sound.play('click');
  }

  function level(s, g) {
    const lv = levelOf(s);
    if (lv > s.level) {
      s.level = lv; s.nBins = nBinsOf(lv); s.newBin = 2.5; s.mood = 'wow'; s.moodT = 1.2;
      g.fx.float(W / 2, 300, NEW_BIN[s.nBins], '#fff3b0', 30); g.sound.play('great');
    }
  }

  function resolve(s, g, it) {
    const bin = BINS[it.to], r = binRect(s.nBins, it.to), cx = r.cx, cy = BIN_TOP + 30;
    s.pop[it.to] = 0.35;
    if (bin.k === it.bin) {
      it.done = true; s.correct++; s.streak++;
      s.score += 10 + Math.min(10, s.streak * 2);
      s.mood = 'cheer'; s.moodT = 0.8;
      g.fx.burst(cx, cy, { colors: [bin.color, '#ffffff', '#ffd23f'], count: 14, speed: 120 });
      g.fx.float(clamp(cx, 110, W - 110), cy - 20, `+${10 + Math.min(10, s.streak * 2)}`, '#fff', 24);
      g.sound.play('good');
      level(s, g);
      if (s.correct >= GOAL) end(s, g, true);
    } else {
      s.streak = 0; s.mood = 'sad'; s.moodT = 0.9;
      const right = BINS.find(b => b.k === it.bin);
      s.msg = { text: `${it.art} ${it.n} va ${right.to}: ${right.why}.`, t: 4.2 };
      g.sound.play('bad'); g.fx.shake(3, 0.2);
      it.st = 'back'; it.tw = 0; it.fromX = cx; it.fromY = cy;
    }
  }

  function end(s, g, win) {
    if (g.state !== 'playing') return;
    let stars = 0;
    if (win) { stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1; s.score += s.hearts * 20; }
    else if (s.correct >= GOAL / 2) stars = 1;
    g.finish({
      title: win ? '¡Ciudad limpia!' : '¡Casi lo consigues!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Residuos bien', `${s.correct} de ${GOAL}`]]
    });
  }

  function drawCity(ctx, s, t, c) {
    const top = mix([156, 146, 130], [112, 202, 255], c), bot = mix([208, 190, 160], [226, 246, 255], c);
    const sg = ctx.createLinearGradient(0, 88, 0, BELT_Y); sg.addColorStop(0, rgb(top)); sg.addColorStop(1, rgb(bot));
    ctx.fillStyle = sg; ctx.fillRect(0, 88, W, BELT_Y - 88);
    ctx.save(); ctx.globalAlpha = 0.3 + c * 0.7; A.sun(ctx, 120, 134, 20 + c * 6, t); ctx.restore();
    for (const cl of s.clouds) A.cloud(ctx, cl.x, cl.y, cl.s, 0.5 + c * 0.4);
    const rs = A.seeded(33);
    for (let i = 0; i < 14; i++) {
      const bx = i * 60 - 8, bw = 44 + rs() * 22, bh = 34 + rs() * 52;
      ctx.fillStyle = rgb(mix([126, 120, 122], [118, 146, 182], c)); ctx.fillRect(bx, BELT_Y - 12 - bh, bw, bh);
      ctx.fillStyle = rgb(mix([166, 152, 120], [255, 241, 168], c * 0.8));
      for (let wy = BELT_Y - 12 - bh + 7; wy < BELT_Y - 22; wy += 13) for (let wx = bx + 6; wx < bx + bw - 8; wx += 13) ctx.fillRect(wx, wy, 6, 6);
    }
    ctx.fillStyle = rgb(mix([150, 140, 110], [112, 200, 124], c)); ctx.fillRect(0, BELT_Y - 14, W, 14);
    const trees = Math.floor(c * 10);
    for (let i = 0; i < trees; i++) A.tree(ctx, 30 + i * 78 + (i % 2) * 14, BELT_Y - 8, 0.34, i % 3 ? '#3fae5a' : '#4cbf62');
    if (c > 0.5) for (let i = 0; i < 3; i++) A.emoji(ctx, '🦋', (t * (28 + i * 9) + i * 250) % (W + 80) - 40, 112 + Math.sin(t * 2 + i) * 12 + i * 18, 24, { shadow: false, alpha: clamp((c - 0.5) * 3, 0, 1) });
    ctx.fillStyle = `rgba(176,148,100,${(1 - c) * 0.45})`; ctx.fillRect(0, 88, W, BELT_Y - 88);
  }

  function drawBelt(ctx, s) {
    ctx.fillStyle = '#3c4454'; ctx.fillRect(0, BELT_Y - BELT_H / 2, W, BELT_H);
    ctx.fillStyle = '#4b5567';
    for (let x = -40 + (s.scroll % 36); x < W; x += 36) ctx.fillRect(x, BELT_Y - BELT_H / 2 + 6, 20, BELT_H - 12);
    for (const y of [BELT_Y - BELT_H / 2, BELT_Y + BELT_H / 2 - 6]) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, y, W, 6); ctx.fillStyle = '#2b2f3a'; for (let x = -24 + (s.scroll % 24); x < W; x += 24) ctx.fillRect(x, y, 12, 6); }
  }

  function drawBin(ctx, s, i, t, hover) {
    const b = BINS[i], r = binRect(s.nBins, i), y = BIN_TOP, h = 116;
    const pop = 1 + Math.max(0, s.pop[i]) * 0.5, isNew = s.newBin > 0 && i === s.nBins - 1 && i >= 3;
    ctx.save(); ctx.translate(r.cx, y + h); ctx.scale(pop, pop); ctx.translate(-r.cx, -(y + h));
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(r.cx, y + h + 2, r.w / 2 + 6, 8, 0, 0, TAU); ctx.fill();
    if (hover || isNew) { ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.sin(t * 8) * 0.1})`; K.rr(ctx, r.slotX + 3, y - 22, r.slotW - 6, h + 30, 18); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(r.x + 6, y + 18); ctx.lineTo(r.x + r.w - 6, y + 18); ctx.lineTo(r.x + r.w - 14, y + h); ctx.lineTo(r.x + 14, y + h); ctx.closePath();
    ctx.fillStyle = b.color; ctx.fill(); ctx.strokeStyle = b.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 3; ctx.beginPath();
    for (const f of [0.3, 0.7]) { ctx.moveTo(r.x + r.w * f, y + 24); ctx.lineTo(r.x + r.w * f, y + h - 6); }
    ctx.stroke();
    ctx.save(); ctx.translate(r.x - 2, y + 18); ctx.rotate(hover ? -0.45 : 0);
    K.rr(ctx, 0, -18, r.w + 4, 20, 8); ctx.fillStyle = K.shade ? K.shade(b.color, 0.12) : b.color; ctx.fill(); ctx.strokeStyle = b.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    A.emoji(ctx, b.k === 'red' ? '🔋' : '♻️', r.cx, y + 58, 30, { shadow: false });
    K.text(ctx, b.name, r.cx, y + 96, { size: 18, color: '#fff', stroke: b.dark, strokeW: 4, weight: 700 });
    ctx.restore();
    ctx.beginPath(); ctx.arc(r.cx, y - 14, 15, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = b.dark; ctx.lineWidth = 3; ctx.stroke();
    K.text(ctx, String(i + 1), r.cx, y - 13, { size: 18, color: '#24406b', weight: 700 });
  }

  return K.start({
    id: 'recicla', title: 'Recicla y gana',
    best: { key: 'reciclaHigh', nameKey: 'reciclaHighName' },
    init: () => ({
      items: [], level: 1, nBins: 3, correct: 0, score: 0, streak: 0, hearts: MAX_HEARTS, spawnIn: 0.5, scroll: 0,
      cur: 0, drag: null, pop: [0, 0, 0, 0, 0, 0], newBin: 0, mood: 'happy', moodT: 0, msg: null, hint: 10, lastE: '',
      clouds: [0, 1, 2].map(i => ({ x: i * 300 + 100, y: 118 + i * 12, s: 0.7 + i * 0.12 }))
    }),

    update(s, dt, g) {
      const lv = s.level, v = 58 + 9 * lv;
      s.scroll += v * dt; s.newBin = Math.max(0, s.newBin - dt); s.hint = Math.max(0, s.hint - dt);
      s.moodT = Math.max(0, s.moodT - dt); if (s.moodT <= 0) s.mood = 'happy';
      for (let i = 0; i < s.pop.length; i++) s.pop[i] = Math.max(0, s.pop[i] - dt);
      if (s.msg) { s.msg.t -= dt; if (s.msg.t <= 0) s.msg = null; }
      if (s.drag && !g.pointer.inside) { const it = s.drag; s.drag = null; it.st = 'back'; it.tw = 0; it.fromX = it.x; it.fromY = it.y; }
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) { spawn(s); s.spawnIn = Math.max(1.5, 2.9 - 0.3 * lv) * rnd(0.9, 1.15); }
      for (const it of s.items) {
        if (it.st !== 'drag') it.bx += v * dt;
        if (it.st === 'belt') { it.x = it.bx; it.y = BELT_Y + Math.sin(g.t * 4 + it.ph) * 1.5; }
        else if (it.st === 'fly') {
          it.tw += dt / 0.22;
          const r = binRect(s.nBins, it.to), k = K.easeOutCubic ? K.easeOutCubic(clamp(it.tw, 0, 1)) : clamp(it.tw, 0, 1);
          it.x = K.lerp(it.fromX, r.cx, k); it.y = K.lerp(it.fromY, BIN_TOP + 30, k);
          if (it.tw >= 1) resolve(s, g, it);
        } else if (it.st === 'back') {
          it.tw += dt / 0.3;
          const k = clamp(it.tw, 0, 1);
          it.x = K.lerp(it.fromX, it.bx, k); it.y = K.lerp(it.fromY, BELT_Y, k);
          if (it.tw >= 1) it.st = 'belt';
        }
        if ((it.st === 'belt' || it.st === 'back') && it.bx > W + 40) {
          it.done = true; s.hearts--; s.streak = 0; s.mood = 'sad'; s.moodT = 1;
          g.sound.play('bad'); g.fx.shake(4, 0.25); g.fx.float(W - 130, BELT_Y + 70, '¡Se escapó!', '#ffe0d0', 24);
          s.msg = { text: `Ese residuo se perdió. ¡Ve más rápido con el siguiente!`, t: 2.5 };
        }
      }
      s.items = s.items.filter(it => !it.done);
      if (s.hearts <= 0) end(s, g, false);
    },

    onKey(e, s, g) {
      const k = e.code;
      let m = /^(Digit|Numpad)([1-6])$/.exec(k);
      if (m) { const bi = Number(m[2]) - 1; if (bi < s.nBins) sendTo(s, g, front(s), bi); s.cur = Math.min(bi, s.nBins - 1); return; }
      if (k === 'ArrowLeft' || k === 'KeyA') { s.cur = (s.cur + s.nBins - 1) % s.nBins; g.sound.play('tick'); }
      else if (k === 'ArrowRight' || k === 'KeyD') { s.cur = (s.cur + 1) % s.nBins; g.sound.play('tick'); }
      else if (k === 'Space' || k === 'Enter' || k === 'ArrowDown' || k === 'KeyS') sendTo(s, g, front(s), s.cur);
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down') {
        let best = null, bd = ITEM_R;
        for (const it of s.items) if (it.st === 'belt') { const d = Math.hypot(it.x - x, it.y - y); if (d < bd) { bd = d; best = it; } }
        if (best) { s.drag = best; best.st = 'drag'; best.x = x; best.y = y; g.sound.play('pop'); return; }
        const bi = binAt(s, x, y);
        if (bi >= 0) sendTo(s, g, front(s), bi);
      } else if (type === 'move' && s.drag) { s.drag.x = x; s.drag.y = y; }
      else if (type === 'up' && s.drag) {
        const it = s.drag; s.drag = null;
        const bi = binAt(s, x, y);
        it.x = x; it.y = y;
        if (bi >= 0) sendTo(s, g, it, bi);
        else { it.st = 'back'; it.tw = 0; it.fromX = x; it.fromY = y; }
      }
    },

    render(ctx, s, g) {
      const t = g.t, c = s.correct / GOAL;
      A.bg(ctx, 'sky', t);
      drawCity(ctx, s, t, c);
      A.mascot(ctx, 'panda', 730, 128, 26, { mood: s.mood, t, wave: s.mood === 'cheer' });
      drawBelt(ctx, s);
      const hov = s.drag ? binAt(s, s.drag.x, s.drag.y) : -1;
      for (let i = 0; i < s.nBins; i++) drawBin(ctx, s, i, t, i === hov);
      if (g.state === 'playing') {
        const r = binRect(s.nBins, s.cur);
        K.rr(ctx, r.slotX + 2, BIN_TOP - 30, r.slotW - 4, 150, 18); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.stroke(); ctx.setLineDash([]);
      }
      const fr = front(s);
      for (const it of s.items) {
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(it.x, it.st === 'belt' ? BELT_Y + 22 : it.y + 26, 22, 6, 0, 0, TAU); ctx.fill();
        const big = it.st === 'drag' ? 1.2 : it === fr ? 1.08 : 1;
        A.emoji(ctx, it.e, it.x, it.y, 52 * big, { shadow: false, rotate: it.st === 'drag' ? Math.sin(t * 9) * 0.12 : Math.sin(t * 3 + it.ph) * 0.05 });
      }
      for (const it of [fr, s.drag]) if (it) {
        K.text(ctx, it.n[0].toUpperCase() + it.n.slice(1), clamp(it.x, 90, W - 90), it.st === 'drag' ? it.y - 44 : BELT_Y - 46, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.9)', strokeW: 5, weight: 700 });
      }
      if (fr && !s.drag) { ctx.strokeStyle = `rgba(255,214,64,${0.6 + Math.sin(t * 8) * 0.3})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(fr.x, fr.y, 36, 0, TAU); ctx.stroke(); }

      K.panel(ctx, 14, 58, 772, 28, { fill: 'rgba(20,30,70,.55)', radius: 14, shadow: false });
      K.rr(ctx, 24, 66, 752, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
      K.rr(ctx, 24, 66, Math.max(12, 752 * clamp(c, 0, 1)), 12, 6); ctx.fillStyle = '#7bd88f'; ctx.fill();
      K.text(ctx, `🏙️ Ciudad limpia ${s.correct} / ${GOAL}`, 400, 73, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.85)', strokeW: 4, weight: 700 });
      const note = s.msg ? s.msg.text : s.hint > 0 && g.state === 'playing' ? `Arrastra cada residuo a su contenedor (o pulsa 1–${s.nBins})` : '';
      if (note) {
        ctx.save(); ctx.globalAlpha = s.msg ? Math.min(1, s.msg.t) : Math.min(1, s.hint);
        K.panel(ctx, 80, 264, 640, 58, { fill: s.msg ? 'rgba(255,244,214,.97)' : 'rgba(255,255,255,.93)', radius: 16, shadow: false });
        K.paragraph(ctx, note, W / 2, 284, 600, { size: 20, color: s.msg ? '#7a4a00' : '#24406b', lineHeight: 24 });
        ctx.restore();
      }
      g.ui.hud({ score: s.score, level: s.level, lives: s.hearts, maxLives: MAX_HEARTS, best: g.bestValue || undefined });
    }
  });
};
