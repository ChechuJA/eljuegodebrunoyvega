// Escuela de teclas · curso de mecanografía por lecciones (6–10 años).
// Mapa de lecciones, teclado coloreado por dedos, manos dibujadas y estrellas según la precisión. Nunca hay "game over".
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const PROGRESS_KEY = 'escuelaTeclasProgress';
  const NAVY = '#2b3a67';
  const SHORT_WORDS = K.data.palabras.cortas.filter(w => w.length <= 5);
  const ENE_WORDS = ['niño', 'piña', 'araña', 'montaña', 'cumpleaños', 'castaña', 'mañana', 'sueño', 'pequeño', 'otoño', 'camión', 'árbol', 'corazón', 'año'];
  const CHEERS = ['¡Bien!', '¡Genial!', '¡Muy bien!', '¡Sigue así!', '¡Perfecto!'];
  const NODE_COLORS = ['#ff6b6b', '#ff9f43', '#f7b731', '#20bf6b', '#0fb9b1', '#4b7bec', '#8854d0', '#e84393', '#2d98da'];

  const LESSONS = [
    { title: 'Mano izquierda', keys: 'asdf', hint: 'Los dedos descansan sobre A S D F.', lines: () => ['asdf', 'fdsa', 'afsd', 'sfda', 'dasf'] },
    { title: 'Mano derecha', keys: 'jklñ', hint: 'El índice va en la J y el meñique en la Ñ.', lines: () => ['jklñ', 'ñlkj', 'jlkñ', 'kñjl', 'lñjk'] },
    { title: 'Fila base', keys: 'asdfghjklñ', hint: 'La G y la H las alcanzan los índices.', lines: () => ['asdfg', 'hjklñ', 'ala sal', 'gafas', 'falda', 'salsa'] },
    { title: 'Fila de arriba (izq.)', keys: 'qwert', hint: 'Estira el dedo hacia arriba y vuelve a la fila base.', lines: () => ['qwert', 'trewq', 'fresa', 'tarde', 'arte', 'tres'] },
    { title: 'Fila de arriba (der.)', keys: 'yuiop', hint: 'Estira el dedo hacia arriba y vuelve a la fila base.', lines: () => ['yuiop', 'poiuy', 'yoyo', 'pulpo', 'hijo', 'mono'] },
    { title: 'Fila de abajo', keys: 'zxcvbnm', hint: 'Los dedos se encogen hacia abajo.', lines: () => ['zxcvb', 'bnm', 'xzcv', 'mnbv', 'cama', 'nube'] },
    { title: 'Mezclas', keys: 'qazwsxedc', hint: 'Teclas de todas las filas, ¡atento a los dedos!', lines: () => ['qazwsx', 'edcrfv', 'tgbyhn', 'ujmiko', 'olpñ'] },
    { title: 'Palabras sencillas', keys: '', badge: '📖 Palabras', hint: 'Escribe cada palabra letra a letra.', lines: () => K.shuffle(SHORT_WORDS).slice(0, 6) },
    { title: 'Palabras con Ñ', keys: '', badge: '🌟 Ñ y tildes', hint: 'Las tildes no hacen falta, pero la Ñ sí.', lines: () => K.shuffle(ENE_WORDS).slice(0, 6) }
  ];

  const NODES = [0, 1, 2, 3, 4].map(i => ({ x: 90 + i * 155, y: 158 }))
    .concat([0, 1, 2, 3].map(i => ({ x: 710 - i * 155, y: 288 })));
  const DIPLOMA = { x: 90, y: 288 };

  // ---------- utilidades ----------
  const norm = ch => { const c = String(ch).toLowerCase(); return c === 'ñ' ? 'ñ' : K.noAccent(c); };
  const loadStars = () => {
    const arr = String(K.store.get(PROGRESS_KEY, '')).split(',').map(n => K.clamp(parseInt(n, 10) || 0, 0, 3));
    while (arr.length < LESSONS.length) arr.push(0);
    return arr.slice(0, LESSONS.length);
  };
  const totalStars = s => s.stars.reduce((a, b) => a + b, 0);
  const isOpen = (s, i) => i === 0 || s.stars[i - 1] > 0;
  const allDone = s => s.stars.every(v => v > 0);
  const firstPending = s => { const i = s.stars.findIndex(v => v === 0); return i < 0 ? LESSONS.length - 1 : i; };

  function fingerText(ch) {
    if (ch === ' ') return 'Pulsa la barra espaciadora con el pulgar';
    const f = A.fingerOf(ch);
    const name = ch.toUpperCase();
    return f ? `Pulsa la ${name} con el dedo ${f.finger} de la mano ${f.hand}` : `Pulsa la tecla ${name}`;
  }

  function tileLayout(n) {
    const gap = 8, tw = Math.min(56, (640 - gap * (n - 1)) / n);
    return { gap, tw, th: 62, x0: W / 2 - (n * tw + (n - 1) * gap) / 2, y0: 100 };
  }
  function tileCenter(n, i) {
    const l = tileLayout(n);
    return { x: l.x0 + i * (l.tw + l.gap) + l.tw / 2, y: l.y0 + l.th / 2 };
  }

  // ---------- flujo ----------
  function setScene(s, name) { s.scene = name; s.sceneT = 0; }

  function startLesson(s, g, idx) {
    if (!isOpen(s, idx)) return;
    const lines = LESSONS[idx].lines();
    s.idx = idx;
    s.lesson = { lines, line: 0, pos: 0, correct: 0, errors: 0, time: 0, started: false, cheer: 0, shake: 0, bad: 0, lineAnim: 0, pressKey: '', pressT: 0, total: lines.reduce((a, l) => a + l.length, 0) };
    setScene(s, 'lesson');
    g.sound.play('whoosh');
    g.say(`Lección ${idx + 1}: ${LESSONS[idx].title}.`);
  }

  function toMap(s, g) {
    s.sel = isOpen(s, s.idx) ? s.idx : firstPending(s);
    setScene(s, 'map');
    g.say('Mapa de lecciones.');
  }

  function finishLesson(s, g) {
    const L = s.lesson, idx = s.idx;
    const acc = L.correct / Math.max(1, L.correct + L.errors);
    const stars = acc >= 0.93 ? 3 : acc >= 0.8 ? 2 : 1;
    const before = s.stars[idx], wasDone = allDone(s);
    s.stars[idx] = Math.max(before, stars);
    K.store.set(PROGRESS_KEY, s.stars.join(','));
    g.setBest(totalStars(s));
    g.loadBest();
    s.result = { idx, stars, acc, errors: L.errors, time: L.time, gain: s.stars[idx] - before, graduated: !wasDone && allDone(s) };
    setScene(s, 'result');
    g.sound.play(stars === 3 ? 'win' : 'great');
    g.fx.confetti({ count: stars === 3 ? 90 : 45 });
    g.say(`Lección terminada con ${stars} estrellas.`);
  }

  function typeChar(e, s, g) {
    const L = s.lesson, line = L.lines[L.line], target = line[L.pos];
    L.started = true;
    const c = tileCenter(line.length, L.pos);
    if (norm(e.key) === norm(target)) {
      L.correct++; L.pos++; L.cheer = 0.55; L.bad = 0; L.pressKey = target; L.pressT = 0.14;
      g.fx.burst(c.x, c.y, { count: 9, colors: ['#ffe066', '#7be0a2', '#ffffff'], speed: 70, life: 0.6, size: 7 });
      if (L.pos >= line.length) {
        if (L.line + 1 < L.lines.length) {
          L.line++; L.pos = 0; L.lineAnim = 0;
          g.fx.float(W / 2, 220, K.pick(CHEERS), '#fff2a8', 34);
          g.sound.play('good');
        } else finishLesson(s, g);
      } else g.sound.play('pop');
    } else {
      L.errors++; L.shake = 0.35; L.bad = 0.7;
      g.fx.float(c.x, c.y + 70, '¡Casi!', '#ffd7a8', 30);
      g.sound.play('bad');
    }
  }

  // ---------- dibujo ----------
  function stars3(ctx, x, y, n, r, gap) {
    for (let i = 0; i < 3; i++) K.star(ctx, x + (i - 1) * gap, y, r, i < n ? '#ffd23f' : '#dbe2f0', i < n ? '#b87d00' : '#aab5cf');
  }

  function drawTile(ctx, ch, x, y, w, h, kind, t) {
    const fill = { done: '#7be0a2', now: '#ffe066', next: '#fffdf5', bad: '#ff9d8f' }[kind];
    ctx.save();
    if (kind === 'now') { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 16; }
    K.rr(ctx, x, y + 6, w, h, 12); ctx.fillStyle = K.shade(fill, -0.3); ctx.fill();
    K.rr(ctx, x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = kind === 'now' || kind === 'bad' ? 4 : 2.5;
    ctx.strokeStyle = kind === 'bad' ? '#d62839' : kind === 'now' ? '#ff7a59' : 'rgba(40,60,90,.3)';
    ctx.stroke();
    ctx.restore();
    if (ch === ' ') {
      ctx.save(); ctx.strokeStyle = kind === 'done' ? '#1b7a47' : NAVY; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(x + w * 0.2, y + h * 0.42); ctx.lineTo(x + w * 0.2, y + h * 0.66); ctx.lineTo(x + w * 0.8, y + h * 0.66); ctx.lineTo(x + w * 0.8, y + h * 0.42); ctx.stroke();
      ctx.restore();
    } else {
      K.text(ctx, ch.toUpperCase(), x + w / 2, y + h / 2 + 2, { size: Math.min(40, w * 0.8), color: kind === 'done' ? '#fff' : NAVY, stroke: kind === 'done' ? '#1b7a47' : null, strokeW: 5, weight: 700 });
    }
    if (kind === 'done') K.text(ctx, '✔', x + w - 11, y + 11, { size: 16, color: '#1b7a47', weight: 700 });
  }

  function drawBoard(ctx, s, g) {
    const L = s.lesson, line = L.lines[L.line], n = line.length, lay = tileLayout(n);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    K.rr(ctx, 56, 58, 688, 136, 18);
    const wood = ctx.createLinearGradient(0, 58, 0, 194); wood.addColorStop(0, '#c58b4e'); wood.addColorStop(1, '#8f5d2c');
    ctx.fillStyle = wood; ctx.fill();
    ctx.restore();
    K.rr(ctx, 66, 68, 668, 116, 12);
    const green = ctx.createLinearGradient(0, 68, 0, 184); green.addColorStop(0, '#2f8a63'); green.addColorStop(1, '#216a4c');
    ctx.fillStyle = green; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    [[170, 150, 70, 14, -0.2], [580, 160, 90, 12, 0.15], [380, 90, 60, 9, 0.1]].forEach(([x, y, rx, ry, a]) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill(); });
    ctx.save(); K.rr(ctx, 96, 190, 608, 10, 5); ctx.fillStyle = '#7a4f26'; ctx.fill(); ctx.restore();
    K.rr(ctx, 600, 184, 38, 9, 4); ctx.fillStyle = '#fff'; ctx.fill();
    K.rr(ctx, 650, 180, 36, 14, 4); ctx.fillStyle = '#e63946'; ctx.fill();
    K.text(ctx, `${s.idx + 1} · ${LESSONS[s.idx].title}`, 84, 81, { size: 20, align: 'left', color: '#ffe9a8', weight: 700 });
    K.text(ctx, `Línea ${L.line + 1} de ${L.lines.length}`, 716, 81, { size: 20, align: 'right', color: '#d8f5e6', weight: 600 });
    const slide = K.easeOutCubic(K.clamp(L.lineAnim / 0.3, 0, 1));
    for (let i = 0; i < n; i++) {
      const done = i < L.pos, now = i === L.pos;
      let x = lay.x0 + i * (lay.tw + lay.gap), y = lay.y0 + (1 - slide) * 18;
      let kind = done ? 'done' : now ? (L.shake > 0 ? 'bad' : 'now') : 'next';
      if (now) { y -= Math.abs(Math.sin(g.t * 5)) * 4; if (L.shake > 0) x += Math.sin(L.shake * 70) * 5 * (L.shake / 0.35); }
      ctx.save(); ctx.globalAlpha = slide; drawTile(ctx, line[i], x, y, lay.tw, lay.th, kind, g.t); ctx.restore();
    }
  }

  function drawHand(ctx, cx, cy, side, finger, active, t) {
    const dir = side === 'I' ? 1 : -1;
    const defs = [
      { n: 'pulgar', dx: 50, by: 40, len: 40, w: 21, a: 1.0 },
      { n: 'meñique', dx: -40, by: 8, len: 44, w: 17, a: -0.16 },
      { n: 'anular', dx: -20, by: 6, len: 58, w: 19, a: -0.06 },
      { n: 'corazón', dx: 0, by: 5, len: 66, w: 20, a: 0 },
      { n: 'índice', dx: 21, by: 6, len: 58, w: 19, a: 0.07 }
    ];
    ctx.save(); ctx.translate(cx, cy); ctx.scale(0.85 * dir, 0.85);
    ctx.globalAlpha = active ? 1 : 0.5; ctx.lineJoin = 'round';
    defs.forEach(f => {
      const on = active && f.n === finger, grow = on ? 1.22 : 1, up = on ? -Math.abs(Math.sin(t * 7)) * 8 : 0;
      const col = A.fingerColors[f.n];
      ctx.save(); ctx.translate(f.dx, f.by); ctx.rotate(f.a);
      if (on) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 20; }
      K.rr(ctx, -f.w / 2, -f.len * grow + up, f.w, f.len * grow + 18, f.w / 2);
      ctx.fillStyle = on ? col : K.shade(col, 0.4); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = on ? 4 : 2; ctx.strokeStyle = on ? NAVY : 'rgba(110,80,50,.35)'; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.ellipse(0, -f.len * grow + up + f.w * 0.55, f.w * 0.3, f.w * 0.24, 0, 0, TAU); ctx.fill();
      ctx.restore();
    });
    K.rr(ctx, -50, 0, 100, 62, 26);
    const skin = ctx.createLinearGradient(0, 0, 0, 62); skin.addColorStop(0, '#ffe3c4'); skin.addColorStop(1, '#ffcfa0');
    ctx.fillStyle = skin; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(140,95,55,.5)'; ctx.stroke();
    ctx.restore();
  }

  function drawLesson(ctx, s, g) {
    const L = s.lesson, line = L.lines[L.line], target = line[L.pos] || line[line.length - 1];
    const info = A.fingerOf(target);
    A.bg(ctx, 'paper', g.t);
    drawBoard(ctx, s, g);
    K.text(ctx, fingerText(target), W / 2, 214, { size: 22, color: NAVY, stroke: 'rgba(255,255,255,.95)', strokeW: 6, weight: 700 });
    K.panel(ctx, 154, 228, 492, 196, { fill: 'rgba(255,255,255,.6)', stroke: null, radius: 18 });
    A.keyboard(ctx, 160, 233, 480, { highlight: target, pressed: L.pressT > 0 ? L.pressKey : null });
    drawHand(ctx, 66, 348, 'I', info && info.finger, !!info && info.hand === 'izquierda', g.t);
    drawHand(ctx, 734, 348, 'D', info && info.finger, !!info && info.hand === 'derecha', g.t);
    K.text(ctx, 'Mano izquierda', 70, 258, { size: 18, color: NAVY, stroke: 'rgba(255,255,255,.9)', strokeW: 5, weight: 700 });
    K.text(ctx, 'Mano derecha', 730, 258, { size: 18, color: NAVY, stroke: 'rgba(255,255,255,.9)', strokeW: 5, weight: 700 });

    const done = L.lines.slice(0, L.line).reduce((a, l) => a + l.length, 0) + L.pos;
    K.text(ctx, `Lección ${s.idx + 1} · ${done} de ${L.total} teclas`, W / 2, 440, { size: 18, color: NAVY, stroke: 'rgba(255,255,255,.9)', strokeW: 5, weight: 700 });
    K.rr(ctx, 200, 454, 400, 18, 9); ctx.fillStyle = 'rgba(43,58,103,.18)'; ctx.fill();
    if (done > 0) { K.rr(ctx, 200, 454, Math.max(18, 400 * done / L.total), 18, 9); ctx.fillStyle = '#34b36b'; ctx.fill(); }
    K.rr(ctx, 200, 454, 400, 18, 9); ctx.lineWidth = 2.5; ctx.strokeStyle = NAVY; ctx.stroke();

    g.ui.button('map', 14, 432, 150, 56, '🗺 Mapa · Tab', { color: '#8a6bd6', size: 20, onClick: () => toMap(s, g) });
    A.mascot(ctx, 'buho', 744, 458, 22, { mood: L.shake > 0 ? 'wow' : L.cheer > 0 ? 'cheer' : 'happy', t: g.t, wave: L.cheer > 0, flip: true });
    g.ui.hud({ score: totalStars(s), level: `Lección ${s.idx + 1}`, best: g.bestValue || undefined });
  }

  function drawNode(ctx, s, g, i) {
    const p = NODES[i], open = isOpen(s, i), done = s.stars[i] > 0, sel = s.sel === i;
    const col = open ? NODE_COLORS[i] : '#aab3c5', r = 34 + (sel ? Math.sin(g.t * 5) * 2 : 0);
    ctx.save();
    ctx.fillStyle = 'rgba(30,40,80,.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.95, r * 0.95, r * 0.3, 0, 0, TAU); ctx.fill();
    if (sel) {
      const halo = ctx.createRadialGradient(p.x, p.y, r, p.x, p.y, r + 22);
      halo.addColorStop(0, 'rgba(255,255,255,.95)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y, r + 22, 0, TAU); ctx.fill();
    }
    const grad = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    grad.addColorStop(0, K.shade(col, 0.45)); grad.addColorStop(1, col);
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = open ? K.shade(col, -0.35) : '#7d869b'; ctx.beginPath(); ctx.arc(p.x, p.y, r + 2.5, 0, TAU); ctx.stroke();
    ctx.restore();
    if (open) K.text(ctx, String(i + 1), p.x, p.y + 1, { size: 38, color: '#fff', stroke: K.shade(col, -0.4), strokeW: 6, weight: 700 });
    else A.emoji(ctx, '🔒', p.x, p.y + 2, 30, { shadow: false });
    if (done) { ctx.beginPath(); ctx.arc(p.x + 26, p.y - 26, 13, 0, TAU); ctx.fillStyle = '#34b36b'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); K.text(ctx, '✔', p.x + 26, p.y - 25, { size: 16, weight: 700 }); }
    stars3(ctx, p.x, p.y + r + 20, s.stars[i], 10, 24);
    if (sel) {
      const by = Math.sin(g.t * 6) * 5;
      ctx.save(); ctx.translate(p.x, p.y - r - 18 + by);
      ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(12, -10); ctx.lineTo(0, 8); ctx.closePath();
      ctx.fillStyle = '#ff4d6d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    }
  }

  function drawMap(ctx, s, g) {
    A.bg(ctx, 'sky', g.t);
    // camino
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const road = () => {
      ctx.beginPath(); ctx.moveTo(NODES[0].x, NODES[0].y);
      for (let i = 1; i < 5; i++) ctx.lineTo(NODES[i].x, NODES[i].y);
      ctx.quadraticCurveTo(786, 223, NODES[5].x, NODES[5].y);
      for (let i = 6; i < 9; i++) ctx.lineTo(NODES[i].x, NODES[i].y);
      ctx.lineTo(DIPLOMA.x, DIPLOMA.y);
    };
    road(); ctx.lineWidth = 38; ctx.strokeStyle = '#b98a55'; ctx.stroke();
    road(); ctx.lineWidth = 30; ctx.strokeStyle = '#f3d6a2'; ctx.stroke();
    road(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.setLineDash([14, 12]); ctx.stroke();
    ctx.restore();
    // cartel
    K.panel(ctx, 250, 14, 300, 46, { fill: '#ffffff', stroke: '#6c5ce7', radius: 23, lineWidth: 4 });
    K.text(ctx, '🎓 Escuela de teclas', W / 2, 38, { size: 26, color: '#4a3bb5', weight: 700 });
    K.text(ctx, 'Elige una lección con ← → o con el ratón', W / 2, 76, { size: 20, color: NAVY, stroke: 'rgba(255,255,255,.95)', strokeW: 6, weight: 700 });
    for (let i = 0; i < LESSONS.length; i++) drawNode(ctx, s, g, i);
    // diploma
    const ok = allDone(s);
    ctx.save();
    if (ok) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 26; }
    K.rr(ctx, DIPLOMA.x - 36, DIPLOMA.y - 36, 72, 72, 22); ctx.fillStyle = ok ? '#ffe066' : '#d8deea'; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
    A.emoji(ctx, '🎓', DIPLOMA.x, DIPLOMA.y + 2, 40, { alpha: ok ? 1 : 0.45, rotate: ok ? Math.sin(g.t * 3) * 0.12 : 0 });
    K.text(ctx, ok ? '¡Graduado!' : 'Diploma', DIPLOMA.x, DIPLOMA.y + 56, { size: 18, color: NAVY, stroke: 'rgba(255,255,255,.95)', strokeW: 5, weight: 700 });

    // ficha de la lección elegida
    const L = LESSONS[s.sel];
    K.panel(ctx, 30, 364, 740, 128, { fill: 'rgba(255,255,255,.95)', radius: 24 });
    A.mascot(ctx, 'buho', 88, 428, 34, { mood: 'happy', t: g.t, body: false });
    K.text(ctx, `Lección ${s.sel + 1} · ${L.title}`, 142, 392, { size: 28, align: 'left', color: NAVY, weight: 700 });
    if (L.keys) {
      L.keys.split('').forEach((ch, k) => {
        const f = A.fingerOf(ch);
        A.keycap(ctx, 142 + k * 36, 410, 32, 36, ch.toUpperCase(), { fill: f ? f.color : '#fff', size: 20 });
      });
    } else {
      K.text(ctx, L.badge, 142, 428, { size: 24, align: 'left', color: '#4a3bb5', weight: 700 });
    }
    K.text(ctx, L.hint, 142, 470, { size: 19, align: 'left', color: '#5a6b99' });
    g.ui.button('go', 588, 400, 164, 56, '▶ Empezar', { color: '#34b36b', key: '⏎', onClick: () => startLesson(s, g, s.sel) });
    if (!K.store.available) K.text(ctx, 'Tu progreso no se guardará en este navegador', 670, 476, { size: 16, color: '#b45309', weight: 700 });
    g.ui.hud({ score: totalStars(s), best: g.bestValue || undefined });
  }

  function drawResult(ctx, s, g) {
    const R = s.result, a = K.easeOutCubic(K.clamp(s.sceneT / 0.4, 0, 1));
    A.bg(ctx, 'sky', g.t);
    ctx.fillStyle = 'rgba(20,30,70,.4)'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(0, (1 - a) * 40); ctx.globalAlpha = a;
    K.panel(ctx, 150, 58, 500, 396, { fill: 'rgba(255,255,255,.97)' });
    const title = R.graduated ? '¡Eres un campeón del teclado!' : R.stars === 3 ? '¡Lección perfecta!' : R.stars === 2 ? '¡Muy bien!' : '¡Lección superada!';
    K.text(ctx, title, W / 2, 108, { size: R.graduated ? 30 : 42, color: NAVY, weight: 700 });
    const sub = R.graduated ? '¡Has terminado todas las lecciones! 🎓' : R.errors === 0 ? 'Sin ningún fallo. ¡Qué manos!' : R.errors === 1 ? 'Solo un fallo. ¡Casi perfecto!' : `${R.errors} fallos. Cada vez saldrá mejor.`;
    K.text(ctx, sub, W / 2, 150, { size: 22, color: '#5a6b99' });
    for (let i = 0; i < 3; i++) {
      const pop = K.easeOutBack(K.clamp((s.sceneT - 0.25 - i * 0.2) / 0.35, 0, 1));
      ctx.save(); ctx.translate(W / 2 + (i - 1) * 86, 222); ctx.scale(pop, pop);
      K.star(ctx, 0, 0, i === 1 ? 40 : 34, i < R.stars ? '#ffd23f' : '#dfe5f2', i < R.stars ? '#c98a00' : '#bcc6dc');
      ctx.restore();
    }
    K.text(ctx, `Precisión: ${Math.round(R.acc * 100)}%`, W / 2, 292, { size: 28, color: NAVY, weight: 700 });
    K.text(ctx, `Tiempo: ${Math.round(R.time)} s`, W / 2, 326, { size: 22, color: '#5a6b99' });
    K.text(ctx, R.gain > 0 ? `⭐ +${R.gain} ${R.gain === 1 ? 'estrella nueva' : 'estrellas nuevas'} · Total: ${totalStars(s)}` : `⭐ Total: ${totalStars(s)} estrellas`, W / 2, 358, { size: 22, color: '#d97706', weight: 700 });
    const last = R.idx >= LESSONS.length - 1;
    g.ui.button('next', 165, 384, 150, 56, last ? '🎓 Mapa' : '➡ Siguiente', { color: '#34b36b', size: 20, key: '⏎', onClick: () => (last ? toMap(s, g) : startLesson(s, g, R.idx + 1)) });
    g.ui.button('again', 325, 384, 150, 56, '🔁 Repetir', { color: '#5c7cff', size: 20, key: 'R', onClick: () => startLesson(s, g, R.idx) });
    g.ui.button('mapa', 485, 384, 150, 56, '🗺 Mapa', { color: '#8a6bd6', size: 20, key: 'M', onClick: () => toMap(s, g) });
    ctx.restore();
    A.mascot(ctx, 'bruno', 70, 330, 44, { mood: 'cheer', t: g.t, wave: true });
    A.mascot(ctx, 'vega', 730, 330, 44, { mood: 'cheer', t: g.t + 1, wave: true, flip: true });
    g.ui.hud({ score: totalStars(s), best: g.bestValue || undefined });
  }

  return K.start({
    id: 'escuela-teclas', title: 'Escuela de teclas', typing: true, countdown: false,
    best: { key: 'escuelaTeclasStars' },
    init: () => {
      const s = { scene: 'map', sceneT: 0, stars: loadStars(), sel: 0, idx: 0, lesson: null, result: null };
      s.sel = firstPending(s);
      return s;
    },
    update(s, dt) {
      s.sceneT += dt;
      const L = s.lesson;
      if (s.scene === 'lesson' && L) {
        if (L.started) L.time += dt;
        L.cheer = Math.max(0, L.cheer - dt); L.shake = Math.max(0, L.shake - dt); L.bad = Math.max(0, L.bad - dt);
        L.pressT = Math.max(0, L.pressT - dt); L.lineAnim += dt;
      }
    },
    onKey(e, s, g) {
      const k = e.key;
      if (s.scene === 'map') {
        if (k === 'ArrowRight' || k === 'ArrowDown') { moveSel(s, 1); g.sound.play('tick'); }
        else if (k === 'ArrowLeft' || k === 'ArrowUp') { moveSel(s, -1); g.sound.play('tick'); }
        else if (k === 'Enter' || k === ' ') startLesson(s, g, s.sel);
        else if (/^[1-9]$/.test(k)) {
          const i = Number(k) - 1;
          if (isOpen(s, i)) startLesson(s, g, i); else { g.sound.play('bad'); g.fx.float(W / 2, 330, '🔒 Termina antes la lección anterior', '#fff', 24); }
        }
      } else if (s.scene === 'lesson') {
        if (k === 'Tab') { e.preventDefault(); toMap(s, g); }
        else if (k.length === 1) typeChar(e, s, g);
      } else if (s.scene === 'result') {
        if (k === 'Enter' || k === ' ') {
          const R = s.result;
          if (R.idx >= LESSONS.length - 1) toMap(s, g); else startLesson(s, g, R.idx + 1);
        }
      }
    },
    onPointer(type, x, y, s, g) {
      if (s.scene !== 'map') return;
      const hit = NODES.findIndex(p => Math.hypot(p.x - x, p.y - y) < 40);
      if (type === 'move' && hit >= 0 && isOpen(s, hit)) s.sel = hit;
      if (type === 'down') {
        if (hit >= 0) {
          if (isOpen(s, hit)) { s.sel = hit; startLesson(s, g, hit); }
          else { g.sound.play('bad'); g.fx.float(NODES[hit].x, NODES[hit].y - 40, '🔒 Termina antes la anterior', '#fff', 22); }
        } else if (Math.hypot(DIPLOMA.x - x, DIPLOMA.y - y) < 40) {
          if (allDone(s)) { g.fx.confetti({ count: 60 }); g.sound.play('win'); }
          else { g.sound.play('bad'); g.fx.float(DIPLOMA.x + 60, DIPLOMA.y - 44, 'Completa todas las lecciones', '#fff', 22); }
        }
      }
    },
    render(ctx, s, g) {
      if (s.scene === 'lesson') drawLesson(ctx, s, g);
      else if (s.scene === 'result') drawResult(ctx, s, g);
      else drawMap(ctx, s, g);
      if (s.sceneT < 0.25) { ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - s.sceneT / 0.25)})`; ctx.fillRect(0, 0, W, H); }
    }
  });

  function moveSel(s, dir) {
    let i = s.sel;
    for (let k = 0; k < LESSONS.length; k++) {
      i = (i + dir + LESSONS.length) % LESSONS.length;
      if (isOpen(s, i)) break;
    }
    s.sel = i;
  }
};
