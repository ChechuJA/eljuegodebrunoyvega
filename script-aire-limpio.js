// Aire limpio · Vega recorre cinco carriles de una ciudad: atrapa transportes limpios, esquiva los que echan humo y despeja el cielo.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, TAU = K.TAU;
  const clamp = K.clamp, rnd = K.rnd;
  const LANES = 5, LANE_Y0 = 172, LANE_H = 62, PX = 150;
  const LANE_SPEED = [1.2, 1, 0.82, 1.1, 0.92];
  const KINDS = {
    train: { e: '🚆', size: 66, clean: true, gain: 4, name: 'tren' },
    bus: { e: '🚌', size: 62, clean: true, gain: 4, name: 'bus eléctrico' },
    bike: { e: '🚲', size: 56, clean: true, gain: 3.5, name: 'bici' },
    walk: { e: '🚶', size: 56, clean: true, gain: 3, name: 'a pie' },
    leaf: { e: '🍃', size: 52, clean: true, gain: 2.5, name: 'hojas' },
    car: { e: '🚗', size: 60, clean: false, name: 'coche' },
    truck: { e: '🚛', size: 66, clean: false, name: 'camión' }
  };
  const CLEAN = ['train', 'bus', 'bike', 'walk', 'bike', 'bus'];
  const FACTS = [
    '¿Sabías que andar o ir en bici no echa humo y además es ejercicio?',
    '¿Sabías que un tren lleva a muchas personas con menos humo que muchos coches?',
    '¿Sabías que los árboles de la ciudad limpian el aire y dan sombra?',
    '¿Sabías que compartir coche o usar el bus ayuda a que haya menos humo?'
  ];
  const laneY = l => LANE_Y0 + LANE_H * l + LANE_H / 2;
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const levelOf = s => 1 + Math.min(4, Math.floor(s.cleanCount / 6));

  function spawn(s) {
    const lanes = [];
    for (let l = 0; l < LANES; l++) if (!s.ents.some(e => e.lane === l && e.x > W - 190)) lanes.push(l);
    if (!lanes.length) return;
    const lane = K.pick(lanes);
    let kind;
    const r = Math.random();
    if (r < 0.1) kind = 'leaf';
    else if (r < 0.1 + 0.3 + levelOf(s) * 0.04) kind = Math.random() < 0.7 ? 'car' : 'truck';
    else kind = K.pick(CLEAN);
    if (!KINDS[kind].clean) {
      const dirtyLanes = new Set(s.ents.filter(e => !KINDS[e.kind].clean && e.x > 360).map(e => e.lane));
      if (dirtyLanes.size >= 3 && !dirtyLanes.has(lane)) kind = K.pick(CLEAN);
      else if (dirtyLanes.size >= 3) return;
    }
    s.ents.push({ kind, lane, x: W + 50, ph: rnd(TAU), dead: 0, hit: false });
  }

  function end(s, g, win) {
    if (g.state !== 'playing') return;
    let stars = 0;
    if (win) { stars = s.hits <= 1 ? 3 : s.hits <= 3 ? 2 : 1; s.score += 150 + (s.hits === 0 ? 100 : 0); }
    else if (s.peak >= 60) stars = 1;
    g.finish({
      title: win ? '¡Cielo despejado!' : '¡Sigue probando!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Transportes limpios', String(s.cleanCount)]]
    });
  }

  function collide(s, g, e) {
    const k = KINDS[e.kind];
    if (k.clean) {
      e.dead = 0.3;
      s.air = Math.min(100, s.air + k.gain);
      s.streak++; s.cleanCount += e.kind === 'leaf' ? 0 : 1;
      s.score += (e.kind === 'leaf' ? 5 : 10) + Math.min(10, s.streak * 2);
      s.mood = 'cheer'; s.moodT = 0.7;
      g.fx.burst(e.x, laneY(e.lane), { colors: ['#7bd88f', '#c8ffd4', '#ffffff'], count: 12, speed: 90 });
      g.fx.float(e.x + 40, laneY(e.lane) - 30, e.kind === 'leaf' ? '+hojas' : '¡Limpio!', '#e2ffe8', 22);
      g.sound.play('good');
      const lv = levelOf(s);
      if (lv > s.level) { s.level = lv; g.fx.float(W / 2, 140, `¡Nivel ${lv}!`, '#fff3b0', 36); g.sound.play('great'); }
    } else if (s.inv <= 0) {
      e.hit = true; s.inv = 1.3; s.hits++; s.streak = 0;
      s.air = Math.max(0, s.air - 12);
      s.mood = 'sad'; s.moodT = 1;
      g.fx.shake(4, 0.25); g.sound.play('bad');
      g.fx.burst(PX + 10, laneY(e.lane), { colors: ['#777', '#999', '#bbb'], count: 12, speed: 70, gravity: -40 });
      g.fx.float(PX + 60, laneY(e.lane) - 34, '¡Puaj, humo!', '#ffe0d0', 22);
    }
  }

  function drawBike(ctx, s, t) {
    const py = s.py;
    if (s.inv > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(PX, py + 36, 40, 7, 0, 0, TAU); ctx.fill();
    const spin = t * 9;
    for (const wx of [PX - 24, PX + 24]) {
      ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(wx, py + 20, 15, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = spin + i * Math.PI / 3; ctx.moveTo(wx + Math.cos(a) * 14, py + 20 + Math.sin(a) * 14); ctx.lineTo(wx - Math.cos(a) * 14, py + 20 - Math.sin(a) * 14); }
      ctx.stroke();
    }
    ctx.strokeStyle = '#2ec27e'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(PX - 24, py + 20); ctx.lineTo(PX - 6, py - 2); ctx.lineTo(PX + 16, py - 2); ctx.lineTo(PX + 24, py + 20); ctx.moveTo(PX - 6, py - 2); ctx.lineTo(PX + 2, py + 20); ctx.lineTo(PX + 16, py - 2); ctx.stroke();
    ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(PX + 16, py - 2); ctx.lineTo(PX + 20, py - 14); ctx.lineTo(PX + 28, py - 14); ctx.stroke();
    A.mascot(ctx, 'vega', PX - 2, py - 22, 17, { mood: s.mood, t, body: '#ffd23f' });
    ctx.globalAlpha = 1;
  }

  function drawSky(ctx, s, t, c) {
    const top = mix([150, 138, 118], [104, 198, 255], c), bot = mix([205, 182, 148], [220, 244, 255], c);
    const sg = ctx.createLinearGradient(0, 0, 0, LANE_Y0); sg.addColorStop(0, rgb(top)); sg.addColorStop(1, rgb(bot));
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, LANE_Y0 + 4);
    ctx.save(); ctx.globalAlpha = 0.35 + c * 0.65; A.sun(ctx, 690, 112, 24 + c * 6, t); ctx.restore();
    for (const cl of s.clouds) A.cloud(ctx, cl.x, cl.y, cl.s, 0.55 + c * 0.4);
    if (c > 0.5) for (let i = 0; i < 3; i++) {
      const bx = (t * (30 + i * 12) + i * 260) % (W + 100) - 50;
      A.emoji(ctx, '🦋', bx, 104 + Math.sin(t * 2 + i * 2) * 14 + i * 12, 26, { shadow: false, alpha: clamp((c - 0.5) * 3, 0, 1) });
    }
    const rs = A.seeded(21);
    for (let i = 0; i < 12; i++) {
      const bx = i * 70 - 10, bw = 52 + rs() * 24, bh = 36 + rs() * 54;
      ctx.fillStyle = rgb(mix([120, 118, 124], [112, 140, 176], c));
      ctx.fillRect(bx, LANE_Y0 - bh, bw, bh);
      ctx.fillStyle = rgb(mix([160, 150, 120], [255, 241, 168], c * 0.7));
      for (let wy = LANE_Y0 - bh + 8; wy < LANE_Y0 - 10; wy += 14) for (let wx = bx + 7; wx < bx + bw - 8; wx += 14) ctx.fillRect(wx, wy, 7, 7);
    }
    for (const fx of [110, 360, 590]) {
      ctx.fillStyle = rgb(mix([104, 96, 92], [150, 168, 186], c)); ctx.fillRect(fx, LANE_Y0 - 104, 16, 70);
      ctx.fillStyle = '#c0553f'; ctx.fillRect(fx - 2, LANE_Y0 - 104, 20, 6);
      const puffs = (1 - c) * 6;
      for (let i = 0; i < 6; i++) {
        if (i >= puffs) break;
        const k = (t * 0.35 + i / 6 + fx / 300) % 1;
        ctx.fillStyle = `rgba(86,80,76,${0.5 * (1 - k) * (1 - c * 0.5)})`;
        ctx.beginPath(); ctx.arc(fx + 8 + k * 46, LANE_Y0 - 112 - k * 50, 8 + k * 16, 0, TAU); ctx.fill();
      }
    }
    ctx.fillStyle = `rgba(176,148,100,${(1 - c) * 0.5})`; ctx.fillRect(0, 0, W, LANE_Y0 + 4);
  }

  function drawRoad(ctx, s, t, c) {
    ctx.fillStyle = '#4a5160'; ctx.fillRect(0, LANE_Y0, W, LANE_H * LANES);
    ctx.fillStyle = '#7bd88f'; ctx.fillRect(0, LANE_Y0 + LANE_H * LANES, W, 500 - LANE_Y0 - LANE_H * LANES);
    ctx.fillStyle = '#5cb872'; for (let x = 0; x < W; x += 40) ctx.fillRect(x + 10, 490, 14, 6);
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(0, laneY(s.lane) - LANE_H / 2, W, LANE_H);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([26, 22]); ctx.lineDashOffset = -s.scroll;
    for (let l = 1; l < LANES; l++) { ctx.beginPath(); ctx.moveTo(0, LANE_Y0 + l * LANE_H); ctx.lineTo(W, LANE_Y0 + l * LANE_H); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, LANE_Y0 - 3, W, 4);
    for (let l = 0; l < LANES; l++) {
      const on = l === s.lane;
      ctx.beginPath(); ctx.arc(30, laneY(l), 18, 0, TAU); ctx.fillStyle = on ? '#ffd23f' : 'rgba(20,30,70,.55)'; ctx.fill();
      K.text(ctx, String(l + 1), 30, laneY(l) + 1, { size: 22, color: on ? '#3b2a00' : '#fff', weight: 700 });
    }
    ctx.fillStyle = `rgba(176,148,100,${(1 - c) * 0.2})`; ctx.fillRect(0, LANE_Y0, W, LANE_H * LANES);
  }

  function drawEnt(ctx, e, t) {
    const k = KINDS[e.kind], y = laneY(e.lane) + Math.sin(t * 6 + e.ph) * (e.kind === 'walk' ? 3 : 1.5);
    ctx.save();
    if (e.dead > 0) { ctx.globalAlpha = e.dead / 0.3; ctx.translate(e.x, y); ctx.scale(1 + (0.3 - e.dead) * 3, 1 + (0.3 - e.dead) * 3); ctx.translate(-e.x, -y); }
    if (k.clean) {
      const gl = ctx.createRadialGradient(e.x, y, 6, e.x, y, 40);
      gl.addColorStop(0, 'rgba(160,255,190,.55)'); gl.addColorStop(1, 'rgba(160,255,190,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(e.x, y, 40, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(30,20,20,.4)'; ctx.beginPath(); ctx.ellipse(e.x, y, 42, 30, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const kk = (t * 1.3 + i / 3 + e.ph) % 1;
        ctx.fillStyle = `rgba(60,58,58,${0.55 * (1 - kk)})`; ctx.beginPath(); ctx.arc(e.x + 36 + kk * 44, y - 6 - kk * 12, 7 + kk * 9, 0, TAU); ctx.fill();
      }
    }
    A.emoji(ctx, k.e, e.x, y, k.size, { shadow: false });
    ctx.restore();
  }

  return K.start({
    id: 'aire-limpio', title: 'Aire limpio',
    best: { key: 'aireLimpioPuntos', nameKey: 'aireLimpioName' },
    init: () => ({
      air: 30, peak: 30, lane: 2, py: laneY(2), ents: [], spawnIn: 0.6, score: 0, cleanCount: 0, streak: 0, hits: 0,
      level: 1, inv: 0, mood: 'happy', moodT: 0, scroll: 0, hint: 9,
      clouds: [0, 1, 2].map(i => ({ x: i * 280 + 80, y: 66 + i * 14, s: 0.8 + i * 0.15 }))
    }),

    update(s, dt, g) {
      s.inv = Math.max(0, s.inv - dt); s.hint = Math.max(0, s.hint - dt);
      s.moodT = Math.max(0, s.moodT - dt); if (s.moodT <= 0) s.mood = 'happy';
      s.py += (laneY(s.lane) - s.py) * Math.min(1, dt * 16);
      const lv = levelOf(s), base = 170 + 26 * lv;
      s.scroll += base * dt;
      for (const c of s.clouds) c.x = (c.x + dt * 10 + 120) % (W + 240) - 120;
      s.air = clamp(s.air - (1 + 0.15 * lv) * dt, 0, 100);
      s.peak = Math.max(s.peak, s.air);
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) { spawn(s); s.spawnIn = Math.max(0.5, 1.15 - 0.12 * lv) * rnd(0.8, 1.2); }
      for (const e of s.ents) {
        if (e.dead > 0) { e.dead -= dt; if (e.dead <= 0) e.gone = true; continue; }
        e.x -= base * LANE_SPEED[e.lane] * dt;
        if (!e.hit && Math.abs(e.x - PX) < 40 && Math.abs(laneY(e.lane) - s.py) < 32) collide(s, g, e);
      }
      s.ents = s.ents.filter(e => e.x > -80 && !e.gone);
      if (s.air >= 100) end(s, g, true);
      else if (s.air <= 0) end(s, g, false);
    },

    onKey(e, s) {
      const k = e.code;
      if (k === 'ArrowUp' || k === 'KeyW') s.lane = Math.max(0, s.lane - 1);
      else if (k === 'ArrowDown' || k === 'KeyS') s.lane = Math.min(LANES - 1, s.lane + 1);
      else if (/^(Digit|Numpad)[1-5]$/.test(k)) s.lane = Number(k.slice(-1)) - 1;
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down' || (type === 'move' && g.pointer.down)) {
        const l = Math.floor((y - LANE_Y0) / LANE_H);
        if (l >= 0 && l < LANES) s.lane = l;
      }
    },

    render(ctx, s, g) {
      const t = g.t, c = s.air / 100;
      drawSky(ctx, s, t, c);
      drawRoad(ctx, s, t, c);
      for (const e of s.ents) drawEnt(ctx, e, t);
      drawBike(ctx, s, t);

      K.panel(ctx, 14, 58, 772, 34, { fill: 'rgba(20,30,70,.55)', radius: 17, shadow: false });
      K.text(ctx, '💨', 36, 76, { size: 20 });
      K.rr(ctx, 56, 68, 690, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
      const bg = ctx.createLinearGradient(56, 0, 746, 0); bg.addColorStop(0, '#9c7a52'); bg.addColorStop(0.5, '#cfd88a'); bg.addColorStop(1, '#4dc3ff');
      K.rr(ctx, 56, 68, Math.max(14, 690 * c), 14, 7); ctx.fillStyle = bg; ctx.fill();
      K.text(ctx, '☀️', 766, 76, { size: 22 });
      K.text(ctx, `Aire ${Math.round(s.air)}%`, 400, 76, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.85)', strokeW: 4, weight: 700 });
      if (s.hint > 0 && g.state === 'playing') {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.panel(ctx, 210, 100, 380, 36, { fill: 'rgba(255,255,255,.93)', radius: 18, shadow: false });
        K.text(ctx, 'Atrapa 🚲🚌🚆🚶  Esquiva 🚗🚛', W / 2, 119, { size: 20, color: '#2f6b3a', weight: 700 });
        ctx.restore();
      }
      g.ui.hud({ score: s.score, level: s.level, best: g.bestValue || undefined });
    }
  });
};
