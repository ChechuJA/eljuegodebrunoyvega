// Dispara colores · apunta, lanza burbujas y explota los grupos de tres o más del mismo color.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const W = K.W, H = K.H, TAU = K.TAU, clamp = K.clamp;
  const R = 22, D = 44, RH = 38.1, COLS = 11, ROWS = 12;
  const X0 = 158, XR = X0 + COLS * D, Y0 = 84, TOPY = 62;
  const SX = 400, SY = 452, SWX = 226, SWY = 462;
  const LOSE_ROW = 9, LINE_Y = 413, MAX_AIM = 1.36, SPEED = 760;
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319];

  const COLORS = [
    { c: '#ff5d73', sym: 'heart', name: 'roja' },
    { c: '#ffc233', sym: 'star', name: 'amarilla' },
    { c: '#3ddc84', sym: 'ring', name: 'verde' },
    { c: '#4da8ff', sym: 'tri', name: 'azul' },
    { c: '#b57bff', sym: 'dia', name: 'morada' }
  ];
  const LEVELS = [
    { colors: 3, rows: 4, drop: 7 },
    { colors: 4, rows: 5, drop: 7 },
    { colors: 4, rows: 6, drop: 6 },
    { colors: 5, rows: 5, drop: 6 },
    { colors: 5, rows: 6, drop: 5 }
  ];

  const SPRITE = D + 10;
  function makeSprite(def) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = SPRITE * 2;
    const c = cv.getContext('2d');
    c.scale(2, 2); c.translate(SPRITE / 2, SPRITE / 2);
    const gr = c.createRadialGradient(-7, -8, 2, 0, 0, R);
    gr.addColorStop(0, K.shade(def.c, 0.7)); gr.addColorStop(0.45, def.c); gr.addColorStop(1, K.shade(def.c, -0.32));
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R - 1, 0, TAU); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = K.shade(def.c, -0.45); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, R - 6, 0.2 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(-8, -9, 6.5, 3.6, -0.75, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(9, 9, 2, 0, TAU); c.fill();
    const w = 'rgba(255,255,255,.62)';
    c.fillStyle = w; c.strokeStyle = w; c.lineWidth = 3; c.lineJoin = 'round';
    if (def.sym === 'heart') K.heart(c, 0, 1, 17, w, null);
    else if (def.sym === 'star') K.star(c, 0, 0, 8.5, w);
    else if (def.sym === 'ring') { c.beginPath(); c.arc(0, 0, 5.2, 0, TAU); c.stroke(); }
    else if (def.sym === 'tri') { c.beginPath(); c.moveTo(0, -7); c.lineTo(7, 5); c.lineTo(-7, 5); c.closePath(); c.fill(); }
    else { c.beginPath(); c.moveTo(0, -8); c.lineTo(6.5, 0); c.lineTo(0, 8); c.lineTo(-6.5, 0); c.closePath(); c.fill(); }
    return cv;
  }
  const sprites = COLORS.map(makeSprite);
  function drawBubble(ctx, x, y, i, sc = 1, alpha = 1) {
    const z = SPRITE * sc;
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(sprites[i], x - z / 2, y - z / 2, z, z);
    if (alpha < 1) ctx.globalAlpha = 1;
  }

  const deco = Array.from({ length: 16 }, (_, i) => ({ x: i % 2 ? K.rnd(24, 140) : K.rnd(660, 776), r: K.rnd(5, 13), v: K.rnd(14, 34), ph: i * 1.7 }));

  const off = (s, r) => ((r + s.par) & 1) === 1;
  const colsOf = (s, r) => off(s, r) ? COLS - 1 : COLS;
  const cellX = (s, r, c) => X0 + R + c * D + (off(s, r) ? R : 0);
  const cellY = r => Y0 + r * RH;

  function neighbors(s, r, c) {
    const out = [];
    const add = (rr, cc) => { if (rr >= 0 && rr < ROWS && cc >= 0 && cc < colsOf(s, rr)) out.push([rr, cc]); };
    add(r, c - 1); add(r, c + 1);
    if (off(s, r)) { add(r - 1, c); add(r - 1, c + 1); add(r + 1, c); add(r + 1, c + 1); }
    else { add(r - 1, c - 1); add(r - 1, c); add(r + 1, c - 1); add(r + 1, c); }
    return out;
  }

  function presentColors(s) {
    const set = new Set();
    for (const row of s.rows) for (const cell of row) if (cell) set.add(cell.i);
    return [...set];
  }
  function pickColor(s) { const p = presentColors(s); return p.length ? K.pick(p) : 0; }
  function fixLoaded(s) {
    const p = presentColors(s);
    if (!p.length) return;
    if (!p.includes(s.cur)) s.cur = K.pick(p);
    if (!p.includes(s.next)) s.next = K.pick(p);
  }

  function startLevel(s, g, idx) {
    const def = LEVELS[idx];
    s.level = idx; s.par = 0;
    s.rows = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    s.pops = []; s.falls = []; s.rings = []; s.proj = null; s.misses = 0; s.slideY = 0; s.slideT = 0;
    for (let r = 0; r < def.rows; r++) {
      for (let c = 0; c < colsOf(s, r); c++) {
        if (r === def.rows - 1 && r > 1 && Math.random() < 0.1) continue;
        const near = neighbors(s, r, c).map(([rr, cc]) => s.rows[rr][cc]).filter(Boolean);
        const i = near.length && Math.random() < 0.5 ? K.pick(near).i : K.rint(0, def.colors - 1);
        s.rows[r][c] = { i, born: -9 };
      }
    }
    s.cur = pickColor(s); s.next = pickColor(s);
    s.phase = 'play';
    s.banner = { text: `Nivel ${idx + 1}`, sub: `${def.colors} colores`, age: 0 };
    g.say(`Nivel ${idx + 1}, burbujas de ${def.colors} colores.`);
  }

  function setMood(s, mood, secs) { s.mood = mood; s.moodT = secs; }

  function aimAt(s, x, y) {
    if (y > SY - 14) return;
    s.aim = clamp(Math.atan2(x - SX, SY - y), -MAX_AIM, MAX_AIM);
  }

  function touches(s, x, y) {
    for (let r = 0; r < ROWS; r++) {
      const row = s.rows[r], cy = cellY(r);
      if (Math.abs(cy - y) > D) continue;
      for (let c = 0; c < colsOf(s, r); c++) {
        if (!row[c]) continue;
        const dx = cellX(s, r, c) - x, dy = cy - y;
        if (dx * dx + dy * dy < 1600) return true;
      }
    }
    return false;
  }

  function snapCell(s, x, y) {
    let best = null, bd = 1e9;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < colsOf(s, r); c++) {
        if (s.rows[r][c]) continue;
        if (r > 0 && !neighbors(s, r, c).some(([rr, cc]) => s.rows[rr][cc])) continue;
        const dx = cellX(s, r, c) - x, dy = cellY(r) - y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { r, c }; }
      }
    }
    return best;
  }

  function trace(s, ang) {
    let x = SX, y = SY, dx = Math.sin(ang), dy = -Math.cos(ang), bounces = 0;
    const pts = [];
    for (let k = 0; k < 360; k++) {
      x += dx * 6; y += dy * 6;
      if (x < X0 + R) { x = X0 + R; dx = Math.abs(dx); bounces++; }
      else if (x > XR - R) { x = XR - R; dx = -Math.abs(dx); bounces++; }
      if (bounces > 2) return { pts, x, y, hit: false };
      if (y - R <= TOPY || touches(s, x, y)) return { pts, x, y, hit: true };
      if (k % 3 === 2) pts.push([x, y]);
    }
    return { pts, x, y, hit: false };
  }

  function fire(s, g) {
    if (s.phase !== 'play' || s.proj || s.slideT > 0) return;
    s.proj = { x: SX, y: SY, dx: Math.sin(s.aim), dy: -Math.cos(s.aim), i: s.cur, trail: [] };
    s.recoil = 0.2;
    g.sound.play('whoosh');
  }

  function swap(s, g) {
    if (s.phase !== 'play' || s.proj) return;
    [s.cur, s.next] = [s.next, s.cur];
    s.swapT = 0.25;
    g.sound.play('click');
  }

  function flood(s, r, c, color) {
    const seen = new Set([r * 100 + c]), out = [[r, c]];
    for (let k = 0; k < out.length; k++) {
      for (const [rr, cc] of neighbors(s, out[k][0], out[k][1])) {
        const cell = s.rows[rr][cc], key = rr * 100 + cc;
        if (cell && cell.i === color && !seen.has(key)) { seen.add(key); out.push([rr, cc]); }
      }
    }
    return out;
  }

  function findOrphans(s) {
    const seen = new Set(), queue = [];
    for (let c = 0; c < colsOf(s, 0); c++) if (s.rows[0][c]) { seen.add(c); queue.push([0, c]); }
    for (let k = 0; k < queue.length; k++) {
      for (const [rr, cc] of neighbors(s, queue[k][0], queue[k][1])) {
        const key = rr * 100 + cc;
        if (s.rows[rr][cc] && !seen.has(key)) { seen.add(key); queue.push([rr, cc]); }
      }
    }
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < colsOf(s, r); c++) if (s.rows[r][c] && !seen.has(r * 100 + c)) out.push([r, c]);
    return out;
  }

  function countBubbles(s) {
    let n = 0;
    for (const row of s.rows) for (const cell of row) if (cell) n++;
    return n;
  }

  function lowestRow(s) {
    for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < colsOf(s, r); c++) if (s.rows[r][c]) return r;
    return -1;
  }

  function land(s, g, p) {
    const cell = snapCell(s, p.x, p.y);
    s.proj = null;
    if (!cell) return;
    const { r, c } = cell;
    s.rows[r][c] = { i: p.i, born: s.t };
    g.sound.play('click');
    const group = flood(s, r, c, p.i);
    if (group.length >= 3) {
      const ox = cellX(s, r, c), oy = cellY(r);
      const items = group.map(([rr, cc]) => ({ rr, cc, x: cellX(s, rr, cc), y: cellY(rr), d: Math.hypot(cellX(s, rr, cc) - ox, cellY(rr) - oy) })).sort((a, b) => a.d - b.d);
      items.forEach((it, k) => {
        s.pops.push({ x: it.x, y: it.y, i: p.i, delay: 0.04 + k * 0.05, k });
        s.rows[it.rr][it.cc] = null;
      });
      const orphans = findOrphans(s);
      orphans.forEach(([rr, cc], k) => {
        s.falls.push({ x: cellX(s, rr, cc), y: cellY(rr), i: s.rows[rr][cc].i, delay: 0.1 + items.length * 0.05 + k * 0.03, vx: K.rnd(-70, 70), vy: -K.rnd(40, 150), rot: 0 });
        s.rows[rr][cc] = null;
      });
      const n = group.length, k = orphans.length;
      const pts = n * 10 + Math.max(0, n - 3) * 5 + k * 20;
      s.score += pts; s.popped += n + k;
      g.fx.float(ox, oy - 8, k ? `+${pts} ¡Caen!` : `+${pts}`, k ? '#ffe066' : '#fff', k ? 28 : 26);
      if (n >= 5 || k >= 3) { g.sound.play('great'); setMood(s, 'cheer', 1.2); } else setMood(s, 'happy', 0.8);
    } else {
      s.misses++;
    }
    fixLoaded(s);
    afterShot(s, g);
  }

  function afterShot(s, g) {
    if (countBubbles(s) === 0) { levelCleared(s, g); return; }
    if (lowestRow(s) >= LOSE_ROW) { lose(s, g); return; }
    if (s.misses >= LEVELS[s.level].drop) dropCeiling(s, g);
    s.cur = s.next; s.next = pickColor(s);
    fixLoaded(s);
    s.loadT = 0.25;
  }

  function dropCeiling(s, g) {
    s.par ^= 1;
    s.rows.pop();
    const row = Array(COLS).fill(null);
    const def = LEVELS[s.level];
    const pal = presentColors(s).filter(i => i < def.colors);
    for (let c = 0; c < colsOf(s, 0); c++) row[c] = { i: K.pick(pal.length ? pal : [0]), born: s.t };
    s.rows.unshift(row);
    s.misses = 0; s.slideY = -RH; s.slideT = 0.5;
    g.fx.shake(3, 0.25); g.sound.play('tick');
    g.fx.float(W / 2, 200, '¡El techo baja!', '#ffe066', 30);
    setMood(s, 'wow', 1);
    if (lowestRow(s) >= LOSE_ROW) lose(s, g);
  }

  function levelCleared(s, g) {
    s.phase = 'clear'; s.phaseT = 2.2;
    s.score += 100;
    g.fx.confetti({ count: 70 }); g.sound.play('win');
    g.fx.float(W / 2, 300, '¡Nivel superado! +100', '#ffe066', 34);
    setMood(s, 'cheer', 2.2);
  }

  function lose(s, g) {
    if (s.phase === 'over') return;
    s.phase = 'over';
    setMood(s, 'sad', 2);
    g.fx.shake(6, 0.3); g.sound.play('bad');
    g.after(1.2, () => {
      g.finish({
        title: '¡Casi!', win: false,
        subtitle: `Has llegado al nivel ${s.level + 1} y has explotado ${s.popped} burbujas. ¡Otra vez!`,
        stars: s.level >= 3 ? 2 : s.level >= 1 ? 1 : 0, score: s.score, scoreLabel: 'Puntos', stats: [['Burbujas explotadas', s.popped]]
      });
    });
  }

  function win(s, g) {
    g.finish({
      title: '¡Todo el mar limpio!', win: true,
      subtitle: `Has superado los ${LEVELS.length} niveles. ¡Eres un artista de las burbujas!`,
      stars: 3, score: s.score, scoreLabel: 'Puntos', stats: [['Burbujas explotadas', s.popped]]
    });
  }

  function init(g) {
    const s = { t: 0, score: 0, level: 0, popped: 0, aim: 0, mood: 'happy', moodT: 0, recoil: 0, swapT: 0, loadT: 0, pdown: false, phaseT: 0, banner: null, rows: [] };
    startLevel(s, g, 0);
    return s;
  }

  function update(s, dt, g) {
    s.t += dt;
    s.recoil = Math.max(0, s.recoil - dt); s.swapT = Math.max(0, s.swapT - dt); s.loadT = Math.max(0, s.loadT - dt);
    if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
    if (s.banner) { s.banner.age += dt; if (s.banner.age > 2.2) s.banner = null; }
    if (s.slideT > 0) { s.slideT = Math.max(0, s.slideT - dt); s.slideY = -RH * Math.pow(s.slideT / 0.5, 2); }
    else s.slideY = 0;

    for (let i = s.pops.length - 1; i >= 0; i--) {
      const p = s.pops[i];
      p.delay -= dt;
      if (p.delay > 0) continue;
      s.pops.splice(i, 1);
      s.rings.push({ x: p.x, y: p.y, age: 0 });
      g.fx.burst(p.x, p.y, { colors: [COLORS[p.i].c, '#ffffff', K.shade(COLORS[p.i].c, 0.5)], count: 9, speed: 90, size: 8, life: 0.7, gravity: 260 });
      if (p.k < NOTES.length) g.sound.noteFreq(NOTES[p.k], 0.1); else g.sound.play('pop');
    }
    for (let i = s.falls.length - 1; i >= 0; i--) {
      const f = s.falls[i];
      f.delay -= dt;
      if (f.delay > 0) continue;
      f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vx * dt * 0.02;
      if (f.y > H + 50) s.falls.splice(i, 1);
    }
    for (let i = s.rings.length - 1; i >= 0; i--) { s.rings[i].age += dt; if (s.rings[i].age > 0.3) s.rings.splice(i, 1); }

    if (s.phase === 'clear') {
      s.phaseT -= dt;
      if (s.phaseT <= 0) {
        if (s.level + 1 >= LEVELS.length) { s.phase = 'over'; win(s, g); }
        else startLevel(s, g, s.level + 1);
      }
      return;
    }
    if (s.phase === 'over') return;

    const left = g.isDown('ArrowLeft') || g.isDown('KeyA'), right = g.isDown('ArrowRight') || g.isDown('KeyD');
    if (left || right) s.aim = clamp(s.aim + ((right ? 1 : 0) - (left ? 1 : 0)) * 1.9 * dt, -MAX_AIM, MAX_AIM);

    if (s.proj) {
      const p = s.proj;
      p.trail.push(p.x, p.y);
      if (p.trail.length > 14) p.trail.splice(0, 2);
      let dist = SPEED * dt;
      while (dist > 0 && s.proj) {
        const st = Math.min(6, dist);
        dist -= st;
        p.x += p.dx * st; p.y += p.dy * st;
        if (p.x < X0 + R) { p.x = X0 + R; p.dx = Math.abs(p.dx); g.sound.play('tick'); }
        else if (p.x > XR - R) { p.x = XR - R; p.dx = -Math.abs(p.dx); g.sound.play('tick'); }
        if (p.y - R <= TOPY || touches(s, p.x, p.y)) land(s, g, p);
      }
    }
  }

  function drawBackground(ctx, s, g) {
    A.bg(ctx, 'sea', g.t);
    for (const d of deco) {
      const y = ((H + 40 - g.t * d.v - d.ph * 40) % (H + 80) + H + 80) % (H + 80) - 20;
      const x = d.x + Math.sin(g.t * 0.9 + d.ph) * 8;
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.beginPath(); ctx.arc(x, y, d.r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x - d.r * 0.35, y - d.r * 0.35, d.r * 0.22, 0, TAU); ctx.fill();
    }
    K.rr(ctx, X0 - 4, TOPY - 6, XR - X0 + 8, H - TOPY + 12, 16);
    ctx.fillStyle = 'rgba(6,32,84,.48)'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
    ctx.fillStyle = '#6a4bc9'; K.rr(ctx, X0 - 6, TOPY - 12, XR - X0 + 12, 14, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; K.rr(ctx, X0 + 6, TOPY - 10, XR - X0 - 12, 4, 2); ctx.fill();
    const danger = s.phase === 'play' && lowestRow(s) >= LOSE_ROW - 2;
    ctx.save();
    ctx.setLineDash([12, 9]); ctx.lineWidth = 3;
    ctx.strokeStyle = danger ? `rgba(255,${90 + Math.sin(g.t * 9) * 60},${90 + Math.sin(g.t * 9) * 60},.95)` : 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.moveTo(X0 + 2, LINE_Y); ctx.lineTo(XR - 2, LINE_Y); ctx.stroke();
    ctx.restore();
  }

  function drawGrid(ctx, s, g) {
    ctx.save();
    ctx.beginPath(); ctx.rect(X0, TOPY, XR - X0, H - TOPY); ctx.clip();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < colsOf(s, r); c++) {
        const cell = s.rows[r][c];
        if (!cell) continue;
        const age = s.t - cell.born;
        const sc = age < 0.3 ? 0.78 + 0.22 * K.easeOutBack(clamp(age / 0.3, 0, 1)) : 1 + Math.sin(g.t * 2.2 + r * 0.7 + c) * 0.012;
        drawBubble(ctx, cellX(s, r, c), cellY(r) + s.slideY, cell.i, sc);
      }
    }
    for (const p of s.pops) if (p.delay > 0) drawBubble(ctx, p.x, p.y + s.slideY, p.i, 1 + Math.sin(g.t * 40 + p.k) * 0.03);
    for (const f of s.falls) if (f.delay > 0) drawBubble(ctx, f.x, f.y + s.slideY, f.i);
    for (const rg of s.rings) {
      const k = rg.age / 0.3;
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(rg.x, rg.y + s.slideY, R * (0.8 + k * 1.1), 0, TAU); ctx.stroke();
    }
    ctx.restore();
    for (const f of s.falls) if (f.delay <= 0) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); drawBubble(ctx, 0, 0, f.i); ctx.restore(); }
  }

  function drawGuide(ctx, s, g) {
    if (s.phase !== 'play' || s.proj) return;
    const tr = trace(s, s.aim);
    tr.pts.forEach(([x, y], k) => {
      ctx.fillStyle = `rgba(255,255,255,${0.85 - k * 0.012})`;
      ctx.beginPath(); ctx.arc(x, y, 3.6 + Math.sin(g.t * 6 - k * 0.7) * 0.8, 0, TAU); ctx.fill();
    });
    if (tr.hit) {
      const cell = snapCell(s, tr.x, tr.y);
      if (cell) {
        const gx = cellX(s, cell.r, cell.c), gy = cellY(cell.r) + s.slideY;
        ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(g.t * 6) * 0.12;
        ctx.strokeStyle = COLORS[s.cur].c; ctx.lineWidth = 4; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(gx, gy, R - 2, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawCannon(ctx, s, g) {
    const rec = s.recoil > 0 ? s.recoil / 0.2 : 0;
    const ax = Math.sin(s.aim), ay = -Math.cos(s.aim);
    const sad = s.mood === 'sad';
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    [-1, 1].forEach(side => {
      ctx.strokeStyle = '#b53a14'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(SX + side * 44, 480); ctx.lineTo(SX + side * 44, 452); ctx.stroke();
      const cx = SX + side * 98, cy = 462 - Math.sin(g.t * 3 + side) * 3;
      ctx.fillStyle = '#ff7a4d'; ctx.strokeStyle = '#a1341a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 17, side < 0 ? 0.25 * Math.PI : 1.25 * Math.PI, side < 0 ? 1.75 * Math.PI : 2.75 * Math.PI, side > 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    const gr = ctx.createLinearGradient(0, 454, 0, 506);
    gr.addColorStop(0, '#ff9a72'); gr.addColorStop(1, '#e2552b');
    ctx.fillStyle = gr; ctx.strokeStyle = '#a1341a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(SX, 494, 88, 40, 0, Math.PI, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(SX - 34, 478, 16, 5, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,150,.5)';
    [-1, 1].forEach(side => { ctx.beginPath(); ctx.ellipse(SX + side * 62, 484, 11, 6, 0, 0, TAU); ctx.fill(); });
    [-1, 1].forEach(side => {
      const ex = SX + side * 44, ey = 440;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#a1341a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ex, ey, 12, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#23233a'; ctx.beginPath(); ctx.arc(ex + ax * 4.5, ey + (sad ? 3 : ay * 3.5), 5.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + ax * 4.5 - 1.8, ey - 2 + (sad ? 3 : ay * 3.5), 1.7, 0, TAU); ctx.fill();
    });
    ctx.strokeStyle = '#7a1736'; ctx.lineWidth = 3; ctx.fillStyle = '#7a1736';
    ctx.beginPath();
    if (s.mood === 'cheer' || s.mood === 'wow') { ctx.arc(SX, 488, 10, 0, Math.PI); ctx.closePath(); ctx.fill(); }
    else if (sad) { ctx.arc(SX, 496, 8, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else { ctx.arc(SX, 482, 9, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    ctx.restore();

    ctx.save(); ctx.translate(SX, SY + rec * 5);
    ctx.strokeStyle = '#b53a14'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 29, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    ctx.restore();
    if (!s.proj) {
      const lk = s.loadT > 0 ? K.easeOutBack(1 - s.loadT / 0.25) : 1;
      drawBubble(ctx, SX, SY + rec * 5, s.cur, 0.7 + 0.3 * lk);
    }
    ctx.save(); ctx.translate(SX + ax * (36 - rec * 5), SY + ay * (36 - rec * 5)); ctx.rotate(s.aim);
    ctx.fillStyle = '#fff6b0'; ctx.strokeStyle = '#b07d00'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 3); ctx.lineTo(0, -3); ctx.lineTo(-11, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawNext(ctx, s, g) {
    const k = s.swapT > 0 ? 1 + Math.sin(s.swapT / 0.25 * Math.PI) * 0.18 : 1;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -g.t * 12;
    ctx.beginPath(); ctx.arc(SWX, SWY, 31, 0, TAU); ctx.stroke();
    ctx.restore();
    drawBubble(ctx, SWX, SWY, s.next, 0.82 * k);
    K.text(ctx, 'Siguiente', SWX, 492, { size: 18, color: '#fff', stroke: 'rgba(6,32,84,.85)', weight: 700 });
  }

  function drawMeter(ctx, s, g) {
    const left = Math.max(0, LEVELS[s.level].drop - s.misses);
    const warn = left <= 2;
    K.rr(ctx, 654, 96, 134, 150, 18);
    ctx.fillStyle = 'rgba(6,32,84,.55)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = warn ? `rgba(255,150,150,${0.6 + Math.sin(g.t * 8) * 0.3})` : 'rgba(255,255,255,.6)'; ctx.stroke();
    K.text(ctx, 'El techo', 721, 120, { size: 20, color: '#fff', weight: 700 });
    K.text(ctx, 'baja en', 721, 143, { size: 20, color: '#fff', weight: 700 });
    K.text(ctx, String(left), 721, 190, { size: 52, color: warn ? '#ffb4a8' : '#ffe066', stroke: 'rgba(6,32,84,.85)', weight: 700 });
    K.text(ctx, left === 1 ? 'fallo' : 'fallos', 721, 228, { size: 18, color: '#cfe4ff', weight: 700 });
  }

  function render(ctx, s, g) {
    drawBackground(ctx, s, g);
    drawGrid(ctx, s, g);
    drawGuide(ctx, s, g);
    if (s.proj) {
      const p = s.proj;
      for (let i = 0; i < p.trail.length; i += 2) {
        const k = i / p.trail.length;
        drawBubble(ctx, p.trail[i], p.trail[i + 1], p.i, 0.35 + k * 0.4, k * 0.35);
      }
      drawBubble(ctx, p.x, p.y, p.i);
    }
    const danger = s.phase === 'play' && lowestRow(s) >= LOSE_ROW - 2;
    const mood = s.mood === 'sad' ? 'sad' : danger ? 'wow' : s.mood;
    A.mascot(ctx, 'bruno', 80, 452, 40, { mood, t: g.t, body: false, look: 0.5 });
    A.mascot(ctx, 'vega', 722, 456, 40, { mood, t: g.t + 1.1, body: false, flip: true, look: -0.5 });
    drawCannon(ctx, s, g);
    drawNext(ctx, s, g);
    drawMeter(ctx, s, g);
    if (s.banner) {
      const a = s.banner.age, k = K.easeOutBack(clamp(a / 0.5, 0, 1)), alpha = a > 1.7 ? clamp(1 - (a - 1.7) / 0.5, 0, 1) : 1;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, 330); ctx.scale(k, k);
      K.text(ctx, s.banner.text, 0, 0, { size: 44, color: '#ffe066', stroke: '#1a4a9a', strokeW: 9, weight: 700, shadow: true });
      K.text(ctx, s.banner.sub, 0, 38, { size: 24, color: '#fff', stroke: '#1a4a9a', strokeW: 6, weight: 700 });
      ctx.restore();
    }
    g.ui.hud({ score: s.score, level: `Nivel ${s.level + 1}`, best: g.bestValue || undefined });
  }

  return K.start({
    id: 'bubble', title: 'Dispara colores',
    best: { key: 'bubbleHigh', nameKey: 'bubbleHighName' },
    init, update, render,
    onKey(e, s, g) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') fire(s, g);
      else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') swap(s, g);
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down') {
        if (Math.hypot(x - SWX, y - SWY) < 34) { s.pdown = false; swap(s, g); return; }
        s.pdown = true; aimAt(s, x, y);
      } else if (type === 'move') aimAt(s, x, y);
      else if (type === 'up' && s.pdown) { s.pdown = false; aimAt(s, x, y); fire(s, g); }
    }
  });
};
