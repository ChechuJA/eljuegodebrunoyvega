// Moto en el desierto · cruza las dunas con una moto original, salta rampas, recoge monedas y latas de gasolina.
// Si te caes: «¡Uy! Otra vez» (nada de golpes, solo pierdes un intento). Meta a los 1800 m.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const clamp = K.clamp, lerp = K.lerp;

  const END = 18000;          // meta (1 m = 10 px)
  const GY = 360;             // altura del suelo llano
  const BIKE_SX = 250;        // posición de la moto en pantalla
  const WB = 30;              // mitad de la distancia entre ruedas
  const GRAV = 800;
  const smooth = t => t * t * (3 - 2 * t);
  const normA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  // ---------- terreno ----------
  function rampH(r, u) {
    if (u <= 0) return 0;
    if (u <= r.len) { const v = u / r.len; return r.h * (0.3 * smooth(v) + 0.7 * v * v); }
    const w = clamp((u - r.len) / 70, 0, 1);
    return r.h * (1 - w) * (1 - w);
  }
  function ground(s, x) {
    const T = s.terr;
    const prog = clamp(x / END, 0, 1);
    const amp = lerp(22, 52, prog) * smooth(clamp((x - 300) / 700, 0, 1)) * (1 - smooth(clamp((x - (END - 1200)) / 700, 0, 1)));
    let h = amp * (Math.sin(x / 92 + T.p1) * 0.72 + Math.sin(x / 47 + T.p2) * 0.2);
    for (let i = 0; i < T.ramps.length; i++) {
      const r = T.ramps[i], u = x - r.x;
      if (u > 0 && u < r.len + 110) h += rampH(r, u);
    }
    return GY - h;
  }
  function slopeAt(s, x) { return (ground(s, x + WB) - ground(s, x - WB)) / (2 * WB); }

  function makeTerrain() {
    const ramps = [];
    let x = 1500, n = 0;
    while (x < END - 2200) {
      const h = Math.min(150, 70 + n * 12 + K.rnd(0, 14));
      ramps.push({ x, h, len: 190 + h * 0.6 });
      x += K.rnd(1250, 1750) + h; n++;
    }
    return { p1: K.rnd(TAU), p2: K.rnd(TAU), ramps };
  }

  function makeItems(s) {
    const items = [];
    const isRampZone = x => s.terr.ramps.some(r => x > r.x - 60 && x < r.x + r.len + 460);
    // monedas que siguen el suelo
    for (let x = 600; x < END - 600; x += K.rnd(520, 760)) {
      if (isRampZone(x) || isRampZone(x + 260)) continue;
      const n = K.rint(4, 6);
      for (let i = 0; i < n; i++) items.push({ k: 'coin', x: x + i * 44, y: ground(s, x + i * 44) - 50, got: false, ph: i * 0.6 });
    }
    // arcos de monedas sobre cada rampa
    s.terr.ramps.forEach(r => {
      const x0 = r.x + r.len, top = GY - r.h;
      for (let i = 0; i < 7; i++) {
        const t = 0.1 + i * 0.12;   // trayectoria aproximada del salto a toda velocidad
        items.push({ k: 'coin', x: x0 + 290 * t, y: top - 40 + (-330 * t + 400 * t * t), got: false, ph: i * 0.5 });
      }
    });
    // latas de gasolina
    for (let x = 2300; x < END - 800; x += 2500) {
      let xx = x; while (isRampZone(xx)) xx += 120;
      items.push({ k: 'can', x: xx, y: ground(s, xx) - 54, got: false, ph: 0 });
    }
    return items;
  }

  // ---------- eventos ----------
  function takeoff(g, s) {
    s.air = true; s.airT = 0; s.rotAcc = 0; s.flips = 0; s.angv = 0;
    s.baseAng = s.ang; s.ang *= 0.5;
  }

  function landClean(g, s, diff) {
    const t = s.airT;
    s.air = false; s.angv = 0; s.ang = slopeAngle(s, s.x) + diff;
    s.vyG = 0;
    if (t < 0.4) return;
    let pts = 20; const parts = ['¡Aterrizaje limpio!'];
    if (Math.abs(diff) < 0.3) { pts += 20; parts[0] = '¡Aterrizaje perfecto!'; }
    if (t >= 0.8) { pts += 30; parts.push('¡Salto gigante!'); }
    s.bonus += pts; s.mood = 'cheer'; s.moodT = 0.9;
    g.fx.float(BIKE_SX, 150, `${parts[0]} +${pts}`, '#fff7b0', 30);
    if (parts[1]) g.fx.float(BIKE_SX, 112, parts[1], '#ffe066', 26);
    g.fx.burst(BIKE_SX, s.sy + 10, { colors: ['#ffe2a8', '#f6c978', '#fff'], count: 12, shape: 'c', size: 8, gravity: 200 });
    g.sound.play(Math.abs(diff) < 0.3 ? 'great' : 'good');
  }

  function crash(g, s) {
    s.air = false; s.vx = 0; s.vyG = 0; s.angv = 0; s.crashT = 1.35; s.lives--; s.mood = 'sad'; s.moodT = 3;
    g.fx.shake(5, 0.25); g.fx.float(BIKE_SX, 140, '¡Uy! Otra vez', '#ffd1cc', 38); g.sound.play('bad');
    g.fx.burst(BIKE_SX, s.sy + 10, { colors: ['#ffe2a8', '#f6c978', '#c98c4a'], count: 16, shape: 'c', size: 9, gravity: 260 });
  }

  function slopeAngle(s, x) { return Math.atan2(ground(s, x + WB) - ground(s, x - WB), 2 * WB); }

  function respawn(g, s) {
    let x = s.x + 140;
    for (let d = 0; d < 700; d += 20) {
      const xx = s.x + 140 + d;
      const inRamp = s.terr.ramps.some(r => xx > r.x - 160 && xx < r.x + r.len + 200);
      if (!inRamp && Math.abs(slopeAt(s, xx)) < 0.12) { x = xx; break; }
    }
    s.x = Math.min(x, END - 900); s.crashT = 0; s.air = false; s.vx = 150; s.vyG = 0;
    s.ang = slopeAngle(s, s.x); s.y = (ground(s, s.x - WB) + ground(s, s.x + WB)) / 2;
    s.inv = 2; s.mood = 'happy'; s.moodT = 0;
  }

  function finishLose(g, s, why) {
    if (s.out) return; s.out = true;
    const m = Math.floor(s.maxX / 10);
    g.finish({
      title: '¡Casi!', subtitle: `${why} Llegaste a ${m} m de ${END / 10}. ¡Otra vez será!`, win: false, stars: 0,
      score: s.score, scoreLabel: 'Puntos', stats: [['Monedas', s.coins]]
    });
  }

  function winRace(g, s) {
    s.finishing = true; s.mood = 'cheer'; s.moodT = 9;
    s.bonus += 200 + Math.floor(s.fuel) * 2;
    g.fx.float(W / 2, 170, '¡Meta! +200', '#fff7b0', 44);
    g.fx.burst(W / 2, 200, { colors: ['#ffd23f', '#ff5d73', '#4d8bff', '#fff'], count: 30 });
    g.sound.play('win');
    g.after(2.3, () => g.finish({
      title: '¡Has llegado a la meta!', subtitle: s.lives === 3 ? '¡Sin ninguna caída! Qué piloto.' : 'La moto cruza el desierto sana y salva.',
      stars: s.lives >= 3 ? 3 : s.lives === 2 ? 2 : 1, score: s.score, scoreLabel: 'Puntos', stats: [['Monedas', s.coins]], win: true
    }));
  }

  // ---------- física ----------
  function step(g, s, h, inp) {
    if (s.crashT > 0) {
      s.crashT -= h;
      const aG = slopeAngle(s, s.x);
      s.ang += (aG + 1.15 - s.ang) * Math.min(1, 6 * h);
      s.y = (ground(s, s.x - WB) + ground(s, s.x + WB)) / 2;
      if (s.crashT <= 0) { if (s.lives <= 0) finishLose(g, s, '¡Uy! La moto necesita descansar.'); else respawn(g, s); }
      return;
    }
    if (s.air) {
      s.airT += h;
      if (inp.tilt !== 0) {
        s.angv += (inp.tilt * 4.6 - s.angv) * Math.min(1, 14 * h);
      } else {
        const want = Math.atan2(s.vy, Math.max(80, s.vx)) * 0.8;
        s.angv += (clamp(normA(want - s.ang) * 3, -2.2, 2.2) - s.angv) * Math.min(1, 8 * h);
      }
      s.ang += s.angv * h;
      if (inp.tilt !== 0) {
        s.rotAcc += s.angv * h;
        if (Math.abs(s.rotAcc) >= TAU) {
          s.rotAcc -= Math.sign(s.rotAcc) * TAU; s.flips++; s.bonus += 100;
          g.fx.float(BIKE_SX, 190, '¡Voltereta! +100', '#ffb4f0', 34); g.sound.play('great');
          g.fx.burst(BIKE_SX, s.sy - 40, { colors: ['#ffd23f', '#ff5d73', '#6c8cff', '#fff'], count: 18, shape: 's', size: 10, gravity: 100 });
        }
      }
      s.vy += GRAV * h; s.vx *= 1 - 0.05 * h;
      s.x += s.vx * h; s.y += s.vy * h;
      const ca = Math.cos(s.ang), sa = Math.sin(s.ang);
      const hit = (s.airT > 0.12 || (s.vy > 0 && s.airT > 0.03)) && [[-WB, -1], [WB, 1]].some(([o, sg]) => (s.y + sg * WB * sa) >= ground(s, s.x + sg * WB * ca) - 1);
      if (hit) {
        const diff = normA(s.ang - slopeAngle(s, s.x));
        if (s.airT >= 0.35 && Math.abs(diff) > 0.85) crash(g, s);
        else landClean(g, s, clamp(diff, -0.85, 0.85));
        if (!s.air) s.y = (ground(s, s.x - WB) + ground(s, s.x + WB)) / 2;
      }
      return;
    }
    // en el suelo
    const m = clamp(slopeAt(s, s.x), -1, 1);
    let target = inp.throttle ? 390 : inp.brake ? 70 : 190;
    if (s.fuel <= 0) target = 0;
    target += m * 170;
    if (s.finishing) target = 0;
    const dv = target - s.vx;
    s.vx += clamp(dv, -380 * h, 260 * h);
    s.vx = clamp(s.vx, 0, 520);
    s.x += s.vx * h;
    const gr = (ground(s, s.x - WB) + ground(s, s.x + WB)) / 2;
    const aG = slopeAngle(s, s.x);
    s.ang += (normA(aG - s.ang)) * Math.min(1, 14 * h);
    const yBall = s.y + s.vyG * h + 0.5 * GRAV * h * h;
    if (s.vx > 120 && yBall < gr - 0.002 && !s.finishing) {
      s.vy = s.vyG + GRAV * h; if (s.vy < -80) s.vy = s.vy * 1.9 - 40;   // trampolín: impulso extra al salir de una rampa
      s.y = yBall; takeoff(g, s); g.sound.play('whoosh');
    } else {
      s.vyG = (gr - s.y) / h; s.y = gr;
    }
  }

  // ---------- dibujo ----------
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  function layerY(x, base, a1, w1, a2, w2) { return base - (Math.sin(x / w1) * a1 + Math.sin(x / w2 + 1.7) * a2); }

  function drawLayer(ctx, camX, camY, f, base, a1, w1, a2, w2, c1, c2, top) {
    const off = camX * f;
    const y0 = base - camY * f * 0.3;
    const grd = ctx.createLinearGradient(0, y0 - a1 - a2, 0, H);
    grd.addColorStop(0, c1); grd.addColorStop(1, c2);
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, H);
    for (let sx = 0; sx <= W + 10; sx += 10) ctx.lineTo(sx, layerY(sx + off, y0, a1, w1, a2, w2));
    ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fill();
    if (top) { ctx.strokeStyle = top; ctx.lineWidth = 3; ctx.beginPath(); for (let sx = 0; sx <= W + 10; sx += 10) { const y = layerY(sx + off, y0, a1, w1, a2, w2); if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y); } ctx.stroke(); }
    return { off, y0 };
  }

  function drawMountains(ctx, camX, camY) {
    const off = camX * 0.08, y0 = 250 - camY * 0.03;
    const grd = ctx.createLinearGradient(0, y0 - 90, 0, H);
    grd.addColorStop(0, '#d98a86'); grd.addColorStop(1, '#f0b896');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, H);
    for (let sx = 0; sx <= W + 10; sx += 10) {
      const x = sx + off, tri = Math.abs(((x / 170) % 2) - 1);
      ctx.lineTo(sx, y0 - 38 - tri * 52 - Math.sin(x / 61) * 10);
    }
    ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fill();
  }

  function drawCactus(ctx, x, y, sc) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = '#4fae5c'; ctx.strokeStyle = '#2d7a3b'; ctx.lineWidth = 2.5;
    K.rr(ctx, -7, -58, 14, 60, 7); ctx.fill(); ctx.stroke();
    K.rr(ctx, -24, -42, 13, 8, 4); ctx.fill(); ctx.stroke(); K.rr(ctx, -24, -50, 8, 16, 4); ctx.fill(); ctx.stroke();
    K.rr(ctx, 11, -34, 13, 8, 4); ctx.fill(); ctx.stroke(); K.rr(ctx, 16, -44, 8, 18, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7aa8'; ctx.beginPath(); ctx.arc(0, -60, 4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawRockDeco(ctx, x, y, sc) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = '#b98a68'; ctx.strokeStyle = '#7d5a40'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-24, 2); ctx.quadraticCurveTo(-26, -20, -8, -22); ctx.quadraticCurveTo(10, -30, 22, -10); ctx.quadraticCurveTo(28, -2, 26, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-6, -14, 8, 4, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawScenery(ctx, s, camX, camY, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#4fb4ee'); sky.addColorStop(0.55, '#a8e0f8'); sky.addColorStop(1, '#fff0c8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    A.sun(ctx, 640, 122, 44, t);
    [[90, 96, 1.1], [330, 70, 0.8], [520, 150, 0.9], [740, 60, 0.7]].forEach(([cx, cy, sc], i) => {
      const x = (((cx - camX * (0.015 + i * 0.004) - t * 4) % (W + 200)) + W + 200) % (W + 200) - 100;
      A.cloud(ctx, x, cy - camY * 0.02, sc, 0.85);
    });
    drawMountains(ctx, camX, camY);
    drawLayer(ctx, camX, camY, 0.2, 300, 14, 130, 7, 53, '#f6cf94', '#eab172', null);
    // cactus en la duna lejana (decoración)
    const L2 = drawLayer(ctx, camX, camY, 0.4, 332, 16, 110, 8, 41, '#efc07c', '#dca25f', 'rgba(255,236,190,.8)');
    const k0 = Math.floor((L2.off - 60) / 260), k1 = Math.floor((L2.off + W + 60) / 260);
    for (let k = k0; k <= k1; k++) {
      const wx = k * 260 + hash(k) * 160;
      if (hash(k + 7) > 0.65) continue;
      drawCactus(ctx, wx - L2.off, layerY(wx, L2.y0, 16, 110, 8, 41) + 4, 0.75 + hash(k + 3) * 0.4);
    }
    const L3 = drawLayer(ctx, camX, camY, 0.65, 360, 12, 85, 6, 37, '#e8b06c', '#cf8f4c', null);
    const j0 = Math.floor((L3.off - 60) / 340), j1 = Math.floor((L3.off + W + 60) / 340);
    for (let k = j0; k <= j1; k++) {
      const wx = k * 340 + hash(k + 21) * 200;
      if (hash(k + 11) > 0.6) continue;
      drawRockDeco(ctx, wx - L3.off, layerY(wx, L3.y0, 12, 85, 6, 37) + 5, 0.7 + hash(k + 5) * 0.5);
    }
  }

  function drawTerrain(ctx, s, camX, camY) {
    const gx = sx => ground(s, camX + sx) - camY;
    const grd = ctx.createLinearGradient(0, 200, 0, H);
    grd.addColorStop(0, '#f9d58f'); grd.addColorStop(1, '#d59a52');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, H + 10);
    for (let sx = 0; sx <= W + 6; sx += 6) ctx.lineTo(sx, gx(sx));
    ctx.lineTo(W + 6, H + 10); ctx.closePath(); ctx.fill();
    ctx.lineJoin = 'round';
    [[26, 'rgba(176,106,46,.22)', 3], [58, 'rgba(176,106,46,.18)', 3]].forEach(([d, col, lw]) => {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (let sx = 0; sx <= W + 6; sx += 6) { const y = gx(sx) + d; if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y); }
      ctx.stroke();
    });
    ctx.strokeStyle = '#ffe9b4'; ctx.lineWidth = 5; ctx.beginPath();
    for (let sx = 0; sx <= W + 6; sx += 6) { const y = gx(sx); if (sx === 0) ctx.moveTo(sx, y); else ctx.lineTo(sx, y); }
    ctx.stroke();
    // motitas de arena
    ctx.fillStyle = 'rgba(160,96,40,.28)';
    const k0 = Math.floor(camX / 70), k1 = Math.floor((camX + W) / 70);
    for (let k = k0; k <= k1; k++) {
      const wx = k * 70 + hash(k) * 60;
      ctx.beginPath(); ctx.ellipse(wx - camX, ground(s, wx) - camY + 18 + hash(k + 4) * 60, 6 + hash(k + 8) * 6, 2.5, 0, 0, TAU); ctx.fill();
    }
    // carteles de rampa
    s.terr.ramps.forEach(r => {
      const wx = r.x - 130, sx = wx - camX;
      if (sx < -60 || sx > W + 60) return;
      const y = ground(s, wx) - camY;
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(sx - 3, y - 56, 6, 56);
      K.rr(ctx, sx - 26, y - 78, 52, 28, 6); ctx.fillStyle = '#ff6b4a'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      K.text(ctx, '»»', sx, y - 63, { size: 22, color: '#fff', weight: 700 });
    });
    // meta
    const fx = END - camX;
    if (fx > -80 && fx < W + 80) {
      const y = ground(s, END) - camY;
      ctx.fillStyle = '#fff'; ctx.fillRect(fx - 60, y - 112, 8, 112); ctx.fillRect(fx + 52, y - 112, 8, 112);
      ctx.save(); ctx.beginPath(); ctx.rect(fx - 54, y - 112, 108, 34); ctx.clip();
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#222'; ctx.fillRect(fx - 54 + c * 12, y - 112 + r * 12, 12, 12); }
      ctx.restore();
      ctx.strokeStyle = '#222'; ctx.lineWidth = 3; ctx.strokeRect(fx - 54, y - 112, 108, 34);
      K.text(ctx, 'META', fx, y - 130, { size: 24, color: '#fff', stroke: '#c2410c', strokeW: 6, weight: 700 });
    }
  }

  function drawCoin(ctx, o, x, y, t) {
    const sq = Math.abs(Math.cos(t * 3 + o.ph));
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4 + o.ph) * 3); ctx.scale(0.35 + 0.65 * sq, 1);
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#c98f00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawCan(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 3);
    ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#8f1d2c'; ctx.lineWidth = 3;
    K.rr(ctx, -15, -18, 30, 38, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c1121f'; K.rr(ctx, -15, -18, 12, 38, 6); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#8f1d2c'; K.rr(ctx, -6, -28, 18, 11, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(3, -8); ctx.quadraticCurveTo(12, 4, 3, 12); ctx.quadraticCurveTo(-6, 4, 3, -8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(8, -14, 3, 20);
    ctx.restore();
  }

  function wheel(ctx, cx, cy, rot) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = '#2a2a3a'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.rotate(rot);
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke(); ctx.rotate(Math.PI / 3); }
    ctx.fillStyle = '#7a4a00'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBike(ctx, s, t, sx, sy) {
    const blink = s.inv > 0 && Math.floor(s.inv * 10) % 2 === 0;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.ang);
    if (blink) ctx.globalAlpha = 0.45;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // escape
    ctx.strokeStyle = '#b8c1cc'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-4, -13); ctx.lineTo(-30, -22); ctx.stroke();
    ctx.strokeStyle = '#7d8793'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(-28, -24); ctx.stroke();
    // brazo trasero y horquilla
    ctx.strokeStyle = '#3a3a4c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-30, -17); ctx.lineTo(-6, -21); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -46); ctx.lineTo(30, -17); ctx.stroke();
    wheel(ctx, -WB, -17, s.wheel); wheel(ctx, WB, -17, s.wheel);
    // chasis
    ctx.fillStyle = '#ff6b4a'; ctx.strokeStyle = '#a8321f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-32, -26); ctx.quadraticCurveTo(-34, -40, -18, -40); ctx.lineTo(10, -40); ctx.quadraticCurveTo(26, -42, 28, -34);
    ctx.lineTo(24, -24); ctx.lineTo(-6, -22); ctx.lineTo(-24, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3a4c'; ctx.strokeStyle = '#1f1f2c'; K.rr(ctx, -24, -46, 22, 8, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9aa5b1'; K.rr(ctx, -8, -28, 22, 14, 4); ctx.fill(); ctx.strokeStyle = '#5f6a76'; ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(8, -43, 14, 7, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c98f00'; ctx.stroke();
    ctx.strokeStyle = '#2a2a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(22, -50); ctx.lineTo(34, -50); ctx.stroke();
    ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(31, -37, 4.5, 0, TAU); ctx.fill();
    // piloto
    const lean = s.air ? clamp(-s.angv * 0.04, -0.2, 0.2) : 0;
    ctx.save(); ctx.rotate(lean);
    ctx.strokeStyle = '#3d5a9a'; ctx.lineWidth = 8; // pierna
    ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(6, -36); ctx.lineTo(-2, -20); ctx.stroke();
    ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 12; // torso
    ctx.beginPath(); ctx.moveTo(-12, -48); ctx.lineTo(2, -68); ctx.stroke();
    ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 7; // brazo
    ctx.beginPath(); ctx.moveTo(2, -66); ctx.lineTo(16, -56); ctx.lineTo(30, -50); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(31, -50, 4.5, 0, TAU); ctx.fill();
    // bufanda
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-2, -72); ctx.quadraticCurveTo(-18, -70 + Math.sin(t * 14) * 3, -30 - s.vx * 0.03, -66 + Math.sin(t * 12 + 1) * 4); ctx.stroke();
    const mood = s.crashT > 0 ? 'sad' : s.air && s.mood === 'happy' ? 'wow' : s.mood;
    A.mascot(ctx, 'bruno', 4, -82, 13, { mood, t, body: false });
    // casco
    ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#8f1d2c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(4, -84, 15, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(18, -80); ctx.quadraticCurveTo(4, -86, -10, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(1, -99, 5, 13);
    ctx.restore();
    ctx.restore();
    if (s.crashT > 0) {
      for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; K.star(ctx, sx + 6 + Math.cos(a) * 26, sy - 90 + Math.sin(a) * 9, 7, '#ffd23f', '#c98f00'); }
    }
  }

  function drawFuel(ctx, s, t) {
    const x = 300, y = 58, w = 200, h = 22, f = clamp(s.fuel / 100, 0, 1);
    K.rr(ctx, x, y, w, h, 11); ctx.fillStyle = 'rgba(40,20,10,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
    if (f > 0.01) {
      K.rr(ctx, x + 2, y + 2, Math.max(12, (w - 4) * f), h - 4, 9);
      ctx.fillStyle = f < 0.25 ? (Math.floor(t * 4) % 2 ? '#ff4d4d' : '#ff9b4d') : f < 0.5 ? '#ffb703' : '#5ee57a'; ctx.fill();
    }
    K.text(ctx, '⛽', x - 20, y + h / 2 + 1, { size: 22 });
    K.text(ctx, 'Gasolina', x + w / 2, y + h / 2 + 1, { size: 18, color: '#fff', stroke: 'rgba(60,25,10,.9)', strokeW: 4, weight: 700 });
  }

  function drawProgress(ctx, s) {
    const x0 = 220, w = 360, y = 480, h = 14, f = clamp(s.maxX / END, 0, 1);
    K.rr(ctx, x0, y, w, h, 7); ctx.fillStyle = 'rgba(60,30,10,.5)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
    if (f > 0.01) { K.rr(ctx, x0 + 2, y + 2, Math.max(10, (w - 4) * f), h - 4, 5); ctx.fillStyle = '#ff6b4a'; ctx.fill(); }
    K.text(ctx, '🏍️', x0 + w * f, y + h / 2, { size: 22 });
    K.text(ctx, '🏁', x0 + w + 22, y + h / 2, { size: 22 });
  }

  const brakePad = { x: 16, y: 422, w: 148, h: 62 };
  function pressingBrake({ x, y, down }) {
    return down && x >= brakePad.x && x <= brakePad.x + brakePad.w && y >= brakePad.y && y <= brakePad.y + brakePad.h;
  }

  // ---------- juego ----------
  return K.start({
    id: 'moto-desierto', title: 'Moto en el desierto', typing: false,
    best: { key: 'motoDesiertoHigh', nameKey: 'motoDesiertoHighName' },
    init: () => {
      const s = {
        x: 0, y: GY, vx: 0, vy: 0, vyG: 0, ang: 0, angv: 0, air: false, airT: 0, rotAcc: 0, flips: 0, baseAng: 0,
        fuel: 100, lives: 3, inv: 0, crashT: 0, score: 0, bonus: 0, coins: 0, maxX: 0, wheel: 0, mood: 'happy', moodT: 0,
        out: false, finishing: false, hint: 9, camY: 0, sy: GY, dustT: 0, terr: null, items: []
      };
      s.terr = makeTerrain(); s.items = makeItems(s);
      s.y = (ground(s, -WB) + ground(s, WB)) / 2;
      return s;
    },
    update(s, dt, g) {
      s.hint = Math.max(0, s.hint - dt); s.inv = Math.max(0, s.inv - dt);
      s.moodT -= dt; if (s.moodT <= 0 && s.crashT <= 0) s.mood = 'happy';
      const braking = pressingBrake(g.pointer);
      const px = g.pointer.x, pd = g.pointer.down && !braking;
      const key = (a, b) => (g.isDown(a) || g.isDown(b));
      const inp = {
        throttle: !s.out && s.crashT <= 0 && !s.finishing && s.fuel > 0 && (key('Space', 'ArrowUp') || g.isDown('KeyW') || pd),
        brake: key('ArrowDown', 'KeyS') || braking,
        tilt: ((key('ArrowRight', 'KeyD') || (pd && px > 500)) ? 1 : 0) - ((key('ArrowLeft', 'KeyA') || (pd && px < 300)) ? 1 : 0)
      };
      if (s.finishing || s.out) inp.tilt = 0;
      // gasolina
      if (!s.out && !s.finishing && s.crashT <= 0) s.fuel = Math.max(0, s.fuel - (inp.throttle ? 2.1 : 0.9) * dt);
      const n = Math.max(1, Math.ceil(dt * 90)), h = dt / n;
      for (let i = 0; i < n; i++) step(g, s, h, inp);
      s.wheel += s.vx * dt / 17;
      s.maxX = Math.max(s.maxX, s.x);
      s.score = s.bonus + Math.floor(s.maxX / 10);
      // cámara vertical
      s.camY += (clamp((s.y - 330) * 0.5, -90, 30) - s.camY) * Math.min(1, 3 * dt);
      s.sy = s.y - s.camY;

      // polvo
      s.dustT -= dt;
      if (!s.air && s.crashT <= 0 && s.vx > 140 && s.dustT <= 0) {
        s.dustT = 0.07;
        g.fx.burst(BIKE_SX - 40, s.sy + 2, { colors: ['#f6cf94', '#e8b06c', '#fff0c8'], count: 2, shape: 'c', size: 7, speed: 30, gravity: -20, life: 0.6 });
      }
      // recogidas
      if (!s.out) for (let i = 0; i < s.items.length; i++) {
        const o = s.items[i];
        if (o.got || Math.abs(o.x - s.x) > 70) continue;
        const d = Math.hypot(o.x - s.x, o.y - (s.y - 28));
        if (o.k === 'coin' && d < 40) {
          o.got = true; s.coins++; s.bonus += 10; g.sound.play('pop');
          g.fx.burst(BIKE_SX + (o.x - s.x), o.y - s.camY, { colors: ['#ffd23f', '#fff3a6'], count: 6, shape: 's', size: 9, gravity: 0 });
          if (s.coins % 10 === 0) g.fx.float(BIKE_SX, 170, '¡10 monedas!', '#fff7b0', 28);
        } else if (o.k === 'can' && d < 50) {
          o.got = true; s.fuel = Math.min(100, s.fuel + 40); s.mood = 'cheer'; s.moodT = 0.7; g.sound.play('great');
          g.fx.float(BIKE_SX, 170, '¡Gasolina! ⛽', '#ffd1b0', 30);
          g.fx.burst(BIKE_SX + (o.x - s.x), o.y - s.camY, { colors: ['#e63946', '#ffd23f', '#fff'], count: 12 });
        }
      }
      // meta y sin gasolina
      if (!s.out && !s.finishing && s.x >= END) winRace(g, s);
      if (!s.out && !s.finishing && s.fuel <= 0 && !s.air && s.crashT <= 0 && s.vx < 22) {
        s.noFuelT = (s.noFuelT || 0) + dt;
        if (s.noFuelT > 1) finishLose(g, s, '¡Sin gasolina! La moto se ha parado.');
      } else s.noFuelT = 0;
    },
    render(ctx, s, g) {
      const t = g.t, camX = s.x - BIKE_SX, camY = s.camY;
      drawScenery(ctx, s, camX, camY, t);
      drawTerrain(ctx, s, camX, camY);
      for (let i = 0; i < s.items.length; i++) {
        const o = s.items[i];
        if (o.got) continue;
        const sx = o.x - camX;
        if (sx < -40 || sx > W + 40) continue;
        if (o.k === 'coin') drawCoin(ctx, o, sx, o.y - camY, t); else drawCan(ctx, sx, o.y - camY, t);
      }
      drawBike(ctx, s, t, BIKE_SX, s.sy);
      if (s.hint > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.rr(ctx, 25, 92, 750, 34, 17); ctx.fillStyle = 'rgba(80,40,10,.65)'; ctx.fill(); ctx.restore();
        K.text(ctx, 'Espacio acelera · ↓ frena · ← → inclinan en el aire · ¡recoge ⛽ y monedas!', 400, 110, { size: 19, color: '#fff', alpha: Math.min(1, s.hint) });
      }
      drawFuel(ctx, s, t);
      drawProgress(ctx, s);
      const { x, y, w, h } = brakePad;
      K.panel(ctx, x, y, w, h, { fill: pressingBrake(g.pointer) ? '#852343' : '#bd2952', stroke: '#fff', radius: 18 });
      K.text(ctx, 'Frenar ↓', x + w / 2, y + h / 2, { size: 24, color: '#fff', weight: 700 });
      g.ui.hud({ score: s.score, level: `${Math.floor(s.maxX / 10)} m`, lives: s.lives, maxLives: 3, best: g.bestValue || undefined });
    }
  });
};
