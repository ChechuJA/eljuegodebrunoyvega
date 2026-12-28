// Laberinto de colores · llega a la meta 🏁 por el camino de colores y recoge todas las gemas que puedas.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const LEVELS = [
    { w: 5, h: 3, gems: 2, theme: 'candy' },
    { w: 6, h: 4, gems: 3, theme: 'sky' },
    { w: 7, h: 4, gems: 4, theme: 'sunset' },
    { w: 8, h: 5, gems: 5, theme: 'forest' },
    { w: 9, h: 6, gems: 6, theme: 'night' },
    { w: 10, h: 6, gems: 7, theme: 'space' }
  ];
  const DIRS = [
    { dx: 0, dy: -1, keys: ['ArrowUp', 'KeyW'] },
    { dx: 1, dy: 0, keys: ['ArrowRight', 'KeyD'] },
    { dx: 0, dy: 1, keys: ['ArrowDown', 'KeyS'] },
    { dx: -1, dy: 0, keys: ['ArrowLeft', 'KeyA'] }
  ];
  const KEY_DIR = { ArrowUp: 0, w: 0, W: 0, ArrowRight: 1, d: 1, D: 1, ArrowDown: 2, s: 2, S: 2, ArrowLeft: 3, a: 3, A: 3 };
  const GEM_COLORS = ['#ff4d6d', '#35c8ff', '#4cd97b', '#ffd23f', '#c77dff', '#ff9f1c', '#2ec4b6'];
  const AREA = { y: 70, h: 420, w: 760 };
  const STEP = 0.12;

  // ----- generación -----
  function generate(lv) {
    const { w: W, h: H, gems } = LEVELS[lv];
    const Wt = 2 * W + 1, Ht = 2 * H + 1, floor = new Array(Wt * Ht).fill(false);
    const seen = new Array(W * H).fill(false);
    const sx = K.rnd(1) < 0.5 ? 0 : W - 1, sy = K.rnd(1) < 0.5 ? 0 : H - 1;
    const carve = (cx, cy) => { floor[(2 * cy + 1) * Wt + 2 * cx + 1] = true; };
    const stack = [[sx, sy]]; seen[sy * W + sx] = true; carve(sx, sy);
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const opts = K.shuffle(DIRS.map(d => [cx + d.dx, cy + d.dy, d])).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[ny * W + nx]);
      if (!opts.length) { stack.pop(); continue; }
      const [nx, ny, d] = opts[0];
      floor[(2 * cy + 1 + d.dy) * Wt + 2 * cx + 1 + d.dx] = true;
      carve(nx, ny); seen[ny * W + nx] = true; stack.push([nx, ny]);
    }
    const start = { x: 2 * sx + 1, y: 2 * sy + 1 };
    const dist = bfsDist(floor, Wt, Ht, start);
    const cells = [];
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) cells.push({ x: 2 * cx + 1, y: 2 * cy + 1 });
    const far = Math.max(...cells.map(c => dist[c.y * Wt + c.x]));
    const goal = K.pick(cells.filter(c => dist[c.y * Wt + c.x] === far));
    const open = c => DIRS.filter(d => floor[(c.y + d.dy) * Wt + c.x + d.dx]).length;
    const spots = cells.filter(c => !(c.x === start.x && c.y === start.y) && !(c.x === goal.x && c.y === goal.y));
    const dead = K.shuffle(spots.filter(c => open(c) === 1)), rest = K.shuffle(spots.filter(c => open(c) > 1 && dist[c.y * Wt + c.x] > 6));
    const gemList = dead.concat(rest).slice(0, gems).map((c, i) => ({ x: c.x, y: c.y, got: false, color: GEM_COLORS[i % GEM_COLORS.length], phase: i * 1.3 }));
    const ts = Math.floor(Math.min(AREA.w / Wt, AREA.h / Ht));
    return { Wt, Ht, floor, start, goal, dist, maxDist: far, gems: gemList, ts, ox: (K.W - Wt * ts) / 2, oy: AREA.y + (AREA.h - Ht * ts) / 2 };
  }
  function bfsDist(floor, Wt, Ht, from) {
    const dist = new Array(Wt * Ht).fill(-1), q = [from.y * Wt + from.x];
    dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const x = q[h] % Wt, y = (q[h] - x) / Wt;
      DIRS.forEach(d => {
        const nx = x + d.dx, ny = y + d.dy, k = ny * Wt + nx;
        if (nx >= 0 && ny >= 0 && nx < Wt && ny < Ht && floor[k] && dist[k] < 0) { dist[k] = dist[q[h]] + 1; q.push(k); }
      });
    }
    return dist;
  }
  function pathTo(m, from, to) {
    const { Wt, Ht, floor } = m, prev = new Map(), q = [from.y * Wt + from.x], goalK = to.y * Wt + to.x;
    prev.set(q[0], -1);
    for (let h = 0; h < q.length && !prev.has(goalK); h++) {
      const x = q[h] % Wt, y = (q[h] - x) / Wt;
      DIRS.forEach(d => {
        const nx = x + d.dx, ny = y + d.dy, k = ny * Wt + nx;
        if (nx >= 0 && ny >= 0 && nx < Wt && ny < Ht && floor[k] && !prev.has(k)) { prev.set(k, q[h]); q.push(k); }
      });
    }
    if (!prev.has(goalK)) return [];
    const out = [];
    for (let k = goalK; k !== q[0]; k = prev.get(k)) out.unshift({ x: k % Wt, y: Math.floor(k / Wt) });
    return out;
  }
  const isFloor = (m, x, y) => x >= 0 && y >= 0 && x < m.Wt && y < m.Ht && m.floor[y * m.Wt + x];

  // Desliza por el pasillo hasta un cruce, un callejón, una gema o la meta.
  function runPath(m, from, d0) {
    const path = []; let x = from.x, y = from.y, d = d0;
    for (let guard = 0; guard < 400; guard++) {
      if (!isFloor(m, x + DIRS[d].dx, y + DIRS[d].dy)) break;
      x += DIRS[d].dx; y += DIRS[d].dy; path.push({ x, y });
      if ((x === m.goal.x && y === m.goal.y) || m.gems.some(gm => !gm.got && gm.x === x && gm.y === y)) break;
      const exits = DIRS.map((dd, i) => i).filter(i => i !== (d + 2) % 4 && isFloor(m, x + DIRS[i].dx, y + DIRS[i].dy));
      if (exits.length === 1) d = exits[0]; else break;
    }
    return path;
  }

  // ----- estado -----
  function startLevel(s, lv) {
    s.lv = lv; s.m = generate(lv);
    s.px = s.m.start.x; s.py = s.m.start.y; s.mt = 0; s.moving = false; s.from = null; s.to = null;
    s.face = 1; s.path = []; s.tap = -1; s.tapT = 0; s.last = -1;
    s.visited = new Set([s.py * s.m.Wt + s.px]);
    s.phase = 'play'; s.clearT = 0; s.hintT = 0; s.idleT = 0; s.hinted = false; s.cheer = 0; s.levelGems = 0; s.enter = 0;
  }

  function beginStep(s, d) {
    const nx = s.px + DIRS[d].dx, ny = s.py + DIRS[d].dy;
    if (!isFloor(s.m, nx, ny)) return false;
    s.from = { x: s.px, y: s.py }; s.to = { x: nx, y: ny }; s.mt = 0; s.moving = true; s.face = d;
    return true;
  }

  function arrive(g, s) {
    s.px = s.to.x; s.py = s.to.y; s.moving = false; s.mt = 0;
    s.visited.add(s.py * s.m.Wt + s.px);
    s.steps++;
    const gm = s.m.gems.find(q => !q.got && q.x === s.px && q.y === s.py);
    if (gm) {
      gm.got = true; s.levelGems++; s.gemsTotal++; s.cheer = 0.9; s.score += 30;
      const p = tileCenter(s, gm.x, gm.y);
      g.fx.burst(p.x, p.y, { colors: [gm.color, '#fff', '#ffe066'], count: 16, shape: 's' });
      g.fx.float(p.x, p.y - 16, '+30', '#fff3a0', 26);
      g.sound.play('good');
    }
    if (s.px === s.m.goal.x && s.py === s.m.goal.y) win(g, s);
  }

  function win(g, s) {
    s.phase = 'clear'; s.clearT = 2.1; s.path = []; s.cheer = 2.1;
    const total = s.m.gems.length;
    const stars = 1 + (s.levelGems * 2 >= total ? 1 : 0) + (s.levelGems === total ? 1 : 0);
    const bonus = s.hinted ? 0 : 50;
    s.lastGain = 100 + bonus;
    s.score += s.lastGain; s.lvStars[s.lv] = stars; s.lastStars = stars; s.lastBonus = bonus;
    const p = tileCenter(s, s.px, s.py);
    g.fx.burst(p.x, p.y, { colors: ['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff', '#ff9ff3'], count: 30 });
    g.fx.confetti({ count: 40 });
    g.sound.play(stars === 3 ? 'great' : 'good');
    if (g.setBest(s.score)) s.broke = true;
  }

  function nextLevel(g, s) {
    if (s.lv + 1 >= LEVELS.length) {
      const total = s.lvStars.reduce((n, v) => n + v, 0), avg = total / LEVELS.length;
      const stars = avg >= 2.6 ? 3 : avg >= 1.8 ? 2 : 1;
      g.finish({
        title: '¡Has salido de todos los laberintos!', stars, score: s.score, scoreLabel: 'Puntos',
        subtitle: stars === 3 ? '¡Eres un explorador de gemas!' : 'Vuelve a jugar para encontrar todas las gemas.',
        stats: [['Gemas', `${s.gemsTotal} de ${LEVELS.reduce((n, l) => n + l.gems, 0)}`]]
      });
      if (s.broke) g.newBest = true;
      return;
    }
    startLevel(s, s.lv + 1);
    g.sound.play('whoosh');
  }

  function tileCenter(s, x, y) { return { x: s.m.ox + (x + 0.5) * s.m.ts, y: s.m.oy + (y + 0.5) * s.m.ts }; }

  function showHint(g, s, manual) {
    if (g.state !== 'playing' || s.phase !== 'play') return;
    s.hintT = 4; s.idleT = 0;
    if (manual) { s.hinted = true; g.sound.play('good'); }
  }

  // ----- dibujo -----
  function drawGem(ctx, x, y, r, color, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * r * 0.1);
    ctx.shadowColor = color; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(-r, -r * 0.2); ctx.lineTo(-r * 0.55, -r * 0.85); ctx.lineTo(r * 0.55, -r * 0.85); ctx.lineTo(r, -r * 0.2); ctx.lineTo(0, r); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.85); ctx.lineTo(0, -r * 0.2); ctx.lineTo(-r, -r * 0.2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.85); ctx.lineTo(0, -r * 0.2); ctx.lineTo(0, -r * 0.85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-r, -r * 0.2); ctx.lineTo(r, -r * 0.2); ctx.moveTo(0, -r * 0.2); ctx.lineTo(0, r); ctx.stroke();
    K.star(ctx, r * 0.6 * Math.cos(t * 2), -r * 0.5, 3 + Math.sin(t * 5), '#fff');
    ctx.restore();
  }

  function drawGoal(ctx, x, y, ts, t) {
    ctx.save(); ctx.translate(x, y);
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    const gl = ctx.createRadialGradient(0, 0, ts * 0.05, 0, 0, ts * 0.75 * pulse);
    gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(0.45, 'rgba(255,224,102,.75)'); gl.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, ts * 0.75 * pulse, 0, K.TAU); ctx.fill();
    ctx.rotate(t * 1.2);
    for (let i = 0; i < 8; i++) { ctx.rotate(K.TAU / 8); ctx.fillStyle = i % 2 ? '#ff6b6b' : '#6c8cff'; ctx.beginPath(); ctx.arc(ts * 0.42, 0, ts * 0.06, 0, K.TAU); ctx.fill(); }
    ctx.restore();
    A.emoji(ctx, '🏁', x, y - ts * 0.02, ts * 0.62, { shadow: false });
  }

  function drawBlob(ctx, x, y, r, s, g) {
    const t = g.t, walking = s.moving, wc = Math.sin(s.walk * 2);
    const jump = s.phase === 'clear' ? Math.abs(Math.sin(t * 8)) * r * 0.7 : 0;
    const sq = walking ? Math.sin(s.mt * Math.PI * 2) * 0.07 : Math.sin(t * 3) * 0.025;
    ctx.save(); ctx.translate(x, y - jump);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, r * 0.98 + jump, r * 0.85 * (1 - jump / r * 0.25), r * 0.22, 0, 0, K.TAU); ctx.fill();
    ctx.fillStyle = '#d93b7a';
    [[-1, wc], [1, -wc]].forEach(([sg, ph]) => { ctx.beginPath(); ctx.ellipse(sg * r * 0.42, r * 0.86 - (walking ? Math.max(0, ph) * r * 0.2 : 0), r * 0.26, r * 0.17, 0, 0, K.TAU); ctx.fill(); });
    ctx.scale(1 - sq, 1 + sq);
    const body = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.2);
    body.addColorStop(0, '#ffa0cc'); body.addColorStop(1, '#ff4f93');
    ctx.fillStyle = body; ctx.strokeStyle = '#b52b68'; ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.beginPath(); ctx.moveTo(-r * 0.92, r * 0.5);
    ctx.bezierCurveTo(-r * 1.1, -r * 0.5, -r * 0.6, -r * 1.0, 0, -r * 1.0);
    ctx.bezierCurveTo(r * 0.6, -r * 1.0, r * 1.1, -r * 0.5, r * 0.92, r * 0.5);
    ctx.bezierCurveTo(r * 0.8, r * 0.98, -r * 0.8, r * 0.98, -r * 0.92, r * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * 0.45, -r * 0.55, r * 0.22, r * 0.12, -0.6, 0, K.TAU); ctx.fill();
    ctx.strokeStyle = '#2e9e57'; ctx.lineWidth = Math.max(2, r * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.98); ctx.quadraticCurveTo(r * 0.05, -r * 1.25, 0, -r * 1.3); ctx.stroke();
    ctx.fillStyle = '#4cd97b'; ctx.strokeStyle = '#2e9e57'; ctx.lineWidth = 1.5;
    [[-1, 0.2], [1, 0.3]].forEach(([sg, rot]) => { ctx.save(); ctx.translate(0, -r * 1.28); ctx.rotate(sg * (0.8 + rot * Math.sin(t * 3))); ctx.beginPath(); ctx.ellipse(sg * r * 0.2, 0, r * 0.22, r * 0.1, 0, 0, K.TAU); ctx.fill(); ctx.stroke(); ctx.restore(); });
    const fx = DIRS[s.face].dx, fy = DIRS[s.face].dy, blink = (t % 3.2) > 3.08;
    [-1, 1].forEach(sg => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(sg * r * 0.32, -r * 0.14, r * 0.25, blink ? r * 0.03 : r * 0.29, 0, 0, K.TAU); ctx.fill();
      if (!blink) { ctx.fillStyle = '#2b2350'; ctx.beginPath(); ctx.arc(sg * r * 0.32 + fx * r * 0.09, -r * 0.14 + fy * r * 0.1, r * 0.13, 0, K.TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sg * r * 0.32 + fx * r * 0.09 - r * 0.04, -r * 0.14 + fy * r * 0.1 - r * 0.05, r * 0.04, 0, K.TAU); ctx.fill(); }
    });
    ctx.fillStyle = 'rgba(255,90,120,.45)';
    [-1, 1].forEach(sg => { ctx.beginPath(); ctx.ellipse(sg * r * 0.6, r * 0.2, r * 0.14, r * 0.09, 0, 0, K.TAU); ctx.fill(); });
    ctx.strokeStyle = '#7a1b45'; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
    if (s.cheer > 0) { ctx.fillStyle = '#7a1b45'; ctx.beginPath(); ctx.arc(0, r * 0.28, r * 0.2, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ff7a9a'; ctx.beginPath(); ctx.ellipse(0, r * 0.42, r * 0.11, r * 0.06, 0, 0, K.TAU); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, r * 0.18, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    ctx.restore();
  }

  function drawMaze(ctx, s, g) {
    const m = s.m, ts = m.ts, appear = K.easeOutCubic(Math.min(1, s.enter));
    ctx.save();
    ctx.globalAlpha = appear;
    const bx = m.ox - 8, by = m.oy - 8, bw = m.Wt * ts + 16, bh = m.Ht * ts + 16;
    K.panel(ctx, bx, by, bw, bh, { fill: '#2c1f6b', stroke: '#fff', radius: 20, lineWidth: 4 });
    for (let y = 0; y < m.Ht; y++) for (let x = 0; x < m.Wt; x++) {
      const px = m.ox + x * ts, py = m.oy + y * ts, k = y * m.Wt + x;
      if (!m.floor[k]) {
        K.rr(ctx, px + 1.5, py + 1.5, ts - 3, ts - 3, ts * 0.2); ctx.fillStyle = '#4a36a0'; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(px + ts * 0.22, py + 4, ts * 0.56, 2);
        continue;
      }
      const hue = (m.dist[k] / Math.max(1, m.maxDist)) * 320;
      K.rr(ctx, px + 1, py + 3, ts - 2, ts - 2, ts * 0.18); ctx.fillStyle = `hsl(${hue},75%,42%)`; ctx.fill();
      K.rr(ctx, px + 1, py + 1, ts - 2, ts - 3, ts * 0.18); ctx.fillStyle = `hsl(${hue},88%,${s.visited.has(k) ? 76 : 68}%)`; ctx.fill();
      if (s.visited.has(k)) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(px + ts / 2, py + ts / 2, ts * 0.1, 0, K.TAU); ctx.fill(); }
    }
    ctx.restore();
    if (appear < 1) return;
    // pista
    if (s.hintT > 0) {
      const path = pathTo(m, { x: s.px, y: s.py }, m.goal);
      path.forEach((p, i) => {
        const c = tileCenter(s, p.x, p.y), pulse = 0.5 + 0.5 * Math.sin(g.t * 8 - i * 0.7);
        ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * pulse})`; ctx.beginPath(); ctx.arc(c.x, c.y, ts * (0.1 + 0.12 * pulse), 0, K.TAU); ctx.fill();
      });
    }
    const gc = tileCenter(s, m.goal.x, m.goal.y); drawGoal(ctx, gc.x, gc.y, ts, g.t);
    m.gems.forEach(q => { if (!q.got) { const c = tileCenter(s, q.x, q.y); drawGem(ctx, c.x, c.y, ts * 0.3, q.color, g.t + q.phase); } });
    const t = s.moving ? s.mt : 0, ex = s.moving ? s.to.x - s.from.x : 0, ey = s.moving ? s.to.y - s.from.y : 0;
    const pc = tileCenter(s, s.px + ex * t, s.py + ey * t);
    drawBlob(ctx, pc.x, pc.y - ts * 0.04, Math.min(26, ts * 0.36), s, g);
  }

  return K.start({
    id: 'laberinto', title: 'Laberinto de colores',
    best: { key: 'laberintoBest', nameKey: 'laberintoBestName' },
    init(g) {
      const s = { score: 0, gemsTotal: 0, lvStars: [], broke: false, walk: 0, steps: 0, ptr: null, lastGain: 0, lastStars: 0, lastBonus: 0, hasBest: K.store.get('laberintoBest', null) !== null };
      startLevel(s, 0);
      return s;
    },
    update(s, dt, g) {
      s.enter = Math.min(1, s.enter + dt / 0.45);
      s.cheer = Math.max(0, s.cheer - dt);
      s.hintT = Math.max(0, s.hintT - dt);
      s.tapT = Math.max(0, s.tapT - dt);
      if (s.phase === 'clear') {
        s.clearT -= dt;
        if (s.clearT <= 0) nextLevel(g, s);
        return;
      }
      const held = i => DIRS[i].keys.some(k => g.isDown(k));
      let rem = dt, moved = false;
      while (rem > 0) {
        if (!s.moving) {
          let d = -1;
          if (s.path.length) {
            const nx = s.path[0];
            d = DIRS.findIndex(q => s.px + q.dx === nx.x && s.py + q.dy === nx.y);
            if (d < 0) s.path = []; else s.path.shift();
          } else {
            if (s.last >= 0 && held(s.last)) d = s.last;
            else for (let i = 0; i < 4 && d < 0; i++) if (held(i)) d = i;
            if (d < 0 && s.tap >= 0 && s.tapT > 0) d = s.tap;
            if (d >= 0 && s.tap === d) s.tap = -1;
          }
          if (d < 0 || !beginStep(s, d)) break;
        }
        moved = true;
        const need = (1 - s.mt) * STEP;
        if (rem >= need) { rem -= need; s.mt = 1; arrive(g, s); if (s.phase !== 'play') return; }
        else { s.mt += rem / STEP; rem = 0; }
      }
      if (s.moving) s.walk += dt * 9;
      if (moved || s.moving) s.idleT = 0; else s.idleT += dt;
      if (s.idleT > 18 && s.hintT <= 0) showHint(g, s, false);
    },
    onKey(e, s, g) {
      const d = KEY_DIR[e.key];
      if (d !== undefined && s.phase === 'play') { s.tap = d; s.tapT = 0.25; s.last = d; s.path = []; }
    },
    onPointer(type, x, y, s, g) {
      if (s.phase !== 'play') return;
      if (type === 'down') { s.ptr = { x, y }; return; }
      if (type !== 'up' || !s.ptr) return;
      const dx = x - s.ptr.x, dy = y - s.ptr.y; s.ptr = null;
      if (Math.hypot(dx, dy) >= 24) {
        const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        const from = s.moving ? s.to : { x: s.px, y: s.py };
        s.path = runPath(s.m, from, d);
        if (s.path.length) s.last = -1;
      } else {
        const tx = Math.floor((x - s.m.ox) / s.m.ts), ty = Math.floor((y - s.m.oy) / s.m.ts);
        if (!isFloor(s.m, tx, ty)) return;
        const from = s.moving ? s.to : { x: s.px, y: s.py };
        s.path = pathTo(s.m, from, { x: tx, y: ty });
        if (s.path.length) { g.sound.play('tick'); s.last = -1; }
      }
    },
    render(ctx, s, g) {
      A.bg(ctx, LEVELS[s.lv].theme, g.t);
      drawMaze(ctx, s, g);
      g.ui.hud({ score: s.score, level: `Nivel ${s.lv + 1} de ${LEVELS.length}`, best: s.hasBest ? String(g.bestValue) : undefined });
      K.rr(ctx, 320, 12, 118, 40, 20); ctx.fillStyle = 'rgba(20,30,70,.55)'; ctx.fill();
      K.text(ctx, `💎 ${s.levelGems}/${s.m.gems.length}`, 379, 33, { size: 22, color: '#fff', weight: 700 });
      g.ui.button('hint', 560, 6, 120, 56, '💡 Pista', { color: '#4d8bff', size: 21, key: 'H', onClick: () => showHint(g, s, true) });
      if (s.phase === 'clear') {
        K.panel(ctx, 230, 190, 340, 120, { fill: 'rgba(255,255,255,.95)', radius: 24 });
        K.text(ctx, '¡Meta alcanzada!', 400, 224, { size: 32, color: '#2b3a67', weight: 700 });
        for (let i = 0; i < 3; i++) K.star(ctx, 354 + i * 46, 266, 19, i < s.lastStars ? '#ffd23f' : '#dfe5f2', i < s.lastStars ? '#c98a00' : '#bcc6dc');
        K.text(ctx, `+${s.lastGain} puntos${s.lastBonus ? ' · sin pista' : ''}`, 400, 296, { size: 18, color: '#5a6b99', weight: 600 });
      }
    }
  });
};
