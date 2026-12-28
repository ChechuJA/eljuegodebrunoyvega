// Planeta azul · un satélite-imán gira alrededor de la Tierra y atrapa la basura plástica antes de que llegue al océano.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, TAU = K.TAU;
  const clamp = K.clamp, rnd = K.rnd;
  const CX = 400, CY = 276, EARTH = 80, ORB = 150, SPAWN_R = 440, ARC = 0.44, TURN = 3.2, PULSE_CD = 4;
  const TRASH = [['🥤', 44, 1], ['🛍️', 46, 1], ['🥫', 42, 1], ['🧴', 44, 1], ['🧃', 44, 1], ['🛢️', 54, 2]];
  const FACTS = [
    '¿Sabías que el océano cubre más de dos tercios de la Tierra? ¡Hay que cuidarlo!',
    '¿Sabías que el plástico tarda cientos de años en desaparecer del todo?',
    '¿Sabías que el plástico se rompe en trocitos diminutos llamados microplásticos?',
    '¿Sabías que reutilizar botellas y bolsas evita que acaben en el mar?'
  ];
  const levelOf = s => 1 + Math.min(4, Math.floor(s.caught / 8));
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const satPos = s => [CX + Math.cos(s.sat) * ORB, CY + Math.sin(s.sat) * ORB];

  function spawn(s) {
    const lv = levelOf(s), v = 66 + 15 * lv;
    for (let tries = 0; tries < 8; tries++) {
      const a = rnd(TAU), [e, size, w] = K.pick(TRASH), sp = v * (w > 1 ? 0.8 : 1), arrive = (SPAWN_R - ORB) / sp;
      const ok = s.items.every(it => it.st !== 'fly' || Math.abs((it.r - ORB) / it.sp - arrive) > Math.abs(angDiff(a, it.a)) / 3 + 0.25);
      if (ok) { s.items.push({ e, size, w, a, r: SPAWN_R, sp, st: 'fly', x: CX + Math.cos(a) * SPAWN_R, y: CY + Math.sin(a) * SPAWN_R, ph: rnd(TAU) }); return; }
    }
  }

  function pull(it) { it.st = 'pull'; }

  function capture(s, g, it, viaPulse) {
    s.caught += it.w; s.streak++;
    s.meter = Math.min(100, s.meter + 2 * it.w);
    s.score += (viaPulse ? 8 : 10) * it.w + Math.min(10, s.streak * 2);
    s.mood = 'cheer'; s.moodT = 0.6;
    g.fx.burst(it.x, it.y, { colors: ['#7fe7ff', '#ffffff', '#c8ffd4'], count: 12, speed: 90 });
    g.sound.play('good');
    const lv = levelOf(s);
    if (lv > s.level) { s.level = lv; g.fx.float(W / 2, 120, `¡Nivel ${lv}!`, '#fff3b0', 36); g.sound.play('great'); }
  }

  function impact(s, g, it) {
    s.meter = Math.max(0, s.meter - 8 * it.w); s.streak = 0; s.hits++;
    s.ouch = 0.7; s.mood = 'sad'; s.moodT = 1;
    g.fx.shake(5, 0.3); g.sound.play('bad');
    g.fx.burst(it.x, it.y, { colors: ['#6b5a3a', '#8a8a6a', '#b0a070'], count: 14, speed: 80 });
    g.fx.float(clamp(it.x, 120, W - 120), clamp(it.y - 30, 110, 440), '¡Ay, el mar!', '#ffe0d0', 22);
  }

  function firePulse(s, g) {
    if (s.cool > 0 || g.state !== 'playing') return;
    s.cool = PULSE_CD; s.pulseT = 0.5; g.sound.play('pop');
    let n = 0;
    for (const it of s.items) if (it.st === 'fly' && Math.abs(angDiff(it.a, s.sat)) <= 1.1) { pull(it); n++; }
    if (n > 1) g.fx.float(...satPos(s).map((v, i) => i ? v + 40 : clamp(v, 110, W - 110)), `¡Imán x${n}!`, '#bfeaff', 24);
  }

  function end(s, g, win) {
    if (g.state !== 'playing') return;
    let stars = 0;
    if (win) { stars = s.hits <= 1 ? 3 : s.hits <= 3 ? 2 : 1; s.score += 200 + (s.hits === 0 ? 100 : 0); }
    else if (s.peak >= 80) stars = 1;
    g.finish({
      title: win ? '¡Océanos limpios!' : '¡Sigue limpiando!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Basura atrapada', String(s.caught)]]
    });
  }

  function drawEarth(ctx, s, t) {
    const c = s.meter / 100;
    const gl = ctx.createRadialGradient(CX, CY, EARTH - 6, CX, CY, EARTH + 34);
    gl.addColorStop(0, `rgba(${c > 0.5 ? '120,210,255' : '170,170,130'},.55)`); gl.addColorStop(1, 'rgba(120,210,255,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(CX, CY, EARTH + 34, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, EARTH, 0, TAU); ctx.clip();
    const og = ctx.createRadialGradient(CX - 26, CY - 30, 8, CX, CY, EARTH);
    og.addColorStop(0, rgb(mix([150, 150, 110], [90, 200, 255], c))); og.addColorStop(1, rgb(mix([74, 86, 70], [24, 110, 215], c)));
    ctx.fillStyle = og; ctx.fillRect(CX - EARTH, CY - EARTH, EARTH * 2, EARTH * 2);
    ctx.fillStyle = rgb(mix([128, 130, 78], [70, 184, 92], c));
    for (let i = 0; i < 5; i++) {
      const ph = i * 1.3 + t * 0.18, cs = Math.cos(ph);
      if (cs < -0.1) continue;
      ctx.beginPath(); ctx.ellipse(CX + Math.sin(ph) * EARTH * 0.85, CY + [-34, 20, -6, 40, -52][i], 10 + 26 * Math.max(0.1, cs), 12 + (i % 3) * 5, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = `rgba(85,72,48,${(1 - c) * 0.55})`;
    const rs = A.seeded(5);
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(CX + (rs() - 0.5) * 140, CY + (rs() - 0.5) * 140, 8 + rs() * 12, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 3; i++) { const ph = t * 0.35 + i * 2.1; ctx.beginPath(); ctx.ellipse(CX + Math.sin(ph) * 60, CY - 50 + i * 40, 30, 8, 0, 0, TAU); ctx.fill(); }
    const sh = ctx.createRadialGradient(CX + 30, CY + 34, 30, CX + 30, CY + 34, EARTH * 1.5); sh.addColorStop(0, 'rgba(0,0,40,0)'); sh.addColorStop(1, 'rgba(0,0,40,.45)');
    ctx.fillStyle = sh; ctx.fillRect(CX - EARTH, CY - EARTH, EARTH * 2, EARTH * 2);
    ctx.restore();
    if (c > 0.7) for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; K.star(ctx, CX + Math.cos(i * 1.7 + t) * 58, CY + Math.sin(i * 2.3) * 52 - k * 10, 7, `rgba(255,255,255,${1 - k})`); }
    const ouch = s.ouch > 0, blink = Math.floor(t * 0.9) % 5 === 0 && t % 1 < 0.15;
    ctx.fillStyle = '#fff';
    for (const dx of [-22, 22]) { ctx.beginPath(); ctx.ellipse(CX + dx, CY - 6, 10, blink ? 2 : 12, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#1b2a4a';
    for (const dx of [-22, 22]) { ctx.beginPath(); ctx.arc(CX + dx + (ouch ? 0 : 1), CY - 4, ouch ? 3 : 5.5, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#1b2a4a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
    if (ouch) ctx.arc(CX, CY + 26, 8, 0, TAU);
    else if (c > 0.66) ctx.arc(CX, CY + 14, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (c > 0.33) ctx.arc(CX, CY + 18, 11, 0.2 * Math.PI, 0.8 * Math.PI);
    else { ctx.moveTo(CX - 10, CY + 28); ctx.quadraticCurveTo(CX, CY + 20, CX + 10, CY + 28); }
    ctx.stroke();
    if (c > 0.5) { ctx.fillStyle = 'rgba(255,120,140,.45)'; for (const dx of [-38, 38]) { ctx.beginPath(); ctx.ellipse(CX + dx, CY + 14, 9, 6, 0, 0, TAU); ctx.fill(); } }
  }

  function drawSat(ctx, s, t) {
    const [x, y] = satPos(s), ang = s.sat + Math.PI / 2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    for (const sd of [-1, 1]) {
      K.rr(ctx, sd > 0 ? 22 : -54, -8, 32, 16, 4); ctx.fillStyle = '#4d8bff'; ctx.fill();
      ctx.strokeStyle = '#d6e4ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sd > 0 ? 38 : -38, -8); ctx.lineTo(sd > 0 ? 38 : -38, 8); ctx.stroke();
    }
    ctx.restore();
    A.emoji(ctx, '🧲', x - Math.cos(s.sat) * 30, y - Math.sin(s.sat) * 30, 30, { shadow: false, rotate: s.sat + Math.PI / 2 });
    A.mascot(ctx, 'robot', x, y, 17, { mood: s.mood, t, body: false });
    if (s.cool > 0) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - s.cool / PULSE_CD)); ctx.stroke(); }
  }

  return K.start({
    id: 'planeta-azul', title: 'Planeta azul',
    best: { key: 'planetaAzulPuntos', nameKey: 'planetaAzulName' },
    init: () => ({
      sat: -Math.PI / 2, aim: null, meter: 45, peak: 45, items: [], spawnIn: 1.2, score: 0, caught: 0, streak: 0, hits: 0,
      level: 1, cool: 0, pulseT: 0, ouch: 0, mood: 'happy', moodT: 0, hint: 9,
      stars: Array.from({ length: 40 }, () => ({ x: rnd(W), y: rnd(500), r: rnd(0.6, 1.8), ph: rnd(TAU) }))
    }),

    update(s, dt, g) {
      s.cool = Math.max(0, s.cool - dt); s.pulseT = Math.max(0, s.pulseT - dt); s.ouch = Math.max(0, s.ouch - dt);
      s.hint = Math.max(0, s.hint - dt); s.moodT = Math.max(0, s.moodT - dt); if (s.moodT <= 0) s.mood = 'happy';
      const dir = (g.isDown('ArrowRight') || g.isDown('KeyD') ? 1 : 0) - (g.isDown('ArrowLeft') || g.isDown('KeyA') ? 1 : 0);
      if (dir) { s.sat += dir * TURN * dt; s.aim = null; }
      else if (s.aim !== null) { const d = angDiff(s.aim, s.sat); s.sat += clamp(d, -5.5 * dt, 5.5 * dt); }
      if (!g.pointer.inside) s.aim = null;
      const lv = levelOf(s);
      s.spawnIn -= dt;
      if (s.spawnIn <= 0 && s.items.length < 3 + lv) { spawn(s); s.spawnIn = Math.max(0.7, 2.0 - 0.28 * lv) * rnd(0.8, 1.2); }
      const [sx, sy] = satPos(s);
      for (const it of s.items) {
        if (it.st === 'fly') {
          const prev = it.r; it.r -= it.sp * dt;
          it.x = CX + Math.cos(it.a) * it.r; it.y = CY + Math.sin(it.a) * it.r;
          if (prev > ORB && it.r <= ORB && Math.abs(angDiff(it.a, s.sat)) <= ARC) pull(it);
          else if (it.r <= EARTH + 4) { it.done = true; impact(s, g, it); }
        } else if (it.st === 'pull') {
          const dx = sx - it.x, dy = sy - it.y, d = Math.hypot(dx, dy), step = 560 * dt;
          if (d <= step + 12) { it.done = true; capture(s, g, it, s.pulseT > 0); } else { it.x += dx / d * step; it.y += dy / d * step; }
        }
      }
      s.items = s.items.filter(it => !it.done);
      s.peak = Math.max(s.peak, s.meter);
      if (s.meter >= 100) end(s, g, true);
      else if (s.meter <= 0) end(s, g, false);
    },

    onKey(e, s, g) { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') firePulse(s, g); },
    onPointer(type, x, y, s, g) {
      if (type === 'move' || type === 'down') s.aim = Math.atan2(y - CY, x - CX);
      if (type === 'down') firePulse(s, g);
    },

    render(ctx, s, g) {
      const t = g.t, c = s.meter / 100;
      A.bg(ctx, 'space', t);
      for (const st of s.stars) { ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(t * 2 + st.ph)})`; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(160,220,255,.22)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]); ctx.beginPath(); ctx.arc(CX, CY, ORB, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(120,230,255,.55)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(CX, CY, ORB, s.sat - ARC, s.sat + ARC); ctx.stroke();
      drawEarth(ctx, s, t);
      if (s.pulseT > 0) {
        const [sx, sy] = satPos(s), k = 1 - s.pulseT / 0.5;
        ctx.strokeStyle = `rgba(160,240,255,${1 - k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(sx, sy, 20 + k * 300, s.sat + Math.PI - 1.1, s.sat + Math.PI + 1.1, false); ctx.stroke();
        ctx.beginPath(); ctx.arc(CX, CY, ORB, s.sat - 1.1, s.sat + 1.1); ctx.stroke();
      }
      for (const it of s.items) {
        const gl = ctx.createRadialGradient(it.x, it.y, 4, it.x, it.y, 34); gl.addColorStop(0, 'rgba(255,170,120,.4)'); gl.addColorStop(1, 'rgba(255,170,120,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(it.x, it.y, 34, 0, TAU); ctx.fill();
        A.emoji(ctx, it.e, it.x, it.y, it.size, { shadow: false, rotate: t * 1.5 + it.ph });
      }
      drawSat(ctx, s, t);

      K.panel(ctx, 150, 466, 500, 28, { fill: 'rgba(20,30,70,.6)', radius: 14, shadow: false });
      K.rr(ctx, 160, 474, 480, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill();
      K.rr(ctx, 160, 474, Math.max(12, 480 * c), 12, 6); ctx.fillStyle = rgb(mix([170, 140, 70], [60, 200, 255], c)); ctx.fill();
      K.text(ctx, `🌊 Océano limpio ${Math.round(s.meter)}%`, 400, 481, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.85)', strokeW: 4, weight: 700 });
      const ready = s.cool <= 0;
      ctx.beginPath(); ctx.arc(744, 424, 30, 0, TAU); ctx.fillStyle = ready ? '#ffd23f' : 'rgba(20,30,70,.6)'; ctx.fill();
      if (!ready) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(744, 424, 27, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - s.cool / PULSE_CD)); ctx.stroke(); }
      K.text(ctx, '🧲', 744, 424, { size: 28 });
      K.text(ctx, 'Espacio', 744, 464, { size: 18, color: '#d6e4ff', weight: 700 });
      if (s.hint > 0 && g.state === 'playing') {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.panel(ctx, 190, 60, 420, 36, { fill: 'rgba(255,255,255,.93)', radius: 18, shadow: false });
        K.text(ctx, 'Gira el satélite 🛰️ y atrapa la basura', W / 2, 79, { size: 20, color: '#24406b', weight: 700 });
        ctx.restore();
      }
      g.ui.hud({ score: s.score, level: s.level, best: g.bestValue || undefined });
    }
  });
};
