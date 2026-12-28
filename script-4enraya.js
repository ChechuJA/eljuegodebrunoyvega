// 4 en raya · tablero azul con agujeros, fichas con brillo, 1 o 2 jugadores y máquina con 3 niveles.
window.registerGame = function () {
  const K = GameKit, A = K.art, TAU = K.TAU;
  const COLS = 7, ROWS = 6, CELL = 56, PAD = 12;
  const BW = COLS * CELL + PAD * 2, BH = ROWS * CELL + PAD * 2;
  const BX = Math.round((K.W - BW) / 2), BY = 104;
  const R_HOLE = 23, R_CHIP = 22, GHOST_Y = 70;
  const colX = c => BX + PAD + CELL * (c + 0.5);
  const rowY = r => BY + PAD + CELL * (r + 0.5);
  const LEVELS = ['Fácil', 'Normal', 'Difícil'];
  const PREF_KEY = 'bv:4enrayaPrefs';
  const WINS_KEY = 'cuatroEnRayaWins';
  const SIDES = [
    { color: '#e03131', light: '#ffb0a8', dark: '#8f1414', mascot: 'bruno', label: 'Rojo' },
    { color: '#fab005', light: '#fff1a0', dark: '#a86c00', mascot: 'pollo', label: 'Amarillo' }
  ];

  // ---------- lógica pura (tablero, victoria y máquina) ----------
  const Engine = (() => {
    const idx = (r, c) => r * COLS + c;
    const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
    const ORDER = [3, 2, 4, 1, 5, 0, 6];
    const WINDOWS = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of DIRS) {
      const er = r + dr * 3, ec = c + dc * 3;
      if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
      WINDOWS.push([0, 1, 2, 3].map(k => idx(r + dr * k, c + dc * k)));
    }
    const newBoard = () => new Int8Array(COLS * ROWS);
    const landing = (b, c) => { for (let r = ROWS - 1; r >= 0; r--) if (!b[idx(r, c)]) return r; return -1; };
    const isFull = b => { for (let c = 0; c < COLS; c++) if (!b[idx(0, c)]) return false; return true; };
    const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

    function runOf(b, r, c, dr, dc) {
      const p = b[idx(r, c)], cells = [[r, c]];
      for (const sg of [1, -1]) {
        for (let rr = r + dr * sg, cc = c + dc * sg; inside(rr, cc) && b[idx(rr, cc)] === p; rr += dr * sg, cc += dc * sg) cells.push([rr, cc]);
      }
      return cells;
    }
    function wins(b, r, c) {
      for (const [dr, dc] of DIRS) if (runOf(b, r, c, dr, dc).length >= 4) return true;
      return false;
    }
    // Devuelve exactamente las 4 casillas ganadoras que incluyen la última ficha, o null.
    function lineAt(b, r, c) {
      for (const [dr, dc] of DIRS) {
        const run = runOf(b, r, c, dr, dc);
        if (run.length < 4) continue;
        run.sort((a, z) => (dr ? a[0] - z[0] : a[1] - z[1]));
        const i = run.findIndex(p => p[0] === r && p[1] === c);
        const start = Math.max(0, Math.min(i - 1, run.length - 4));
        return run.slice(start, start + 4);
      }
      return null;
    }
    function evaluate(b, me) {
      const opp = 3 - me;
      let sc = 0;
      for (let r = 0; r < ROWS; r++) if (b[idx(r, 3)] === me) sc += 3;
      for (const w of WINDOWS) {
        let m = 0, o = 0;
        for (let k = 0; k < 4; k++) { const v = b[w[k]]; if (v === me) m++; else if (v === opp) o++; }
        if (m && o) continue;
        if (m === 3) sc += 6; else if (m === 2) sc += 2; else if (o === 3) sc -= 5; else if (o === 2) sc -= 2;
      }
      return sc;
    }
    function search(b, depth, alpha, beta, player, ply) {
      if (depth === 0) return evaluate(b, player);
      let best = -Infinity, moved = false;
      for (const c of ORDER) {
        const r = landing(b, c);
        if (r < 0) continue;
        moved = true;
        b[idx(r, c)] = player;
        const v = wins(b, r, c) ? 100000 - ply : -search(b, depth - 1, -beta, -alpha, 3 - player, ply + 1);
        b[idx(r, c)] = 0;
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return moved ? best : 0;
    }
    function winningColumn(b, who) {
      for (const c of ORDER) {
        const r = landing(b, c);
        if (r < 0) continue;
        b[idx(r, c)] = who;
        const w = wins(b, r, c);
        b[idx(r, c)] = 0;
        if (w) return c;
      }
      return -1;
    }
    // level 0: casi al azar con algún bloqueo; 1: búsqueda a 3 jugadas; 2: poda alfa-beta a 6.
    function chooseMove(b, player, level, rand = Math.random) {
      const legal = ORDER.filter(c => landing(b, c) >= 0);
      if (!legal.length) return -1;
      if (level <= 0) {
        const w = winningColumn(b, player);
        if (w >= 0 && rand() < 0.5) return w;
        const bl = winningColumn(b, 3 - player);
        if (bl >= 0 && rand() < 0.5) return bl;
        const weights = legal.map(c => 1 + (3 - Math.abs(3 - c)));
        let pickAt = rand() * weights.reduce((a, z) => a + z, 0);
        for (let i = 0; i < legal.length; i++) { pickAt -= weights[i]; if (pickAt <= 0) return legal[i]; }
        return legal[0];
      }
      const depth = level === 1 ? 3 : 6;
      let best = -Infinity, cols = [];
      for (const c of legal) {
        const r = landing(b, c);
        b[idx(r, c)] = player;
        const v = wins(b, r, c) ? 100000 : -search(b, depth - 1, -Infinity, Infinity, 3 - player, 1);
        b[idx(r, c)] = 0;
        if (v > best) { best = v; cols = [c]; } else if (v === best) cols.push(c);
      }
      return cols[Math.floor(rand() * cols.length)];
    }
    return { idx, newBoard, landing, isFull, wins, lineAt, chooseMove, winningColumn };
  })();

  // ---------- dibujo ----------
  let frontCache = null;
  function boardFront() {
    if (frontCache) return frontCache;
    const SC = 2, off = document.createElement('canvas');
    off.width = BW * SC; off.height = (BH + 16) * SC;
    const c = off.getContext('2d');
    c.scale(SC, SC);
    K.rr(c, 0, 0, BW, BH, 24);
    const g = c.createLinearGradient(0, 0, BW, BH);
    g.addColorStop(0, '#4a86ff'); g.addColorStop(0.5, '#2a5fe0'); g.addColorStop(1, '#1b45b8');
    c.fillStyle = g; c.fill();
    c.save();
    K.rr(c, 0, 0, BW, BH, 24); c.clip();
    const sheen = c.createLinearGradient(0, 0, BW * 0.7, BH);
    sheen.addColorStop(0, 'rgba(255,255,255,.28)'); sheen.addColorStop(0.35, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,40,.18)');
    c.fillStyle = sheen; c.fillRect(0, 0, BW, BH);
    c.restore();
    c.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      c.beginPath(); c.arc(PAD + CELL * (q + 0.5), PAD + CELL * (r + 0.5), R_HOLE, 0, TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      const x = PAD + CELL * (q + 0.5), y = PAD + CELL * (r + 0.5);
      c.lineWidth = 3; c.lineCap = 'round';
      c.strokeStyle = 'rgba(8,30,110,.55)'; c.beginPath(); c.arc(x, y, R_HOLE + 1, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(x, y, R_HOLE + 3.5, -0.2 * Math.PI, 0.7 * Math.PI); c.stroke();
      c.strokeStyle = 'rgba(0,10,70,.45)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, R_HOLE - 1, 0.8 * Math.PI, 1.75 * Math.PI); c.stroke();
    }
    K.rr(c, 1.5, 1.5, BW - 3, BH - 3, 23);
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke();
    K.rr(c, 0, 0, BW, BH, 24);
    c.lineWidth = 3; c.strokeStyle = '#143a9a'; c.stroke();
    frontCache = off;
    return off;
  }

  function drawChip(ctx, x, y, r, side, o = {}) {
    const S = SIDES[side];
    ctx.save();
    ctx.translate(x, y);
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5; }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, S.light); g.addColorStop(0.5, S.color); g.addColorStop(1, S.dark);
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = S.dark; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.64, 0, TAU);
    ctx.lineWidth = r * 0.14; ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.64, 0, TAU);
    ctx.lineWidth = r * 0.07; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.26, r * 0.13, -Math.PI / 4, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
    ctx.restore();
  }

  function banner(ctx, str, y) {
    ctx.save();
    ctx.font = `700 22px ${K.FONT}`;
    const w = Math.min(520, ctx.measureText(str).width + 44);
    K.rr(ctx, K.W / 2 - w / 2, y - 19, w, 38, 19);
    ctx.fillStyle = 'rgba(20,30,70,.72)'; ctx.fill();
    ctx.restore();
    K.text(ctx, str, K.W / 2, y + 1, { size: 22, weight: 700 });
  }

  // ---------- estado y reglas del juego ----------
  function loadPrefs() {
    const [m, l] = String(K.store.get(PREF_KEY, '1,1')).split(',').map(Number);
    return { mode: m === 2 ? 2 : 1, level: l >= 0 && l <= 2 ? l : 1 };
  }
  const isHuman = (s, side) => s.mode === 2 || side === 0;
  const sideName = (s, side) => (s.mode === 2 ? `Jugador ${side + 1}` : side === 0 ? 'Tú' : 'Pollito');

  function newMatch(s) {
    s.board = Engine.newBoard(); s.chips = []; s.turn = 0; s.moves = [0, 0];
    s.col = 3; s.ghostX = colX(3); s.busy = false; s.think = 0; s.aiCol = -1; s.aiWait = 0;
    s.win = null; s.drawn = false; s.closing = false;
    s.react = [0, 0]; s.reactMood = ['happy', 'happy']; s.msg = ''; s.msgT = 0;
    s.phase = 'play';
    if (!isHuman(s, 0)) s.think = 0.7;
  }

  function flash(s, str, secs = 1.6) { s.msg = str; s.msgT = secs; }

  function dropChip(s, g, col) {
    if (s.phase !== 'play' || s.busy || s.win || s.drawn || s.closing) return false;
    const r = Engine.landing(s.board, col);
    if (r < 0) { flash(s, '¡Esa columna está llena! Prueba en otra.'); g.sound.play('bad'); return false; }
    s.board[Engine.idx(r, col)] = s.turn + 1;
    s.chips.push({ c: col, r, side: s.turn, x: colX(col), y: GHOST_Y, vy: 0, landed: false, rest: false });
    s.busy = true; s.moves[s.turn]++;
    g.sound.play('whoosh');
    return true;
  }

  function onLanded(s, g, chip) {
    const S = SIDES[chip.side];
    g.sound.play('pop');
    g.fx.burst(chip.x, chip.y + 8, { colors: [S.light, S.color, '#fff'], count: 8, speed: 60, size: 6, gravity: 280, life: 0.6 });
    s.busy = false;
    const line = Engine.lineAt(s.board, chip.r, chip.c);
    if (line) { endMatch(s, g, chip.side, line); return; }
    if (Engine.isFull(s.board)) { endMatch(s, g, -1, null); return; }
    s.react[chip.side] = 0.9; s.reactMood[chip.side] = 'cheer';
    const next = 1 - chip.side;
    if (Engine.winningColumn(s.board, chip.side + 1) >= 0) {
      s.react[next] = 1.6; s.reactMood[next] = 'wow';
      if (isHuman(s, next)) flash(s, '¡Cuidado! Hay que bloquear una jugada.', 2.2);
    }
    s.turn = next;
    if (!isHuman(s, s.turn)) { s.think = 0.55 + Math.random() * 0.45; s.aiCol = -1; }
  }

  function endMatch(s, g, winner, cells) {
    s.closing = true; s.msgT = 0;
    if (winner >= 0) {
      s.win = { side: winner, cells };
      g.sound.play('great');
      for (const [r, c] of cells) g.fx.burst(colX(c), rowY(r), { colors: [SIDES[winner].light, '#fff', '#ffd23f'], count: 10, speed: 120 });
    } else { s.drawn = true; g.sound.play('good'); }
    g.after(2.1, () => finishMatch(s, g, winner));
  }

  function finishMatch(s, g, winner) {
    const lvl = LEVELS[s.level];
    const stats = [['Fichas puestas', s.moves[0] + s.moves[1]]];
    if (winner < 0) {
      g.finish({ title: '¡Empate!', subtitle: 'El tablero se ha llenado. ¡Qué partida tan igualada!', stars: 2, stats, win: true });
    } else if (s.mode === 2) {
      g.finish({ title: `¡Gana el Jugador ${winner + 1}!`, subtitle: `Ha conseguido cuatro fichas ${SIDES[winner].label === 'Rojo' ? 'rojas' : 'amarillas'} en raya. ¡Buena partida!`, stars: 3, stats, win: true });
    } else if (winner === 0) {
      const total = K.store.num(WINS_KEY, 0) + 1;
      g.finish({
        title: '¡Has ganado!', subtitle: s.level === 2 ? '¡Increíble! Has vencido al nivel Difícil.' : '¡Cuatro en raya! Prueba un nivel más difícil.',
        stars: s.level === 0 ? 2 : 3, score: total, scoreLabel: 'Victorias', stats: [['Nivel', lvl]], win: true
      });
    } else {
      g.finish({ title: '¡Casi!', subtitle: 'Esta vez ha ganado Pollito. ¡Otra partida y lo consigues!', stars: 1, stats: [['Nivel', lvl], stats[0]], win: false });
    }
  }

  function startFromMenu(s, g) {
    K.store.set(PREF_KEY, `${s.mode},${s.level}`);
    g.sound.play('good');
    newMatch(s);
    g.say(s.mode === 2 ? 'Dos jugadores. Empieza el rojo.' : `Un jugador, nivel ${LEVELS[s.level]}. Empiezas tú.`);
  }

  function colAt(x) {
    return K.clamp(Math.floor((x - BX - PAD) / CELL), 0, COLS - 1);
  }

  // ---------- interfaz del selector ----------
  function drawMenu(ctx, s, g) {
    K.panel(ctx, 140, 66, 520, 396, { fill: 'rgba(255,255,255,.93)' });
    K.text(ctx, '¿Cómo quieres jugar?', 400, 108, { size: 34, color: '#2b3a67', weight: 700 });
    const focusRing = (x, y, w, h) => {
      K.rr(ctx, x - 5, y - 5, w + 10, h + 10, 22); ctx.lineWidth = 4; ctx.strokeStyle = '#ffb703'; ctx.stroke();
    };
    const choose = (row, fn) => () => { s.row = row; fn(); g.sound.play('click'); };
    const pb = [[170, '👤 1 jugador', 1, '1'], [405, '👥 2 jugadores', 2, '2']];
    pb.forEach(([x, label, mode, key]) => {
      g.ui.button('mode' + mode, x, 140, 225, 60, label, { color: '#2f9e44', selected: s.mode === mode, key, onClick: choose(0, () => { s.mode = mode; }) });
      if (s.row === 0 && s.mode === mode) focusRing(x, 140, 225, 60);
    });
    K.text(ctx, s.mode === 1 ? 'Nivel de Pollito, la máquina' : 'Dos jugadores: pasaos el ratón o el teclado', 400, 232, { size: 20, color: '#5a6b99' });
    ['😊 Fácil', '🙂 Normal', '😎 Difícil'].forEach((label, i) => {
      const x = 170 + i * 158;
      g.ui.button('lvl' + i, x, 252, 144, 60, label, { color: ['#4dabf7', '#7950f2', '#e64980'][i], selected: s.mode === 1 && s.level === i, disabled: s.mode === 2, size: 24, onClick: choose(1, () => { s.level = i; }) });
      if (s.row === 1 && s.mode === 1 && s.level === i) focusRing(x, 252, 144, 60);
    });
    g.ui.button('go', 230, 336, 340, 68, '▶ ¡A jugar!', { color: '#f76707', size: 34, onClick: () => startFromMenu(s, g) });
    if (s.row === 2) focusRing(230, 336, 340, 68);
    K.text(ctx, '← → elegir · ↑ ↓ cambiar de fila · Enter empezar', 400, 438, { size: 18, color: '#5a6b99' });
  }

  function moodOf(s, side) {
    if (s.win) return s.win.side === side ? 'cheer' : 'sad';
    if (s.drawn) return 'wow';
    return s.react[side] > 0 ? s.reactMood[side] : 'happy';
  }

  function sidePanel(ctx, s, g, side) {
    const S = SIDES[side], w = 150, x = side === 0 ? 14 : K.W - 14 - w, y = 112, h = 296;
    const active = s.phase === 'play' && s.turn === side && !s.win && !s.drawn;
    ctx.save();
    if (active) { ctx.shadowColor = S.color; ctx.shadowBlur = 22; }
    K.panel(ctx, x, y, w, h, { fill: 'rgba(255,255,255,.9)', stroke: active ? S.color : 'rgba(255,255,255,.9)', lineWidth: active ? 6 : 4, shadow: !active });
    ctx.restore();
    A.mascot(ctx, S.mascot, x + w / 2, y + 92, 42, { mood: moodOf(s, side), t: g.t + side * 1.7, look: side === 0 ? 0.8 : -0.8, wave: s.win && s.win.side === side });
    drawChip(ctx, x + 28, y + 196, 15, side);
    K.text(ctx, sideName(s, side), x + 50, y + 197, { size: 22, color: '#2b3a67', weight: 700, align: 'left' });
    let status = '';
    if (s.win) status = s.win.side === side ? '¡Cuatro en raya!' : '¡Casi!';
    else if (s.drawn) status = '¡Empate!';
    else if (active) status = !isHuman(s, side) ? 'Pensando…' : s.mode === 2 ? '¡Tu turno!' : '¡Te toca!';
    else status = 'Esperando';
    K.text(ctx, status, x + w / 2, y + 242, { size: 20, color: active ? S.dark : '#6b7aa3', weight: 700 });
    K.text(ctx, `Fichas: ${s.moves[side]}`, x + w / 2, y + 270, { size: 18, color: '#6b7aa3' });
  }

  return K.start({
    id: '4enraya', title: '4 en raya', countdown: false,
    best: { key: WINS_KEY, nameKey: WINS_KEY + 'Name' },
    engine: Engine,
    init: () => {
      const p = loadPrefs();
      const s = { phase: 'menu', mode: p.mode, level: p.level, row: 2 };
      newMatch(s); s.phase = 'menu';
      return s;
    },

    update(s, dt, g) {
      s.msgT = Math.max(0, s.msgT - dt);
      s.react[0] = Math.max(0, s.react[0] - dt); s.react[1] = Math.max(0, s.react[1] - dt);
      if (s.phase !== 'play') return;
      s.ghostX += (colX(s.col) - s.ghostX) * (1 - Math.exp(-16 * dt));
      for (const ch of s.chips) {
        if (ch.rest) continue;
        ch.vy += 2800 * dt; ch.y += ch.vy * dt;
        const ty = rowY(ch.r);
        if (ch.y >= ty) {
          ch.y = ty;
          if (!ch.landed) { ch.landed = true; onLanded(s, g, ch); }
          if (ch.vy > 170) ch.vy = -ch.vy * 0.3; else { ch.vy = 0; ch.rest = true; }
        }
      }
      if (s.closing || s.busy || isHuman(s, s.turn)) return;
      if (s.aiCol < 0) {
        s.think -= dt;
        if (s.think > 0) return;
        s.aiCol = Engine.chooseMove(s.board, s.turn + 1, s.level);
        s.col = s.aiCol; s.aiWait = 0.35;
      } else {
        s.aiWait -= dt;
        if (s.aiWait <= 0) { const c = s.aiCol; s.aiCol = -1; dropChip(s, g, c); }
      }
    },

    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'menu') {
        if (k === 'Enter' || k === ' ') { startFromMenu(s, g); return; }
        const rows = s.mode === 1 ? [0, 1, 2] : [0, 2];
        if (k === 'ArrowUp' || k === 'ArrowDown') {
          const at = Math.max(0, rows.indexOf(s.row));
          s.row = rows[(at + (k === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length];
        } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
          const d = k === 'ArrowLeft' ? -1 : 1;
          if (s.row === 0) s.mode = s.mode === 1 ? 2 : 1;
          else if (s.row === 1 && s.mode === 1) s.level = K.clamp(s.level + d, 0, 2);
        } else return;
        g.sound.play('click');
        return;
      }
      if (!isHuman(s, s.turn) || s.closing) return;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { s.col = (s.col + COLS - 1) % COLS; g.sound.play('tick'); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { s.col = (s.col + 1) % COLS; g.sound.play('tick'); }
      else if (k === 'Enter' || k === ' ' || k === 'ArrowDown' || k === 's' || k === 'S') dropChip(s, g, s.col);
      else if (/^[1-7]$/.test(k)) { s.col = Number(k) - 1; dropChip(s, g, s.col); }
    },

    onPointer(type, x, y, s, g) {
      if (s.phase !== 'play' || !isHuman(s, s.turn) || s.closing) return;
      if (x < BX || x > BX + BW || y < 40 || y > BY + BH) return;
      s.col = colAt(x);
      if (type === 'down') dropChip(s, g, s.col);
    },

    render(ctx, s, g) {
      A.bg(ctx, 'candy', g.t);
      if (s.phase === 'menu') {
        A.mascot(ctx, 'bruno', 80, 250, 46, { mood: 'happy', t: g.t, look: 0.8, wave: true });
        A.mascot(ctx, 'pollo', 720, 250, 46, { mood: 'cheer', t: g.t + 1, look: -0.8 });
        drawMenu(ctx, s, g);
        return;
      }

      ctx.save();
      ctx.fillStyle = 'rgba(40,20,80,.2)';
      ctx.beginPath(); ctx.ellipse(K.W / 2, BY + BH + 8, BW / 2 + 6, 9, 0, 0, TAU); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = '#143a9a';
      K.rr(ctx, BX + 26, BY + BH - 8, 54, 20, 7); ctx.fill();
      K.rr(ctx, BX + BW - 80, BY + BH - 8, 54, 20, 7); ctx.fill();
      K.rr(ctx, BX, BY, BW, BH, 24);
      ctx.fillStyle = 'rgba(10,25,85,.78)'; ctx.fill();
      ctx.restore();

      for (const ch of s.chips) if (ch.rest) drawChip(ctx, ch.x, ch.y, R_CHIP, ch.side);
      ctx.drawImage(boardFront(), BX, BY, BW, BH + 16);
      for (const ch of s.chips) if (!ch.rest) drawChip(ctx, ch.x, ch.y, R_CHIP, ch.side, { shadow: true });

      const humanTurn = isHuman(s, s.turn) && !s.closing;
      if (humanTurn && !s.busy) {
        K.rr(ctx, colX(s.col) - CELL / 2 + 3, BY + 6, CELL - 6, BH - 12, 14);
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
      }
      if (s.win) {
        const pulse = 0.5 + 0.5 * Math.sin(g.t * 8), pts = s.win.cells.map(([r, c]) => [colX(c), rowY(r)]);
        ctx.save();
        ctx.lineCap = 'round'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 16;
        ctx.strokeStyle = `rgba(255,255,255,${0.55 + 0.35 * pulse})`; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
        ctx.lineWidth = 5; ctx.strokeStyle = SIDES[s.win.side].color;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[3][0], pts[3][1]); ctx.stroke();
        ctx.shadowBlur = 0;
        pts.forEach(([x, y], i) => {
          ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,255,255,${0.75 + 0.25 * pulse})`;
          ctx.beginPath(); ctx.arc(x, y, R_HOLE + 5 + pulse * 2, 0, TAU); ctx.stroke();
          A.emoji(ctx, '✨', x + 12, y - 14 + Math.sin(g.t * 6 + i) * 3, 18, { shadow: false });
        });
        ctx.restore();
      }
      if (!s.win && !s.drawn && s.phase === 'play' && !s.busy && !s.closing) {
        drawChip(ctx, s.ghostX, GHOST_Y + Math.sin(g.t * 5) * 3, R_CHIP, s.turn, { shadow: true, alpha: humanTurn ? 1 : 0.85 });
      }

      sidePanel(ctx, s, g, 0); sidePanel(ctx, s, g, 1);
      let msg = s.msgT > 0 ? s.msg : '';
      if (!msg) {
        if (s.win) msg = s.mode === 2 ? `¡Gana el Jugador ${s.win.side + 1}!` : s.win.side === 0 ? '¡Has ganado! ¡Qué jugada!' : '¡Casi! Pollito ha ganado esta vez';
        else if (s.drawn) msg = '¡Empate! Tablero lleno';
        else if (!isHuman(s, s.turn)) msg = 'Pollito está pensando…';
        else msg = s.mode === 2 ? `Turno del Jugador ${s.turn + 1}: elige columna` : 'Tu turno: elige una columna';
      }
      banner(ctx, msg, 27);
      K.text(ctx, '← → mover · Enter soltar · o toca una columna', 400, 489, { size: 18, color: '#4b3a85', stroke: 'rgba(255,255,255,.85)', strokeW: 4 });
      g.ui.hud({ best: g.bestValue || undefined });
    }
  });
};
