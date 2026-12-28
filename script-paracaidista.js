// Bruno el paracaidista · baja por el cielo, esquiva nubes gruñonas y pájaros, recoge estrellas y aterriza en la diana.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const clamp = K.clamp, lerp = K.lerp;

  const FLY = 8200;          // tramo de vuelo con obstáculos (px recorridos)
  const LAND = 620;          // tramo final de aterrizaje
  const TOTAL = FLY + LAND;
  const START_ALT = 1200;    // metros de altura inicial
  const BRUNO_Y = 200;       // altura fija de Bruno en pantalla durante el vuelo
  const FEET = 58;           // de la cabeza a los pies
  const LANDED_FEET_Y = 444; // dónde apoya los pies al aterrizar
  const GROUND_TOP = 396;
  const LANES = [90, 230, 370, 510, 650];
  const BIRD_COLORS = ['#ff6b6b', '#4d8bff', '#ffa629', '#9b5de5'];

  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return `rgb(${Math.round(lerp(x[0], y[0], t))},${Math.round(lerp(x[1], y[1], t))},${Math.round(lerp(x[2], y[2], t))})`; };
  const smooth = t => t * t * (3 - 2 * t);

  function makeClouds() {
    const out = [];
    [[7, 0.2, 0.7, 0.55], [6, 0.45, 1.0, 0.7], [4, 1.5, 1.7, 0.3]].forEach(([n, f, sc, al], layer) => {
      for (let i = 0; i < n; i++) out.push({ x: K.rnd(W), y: K.rnd(-40, H + 40), s: sc * K.rnd(0.8, 1.25), f, a: al, layer });
    });
    return out;
  }
  function makeStreaks() {
    const out = [];
    for (let i = 0; i < 16; i++) out.push({ x: K.rnd(W), y: K.rnd(H), len: K.rnd(26, 60) });
    return out;
  }

  function spawnWave(s) {
    const prog = clamp(s.dist / FLY, 0, 1);
    const n = prog < 0.22 ? 1 : prog < 0.6 ? K.rint(1, 2) : K.rint(2, 3);
    const lanes = K.shuffle(LANES);
    const blocked = lanes.slice(0, n), free = lanes.slice(n);
    blocked.forEach(lx => {
      const x = clamp(lx + K.rnd(-24, 24), 50, W - 50);
      if (Math.random() < 0.34 + prog * 0.18) {
        s.items.push({ k: 'bird', x, y: H + 70 + K.rnd(0, 50), r: 26, vx: K.pick([-1, 1]) * K.rnd(55, 105), color: K.pick(BIRD_COLORS), ph: K.rnd(TAU) });
      } else {
        s.items.push({ k: 'cloud', x, y: H + 70 + K.rnd(0, 50), r: 40, vx: 0, ph: K.rnd(TAU), sc: K.rnd(1.15, 1.4) });
      }
    });
    const sx = K.pick(free), baseY = H + 190;
    const count = prog < 0.5 ? 5 : K.rint(5, 6);
    for (let i = 0; i < count; i++) {
      s.items.push({ k: 'star', x: clamp(sx + Math.sin(i * 0.95) * 44, 40, W - 40), y: baseY + i * 54, r: 22, ph: K.rnd(TAU) });
    }
    if (s.lives < 3 && Math.random() < 0.22) {
      s.items.push({ k: 'heart', x: clamp(K.pick(LANES) + K.rnd(-30, 30), 50, W - 50), y: baseY + 120, r: 24, ph: K.rnd(TAU) });
    }
    s.nextWave = lerp(430, 320, prog) + K.rnd(0, 70);
  }

  function altitude(s) { return Math.max(0, Math.round(START_ALT * (1 - s.dist / TOTAL))); }

  function hurt(g, s, o) {
    s.lives--; s.hurt = 1.7; s.mood = 'sad'; s.moodT = 0.9; s.slow = 0.6;
    s.streak = 0;
    g.fx.burst(o.x, o.y, { colors: ['#9aa6c6', '#ffffff', '#6b7aa3'], count: 14, shape: 'c', gravity: 60 });
    g.fx.float(s.bx, BRUNO_Y - 60, '¡Uy!', '#ffd1cc', 34);
    g.fx.shake(5, 0.25); g.sound.play('bad');
    if (s.lives <= 0 && !s.out) {
      s.out = true;
      g.after(1.1, () => g.finish({
        title: '¡Casi!', subtitle: 'Bruno aterriza en un arbusto blandito. ¡Inténtalo otra vez!', win: false, stars: 0,
        score: s.score, scoreLabel: 'Puntos', stats: [['Altura alcanzada', `${altitude(s)} m`]]
      }));
    }
  }

  function landing(g, s) {
    s.landed = true; s.vx = 0; s.dist = TOTAL;
    const d = Math.abs(s.bx - s.tx);
    let pts, name, title;
    if (d <= 26) { pts = 100; name = 'Diana perfecta'; title = '¡Diana perfecta!'; }
    else if (d <= 62) { pts = 60; name = 'Muy cerca'; title = '¡Muy cerca del centro!'; }
    else if (d <= 100) { pts = 30; name = 'En la diana'; title = '¡Aterrizaje en la diana!'; }
    else { pts = 10; name = 'En el campo'; title = '¡Aterrizaje suave!'; }
    s.ring = name;
    s.score += pts + s.lives * 15;
    s.mood = 'cheer'; s.moodT = 9;
    g.fx.burst(s.bx, LANDED_FEET_Y - 10, { colors: ['#ffd23f', '#ff5d73', '#4d8bff', '#fff'], count: 30 });
    g.fx.float(s.bx, LANDED_FEET_Y - 90, `+${pts}`, '#fff7b0', 44);
    g.sound.play(pts >= 60 ? 'win' : 'great');
    const rating = s.score >= 330 ? 3 : s.score >= 200 ? 2 : 1;
    g.after(2.0, () => g.finish({
      title, subtitle: pts >= 100 ? '¡En pleno centro! Bruno salta de alegría.' : `${name}: +${pts} puntos. Bruno está sano y salvo.`,
      stars: rating, score: s.score, scoreLabel: 'Puntos',
      stats: [['Estrellas recogidas', s.stars]]
    }));
  }

  function drawCloudBlob(ctx, x, y, sc, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    const grd = ctx.createLinearGradient(0, -34, 0, 34); grd.addColorStop(0, c1); grd.addColorStop(1, c2);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(-30, 8, 21, 0, TAU); ctx.arc(-8, -8, 28, 0, TAU); ctx.arc(22, 2, 25, 0, TAU); ctx.arc(2, 14, 24, 0, TAU); ctx.arc(-14, 18, 20, 0, TAU); ctx.arc(30, 16, 17, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawStorm(ctx, o, t) {
    const bob = Math.sin(t * 2 + o.ph) * 3;
    ctx.save(); ctx.translate(o.x, o.y + bob);
    ctx.shadowColor = 'rgba(20,30,70,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    drawCloudBlob(ctx, 0, 0, o.sc, '#7d8bb0', '#3f4a74');
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(180,200,255,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rx = -22 * o.sc + i * 22 * o.sc, ry = 34 * o.sc + ((t * 90 + i * 17) % 22);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 10); ctx.stroke();
    }
    const e = o.sc;
    [-1, 1].forEach(sx => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx * 13 * e, 2 * e, 8 * e, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b2240'; ctx.beginPath(); ctx.arc(sx * 13 * e + 1, 4 * e, 4 * e, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1b2240'; ctx.lineWidth = 3 * e; ctx.beginPath(); ctx.moveTo(sx * 21 * e, -9 * e); ctx.lineTo(sx * 6 * e, -3 * e); ctx.stroke();
    });
    ctx.strokeStyle = '#1b2240'; ctx.lineWidth = 3 * e; ctx.beginPath(); ctx.arc(0, 24 * e, 8 * e, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-3, 36 * e); ctx.lineTo(7, 36 * e); ctx.lineTo(1, 48 * e); ctx.lineTo(8, 48 * e); ctx.lineTo(-6, 64 * e); ctx.lineTo(-2, 50 * e); ctx.lineTo(-8, 50 * e); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBird(ctx, o, t) {
    const flap = Math.sin(t * 12 + o.ph);
    ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 3 + o.ph) * 4);
    if (o.vx < 0) ctx.scale(-1, 1);
    ctx.shadowColor = 'rgba(20,30,70,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ctx.fillStyle = o.color; ctx.beginPath(); ctx.moveTo(-24, -2); ctx.lineTo(-40, -12); ctx.lineTo(-38, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 19, 0, 0, TAU); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(4, 8, 17, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = K.shade(o.color, -0.2);
    ctx.save(); ctx.translate(-4, -6); ctx.rotate(-0.5 + flap * 0.8);
    ctx.beginPath(); ctx.ellipse(0, -14, 12, 22, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(24, -3); ctx.lineTo(40, 2); ctx.lineTo(24, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(14, -6, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b2240'; ctx.beginPath(); ctx.arc(16, -5, 3.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b2240'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(21, -11); ctx.stroke();
    ctx.restore();
  }

  function drawStar(ctx, o, t) {
    const pulse = 1 + Math.sin(t * 5 + o.ph) * 0.1;
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(t * 2 + o.ph) * 0.25); ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34); glow.addColorStop(0, 'rgba(255,240,150,.8)'); glow.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill();
    ctx.shadowColor = 'rgba(160,100,0,.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    K.star(ctx, 0, 0, 22, '#ffd23f', '#c98a00');
    ctx.shadowColor = 'transparent';
    K.star(ctx, -2, -2, 11, '#fff3a6');
    ctx.restore();
  }

  function drawCanopy(ctx, cx, cy, collapse) {
    const w = 70, h = 48 * (1 - collapse * 0.6);
    const colors = ['#ff5d73', '#ffd23f'];
    ctx.save(); ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(20,30,70,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
    const dome = () => {
      ctx.beginPath(); ctx.moveTo(-w, 0);
      ctx.bezierCurveTo(-w, -h * 1.45, w, -h * 1.45, w, 0);
      for (let i = 5; i >= 0; i--) ctx.quadraticCurveTo(-w + (i + 0.5) * (2 * w / 6), 11, -w + i * (2 * w / 6), 0);
      ctx.closePath();
    };
    dome(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.save(); dome(); ctx.clip();
    for (let i = 0; i < 6; i++) {
      const x0 = -w + i * (2 * w / 6), x1 = -w + (i + 1) * (2 * w / 6);
      ctx.fillStyle = colors[i % 2];
      ctx.beginPath(); ctx.moveTo(0, -h * 1.1);
      ctx.quadraticCurveTo(x0 * 1.1, -h * 0.75, x0, 4); ctx.lineTo(x1, 4); ctx.quadraticCurveTo(x1 * 1.1, -h * 0.75, 0, -h * 1.1);
      ctx.fill();
    }
    const sh = ctx.createLinearGradient(0, -h * 1.1, 0, 10); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)');
    ctx.fillStyle = sh; ctx.fillRect(-w - 4, -h * 1.5, w * 2 + 8, h * 1.7);
    ctx.restore();
    dome(); ctx.lineWidth = 3; ctx.strokeStyle = '#a02b45'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  function drawBruno(ctx, s, t, y, alpha) {
    const x = s.bx, r = 24;
    const tilt = s.landed ? 0 : clamp(s.vx / 1500, -0.22, 0.22) + Math.sin(t * 1.8) * 0.03;
    const collapse = s.landed ? clamp((s.landT - 0.15) / 0.9, 0, 1) : 0;
    const canopyY = y - 104 + collapse * 116;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.translate(x, y - 100); ctx.rotate(tilt); ctx.translate(-x, -(y - 100));
    const hx = [x - r * 0.72, x + r * 0.72], hy = y + r * 1.05;
    drawCanopy(ctx, x + collapse * 62, canopyY + collapse * 6, collapse);
    if (collapse < 0.7) {
      const cdx = collapse * 62;
      ctx.strokeStyle = 'rgba(70,80,120,.8)'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + cdx - 66, canopyY + 3); ctx.lineTo(hx[0], hy);
      ctx.moveTo(x + cdx - 24, canopyY + 8); ctx.lineTo(hx[0] + 6, hy - 6);
      ctx.moveTo(x + cdx + 66, canopyY + 3); ctx.lineTo(hx[1], hy);
      ctx.moveTo(x + cdx + 24, canopyY + 8); ctx.lineTo(hx[1] - 6, hy - 6);
      ctx.stroke();
    }
    const swing = s.landed ? 0 : Math.sin(t * 5) * 0.18;
    ctx.fillStyle = '#2f4a99'; ctx.strokeStyle = '#1d2f66'; ctx.lineWidth = 2;
    [-1, 1].forEach((sd, i) => {
      ctx.save(); ctx.translate(x + sd * 8, y + r * 1.6); ctx.rotate(swing * (i ? 1 : -1));
      ctx.fillStyle = '#2f4a99'; K.rr(ctx, -5, 0, 10, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e24b4b'; K.rr(ctx, -7, 16, 17, 9, 4); ctx.fill();
      ctx.restore();
    });
    A.mascot(ctx, 'bruno', x, y, r, { mood: s.mood, t, body: '#3d8bff' });
    ctx.restore();
  }

  function drawHorizon(ctx, s, q, bx) {
    const base = lerp(H + 150, 372, K.easeOutCubic(q));
    const ox = -(bx - W / 2) * 0.06;
    ctx.save(); ctx.translate(ox, 0);
    ctx.fillStyle = '#9db8e6';
    ctx.beginPath(); ctx.moveTo(-60, base + 30);
    [[40, 90], [150, 40], [250, 110], [380, 50], [500, 120], [640, 56], [740, 100], [860, 60]].forEach(([x, h]) => ctx.lineTo(x, base - h));
    ctx.lineTo(880, base + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    [[250, 110], [500, 120], [40, 90], [740, 100]].forEach(([x, h]) => { ctx.beginPath(); ctx.moveTo(x, base - h); ctx.lineTo(x - 17, base - h + 26); ctx.lineTo(x - 5, base - h + 22); ctx.lineTo(x + 4, base - h + 30); ctx.lineTo(x + 17, base - h + 26); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = '#7fc77a';
    ctx.beginPath(); ctx.moveTo(-60, base + 40);
    for (let x = -60; x <= 880; x += 20) ctx.lineTo(x, base + 6 - Math.sin(x / 90) * 18);
    ctx.lineTo(880, base + 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5fb866';
    ctx.beginPath(); ctx.moveTo(-60, base + 60);
    for (let x = -60; x <= 880; x += 20) ctx.lineTo(x, base + 30 - Math.sin(x / 60 + 2) * 14);
    ctx.lineTo(880, base + 80); ctx.closePath(); ctx.fill();
    const mx = 590, my = base - 18;
    ctx.fillStyle = '#f4e3c3'; ctx.beginPath(); ctx.moveTo(mx - 12, my + 22); ctx.lineTo(mx - 7, my - 26); ctx.lineTo(mx + 7, my - 26); ctx.lineTo(mx + 12, my + 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9534f'; ctx.beginPath(); ctx.moveTo(mx - 10, my - 26); ctx.lineTo(mx, my - 40); ctx.lineTo(mx + 10, my - 26); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(mx, my - 24); ctx.rotate(s.windmill);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#a0794d'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(2, -5, 36, 10); ctx.strokeRect(2, -5, 36, 10); }
    ctx.restore();
    [[90, 22], [150, 34], [330, 26], [700, 30]].forEach(([x, dy]) => {
      ctx.fillStyle = '#8a5a35'; ctx.fillRect(x - 2, base + dy + 4, 4, 9);
      ctx.fillStyle = '#4aa845'; ctx.beginPath(); ctx.arc(x, base + dy - 8, 14, 0, TAU); ctx.fill();
    });
    ctx.restore();
  }

  function drawGround(ctx, s, p, t) {
    const top = lerp(H + 24, GROUND_TOP, p);
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#7bd05a'); g.addColorStop(1, '#4fa83f');
    ctx.fillStyle = g; ctx.fillRect(0, top, W, H - top + 4);
    ctx.fillStyle = '#92dc6c'; ctx.fillRect(0, top, W, 6);
    ctx.fillStyle = 'rgba(40,110,40,.28)';
    for (let i = 0; i < 16; i++) { const gx = (i * 53 + 20) % W, gy = top + 14 + (i * 31) % 80; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 6, gy - 10); ctx.lineTo(gx + 12, gy); ctx.fill(); }
    [[60, 16, '#ff6b9d'], [150, 74, '#fff'], [690, 22, '#ffd23f'], [760, 70, '#ff9f43'], [330, 82, '#ff6b9d'], [560, 78, '#fff']].forEach(([fx, fy, col]) => A.flower(ctx, fx, top + fy, 6, col, t));
    const cx = s.tx, cy = top + 48;
    ctx.save(); ctx.translate(cx, cy);
    const ring = (rx, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * 0.26, 0, 0, TAU); ctx.fill(); };
    ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ring(102, '#3f7be8'); ctx.shadowColor = 'transparent';
    ring(94, '#ffffff'); ring(62, '#ff5d73'); ring(54, '#ffffff'); ring(26, '#ffd23f');
    ctx.strokeStyle = 'rgba(40,60,120,.4)'; ctx.lineWidth = 2;
    [102, 62, 26].forEach(rx => { ctx.beginPath(); ctx.ellipse(0, 0, rx, rx * 0.26, 0, 0, TAU); ctx.stroke(); });
    ctx.restore();
    return { top, cy };
  }

  function brunoY(s, p) { return s.landed ? LANDED_FEET_Y - FEET : p > 0 ? lerp(BRUNO_Y, LANDED_FEET_Y - FEET, p * p) : BRUNO_Y; }

  return K.start({
    id: 'paracaidista', title: 'Bruno el paracaidista', typing: false,
    best: { key: 'paracaHighScore', nameKey: 'paracaHighName' },
    init: () => ({
      dist: 0, bx: W / 2, vx: 0, pt: null, spd: 1, slow: 0, lives: 3, hurt: 0, mood: 'happy', moodT: 0,
      score: 0, stars: 0, streak: 0, items: [], nextWave: 300, clouds: makeClouds(), streaks: makeStreaks(),
      tx: K.rnd(230, 570), landed: false, landT: 0, ring: '', out: false, windmill: 0, hint: 6
    }),
    update(s, dt, g) {
      s.hint = Math.max(0, s.hint - dt);
      s.windmill += dt * 1.4;
      s.hurt = Math.max(0, s.hurt - dt); s.slow = Math.max(0, s.slow - dt);
      s.moodT -= dt; if (s.moodT <= 0 && !s.landed && s.lives > 0) s.mood = 'happy';
      if (s.landed) { s.landT += dt; return; }
      if (!g.pointer.down) s.pt = null;

      const left = g.isDown('ArrowLeft') || g.isDown('KeyA'), right = g.isDown('ArrowRight') || g.isDown('KeyD');
      const up = g.isDown('ArrowUp') || g.isDown('KeyW'), down = g.isDown('ArrowDown') || g.isDown('KeyS');
      if (!s.out) {
        if (s.pt !== null) s.vx += (clamp((s.pt - s.bx) * 5, -400, 400) - s.vx) * Math.min(1, 10 * dt);
        else s.vx += (((right ? 1 : 0) - (left ? 1 : 0)) * 340 - s.vx) * Math.min(1, 7 * dt);
      } else s.vx *= 0.9;
      s.bx = clamp(s.bx + s.vx * dt, 44, W - 44);

      const prog = clamp(s.dist / FLY, 0, 1), p = clamp((s.dist - FLY) / LAND, 0, 1);
      const want = down ? 1.35 : up ? 0.7 : 1;
      s.spd += (want - s.spd) * Math.min(1, 4 * dt);
      let speed = (150 + 70 * prog) * s.spd * (s.slow > 0 ? 0.65 : 1);
      speed = lerp(speed, 100, smooth(p));
      if (s.out) speed *= 0.5;
      s.dist = Math.min(TOTAL, s.dist + speed * dt);
      const step = speed * dt;

      s.clouds.forEach(c => {
        c.y -= step * c.f;
        if (c.y < -90) { c.y += H + 190; c.x = K.rnd(W); }
      });
      s.streaks.forEach(k => { k.y -= step * 2.4 + 60 * dt; if (k.y < -70) { k.y += H + 130; k.x = K.rnd(W); } });

      s.nextWave -= step;
      if (s.nextWave <= 0 && s.dist < FLY - 120) spawnWave(s);

      const cy = brunoY(s, p);
      for (let i = s.items.length - 1; i >= 0; i--) {
        const o = s.items[i];
        o.y -= step;
        if (o.k === 'bird') { o.x += o.vx * dt; if (o.x < 34 || o.x > W - 34) { o.vx = -o.vx; o.x = clamp(o.x, 34, W - 34); } }
        if (o.y < -90) { s.items.splice(i, 1); continue; }
        if (s.out) continue;
        const dxB = o.x - s.bx;
        const hitBody = Math.hypot(dxB, o.y - (cy + 10)) < o.r + 24;
        const hitCanopy = Math.hypot(dxB, o.y - (cy - 90)) < o.r + 36;
        if (o.k === 'star' && (hitBody || hitCanopy)) {
          s.items.splice(i, 1); s.stars++; s.streak++; s.score += 10; s.mood = 'cheer'; s.moodT = 0.5;
          g.fx.burst(o.x, o.y, { colors: ['#ffd23f', '#fff3a6', '#ff9f1c'], count: 10, shape: 's', size: 12 });
          g.fx.float(o.x, o.y - 10, '+10', '#fff7b0', 26);
          g.sound.play('pop');
          if (s.streak % 8 === 0) { s.score += 20; g.fx.float(s.bx, cy - 120, '¡Racha! +20', '#ffe066', 30); g.sound.play('great'); }
        } else if (o.k === 'heart' && (hitBody || hitCanopy)) {
          s.items.splice(i, 1); s.lives = Math.min(3, s.lives + 1); s.mood = 'cheer'; s.moodT = 0.7;
          g.fx.burst(o.x, o.y, { colors: ['#ff5d73', '#ff9ff3', '#fff'], count: 12 }); g.fx.float(o.x, o.y - 10, '¡Corazón!', '#ffd1e6', 26); g.sound.play('good');
        } else if ((o.k === 'cloud' || o.k === 'bird') && s.hurt <= 0 && (hitBody || hitCanopy)) {
          hurt(g, s, o);
        }
      }
      if (!s.out && s.dist >= TOTAL) landing(g, s);
    },
    onPointer(type, x, y, s) {
      if (s.landed) return;
      if (type === 'down' || type === 'move') s.pt = x;
      else if (type === 'up') s.pt = null;
    },
    render(ctx, s, g) {
      const t = g.t, prog = clamp(s.dist / FLY, 0, 1);
      const p = clamp((s.dist - FLY) / LAND, 0, 1), q = clamp((s.dist - (FLY - 1500)) / (LAND + 1500), 0, 1);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, mix('#2f6fdb', '#58b4f5', Math.min(1, prog * 1.2)));
      sky.addColorStop(1, mix('#8fd0ff', '#e4f7ff', Math.min(1, prog * 1.2)));
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      A.sun(ctx, 120, 96 - prog * 16, 34, t);
      const ox = -(s.bx - W / 2);
      const drawCl = layer => s.clouds.forEach(c => { if (c.layer === layer) A.cloud(ctx, c.x + ox * c.f * 0.06, c.y, c.s, c.a); });
      drawCl(0);
      if (q > 0) drawHorizon(ctx, s, q, s.bx);
      drawCl(1);
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      s.streaks.forEach(k => { ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x, k.y + k.len); ctx.stroke(); });
      ctx.restore();

      let gr = null;
      if (p > 0) gr = drawGround(ctx, s, p, t);

      const bruY = brunoY(s, p);
      if (gr && !s.landed && p > 0.25) {
        const k = clamp((p - 0.25) / 0.75, 0, 1);
        ctx.save(); ctx.fillStyle = `rgba(20,50,20,${0.18 + 0.2 * k})`; ctx.beginPath(); ctx.ellipse(s.bx, gr.cy, 40 - 14 * k, 10 - 3 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      if (s.landed) { ctx.save(); ctx.fillStyle = 'rgba(20,50,20,.3)'; ctx.beginPath(); ctx.ellipse(s.bx, LANDED_FEET_Y + 2, 30, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); }

      s.items.forEach(o => {
        if (o.y > H + 80) return;
        if (o.k === 'cloud') drawStorm(ctx, o, t);
        else if (o.k === 'bird') drawBird(ctx, o, t);
        else if (o.k === 'star') drawStar(ctx, o, t);
        else if (o.k === 'heart') { ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 4 + o.ph) * 3); K.heart(ctx, 0, 0, 40, '#ff5d73', '#a8243b'); ctx.restore(); }
      });

      const blink = s.hurt > 0 && Math.floor(s.hurt * 10) % 2 === 0;
      const near = s.items.some(o => (o.k === 'cloud' || o.k === 'bird') && o.y > bruY - 160 && o.y < bruY + 40 && Math.abs(o.x - s.bx) < 100);
      const view = Object.assign({}, s, { mood: s.mood === 'happy' && near && s.hurt <= 0 && !s.landed ? 'wow' : s.mood });
      drawBruno(ctx, view, t, bruY, blink ? 0.45 : 1);

      ctx.save(); ctx.globalAlpha = 0.28 * (1 - q);
      s.clouds.forEach(c => { if (c.layer === 2) A.cloud(ctx, c.x + ox * 0.1, c.y, c.s, 0.5); });
      ctx.restore();

      K.panel(ctx, W - 30, 70, 16, 360, { fill: 'rgba(255,255,255,.55)', stroke: null, radius: 8, shadow: false });
      const my = 78 + 344 * clamp(s.dist / TOTAL, 0, 1);
      ctx.fillStyle = '#ff5d73'; ctx.beginPath(); ctx.arc(W - 22, my, 9, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      K.text(ctx, '🎯', W - 22, 446, { size: 20 });

      if (s.hint > 0 && !s.landed) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.rr(ctx, 40, 450, 690, 36, 18); ctx.fillStyle = 'rgba(20,40,100,.55)'; ctx.fill(); ctx.restore();
        K.text(ctx, '← → mueven a Bruno · ↑ ↓ frenan o aceleran · ¡también puedes arrastrar!', 385, 469, { size: 19, color: '#fff', alpha: Math.min(1, s.hint) });
      }
      if (p > 0.05 && !s.landed && p < 0.95) {
        K.text(ctx, '¡Aterriza en la diana!', W / 2, 112 + Math.sin(t * 5) * 3, { size: 30, color: '#fff7b0', stroke: 'rgba(30,50,110,.85)', strokeW: 7, weight: 700 });
      }
      g.ui.hud({ score: s.score, level: `Altura ${altitude(s)} m`, lives: s.lives, maxLives: 3, best: g.bestValue || undefined });
    }
  });
};
