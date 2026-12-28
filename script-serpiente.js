// Serpiente · una serpiente simpática que come manzanas, crece y no se choca.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const W = K.W, H = K.H, TAU = K.TAU, clamp = K.clamp;
  const GW = 24, GH = 13, C = 32, FX = 16, FY = 70, FW = GW * C, FH = GH * C;
  const WIN_APPLES = 30;
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right' };
  const NOTES = [523, 659, 784, 1047, 1319];

  const wd = (d, n) => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
  const px = x => FX + (x + 0.5) * C;
  const py = y => FY + (y + 0.5) * C;

  function wrapPref() {
    const v = K.store.get('bv:snakeWrap', null);
    if (v !== null) return v === '1';
    return K.store.get('bv:age', 'all') !== '7-10';
  }

  function makeDecor() {
    const out = [];
    for (let i = 0; i < 26; i++) out.push({ x: FX + K.rnd(10, FW - 10), y: FY + K.rnd(10, FH - 10), c: K.pick(['#ffffff', '#ffd6e8', '#fff3a8']), k: K.rint(0, 1), r: K.rnd(2.4, 3.6) });
    return out;
  }

  function spawnApple(s) {
    const taken = new Set(s.snake.map(p => p.y * GW + p.x));
    const head = s.snake[0], free = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (taken.has(y * GW + x)) continue;
      if (Math.abs(wd(x - head.x, GW)) + Math.abs(wd(y - head.y, GH)) < 3) continue;
      free.push({ x, y });
    }
    s.apple = free.length ? K.pick(free) : null;
    s.appleBorn = s.t;
  }

  function turn(s, name) {
    const d = DIRS[name], last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
    if ((d.x === -last.x && d.y === -last.y) || (d.x === last.x && d.y === last.y)) return;
    if (s.queue.length < 2) s.queue.push(d);
  }

  function toggleBorders(s, g) {
    s.wrap = !s.wrap;
    K.store.set('bv:snakeWrap', s.wrap ? '1' : '0');
    g.sound.play('click');
    g.fx.float(W / 2, 120, s.wrap ? 'Los bordes te devuelven' : 'Los bordes son muros', '#fff', 26);
  }

  function finish(s, g, won) {
    const stars = won ? 3 : s.apples >= 20 ? 3 : s.apples >= 12 ? 2 : s.apples >= 5 ? 1 : 0;
    g.finish({
      title: won ? '¡Serpiente gigante!' : stars ? '¡Ñam ñam!' : '¡Casi!',
      win: won || stars > 0,
      subtitle: won ? '¡Has llenado de manzanas tu barriga!' : `Has comido ${s.apples} manzanas. ¡Una más y mejor!`,
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['Manzanas', s.apples]]
    });
  }

  function die(s, g) {
    s.phase = 'dying'; s.deadT = 1.1; s.moving = false; s.acc = 1;
    g.fx.shake(7, 0.35); g.sound.play('bad');
    const h = s.snake[0];
    g.fx.burst(px(h.x), py(h.y), { colors: ['#ffffff', '#ffd23f', '#7bd88f'], count: 14, speed: 120, shape: 's' });
  }

  function tick(s, g) {
    if (s.queue.length) s.dir = s.queue.shift();
    const head = s.snake[0];
    let nx = head.x + s.dir.x, ny = head.y + s.dir.y;
    if (s.wrap) { nx = (nx + GW) % GW; ny = (ny + GH) % GH; }
    else if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) { die(s, g); return; }
    const eat = !!s.apple && nx === s.apple.x && ny === s.apple.y;
    const limit = eat ? s.snake.length : s.snake.length - 1;
    for (let i = 0; i < limit; i++) if (s.snake[i].x === nx && s.snake[i].y === ny) { die(s, g); return; }
    s.snake.unshift({ x: nx, y: ny });
    s.moving = true;
    if (!eat) { s.tailPrev = s.snake.pop(); return; }
    s.tailPrev = { x: s.snake[s.snake.length - 1].x, y: s.snake[s.snake.length - 1].y };
    s.apples++; s.score += 10; s.chomp = 0.25;
    s.speed = Math.min(9.5, 5 + s.apples * 0.2);
    s.bulges.push(g.t);
    g.fx.burst(px(nx), py(ny), { colors: ['#ff5d73', '#ffffff', '#7bd88f'], count: 12, speed: 100, size: 8 });
    g.fx.float(px(nx), py(ny) - 14, '+10', '#fff', 26);
    g.sound.noteFreq(NOTES[s.apples % NOTES.length], 0.12);
    if (s.apples % 5 === 0) {
      s.level++;
      g.fx.float(W / 2, 200, '¡Más rápido!', '#ffe066', 34);
      g.sound.play('great');
    }
    if (s.apples >= WIN_APPLES) { s.phase = 'over'; finish(s, g, true); return; }
    spawnApple(s);
  }

  function init(g) {
    const s = {
      t: 0, score: 0, apples: 0, level: 1, speed: 5, acc: 0, moving: false, dir: DIRS.right, queue: [],
      snake: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }], tailPrev: { x: 5, y: 6 }, apple: null, appleBorn: 0,
      wrap: wrapPref(), phase: 'play', deadT: 0, chomp: 0, pd: null, bulges: [], decor: makeDecor()
    };
    spawnApple(s);
    g.say('Come manzanas sin chocar.');
    return s;
  }

  function update(s, dt, g) {
    s.t += dt;
    if (s.chomp > 0) s.chomp -= dt;
    s.bulges = s.bulges.filter(t0 => g.t - t0 < 2.2);
    if (s.phase === 'dying') {
      s.deadT -= dt;
      if (s.deadT <= 0) { s.phase = 'over'; finish(s, g, false); }
      return;
    }
    if (s.phase !== 'play') return;
    s.acc += dt * s.speed;
    let guard = 0;
    while (s.acc >= 1 && s.phase === 'play' && guard++ < 3) { s.acc -= 1; tick(s, g); }
  }

  function pathPoints(s) {
    const S = s.snake, n = S.length, tau = s.moving ? s.acc : 1, P = [];
    for (let k = 0; k < n; k++) {
      const prev = k < n - 1 ? S[k + 1] : s.tailPrev;
      P.push({ x: S[k].x - wd(S[k].x - prev.x, GW) * (1 - tau), y: S[k].y - wd(S[k].y - prev.y, GH) * (1 - tau) });
    }
    for (let k = 1; k < n; k++) {
      P[k].x = P[k - 1].x + wd(P[k].x - P[k - 1].x, GW);
      P[k].y = P[k - 1].y + wd(P[k].y - P[k - 1].y, GH);
    }
    return P.map(p => ({ x: px(p.x), y: py(p.y) }));
  }

  function samplePath(P) {
    const out = [];
    let t = 0;
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k], b = P[k + 1], len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(len / 4));
      for (let i = 0; i < n; i++) out.push({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n, t: t + len * i / n });
      t += len;
    }
    const last = P[P.length - 1];
    out.push({ x: last.x, y: last.y, t });
    out.total = t || 1;
    return out;
  }

  function drawBody(ctx, smp, s, g, ox, oy) {
    const total = smp.total;
    const rad = p => {
      let r = 13.5 - 7.5 * Math.pow(p.t / total, 1.25);
      for (const t0 of s.bulges) { const d = (p.t - (g.t - t0) * 280) / 22; r += 3.6 * Math.exp(-d * d); }
      return r;
    };
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    for (let i = smp.length - 1; i >= 1; i -= 2) { ctx.beginPath(); ctx.ellipse(smp[i].x + 3, smp[i].y + 6, rad(smp[i]) + 1, rad(smp[i]) * 0.8, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#145c33';
    for (let i = smp.length - 1; i >= 1; i--) { ctx.beginPath(); ctx.arc(smp[i].x, smp[i].y, rad(smp[i]) + 2.6, 0, TAU); ctx.fill(); }
    for (let i = smp.length - 1; i >= 1; i--) {
      const p = smp[i], r = rad(p);
      ctx.fillStyle = Math.floor(p.t / 18) % 2 ? '#3ccf6f' : '#2fb862';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(p.x - r * 0.25, p.y - r * 0.35, r * 0.5, 0, TAU); ctx.fill(); }
      if (i % 9 === 4) { ctx.fillStyle = '#1c8f4b'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.55, r * 0.36, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.16, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }

  function drawHead(ctx, smp, s, g, ox, oy) {
    const h = smp[0], back = smp[Math.min(3, smp.length - 1)];
    const ang = Math.atan2(h.y - back.y, h.x - back.x);
    const dead = s.phase !== 'play';
    let ax = 0, ay = 0;
    if (s.apple) {
      const dx = px(s.apple.x) - h.x, dy = py(s.apple.y) - h.y, c = Math.cos(-ang), sn = Math.sin(-ang);
      const lx = dx * c - dy * sn, ly = dx * sn + dy * c, m = Math.hypot(lx, ly) || 1;
      ax = lx / m * 2.6; ay = ly / m * 2.6;
    }
    const near = s.apple && Math.abs(wd(s.apple.x - s.snake[0].x, GW)) + Math.abs(wd(s.apple.y - s.snake[0].y, GH)) <= 3;
    const bite = s.chomp > 0 ? 1 + Math.sin(s.chomp / 0.25 * Math.PI) * 0.16 : 1;
    ctx.save();
    ctx.translate(h.x + ox, h.y + oy); ctx.rotate(ang); ctx.scale(bite, bite);
    const tl = Math.sin(g.t * 5);
    if (!dead && tl > 0.1) {
      const L = 12 + tl * 10;
      ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(15 + L, 0); ctx.moveTo(15 + L, 0); ctx.lineTo(19 + L, -4.5); ctx.moveTo(15 + L, 0); ctx.lineTo(19 + L, 4.5); ctx.stroke();
    }
    ctx.fillStyle = '#145c33'; ctx.beginPath(); ctx.ellipse(3, 0, 21.5, 18.5, 0, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(-2, -6, 2, 3, 0, 20);
    gr.addColorStop(0, '#8cf5ad'); gr.addColorStop(1, '#2fb862');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(3, 0, 19, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1c8f4b';
    [[-6, 0, 4.6], [-1, -8, 3], [-1, 8, 3]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, TAU); ctx.fill(); });
    ctx.fillStyle = 'rgba(255,120,150,.55)';
    [-1, 1].forEach(side => { ctx.beginPath(); ctx.ellipse(1, side * 13, 4.4, 2.8, 0, 0, TAU); ctx.fill(); });
    [-1, 1].forEach(side => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#145c33'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(8, side * 8.2, 6.4, 0, TAU); ctx.fill(); ctx.stroke();
      if (dead) {
        ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(5.5, side * 8.2 - 2.6); ctx.lineTo(10.5, side * 8.2 + 2.6); ctx.moveTo(10.5, side * 8.2 - 2.6); ctx.lineTo(5.5, side * 8.2 + 2.6); ctx.stroke();
      } else {
        ctx.fillStyle = '#23233a'; ctx.beginPath(); ctx.arc(8.6 + ax, side * 8.2 + ay, 3.3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7.6 + ax, side * 8.2 + ay - 1.3, 1.2, 0, TAU); ctx.fill();
      }
    });
    ctx.strokeStyle = '#7a1736'; ctx.fillStyle = '#7a1736'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (dead) { ctx.arc(17, 0, 4, Math.PI * 0.5, Math.PI * 1.5, true); ctx.stroke(); }
    else if (near || s.chomp > 0) { ctx.ellipse(16, 0, 3.6, 5, 0, 0, TAU); ctx.fill(); }
    else { ctx.arc(11, 0, 6, -0.9, 0.9); ctx.stroke(); }
    ctx.restore();
  }

  function drawApple(ctx, s, g) {
    if (!s.apple) return;
    const x = px(s.apple.x), y = py(s.apple.y), age = s.t - s.appleBorn;
    const k = (age < 0.35 ? K.easeOutBack(clamp(age / 0.35, 0, 1)) : 1) * (1 + Math.sin(g.t * 5) * 0.05);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(1, 13, 11, 4, 0, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(-4, -5, 2, 0, 1, 14);
    gr.addColorStop(0, '#ff9aa8'); gr.addColorStop(0.5, '#ff4b62'); gr.addColorStop(1, '#c2223c');
    ctx.fillStyle = gr; ctx.strokeStyle = '#8f1430'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-5, 1, 9.5, 0, TAU); ctx.arc(5, 1, 9.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 2, 11, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6b3b1d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(1, -13, 4, -15); ctx.stroke();
    ctx.fillStyle = '#4cc65a'; ctx.strokeStyle = '#26803a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(8, -12, 7, 3.6, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-6, -3, 3, 4.6, 0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawField(ctx, s, g) {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#9fe068' : '#8fd45a';
      ctx.fillRect(FX + x * C, FY + y * C, C, C);
    }
    for (const d of s.decor) {
      ctx.fillStyle = d.c;
      if (d.k) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, d.r * 0.62, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.55, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.7, 0, TAU); ctx.fill(); }
    }
  }

  function drawBorder(ctx, s, g) {
    if (!s.wrap) {
      K.rr(ctx, FX - 6, FY - 6, FW + 12, FH + 12, 12);
      ctx.lineWidth = 13; ctx.strokeStyle = '#2e7d32'; ctx.stroke();
      ctx.lineWidth = 7; ctx.strokeStyle = '#4caf50'; ctx.stroke();
      ctx.fillStyle = '#66bb6a';
      for (let x = FX + 8; x < FX + FW; x += 22) { ctx.beginPath(); ctx.arc(x, FY - 6, 5, 0, TAU); ctx.arc(x + 6, FY + FH + 6, 5, 0, TAU); ctx.fill(); }
      for (let y = FY + 8; y < FY + FH; y += 22) { ctx.beginPath(); ctx.arc(FX - 6, y, 5, 0, TAU); ctx.arc(FX + FW + 6, y + 6, 5, 0, TAU); ctx.fill(); }
    } else {
      K.rr(ctx, FX - 4, FY - 4, FW + 8, FH + 8, 10);
      const gr = ctx.createLinearGradient(FX, FY, FX + FW, FY + FH);
      gr.addColorStop(0, '#5ce1ff'); gr.addColorStop(0.5, '#c07bff'); gr.addColorStop(1, '#ff7bd5');
      ctx.lineWidth = 8; ctx.strokeStyle = gr; ctx.globalAlpha = 0.5 + Math.sin(g.t * 3) * 0.2; ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.setLineDash([10, 12]); ctx.lineDashOffset = -g.t * 30; ctx.stroke(); ctx.setLineDash([]);
    }
  }

  function render(ctx, s, g) {
    A.bg(ctx, 'sky', g.t);
    ctx.save();
    K.rr(ctx, FX, FY, FW, FH, 8); ctx.clip();
    drawField(ctx, s, g);
    drawApple(ctx, s, g);
    const P = pathPoints(s), smp = samplePath(P);
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const p of P) { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y); }
    const shake = s.phase === 'dying' ? Math.sin(s.t * 50) * 2 : 0;
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const dx = ox * FW + shake, dy = oy * FH;
      if (maxx + dx + 20 < FX || minx + dx - 20 > FX + FW || maxy + dy + 20 < FY || miny + dy - 20 > FY + FH) continue;
      drawBody(ctx, smp, s, g, dx, dy);
      drawHead(ctx, smp, s, g, dx, dy);
      if (s.phase !== 'play') A.emoji(ctx, '💫', smp[0].x + dx + Math.cos(g.t * 6) * 14, smp[0].y + dy - 26 + Math.sin(g.t * 6) * 4, 24, { shadow: false });
    }
    ctx.restore();
    drawBorder(ctx, s, g);
    g.ui.hud({ score: s.score, level: `Nivel ${s.level}`, best: g.bestValue || undefined });
    g.ui.button('mode', 300, 8, 210, 56, s.wrap ? 'Bordes: pasan' : 'Bordes: muro', { color: s.wrap ? '#7a5cff' : '#e07b39', key: 'b', size: 20, onClick: () => toggleBorders(s, g) });
  }

  return K.start({
    id: 'serpiente', title: 'Serpiente',
    best: { key: 'snakeHigh', nameKey: 'snakeHighName' },
    init, update, render,
    onKey(e, s) {
      const d = KEYS[e.key];
      if (d && s.phase === 'play') turn(s, d);
    },
    onPointer(type, x, y, s) {
      if (s.phase !== 'play') return;
      if (type === 'down') { if (y < 66 && x > 296 && x < 514) return; s.pd = { x, y, moved: false }; return; }
      const pd = s.pd;
      if (!pd) return;
      if (type === 'move') {
        const dx = x - pd.x, dy = y - pd.y;
        if (Math.hypot(dx, dy) > 28) {
          turn(s, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
          pd.x = x; pd.y = y; pd.moved = true;
        }
      } else if (type === 'up') {
        if (!pd.moved) {
          const last = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
          const hx = px(s.snake[0].x), hy = py(s.snake[0].y);
          if (last.x !== 0) turn(s, y < hy ? 'up' : 'down');
          else turn(s, x < hx ? 'left' : 'right');
        }
        s.pd = null;
      }
    }
  });
};
