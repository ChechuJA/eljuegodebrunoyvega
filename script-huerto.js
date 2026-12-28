// Huerto mágico · cuida un huerto por turnos: siembra, riega con la regadera, espanta pajaritos con cariño,
// recoge verduras y entrega los pedidos de tus clientes. Ratón/táctil y teclado (flechas + Enter).
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const clamp = K.clamp, lerp = K.lerp;

  const TOTAL = 120;            // segundos de juego (3 turnos de 40 s)
  const GOAL = 6;               // pedidos para un huerto precioso
  const COLS = 3, ROWS = 2, PW = 138, PH = 136, PGAP = 10, PX0 = 28, PY0 = 72;
  const OX = 490, OY = 92, OH = 86, OGAP = 6;           // panel de pedidos
  const CAN = { x: 338, y: 416, w: 72, h: 66 };          // sitio de la regadera
  const SIT = 6;                                         // segundos que el pajarito espera antes de picotear
  const KINDS = [
    { em: '🥕', time: 11, color: '#e8821c' },
    { em: '🍅', time: 13, color: '#e5484d' },
    { em: '🌽', time: 15, color: '#d9a410' },
    { em: '🥦', time: 12, color: '#3fa34d' }
  ];
  const CLIENTS = ['conejo', 'oso', 'pollo', 'gato', 'perro', 'panda', 'rana', 'buho'];
  const BASKET_X = 498;                                  // cesta: 4 huecos de 72 px

  // ---------- geometría ----------
  const plotRect = i => ({ x: PX0 + (i % COLS) * (PW + PGAP), y: PY0 + Math.floor(i / COLS) * (PH + PGAP), w: PW, h: PH });
  const orderRect = i => ({ x: OX + 6, y: OY + i * (OH + OGAP), w: 284, h: OH });
  const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  function plotAt(x, y) { for (let i = 0; i < COLS * ROWS; i++) if (inRect(plotRect(i), x, y)) return i; return -1; }
  function orderAt(x, y) { for (let i = 0; i < 3; i++) if (inRect(orderRect(i), x, y)) return i; return -1; }
  const basketSlot = k => ({ x: BASKET_X + 20 + k * 72, y: 451 });

  // ---------- reglas ----------
  function newOrder(s) {
    const used = s.orders.filter(Boolean).map(o => o.who);
    const who = K.pick(CLIENTS.filter(c => !used.includes(c)));
    const n = K.pick([1, 1, 2, 2, 3]);
    return { who, kind: K.rint(0, KINDS.length - 1), n, reward: 20 + n * 30 };
  }

  function sow(g, s, i) {
    const p = s.plots[i], r = plotRect(i);
    p.stage = 1; p.kind = s.seed; p.prog = 0; p.water = 0.6; p.pop = 1;
    g.fx.burst(r.x + r.w / 2, r.y + r.h - 56, { count: 10, colors: ['#8a5a2f', '#6ec06a', '#c9a36a'], shape: 'c', speed: 120, gravity: 320, size: 6, life: 0.6 });
    g.sound.play('pop');
  }

  function giveWater(g, s, i, amount) {
    const p = s.plots[i], r = plotRect(i), was = p.water;
    p.water = Math.min(1, p.water + amount);
    if (was < 0.3 && p.water >= 0.3) {
      g.fx.float(r.x + r.w / 2, r.y + 30, '¡Gracias! 💧', '#d6efff', 24);
      s.hmood = 'cheer'; s.hmoodT = 1;
    }
  }

  function harvest(g, s, i) {
    const p = s.plots[i], r = plotRect(i), k = KINDS[p.kind];
    const cx = r.x + r.w / 2, cy = r.y + r.h - 56;
    p.stage = 0; p.prog = 0; p.water = 0;
    s.stock[p.kind]++; s.harvested++; s.score += 10;
    const to = basketSlot(p.kind);
    s.flyers.push({ ch: k.em, x: cx, y: cy, sx: cx, sy: cy, tx: to.x, ty: to.y, t: 0 });
    g.fx.burst(cx, cy, { count: 12, colors: ['#ffe066', '#fff', k.color], shape: 's', speed: 160, gravity: 120, size: 8, life: 0.7 });
    g.fx.float(cx, r.y + 24, '+10', '#fff7b0', 26);
    g.sound.play('good');
    s.hmood = 'cheer'; s.hmoodT = 1;
  }

  function shoo(g, s, i) {
    const p = s.plots[i], b = p.bird, r = plotRect(i);
    if (!b) return;
    p.bird = null;
    b.ph = 'out'; b.t = 0; b.happy = true; b.fx0 = b.x; b.fy0 = b.y; b.dir = b.x < W / 2 ? -1 : 1; b.face = b.dir;
    s.score += 5;
    g.fx.float(r.x + r.w / 2, r.y + 20, '¡Pío, pío! +5', '#fff7b0', 24);
    g.fx.burst(b.x, b.y, { count: 10, colors: ['#bfe4ff', '#fff', '#4dabf7'], shape: 'c', speed: 150, gravity: 80, size: 6, life: 0.6 });
    g.sound.play('whoosh');
    s.hmood = 'cheer'; s.hmoodT = 1;
  }

  function deliver(g, s, idx) {
    const o = s.orders[idx];
    if (!o) return;
    const r = orderRect(idx);
    if (s.stock[o.kind] < o.n) {
      g.fx.float(r.x + 100, r.y + 12, `Te faltan ${KINDS[o.kind].em}`, '#fff', 22);
      g.sound.play('tick');
      return;
    }
    s.stock[o.kind] -= o.n; s.score += o.reward; s.delivered++;
    s.orders[idx] = null; s.orderT = Math.min(s.orderT, 2.5);
    g.fx.burst(r.x + r.w / 2, r.y + r.h / 2, { count: 18, colors: ['#ffd23f', '#fff7b0', '#ff8fab'], shape: 's', speed: 220, gravity: 160, size: 9, life: 0.8 });
    g.fx.float(r.x + r.w / 2, r.y + 10, `¡Gracias! +${o.reward}`, '#fff7b0', 26);
    g.sound.play('great');
    s.hmood = 'cheer'; s.hmoodT = 1.4;
    if (s.delivered === GOAL) { g.fx.float(W / 2, 200, '¡Huerto precioso! 🎉', '#fff7b0', 38); g.fx.confetti({ count: 40 }); }
  }

  function actPlot(g, s, i) {
    const p = s.plots[i], r = plotRect(i);
    if (p.bird) shoo(g, s, i);
    else if (p.stage === 2) harvest(g, s, i);
    else if (p.stage === 0) sow(g, s, i);
    else if (p.water < 0.9) {
      giveWater(g, s, i, 0.7);
      g.fx.burst(r.x + r.w / 2, r.y + 40, { count: 8, colors: ['#8ecbff', '#4dabf7', '#fff'], shape: 'c', speed: 90, gravity: 320, size: 5, life: 0.6 });
      g.sound.play('click');
    } else g.fx.float(r.x + r.w / 2, r.y + 30, '¡Ya está regada!', '#d6efff', 22);
  }

  // ---------- pajaritos ----------
  function spawnBird(g, s) {
    const cand = [];
    s.plots.forEach((p, i) => { if (p.stage >= 1 && !p.bird) cand.push(i); });
    if (!cand.length) return false;
    const i = K.pick(cand), r = plotRect(i), side = Math.random() < 0.5 ? -1 : 1;
    const b = { plot: i, ph: 'in', t: 0, sx: side < 0 ? -40 : W + 40, sy: 80, tx: r.x + r.w / 2 + K.rnd(-14, 14), ty: r.y + 38, x: 0, y: 0, face: -side, happy: false, bit: false, dir: 1, fx0: 0, fy0: 0 };
    b.x = b.sx; b.y = b.sy;
    s.birds.push(b); s.plots[i].bird = b;
    g.sound.play('tick');
    return true;
  }

  function bite(g, s, b) {
    const p = s.plots[b.plot], r = plotRect(b.plot);
    if (p.stage === 2) { p.stage = 1; p.prog = 0.7; } else if (p.stage === 1) p.prog = Math.max(0, p.prog - 0.3);
    g.fx.float(r.x + r.w / 2, r.y + 20, '¡Ñam!', '#ffd1cc', 26);
    g.fx.burst(r.x + r.w / 2, r.y + 60, { count: 8, colors: ['#6ec06a', '#ffd1cc'], shape: 'c', speed: 100, gravity: 260, size: 5, life: 0.6 });
    g.sound.play('tick');
    s.hmood = 'wow'; s.hmoodT = 1.2;
  }

  function updateBirds(g, s, dt) {
    s.birdT -= dt;
    if (s.birdT <= 0) {
      const max = s.turn === 2 ? 2 : 1;
      if (s.birds.length < max && spawnBird(g, s)) s.birdT = s.turn === 0 ? K.rnd(10, 15) : s.turn === 1 ? K.rnd(8, 12) : K.rnd(7, 10);
      else s.birdT = 3;
    }
    for (let k = s.birds.length - 1; k >= 0; k--) {
      const b = s.birds[k]; b.t += dt;
      if (b.ph === 'in') {
        const u = clamp(b.t / 1, 0, 1), e = K.easeOutCubic(u);
        b.x = lerp(b.sx, b.tx, e); b.y = lerp(b.sy, b.ty, e) - Math.sin(Math.PI * u) * 18;
        if (u >= 1) { b.ph = 'sit'; b.t = 0; b.x = b.tx; b.y = b.ty; }
      } else if (b.ph === 'sit') {
        b.y = b.ty + Math.sin(b.t * 6) * 1.5;
        if (b.t >= SIT) { b.ph = 'peck'; b.t = 0; }
      } else if (b.ph === 'peck') {
        b.y = b.ty + Math.abs(Math.sin(b.t * 14)) * 10;
        if (!b.bit && b.t > 0.3) { b.bit = true; bite(g, s, b); }
        if (b.t >= 0.6) {
          b.ph = 'out'; b.t = 0; s.plots[b.plot].bird = null;
          b.fx0 = b.x; b.fy0 = b.y; b.dir = b.x < W / 2 ? -1 : 1; b.face = b.dir;
        }
      } else {
        const u = b.t / 1.1;
        b.x = b.fx0 + b.dir * (u * u * 520); b.y = b.fy0 - u * 170;
        if (b.t >= 1.2) s.birds.splice(k, 1);
      }
    }
  }

  // ---------- dibujo ----------
  function drawSprout(ctx, cx, y, sc, ang, thirsty) {
    ctx.save(); ctx.translate(cx, y); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.strokeStyle = thirsty ? '#8aa34a' : '#3e9a3e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    ctx.fillStyle = thirsty ? '#a9c24f' : '#5cc65e';
    [-1, 1].forEach(side => { ctx.beginPath(); ctx.ellipse(side * 11, -24, 12, 6, side * -0.6, 0, TAU); ctx.fill(); });
    ctx.restore();
  }

  function drawBird(ctx, x, y, sc, flap, face) {
    ctx.save(); ctx.translate(x, y); ctx.scale(face * sc, sc);
    ctx.fillStyle = '#2f8fe0';
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(-31, -7); ctx.lineTo(-28, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 15, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e7f5ff'; ctx.beginPath(); ctx.ellipse(4, 5, 11, 9, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(-4, -2); ctx.rotate(flap); ctx.fillStyle = '#2f8fe0';
    ctx.beginPath(); ctx.ellipse(-2, -5, 12, 6, -0.4, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.arc(12, -10, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffa94d'; ctx.beginPath(); ctx.moveTo(21, -12); ctx.lineTo(32, -8); ctx.lineTo(21, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(14, -13, 4.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(15, -13, 2.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,140,.55)'; ctx.beginPath(); ctx.arc(10, -6, 3.2, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawCan(ctx, x, y, sc, tilt) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(sc, sc);
    ctx.strokeStyle = '#1c7ed6'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-22, 0, 11, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    ctx.lineWidth = 8; ctx.strokeStyle = '#4dabf7';
    ctx.beginPath(); ctx.moveTo(16, 4); ctx.lineTo(36, -12); ctx.stroke();
    ctx.fillStyle = '#74c0fc'; ctx.beginPath(); ctx.ellipse(38, -14, 6, 10, 0.7, 0, TAU); ctx.fill();
    K.rr(ctx, -22, -15, 40, 32, 9); ctx.fillStyle = '#4dabf7'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1c7ed6'; ctx.stroke();
    K.rr(ctx, -16, -10, 14, 6, 3); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
    ctx.restore();
  }

  function drawPlot(ctx, s, g, i, t) {
    const p = s.plots[i], r = plotRect(i), cx = r.x + r.w / 2, base = r.y + r.h - 56;
    K.rr(ctx, r.x, r.y, r.w, r.h, 18); ctx.fillStyle = '#7d4f28'; ctx.fill();
    K.rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 14); ctx.fillStyle = '#b57e45'; ctx.fill();
    if (p.stage === 1) { K.rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 14); ctx.fillStyle = `rgba(70,35,10,${0.45 * p.water})`; ctx.fill(); }
    ctx.strokeStyle = 'rgba(60,30,10,.22)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.moveTo(r.x + 18, r.y + r.h * (0.55 + j * 0.2)); ctx.lineTo(r.x + r.w - 18, r.y + r.h * (0.55 + j * 0.2)); ctx.stroke(); }
    if (p.stage === 0) {
      A.emoji(ctx, KINDS[s.seed].em, cx, r.y + r.h / 2, 46, { alpha: 0.28 + 0.1 * Math.sin(t * 3 + i), shadow: false });
      return;
    }
    const thirsty = p.stage === 1 && p.water < 0.3, k = KINDS[p.kind];
    ctx.save();
    ctx.translate(cx, base); ctx.scale(1 + 0.25 * p.pop, 1 + 0.25 * p.pop); ctx.translate(-cx, -base);
    if (p.stage === 1) {
      const ang = Math.sin(t * 2 + p.wob) * 0.05 + (thirsty ? 0.22 : 0);
      drawSprout(ctx, cx, base + 22, 0.7 + p.prog * 0.5, ang, thirsty);
      if (p.prog >= 0.3) {
        const sz = lerp(18, 54, (p.prog - 0.3) / 0.7);
        A.emoji(ctx, k.em, cx, base + 22 - sz * 0.3, sz, { alpha: thirsty ? 0.8 : 1 });
      }
    } else {
      const gl = ctx.createRadialGradient(cx, base - 4, 4, cx, base - 4, 58);
      gl.addColorStop(0, 'rgba(255,240,150,.75)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, base - 4, 58, 0, TAU); ctx.fill();
      A.emoji(ctx, k.em, cx, base - 6 - Math.abs(Math.sin(t * 4 + p.wob)) * 8, 68);
      for (let j = 0; j < 3; j++) { const a = t * 2 + j * 2.1; K.star(ctx, cx + Math.cos(a) * 46, base - 8 + Math.sin(a) * 28, 6, '#fff3b0', null); }
    }
    ctx.restore();
    if (p.stage === 1) {
      const bx = r.x + 16, bw = r.w - 32;
      K.rr(ctx, bx, r.y + r.h - 25, bw, 9, 4); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
      if (p.prog > 0.01) { K.rr(ctx, bx, r.y + r.h - 25, Math.max(8, bw * p.prog), 9, 4); ctx.fillStyle = '#7be07b'; ctx.fill(); }
      K.rr(ctx, bx, r.y + r.h - 14, bw, 7, 3); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.fill();
      if (p.water > 0.01) { K.rr(ctx, bx, r.y + r.h - 14, Math.max(7, bw * p.water), 7, 3); ctx.fillStyle = '#5bb8ff'; ctx.fill(); }
    }
    if (thirsty) {
      const bx = r.x + r.w - 30, by = r.y + 30, pulse = 1 + 0.1 * Math.sin(t * 8);
      ctx.beginPath(); ctx.arc(bx, by, 22 * pulse, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#4dabf7'; ctx.stroke();
      A.emoji(ctx, '💧', bx, by + 1, 26 * pulse, { shadow: false });
    }
  }

  function drawBirds(ctx, s, t) {
    s.birds.forEach(b => {
      const moving = b.ph === 'in' || b.ph === 'out';
      const flap = moving ? Math.sin(t * 28) * 0.9 : Math.sin(t * 3) * 0.12;
      if (b.ph === 'sit' || b.ph === 'peck') {
        const u = b.ph === 'sit' ? b.t / SIT : 1;
        ctx.save(); ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(b.x, b.y - 2, 32, 0, TAU); ctx.stroke();
        ctx.strokeStyle = u < 0.6 ? '#ffe066' : '#ff8a6b';
        ctx.beginPath(); ctx.arc(b.x, b.y - 2, 32, -Math.PI / 2, -Math.PI / 2 + TAU * u); ctx.stroke(); ctx.restore();
        if (u > 0.6) K.text(ctx, '!', b.x + 26, b.y - 36 - Math.abs(Math.sin(t * 8)) * 4, { size: 28, color: '#ff6b4a', stroke: '#fff', strokeW: 4, weight: 700 });
      }
      drawBird(ctx, b.x, b.y, 1.15, flap, b.face);
      if (b.happy && b.ph === 'out') K.text(ctx, '♥', b.x, b.y - 30, { size: 22, color: '#ff5d73' });
    });
  }

  function drawFlyers(ctx, s) {
    s.flyers.forEach(f => {
      const e = K.easeOutCubic(f.t), x = lerp(f.sx, f.tx, e), y = lerp(f.sy, f.ty, e) - Math.sin(Math.PI * f.t) * 60;
      A.emoji(ctx, f.ch, x, y, lerp(46, 30, f.t));
    });
  }

  function drawOrders(ctx, s, t) {
    K.rr(ctx, OX, 60, 296, 306, 20); ctx.fillStyle = 'rgba(255,248,225,.6)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#c9a36a'; ctx.stroke();
    K.text(ctx, '🧺 Pedidos', OX + 148, 77, { size: 22, color: '#7a4b1d', weight: 700 });
    for (let i = 0; i < 3; i++) {
      const r = orderRect(i), o = s.orders[i];
      K.rr(ctx, r.x, r.y, r.w, r.h, 16);
      if (!o) {
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
        ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(122,75,29,.5)'; ctx.stroke(); ctx.setLineDash([]);
        K.text(ctx, 'Llega un cliente…', r.x + r.w / 2, r.y + r.h / 2, { size: 19, color: '#8a6a3a' });
        continue;
      }
      const ok = s.stock[o.kind] >= o.n;
      ctx.fillStyle = ok ? '#dcf7cd' : '#ffffff'; ctx.fill();
      ctx.lineWidth = ok ? 4 : 2; ctx.strokeStyle = ok ? `rgba(53,178,74,${0.6 + 0.4 * Math.sin(t * 6)})` : '#c9a36a'; ctx.stroke();
      A.mascot(ctx, o.who, r.x + 36, r.y + 46, 24, { mood: ok ? 'cheer' : 'happy', t, body: false });
      for (let k = 0; k < o.n; k++) A.emoji(ctx, KINDS[o.kind].em, r.x + 88 + k * 38, r.y + 42, 34, { shadow: false });
      K.text(ctx, '⭐ ' + o.reward, r.x + r.w - 52, r.y + 26, { size: 22, color: '#b07d00', weight: 700 });
      K.text(ctx, ok ? '¡Entregar!' : `${Math.min(s.stock[o.kind], o.n)}/${o.n}`, r.x + r.w - 52, r.y + 60, { size: 20, color: ok ? '#1f8a37' : '#8a6a3a', weight: 700 });
    }
  }

  function drawToolbar(ctx, s, g, t) {
    // regadera
    K.rr(ctx, CAN.x, CAN.y, CAN.w, CAN.h, 16); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
    ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.setLineDash([]);
    if (!s.drag) drawCan(ctx, CAN.x + 34, CAN.y + 28, 0.95, Math.sin(t * 2) * 0.08);
    K.text(ctx, 'Regadera', CAN.x + CAN.w / 2, CAN.y + CAN.h - 12, { size: 18, color: '#fff', stroke: 'rgba(0,70,120,.7)', strokeW: 4, weight: 700 });
    // ayudante
    const hx = 454, hy = 446, hr = 26;
    A.mascot(ctx, 'vega', hx, hy, hr, { mood: s.hmood, t, body: false });
    ctx.fillStyle = '#f2d479'; ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.7, hr * 1.35, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx, hy - hr * 0.8, hr * 0.72, 14, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#e5484d'; ctx.fillRect(hx - hr * 0.72, hy - hr * 0.86, hr * 1.44, 5);
    // cesta
    K.rr(ctx, BASKET_X - 8, 412, 296, 78, 18); ctx.fillStyle = '#c98d4e'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a2f'; ctx.stroke();
    KINDS.forEach((k, i) => {
      const p = basketSlot(i);
      A.emoji(ctx, k.em, p.x, p.y, 36, { shadow: false });
      K.text(ctx, '×' + s.stock[i], p.x + 22, p.y + 2, { size: 24, color: '#fff', stroke: 'rgba(90,50,10,.8)', strokeW: 4, align: 'left', weight: 700 });
    });
    // semillas
    KINDS.forEach((k, i) => g.ui.button('seed' + i, 20 + i * 74, 416, 66, 66, k.em, { color: k.color, key: String(i + 1), size: 34, selected: s.seed === i, onClick: () => { s.seed = i; } }));
  }

  function hintText(s) {
    if (s.birds.some(b => b.ph === 'sit' || b.ph === 'in')) return '🐦 ¡Un pajarito! Toca su parcela para espantarlo con cariño.';
    if (s.plots.some(p => p.stage === 2)) return '¡Hay verduras listas! Tócalas para recogerlas.';
    if (s.orders.some(o => o && s.stock[o.kind] >= o.n)) return '¡Ya tienes un pedido! Toca su tarjeta para entregarlo.';
    if (s.plots.some(p => p.stage === 1 && p.water < 0.3)) return '💧 Una planta tiene sed: arrastra la regadera hasta ella.';
    if (s.plots.some(p => p.stage === 0)) return 'Elige una semilla y toca una parcela vacía para sembrar.';
    return 'Las plantas crecen mientras tengan agua. ¡Paciencia!';
  }

  function endGame(g, s) {
    if (s.out) return; s.out = true;
    const n = s.delivered, stars = n >= 9 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0;
    g.finish({
      title: n >= GOAL ? '¡Huerto precioso!' : n >= 3 ? '¡Buen trabajo, hortelano!' : '¡Casi!',
      subtitle: n >= GOAL ? `Entregaste ${n} pedidos y recogiste ${s.harvested} verduras.` : n >= 3 ? `Entregaste ${n} pedidos. Con ${GOAL} tendrás un huerto precioso.` : 'Las plantas necesitan agua y mimos. ¡Prueba otra vez!',
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['Pedidos', n]], win: n >= 3
    });
  }

  // ---------- juego ----------
  return K.start({
    id: 'huerto', title: 'Huerto mágico', typing: false,
    best: { key: 'huertoHighScore', nameKey: 'huertoHighName' },
    init: () => {
      const s = {
        plots: [], orders: [null, null, null], stock: [0, 0, 0, 0], birds: [], flyers: [],
        seed: 0, score: 0, delivered: 0, harvested: 0, time: TOTAL, turn: 0, started: false, out: false,
        birdT: 16, orderT: 8, drag: null, dropT: 0, cur: { c: 0, r: 0 }, kbd: false, hmood: 'happy', hmoodT: 0
      };
      for (let i = 0; i < COLS * ROWS; i++) s.plots.push({ stage: 0, kind: 0, prog: 0, water: 0, pop: 0, wob: K.rnd(TAU), bird: null });
      for (let i = 0; i < 3; i++) s.orders[i] = newOrder(s);
      s.seed = s.orders[0].kind;
      return s;
    },
    update(s, dt, g) {
      if (!s.started) { s.started = true; g.fx.float(W / 2, 200, '☀️ ¡Buenos días!', '#fff7b0', 40); }
      s.time = Math.max(0, s.time - dt);
      const turn = s.time > 80 ? 0 : s.time > 40 ? 1 : 2;
      if (turn !== s.turn) {
        s.turn = turn;
        g.fx.float(W / 2, 200, turn === 1 ? '🌤️ ¡Por la tarde!' : '🌇 ¡Último turno!', '#fff7b0', 40);
        g.sound.play('great');
      }
      s.hmoodT -= dt; if (s.hmoodT <= 0) s.hmood = 'happy';
      // plantas
      s.plots.forEach((p, i) => {
        p.pop = Math.max(0, p.pop - dt * 3);
        if (p.stage !== 1) return;
        p.water = Math.max(0, p.water - dt * 0.09);
        if (p.water > 0) p.prog += dt / KINDS[p.kind].time;
        if (p.prog >= 1) {
          p.prog = 1; p.stage = 2; p.pop = 1;
          const r = plotRect(i);
          g.fx.burst(r.x + r.w / 2, r.y + r.h - 60, { count: 12, colors: ['#ffe066', '#fff', '#7be07b'], shape: 's', speed: 140, gravity: 100, size: 8, life: 0.7 });
          g.sound.play('pop');
        }
      });
      // regadera arrastrada: riega mientras pasa sobre una planta
      if (s.drag) {
        if (!g.pointer.down) s.drag = null;
        else {
          s.drag.x = g.pointer.x; s.drag.y = g.pointer.y;
          const i = plotAt(s.drag.x, s.drag.y);
          if (i >= 0 && s.plots[i].stage === 1 && s.plots[i].water < 1) {
            giveWater(g, s, i, dt * 0.9);
            s.dropT -= dt;
            if (s.dropT <= 0) {
              s.dropT = 0.08;
              g.fx.burst(s.drag.x + 36, s.drag.y + 6, { count: 2, colors: ['#8ecbff', '#4dabf7', '#fff'], shape: 'c', speed: 50, gravity: 360, size: 5, life: 0.55 });
            }
          }
        }
      }
      // flores del cesto: verduras volando
      for (let k = s.flyers.length - 1; k >= 0; k--) {
        const f = s.flyers[k]; f.t += dt / 0.75;
        if (f.t >= 1) { g.fx.burst(f.tx, f.ty, { count: 5, colors: ['#ffe066', '#fff'], shape: 's', speed: 80, gravity: 60, size: 6, life: 0.4 }); s.flyers.splice(k, 1); }
      }
      updateBirds(g, s, dt);
      // clientes
      s.orderT -= dt;
      if (s.orderT <= 0 && s.orders.includes(null)) { s.orders[s.orders.indexOf(null)] = newOrder(s); s.orderT = K.rnd(7, 10); g.sound.play('pop'); }
      if (s.time <= 0) endGame(g, s);
    },
    render(ctx, s, g) {
      const t = g.t;
      A.bg(ctx, 'sky', t);
      if (s.turn === 2) { ctx.fillStyle = 'rgba(255,150,70,.12)'; ctx.fillRect(0, 0, W, H); }
      // huerto
      K.rr(ctx, 14, 60, 466, 306, 22);
      const gr = ctx.createLinearGradient(0, 60, 0, 366); gr.addColorStop(0, '#8ad672'); gr.addColorStop(1, '#5eae4e');
      ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3f8f3a'; ctx.stroke();
      for (let i = 0; i < s.plots.length; i++) drawPlot(ctx, s, g, i, t);
      // resalte del ratón o del teclado
      let hi = -1;
      if (s.drag) hi = plotAt(s.drag.x, s.drag.y);
      else if (!s.kbd && g.pointer.inside) hi = plotAt(g.pointer.x, g.pointer.y);
      if (hi >= 0) { const r = plotRect(hi); K.rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 20); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke(); }
      drawBirds(ctx, s, t);
      drawFlyers(ctx, s);
      drawOrders(ctx, s, t);
      if (s.kbd) {
        const r = s.cur.c < COLS ? plotRect(s.cur.r * COLS + s.cur.c) : orderRect(s.cur.r), pulse = 0.6 + 0.4 * Math.sin(t * 7);
        K.rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 20); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
        K.rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 20); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,255,255,${pulse})`; ctx.stroke();
      }
      // consejo
      K.rr(ctx, 40, 372, 720, 32, 16); ctx.fillStyle = 'rgba(60,40,15,.62)'; ctx.fill();
      K.text(ctx, hintText(s), 400, 389, { size: 19, color: '#fff' });
      drawToolbar(ctx, s, g, t);
      if (s.drag) drawCan(ctx, s.drag.x, s.drag.y, 1.15, -0.55);
      g.ui.hud({ score: s.score, level: `📦 ${s.delivered}/${GOAL}`, time: Math.ceil(s.time), best: g.bestValue || undefined });
    },
    onKey(e, s, g) {
      const dir = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
      if (dir) {
        s.kbd = true;
        const c = s.cur;
        c.c = clamp(c.c + dir[0], 0, COLS);
        c.r = clamp(c.r + dir[1], 0, c.c === COLS ? 2 : ROWS - 1);
        g.sound.play('tick');
        return;
      }
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
        s.kbd = true;
        if (s.cur.c < COLS) actPlot(g, s, s.cur.r * COLS + s.cur.c); else deliver(g, s, s.cur.r);
      }
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down') {
        s.kbd = false;
        if (inRect(CAN, x, y)) { s.drag = { x, y }; g.sound.play('click'); return; }
        const pi = plotAt(x, y);
        if (pi >= 0) { actPlot(g, s, pi); return; }
        const oi = orderAt(x, y);
        if (oi >= 0) deliver(g, s, oi);
      } else if (type === 'move') {
        if (s.drag) { s.drag.x = x; s.drag.y = y; }
      } else if (type === 'up') {
        s.drag = null;
      }
    }
  });
};
