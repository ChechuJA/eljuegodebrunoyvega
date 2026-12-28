// Pajarito volador · un pajarito aletea entre árboles simpáticos y columnas de nubes.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const W = K.W, H = K.H, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp;
  const BX = 220, GROUND = 452, R = 20, HIT = 14, GRAV = 1100, FLAP = -380, MAXFALL = 520, SPACING = 300;
  const NOTES = [523, 587, 659, 784, 880, 1047];
  const LEAVES = ['#3fbf5e', '#52c96b', '#f78fb3', '#ffb347'];

  const PALS = [
    { skyT: '#59c6ff', skyB: '#dff7ff', hill1: '#a8e0b4', hill2: '#7ccf8a', tree: '#5dbb73', grass: '#63d35a', grass2: '#4cb948', dirt: '#d29a5a', dirt2: '#b97f43', nightA: 0, sunY: 90, sunR: 38 },
    { skyT: '#ff7e6b', skyB: '#ffdca0', hill1: '#efb1a0', hill2: '#d98a7a', tree: '#c77a6a', grass: '#8fcf5a', grass2: '#7ab84a', dirt: '#c98a5a', dirt2: '#b0764a', nightA: 0, sunY: 150, sunR: 58 },
    { skyT: '#0f1655', skyB: '#4a52b8', hill1: '#2e3a8c', hill2: '#222c75', tree: '#1c2a6a', grass: '#2f9a62', grass2: '#27854f', dirt: '#6e5a7a', dirt2: '#5a4866', nightA: 1, sunY: 260, sunR: 38 }
  ];
  const hexCache = {};
  const rgbOf = h => hexCache[h] || (hexCache[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const mixHex = (a, b, t) => { const p = rgbOf(a), q = rgbOf(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0')).join(''); };
  const mixPal = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'string' ? mixHex(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const SKY_STARS = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * 300, r: K.rnd(1, 2.2), p: Math.random() * TAU }));

  function init(g) {
    g.say('Aletea para volar entre los árboles y las nubes.');
    return {
      t: 0, y: 250, vy: 0, started: false, phase: 'play', lives: 3, invuln: 0, flap: 0, hurt: 0, dead: 0, endT: 0,
      scroll: 0, passed: 0, coins: 0, score: 0, cols: [], coinList: [], theme: 0, pal: PALS[0], prevPal: PALS[0], palT: 1,
      nextVariant: K.rint(0, 3), colCount: 0
    };
  }

  function spawnColumn(s, x) {
    const prev = s.cols[s.cols.length - 1];
    const gap = Math.max(145, 205 - s.passed * 2.5);
    const cy = prev ? clamp(prev.cy + K.rnd(-130, 130), 180, 300) : 250;
    const col = { x, cy, gap, passed: false, v: s.colCount % LEAVES.length };
    s.cols.push(col); s.colCount++;
    if (prev) {
      const mx = x - SPACING / 2, my = (prev.cy + cy) / 2;
      s.coinList.push({ x: mx, y: my, got: false, ph: Math.random() * TAU });
      if (s.colCount % 4 === 0) {
        s.coinList.push({ x: mx - 44, y: lerp(prev.cy, cy, 0.3), got: false, ph: Math.random() * TAU });
        s.coinList.push({ x: mx + 44, y: lerp(prev.cy, cy, 0.7), got: false, ph: Math.random() * TAU });
      }
    }
  }

  function flap(s, g) {
    if (s.phase !== 'play') return;
    if (!s.started) { s.started = true; spawnColumn(s, W + 250); }
    s.vy = FLAP; s.flap = 0.25;
    g.sound.noteFreq(560 + Math.random() * 60, 0.05);
    g.fx.burst(BX - 20, s.y + 12, { colors: ['#ffffff', '#d9f5ff'], count: 3, speed: 50, size: 6, life: 0.45 });
  }

  function hurt(s, g, ground) {
    if (s.invuln > 0) { if (ground) s.vy = -330; return; }
    s.lives--; s.invuln = 2; s.hurt = 0.5; s.vy = ground ? -420 : -340;
    g.fx.shake(8, 0.35); g.sound.play('bad');
    g.fx.burst(BX, s.y, { colors: ['#7be9e0', '#1fb5b0', '#ffd23f', '#ffffff'], count: 14, speed: 140, size: 7, gravity: 400 });
    g.fx.float(BX + 20, s.y - 40, '¡Ay!', '#fff', 28);
    if (s.lives <= 0) { s.phase = 'dying'; s.endT = 1.1; s.vy = -260; }
  }

  function circleRect(cx, cy, r, rx, ry, rw, rh) {
    const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
    return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
  }

  function hitsColumn(c, bx, by) {
    const yt = c.cy - c.gap / 2, yb = c.cy + c.gap / 2;
    return circleRect(bx, by, HIT, c.x - 32, -60, 64, yt - 36 + 60) || circleRect(bx, by, HIT, c.x - 44, yt - 44, 88, 40)
      || circleRect(bx, by, HIT, c.x - 44, yb + 4, 88, 36) || circleRect(bx, by, HIT, c.x - 32, yb + 40, 64, GROUND - yb - 40 + 20);
  }

  function finishGame(s, g) {
    const stars = s.score >= 25 ? 3 : s.score >= 12 ? 2 : s.score >= 5 ? 1 : 0;
    g.finish({
      title: s.score >= 25 ? '¡Pajarito campeón!' : stars ? '¡Buen vuelo!' : '¡Casi!',
      win: stars > 0,
      subtitle: stars ? 'Cada columna y cada moneda suman. ¡Supera tu récord!' : 'Aletea con suavidad. Cada columna y cada moneda suman: ¡supera tu récord!',
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['Columnas', s.passed], ['Monedas', s.coins]]
    });
  }

  function update(s, dt, g) {
    s.t += dt;
    if (s.invuln > 0) s.invuln -= dt;
    if (s.flap > 0) s.flap -= dt;
    if (s.hurt > 0) s.hurt -= dt;
    if (s.palT < 1) {
      s.palT = Math.min(1, s.palT + dt / 1.6);
      s.pal = s.palT >= 1 ? PALS[s.theme] : mixPal(s.prevPal, PALS[s.theme], K.easeOutCubic(s.palT));
    }
    if (s.phase === 'dying') {
      s.dead += dt; s.endT -= dt;
      s.vy = Math.min(MAXFALL, s.vy + GRAV * dt); s.y = Math.min(GROUND - R, s.y + s.vy * dt);
      if (s.endT <= 0) { s.phase = 'over'; finishGame(s, g); }
      return;
    }
    const speed = s.started ? 150 + Math.min(80, s.passed * 4) : 40;
    s.scroll += speed * dt;
    if (!s.started) { s.y = 250 + Math.sin(s.t * 3) * 8; s.vy = 0; return; }

    s.vy = Math.min(MAXFALL, s.vy + GRAV * dt);
    s.y += s.vy * dt;
    if (s.y < R) { s.y = R; if (s.vy < 0) s.vy = 0; }
    if (s.y > GROUND - R) {
      s.y = GROUND - R;
      // Hasta pasar el primer obstáculo, el suelo solo rebota: así se aprende a aletear sin perder vidas.
      if (s.passed === 0) {
        s.vy = -360; s.flap = 0.25;
        if (!s.groundTipT || s.t - s.groundTipT > 2) { s.groundTipT = s.t; g.fx.float(BX + 20, s.y - 50, '¡Aletea más seguido!', '#fff', 24); }
      } else { hurt(s, g, true); if (s.phase !== 'play') return; }
    }

    for (const c of s.cols) {
      c.x -= speed * dt;
      if (!c.passed && c.x + 44 < BX - HIT) {
        c.passed = true; s.passed++; s.score++;
        g.sound.noteFreq(NOTES[s.passed % NOTES.length], 0.09);
        const th = Math.floor(s.score / 12) % PALS.length;
        if (th !== s.theme) { s.prevPal = s.pal; s.theme = th; s.palT = 0; g.fx.float(W / 2, 150, th === 1 ? '¡Atardece!' : th === 2 ? '¡Ya es de noche!' : '¡Amanece!', '#fff', 32); }
      }
      if (Math.abs(c.x - BX) < 70 && hitsColumn(c, BX, s.y)) { hurt(s, g, false); if (s.phase !== 'play') return; }
    }
    for (const co of s.coinList) {
      co.x -= speed * dt;
      if (!co.got && (co.x - BX) * (co.x - BX) + (co.y - s.y) * (co.y - s.y) < 30 * 30) {
        co.got = true; s.coins++; s.score++;
        g.sound.play('good');
        g.fx.burst(co.x, co.y, { colors: ['#ffd23f', '#fff6b3'], count: 8, speed: 110, size: 7 });
        g.fx.float(co.x, co.y - 20, '+1', '#ffe066', 24);
        if (s.coins % 10 === 0 && s.lives < 5) { s.lives++; g.fx.float(BX + 30, s.y - 50, '¡Corazón extra!', '#ff9eb0', 26); g.sound.play('great'); }
      }
    }
    s.cols = s.cols.filter(c => c.x > -80);
    s.coinList = s.coinList.filter(c => c.x > -40 && !c.got);
    const last = s.cols[s.cols.length - 1];
    if (!last || last.x < W + 60 - SPACING) spawnColumn(s, (last ? last.x : W) + SPACING);
  }

  const circ = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  function drawSky(ctx, s, g) {
    const pal = s.pal, night = pal.nightA;
    const gr = ctx.createLinearGradient(0, 0, 0, GROUND);
    gr.addColorStop(0, pal.skyT); gr.addColorStop(1, pal.skyB);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (night > 0.02) {
      ctx.fillStyle = '#fff';
      for (const st of SKY_STARS) { ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(g.t * 2 + st.p)); ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = night; A.moon(ctx, 640, 90, 34); ctx.globalAlpha = 1;
    }
    if (night < 0.98) { ctx.globalAlpha = 1 - night; A.sun(ctx, 640, pal.sunY, pal.sunR, g.t); ctx.globalAlpha = 1; }
    const ridge = (base, amp, f, off, color) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, GROUND);
      for (let x = 0; x <= W; x += 8) {
        const p = (x + off) * f;
        ctx.lineTo(x, base - amp * (Math.sin(p) * 0.6 + Math.sin(p * 2.3 + 1.7) * 0.3 + Math.sin(p * 5.1) * 0.1));
      }
      ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
    };
    ridge(340, 50, 0.005, s.scroll * 0.08, pal.hill1);
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 210 - s.scroll * 0.15) % (W + 260)) + (W + 260)) % (W + 260) - 130;
      A.cloud(ctx, cx, 70 + (i * 53) % 170, 0.8 + (i % 3) * 0.3, 0.5 - night * 0.3);
    }
    ridge(385, 30, 0.011, s.scroll * 0.2 + 70, pal.hill2);
    const sh = s.scroll * 0.35, idx0 = Math.floor(sh / 85);
    for (let i = -1; i < 11; i++) {
      const id = idx0 + i, x = i * 85 - (sh % 85) + hash(id) * 30, h = 34 + hash(id + 9) * 30;
      ctx.fillStyle = pal.tree; ctx.fillRect(x - 4, GROUND - h * 0.5, 8, h * 0.5);
      circ(ctx, x, GROUND - h * 0.75, h * 0.5, pal.tree); circ(ctx, x - h * 0.3, GROUND - h * 0.5, h * 0.35, pal.tree); circ(ctx, x + h * 0.3, GROUND - h * 0.5, h * 0.35, pal.tree);
    }
  }

  function face(ctx, x, y, bx, by, near) {
    for (const side of [-1, 1]) {
      circ(ctx, x + side * 14, y, 9, '#ffffff');
      const dx = bx - (x + side * 14), dy = by - y, m = Math.hypot(dx, dy) || 1;
      circ(ctx, x + side * 14 + dx / m * 3.4, y + dy / m * 3.4, 4.6, '#23233a');
      ctx.strokeStyle = '#3a3a52'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + side * 14, y, 9, 0, TAU); ctx.stroke();
      circ(ctx, x + side * 26, y + 12, 5, 'rgba(255,120,150,.5)');
    }
    ctx.strokeStyle = '#7a2a44'; ctx.fillStyle = '#7a2a44'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath();
    if (near) { ctx.ellipse(x, y + 16, 6, 8, 0, 0, TAU); ctx.fill(); } else { ctx.arc(x, y + 8, 10, 0.25, Math.PI - 0.25); ctx.stroke(); }
  }

  function drawColumn(ctx, c, s, g) {
    const yt = c.cy - c.gap / 2, yb = c.cy + c.gap / 2, night = s.pal.nightA;
    const near = Math.abs(c.x - BX) < 150;
    const leaf = K.shade(LEAVES[c.v], -night * 0.38), cw = mixHex('#ffffff', '#a9b4ee', night), cs = mixHex('#dbe8ff', '#7d89cf', night);
    const tg = ctx.createLinearGradient(c.x - 32, 0, c.x + 32, 0);
    tg.addColorStop(0, '#b27a42'); tg.addColorStop(0.5, '#9b6a3a'); tg.addColorStop(1, '#7a4a24');
    ctx.fillStyle = tg; ctx.fillRect(c.x - 32, yb + 36, 64, GROUND - yb - 30);
    ctx.strokeStyle = 'rgba(70,40,15,.45)'; ctx.lineWidth = 3;
    [-14, 6, 20].forEach((dx, i) => { ctx.beginPath(); ctx.moveTo(c.x + dx, yb + 44 + i * 4); ctx.lineTo(c.x + dx, GROUND); ctx.stroke(); });
    circ(ctx, c.x + 12, yb + 58, 5, '#6b3f1d');
    [[-40, 18, 24], [-16, 12, 28], [14, 12, 28], [40, 18, 24], [0, 8, 30]].forEach(([dx, dy, r]) => circ(ctx, c.x + dx, yb + 22 + dy - 8, r, leaf));
    circ(ctx, c.x - 22, yb + 10, 12, K.shade(LEAVES[c.v], 0.3));
    face(ctx, c.x, yb + 22, BX, s.y, near);

    const pg = ctx.createLinearGradient(c.x - 36, 0, c.x + 36, 0);
    pg.addColorStop(0, cs); pg.addColorStop(0.35, cw); pg.addColorStop(1, cs);
    ctx.fillStyle = pg; ctx.fillRect(c.x - 34, -20, 68, yt - 18);
    for (let y = 10; y < yt - 30; y += 44) { circ(ctx, c.x - 36, y, 17, cw); circ(ctx, c.x + 36, y + 20, 17, cw); }
    [[-40, 22, 22], [-16, 28, 24], [16, 28, 24], [40, 22, 22], [0, 24, 26]].forEach(([dx, dy, r]) => circ(ctx, c.x + dx, yt - dy, r, cw));
    circ(ctx, c.x - 14, yt - 32, 11, 'rgba(255,255,255,.9)');
    ctx.fillStyle = cs; ctx.beginPath(); ctx.ellipse(c.x, yt - 4, 40, 5, 0, 0, TAU); ctx.fill();
    face(ctx, c.x, yt - 34, BX, s.y, near);
  }

  function drawCoin(ctx, co, t) {
    const sq = Math.abs(Math.cos(t * 4 + co.ph)) * 0.75 + 0.25;
    const gl = ctx.createRadialGradient(co.x, co.y, 2, co.x, co.y, 30);
    gl.addColorStop(0, 'rgba(255,240,150,.65)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = gl; ctx.fillRect(co.x - 30, co.y - 30, 60, 60);
    ctx.save(); ctx.translate(co.x, co.y + Math.sin(t * 3 + co.ph) * 3); ctx.scale(sq, 1);
    circ(ctx, 0, 0, 16, '#b07d00'); circ(ctx, 0, 0, 14, '#ffd23f'); circ(ctx, -3, -3, 9, '#ffe680');
    K.star(ctx, 0, 0, 8, '#fff3b0', '#d9a300');
    ctx.restore();
  }

  function drawGround(ctx, s) {
    const pal = s.pal;
    ctx.fillStyle = pal.dirt; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = pal.dirt2;
    for (let i = -1; i < 14; i++) { const x = i * 64 - (s.scroll % 64); ctx.beginPath(); ctx.ellipse(x + 20, GROUND + 28, 9, 5, 0, 0, TAU); ctx.ellipse(x + 50, GROUND + 40, 6, 3.5, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = pal.grass2; ctx.fillRect(0, GROUND - 6, W, 24);
    ctx.fillStyle = pal.grass; ctx.fillRect(0, GROUND - 6, W, 12);
    for (let i = -1; i < 20; i++) {
      const x = i * 44 - (s.scroll % 44);
      ctx.fillStyle = pal.grass;
      ctx.beginPath(); ctx.moveTo(x, GROUND - 6); ctx.lineTo(x + 6, GROUND - 18); ctx.lineTo(x + 12, GROUND - 6); ctx.lineTo(x + 18, GROUND - 16); ctx.lineTo(x + 24, GROUND - 6); ctx.fill();
      if (i % 5 === 2) { circ(ctx, x + 10, GROUND - 14, 4, '#fff'); circ(ctx, x + 10, GROUND - 14, 1.8, '#ffd23f'); }
    }
  }

  function drawBird(ctx, s, g) {
    const dead = s.phase !== 'play', flicker = s.invuln > 0 && !dead && Math.floor(s.t * 14) % 2 === 0;
    const tilt = s.started ? clamp(s.vy / 520, -0.45, 0.9) : Math.sin(s.t * 3) * 0.05;
    const wing = s.flap > 0 ? Math.sin((0.25 - s.flap) / 0.25 * Math.PI) : (s.started ? 0 : Math.sin(s.t * 9) * 0.5);
    ctx.save();
    ctx.translate(BX, s.y); ctx.rotate(dead ? s.dead * 6 : tilt);
    if (flicker) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(0,0,0,.0)';
    [-0.5, 0, 0.5].forEach(a => { ctx.save(); ctx.translate(-R * 0.85, 2); ctx.rotate(a - 0.2 + wing * 0.15); ctx.fillStyle = '#139a9a'; ctx.beginPath(); ctx.ellipse(-9, 0, 12, 4.4, 0, 0, TAU); ctx.fill(); ctx.restore(); });
    ctx.strokeStyle = '#0d6e73'; ctx.lineWidth = 2.6;
    const bg = ctx.createRadialGradient(-5, -8, 2, 0, 0, R * 1.3);
    bg.addColorStop(0, '#9af2ea'); bg.addColorStop(1, '#1fb5b0');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.08, R * 0.98, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e9fffb'; ctx.beginPath(); ctx.ellipse(R * 0.25, R * 0.38, R * 0.62, R * 0.45, 0.2, 0, TAU); ctx.fill();
    [-0.35, 0, 0.35].forEach((a, i) => { ctx.save(); ctx.translate(-2, -R * 0.9); ctx.rotate(a); ctx.fillStyle = i === 1 ? '#ff7eb6' : '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, -7, 3.6, 9, 0, 0, TAU); ctx.fill(); ctx.restore(); });
    ctx.save(); ctx.translate(-R * 0.25, R * 0.1); ctx.rotate(-wing * 1.0 - 0.1);
    ctx.fillStyle = '#12a2a0'; ctx.strokeStyle = '#0d6e73'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-4, 0, 13, 7.6, -0.3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
    circ(ctx, R * 0.12, R * 0.28, 4.4, 'rgba(255,120,150,.6)');
    const ex = R * 0.42, ey = -R * 0.22, blink = Math.sin(g.t * 1.7) > 0.96;
    circ(ctx, ex, ey, 8.4, '#ffffff'); ctx.strokeStyle = '#0d6e73'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(ex, ey, 8.4, 0, TAU); ctx.stroke();
    if (dead) {
      ctx.strokeStyle = '#23233a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4); ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4); ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#23233a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(ex - 5, ey); ctx.lineTo(ex + 5, ey); ctx.stroke();
    } else {
      circ(ctx, ex + 1.4, ey + clamp(s.vy / 300, -1, 2), s.hurt > 0 ? 2.6 : 4.4, '#23233a'); circ(ctx, ex - 0.4, ey - 1.8, 1.5, '#ffffff');
    }
    const open = s.flap > 0.12 || s.hurt > 0 || dead;
    ctx.fillStyle = '#ff9f1c'; ctx.strokeStyle = '#c4600a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(R * 0.85, -R * 0.12 - (open ? 2 : 0)); ctx.lineTo(R * 1.7, R * 0.06 - (open ? 3 : 0)); ctx.lineTo(R * 0.85, R * 0.14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(R * 0.85, R * 0.14 + (open ? 1 : 0)); ctx.lineTo(R * 1.5, R * 0.14 + (open ? 5 : 1)); ctx.lineTo(R * 0.85, R * 0.4 + (open ? 2 : 0)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (dead) A.emoji(ctx, '💫', BX + Math.cos(g.t * 6) * 18, s.y - 34, 24, { shadow: false });
  }

  function render(ctx, s, g) {
    drawSky(ctx, s, g);
    for (const c of s.cols) if (c.x > -60 && c.x < W + 60) drawColumn(ctx, c, s, g);
    for (const co of s.coinList) if (!co.got && co.x > -30 && co.x < W + 30) drawCoin(ctx, co, g.t);
    drawGround(ctx, s);
    drawBird(ctx, s, g);
    if (!s.started && s.phase === 'play') {
      K.text(ctx, '¡Toca o pulsa espacio para volar!', W / 2, 130, { size: 28, color: '#fff', stroke: '#1b2a6b', strokeW: 6, weight: 700 });
      K.text(ctx, '⬆', BX, s.y - 52 + Math.sin(g.t * 5) * 4, { size: 26, color: '#fff', stroke: '#1b2a6b', strokeW: 5 });
    }
    g.ui.hud({ score: s.score, level: `🪙 ${s.coins}`, lives: s.lives, maxLives: Math.max(3, s.lives), best: g.bestValue || undefined });
  }

  return K.start({
    id: 'flappy', title: 'Pajarito volador',
    best: { key: 'flappyHighScore', nameKey: 'flappyHighScoreName' },
    init, update, render,
    onKey(e, s, g) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') flap(s, g);
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down') flap(s, g);
    }
  });
};
