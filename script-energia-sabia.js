// Energía sabia · rompecabezas de cables: gira las piezas para que el sol, el viento y el agua enciendan todas las casas sin tocar la energía sucia.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, TAU = K.TAU;
  const clamp = K.clamp, rnd = K.rnd, rint = K.rint;
  const N = 1, E = 2, S = 4, WE = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, WE], [S, 0, 1, N], [WE, -1, 0, E]];
  const TILE = 76, TOP = 64, AREA_H = 426, MAX_HEARTS = 3;
  const SIZES = [[4, 3], [4, 4], [5, 4], [5, 5], [6, 5]];
  const SRC = [1, 1, 2, 2, 3], DEC = [0, 1, 1, 2, 2];
  const CLEAN_E = ['☀️', '💨', '🌊'];
  const HINT_BTN = { x: 648, y: 420, w: 138, h: 56 };
  const FACTS = [
    '¿Sabías que el sol, el viento y el agua son energías renovables que no se acaban?',
    '¿Sabías que quemar carbón y petróleo calienta el planeta?',
    '¿Sabías que apagar las luces que no usas ahorra energía y dinero?',
    '¿Sabías que un solo aerogenerador puede dar luz a cientos de casas?'
  ];
  const rot = m => ((m << 1) | (m >> 3)) & 15;
  const timeFor = lv => Math.round(30 + SIZES[lv][0] * SIZES[lv][1] * 3.5);

  function connected(s, i, d) {
    const t = s.tiles[i], c = i % s.cols, r = Math.floor(i / s.cols);
    const nc = c + d[1], nr = r + d[2];
    if (nc < 0 || nr < 0 || nc >= s.cols || nr >= s.rows) return -1;
    const j = nr * s.cols + nc;
    return (t.m & d[0]) && (s.tiles[j].m & d[3]) ? j : -1;
  }

  function power(s) {
    const seen = new Array(s.tiles.length).fill(false);
    for (let i = 0; i < s.tiles.length; i++) {
      if (seen[i]) continue;
      const comp = [i]; seen[i] = true;
      let clean = false, dirty = false;
      for (let q = 0; q < comp.length; q++) {
        const t = s.tiles[comp[q]];
        if (t.type === 'src') clean = true;
        if (t.type === 'dirty') dirty = true;
        for (const d of DIRS) { const j = connected(s, comp[q], d); if (j >= 0 && !seen[j]) { seen[j] = true; comp.push(j); } }
      }
      const pw = dirty ? 'dirty' : clean ? 'clean' : 'none';
      for (const k of comp) s.tiles[k].pw = pw;
    }
  }
  const litHouses = s => s.tiles.filter(t => t.type === 'house' && t.pw === 'clean').length;
  const totalHouses = s => s.tiles.filter(t => t.type === 'house').length;

  function freeConnected(cols, rows, decoys) {
    const ok = i => !decoys.has(i);
    let start = -1;
    for (let i = 0; i < cols * rows; i++) if (ok(i)) { start = i; break; }
    const seen = new Set([start]), q = [start];
    while (q.length) {
      const i = q.pop(), c = i % cols, r = Math.floor(i / cols);
      for (const d of DIRS) {
        const nc = c + d[1], nr = r + d[2];
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const j = nr * cols + nc;
        if (ok(j) && !seen.has(j)) { seen.add(j); q.push(j); }
      }
    }
    return seen.size === cols * rows - decoys.size;
  }

  function build(lv) {
    const [cols, rows] = SIZES[lv], n = cols * rows;
    for (let attempt = 0; attempt < 200; attempt++) {
      const border = [];
      for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols); if (c === 0 || r === 0 || c === cols - 1 || r === rows - 1) border.push(i); }
      const decoys = new Set(K.shuffle(border.slice()).slice(0, DEC[lv]));
      if (!freeConnected(cols, rows, decoys)) continue;
      const masks = new Array(n).fill(0), inTree = new Set();
      const free = []; for (let i = 0; i < n; i++) if (!decoys.has(i)) free.push(i);
      inTree.add(K.pick(free));
      while (inTree.size < free.length) {
        const edges = [];
        for (const i of inTree) {
          const c = i % cols, r = Math.floor(i / cols);
          for (const d of DIRS) {
            const nc = c + d[1], nr = r + d[2];
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
            const j = nr * cols + nc;
            if (!decoys.has(j) && !inTree.has(j)) edges.push([i, j, d]);
          }
        }
        const [a, b, d] = K.pick(edges);
        masks[a] |= d[0]; masks[b] |= d[3]; inTree.add(b);
      }
      const leaves = free.filter(i => [N, E, S, WE].filter(b => masks[i] & b).length === 1);
      if (leaves.length < SRC[lv] + 2) continue;
      const srcs = new Set(K.shuffle(leaves.slice()).slice(0, SRC[lv]));
      const tiles = [];
      for (let i = 0; i < n; i++) {
        let type = 'wire', e = '', m = masks[i];
        if (decoys.has(i)) { type = 'dirty'; e = K.pick(['🏭', '🛢️']); m = K.pick([N, E, S, WE]); }
        else if (srcs.has(i)) { type = 'src'; e = CLEAN_E[tiles.filter(t => t.type === 'src').length % 3]; }
        else if (leaves.includes(i)) { type = 'house'; e = '🏠'; }
        tiles.push({ type, e, solved: m, m, anim: 0, pw: 'none', lit: false, ph: rnd(TAU) });
      }
      for (const t of tiles) for (let k = rint(0, 3); k > 0; k--) t.m = rot(t.m);
      const s = { cols, rows, tiles };
      power(s);
      if (litHouses(s) === totalHouses(s)) { const w = tiles.find(t => t.type === 'wire' && t.m !== rot(t.m)); if (w) { w.m = rot(w.m); } }
      return tiles;
    }
    return null;
  }

  function loadLevel(s, g) {
    const tiles = build(s.lv);
    s.tiles = tiles; s.cols = SIZES[s.lv][0]; s.rows = SIZES[s.lv][1];
    s.bx = Math.round((W - s.cols * TILE) / 2); s.by = Math.round(TOP + (AREA_H - s.rows * TILE) / 2);
    s.left = timeFor(s.lv); s.stage = 'play'; s.hintTile = -1; s.hintT = 0; s.hintsUsed = 0;
    s.cur = { c: 0, r: 0 };
    power(s);
    for (const t of s.tiles) t.lit = t.type === 'house' && t.pw === 'clean';
  }

  function tileAt(s, x, y) {
    const c = Math.floor((x - s.bx) / TILE), r = Math.floor((y - s.by) / TILE);
    return c >= 0 && r >= 0 && c < s.cols && r < s.rows ? r * s.cols + c : -1;
  }

  function rotateTile(s, g, i) {
    const t = s.tiles[i];
    if (t.type === 'src' || t.type === 'house') { if (t.m === rot(t.m)) { g.sound.play('tick'); return; } }
    t.m = rot(t.m); t.anim = -Math.PI / 2; s.cur = { c: i % s.cols, r: Math.floor(i / s.cols) };
    if (s.hintTile === i) { s.hintTile = -1; }
    g.sound.play('click');
    refresh(s, g);
  }

  function refresh(s, g) {
    power(s);
    for (let i = 0; i < s.tiles.length; i++) {
      const t = s.tiles[i];
      if (t.type !== 'house') continue;
      const on = t.pw === 'clean';
      if (on && !t.lit) {
        const x = s.bx + (i % s.cols) * TILE + TILE / 2, y = s.by + Math.floor(i / s.cols) * TILE + TILE / 2;
        g.fx.burst(x, y, { colors: ['#ffe066', '#fff3b0', '#ffffff'], count: 14, speed: 110 });
        g.fx.float(x, y - 36, '¡Luz!', '#fff3b0', 22); g.sound.play('good'); s.mood = 'wow'; s.moodT = 0.9;
      }
      t.lit = on;
    }
    if (litHouses(s) === totalHouses(s) && s.stage === 'play') levelDone(s, g);
  }

  function levelDone(s, g) {
    s.stage = 'done'; s.doneT = 1.5; s.mood = 'cheer'; s.moodT = 2;
    const bonus = 100 + Math.ceil(s.left) * 2 - s.hintsUsed * 15;
    s.score += Math.max(50, bonus);
    g.fx.confetti(); g.sound.play('win');
    g.fx.float(W / 2, 140, s.lv === SIZES.length - 1 ? '¡Todo el pueblo con luz!' : '¡Nivel superado!', '#fff3b0', 36);
  }

  function useHint(s, g) {
    if (s.stage !== 'play') return;
    const wrong = s.tiles.map((t, i) => [t, i]).filter(([t]) => t.type !== 'dirty' && t.m !== t.solved && !(t.type !== 'wire' && t.solved === t.m));
    if (!wrong.length) return;
    s.hintTile = K.pick(wrong)[1]; s.hintT = 3; s.hintsUsed++;
    s.score = Math.max(0, s.score - 15);
    g.sound.play('pop');
  }

  function end(s, g, win) {
    if (g.state !== 'playing') return;
    const stars = win ? Math.max(1, s.hearts) : s.lv >= 2 ? 1 : 0;
    g.finish({
      title: win ? '¡Pueblo con luz!' : '¡Casi lo enciendes!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Niveles superados', `${win ? SIZES.length : s.lv} de ${SIZES.length}`]]
    });
  }

  function wirePath(ctx, m) {
    ctx.beginPath();
    if (m & N) { ctx.moveTo(0, 0); ctx.lineTo(0, -TILE / 2); }
    if (m & E) { ctx.moveTo(0, 0); ctx.lineTo(TILE / 2, 0); }
    if (m & S) { ctx.moveTo(0, 0); ctx.lineTo(0, TILE / 2); }
    if (m & WE) { ctx.moveTo(0, 0); ctx.lineTo(-TILE / 2, 0); }
  }

  function drawTile(ctx, s, i, t, g) {
    const c = i % s.cols, r = Math.floor(i / s.cols), x = s.bx + c * TILE, y = s.by + r * TILE, cx = x + TILE / 2, cy = y + TILE / 2, tm = g.t;
    const bg = t.type === 'src' ? '#1f6aa5' : t.type === 'house' ? (t.pw === 'clean' ? '#8a6a1e' : '#3b3550') : t.type === 'dirty' ? '#5a4636' : '#1d2e52';
    K.rr(ctx, x + 3, y + 3, TILE - 6, TILE - 6, 12); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.stroke();
    const col = t.pw === 'clean' ? '#ffe066' : t.pw === 'dirty' ? '#9a7a54' : '#8593b3';
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t.anim);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (t.pw === 'clean') { ctx.strokeStyle = 'rgba(255,224,102,.35)'; ctx.lineWidth = 17; wirePath(ctx, t.m); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = 10; wirePath(ctx, t.m); ctx.stroke();
    if (t.pw === 'clean') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5; ctx.setLineDash([3, 13]); ctx.lineDashOffset = -tm * 36; wirePath(ctx, t.m); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
    ctx.restore();
    if (t.type === 'src') {
      const gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34); gl.addColorStop(0, 'rgba(255,240,150,.5)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, TAU); ctx.fill();
      A.emoji(ctx, t.e, cx, cy, 44 + Math.sin(tm * 3 + t.ph) * 2, { shadow: false, rotate: t.e === '💨' ? Math.sin(tm * 3) * 0.12 : 0 });
    } else if (t.type === 'house') {
      if (t.pw === 'clean') {
        const gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, 40); gl.addColorStop(0, 'rgba(255,230,120,.8)'); gl.addColorStop(1, 'rgba(255,230,120,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, TAU); ctx.fill();
      }
      A.emoji(ctx, '🏠', cx, cy + (t.pw === 'clean' ? Math.sin(tm * 5 + t.ph) * 1.5 : 0), 44, { shadow: false, alpha: t.pw === 'clean' ? 1 : 0.55 });
      if (t.pw === 'dirty') K.text(ctx, '😷', cx + 22, cy - 22, { size: 20 });
    } else if (t.type === 'dirty') {
      A.emoji(ctx, t.e, cx, cy, 42, { shadow: false });
      for (let k = 0; k < 2; k++) { const kk = (tm * 0.8 + k / 2 + t.ph) % 1; ctx.fillStyle = `rgba(70,64,60,${0.6 * (1 - kk)})`; ctx.beginPath(); ctx.arc(cx + 12 + kk * 8, cy - 18 - kk * 22, 5 + kk * 7, 0, TAU); ctx.fill(); }
    }
    if (t.pw === 'dirty' && t.type === 'wire') { const kk = (tm * 0.9 + t.ph) % 1; ctx.fillStyle = `rgba(70,64,60,${0.5 * (1 - kk)})`; ctx.beginPath(); ctx.arc(cx + 6, cy - 6 - kk * 22, 5 + kk * 6, 0, TAU); ctx.fill(); }
  }

  return K.start({
    id: 'energia-sabia', title: 'Energía sabia',
    best: { key: 'energiaSabiaPuntos', nameKey: 'energiaSabiaName' },
    init: (g) => {
      const s = { lv: 0, hearts: MAX_HEARTS, score: 0, mood: 'happy', moodT: 0, doneT: 0, msg: '¡Gira los cables!', tiles: [], cols: 4, rows: 3, bx: 0, by: 0, left: 0, stage: 'play', hintTile: -1, hintT: 0, hintsUsed: 0, cur: { c: 0, r: 0 }, hover: -1 };
      loadLevel(s, g);
      return s;
    },

    update(s, dt, g) {
      s.moodT = Math.max(0, s.moodT - dt); if (s.moodT <= 0) s.mood = 'happy';
      s.hintT = Math.max(0, s.hintT - dt); if (s.hintT <= 0) s.hintTile = -1;
      for (const t of s.tiles) if (t.anim < 0) t.anim = Math.min(0, t.anim + dt * 9);
      if (s.stage === 'done') {
        s.doneT -= dt;
        if (s.doneT <= 0) { if (s.lv >= SIZES.length - 1) end(s, g, true); else { s.lv++; loadLevel(s, g); } }
        return;
      }
      s.left -= dt;
      if (s.left <= 0) {
        s.hearts--; s.mood = 'sad'; s.moodT = 1.5; g.sound.play('bad'); g.fx.shake(4, 0.25);
        if (s.hearts <= 0) { end(s, g, false); return; }
        g.fx.float(W / 2, 140, '¡Se acabó el tiempo! Otro intento', '#ffe0d0', 26);
        loadLevel(s, g);
      }
    },

    onKey(e, s, g) {
      if (s.stage !== 'play') return;
      const c = s.cur, k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') c.c = clamp(c.c - 1, 0, s.cols - 1);
      else if (k === 'ArrowRight' || k === 'KeyD') c.c = clamp(c.c + 1, 0, s.cols - 1);
      else if (k === 'ArrowUp' || k === 'KeyW') c.r = clamp(c.r - 1, 0, s.rows - 1);
      else if (k === 'ArrowDown' || k === 'KeyS') c.r = clamp(c.r + 1, 0, s.rows - 1);
      else if (k === 'Space' || k === 'Enter' || k === 'KeyR') rotateTile(s, g, c.r * s.cols + c.c);
      else if (k === 'KeyH') useHint(s, g);
    },
    onPointer(type, x, y, s, g) {
      if (s.stage !== 'play') return;
      const i = tileAt(s, x, y);
      if (type === 'move') { s.hover = i; return; }
      if (type !== 'down') return;
      if (x >= HINT_BTN.x && x <= HINT_BTN.x + HINT_BTN.w && y >= HINT_BTN.y && y <= HINT_BTN.y + HINT_BTN.h) { useHint(s, g); return; }
      if (i >= 0) rotateTile(s, g, i);
    },

    render(ctx, s, g) {
      const t = g.t;
      A.bg(ctx, 'night', t);
      K.rr(ctx, s.bx - 8, s.by - 8, s.cols * TILE + 16, s.rows * TILE + 16, 18); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill();
      for (let i = 0; i < s.tiles.length; i++) drawTile(ctx, s, i, s.tiles[i], g);
      if (s.hintTile >= 0) {
        const c = s.hintTile % s.cols, r = Math.floor(s.hintTile / s.cols);
        K.rr(ctx, s.bx + c * TILE + 1, s.by + r * TILE + 1, TILE - 2, TILE - 2, 14); ctx.strokeStyle = `rgba(255,214,64,${0.6 + Math.sin(t * 10) * 0.4})`; ctx.lineWidth = 5; ctx.stroke();
      }
      if (g.state === 'playing' && s.stage === 'play') {
        const ci = s.hover >= 0 && g.pointer.inside ? s.hover : s.cur.r * s.cols + s.cur.c, cc = ci % s.cols, cr = Math.floor(ci / s.cols);
        K.rr(ctx, s.bx + cc * TILE + 1, s.by + cr * TILE + 1, TILE - 2, TILE - 2, 14); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
      }

      K.panel(ctx, 10, 330, 150, 150, { fill: 'rgba(20,30,70,.45)', radius: 18, shadow: false });
      A.mascot(ctx, 'robot', 85, 392, 30, { mood: s.mood, t, body: '#7fd4ff' });
      K.panel(ctx, 10, 70, 150, 96, { fill: 'rgba(255,255,255,.93)', radius: 18, shadow: false });
      K.paragraph(ctx, s.stage === 'done' ? '¡Todo encendido!' : s.hearts < MAX_HEARTS && s.left > 0 ? 'Tú puedes, ¡gira los cables!' : s.msg, 85, 92, 126, { size: 18, color: '#24406b', lineHeight: 22 });

      K.panel(ctx, 644, 70, 146, 330, { fill: 'rgba(20,30,70,.5)', radius: 18, shadow: false });
      K.text(ctx, 'Limpia', 717, 92, { size: 20, color: '#bff5c8', weight: 700 });
      for (let k = 0; k < 3; k++) A.emoji(ctx, CLEAN_E[k], 670 + k * 44, 128, 32, { shadow: false });
      K.text(ctx, 'Sucia', 717, 176, { size: 20, color: '#ffc9a8', weight: 700 });
      A.emoji(ctx, '🏭', 690, 212, 32, { shadow: false }); A.emoji(ctx, '🛢️', 744, 212, 32, { shadow: false });
      K.text(ctx, 'Casas', 717, 262, { size: 20, color: '#fff3b0', weight: 700 });
      K.text(ctx, `🏠 ${litHouses(s)} / ${totalHouses(s)}`, 717, 302, { size: 28, color: '#fff', weight: 700 });
      K.text(ctx, `Cielo ${s.lv + 1} de ${SIZES.length}`, 717, 358, { size: 18, color: '#c8d4f0' });
      K.rr(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 16); ctx.fillStyle = '#ffd23f'; ctx.fill();
      K.text(ctx, '💡 Pista (H)', HINT_BTN.x + HINT_BTN.w / 2, HINT_BTN.y + HINT_BTN.h / 2 + 1, { size: 20, color: '#3b2a00', weight: 700 });
      g.ui.hud({ score: s.score, level: `${s.lv + 1}/${SIZES.length}`, time: s.left, lives: s.hearts, maxLives: MAX_HEARTS, best: g.bestValue || undefined });
    }
  });
};
