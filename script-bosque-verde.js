// Bosque verde · planta árboles, riégalos y apaga los fuegos pequeños antes de que crezcan, a lo largo de tres días.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, TAU = K.TAU;
  const clamp = K.clamp, rnd = K.rnd;
  const COLS = 7, ROWS = 3, DAYS = 3, DAY = 50, GOAL = 18, MAX_HEARTS = 5, MAX_WATER = 5;
  const X0 = 76, DX = 108, Y0 = 214, DY = 104;
  const STAGE_TIME = [0, 9, 8, 7];
  const FACTS = [
    '¿Sabías que un árbol absorbe CO₂ y nos regala oxígeno para respirar?',
    '¿Sabías que la mayoría de los incendios forestales los causan las personas?',
    '¿Sabías que en los bosques viven más de la mitad de las especies terrestres?',
    '¿Sabías que las raíces de los árboles sujetan la tierra cuando llueve?'
  ];
  const SKY = [
    [0.00, [255, 184, 138], [255, 233, 194]],
    [0.10, [108, 200, 255], [205, 238, 255]],
    [0.55, [108, 200, 255], [205, 238, 255]],
    [0.68, [255, 143, 107], [255, 210, 154]],
    [0.78, [43, 58, 103], [106, 90, 154]],
    [0.92, [16, 22, 58], [36, 48, 106]],
    [1.00, [255, 184, 138], [255, 233, 194]]
  ];

  const mixRGB = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  function skyAt(p) {
    for (let i = 1; i < SKY.length; i++) {
      if (p <= SKY[i][0]) {
        const k = (p - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]);
        return [mixRGB(SKY[i - 1][1], SKY[i][1], k), mixRGB(SKY[i - 1][2], SKY[i][2], k)];
      }
    }
    return [SKY[0][1], SKY[0][2]];
  }
  const nightAt = p => p < 0.66 ? 0 : p < 0.78 ? (p - 0.66) / 0.12 : p < 0.92 ? 1 : 1 - (p - 0.92) / 0.08;
  const rainAt = p => p > 0.62 && p < 0.74 ? Math.min(1, (p - 0.62) / 0.02, (0.74 - p) / 0.02) : 0;

  function makePlots() {
    const plots = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      plots.push({ c, r, x: X0 + c * DX, y: Y0 + r * DY, st: 'empty', grow: 0, fire: 0, peak: 0, fireT: 0, spreadT: 0, rainT: 0, born: 0, ash: 0, pulse: 0, tone: K.pick(['#3fae5a', '#35a05a', '#4cbf62']), fruit: Math.random() < 0.3 });
    }
    return plots;
  }

  const plotAt = (s, x, y) => s.plots.find(p => Math.abs(x - p.x) <= 48 && y >= p.y - 46 && y <= p.y + 46);
  const say = (g, x, y, str, color, size) => g.fx.float(clamp(x, 110, W - 110), y, str, color, size);
  const neighbors = (s, p) => s.plots.filter(q => Math.abs(q.c - p.c) + Math.abs(q.r - p.r) === 1);
  const countTrees = s => s.plots.filter(p => p.st === 'tree' && !p.fire).length;

  function setTarget(s, p) { s.cur = { c: p.c, r: p.r }; }

  function act(s, g, p) {
    setTarget(s, p);
    if (p.fire > 0) {
      if (s.water < 1) { s.noWater = 0.8; s.sad = 0.7; g.sound.play('bad'); say(g, p.x, p.y - 30, '¡Espera agua!', '#ffffff', 22); return; }
      s.water -= 1; p.fire--; p.fireT = 0; s.spray = 0.35;
      g.fx.burst(p.x, p.y - 20, { colors: ['#7fd4ff', '#bfeaff', '#ffffff'], count: 14, speed: 80, gravity: 520 });
      if (p.fire === 0) {
        const pts = [0, 10, 20, 30][p.peak];
        s.score += pts; s.cheer = 1.2;
        g.fx.burst(p.x, p.y - 40, { colors: ['#e8eef5', '#ffffff', '#cfd8e3'], count: 12, speed: 50, gravity: -50 });
        say(g, p.x, p.y - 36, `¡Apagado! +${pts}`, '#bfeaff', 24); g.sound.play('great');
      } else { g.sound.play('good'); say(g, p.x, p.y - 36, '¡Más agua!', '#bfeaff', 22); }
      return;
    }
    if (p.st === 'empty') {
      if (s.water < 1) { s.noWater = 0.8; s.sad = 0.7; g.sound.play('bad'); say(g, p.x, p.y - 30, '¡Espera agua!', '#ffffff', 22); return; }
      s.water -= 1; p.st = 'seed'; p.grow = 0; p.born = 0; p.pulse = 0.5;
      g.fx.burst(p.x, p.y + 28, { colors: ['#8a5a35', '#6b4226', '#7bd88f'], count: 10, speed: 60 });
      g.sound.play('pop'); return;
    }
    if ((p.st === 'seed' || p.st === 'sapling') && s.water >= 1) {
      s.water -= 1; p.grow = Math.min(0.999, p.grow + 0.3); p.pulse = 0.5; s.spray = 0.3;
      g.fx.burst(p.x, p.y + 10, { colors: ['#7fd4ff', '#bfeaff'], count: 8, speed: 60, gravity: 500 });
      g.sound.play('pop'); return;
    }
    if (p.st === 'tree') { p.pulse = 0.5; g.sound.play('click'); say(g, p.x, p.y - 50, '¡Sano!', '#d6ffd0', 20); }
  }

  function ignite(s, g, p, byFire) {
    p.fire = 1; p.peak = 1; p.fireT = 0; p.rainT = 0; p.spreadT = 0;
    s.alarm = 1.2;
    if (!byFire) say(g, p.x, p.y - 50, '¡Fuego!', '#ffd9a8', 26);
    g.sound.play('tick');
  }

  function burn(s, g, p) {
    p.fire = 0; p.st = 'ash'; p.ash = 3.5; p.grow = 0;
    s.hearts--; s.sad = 1.4;
    g.fx.shake(5, 0.3); g.sound.play('bad');
    g.fx.burst(p.x, p.y, { colors: ['#555', '#777', '#999'], count: 14, speed: 50, gravity: -40 });
    say(g, p.x, p.y - 30, '¡Se perdió un árbol!', '#ffd0d0', 22);
  }

  function end(s, g, win, why) {
    if (g.state !== 'playing') return;
    const n = countTrees(s);
    let stars = 0;
    if (win) stars = s.hearts >= 4 ? 3 : s.hearts >= 2 ? 2 : 1;
    else if (n >= GOAL / 2) stars = 1;
    if (win) s.score += Math.ceil(DAYS * DAY - s.clock) * 2 + s.hearts * 20;
    g.finish({
      title: win ? '¡Bosque a salvo!' : why === 'fires' ? '¡Ánimo, guardabosques!' : '¡Casi lo logras!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Árboles sanos', `${n} de ${GOAL}`]]
    });
  }

  function drawFlame(ctx, x, y, size, t, ph) {
    const f = 1 + Math.sin(t * 11 + ph) * 0.1;
    A.emoji(ctx, '🔥', x, y - size * 0.1 * f, size * f, { shadow: false, rotate: Math.sin(t * 7 + ph) * 0.08 });
  }

  function drawPlant(ctx, p, t) {
    const bx = p.x, by = p.y + 30;
    const pop = 1 + Math.max(0, p.pulse) * 0.4;
    if (p.st === 'seed') {
      const sc = (0.8 + p.grow * 0.5) * pop;
      ctx.save(); ctx.translate(bx, by - 6); ctx.scale(sc, sc); ctx.rotate(Math.sin(t * 2 + p.x) * 0.06);
      ctx.strokeStyle = '#3f9a4d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -12, 0, -20); ctx.stroke();
      ctx.fillStyle = '#5fd36f';
      ctx.beginPath(); ctx.ellipse(-9, -20, 10, 5.5, -0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9, -22, 10, 5.5, 0.5, 0, TAU); ctx.fill();
      ctx.restore();
    } else if (p.st === 'sapling' || p.st === 'tree') {
      const base = p.st === 'tree' ? 0.88 : 0.36 + p.grow * 0.32;
      const col = p.fire === 0 ? p.tone : p.fire === 1 ? '#9fb340' : p.fire === 2 ? '#b8812f' : '#4a3a2a';
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 34 * base + 6, 8, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(t * 1.5 + p.x * 0.05) * 0.03); ctx.translate(-bx, -by);
      A.tree(ctx, bx, by, base * pop, col);
      if (p.st === 'tree' && p.fire === 0 && p.fruit) {
        ctx.fillStyle = '#ff5a4d';
        for (const [fx, fy] of [[-16, -62], [10, -78], [18, -52], [-4, -48]]) { ctx.beginPath(); ctx.arc(bx + fx * pop, by + fy * pop, 4.5, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
    } else if (p.st === 'ash') {
      ctx.fillStyle = '#3a2f2a'; K.rr(ctx, bx - 9, by - 24, 18, 26, 5); ctx.fill();
      ctx.fillStyle = 'rgba(60,50,45,.55)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 30, 8, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.fillStyle = `rgba(120,120,120,${0.4 * (1 - k)})`; ctx.beginPath(); ctx.arc(bx + Math.sin(k * 5 + i) * 8, by - 28 - k * 36, 7 + k * 8, 0, TAU); ctx.fill(); }
    }
  }

  function drawFire(ctx, p, t, night) {
    if (!p.fire) return;
    const cx = p.x, cy = p.y - 14 + (p.st === 'sapling' ? 14 : 0);
    const R = [0, 26, 40, 56][p.fire];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, R + 26);
    gl.addColorStop(0, `rgba(255,170,60,${0.4 + night * 0.25})`); gl.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R + 26, 0, TAU); ctx.fill(); ctx.restore();
    drawFlame(ctx, cx, cy + 6, R, t, p.x);
    if (p.fire >= 2) { drawFlame(ctx, cx - 22, cy + 18, R * 0.62, t, p.x + 2); }
    if (p.fire >= 3) { drawFlame(ctx, cx + 24, cy + 14, R * 0.7, t, p.x + 4); for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.fillStyle = `rgba(80,80,80,${0.45 * (1 - k)})`; ctx.beginPath(); ctx.arc(cx + Math.sin(k * 6 + i) * 10, cy - 30 - k * 40, 8 + k * 10, 0, TAU); ctx.fill(); } }
    const frac = clamp(p.fireT / STAGE_TIME[p.fire], 0, 1), bx = p.x + 36, by = p.y - 36;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(bx, by, 14, 0, TAU); ctx.fill();
    ctx.strokeStyle = frac > 0.66 ? '#e03131' : '#f08c00'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(bx, by, 10, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
    K.text(ctx, '!', bx, by + 1, { size: 18, color: frac > 0.66 ? '#e03131' : '#c26a00', weight: 700 });
  }

  function drawRanger(ctx, s, t, g) {
    const rx = s.rx, ry = s.ry;
    const mood = s.sad > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : s.alarm > 0 ? 'wow' : 'happy';
    ctx.save();
    A.mascot(ctx, 'oso', rx, ry, 16, { mood, t, flip: s.face < 0, body: '#3f9a4d', wave: s.cheer > 0 });
    const dir = s.face < 0 ? -1 : 1;
    ctx.fillStyle = '#5b8c3a'; ctx.beginPath(); ctx.ellipse(rx, ry - 12, 22, 6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(rx, ry - 16, 14, 10, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(rx - 12, ry - 14, 24, 3);
    const bx = rx + dir * 24, by = ry + 24;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(s.spray > 0 ? dir * -0.7 : 0);
    ctx.fillStyle = '#4dabf7'; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.lineTo(9, -8); ctx.lineTo(7, 8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1c7ed6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#1c7ed6'; ctx.beginPath(); ctx.arc(0, -8, 8, Math.PI, TAU); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  return K.start({
    id: 'bosque-verde', title: 'Bosque verde',
    best: { key: 'bosqueVerdePuntos', nameKey: 'bosqueVerdeName' },
    init: () => {
      const plots = makePlots(), mid = plots[1 * COLS + 3];
      return {
        plots, clock: 0, day: 1, phase: 0, score: 0, hearts: MAX_HEARTS, water: MAX_WATER,
        cur: { c: 3, r: 1 }, rx: mid.x + 38, ry: mid.y + 8, face: 1,
        fireIn: 14, cheer: 0, sad: 0, alarm: 0, spray: 0, noWater: 0, hint: 10, ribbon: null,
        clouds: [0, 1, 2].map(i => ({ x: i * 300 + 60, y: 78 + i * 18, s: 0.8 + i * 0.2 })),
        flies: Array.from({ length: 12 }, () => ({ x: rnd(W), y: rnd(150, 470), ph: rnd(TAU) })),
        drops: Array.from({ length: 70 }, () => ({ x: rnd(W), y: rnd(500), v: rnd(420, 620) }))
      };
    },

    update(s, dt, g) {
      s.clock += dt;
      const total = DAYS * DAY;
      s.day = Math.min(DAYS, Math.floor(s.clock / DAY) + 1);
      const prevPhase = s.phase;
      s.phase = (s.clock % DAY) / DAY;
      if (s.phase < prevPhase && s.clock < total) {
        s.ribbon = { text: FACTS[(s.day + 1) % FACTS.length], t: 6 };
        g.fx.float(W / 2, 190, `¡Día ${s.day}!`, '#fff3b0', 40); g.sound.play('great');
      }
      const rain = rainAt(s.phase), night = nightAt(s.phase);
      for (const k of ['cheer', 'sad', 'alarm', 'spray', 'noWater', 'hint']) s[k] = Math.max(0, s[k] - dt);
      if (s.ribbon) { s.ribbon.t -= dt; if (s.ribbon.t <= 0) s.ribbon = null; }
      s.water = Math.min(MAX_WATER, s.water + dt * (rain > 0 ? 1 / 1.1 : 1 / 3));
      for (const c of s.clouds) c.x = (c.x + dt * (8 + c.s * 6) + 120) % (W + 240) - 120;
      for (const f of s.flies) { f.x += Math.sin(g.t * 0.8 + f.ph) * 14 * dt; f.y += Math.cos(g.t * 0.6 + f.ph * 2) * 12 * dt; }
      for (const d of s.drops) { d.y += d.v * dt; d.x -= 80 * dt; if (d.y > 500) { d.y = -20; d.x = rnd(W + 80); } }

      const growRate = rain > 0 ? 1.5 : night > 0.5 ? 0.5 : 1;
      let fires = 0;
      for (const p of s.plots) {
        p.pulse = Math.max(0, p.pulse - dt);
        p.born += dt;
        if (p.st === 'seed' || p.st === 'sapling') {
          p.grow += dt / (p.st === 'seed' ? 8 : 11) * growRate;
          if (p.grow >= 1) {
            p.grow = 0; p.pulse = 0.6;
            if (p.st === 'seed') { p.st = 'sapling'; g.sound.play('click'); }
            else {
              p.st = 'tree'; p.born = 0; s.score += 20; s.cheer = 1;
              g.fx.burst(p.x, p.y - 30, { colors: ['#7bd88f', '#ffd23f', '#ffffff'], count: 14 });
              say(g, p.x, p.y - 56, '¡Árbol! +20', '#d6ffd0', 24); g.sound.play('good');
            }
          }
        }
        if (p.st === 'ash') { p.ash -= dt; if (p.ash <= 0) { p.st = 'empty'; } }
        if (p.fire > 0) {
          fires++;
          p.fireT += dt * (rain > 0 && p.fire < 3 ? 0.3 : 1);
          if (p.fire === 1 && rain > 0) { p.rainT += dt; if (p.rainT > 2.4) { p.fire = 0; s.score += 5; say(g, p.x, p.y - 30, '¡La lluvia ayuda!', '#bfeaff', 20); g.fx.burst(p.x, p.y - 30, { colors: ['#e8eef5', '#fff'], count: 8, gravity: -40 }); continue; } }
          if (p.fireT >= STAGE_TIME[p.fire]) {
            p.fireT = 0;
            if (p.fire < 3) { p.fire++; p.peak = p.fire; s.alarm = 0.8; g.sound.play('tick'); }
            else { burn(s, g, p); continue; }
          }
          if (p.fire === 3) {
            p.spreadT += dt;
            if (p.spreadT > 5) {
              p.spreadT = 0;
              const nb = neighbors(s, p).filter(q => (q.st === 'tree' || q.st === 'sapling') && !q.fire);
              if (nb.length) ignite(s, g, K.pick(nb), true);
            }
          }
        }
      }
      s.fireIn -= dt;
      const heat = s.phase > 0.04 && s.phase < 0.66;
      if (s.fireIn <= 0 && heat && fires < 1 + s.day) {
        const cand = s.plots.filter(p => p.st === 'tree' && !p.fire && p.born > 4);
        if (cand.length) {
          ignite(s, g, K.pick(cand), false);
          s.fireIn = [0, rnd(8, 12), rnd(6, 9), rnd(5, 7)][s.day];
        } else s.fireIn = 2;
      }

      const trees = countTrees(s);
      const ts = s.plots.find(p => p.c === s.cur.c && p.r === s.cur.r);
      const tx = ts.x + (s.face < 0 ? -38 : 38), ty = ts.y + 8;
      s.rx += (tx - s.rx) * Math.min(1, dt * 9); s.ry += (ty - s.ry) * Math.min(1, dt * 9);
      if (s.hearts <= 0) end(s, g, false, 'fires');
      else if (trees >= GOAL) end(s, g, true);
      else if (s.clock >= total) { s.clock = total; end(s, g, false, 'time'); }
    },

    onKey(e, s, g) {
      const c = s.cur;
      const mv = (dc, dr) => { c.c = clamp(c.c + dc, 0, COLS - 1); c.r = clamp(c.r + dr, 0, ROWS - 1); if (dc) s.face = dc; g.sound.play('tick'); };
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') mv(-1, 0);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') mv(1, 0);
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') mv(0, -1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') mv(0, 1);
      else if (e.code === 'Space' || e.code === 'Enter') act(s, g, s.plots.find(p => p.c === c.c && p.r === c.r));
    },
    onPointer(type, x, y, s, g) {
      const p = plotAt(s, x, y);
      if (!p) return;
      if (type === 'move' && (p.c !== s.cur.c || p.r !== s.cur.r)) { if (p.c !== s.cur.c) s.face = p.c > s.cur.c ? 1 : -1; setTarget(s, p); }
      if (type === 'down') { if (p.c !== s.cur.c) s.face = p.c > s.cur.c ? 1 : -1; act(s, g, p); }
    },

    render(ctx, s, g) {
      const t = g.t, p = s.phase, night = nightAt(p), rain = rainAt(p);
      const [top, bot] = skyAt(p);
      const sg = ctx.createLinearGradient(0, 0, 0, 200); sg.addColorStop(0, rgb(top)); sg.addColorStop(1, rgb(bot));
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, 500);
      if (night > 0) {
        const rs = A.seeded(9);
        for (let i = 0; i < 26; i++) { const x = rs() * W, y = 56 + rs() * 90, a = night * (0.4 + 0.5 * Math.sin(t * 2 + i)); ctx.fillStyle = `rgba(255,255,255,${clamp(a, 0, 1)})`; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill(); }
      }
      if (p < 0.7) { const k = p / 0.7; A.sun(ctx, K.lerp(70, 730, k), 150 - Math.sin(k * Math.PI) * 62, 22, t); }
      if (p > 0.64) { const k = (p - 0.64) / 0.36; ctx.save(); ctx.globalAlpha = clamp(night * 1.4, 0, 1); A.moon(ctx, K.lerp(80, 720, k), 150 - Math.sin(k * Math.PI) * 58, 24); ctx.restore(); }
      for (const c of s.clouds) A.cloud(ctx, c.x, c.y, c.s, 0.9 - night * 0.55 - rain * 0.2);
      ctx.fillStyle = rgb(mixRGB([112, 190, 120], [30, 70, 70], night));
      ctx.beginPath(); ctx.moveTo(0, 170); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 150 - Math.sin(x / 90) * 14 - Math.cos(x / 47) * 5); ctx.lineTo(W, 200); ctx.lineTo(0, 200); ctx.fill();
      const gg = ctx.createLinearGradient(0, 150, 0, 500);
      gg.addColorStop(0, rgb(mixRGB([124, 207, 90], [40, 100, 70], night))); gg.addColorStop(1, rgb(mixRGB([70, 160, 70], [25, 75, 55], night)));
      ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, 168); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 160 - Math.sin(x / 70 + 1) * 6); ctx.lineTo(W, 500); ctx.lineTo(0, 500); ctx.fill();

      const cur = s.plots.find(q => q.c === s.cur.c && q.r === s.cur.r);
      for (const pl of s.plots) {
        ctx.fillStyle = 'rgba(94,60,32,.55)'; ctx.beginPath(); ctx.ellipse(pl.x, pl.y + 32, 46, 20, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(138,90,53,.8)'; ctx.beginPath(); ctx.ellipse(pl.x, pl.y + 29, 38, 14, 0, 0, TAU); ctx.fill();
        if (pl.st === 'empty') {
          ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 3 + pl.x) * 0.1; A.emoji(ctx, '🌱', pl.x, pl.y + 22, 30, { shadow: false }); ctx.restore();
        }
        drawPlant(ctx, pl, t);
        drawFire(ctx, pl, t, night);
        if (pl === cur) {
          ctx.save(); ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 4; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 20;
          K.rr(ctx, pl.x - 46, pl.y - 44, 92, 90, 20); ctx.stroke(); ctx.restore();
        }
      }
      drawRanger(ctx, s, t, g);

      if (night > 0) {
        ctx.fillStyle = `rgba(10,18,60,${night * 0.38})`; ctx.fillRect(0, 0, W, 500);
        for (const f of s.flies) { const a = night * (0.5 + 0.5 * Math.sin(t * 4 + f.ph)); const gl = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9); gl.addColorStop(0, `rgba(255,248,150,${a})`); gl.addColorStop(1, 'rgba(255,248,150,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(f.x, f.y, 9, 0, TAU); ctx.fill(); }
      }
      if (rain > 0) {
        ctx.fillStyle = `rgba(70,90,130,${rain * 0.16})`; ctx.fillRect(0, 0, W, 500);
        ctx.strokeStyle = `rgba(200,230,255,${rain * 0.7})`; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
        for (const d of s.drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 5, d.y + 14); }
        ctx.stroke();
      }

      K.rr(ctx, 14, 60, 200, 36, 18); ctx.fillStyle = 'rgba(20,30,70,.55)'; ctx.fill();
      A.emoji(ctx, '💧', 36, 79, 22, { shadow: false });
      for (let i = 0; i < MAX_WATER; i++) {
        const fill = clamp(s.water - i, 0, 1), bx = 58 + i * 30;
        K.rr(ctx, bx, 68, 24, 22, 8); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
        if (fill > 0) { K.rr(ctx, bx, 68 + 22 * (1 - fill), 24, 22 * fill, 8); ctx.fillStyle = '#4dc3ff'; ctx.fill(); }
        if (s.noWater > 0) { K.rr(ctx, bx, 68, 24, 22, 8); ctx.strokeStyle = '#ff8c8c'; ctx.lineWidth = 3; ctx.stroke(); }
      }
      const n = countTrees(s);
      K.rr(ctx, 556, 60, 230, 36, 18); ctx.fillStyle = 'rgba(20,30,70,.55)'; ctx.fill();
      K.text(ctx, `🌳 Árboles: ${n} / ${GOAL}`, 671, 79, { size: 20, color: '#d6ffd0', weight: 700 });
      K.rr(ctx, 566, 92, 210, 5, 3); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      K.rr(ctx, 566, 92, Math.max(5, 210 * clamp(n / GOAL, 0, 1)), 5, 3); ctx.fillStyle = '#7bd88f'; ctx.fill();
      if (p > 0.62 && p < 0.74) K.text(ctx, '🌧️ ¡Llueve! El agua se rellena', W / 2, 79, { size: 20, color: '#fff', stroke: 'rgba(30,60,110,.8)', strokeW: 5, weight: 700 });
      else if (s.hint > 0 && g.state === 'playing') {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.panel(ctx, 226, 60, 322, 36, { fill: 'rgba(255,255,255,.93)', radius: 18, shadow: false });
        K.text(ctx, 'Toca un hueco para plantar 🌱', W / 2 - 1, 79, { size: 20, color: '#2f6b3a', weight: 700 });
        ctx.restore();
      }
      if (s.ribbon) {
        ctx.save(); ctx.globalAlpha = clamp(Math.min(s.ribbon.t, 6 - s.ribbon.t + 0.2), 0, 1) * 0.95;
        K.panel(ctx, 120, 104, 560, 58, { fill: 'rgba(255,255,255,.95)', radius: 18, shadow: false });
        K.paragraph(ctx, s.ribbon.text, W / 2, 124, 520, { size: 20, color: '#2f6b3a', lineHeight: 24 });
        ctx.restore();
      }
      g.ui.hud({ score: s.score, level: `Día ${s.day}/${DAYS}`, time: DAYS * DAY - s.clock, lives: s.hearts, maxLives: MAX_HEARTS, best: g.bestValue || undefined });
    }
  });
};
