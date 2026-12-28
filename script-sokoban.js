// Empuja cajas (Sokoban) sobre GameKit. Niveles propios, validados con un solucionador BFS (par = movimientos óptimos).
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const STEP = 0.11;
  const AREA = { x: 10, y: 62, w: 636, h: 398 };

  // # muro · @ jugador · + jugador sobre meta · $ caja · * caja sobre meta · . meta
  const LEVELS = [
    { par: 3, msg: 'Empuja la caja hasta la estrella ⭐', rows: ['#######', '#@ $ .#', '#######'] },
    { par: 4, msg: 'Para empujar hacia arriba, colócate debajo de la caja', rows: ['#######', '#  .  #', '#     #', '#  $  #', '#@    #', '#######'] },
    { par: 8, msg: 'Dos cajas, dos estrellas', rows: ['########', '#      #', '# @$ $ #', '#  .  .#', '########'] },
    { par: 7, msg: 'Empuja una caja cada vez', rows: ['########', '#  #   #', '#  $ . #', '# @$ . #', '#  #   #', '########'] },
    { par: 8, msg: 'Si te equivocas, pulsa Z para deshacer', rows: [' ######', ' #    #', ' # $  #', ' #@ $.#', ' #  . #', ' ######'] },
    { par: 15, msg: 'Una caja en una esquina ya no se puede mover', rows: [' #######', '##     ##', '#  $ $  #', '# .$@$. #', '#  . .  #', '##     ##', ' #######'] },
    { par: 16, msg: 'Tres cajas en fila: piensa el orden', rows: ['#######', '#. . .#', '#     #', '# $$$ #', '#  @  #', '#######'] },
    { par: 19, msg: 'Una caja ya está en su sitio, ¡no la pierdas!', rows: ['#########', '###   ###', '# *   . #', '# $###  #', '#@$    .#', '###   ###', '#########'] },
    { par: 23, msg: 'Las cajas pasan por el hueco del muro', rows: ['#########', '#   #   #', '# @ $ . #', '#   #   #', '# $ # . #', '#   #   #', '#########'] },
    { par: 26, msg: '', rows: ['##########', '#   $  ..#', '# ###  # #', '#     #  #', '# # $###$ #', '# . .  $@#', '##########'] },
    { par: 27, msg: '', rows: ['#########', '# ..    #', '# $# # $#', '#       #', '# $# #  #', '#  @   .#', '#########'] },
    { par: 30, msg: '', rows: ['#########', '#.  #   #', '#.  $ $ #', '# ###   #', '#   @   #', '#########'] }
  ];
  const THEMES = ['sky', 'sky', 'sky', 'sky', 'forest', 'forest', 'forest', 'sunset', 'sunset', 'sunset', 'night', 'night'];
  const CODE_DIR = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowRight: [1, 0], KeyD: [1, 0],
    ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0]
  };

  // ----- carga de nivel -----
  function loadLevel(s, idx) {
    const rows = LEVELS[idx].rows;
    const H = rows.length, W = Math.max(...rows.map(r => r.length));
    const wall = [], goal = [], boxes = [];
    let px = 1, py = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = rows[y][x] || ' ', i = y * W + x;
      wall[i] = c === '#';
      goal[i] = c === '.' || c === '*' || c === '+';
      if (c === '$' || c === '*') boxes.push({ x, y });
      if (c === '@' || c === '+') { px = x; py = y; }
    }
    // interior (suelo alcanzable desde el jugador, para no pintar fuera de los muros)
    const inside = new Array(W * H).fill(false), st = [py * W + px];
    inside[st[0]] = true;
    while (st.length) {
      const c = st.pop(), x = c % W, y = (c - x) / W;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy, n = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || wall[n] || inside[n]) return;
        inside[n] = true; st.push(n);
      });
    }
    // casillas desde las que una caja nunca podría llegar a una meta (tirones inversos)
    const alive = new Array(W * H).fill(false), stack = [];
    goal.forEach((g, i) => { if (g) { alive[i] = true; stack.push(i); } });
    while (stack.length) {
      const b = stack.pop(), bx = b % W, by = (b - bx) / W;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const x1 = bx + dx, y1 = by + dy, x2 = bx + 2 * dx, y2 = by + 2 * dy;
        if (x1 < 0 || y1 < 0 || x1 >= W || y1 >= H || x2 < 0 || y2 < 0 || x2 >= W || y2 >= H) return;
        const i1 = y1 * W + x1, i2 = y2 * W + x2;
        if (wall[i1] || wall[i2] || alive[i1]) return;
        alive[i1] = true; stack.push(i1);
      });
    }
    const ts = Math.floor(Math.min(AREA.w / W, AREA.h / H, 64));
    Object.assign(s, {
      lv: idx, W, H, wall, goal, inside, alive, boxes, px, py, face: [0, 1], ts,
      ox: AREA.x + (AREA.w - W * ts) / 2, oy: AREA.y + (AREA.h - H * ts) / 2,
      hist: [], pushes: 0, anim: null, pending: null, buf: null, hold: null, ptr: null, cool: 0,
      phase: 'play', clearT: 0, walk: 0, enter: 0, moodT: 0, mood: 'happy', msg: '', msgT: 0, levelDone: false
    });
  }

  const isWall = (s, x, y) => x < 0 || y < 0 || x >= s.W || y >= s.H || s.wall[y * s.W + x];
  const boxAt = (s, x, y) => s.boxes.findIndex(b => b.x === x && b.y === y);
  const onGoal = (s, b) => s.goal[b.y * s.W + b.x];
  const tc = (s, x, y) => ({ x: s.ox + (x + 0.5) * s.ts, y: s.oy + (y + 0.5) * s.ts });
  const allDone = s => s.boxes.every(b => onGoal(s, b));

  // ----- reglas -----
  function tryMove(g, s, dx, dy) {
    if (s.anim || s.phase !== 'play') return false;
    s.face = [dx, dy];
    const nx = s.px + dx, ny = s.py + dy;
    if (isWall(s, nx, ny)) return false;
    const bi = boxAt(s, nx, ny);
    let pending = { placed: false, dead: false };
    if (bi >= 0) {
      const bx = nx + dx, by = ny + dy;
      if (isWall(s, bx, by) || boxAt(s, bx, by) >= 0) return false;
      const b = s.boxes[bi], was = onGoal(s, b);
      b.x = bx; b.y = by; s.pushes++;
      pending = { placed: !was && onGoal(s, b), dead: !onGoal(s, b) && !s.alive[by * s.W + bx], at: bi };
      g.sound.play('pop');
    }
    s.hist.push({ dx, dy, bi });
    s.px = nx; s.py = ny;
    s.anim = { t: 0, dx, dy, bi };
    pending.win = allDone(s);
    s.pending = pending;
    return true;
  }

  function arrive(g, s) {
    const p = s.pending; s.pending = null;
    if (!p) return;
    if (p.placed) {
      const b = s.boxes[p.at], c = tc(s, b.x, b.y);
      g.fx.burst(c.x, c.y, { colors: ['#ffd23f', '#fff27a', '#8be36b'], count: 14, size: 5 });
      g.sound.play('good'); s.mood = 'wow'; s.moodT = 1.1;
    }
    if (p.dead && !p.win) {
      s.msg = '¡Ojo! Esa caja se ha atascado. Pulsa Z para deshacer.'; s.msgT = 4.5;
      s.mood = 'sad'; s.moodT = 1.8; g.sound.play('bad');
    }
    if (p.win) win(g, s);
  }

  function win(g, s) {
    const L = LEVELS[s.lv], m = s.hist.length;
    const stars = m <= Math.ceil(L.par * 1.5) + 2 ? 3 : m <= Math.ceil(L.par * 2.5) + 4 ? 2 : 1;
    s.phase = 'clear'; s.clearT = 2.2; s.lastStars = stars; s.lastGain = 100 + 50 * stars;
    s.score += s.lastGain; s.solved++; s.starSum += stars; s.levelDone = true;
    g.fx.confetti({ count: 50 });
    const c = tc(s, s.px, s.py);
    g.fx.burst(c.x, c.y, { colors: ['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff'], count: 26 });
    g.sound.play(stars === 3 ? 'great' : 'good');
    if (g.setBest(s.score)) s.broke = true;
  }

  function nextLevel(g, s) {
    if (s.lv + 1 >= LEVELS.length) {
      const avg = s.solved ? s.starSum / s.solved : 0;
      const stars = s.solved === LEVELS.length && avg >= 2.5 ? 3 : s.solved >= LEVELS.length - 2 && avg >= 1.7 ? 2 : 1;
      g.finish({
        title: '¡Almacén ordenado!', stars, score: s.score, scoreLabel: 'Puntos', win: s.solved > 0,
        subtitle: stars === 3 ? '¡Eres un gran repartidor de cajas!' : 'Vuelve a jugar para conseguir más estrellas.',
        stats: [['Niveles', `${s.solved} de ${LEVELS.length}`]]
      });
      if (s.broke) g.newBest = true;
      return;
    }
    s.levelT = 0; s.restarts = 0;
    loadLevel(s, s.lv + 1);
    g.sound.play('whoosh');
  }

  function undo(g, s) {
    if (g.state !== 'playing' || s.phase !== 'play' || !s.hist.length) return;
    s.anim = null; s.pending = null; s.buf = null;
    const h = s.hist.pop();
    if (h.bi >= 0) { const b = s.boxes[h.bi]; b.x = s.px; b.y = s.py; s.pushes--; }
    s.px -= h.dx; s.py -= h.dy; s.face = [h.dx, h.dy];
    s.anim = { t: 0, dx: -h.dx, dy: -h.dy, bi: h.bi };
    g.sound.play('whoosh');
  }

  function restartLevel(g, s) {
    if (g.state !== 'playing' || s.phase !== 'play') return;
    s.restarts++;
    loadLevel(s, s.lv);
    g.sound.play('click');
  }

  function skipLevel(g, s) {
    if (g.state !== 'playing' || s.phase !== 'play') return;
    nextLevel(g, s);
  }

  const canSkip = s => s.phase === 'play' && (s.restarts >= 2 || s.levelT > 120);

  // ----- dibujo -----
  function drawWall(ctx, x, y, ts) {
    ctx.fillStyle = '#b9573a'; ctx.fillRect(x, y, ts, ts);
    ctx.fillStyle = '#d97b53'; ctx.fillRect(x, y, ts, ts * 0.1);
    ctx.strokeStyle = '#7f3a27'; ctx.lineWidth = 2;
    const h = ts / 3;
    ctx.beginPath();
    for (let i = 1; i < 3; i++) { ctx.moveTo(x, y + h * i); ctx.lineTo(x + ts, y + h * i); }
    for (let r = 0; r < 3; r++) { const off = r % 2 ? ts * 0.25 : ts * 0.75; ctx.moveTo(x + off, y + h * r); ctx.lineTo(x + off, y + h * (r + 1)); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,20,10,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, ts - 1.5, ts - 1.5);
  }

  function drawGoal(ctx, cx, cy, ts, t) {
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ff8a3d'; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, ts * 0.34, t * 0.6, t * 0.6 + K.TAU); ctx.stroke();
    ctx.restore();
    K.star(ctx, cx, cy, ts * 0.19 * pulse, '#ffd23f', '#d98a00');
  }

  function drawBox(ctx, cx, cy, ts, on, t) {
    const sz = ts * 0.86, x = cx - sz / 2, y = cy - sz / 2;
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(cx, cy + sz * 0.47, sz * 0.46, sz * 0.12, 0, 0, K.TAU); ctx.fill();
    ctx.save();
    if (on) { ctx.shadowColor = '#fff27a'; ctx.shadowBlur = 18; }
    const gr = ctx.createLinearGradient(x, y, x, y + sz);
    if (on) { gr.addColorStop(0, '#a6ee78'); gr.addColorStop(1, '#3fb34f'); } else { gr.addColorStop(0, '#eab059'); gr.addColorStop(1, '#bf7a2e'); }
    K.rr(ctx, x, y, sz, sz, sz * 0.12); ctx.fillStyle = gr; ctx.fill();
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = on ? '#1f7a35' : '#7a4a17'; K.rr(ctx, x, y, sz, sz, sz * 0.12); ctx.stroke();
    ctx.lineWidth = Math.max(3, sz * 0.09); ctx.strokeStyle = on ? '#d6f8bb' : '#f5d19a'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + sz * 0.22, y + sz * 0.22); ctx.lineTo(x + sz * 0.78, y + sz * 0.78);
    ctx.moveTo(x + sz * 0.78, y + sz * 0.22); ctx.lineTo(x + sz * 0.22, y + sz * 0.78);
    ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = on ? '#2b8c43' : '#8a5520';
    K.rr(ctx, x + sz * 0.13, y + sz * 0.13, sz * 0.74, sz * 0.74, sz * 0.05); ctx.stroke();
    ctx.fillStyle = on ? '#1f7a35' : '#5d3a12';
    [[0.13, 0.13], [0.87, 0.13], [0.13, 0.87], [0.87, 0.87]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(x + sz * a, y + sz * b, sz * 0.045, 0, K.TAU); ctx.fill(); });
    if (on) {
      K.star(ctx, cx, cy, sz * 0.2, '#ffd23f', '#c98a00');
      for (let i = 0; i < 3; i++) {
        const a = t * 2 + i * 2.1, rr = sz * 0.52;
        K.star(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8, 3.5, '#fff7b0');
      }
    }
  }

  function drawKid(ctx, x, y, r, face, walk, moving, pushing, closed) {
    const fx = face[0], fy = face[1];
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.98, r * 0.62, r * 0.16, 0, 0, K.TAU); ctx.fill();
    const sw = moving ? Math.sin(walk) : 0;
    y -= moving ? Math.abs(sw) * r * 0.1 : 0;
    // zapatos
    ctx.fillStyle = '#6b3f1d';
    [[-1, sw], [1, -sw]].forEach(([k, v]) => {
      ctx.beginPath(); ctx.ellipse(x + k * r * 0.3, y + r * 0.9 - Math.max(0, v) * r * 0.2, r * 0.26, r * 0.15, 0, 0, K.TAU); ctx.fill();
    });
    // cuerpo
    ctx.fillStyle = '#3b82f6'; ctx.strokeStyle = '#1d4fb8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.45, r * 0.58, r * 0.5, 0, 0, K.TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(x + k * r * 0.26, y + r * 0.2, r * 0.08, 0, K.TAU); ctx.fill(); });
    // manos
    ctx.fillStyle = '#ffdcb5'; ctx.strokeStyle = '#c98d5c'; ctx.lineWidth = 1.5;
    const hand = (hx, hy) => { ctx.beginPath(); ctx.arc(hx, hy, r * 0.17, 0, K.TAU); ctx.fill(); ctx.stroke(); };
    if (pushing) {
      const px = fy !== 0 ? r * 0.3 : 0, py = fx !== 0 ? r * 0.12 : 0;
      hand(x + fx * r * 0.82 - px, y + r * 0.4 + fy * r * 0.55 - py);
      hand(x + fx * r * 0.82 + px, y + r * 0.4 + fy * r * 0.55 + py);
    } else {
      hand(x - r * 0.66, y + r * 0.45 + sw * r * 0.1); hand(x + r * 0.66, y + r * 0.45 - sw * r * 0.1);
    }
    // cabeza
    const hx = x, hy = y - r * 0.28;
    ctx.fillStyle = '#ffdcb5'; ctx.strokeStyle = '#c98d5c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx, hy, r * 0.62, 0, K.TAU); ctx.fill(); ctx.stroke();
    if (fy >= 0) {
      ctx.fillStyle = 'rgba(255,120,140,.45)';
      [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(hx + k * r * 0.38 + fx * r * 0.1, hy + r * 0.22, r * 0.1, 0, K.TAU); ctx.fill(); });
    }
    // gorra
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#a61f1f'; ctx.lineWidth = 2;
    ctx.beginPath();
    if (fy < 0) ctx.arc(hx, hy, r * 0.66, Math.PI * 0.88, Math.PI * 2.12); else ctx.arc(hx, hy - r * 0.04, r * 0.66, Math.PI, Math.PI * 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c62d2d';
    if (fy > 0) { ctx.beginPath(); ctx.ellipse(hx, hy - r * 0.04, r * 0.74, r * 0.14, 0, 0, K.TAU); ctx.fill(); ctx.stroke(); }
    if (fx !== 0) { ctx.beginPath(); ctx.ellipse(hx + fx * r * 0.55, hy - r * 0.06, r * 0.4, r * 0.12, 0, 0, K.TAU); ctx.fill(); ctx.stroke(); }
    K.star(ctx, hx + fx * r * 0.1, hy - r * 0.42, r * 0.13, '#fff');
    // cara
    if (fy >= 0) {
      const ex = fx !== 0 ? [hx + fx * r * 0.1, hx + fx * r * 0.42] : [hx - r * 0.22, hx + r * 0.22], ey = hy + r * 0.1;
      ex.forEach(e => {
        if (closed) { ctx.strokeStyle = '#2b3a67'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e - r * 0.1, ey); ctx.lineTo(e + r * 0.1, ey); ctx.stroke(); return; }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e, ey, r * 0.13, 0, K.TAU); ctx.fill();
        ctx.fillStyle = '#2b3a67'; ctx.beginPath(); ctx.arc(e + fx * r * 0.03, ey + fy * r * 0.03, r * 0.075, 0, K.TAU); ctx.fill();
      });
      const mx = hx + fx * r * 0.24, my = hy + r * 0.38;
      ctx.strokeStyle = '#8a3b2a'; ctx.fillStyle = '#8a3b2a'; ctx.lineWidth = 2;
      if (pushing) { ctx.beginPath(); ctx.ellipse(mx, my, r * 0.09, r * 0.07, 0, 0, K.TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(mx, my - r * 0.04, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    }
  }

  function drawBoard(ctx, s, g) {
    const ts = s.ts, W = s.W, H = s.H;
    const e = s.anim ? K.easeOutCubic(Math.min(1, s.anim.t)) : 1;
    const ax = s.anim ? s.anim.dx * (1 - e) : 0, ay = s.anim ? s.anim.dy * (1 - e) : 0;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ecd29a';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s.inside[y * W + x]) ctx.fillRect(s.ox + x * ts, s.oy + y * ts, ts, ts);
    ctx.restore();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, X = s.ox + x * ts, Y = s.oy + y * ts;
      if (s.inside[i]) {
        ctx.fillStyle = (x + y) % 2 ? '#f4e1b4' : '#ecd29a'; ctx.fillRect(X, Y, ts, ts);
        if (s.goal[i]) { const c = tc(s, x, y); drawGoal(ctx, c.x, c.y, ts, g.t); }
      }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!s.wall[y * W + x]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && s.inside[ny * W + nx]) { near = true; break; }
      }
      if (near) drawWall(ctx, s.ox + x * ts, s.oy + y * ts, ts);
    }
    // personaje y cajas, ordenados por fila para que se solapen bien
    const items = s.boxes.map((b, i) => ({ k: 'b', i, y: b.y - (s.anim && s.anim.bi === i ? ay : 0) }));
    items.push({ k: 'p', y: s.py - ay });
    items.sort((a, b) => a.y - b.y);
    items.forEach(it => {
      if (it.k === 'b') {
        const b = s.boxes[it.i], moving = s.anim && s.anim.bi === it.i;
        const c = tc(s, b.x - (moving ? ax : 0), b.y - (moving ? ay : 0));
        drawBox(ctx, c.x, c.y, ts, onGoal(s, b), g.t);
      } else {
        const c = tc(s, s.px - ax, s.py - ay);
        const jump = s.phase === 'clear' ? Math.abs(Math.sin(g.t * 8)) * ts * 0.22 : 0;
        const pushing = !!s.anim && s.anim.bi >= 0 && !s.anim.undo;
        drawKid(ctx, c.x, c.y - ts * 0.05 - jump, ts * 0.4, s.face, s.walk, !!s.anim, pushing, (g.t % 3.4) < 0.12);
      }
    });
  }

  function drawSide(ctx, s, g) {
    const L = LEVELS[s.lv];
    g.ui.button('undo', 656, 66, 132, 56, '↶ Deshacer', {
      color: '#ff9f43', size: 18, key: 'Z', disabled: !s.hist.length || s.phase !== 'play', onClick: () => undo(g, s)
    });
    g.ui.button('restart', 656, 130, 132, 56, '↺ Reiniciar', {
      color: '#4d8bff', size: 18, key: 'R', disabled: s.phase !== 'play', onClick: () => restartLevel(g, s)
    });
    if (canSkip(s)) g.ui.button('skip', 656, 194, 132, 56, '⏭ Saltar', { color: '#8a6cff', size: 18, onClick: () => skipLevel(g, s) });
    K.panel(ctx, 656, 262, 132, 100, { fill: 'rgba(255,255,255,.9)', radius: 18 });
    const lines = [['Pasos', s.hist.length], ['Empujes', s.pushes], ['Ideal', L.par]];
    lines.forEach(([a, b], i) => {
      K.text(ctx, a, 668, 288 + i * 28, { size: 18, color: '#5a6b99', weight: 600, align: 'left' });
      K.text(ctx, String(b), 776, 288 + i * 28, { size: 20, color: '#2b3a67', weight: 700, align: 'right' });
    });
    const mood = s.phase === 'clear' ? 'cheer' : s.moodT > 0 ? s.mood : 'happy';
    A.mascot(ctx, 'oso', 722, 418, 44, { mood, t: g.t });
  }

  function drawMessage(ctx, s) {
    const txt = s.msgT > 0 ? s.msg : (LEVELS[s.lv].msg || 'Z deshace un paso · R reinicia el nivel');
    const w = Math.min(630, 9.8 * txt.length + 40);
    K.rr(ctx, 10 + (AREA.w - w) / 2, 466, w, 30, 15); ctx.fillStyle = s.msgT > 0 ? 'rgba(160,50,40,.8)' : 'rgba(20,30,70,.55)'; ctx.fill();
    K.text(ctx, txt, 10 + AREA.w / 2, 481, { size: 18, color: '#fff', weight: 600 });
  }

  return K.start({
    id: 'sokoban', title: 'Empuja cajas',
    best: { key: 'sokobanBest', nameKey: 'sokobanBestName' },
    init() {
      const s = { score: 0, solved: 0, starSum: 0, broke: false, levelT: 0, restarts: 0, lastGain: 0, lastStars: 0, hasBest: K.store.get('sokobanBest', null) !== null };
      loadLevel(s, 0);
      return s;
    },
    update(s, dt, g) {
      s.enter = Math.min(1, s.enter + dt / 0.4);
      s.moodT = Math.max(0, s.moodT - dt); s.msgT = Math.max(0, s.msgT - dt);
      s.cool = Math.max(0, s.cool - dt);
      if (s.phase === 'clear') {
        s.clearT -= dt;
        if (s.anim) { s.anim.t += dt / STEP; if (s.anim.t >= 1) s.anim = null; }
        if (s.clearT <= 0) nextLevel(g, s);
        return;
      }
      s.levelT += dt;
      if (s.anim) {
        s.anim.t += dt / STEP; s.walk += dt * 11;
        if (s.anim.t >= 1) { s.anim = null; arrive(g, s); }
      }
      if (s.phase !== 'play') return;
      if (s.hold && g.isDown(s.hold.code)) s.hold.t += dt; else s.hold = null;
      const pt = g.pointer;
      if (s.ptr && pt.down && pt.inside) {
        s.ptr.t += dt;
        if (Math.hypot(pt.x - s.ptr.x, pt.y - s.ptr.y) >= 30) s.ptr.swipe = true;
      } else if (s.ptr && !(pt.down && pt.inside)) s.ptr = null;
      if (s.anim || s.cool > 0) return;
      let d = null;
      if (s.buf) { d = s.buf; s.buf = null; }
      else if (s.hold && s.hold.t > 0.2) d = s.hold.dir;
      else if (s.ptr && !s.ptr.swipe && s.ptr.t > 0.3) {
        const c = tc(s, s.px, s.py), dx = pt.x - c.x, dy = pt.y - c.y;
        if (Math.hypot(dx, dy) > s.ts * 0.5) { d = Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]; s.ptr.acted = true; }
      }
      if (d && !tryMove(g, s, d[0], d[1])) { s.cool = 0.14; g.sound.play('tick'); }
    },
    onKey(e, s, g) {
      if (s.phase !== 'play') return;
      if (e.key === 'Backspace') { undo(g, s); return; }
      const d = CODE_DIR[e.code];
      if (d) { s.buf = d; s.hold = { code: e.code, dir: d, t: 0 }; }
    },
    onPointer(type, x, y, s, g) {
      if (s.phase !== 'play') return;
      if (type === 'down') { s.ptr = { x, y, t: 0, swipe: false, acted: false }; return; }
      if (type !== 'up' || !s.ptr) return;
      const p = s.ptr; s.ptr = null;
      if (p.acted) return;
      const dx = x - p.x, dy = y - p.y;
      if (Math.hypot(dx, dy) >= 30) { s.buf = Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]; return; }
      const c = tc(s, s.px, s.py), tx = x - c.x, ty = y - c.y;
      if (Math.hypot(tx, ty) < s.ts * 0.4) return;
      s.buf = Math.abs(tx) > Math.abs(ty) ? [tx > 0 ? 1 : -1, 0] : [0, ty > 0 ? 1 : -1];
    },
    render(ctx, s, g) {
      A.bg(ctx, THEMES[s.lv], g.t);
      ctx.save();
      const k = K.easeOutBack ? K.easeOutBack(s.enter) : s.enter;
      const cx = AREA.x + AREA.w / 2, cy = AREA.y + AREA.h / 2;
      ctx.translate(cx, cy); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); ctx.translate(-cx, -cy);
      ctx.globalAlpha = Math.min(1, s.enter * 1.6);
      drawBoard(ctx, s, g);
      ctx.restore();
      drawSide(ctx, s, g);
      g.ui.hud({ score: s.score, level: `Nivel ${s.lv + 1} de ${LEVELS.length}`, best: s.hasBest ? String(g.bestValue) : undefined });
      drawMessage(ctx, s);
      if (s.phase === 'clear') {
        K.panel(ctx, 160, 190, 340, 120, { fill: 'rgba(255,255,255,.95)', radius: 24 });
        K.text(ctx, '¡Nivel superado!', 330, 224, { size: 32, color: '#2b3a67', weight: 700 });
        for (let i = 0; i < 3; i++) K.star(ctx, 284 + i * 46, 266, 19, i < s.lastStars ? '#ffd23f' : '#dfe5f2', i < s.lastStars ? '#c98a00' : '#bcc6dc');
        K.text(ctx, `+${s.lastGain} puntos`, 330, 296, { size: 18, color: '#5a6b99', weight: 600 });
      }
    }
  });
};
