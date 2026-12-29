// Alcalá: tapas y zumos. Bruno y Vega atienden una cafetería de la plaza: cada cliente pide una tapa y una bebida.
window.registerGame = function () {
  const K = GameKit, A = K.art, adv = K.adv;
  const { W, TAU, clamp, lerp, rnd, rint, pick, rr, text, easeOutBack } = K;

  const TX = [125, 310, 490, 675], TY = 330, HEAD_Y = 262, TOTAL = 14, MAX_LIVES = 3, STAR_SCORE = 600;
  const SLOT_X0 = 39, SLOT_P = 122, SLOT_W = 112, SLOT_Y = 434, SLOT_H = 58;
  const ITEMS = [
    { id: 'tortilla', ch: '🥔', name: 'Tortilla', food: true },
    { id: 'pincho', ch: '🍞', name: 'Pincho', food: true },
    { id: 'queso', ch: '🧀', name: 'Queso', food: true },
    { id: 'zumo', ch: '🍊', name: 'Zumo', food: false },
    { id: 'refresco', ch: '🥤', name: 'Refresco', food: false },
    { id: 'agua', ch: '💧', name: 'Agua', food: false }
  ];
  const KINDS = ['gato', 'perro', 'conejo', 'oso', 'pollo', 'buho', 'rana', 'panda'];
  const SHIRTS = ['#ff8fab', '#74c0fc', '#ffd43b', '#69db7c', '#b197fc', '#ffa94d'];
  const levelOf = (n) => (n < 4 ? 1 : n < 9 ? 2 : 3);

  // ---------- escenario ----------
  function gingham(c, x, y, w, h, a) {
    c.save(); c.globalAlpha = a;
    c.fillStyle = '#fff';
    for (let i = 0; x + i * 14 < x + w; i++) c.fillRect(x + i * 14, y, 7, h);
    c.globalAlpha = a * 0.6;
    for (let j = 0; y + j * 14 < y + h; j++) c.fillRect(x, y + j * 14, w, 7);
    c.restore();
  }

  function drawFacade(c) {
    const rand = A.seeded(21);
    const sky = c.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#79c8f7'); sky.addColorStop(0.55, '#bfe6fb'); sky.addColorStop(1, '#ffeec8');
    c.fillStyle = sky; c.fillRect(0, 0, W, 320);
    A.sun(c, 120, 82, 34, 0);
    // torre del campanario (detrás)
    c.fillStyle = '#c9744f'; c.fillRect(670, 98, 64, 210);
    c.fillStyle = '#b5603f'; for (let y = 108; y < 300; y += 14) { c.fillRect(670, y, 64, 2); }
    c.fillStyle = '#fff2d2'; c.fillRect(670, 98, 5, 210); c.fillRect(729, 98, 5, 210);
    c.fillStyle = '#6b3b2c'; c.beginPath(); c.moveTo(690, 190); c.arc(702, 190, 12, Math.PI, 0); c.lineTo(714, 226); c.lineTo(690, 226); c.fill();
    c.fillStyle = '#ffd86b'; c.beginPath(); c.arc(702, 150, 7, 0, TAU); c.fill(); c.strokeStyle = '#7a4a2a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#b5603f'; c.beginPath(); c.moveTo(664, 98); c.lineTo(702, 74); c.lineTo(740, 98); c.closePath(); c.fill();
    // fachada con balcones
    const wall = c.createLinearGradient(0, 92, 0, 200); wall.addColorStop(0, '#f0b56e'); wall.addColorStop(1, '#e49b58');
    c.fillStyle = wall; c.fillRect(0, 96, 660, 110);
    c.fillStyle = '#e49b58'; c.fillRect(734, 120, 66, 90);
    c.fillStyle = '#b5573b'; c.fillRect(0, 88, 660, 10);
    for (let x = 0; x < 660; x += 16) { c.fillStyle = x % 32 ? '#a24b31' : '#c4694a'; c.fillRect(x, 88, 14, 7); }
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 82;
      if (i === 5 || (x > 620)) continue;
      c.fillStyle = '#fff4dc'; rr(c, x - 4, 108, 46, 62, 4); c.fill();
      c.fillStyle = '#2d4f62'; rr(c, x, 112, 38, 54, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 4, 116, 14, 20);
      c.fillStyle = '#3f8a61'; c.fillRect(x - 10, 112, 9, 54); c.fillRect(x + 39, 112, 9, 54);
      c.strokeStyle = '#2b2b3a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 6, 170); c.lineTo(x + 44, 170); c.stroke();
      for (let r = 0; r < 6; r++) { c.beginPath(); c.moveTo(x - 4 + r * 9, 170); c.lineTo(x - 4 + r * 9, 182); c.stroke(); }
      c.fillStyle = '#ff6b8b'; [0, 1, 2].forEach((k) => { c.beginPath(); c.arc(x + 6 + k * 13, 166, 4, 0, TAU); c.fill(); });
    }
    // cartel de la cafetería
    c.fillStyle = '#7a4a2a'; rr(c, 358, 100, 84, 26, 8); c.fill();
    c.fillStyle = '#ffe9a8'; rr(c, 362, 104, 76, 18, 6); c.fill();
    text(c, 'TAPAS', 400, 114, { size: 14, color: '#7a4a2a', weight: 800 });
    // soportales
    c.fillStyle = '#e2d6c0'; c.fillRect(0, 196, W, 108);
    c.fillStyle = '#cfc2aa'; c.fillRect(0, 196, W, 8);
    for (let i = 0; i < 8; i++) {
      const bx = 14 + i * 100, cx = bx + 36;
      const g2 = c.createLinearGradient(0, 208, 0, 304); g2.addColorStop(0, '#4b3329'); g2.addColorStop(1, '#8a6a55');
      c.fillStyle = g2; c.beginPath(); c.moveTo(bx, 304); c.lineTo(bx, 246); c.arc(cx, 246, 36, Math.PI, 0); c.lineTo(bx + 72, 304); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,214,120,.6)'; c.beginPath(); c.arc(cx, 232, 4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(cx, 246, 36, Math.PI * 1.1, Math.PI * 1.5); c.lineTo(cx, 246); c.fill();
      c.fillStyle = '#d3c6ae'; c.fillRect(bx + 72, 226, 28, 78);
      c.fillStyle = '#f3ead8'; c.fillRect(bx + 72, 226, 6, 78);
      c.fillStyle = '#bfb198'; c.fillRect(bx + 68, 296, 36, 8); c.fillRect(bx + 68, 222, 36, 6);
    }
    // suelo de la plaza
    const fl = c.createLinearGradient(0, 300, 0, 500); fl.addColorStop(0, '#eedfb7'); fl.addColorStop(1, '#d6bb85');
    c.fillStyle = fl; c.fillRect(0, 304, W, 196);
    for (let i = 0; i < 170; i++) {
      const y = 308 + Math.pow(rand(), 0.8) * 190, k = (y - 300) / 200, rx = 12 + k * 22, ry = 4 + k * 8, x = rand() * W;
      c.fillStyle = `rgba(${150 + rand() * 40},${120 + rand() * 30},${70 + rand() * 20},.20)`;
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(120,90,50,.14)'; c.lineWidth = 1.2; c.stroke();
    }
    const sh = c.createLinearGradient(0, 304, 0, 330); sh.addColorStop(0, 'rgba(70,45,25,.3)'); sh.addColorStop(1, 'rgba(70,45,25,0)');
    c.fillStyle = sh; c.fillRect(0, 304, W, 26);
    // quiosco de música
    c.fillStyle = 'rgba(60,40,20,.22)'; c.beginPath(); c.ellipse(400, 306, 56, 9, 0, 0, TAU); c.fill();
    c.fillStyle = '#b9ad98'; rr(c, 360, 282, 80, 22, 6); c.fill();
    c.fillStyle = '#2f7d6b';
    for (let i = 0; i < 5; i++) c.fillRect(366 + i * 15, 238, 5, 46);
    c.strokeStyle = '#2f7d6b'; c.lineWidth = 3; c.beginPath(); c.moveTo(362, 262); c.lineTo(438, 262); c.stroke();
    c.fillStyle = '#e8453c'; c.beginPath(); c.moveTo(354, 240); c.quadraticCurveTo(400, 200, 446, 240); c.closePath(); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(354 + i * 23, 240); c.quadraticCurveTo(372 + i * 12, 218, 400, 212); c.lineTo(400, 240); c.closePath(); if (i % 2) c.fill(); }
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(400, 207, 4, 0, TAU); c.fill();
    // farolas
    [40, 762].forEach((x) => {
      c.fillStyle = '#3a4151'; c.fillRect(x - 3, 168, 6, 136); c.fillRect(x - 9, 298, 18, 8);
      c.fillStyle = 'rgba(255,236,150,.4)'; c.beginPath(); c.arc(x, 160, 18, 0, TAU); c.fill();
      c.fillStyle = '#ffe58a'; rr(c, x - 8, 148, 16, 22, 5); c.fill(); c.strokeStyle = '#3a4151'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#3a4151'; c.beginPath(); c.moveTo(x - 12, 148); c.lineTo(x, 138); c.lineTo(x + 12, 148); c.closePath(); c.fill();
    });
  }

  function drawTable(c) {
    c.fillStyle = 'rgba(60,40,20,.25)'; c.beginPath(); c.ellipse(85, 82, 70, 10, 0, 0, TAU); c.fill();
    c.save();
    c.beginPath(); c.moveTo(11, 34);
    for (let i = 0; i < 7; i++) { const x0 = 11 + i * 21.14; c.lineTo(x0, 56); c.quadraticCurveTo(x0 + 10.57, 78, x0 + 21.14, 56); }
    c.lineTo(159, 34); c.closePath(); c.fillStyle = '#e8453c'; c.fill(); c.clip();
    gingham(c, 11, 34, 150, 50, 0.85);
    c.restore();
    c.save(); c.beginPath(); c.ellipse(85, 34, 76, 20, 0, 0, TAU); c.fillStyle = '#e8453c'; c.fill(); c.clip();
    gingham(c, 9, 14, 154, 40, 0.9); c.restore();
    c.strokeStyle = '#b82f2f'; c.lineWidth = 2; c.beginPath(); c.ellipse(85, 34, 76, 20, 0, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(190,230,255,.85)'; rr(c, 130, 24, 8, 12, 3); c.fill();
    c.strokeStyle = '#3f8a61'; c.lineWidth = 2; c.beginPath(); c.moveTo(134, 24); c.lineTo(134, 14); c.stroke();
    c.fillStyle = '#ff6b8b'; c.beginPath(); c.arc(134, 12, 4.5, 0, TAU); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(134, 12, 1.8, 0, TAU); c.fill();
  }

  function drawStork(c, x, y, t) {
    const clatter = (t % 5) < 1.1, bob = Math.sin(t * 2.4);
    c.save(); c.translate(x, y);
    c.strokeStyle = '#8a5a35'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-26 + i * 6, 6); c.lineTo(-20 + i * 6 + (i % 2 ? 4 : -4), -2); c.stroke(); }
    c.fillStyle = '#a77045'; c.beginPath(); c.ellipse(0, 4, 28, 9, 0, 0, TAU); c.fill();
    c.strokeStyle = '#e8553c'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-4, -2); c.lineTo(-4, 6); c.moveTo(5, -2); c.lineTo(5, 6); c.stroke();
    c.fillStyle = '#fff'; c.strokeStyle = '#cfd6e6'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, -14, 12, 15, 0.1, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#2a2d3a'; c.beginPath(); c.ellipse(-5, -11, 6, 11, 0.35, 0, TAU); c.fill();
    const hx = 6, hy = clatter ? -36 : -33 + bob;
    c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(4, -22); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 5.5, 0, TAU); c.fill();
    c.fillStyle = '#2a2d3a'; c.beginPath(); c.arc(hx + 2, hy - 1, 1.2, 0, TAU); c.fill();
    const open = clatter ? Math.abs(Math.sin(t * 38)) * 0.32 : 0.04, tilt = clatter ? -0.7 : 0.18;
    c.fillStyle = '#f0643c';
    [-1, 1].forEach((s) => { c.save(); c.translate(hx + 3, hy + 1); c.rotate(tilt + s * open); c.beginPath(); c.moveTo(0, 0); c.lineTo(24, s * 0.6); c.lineTo(0, s * 3); c.closePath(); c.fill(); c.restore(); });
    c.restore();
  }

  const BG = adv.layer(W, 500, drawFacade);
  const TABLE_L = adv.layer(170, 100, drawTable);

  // ---------- personajes ----------
  function drawWaiter(ctx, w, g) {
    const r = 17, bob = Math.sin(g.t * 4 + w.ph) * 1.4;
    ctx.save(); ctx.translate(w.x, 392 + bob);
    A.mascot(ctx, w.who, 0, 0, r, { mood: w.cheerT > 0 ? 'cheer' : 'happy', t: g.t + w.ph, body: '#2f3e6e', look: clamp((w.tx - w.x) / 60, -1, 1) });
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9d3ee'; ctx.lineWidth = 1.5;
    rr(ctx, -r * 0.5, r * 1.0, r, r * 0.72, r * 0.2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.moveTo(0, r * 0.86); ctx.lineTo(-r * 0.3, r * 0.72); ctx.lineTo(-r * 0.3, r * 1.0); ctx.closePath();
    ctx.moveTo(0, r * 0.86); ctx.lineTo(r * 0.3, r * 0.72); ctx.lineTo(r * 0.3, r * 1.0); ctx.closePath(); ctx.fill();
    if (w.cheerT > 0 && w.carry >= 0) {
      ctx.fillStyle = '#d9dee9'; ctx.strokeStyle = '#9aa6c0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(r * 1.3, r * 0.7, 17, 5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      A.emoji(ctx, ITEMS[w.carry].ch, r * 1.3, r * 0.7 - 13, 24);
    }
    ctx.restore();
  }

  function moodOf(c) {
    if (c.moodT > 0) return c.mood2;
    if (c.state === 'eat') return 'cheer';
    if (c.state === 'out') return c.angry ? 'sad' : 'cheer';
    return c.pat / c.patMax > 0.35 ? 'happy' : 'sad';
  }

  function drawCustomer(ctx, c, tx, g) {
    let ox = 0, oy = 0, a = 1, sc = 1;
    if (c.state === 'in') { const e = easeOutBack(clamp(c.t / 0.55, 0, 1)); oy = (1 - e) * 60; sc = 0.6 + 0.4 * e; a = clamp(c.t / 0.25, 0, 1); }
    if (c.state === 'out') { const e = clamp(c.t / 0.9, 0, 1); ox = c.dir * e * e * 160; a = 1 - e * e; }
    ctx.save(); ctx.globalAlpha = a; ctx.translate(tx + ox, HEAD_Y + oy); ctx.scale(sc, sc);
    const calling = c.state === 'wait' && c.pat / c.patMax < 0.5;
    A.mascot(ctx, c.kind, 0, 0, 26, { mood: moodOf(c), t: g.t + c.seed, body: c.shirt, wave: calling, look: c.state === 'wait' ? Math.sin(g.t * 0.9 + c.seed) * 0.5 : 0 });
    ctx.restore();
  }

  function drawPlates(ctx, c, tx, g) {
    const n = c.order.length;
    c.order.forEach((o, k) => {
      if (!o.done) return;
      const px = tx + (n === 1 ? 0 : (k ? 30 : -30)), it = ITEMS[o.item];
      const fade = c.state === 'out' ? 1 - clamp(c.t / 0.5, 0, 1) : 1;
      if (fade <= 0) return;
      ctx.save(); ctx.globalAlpha = fade;
      if (it.food) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9d3ee'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(px, TY + 4, 25, 7, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      A.emoji(ctx, it.ch, px, TY - 7 - (o.pop > 0 ? Math.sin(o.pop * 8) * 6 : 0), 28);
      ctx.restore();
    });
  }

  function drawOrder(ctx, c, tx, g) {
    if (c.state !== 'wait' && !(c.state === 'in' && c.t > 0.35)) return;
    const n = c.order.length, w = 32 + n * 44, h = 70, x = tx - w / 2, y = 120;
    const pop = easeOutBack(clamp((c.t - (c.state === 'in' ? 0.35 : 0.2)) / 0.3, 0, 1)) || 0.01;
    const frac = c.pat / c.patMax, urgent = c.state === 'wait' && frac < 0.3;
    ctx.save(); ctx.translate(tx + (urgent ? Math.sin(g.t * 34) * 1.6 : 0), y + h); ctx.scale(pop, pop); ctx.translate(-tx, -(y + h));
    ctx.shadowColor = 'rgba(15,25,60,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    rr(ctx, x, y, w, h, 16); ctx.fillStyle = urgent ? '#fff1ef' : '#fff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 9, y + h - 2); ctx.lineTo(tx + 9, y + h - 2); ctx.lineTo(tx, y + h + 14); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 3; ctx.strokeStyle = urgent ? '#e8453c' : '#2b3a67'; rr(ctx, x, y, w, h, 16); ctx.stroke();
    ctx.fillStyle = urgent ? '#fff1ef' : '#fff'; ctx.fillRect(tx - 8, y + h - 4, 16, 6);
    c.order.forEach((o, k) => {
      const cx = tx - (n - 1) * 22 + k * 44, cy = y + 30;
      ctx.save(); ctx.globalAlpha = o.done ? 0.3 : 1;
      A.emoji(ctx, ITEMS[o.item].ch, cx, cy + (o.done ? 0 : Math.sin(g.t * 4 + k) * 1.5), 34);
      ctx.restore();
      if (o.done) { ctx.strokeStyle = '#2fb85a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 10, cy); ctx.lineTo(cx - 2, cy + 9); ctx.lineTo(cx + 12, cy - 9); ctx.stroke(); }
    });
    rr(ctx, x + 12, y + h - 17, w - 24, 8, 4); ctx.fillStyle = '#e3e8f5'; ctx.fill();
    rr(ctx, x + 12, y + h - 17, Math.max(8, (w - 24) * frac), 8, 4); ctx.fillStyle = frac > 0.5 ? '#51cf66' : frac > 0.25 ? '#ffc43b' : '#ff6b6b'; ctx.fill();
    ctx.restore();
  }

  function drawTray(ctx, s, g) {
    const wood = ctx.createLinearGradient(0, 424, 0, 500); wood.addColorStop(0, '#9a6538'); wood.addColorStop(1, '#6f4424');
    K.panel(ctx, 20, 426, 760, 72, { fill: wood, stroke: '#c58a52', radius: 22, lineWidth: 3 });
    ITEMS.forEach((it, i) => {
      const x = SLOT_X0 + i * SLOT_P, sel = s.held === i, hov = s.hover === i, up = sel ? 4 : 0;
      ctx.save(); ctx.translate(0, -up);
      if (sel) { ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 16; }
      rr(ctx, x, SLOT_Y, SLOT_W, SLOT_H, 14); ctx.fillStyle = sel ? '#fff6c8' : hov ? '#fffbe9' : '#fff3d6'; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.lineWidth = sel ? 4 : 2.5; ctx.strokeStyle = sel ? '#ffb300' : '#d9b784'; ctx.stroke();
      A.emoji(ctx, it.ch, x + SLOT_W / 2, SLOT_Y + 22, 32);
      text(ctx, it.name, x + SLOT_W / 2, SLOT_Y + 46, { size: 14, color: '#5a3a1e', weight: 700 });
      ctx.fillStyle = '#2b3a67'; ctx.beginPath(); ctx.arc(x + 13, SLOT_Y + 13, 9, 0, TAU); ctx.fill();
      text(ctx, String(i + 1), x + 13, SLOT_Y + 14, { size: 12, color: '#fff', weight: 800 });
      ctx.restore();
    });
  }

  // ---------- lógica ----------
  function newCustomer(s, ti) {
    const n = s.spawned, lvl = levelOf(n), two = lvl === 1 ? false : Math.random() < (lvl === 2 ? 0.6 : 0.85);
    const order = [{ item: rint(0, 5) }];
    if (two) {
      const food = ITEMS.map((it, i) => i).filter((i) => ITEMS[i].food), drink = ITEMS.map((it, i) => i).filter((i) => !ITEMS[i].food);
      order[0] = { item: pick(food) }; order.push({ item: pick(drink) });
    }
    order.forEach((o) => { o.done = false; o.pop = 0; });
    const patMax = 16 + order.length * 9 - (lvl - 1) * 2;
    return { table: ti, kind: pick(KINDS), shirt: pick(SHIRTS), seed: rnd(10), state: 'in', t: 0, order, pat: patMax, patMax, mood2: 'happy', moodT: 0, dir: ti < 2 ? -1 : 1, angry: false };
  }

  function loseCustomer(g, s, c) {
    c.state = 'out'; c.t = 0; c.angry = true; s.combo = 0; s.lost++; s.lives--;
    g.sound.play('bad'); g.fx.shake(5);
    g.fx.float(TX[c.table], 190, '¡Se fue!', '#ff9f9f', 30);
    if (s.lives <= 0 && s.endT < 0) s.endT = 1.1;
  }

  function serve(g, s, ti, item) {
    const c = s.tables[ti].cust, tx = TX[ti];
    if (item === null) { g.fx.float(W / 2, 410, 'Elige primero algo de la bandeja', '#fff', 22); return; }
    const w = s.waiters[ti < 2 ? 0 : 1];
    if (!c || c.state !== 'wait') { g.fx.float(tx, 240, '¡Aquí no hay nadie!', '#fff', 22); s.held = null; return; }
    const o = c.order.find((q) => !q.done && q.item === item);
    s.held = null;
    if (!o) {
      c.mood2 = 'wow'; c.moodT = 1; g.sound.play('bad');
      g.fx.float(tx, 215, '¡Eso no lo pedí!', '#ffb74d', 26);
      return;
    }
    o.done = true; o.pop = 0.5; s.score += 10; w.tx = tx; w.cheerT = 0.8; w.carry = item;
    g.fx.burst(tx, TY - 10, { colors: ['#ffe066', '#fff', '#ffa94d'], count: 10, speed: 70, life: 0.6, gravity: 80, size: 6 });
    if (c.order.every((q) => q.done)) {
      s.combo++; s.served++;
      const bonus = Math.round(20 * c.pat / c.patMax) + 5 * Math.min(s.combo, 6);
      s.score += bonus; c.state = 'eat'; c.t = 0; c.mood2 = 'cheer'; c.moodT = 2;
      g.sound.play('great');
      g.fx.float(tx, 200, '+' + (10 + bonus) + (s.combo >= 2 ? '  Racha ×' + s.combo : ''), '#ffe066', 30);
      g.fx.burst(tx, HEAD_Y - 20, { colors: ['#ff6b8b', '#ffd23f', '#ff9ff3'], count: 18, speed: 110, life: 0.9, gravity: 60 });
      if (s.combo % 5 === 0) g.fx.confetti({ count: 30 });
    } else {
      g.sound.play('good'); c.mood2 = 'cheer'; c.moodT = 0.7;
      g.fx.float(tx, 215, '+10', '#fff', 26);
    }
  }

  const finishRun = (g, s) => {
    const win = s.lives > 0, stars = win ? 1 + (s.lost === 0 ? 1 : 0) + (s.score >= STAR_SCORE ? 1 : 0) : 0;
    g.finish({
      title: win ? '¡Servicio de diez!' : '¡Qué lío de mesas!',
      subtitle: win ? 'Todas las mesas quedaron contentas.' : '¡Sirve antes de que se impacienten!',
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['Clientes contentos', s.served + ' de ' + TOTAL]], win
    });
  };

  const slotAt = (x, y) => {
    if (y < SLOT_Y - 6 || y > SLOT_Y + SLOT_H) return -1;
    const i = Math.floor((x - SLOT_X0) / SLOT_P);
    return i >= 0 && i < 6 && x - SLOT_X0 - i * SLOT_P <= SLOT_W ? i : -1;
  };
  const tableAt = (x, y) => (y > 110 && y < 412 ? TX.findIndex((tx) => Math.abs(x - tx) < 88) : -1);
  const nextTable = (s, dir) => {
    for (let k = 1; k <= 4; k++) { const i = (s.cur + dir * k + 8) % 4; if (s.tables[i].cust && s.tables[i].cust.state === 'wait') return i; }
    return clamp(s.cur + dir, 0, 3);
  };

  return K.start({
    id: 'alcala-canas-tapas',
    title: 'Alcalá: tapas y zumos',
    best: { key: 'alcalaCañasTapasRecord' },
    onStart(s, g) { s.trip.read(g); },
    init: () => ({
      trip: adv.trip(K.data.lugares.alcala),
      tables: TX.map((x) => ({ x, cust: null })),
      waiters: [{ who: 'bruno', x: 215, tx: 215, home: 215, ph: 0, cheerT: 0, carry: -1 }, { who: 'vega', x: 585, tx: 585, home: 585, ph: 2, cheerT: 0, carry: -1 }],
      spawned: 0, spawnT: 0.7, served: 0, lost: 0, lives: MAX_LIVES, score: 0, combo: 0, held: null, hover: -1, hoverTable: -1, cur: 1, kb: false, drag: null, endT: -1, doneT: -1
    }),
    update(s, dt, g) {
      const previousLevel = levelOf(s.spawned);
      const active = s.tables.filter((t) => t.cust && t.cust.state !== 'out').length;
      if (s.spawned < TOTAL && s.endT < 0) {
        s.spawnT -= dt;
        if (active === 0) s.spawnT = Math.min(s.spawnT, 0.9);
        const free = s.tables.filter((t) => !t.cust);
        if (s.spawnT <= 0 && active < levelOf(s.spawned) + 1 && free.length) {
          const t = pick(free), ti = s.tables.indexOf(t);
          t.cust = newCustomer(s, ti); s.spawned++; s.spawnT = [5.2, 4.2, 3.4][levelOf(s.spawned - 1) - 1];
          if (!s.tables[s.cur].cust) s.cur = ti;
        }
      }
      for (const t of s.tables) {
        const c = t.cust; if (!c) continue;
        c.t += dt; if (c.moodT > 0) c.moodT -= dt;
        c.order.forEach((o) => { if (o.pop > 0) o.pop -= dt; });
        if (c.state === 'in' && c.t > 0.55) { c.state = 'wait'; c.t = 0.4; }
        else if (c.state === 'wait') { c.pat -= dt; if (c.pat <= 0) loseCustomer(g, s, c); }
        else if (c.state === 'eat' && c.t > 1.4) { c.state = 'out'; c.t = 0; }
        else if (c.state === 'out' && c.t > 0.9) t.cust = null;
      }
      for (const w of s.waiters) {
        if (w.cheerT > 0) { w.cheerT -= dt; if (w.cheerT <= 0) w.tx = w.home; }
        w.x = lerp(w.x, w.tx, Math.min(1, dt * 7));
      }
      if (s.endT >= 0) {
        s.endT -= dt;
        if (s.endT <= 0) s.trip.quiz(g, { last: true, onContinue: () => finishRun(g, s) });
        return;
      }
      if (levelOf(s.spawned) !== previousLevel) {
        s.drag = null;
        s.trip.quiz(g);
      }
      if (s.spawned >= TOTAL && s.tables.every((t) => !t.cust)) s.endT = 0.7;
    },
    render(ctx, s, g) {
      ctx.drawImage(BG.c, 0, 0, W, 500);
      A.cloud(ctx, ((g.t * 6 + 120) % 1000) - 100, 66, 0.9, 0.9);
      A.cloud(ctx, ((g.t * 4 + 520) % 1000) - 100, 40, 0.6, 0.85);
      drawStork(ctx, 702, 80, g.t);
      for (const t of s.tables) if (t.cust) drawCustomer(ctx, t.cust, t.x, g);
      s.tables.forEach((t, i) => {
        ctx.drawImage(TABLE_L.c, t.x - 85, TY - 34, 170, 100);
        if (t.cust) drawPlates(ctx, t.cust, t.x, g);
        const showRing = (s.kb && s.cur === i) || (!s.kb && s.held !== null && s.hoverTable === i);
        if (showRing && s.held !== null) {
          ctx.save(); ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4; ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 12; ctx.globalAlpha = 0.7 + Math.sin(g.t * 8) * 0.3;
          ctx.beginPath(); ctx.ellipse(t.x, TY, 84, 23, 0, 0, TAU); ctx.stroke(); ctx.restore();
        } else if (s.kb && s.cur === i) {
          ctx.save(); ctx.fillStyle = '#ffe066'; ctx.strokeStyle = 'rgba(20,30,70,.6)'; ctx.lineWidth = 3;
          const ay = TY - 6 + Math.sin(g.t * 6) * 3;
          ctx.beginPath(); ctx.moveTo(t.x - 10, ay + 38); ctx.lineTo(t.x + 10, ay + 38); ctx.lineTo(t.x, ay + 50); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
        }
      });
      for (const t of s.tables) if (t.cust) drawOrder(ctx, t.cust, t.x, g);
      for (const w of s.waiters) drawWaiter(ctx, w, g);
      drawTray(ctx, s, g);
      if (s.drag && s.drag.moved) {
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6;
        A.emoji(ctx, ITEMS[s.drag.item].ch, s.drag.x, s.drag.y - 8, 44); ctx.restore();
      }
      if (s.served < 3 && s.spawned > 0) {
        const msg = s.held === null ? 'Mira qué pide cada cliente y pulsa su tapa o bebida' : 'Ahora toca la mesa (o ←/→ y Espacio)';
        K.panel(ctx, W / 2 - 240, 62, 480, 30, { fill: 'rgba(20,30,70,.58)', stroke: null, radius: 15, shadow: false });
        text(ctx, msg, W / 2, 77, { size: 17, color: '#fff', weight: 600 });
      }
      if (s.combo >= 2) text(ctx, 'Racha ×' + s.combo, W - 16, 76, { size: 22, color: '#ffe066', stroke: 'rgba(20,30,70,.75)', strokeW: 5, weight: 700, align: 'right' });
      g.ui.hud({ score: s.score, level: 'Nivel ' + levelOf(Math.min(s.spawned, TOTAL - 1)), lives: s.lives, maxLives: MAX_LIVES, best: g.bestValue || undefined });
    },
    onKey(e, s, g) {
      const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      if (m) { const i = +m[1] - 1; s.held = s.held === i ? null : i; s.kb = true; g.sound.play('click'); return; }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { s.cur = nextTable(s, -1); s.kb = true; g.sound.play('tick'); }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { s.cur = nextTable(s, 1); s.kb = true; g.sound.play('tick'); }
      else if (e.code === 'Space' || e.code === 'Enter') { s.kb = true; serve(g, s, s.cur, s.held); }
    },
    onPointer(type, x, y, s, g) {
      if (type === 'move') {
        s.hover = slotAt(x, y); s.hoverTable = tableAt(x, y);
        if (s.drag) { s.drag.x = x; s.drag.y = y; if (Math.hypot(x - s.drag.x0, y - s.drag.y0) > 14) s.drag.moved = true; }
        return;
      }
      s.kb = false;
      if (type === 'down') {
        const i = slotAt(x, y);
        if (i >= 0) { const was = s.held === i; s.held = i; s.drag = { item: i, x, y, x0: x, y0: y, moved: false, was }; g.sound.play('click'); return; }
        const ti = tableAt(x, y);
        if (ti >= 0) { s.cur = ti; if (s.held !== null) serve(g, s, ti, s.held); return; }
        s.held = null;
      } else if (type === 'up' && s.drag) {
        const d = s.drag; s.drag = null;
        if (d.moved) { const ti = tableAt(x, y); if (ti >= 0) { s.cur = ti; serve(g, s, ti, d.item); } else s.held = null; }
        else if (d.was) s.held = null;
      }
    }
  });
};
