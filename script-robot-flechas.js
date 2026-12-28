// Robot flechas · el niño programa al robot con órdenes (avanzar, girar, recoger) y bucles para llegar a las estrellas.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1]; // arriba, derecha, abajo, izquierda
  const LOOP_FROM = 8;                          // desde este nivel (índice) aparecen los bucles
  const PX = 436, PW = 356, SLOT = 56, GAP = 6;
  const COLOR = { F: '#3d7bff', L: '#9b5de5', R: '#e84fa6', S: '#f59f00', 2: '#ff7a29', 3: '#ff7a29', E: '#d9480f' };
  const SKINS = [
    { bg: 'sky', a: '#d6f6b4', b: '#bdee98', edge: '#5fb546', rock: '#c7e3a5' },
    { bg: 'forest', a: '#f2fad4', b: '#e0f3b2', edge: '#6fbf4e', rock: '#cfe8a6' },
    { bg: 'night', a: '#8e9df5', b: '#7a8ae8', edge: '#4d5bc4', rock: '#6574d6' }
  ];

  // Mapa: # roca · . suelo · * estrella · ^ > v < robot y hacia dónde mira.
  // Programa: F avanzar · L girar a la izquierda · R girar a la derecha · S recoger · 2/3 abrir bucle ×2/×3 · E cerrar bucle.
  const LEVELS = [
    { map: ['..#.', '>..*', '.#..'], sol: 'FFFS', max: 6, msg: 'Pulsa ↑ para avanzar y ★ para coger la estrella.' },
    { map: ['.*.', '...', '#..', '...', '.^.'], sol: 'FFFFS', max: 7, msg: '¿Cuántas casillas hay hasta la estrella? Cuenta.' },
    { map: ['#.#..#', '*....<', '.#..#.'], sol: 'FFFFFS', max: 8, msg: 'Mira hacia dónde mira el robot: ¡esta vez va a la izquierda!' },
    { map: ['..*', '.#.', '>..'], sol: 'FFLFFS', max: 8, msg: 'Usa ← y → para girar. Girar no cambia al robot de casilla.' },
    { map: ['>...', '.##.', '.##.', '...*'], sol: 'FFFRFFFS', max: 10, msg: 'Rodea las rocas: avanza, gira a la derecha y vuelve a avanzar.' },
    { map: ['>..##', '##.##', '##..*'], sol: 'FFRFFLFFS', max: 10, msg: 'Un camino con dos giros. Piensa primero y luego programa.' },
    { map: ['..#..', '*...>', '.#...'], sol: 'LLFFFFS', max: 9, msg: 'El robot mira a la pared. Gira dos veces para darse la vuelta.' },
    { map: ['##*', '#..', '..#', '^##'], sol: 'FRFLFRFLFS', max: 10, msg: 'Una escalera. ¿Ves que las órdenes se repiten?' },
    { map: ['..#....', '>.....*', '.#...#.'], sol: '3FFES', max: 6, msg: 'Un bucle repite lo que hay entre [ y ]. ¡Prueba ×3 [ ↑ ↑ ]!' },
    { map: ['##.*', '#..#', '..##', '^###'], sol: '3FRFLES', max: 8, msg: 'Una escalera con bucle: repite ↑ → ↑ ← tres veces.' },
    { map: ['######*', '####...', '##...##', '>..####'], sol: '3FFLFRES', max: 9, msg: 'Cada escalón es igual. ¿Qué órdenes se repiten?' },
    { map: ['.......', '>.*.*.*', '.......'], sol: '3FFSE', max: 6, msg: 'Pon ★ dentro del bucle para coger todas las estrellas.' },
    { map: ['*.##', '#*.#', '##*.', '###^'], sol: '3FLFRSE', max: 8, msg: 'Una estrella en cada escalón. ¡Escalera hacia la izquierda!' },
    { map: ['#...#', '....*', '....*', '....*', '>.*.*'], sol: '2FFSEL3FSE', max: 10, msg: '¡Último reto! Dos bucles y un giro para cinco estrellas.' }
  ];
  const TOTAL = LEVELS.length;

  const mod4 = n => ((Math.round(n) % 4) + 4) % 4;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const isOpen = ch => ch === '2' || ch === '3';

  function load(s, li) {
    const def = LEVELS[li];
    const rows = def.map.length, cols = def.map[0].length;
    const solid = new Array(rows * cols).fill(false), stars = [];
    let start = { r: 0, c: 0, d: 1 };
    def.map.forEach((line, r) => [...line].forEach((ch, c) => {
      if (ch === '#') solid[r * cols + c] = true;
      else if (ch === '*') stars.push({ r, c, got: false });
      else if ('^>v<'.includes(ch)) start = { r, c, d: '^>v<'.indexOf(ch) };
    }));
    Object.assign(s, {
      li, def, rows, cols, solid, stars, start, prog: [], mode: 'edit', list: [], idx: 0, cur: -1,
      attempts: 0, note: '', noteT: 0, enter: 0, mood: 'happy', moodT: 0, failT: 0, levelStars: s.levelStars || []
    });
    resetBot(s);
  }
  function resetBot(s) {
    s.bot = { r: s.start.r, c: s.start.c, d: s.start.d };
    s.vis = { x: s.start.c, y: s.start.r, a: s.start.d };
    s.act = null; s.cur = -1;
    s.stars.forEach(st => { st.got = false; });
  }

  // Convierte el programa en una lista de acciones; devuelve { error } si los bucles están mal cerrados.
  function expand(prog) {
    const out = []; let i = 0;
    while (i < prog.length) {
      const t = prog[i];
      if (isOpen(t)) {
        let j = i + 1; const body = [];
        while (j < prog.length && prog[j] !== 'E') { body.push({ a: prog[j], ti: j }); j++; }
        if (j >= prog.length) return { error: 'Falta cerrar el bucle con ].' };
        if (!body.length) return { error: 'El bucle está vacío: pon órdenes dentro.' };
        for (let k = 0; k < Number(t); k++) out.push(...body);
        i = j + 1;
      } else if (t === 'E') return { error: 'Sobra un ]: no hay ningún bucle abierto.' };
      else { out.push({ a: t, ti: i }); i++; }
    }
    return { list: out };
  }
  const insideLoop = prog => { let open = false; prog.forEach(t => { if (isOpen(t)) open = true; else if (t === 'E') open = false; }); return open; };

  function say(s, text, secs = 4) { s.note = text; s.noteT = secs; }

  function addToken(g, s, ch) {
    if (g.state !== 'playing' || s.mode !== 'edit') return;
    if (isOpen(ch) && s.li < LOOP_FROM) return;
    if (s.prog.length >= s.def.max) { say(s, 'El programa está lleno. Borra alguna orden con ⌫.'); g.sound.play('bad'); return; }
    const inside = insideLoop(s.prog);
    if (isOpen(ch) && inside) { say(s, 'Dentro de un bucle no cabe otro bucle.'); g.sound.play('bad'); return; }
    if (ch === 'E') {
      if (!inside) { say(s, 'No hay ningún bucle abierto que cerrar.'); g.sound.play('bad'); return; }
      if (isOpen(s.prog[s.prog.length - 1])) { say(s, 'Pon alguna orden dentro del bucle antes de cerrarlo.'); g.sound.play('bad'); return; }
    }
    s.prog.push(ch);
    s.noteT = 0;
    if (ch !== 'E') g.sound.play('pop');
  }
  function removeAt(g, s, i) {
    if (g.state !== 'playing' || s.mode !== 'edit' || i < 0 || i >= s.prog.length) return;
    const t = s.prog[i], drop = new Set([i]);
    if (isOpen(t)) { const j = s.prog.indexOf('E', i); if (j > i) drop.add(j); }
    else if (t === 'E') { for (let j = i - 1; j >= 0; j--) if (isOpen(s.prog[j])) { drop.add(j); break; } }
    s.prog = s.prog.filter((_, k) => !drop.has(k));
    g.sound.play('whoosh');
  }
  function clearAll(g, s) {
    if (g.state !== 'playing' || s.mode !== 'edit' || !s.prog.length) return;
    s.prog = []; s.noteT = 0; g.sound.play('whoosh');
  }
  function hint(g, s) {
    if (g.state !== 'playing' || s.mode !== 'edit') return;
    const sol = [...s.def.sol];
    let k = 0;
    while (k < s.prog.length && k < sol.length && s.prog[k] === sol[k]) k++;
    if (k >= sol.length && s.prog.length === sol.length) { say(s, '¡Ya lo tienes! Pulsa ¡Ejecutar!'); return; }
    s.prog = sol.slice(0, Math.min(sol.length, k + 2));
    say(s, 'Te he puesto una pista. ¡Sigue tú desde ahí!');
    g.sound.play('good');
  }

  function run(g, s) {
    if (g.state !== 'playing' || s.mode !== 'edit') return;
    if (!s.prog.length) { say(s, 'Primero añade órdenes con los botones.'); g.sound.play('bad'); return; }
    const ex = expand(s.prog);
    if (ex.error) { say(s, ex.error); g.sound.play('bad'); return; }
    resetBot(s);
    s.list = ex.list; s.idx = 0; s.mode = 'run'; s.noteT = 0; s.attempts++;
    s.mood = 'happy'; s.moodT = 0;
    g.sound.play('whoosh');
  }

  function fail(g, s, text) {
    s.mode = 'fail'; s.failT = 1.5; s.cur = -1;
    s.mood = 'sad'; s.moodT = 2;
    say(s, text, 5);
    g.sound.play('bad');
    g.fx.shake(4, 0.2);
  }

  function startAct(g, s, a) {
    const from = { x: s.vis.x, y: s.vis.y, a: s.vis.a };
    const act = { a, t: 0, dur: 0.4, from, to: { x: from.x, y: from.y, a: from.a } };
    if (a === 'F') {
      const nr = s.bot.r + DR[s.bot.d], nc = s.bot.c + DC[s.bot.d];
      act.dur = 0.5;
      if (nr < 0 || nc < 0 || nr >= s.rows || nc >= s.cols) { act.bump = 'edge'; act.dur = 0.55; }
      else if (s.solid[nr * s.cols + nc]) { act.bump = 'rock'; act.dur = 0.55; }
      else { act.to.x = nc; act.to.y = nr; }
    } else if (a === 'L') { act.to.a = from.a - 1; act.dur = 0.32; }
    else if (a === 'R') { act.to.a = from.a + 1; act.dur = 0.32; }
    else if (a === 'S') {
      const star = s.stars.find(st => st.r === s.bot.r && st.c === s.bot.c && !st.got);
      if (star) act.star = star; else act.bump = 'nostar';
      act.dur = 0.45;
    }
    s.act = act;
  }

  function finishAct(g, s) {
    const a = s.act; s.act = null;
    s.vis.x = a.to.x; s.vis.y = a.to.y; s.vis.a = a.to.a;
    if (a.bump) {
      if (a.bump === 'rock') fail(g, s, '¡Ay! Hay una roca. Cambia el programa y prueba otra vez.');
      else if (a.bump === 'edge') fail(g, s, '¡Uy! Me saldría del tablero. ¡Casi! Prueba otra vez.');
      else fail(g, s, 'Aquí no hay ninguna estrella. ¡Casi! Prueba otra vez.');
      return;
    }
    if (a.a === 'F') { s.bot.r = Math.round(a.to.y); s.bot.c = Math.round(a.to.x); g.sound.play('tick'); }
    else if (a.a === 'L') s.bot.d = mod4(s.bot.d - 1);
    else if (a.a === 'R') s.bot.d = mod4(s.bot.d + 1);
    else if (a.a === 'S' && a.star) {
      a.star.got = true; s.mood = 'wow'; s.moodT = 0.8;
      const p = cellCenter(s, a.star.c, a.star.r);
      g.fx.burst(p.x, p.y, { colors: ['#ffd23f', '#fff6b0', '#ff9f1c'], count: 18, shape: 's' });
      g.fx.float(p.x, p.y - 10, '¡Estrella!', '#ffe066', 26);
      g.sound.play('good');
      if (s.stars.every(st => st.got)) { win(g, s); return; }
    }
  }

  function win(g, s) {
    s.mode = 'win'; s.cur = -1; s.act = null;
    const used = s.prog.length, par = s.def.sol.length;
    const stars = used <= par ? 3 : used <= par + 2 ? 2 : 1;
    s.winStars = stars; s.winUsed = used;
    s.levelStars[s.li] = Math.max(s.levelStars[s.li] || 0, stars);
    s.mood = 'cheer'; s.moodT = 99; s.noteT = 0;
    g.fx.confetti({ count: 50 });
    g.sound.play(stars === 3 ? 'great' : 'good');
    if (g.setBest(s.li + 1)) s.broke = true;
  }

  function nextLevel(g, s) {
    if (g.state !== 'playing' || s.mode !== 'win') return;
    if (s.li + 1 >= TOTAL) {
      const total = s.levelStars.reduce((n, v) => n + (v || 0), 0), avg = total / TOTAL;
      const stars = avg >= 2.5 ? 3 : avg >= 1.8 ? 2 : 1;
      g.finish({
        title: '¡Robot programado!', stars, score: TOTAL, scoreLabel: 'Niveles',
        subtitle: stars === 3 ? '¡Has llegado a todas las estrellas con muy pocos bloques!' : 'Has completado todos los niveles. Prueba con menos bloques para ganar más estrellas.',
        stats: [['Estrellas', `${total} de ${TOTAL * 3}`]]
      });
      if (s.broke) g.newBest = true;
      return;
    }
    load(s, s.li + 1);
    g.sound.play('whoosh');
  }

  // ----- geometría -----
  function board(s) {
    const cell = Math.floor(Math.min(92, 404 / s.cols, 356 / s.rows));
    const w = cell * s.cols, h = cell * s.rows;
    return { cell, x: 12 + (416 - w) / 2, y: 62 + (362 - h) / 2, w, h };
  }
  function cellCenter(s, c, r) {
    const b = board(s);
    return { x: b.x + (c + 0.5) * b.cell, y: b.y + (r + 0.5) * b.cell };
  }

  // ----- dibujo -----
  function bracket(ctx, x, y, h, dir, lw) {
    const w = h * 0.34;
    ctx.beginPath(); ctx.moveTo(x + dir * w, y - h / 2); ctx.lineTo(x, y - h / 2); ctx.lineTo(x, y + h / 2); ctx.lineTo(x + dir * w, y + h / 2);
    ctx.lineWidth = lw + 3; ctx.strokeStyle = 'rgba(20,30,70,.4)'; ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  function drawIcon(ctx, kind, cx, cy, s) {
    ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(20,30,70,.4)'; ctx.lineWidth = 3;
    if (kind === 'F') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.5, -s * 0.02); ctx.lineTo(s * 0.2, -s * 0.02); ctx.lineTo(s * 0.2, s * 0.5);
      ctx.lineTo(-s * 0.2, s * 0.5); ctx.lineTo(-s * 0.2, -s * 0.02); ctx.lineTo(-s * 0.5, -s * 0.02); ctx.closePath();
      ctx.stroke(); ctx.fill();
    } else if (kind === 'L' || kind === 'R') {
      if (kind === 'R') ctx.scale(-1, 1);
      ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.5); ctx.lineTo(s * 0.3, -s * 0.02); ctx.arc(0, -s * 0.02, s * 0.3, 0, -Math.PI / 2, true); ctx.lineTo(-s * 0.1, -s * 0.32);
      ctx.lineWidth = s * 0.2 + 3; ctx.strokeStyle = 'rgba(20,30,70,.4)'; ctx.stroke();
      ctx.lineWidth = s * 0.2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.56, -s * 0.32); ctx.lineTo(-s * 0.12, -s * 0.66); ctx.lineTo(-s * 0.12, -s * 0.0); ctx.closePath();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,30,70,.4)'; ctx.stroke(); ctx.fill();
    } else if (kind === 'S') {
      K.star(ctx, 0, 0, s * 0.62, '#fff6b0', '#a35a00');
    } else if (kind === '2' || kind === '3') {
      bracket(ctx, -s * 0.5, 0, s * 0.8, 1, 4);
      K.text(ctx, '×' + kind, s * 0.12, 1, { size: s * 0.72, color: '#fff', stroke: 'rgba(20,30,70,.45)', strokeW: 4, weight: 700 });
    } else if (kind === 'E') {
      bracket(ctx, s * 0.12, 0, s * 0.85, -1, 5);
    } else if (kind === 'del') {
      K.text(ctx, '⌫', 0, 1, { size: s * 0.9, color: '#fff', stroke: 'rgba(20,30,70,.45)', strokeW: 4 });
    } else if (kind === 'trash') {
      K.text(ctx, '🗑️', 0, 1, { size: s * 0.8 });
    } else if (kind === 'bulb') {
      K.text(ctx, '💡', 0, 1, { size: s * 0.8 });
    }
    ctx.restore();
  }
  function iconBtn(g, id, x, y, w, h, icon, color, onClick, o = {}) {
    const hover = !o.disabled && g.pointer.inside && g.pointer.x >= x && g.pointer.x <= x + w && g.pointer.y >= y && g.pointer.y <= y + h;
    g.ui.button(id, x, y, w, h, o.label || '', { color, disabled: o.disabled, key: o.key, size: o.size, onClick: () => { if (g.state === 'playing') onClick(); } });
    if (icon) drawIcon(g.ctx, icon, x + (o.label ? 26 : w / 2), y + h / 2 + (hover ? -2 : 0), Math.min(w, h) * (o.iconScale || 0.5));
  }

  function drawRock(ctx, x, y, cell, skin) {
    const cx = x + cell / 2, cy = y + cell * 0.55, r = cell * 0.36;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.78, r * 1.05, r * 0.32, 0, 0, K.TAU); ctx.fill();
    const gr = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.5, r * 0.1, cx, cy, r * 1.2);
    gr.addColorStop(0, '#dfe4ea'); gr.addColorStop(1, skin.bg === 'night' ? '#8d95b8' : '#8a93a2');
    ctx.fillStyle = gr; ctx.strokeStyle = '#5b6372'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - r, cy + r * 0.55); ctx.quadraticCurveTo(cx - r * 1.1, cy - r * 0.3, cx - r * 0.35, cy - r * 0.8);
    ctx.quadraticCurveTo(cx + r * 0.3, cy - r * 1.05, cx + r * 0.85, cy - r * 0.4); ctx.quadraticCurveTo(cx + r * 1.25, cy + r * 0.2, cx + r * 0.9, cy + r * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.22, r * 0.13, -0.6, 0, K.TAU); ctx.fill();
    ctx.restore();
  }
  function drawStar(ctx, x, y, cell, t, phase) {
    const bob = Math.sin(t * 3 + phase) * cell * 0.04;
    ctx.save(); ctx.translate(x, y + bob);
    const gl = ctx.createRadialGradient(0, 0, cell * 0.05, 0, 0, cell * 0.5);
    gl.addColorStop(0, 'rgba(255,240,150,.9)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, cell * 0.5, 0, K.TAU); ctx.fill();
    ctx.rotate(Math.sin(t * 2 + phase) * 0.12);
    K.star(ctx, 0, 0, cell * 0.34, '#ffd23f', '#b86e00');
    K.star(ctx, -cell * 0.04, -cell * 0.05, cell * 0.16, 'rgba(255,255,255,.65)');
    ctx.restore();
  }

  function drawBoard(ctx, s, g) {
    const skin = SKINS[s.li < 4 ? 0 : s.li < 8 ? 1 : 2];
    const b = board(s), { cell } = b;
    const sc = 0.86 + 0.14 * K.easeOutBack(Math.min(1, s.enter));
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(sc, sc); ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    ctx.globalAlpha = Math.min(1, s.enter * 2.5);
    K.panel(ctx, b.x - 10, b.y - 10, b.w + 20, b.h + 20, { fill: 'rgba(255,255,255,.55)', stroke: skin.edge, lineWidth: 5, radius: 22 });
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
      const x = b.x + c * cell, y = b.y + r * cell, solid = s.solid[r * s.cols + c];
      K.rr(ctx, x + 1.5, y + 1.5, cell - 3, cell - 3, cell * 0.16);
      ctx.fillStyle = solid ? skin.rock : (r + c) % 2 ? skin.a : skin.b; ctx.fill();
      if (!solid) { ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke(); }
    }
    // punto de salida
    const sp = { x: b.x + (s.start.c + 0.5) * cell, y: b.y + (s.start.r + 0.5) * cell };
    ctx.fillStyle = 'rgba(40,60,120,.18)'; ctx.beginPath(); ctx.ellipse(sp.x, sp.y + cell * 0.22, cell * 0.36, cell * 0.14, 0, 0, K.TAU); ctx.fill();
    for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (s.solid[r * s.cols + c]) drawRock(ctx, b.x + c * cell, b.y + r * cell, cell, skin);
    s.stars.forEach((st, i) => { if (!st.got) drawStar(ctx, b.x + (st.c + 0.5) * cell, b.y + (st.r + 0.5) * cell, cell, g.t, i * 1.7); });
    // robot
    let vx = s.vis.x, vy = s.vis.y;
    const a = s.act;
    if (a && a.bump && a.bump !== 'nostar') {
      const k = Math.min(1, a.t / a.dur), push = Math.sin(Math.PI * Math.min(1, k * 1.6)) * 0.3;
      vx += DC[mod4(s.vis.a)] * push; vy += DR[mod4(s.vis.a)] * push;
    }
    const rx = b.x + (vx + 0.5) * cell, ry = b.y + (vy + 0.5) * cell;
    const ang = s.vis.a * Math.PI / 2, dirNow = mod4(s.vis.a);
    ctx.fillStyle = 'rgba(30,40,90,.25)'; ctx.beginPath(); ctx.ellipse(rx, ry + cell * 0.36, cell * 0.3, cell * 0.1, 0, 0, K.TAU); ctx.fill();
    A.mascot(ctx, 'robot', rx, ry - cell * 0.06, cell * 0.28, { mood: s.mood, t: g.t, look: dirNow === 1 ? 1 : dirNow === 3 ? -1 : 0, body: '#6f8fe0' });
    // flecha de dirección
    ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang);
    const d0 = cell * 0.44, sz = cell * 0.13;
    ctx.beginPath(); ctx.moveTo(0, -d0 - sz); ctx.lineTo(sz * 1.2, -d0 + sz * 0.6); ctx.lineTo(0, -d0 + sz * 0.1); ctx.lineTo(-sz * 1.2, -d0 + sz * 0.6); ctx.closePath();
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a35a00'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  function drawProgram(ctx, g, s) {
    const loops = s.li >= LOOP_FROM, panelH = loops ? 428 : 366;
    K.panel(ctx, PX, 60, PW, panelH, { fill: 'rgba(255,255,255,.93)', radius: 24 });
    K.text(ctx, 'Tu programa', PX + 18, 80, { size: 22, color: '#2b3a67', align: 'left', weight: 700 });
    const full = s.prog.length >= s.def.max;
    K.text(ctx, `${s.prog.length} / ${s.def.max}`, PX + PW - 18, 80, { size: 22, color: full ? '#d9480f' : '#5a6b99', align: 'right', weight: 700 });
    const x0 = PX + (PW - (5 * SLOT + 4 * GAP)) / 2, y0 = 96;
    const running = s.mode === 'run' || s.mode === 'fail';
    for (let i = 0; i < s.def.max; i++) {
      const x = x0 + (i % 5) * (SLOT + GAP), y = y0 + Math.floor(i / 5) * (SLOT + GAP);
      const t = s.prog[i];
      if (t === undefined) {
        K.rr(ctx, x, y, SLOT, SLOT, 14); ctx.setLineDash([6, 5]); ctx.lineWidth = 3;
        const next = i === s.prog.length && s.mode === 'edit';
        ctx.strokeStyle = next ? '#4d8bff' : '#c4cde4'; ctx.fillStyle = next ? 'rgba(77,139,255,.12)' : 'rgba(196,205,228,.18)';
        ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        continue;
      }
      const active = running && s.cur === i;
      iconBtn(g, 'tile' + i, x, y, SLOT, SLOT, t, COLOR[t], () => removeAt(g, s, i), { disabled: s.mode !== 'edit', iconScale: t === '2' || t === '3' ? 0.52 : 0.5 });
      if (active) {
        K.rr(ctx, x - 3, y - 3, SLOT + 6, SLOT + 6, 17); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = '#2b3a67'; ctx.stroke();
      }
    }
    // mensaje del robot
    K.rr(ctx, PX + 14, 226, PW - 28, 44, 14); ctx.fillStyle = '#e8f0ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#b9ccf5'; ctx.stroke();
    A.mascot(ctx, 'robot', PX + 40, 248, 13, { mood: s.mood === 'sad' ? 'sad' : s.mood === 'cheer' ? 'cheer' : 'happy', t: g.t, body: false, look: 0.5 });
    const text = s.noteT > 0 ? s.note : s.mode === 'win' ? '¡Lo has conseguido! Pulsa Siguiente.' : s.def.msg;
    K.paragraph(ctx, text, PX + 64, text.length > 34 ? 238 : 248, PW - 88, { size: 18, color: '#2b3a67', align: 'left', lineHeight: 19, weight: 500 });

    // paleta de órdenes
    const edit = s.mode === 'edit', roomy = s.prog.length < s.def.max;
    const px = PX + (PW - 334) / 2, can = edit && roomy;
    iconBtn(g, 'bF', px, 278, 76, 60, 'F', COLOR.F, () => addToken(g, s, 'F'), { disabled: !can, iconScale: 0.52 });
    iconBtn(g, 'bL', px + 86, 278, 76, 60, 'L', COLOR.L, () => addToken(g, s, 'L'), { disabled: !can, iconScale: 0.52 });
    iconBtn(g, 'bR', px + 172, 278, 76, 60, 'R', COLOR.R, () => addToken(g, s, 'R'), { disabled: !can, iconScale: 0.52 });
    iconBtn(g, 'bS', px + 258, 278, 76, 60, 'S', COLOR.S, () => addToken(g, s, 'S'), { disabled: !can, iconScale: 0.52 });
    let rowY = 346;
    if (loops) {
      const inside = insideLoop(s.prog);
      iconBtn(g, 'b2', px, rowY, 108, 56, null, COLOR[2], () => addToken(g, s, '2'), { disabled: !can || inside, label: '×2 [', size: 26 });
      iconBtn(g, 'b3', px + 113, rowY, 108, 56, null, COLOR[3], () => addToken(g, s, '3'), { disabled: !can || inside, label: '×3 [', size: 26 });
      iconBtn(g, 'bE', px + 226, rowY, 108, 56, null, COLOR.E, () => addToken(g, s, 'E'), { disabled: !can || !inside, label: '] Cerrar', size: 21 });
      rowY += 66;
    }
    if (s.mode === 'win') {
      iconBtn(g, 'retry', px, rowY, 60, 64, null, '#8a6bd6', () => { if (s.mode === 'win') load(s, s.li); }, { label: '🔁', size: 28 });
      g.ui.button('next', px + 68, rowY, 266, 64, s.li + 1 >= TOTAL ? '🏆 ¡Terminar!' : 'Siguiente ▶', { color: '#34b36b', key: '⏎', size: 28, onClick: () => nextLevel(g, s) });
    } else {
      iconBtn(g, 'del', px, rowY, 60, 64, 'del', '#7a89b8', () => { if (s.prog.length) { s.prog.pop(); g.sound.play('whoosh'); } }, { disabled: !edit || !s.prog.length, iconScale: 0.46 });
      iconBtn(g, 'clr', px + 68, rowY, 60, 64, 'trash', '#7a89b8', () => clearAll(g, s), { disabled: !edit || !s.prog.length, iconScale: 0.46 });
      g.ui.button('run', px + 136, rowY, 198, 64, running ? 'Ejecutando…' : '▶ ¡Ejecutar!', {
        color: '#34b36b', key: '⏎', size: 26, disabled: !edit, onClick: () => run(g, s)
      });
    }
  }

  function drawBottom(ctx, g, s) {
    if (s.mode === 'win') {
      K.panel(ctx, 14, 430, 410, 62, { fill: 'rgba(255,255,255,.94)', radius: 18 });
      for (let i = 0; i < 3; i++) {
        const pop = K.easeOutBack(Math.max(0, Math.min(1, (s.winT - i * 0.18) / 0.35)));
        ctx.save(); ctx.translate(58 + i * 52, 461); ctx.scale(pop, pop);
        K.star(ctx, 0, 0, 22, i < s.winStars ? '#ffd23f' : '#dfe5f2', i < s.winStars ? '#c98a00' : '#bcc6dc');
        ctx.restore();
      }
      const best = s.winUsed <= s.def.sol.length;
      K.text(ctx, `Bloques: ${s.winUsed}`, 232, 450, { size: 22, color: '#2b3a67', align: 'left', weight: 700 });
      K.text(ctx, best ? '¡Con los mínimos!' : `Se puede con ${s.def.sol.length}`, 232, 475, { size: 19, color: best ? '#2f9e44' : '#5a6b99', align: 'left', weight: 600 });
      return;
    }
    const stuck = s.attempts >= 3 && s.mode === 'edit';
    const wob = stuck ? Math.sin(g.t * 6) * 3 : 0;
    ctx.save(); ctx.translate(0, wob);
    g.ui.button('hint', 14, 432, 130, 56, '💡 Pista', { color: stuck ? '#ff7a29' : '#4d8bff', size: 22, disabled: s.mode !== 'edit', key: 'H', onClick: () => hint(g, s) });
    ctx.restore();
    // progreso de niveles
    const startX = 160, step = Math.min(20, 260 / TOTAL);
    for (let i = 0; i < TOTAL; i++) {
      const x = startX + i * step + 8, y = 460, done = s.levelStars[i] || 0;
      if (i === s.li) { ctx.beginPath(); ctx.arc(x, y, 10, 0, K.TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#2b3a67'; ctx.stroke(); }
      else if (done) K.star(ctx, x, y, 9, '#ffd23f', '#b86e00');
      else { ctx.beginPath(); ctx.arc(x, y, 5, 0, K.TAU); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); }
    }
    K.text(ctx, '★ por nivel', startX - 4, 484, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.7)', strokeW: 5, align: 'left', weight: 700 });
  }

  return K.start({
    id: 'robot-flechas', title: 'Robot flechas',
    best: { key: 'robotFlechasHigh', nameKey: 'robotFlechasHighName' },
    init() {
      const s = { levelStars: [], broke: false, winT: 0, winStars: 0, winUsed: 0 };
      load(s, 0);
      return s;
    },
    update(s, dt, g) {
      s.enter = Math.min(1, s.enter + dt / 0.5);
      s.noteT = Math.max(0, s.noteT - dt);
      if (s.moodT > 0 && s.mode !== 'win') { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
      if (s.mode === 'run') {
        if (!s.act) {
          if (s.idx >= s.list.length) { fail(g, s, s.stars.length > 1 ? '¡Casi! Aún faltan estrellas por coger.' : '¡Casi! Me he quedado sin órdenes. Añade más.'); return; }
          const item = s.list[s.idx++]; s.cur = item.ti;
          startAct(g, s, item.a);
        }
        const a = s.act;
        a.t += dt;
        const k = Math.min(1, a.t / a.dur), e = ease(k);
        s.vis.x = a.from.x + (a.to.x - a.from.x) * e; s.vis.y = a.from.y + (a.to.y - a.from.y) * e; s.vis.a = a.from.a + (a.to.a - a.from.a) * e;
        if (k >= 1) finishAct(g, s);
      } else if (s.mode === 'fail') {
        s.failT -= dt;
        if (s.failT <= 0) {
          resetBot(s); s.mode = 'edit'; s.mood = 'happy'; s.moodT = 0;
          const p = cellCenter(s, s.start.c, s.start.r);
          g.fx.burst(p.x, p.y, { colors: ['#fff', '#bcd4ff'], count: 10, speed: 50 });
        }
      } else if (s.mode === 'win') {
        s.winT += dt;
      }
      if (s.mode !== 'win') s.winT = 0;
    },
    onKey(e, s, g) {
      const k = e.key;
      if (s.mode === 'win') { if (k === 'Enter' || k === ' ') nextLevel(g, s); return; }
      if (s.mode !== 'edit') return;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') addToken(g, s, 'F');
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') addToken(g, s, 'L');
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') addToken(g, s, 'R');
      else if (k === ' ' || k === 'ArrowDown' || k === 's' || k === 'S') addToken(g, s, 'S');
      else if (k === '2' || k === '3') addToken(g, s, k);
      else if (k === 'c' || k === 'C' || k === ']') addToken(g, s, 'E');
      else if (k === 'Backspace') { if (s.prog.length) { s.prog.pop(); g.sound.play('whoosh'); } }
      else if (k === 'Delete') clearAll(g, s);
      else if (k === 'Enter') run(g, s);
      else if (k === 'h' || k === 'H') hint(g, s);
    },
    render(ctx, s, g) {
      A.bg(ctx, SKINS[s.li < 4 ? 0 : s.li < 8 ? 1 : 2].bg, g.t);
      drawBoard(ctx, s, g);
      drawProgram(ctx, g, s);
      drawBottom(ctx, g, s);
      g.ui.hud({ score: s.levelStars.reduce((n, v) => n + (v || 0), 0), level: `Nivel ${s.li + 1} de ${TOTAL}`, best: g.bestValue || undefined });
    }
  });
};
