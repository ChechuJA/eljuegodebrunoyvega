// Bloques mágicos: puzle de encajar piezas y completar filas, sobre GameKit.
// Sin muerte abrupta: 3 "rescates mágicos" limpian la parte alta si la torre llega arriba.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const COLS = 10, ROWS = 16, CS = 26, BX = 270, BY = 66, GOAL = 20;
  const PALETTE = [null, '#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#748ffc', '#da77f2', '#f783ac', '#a9e34b'];
  const SHAPES = [
    { color: 6, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
    { color: 3, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { color: 8, cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
    { color: 4, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { color: 1, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    { color: 7, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { color: 2, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
    { color: 9, cells: [[0, 0], [1, 0]] },
    { color: 5, cells: [[0, 0], [1, 0], [2, 0]] },
    { color: 10, cells: [[0, 0], [0, 1], [1, 1]] }
  ];
  const BTN = {
    left: { x: 552, y: 70, w: 108, h: 64 }, right: { x: 672, y: 70, w: 108, h: 64 },
    rot: { x: 552, y: 146, w: 108, h: 64 }, drop: { x: 672, y: 146, w: 108, h: 64 },
    hint: { x: 552, y: 222, w: 228, h: 56 }
  };
  const LINE_POINTS = [0, 40, 100, 300, 800];

  const widthOf = cells => Math.max(...cells.map(c => c[0])) + 1;
  const heightOf = cells => Math.max(...cells.map(c => c[1])) + 1;
  function rotCW(cells) {
    const r = cells.map(([x, y]) => [-y, x]);
    const mx = Math.min(...r.map(c => c[0])), my = Math.min(...r.map(c => c[1]));
    return r.map(([x, y]) => [x - mx, y - my]);
  }
  function collide(s, cells, x, y) {
    return cells.some(([cx, cy]) => {
      const gx = x + cx, gy = y + cy;
      return gx < 0 || gx >= COLS || gy >= ROWS || (gy >= 0 && s.grid[gy][gx]);
    });
  }
  const levelOf = rows => 1 + Math.floor(rows / 5);
  const dropTime = level => Math.max(0.55, 1.0 - 0.1 * (level - 1));

  function newBag(s) {
    const b = SHAPES.map((_, i) => i);
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    s.bag.push(...b);
  }
  function takeShape(s) { if (s.bag.length < 2) newBag(s); return SHAPES[s.bag.shift()]; }

  function stackHeight(s) {
    for (let r = 0; r < ROWS; r++) if (s.grid[r].some(v => v)) return ROWS - r;
    return 0;
  }

  // ----- reglas -----
  function spawn(g, s) {
    const sh = s.next; s.next = takeShape(s);
    const cells = sh.cells.map(c => c.slice());
    s.piece = { cells, color: sh.color, x: Math.floor((COLS - widthOf(cells)) / 2), y: 0, w: widthOf(cells), h: heightOf(cells) };
    s.fall = 0; s.lockT = 0; s.resets = 0; s.hint = null; s.hintT = 0;
    s.high = stackHeight(s);
    if (collide(s, s.piece.cells, s.piece.x, s.piece.y)) {
      if (s.rescues > 0) rescue(g, s); else lose(g, s);
      return;
    }
    if (s.high >= 11) { computeHint(s); s.hintT = 6; s.msg = 'Pista: mira dónde encaja'; s.msgT = 3; }
  }

  function rescue(g, s) {
    s.rescues--; s.used++;
    for (let r = 0; r < 8; r++) for (let c = 0; c < COLS; c++) {
      if (s.grid[r][c]) g.fx.burst(BX + c * CS + CS / 2, BY + r * CS + CS / 2, { colors: [PALETTE[s.grid[r][c]], '#fff'], count: 5, size: 5 });
      s.grid[r][c] = 0;
    }
    s.high = stackHeight(s);
    s.msg = `✨ ¡Rescate mágico! Quedan ${s.rescues}`; s.msgT = 4.5; s.mood = 'wow'; s.moodT = 2.4;
    g.fx.confetti({ count: 40 }); g.fx.shake(4, 0.25); g.sound.play('great');
  }

  function lose(g, s) {
    s.over = true;
    g.finish({
      title: '¡Buen intento!', subtitle: 'La torre llegó arriba. ¡Inténtalo otra vez!', stars: Math.min(2, Math.floor(s.rows / 7)),
      score: s.score, scoreLabel: 'Puntos', stats: [['Filas', `${s.rows} de ${GOAL}`]], win: false
    });
  }

  function win(g, s) {
    s.over = true;
    const bonus = s.rescues * 100; s.score += bonus;
    g.finish({
      title: '¡Torre completada!', subtitle: bonus ? `+${bonus} puntos por rescates sin usar` : '¡Has completado 20 filas!',
      stars: s.used === 0 ? 3 : s.used === 1 ? 2 : 1, score: s.score, scoreLabel: 'Puntos',
      stats: [['Filas', `${s.rows} de ${GOAL}`]], win: true
    });
  }

  function touch(s) { if (s.resets < 12) { s.lockT = 0; s.resets++; } }

  function move(g, s, dx) {
    const p = s.piece;
    if (!p || collide(s, p.cells, p.x + dx, p.y)) return false;
    p.x += dx; touch(s); return true;
  }

  function rotate(g, s) {
    const p = s.piece; if (!p) return;
    const cells = rotCW(p.cells), nw = widthOf(cells), bx = p.x + Math.floor((p.w - nw) / 2);
    for (const ky of [0, -1]) for (const k of [0, -1, 1, -2, 2]) {
      if (!collide(s, cells, bx + k, p.y + ky)) {
        p.cells = cells; p.x = bx + k; p.y += ky; p.w = nw; p.h = heightOf(cells); touch(s); g.sound.play('tick'); return;
      }
    }
  }

  function landingY(s, p) { let y = p.y; while (!collide(s, p.cells, p.x, y + 1)) y++; return y; }

  function hardDrop(g, s) {
    const p = s.piece; if (!p) return;
    const y = landingY(s, p); s.score += (y - p.y) * 2; p.y = y;
    lockPiece(g, s);
  }

  function lockPiece(g, s) {
    const p = s.piece; s.piece = null;
    p.cells.forEach(([cx, cy]) => { if (p.y + cy >= 0) s.grid[p.y + cy][p.x + cx] = p.color; });
    g.sound.play('pop');
    const full = [];
    for (let r = 0; r < ROWS; r++) if (s.grid[r].every(v => v)) full.push(r);
    if (!full.length) { spawn(g, s); return; }
    s.clearing = { rows: full, t: 0 };
    full.forEach(r => { for (let c = 0; c < COLS; c++) g.fx.burst(BX + c * CS + CS / 2, BY + r * CS + CS / 2, { colors: [PALETTE[s.grid[r][c]], '#fff'], count: 6, size: 5 }); });
    g.fx.shake(full.length > 2 ? 6 : 3, 0.2);
    g.sound.play(full.length > 2 ? 'great' : 'good');
  }

  function finishClear(g, s) {
    const rows = s.clearing.rows; s.clearing = null;
    const n = rows.length, before = levelOf(s.rows);
    rows.forEach(r => { s.grid.splice(r, 1); s.grid.unshift(new Array(COLS).fill(0)); });
    const gain = LINE_POINTS[Math.min(4, n)] * before;
    s.score += gain; s.rows += n; s.level = levelOf(s.rows);
    s.mood = 'cheer'; s.moodT = 1.4;
    g.fx.float(BX + COLS * CS / 2, BY + 120, `+${gain}`, '#ffe066', 36);
    if (s.level > before) { g.fx.float(BX + COLS * CS / 2, BY + 170, `¡Nivel ${s.level}!`, '#9bf6ff', 30); g.sound.play('win'); }
    if (s.rows >= GOAL) { win(g, s); return; }
    spawn(g, s);
  }

  // ----- ayuda: sugiere dónde colocar la pieza -----
  function evaluate(s, cells, x, y) {
    const t = s.grid.map(r => r.map(v => v ? 1 : 0));
    cells.forEach(([cx, cy]) => { t[y + cy][x + cx] = 1; });
    let lines = 0, holes = 0, agg = 0, bump = 0, prev = 0;
    t.forEach(r => { if (r.every(v => v)) lines++; });
    for (let c = 0; c < COLS; c++) {
      let h = 0, seen = false;
      for (let r = 0; r < ROWS; r++) { if (t[r][c]) { if (!seen) { seen = true; h = ROWS - r; } } else if (seen) holes++; }
      agg += h; if (c) bump += Math.abs(h - prev); prev = h;
    }
    return lines * 8 - agg * 0.5 - holes * 3 - bump * 0.3;
  }
  function computeHint(s) {
    const p = s.piece; if (!p) return;
    let cells = p.cells, best = null;
    for (let rot = 0; rot < 4; rot++) {
      const w = widthOf(cells);
      for (let x = 0; x + w <= COLS; x++) {
        if (collide(s, cells, x, 0)) continue;
        let y = 0; while (!collide(s, cells, x, y + 1)) y++;
        const sc = evaluate(s, cells, x, y);
        if (!best || sc > best.sc) best = { sc, cells, x, y };
      }
      cells = rotCW(cells);
    }
    s.hint = best;
  }
  function showHint(g, s) {
    if (g.state !== 'playing' || s.over || s.clearing || !s.piece) return;
    computeHint(s); s.hintT = 6; g.sound.play('good');
  }

  function act(g, s, id) {
    if (g.state !== 'playing' || s.over || s.clearing || !s.piece) return;
    if (id === 'left') move(g, s, -1);
    else if (id === 'right') move(g, s, 1);
    else if (id === 'rot') rotate(g, s);
    else if (id === 'drop') hardDrop(g, s);
  }

  // ----- dibujo -----
  function drawCell(ctx, x, y, size, c, alpha) {
    const col = PALETTE[c];
    ctx.save(); ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    const gr = ctx.createLinearGradient(x, y, x, y + size);
    gr.addColorStop(0, K.shade(col, 0.28)); gr.addColorStop(1, K.shade(col, -0.16));
    K.rr(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.28); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = K.shade(col, -0.38); ctx.stroke();
    K.rr(ctx, x + size * 0.18, y + size * 0.15, size * 0.5, size * 0.2, size * 0.1); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + size * 0.76, y + size * 0.74, size * 0.07, 0, K.TAU); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
    ctx.restore();
  }

  function drawBoard(ctx, s, g) {
    K.panel(ctx, BX - 8, BY - 8, COLS * CS + 16, ROWS * CS + 16, { fill: 'rgba(22,30,78,.86)', stroke: 'rgba(255,255,255,.85)', lineWidth: 3, radius: 16 });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((r + c) % 2) { ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fillRect(BX + c * CS, BY + r * CS, CS, CS); }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (s.grid[r][c]) drawCell(ctx, BX + c * CS, BY + r * CS, CS, s.grid[r][c]);
    if (s.clearing) {
      const a = 0.35 + 0.55 * Math.abs(Math.sin(s.clearing.t * 18));
      s.clearing.rows.forEach(r => { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(BX, BY + r * CS, COLS * CS, CS); });
    }
    const p = s.piece;
    if (p) {
      if (s.hint && s.hintT > 0) {
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,224,102,${0.55 + 0.4 * Math.sin(g.t * 6)})`; ctx.fillStyle = 'rgba(255,224,102,.18)';
        s.hint.cells.forEach(([cx, cy]) => { K.rr(ctx, BX + (s.hint.x + cx) * CS + 2, BY + (s.hint.y + cy) * CS + 2, CS - 4, CS - 4, 7); ctx.fill(); ctx.stroke(); });
        ctx.restore();
      }
      const gy = landingY(s, p);
      if (gy > p.y) {
        ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([4, 4]);
        p.cells.forEach(([cx, cy]) => { K.rr(ctx, BX + (p.x + cx) * CS + 3, BY + (gy + cy) * CS + 3, CS - 6, CS - 6, 6); ctx.stroke(); });
        ctx.restore();
      }
      p.cells.forEach(([cx, cy]) => drawCell(ctx, BX + (p.x + cx) * CS, BY + (p.y + cy) * CS, CS, p.color));
    }
  }

  function drawLeft(ctx, s, g) {
    K.panel(ctx, 14, 66, 240, 140, { fill: 'rgba(255,255,255,.92)', radius: 18 });
    K.text(ctx, 'Siguiente', 134, 90, { size: 20, color: '#2b3a67', weight: 700 });
    const n = s.next, cs = 28, w = widthOf(n.cells) * cs, h = heightOf(n.cells) * cs;
    n.cells.forEach(([cx, cy]) => drawCell(ctx, 134 - w / 2 + cx * cs, 152 - h / 2 + cy * cs, cs, n.color));
    K.panel(ctx, 14, 218, 240, 118, { fill: 'rgba(255,255,255,.92)', radius: 18 });
    K.text(ctx, 'Filas', 30, 242, { size: 20, color: '#5a6b99', weight: 600, align: 'left' });
    K.text(ctx, `${s.rows} / ${GOAL}`, 238, 242, { size: 22, color: '#2b3a67', weight: 700, align: 'right' });
    K.rr(ctx, 30, 258, 208, 16, 8); ctx.fillStyle = '#dfe5f2'; ctx.fill();
    if (s.rows > 0) { K.rr(ctx, 30, 258, Math.max(16, 208 * Math.min(1, s.rows / GOAL)), 16, 8); ctx.fillStyle = '#4ecdc4'; ctx.fill(); }
    K.text(ctx, 'Rescates', 30, 304, { size: 20, color: '#5a6b99', weight: 600, align: 'left' });
    K.text(ctx, s.rescues ? '✨'.repeat(s.rescues) : '—', 238, 304, { size: 22, color: '#2b3a67', weight: 700, align: 'right' });
    const mood = s.moodT > 0 ? s.mood : s.high >= 12 ? 'wow' : 'happy';
    A.mascot(ctx, 'conejo', 134, 436, 40, { mood, t: g.t });
  }

  function drawRight(ctx, s, g) {
    const b = BTN;
    g.ui.button('left', b.left.x, b.left.y, b.left.w, b.left.h, '◀', { color: '#4d8bff', size: 30, onClick: () => { act(g, s, 'left'); s.btn = { id: 'left', t: 0, rep: 0 }; } });
    g.ui.button('right', b.right.x, b.right.y, b.right.w, b.right.h, '▶', { color: '#4d8bff', size: 30, onClick: () => { act(g, s, 'right'); s.btn = { id: 'right', t: 0, rep: 0 }; } });
    g.ui.button('rot', b.rot.x, b.rot.y, b.rot.w, b.rot.h, '↻ Girar', { color: '#ff9f43', size: 20, onClick: () => act(g, s, 'rot') });
    g.ui.button('drop', b.drop.x, b.drop.y, b.drop.w, b.drop.h, '⬇ Caer', { color: '#ff6b6b', size: 20, onClick: () => act(g, s, 'drop') });
    g.ui.button('hint', b.hint.x, b.hint.y, b.hint.w, b.hint.h, '💡 Pista', { color: '#8a6cff', size: 21, key: 'H', onClick: () => showHint(g, s) });
    K.panel(ctx, 546, 296, 240, 186, { fill: 'rgba(255,255,255,.92)', radius: 18 });
    if (s.msgT > 0) {
      K.paragraph(ctx, s.msg, 666, 340, 210, { size: 20, lineHeight: 28, align: 'center', color: '#b45309', weight: 700 });
    } else {
      [['← → mover', 330], ['↑ girar', 362], ['↓ bajar más rápido', 394], ['Espacio: caer de golpe', 426]].forEach(([t, y]) =>
        K.text(ctx, t, 562, y, { size: 18, color: '#2b3a67', weight: 600, align: 'left' }));
      K.text(ctx, 'Completa filas sin huecos', 666, 462, { size: 18, color: '#5a6b99', weight: 600 });
    }
  }

  const overBtn = (id, p) => { const b = BTN[id]; return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; };

  return K.start({
    id: 'bloques', title: 'Bloques mágicos',
    best: { key: 'bloquesHigh', nameKey: 'bloquesHighName' },
    init(g) {
      const s = {
        grid: Array.from({ length: ROWS }, () => new Array(COLS).fill(0)), bag: [], piece: null, next: null,
        score: 0, rows: 0, level: 1, rescues: 3, used: 0, over: false, clearing: null,
        fall: 0, lockT: 0, resets: 0, hint: null, hintT: 0, high: 0, hold: null, btn: null,
        mood: 'happy', moodT: 0, msg: '', msgT: 0, hasBest: K.store.get('bloquesHigh', null) !== null
      };
      newBag(s); s.next = takeShape(s); spawn(g, s);
      return s;
    },
    update(s, dt, g) {
      s.moodT = Math.max(0, s.moodT - dt); s.msgT = Math.max(0, s.msgT - dt); s.hintT = Math.max(0, s.hintT - dt);
      if (s.over) return;
      if (s.clearing) { s.clearing.t += dt; if (s.clearing.t >= 0.45) finishClear(g, s); return; }
      if (!s.piece) return;
      // repetición al mantener teclas laterales
      if (s.hold && g.isDown(s.hold.code)) {
        s.hold.t += dt;
        if (s.hold.t > 0.22) { s.hold.rep += dt; while (s.hold.rep >= 0.07) { s.hold.rep -= 0.07; move(g, s, s.hold.dx); } }
      } else s.hold = null;
      // repetición al mantener botones táctiles
      if (s.btn) {
        if (g.pointer.down && g.pointer.inside && overBtn(s.btn.id, g.pointer)) {
          s.btn.t += dt;
          if (s.btn.t > 0.25) { s.btn.rep += dt; while (s.btn.rep >= 0.09) { s.btn.rep -= 0.09; act(g, s, s.btn.id); } }
        } else s.btn = null;
      }
      if (!s.piece) return;
      const p = s.piece, soft = g.isDown('ArrowDown') || g.isDown('KeyS');
      const interval = soft ? 0.05 : dropTime(s.level);
      s.fall += dt;
      while (s.fall >= interval) {
        s.fall -= interval;
        if (collide(s, p.cells, p.x, p.y + 1)) { s.fall = 0; break; }
        p.y++; s.lockT = 0; s.resets = 0; if (soft) s.score += 1;
      }
      if (collide(s, p.cells, p.x, p.y + 1)) {
        s.lockT += dt;
        if (s.lockT >= (soft ? 0.12 : 0.5)) lockPiece(g, s);
      } else s.lockT = 0;
    },
    onKey(e, s, g) {
      if (s.over || s.clearing || !s.piece) return;
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') { move(g, s, -1); s.hold = { code: c, dx: -1, t: 0, rep: 0 }; }
      else if (c === 'ArrowRight' || c === 'KeyD') { move(g, s, 1); s.hold = { code: c, dx: 1, t: 0, rep: 0 }; }
      else if (c === 'ArrowUp' || c === 'KeyW') rotate(g, s);
      else if (c === 'Space') hardDrop(g, s);
    },
    render(ctx, s, g) {
      A.bg(ctx, 'night', g.t);
      drawBoard(ctx, s, g);
      drawLeft(ctx, s, g);
      drawRight(ctx, s, g);
      g.ui.hud({ score: s.score, level: `Nivel ${s.level}`, best: s.hasBest ? String(g.bestValue) : undefined });
    }
  });
};
