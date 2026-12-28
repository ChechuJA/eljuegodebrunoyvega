// Rana de números · reto de cálculo para 6–10 años. La rana salta al nenúfar con el resultado correcto.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TOTAL = 15, LIVES = 3, R = 30, FEET = 1.67 * R;
  const REST = { x: 400, y: 432 };
  const POS3 = [[165, 284], [400, 258], [635, 284]];
  const POS4 = [[110, 288], [282, 256], [518, 256], [690, 288]];
  const PAD = { rx: 56, ry: 28, hitX: 72, hitY: 46 };
  const JUMP_T = 0.6, BACK_T = 0.75, SLIDE_T = 0.8;
  const PRAISE = ['¡Bien saltado!', '¡Croac! ¡Genial!', '¡Qué salto!', '¡Plas! ¡Perfecto!'];
  const WATER_BLUE = ['#a5f3fc', '#74c0fc', '#ffffff'];
  let pond = null;

  function textW(ctx, str, size) {
    ctx.save(); ctx.font = `800 ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }

  // ---------- preguntas ----------
  function makeQuestion(n, prevAns) {
    for (let tries = 0; tries < 30; tries++) {
      const q = buildQuestion(n);
      if (q.ans !== prevAns) return q;
    }
    return buildQuestion(n);
  }
  function buildQuestion(n) {
    if (n < 5) {
      if (Math.random() < 0.55) { const a = K.rint(1, 9), b = K.rint(1, 10 - a); return { text: `${a} + ${b}`, ans: a + b, a, b, op: '+' }; }
      const a = K.rint(3, 10), b = K.rint(1, a - 1);
      return { text: `${a} − ${b}`, ans: a - b, a, b, op: '−' };
    }
    if (n < 10) {
      if (Math.random() < 0.55) { const a = K.rint(4, 15), b = K.rint(3, 20 - a); return { text: `${a} + ${b}`, ans: a + b, a, b, op: '+' }; }
      const a = K.rint(10, 20), b = K.rint(2, a - 3);
      return { text: `${a} − ${b}`, ans: a - b, a, b, op: '−' };
    }
    const r = Math.random();
    if (r < 0.65) {
      const f = K.pick([2, 5, 10]), m = K.rint(2, f === 10 ? 9 : 10);
      return Math.random() < 0.5 ? { text: `${f} × ${m}`, ans: f * m, a: f, b: m, op: '×' } : { text: `${m} × ${f}`, ans: f * m, a: m, b: f, op: '×' };
    }
    if (r < 0.83) { const a = K.rint(8, 20), b = K.rint(4, 30 - a); return { text: `${a} + ${b}`, ans: a + b, a, b, op: '+' }; }
    const a = K.rint(14, 30), b = K.rint(3, a - 5);
    return { text: `${a} − ${b}`, ans: a - b, a, b, op: '−' };
  }

  function makeNumbers(q, count) {
    const pool = new Set(), ans = q.ans;
    const confusions = (q.op === '×' ? [q.a + q.b] : [q.op === '+' ? Math.abs(q.a - q.b) : q.a + q.b, q.a * q.b]).filter(v => v > 0 && v <= (q.op === '×' ? 100 : 32) && v !== ans);
    const near = [ans - 1, ans + 1, ans - 2, ans + 2, ans - 3, ans + 3];
    if (q.op === '×') near.push(ans - q.a, ans + q.a, ans - q.b, ans + q.b, ans + 10, ans - 10);
    else if (q.ans > 10) near.push(ans + 10, ans - 10);
    const picks = [];
    if (confusions.length && Math.random() < 0.6) picks.push(K.pick(confusions));
    K.shuffle(near).forEach(v => picks.push(v));
    K.shuffle(confusions).forEach(v => picks.push(v));
    for (const v of picks) { if (pool.size >= count - 1) break; if (v >= 0 && v <= 100 && v !== ans) pool.add(v); }
    for (let v = 1; pool.size < count - 1; v++) if (v !== ans) pool.add(v);
    return K.shuffle([ans, ...pool]);
  }

  function spawnPads(s) {
    const pos = s.n < 6 ? POS3 : POS4;
    const nums = makeNumbers(s.q, pos.length);
    s.pads = pos.map((p, i) => ({ x: p[0], y: p[1], num: nums[i], state: 'idle', age: -i * 0.09, ph: K.rnd(6.3), sink: 0, alpha: 1 }));
    s.sel = -1; s.phase = 'ask'; s.pt = 0;
  }

  // ---------- dibujo ----------
  function buildPond() {
    const c = document.createElement('canvas'); c.width = K.W * 2; c.height = K.H * 2;
    const p = c.getContext('2d'); p.scale(2, 2);
    const top = 138;
    const water = p.createLinearGradient(0, top, 0, K.H);
    water.addColorStop(0, '#62d4cf'); water.addColorStop(0.45, '#2fa8bf'); water.addColorStop(1, '#17728f');
    p.beginPath(); p.moveTo(0, K.H);
    for (let x = 0; x <= K.W; x += 20) p.lineTo(x, top + Math.sin(x * 0.018) * 6 + Math.sin(x * 0.05) * 3);
    p.lineTo(K.W, K.H); p.closePath();
    p.fillStyle = water; p.fill();
    p.save(); p.clip();
    const rnd = A.seeded ? A.seeded(7) : Math.random;
    for (let i = 0; i < 16; i++) {
      p.fillStyle = i % 3 === 0 ? 'rgba(10,70,110,.12)' : 'rgba(255,255,255,.08)';
      p.beginPath(); p.ellipse(rnd() * K.W, top + 20 + rnd() * (K.H - top), 40 + rnd() * 90, 8 + rnd() * 18, rnd() * 0.4 - 0.2, 0, K.TAU); p.fill();
    }
    p.restore();
    p.beginPath();
    for (let x = 0; x <= K.W; x += 20) { const y = top + Math.sin(x * 0.018) * 6 + Math.sin(x * 0.05) * 3; if (x === 0) p.moveTo(x, y); else p.lineTo(x, y); }
    p.strokeStyle = '#3f9d58'; p.lineWidth = 7; p.lineJoin = 'round'; p.stroke();
    p.strokeStyle = 'rgba(255,255,255,.35)'; p.lineWidth = 2; p.translate(0, 6); p.stroke(); p.translate(0, -6);
    [[34, 205], [770, 214]].forEach(([x, y], i) => { lilyPad(p, x, y, { rx: 34, ry: 17, k: 1 }); lotus(p, x + (i ? -4 : 4), y - 6, 15, i ? '#ff9ecb' : '#ffb3d1'); });
    [[18, 168], [48, 162], [775, 166], [748, 160]].forEach(([x, y], i) => reed(p, x, y, 62 + (i % 2) * 12));
    return c;
  }

  function reed(p, x, y, h) {
    p.save();
    p.strokeStyle = '#2f9e44'; p.lineWidth = 5; p.lineCap = 'round';
    p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + 4, y - h * 0.5, x + 2, y - h); p.stroke();
    p.fillStyle = '#7b4a2a'; p.beginPath(); p.ellipse(x + 2, y - h - 8, 6, 17, 0.05, 0, K.TAU); p.fill();
    p.fillStyle = 'rgba(255,255,255,.3)'; p.beginPath(); p.ellipse(x, y - h - 12, 2, 8, 0.05, 0, K.TAU); p.fill();
    p.strokeStyle = '#37b24d'; p.lineWidth = 4; p.beginPath(); p.moveTo(x - 10, y); p.quadraticCurveTo(x - 14, y - 30, x - 22, y - 52); p.stroke();
    p.restore();
  }

  function lotus(p, x, y, r, color) {
    p.save(); p.translate(x, y);
    for (let i = -2; i <= 2; i++) {
      p.save(); p.rotate(i * 0.42); p.fillStyle = i % 2 ? K.shade(color, 0.15) : color;
      p.beginPath(); p.ellipse(0, -r * 0.7, r * 0.34, r * 0.8, 0, 0, K.TAU); p.fill();
      p.strokeStyle = 'rgba(190,60,110,.35)'; p.lineWidth = 1.2; p.stroke(); p.restore();
    }
    p.fillStyle = '#ffd43b'; p.beginPath(); p.arc(0, -r * 0.1, r * 0.22, 0, K.TAU); p.fill();
    p.restore();
  }

  function lilyPad(ctx, x, y, o = {}) {
    const rx = o.rx || PAD.rx, ry = o.ry || PAD.ry, k = o.k === undefined ? 1 : o.k, alpha = o.alpha === undefined ? 1 : o.alpha, sink = o.sink || 0;
    if (k <= 0.01 || alpha <= 0.01) return;
    const cols = o.state === 'good' ? ['#d8f5a2', '#69db7c', '#2f9e44'] : o.state === 'bad' ? ['#ffe3e3', '#ff8787', '#c92a2a'] : ['#b8ee78', '#51cf66', '#2b9348'];
    ctx.save();
    ctx.globalAlpha = alpha; ctx.translate(x, y + sink * 16); const sc = k * (1 - sink * 0.18); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(6,60,90,.28)'; ctx.beginPath(); ctx.ellipse(4, 9, rx * 1.04, ry * 1.04, 0, 0, K.TAU); ctx.fill();
    const a0 = 0.16 * Math.PI, a1 = a0 + K.TAU - 0.36;
    ctx.save(); ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(-rx * 0.25, -rx * 0.3, 4, 0, 0, rx * 1.05);
    gr.addColorStop(0, cols[0]); gr.addColorStop(0.55, cols[1]); gr.addColorStop(1, cols[2]);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rx, a0, a1); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.ellipse(0, 0, rx, ry, 0, a0, a1); ctx.closePath();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(25,100,50,.8)'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,100,45,.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const a = a0 + 0.35 + i * ((a1 - a0 - 0.6) / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.86); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-rx * 0.3, -ry * 0.42, rx * 0.38, ry * 0.16, -0.1, 0, K.TAU); ctx.fill();
    if (o.selected) {
      const pulse = (Math.sin((o.t || 0) * 7) + 1) / 2;
      ctx.lineWidth = 5; ctx.strokeStyle = '#ffd43b'; ctx.shadowColor = 'rgba(255,212,59,.9)'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.ellipse(0, 0, rx + 8 + pulse * 3, ry + 6 + pulse * 2, 0, 0, K.TAU); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    if (o.label !== undefined && o.label !== null) K.text(ctx, String(o.label), 0, -2, { size: 38, weight: 800, color: '#fff', stroke: '#1b5e20', strokeW: 6 });
    ctx.restore();
  }

  function dragonfly(ctx, x, y, dir, t, color) {
    const flap = 0.4 + 0.6 * Math.abs(Math.sin(t * 26));
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(Math.sin(t * 3) * 0.06);
    ctx.fillStyle = 'rgba(0,50,80,.14)'; ctx.beginPath(); ctx.ellipse(-2, 30, 18, 4, 0, 0, K.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(225,248,255,.68)'; ctx.strokeStyle = 'rgba(110,170,205,.9)'; ctx.lineWidth = 1.2;
    [[5, -1], [5, 1], [-4, -1], [-4, 1]].forEach(([wx, sd], i) => {
      ctx.beginPath(); ctx.ellipse(wx, sd * 8 * flap, 5.5, 14 * flap, sd * (i < 2 ? -0.35 : 0.35), 0, K.TAU); ctx.fill(); ctx.stroke();
    });
    ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-18 + i * 5, -2.4); ctx.lineTo(-18 + i * 5, 2.4); ctx.stroke(); }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(13, 0, 5.2, 0, K.TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(15, -2.6, 2.4, 0, K.TAU); ctx.arc(15, 2.6, 2.4, 0, K.TAU); ctx.fill();
    ctx.fillStyle = '#22314f'; ctx.beginPath(); ctx.arc(15.6, -2.6, 1.1, 0, K.TAU); ctx.arc(15.6, 2.6, 1.1, 0, K.TAU); ctx.fill();
    ctx.restore();
  }

  function drawWaterFx(ctx, t) {
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 137 + t * (9 + (i % 3) * 5)) % 900) - 50, y = 168 + (i * 61) % 300;
      ctx.strokeStyle = `rgba(255,255,255,${0.16 + 0.1 * Math.sin(t * 1.4 + i)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 15 + (i % 3) * 5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = (i * 211 + 60) % 760 + 20, y = 175 + (i * 97) % 300, a = Math.max(0, Math.sin(t * 2.2 + i * 1.9));
      if (a < 0.1) continue;
      ctx.fillStyle = `rgba(255,255,255,${a * 0.85})`;
      ctx.beginPath(); ctx.moveTo(x, y - 6 * a); ctx.lineTo(x + 2, y - 2); ctx.lineTo(x + 6 * a, y); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x, y + 6 * a); ctx.lineTo(x - 2, y + 2); ctx.lineTo(x - 6 * a, y); ctx.lineTo(x - 2, y - 2); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawFrog(ctx, x, feetY, o) {
    const sx = o.sx || 1, sy = o.sy || 1;
    ctx.save();
    if (o.clipY !== undefined) { ctx.beginPath(); ctx.rect(0, 0, K.W, o.clipY); ctx.clip(); }
    else { ctx.fillStyle = 'rgba(0,50,40,.2)'; ctx.beginPath(); ctx.ellipse(x, feetY + 1, 28 * sx, 7, 0, 0, K.TAU); ctx.fill(); }
    ctx.translate(x, feetY); ctx.scale(sx, sy);
    A.mascot(ctx, 'rana', 0, -FEET, R, { mood: o.mood, t: o.t, look: o.look, wave: o.mood === 'cheer' });
    ctx.restore();
  }

  function drawSign(ctx, s, t) {
    const str = s.phase === 'celebrate' || s.phase === 'slide' ? `${s.q.text} = ${s.q.ans}` : `${s.q.text} = ?`;
    const w = Math.max(230, textW(ctx, str, 46) + 84), x = (K.W - w) / 2, y = 60, h = 62;
    const pop = s.signPop < 1 ? K.easeOutBack(s.signPop) : 1;
    ctx.save(); ctx.translate(K.W / 2, y + h / 2); ctx.scale(0.88 + 0.12 * pop, 0.88 + 0.12 * pop); ctx.translate(-K.W / 2, -(y + h / 2));
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [x + 26, x + w - 26].forEach(px => { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y - 8); ctx.stroke(); });
    K.panel(ctx, x, y, w, h, { radius: 18, fill: '#b9824a', stroke: '#8a5a2b', lineWidth: 3 });
    K.panel(ctx, x + 6, y + 6, w - 12, h - 12, { radius: 13, fill: s.phase === 'celebrate' || s.phase === 'slide' ? '#e3fbd5' : '#fff3d6', stroke: null, shadow: false });
    [x + 16, x + w - 16].forEach(px => { ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(px, y + h / 2, 3, 0, K.TAU); ctx.fill(); });
    K.text(ctx, str, K.W / 2, y + h / 2 + 2, { size: 44, weight: 800, color: s.phase === 'celebrate' || s.phase === 'slide' ? '#2b8a3e' : '#5a3a1a' });
    ctx.restore();
  }

  function framePose(s, g) {
    const t = g.t, idle = Math.sin(t * 3) * 0.02;
    const rest = { x: s.rest.x, y: s.rest.y + 2 };
    if (s.phase === 'jump') {
      const u = K.clamp(s.pt / JUMP_T, 0, 1), a = s.from, b = s.target, arc = 100 * 4 * u * (1 - u), st = Math.sin(Math.PI * u);
      return { x: K.lerp(a.x, b.x, u), y: K.lerp(a.y, b.y, u) - arc, sx: 1 - 0.09 * st, sy: 1 + 0.14 * st, mood: 'wow', look: K.clamp((b.x - a.x) / 300, -1, 1) };
    }
    if (s.phase === 'swim' || s.phase === 'dead') {
      const u = K.clamp(s.pt / 0.35, 0, 1), bob = Math.sin(s.pt * 6) * 1.6 * (s.phase === 'dead' ? 1 : u);
      return { x: s.sink.x, y: K.lerp(s.sink.y + 2, s.sink.y + 40, K.easeOutCubic(s.phase === 'dead' ? 1 : u)) + bob, sx: 1, sy: 1, mood: 'sad', clipY: s.sink.y + 14, water: 1 };
    }
    if (s.phase === 'back') {
      const u = K.clamp(s.pt / BACK_T, 0, 1), a = { x: s.sink.x, y: s.sink.y + 40 }, arc = 110 * 4 * u * (1 - u), st = Math.sin(Math.PI * u);
      return { x: K.lerp(a.x, rest.x, u), y: K.lerp(a.y, rest.y, u) - arc, sx: 1 - 0.08 * st, sy: 1 + 0.12 * st, mood: u < 0.7 ? 'sad' : 'wow', clipY: u < 0.25 ? s.sink.y + 14 : undefined, water: u < 0.3 ? 1 - u / 0.3 : 0, look: 0 };
    }
    if (s.phase === 'celebrate') return { x: rest.x, y: rest.y, sx: 1, sy: 1, mood: 'cheer' };
    return { x: rest.x, y: rest.y, sx: 1 + idle, sy: 1 - idle, mood: 'happy' };
  }

  // ---------- lógica ----------
  function padAt(s, x, y) {
    let best = -1, bestD = 2;
    s.pads.forEach((p, i) => {
      if (p.state === 'bad' || p.age < 0.25) return;
      const d = ((x - p.x) / PAD.hitX) ** 2 + ((y - p.y) / PAD.hitY) ** 2;
      if (d <= 1 && d < bestD) { best = i; bestD = d; }
    });
    return best;
  }

  function moveSel(s, dir) {
    const ok = s.pads.map((p, i) => (p.state !== 'bad' ? i : -1)).filter(i => i >= 0);
    if (!ok.length) return;
    const at = ok.indexOf(s.sel);
    if (at < 0) s.sel = dir < 0 ? ok[0] : ok[ok.length - 1];
    else s.sel = ok[K.clamp(at + dir, 0, ok.length - 1)];
  }

  function jumpTo(g, s, i) {
    if (g.state !== 'playing' || s.phase !== 'ask' || i < 0) return;
    const pad = s.pads[i];
    if (!pad || pad.state === 'bad' || pad.age < 0.25) return;
    s.sel = i; s.target = { x: pad.x, y: pad.y + 2 }; s.from = { x: s.rest.x, y: s.rest.y + 2 };
    s.jumpPad = i; s.phase = 'jump'; s.pt = 0; s.msg = null;
    g.sound.play('whoosh');
  }

  function land(g, s) {
    const pad = s.pads[s.jumpPad];
    s.ripples.push({ x: pad.x, y: pad.y + 6, age: 0, life: 1.1 });
    s.ripples.push({ x: pad.x, y: pad.y + 6, age: -0.15, life: 1.1 });
    if (pad.num === s.q.ans) {
      pad.state = 'good'; s.correct++;
      s.prevRest = { x: s.rest.x, y: s.rest.y }; s.prevAlpha = 1;
      s.rest = { x: pad.x, y: pad.y };
      s.phase = 'celebrate'; s.pt = 0;
      s.msg = { text: K.pick(PRAISE), age: 0, good: true };
      g.sound.play('great');
      g.fx.burst(pad.x, pad.y - 30, { count: 22, speed: 120, life: 1, size: 9, shape: 's', colors: ['#ffd43b', '#ff8787', '#74c0fc', '#8ce99a'] });
      g.fx.burst(pad.x, pad.y + 8, { count: 10, speed: 80, gravity: 340, life: 0.6, size: 6, shape: 'c', colors: WATER_BLUE });
      return;
    }
    pad.state = 'bad'; s.lives--; s.mistakes++;
    s.phase = 'swim'; s.pt = 0; s.sink = { x: pad.x, y: pad.y };
    s.msg = { text: '¡Splash! Inténtalo otra vez', age: 0, good: false };
    g.sound.play('bad'); g.fx.shake(3, 0.2);
    g.fx.burst(pad.x, pad.y + 8, { count: 26, speed: 140, gravity: 520, life: 0.9, size: 8, shape: 'c', colors: WATER_BLUE });
    s.ripples.push({ x: pad.x, y: pad.y + 12, age: -0.3, life: 1.2 });
  }

  function nextQuestion(s) {
    s.n++;
    s.q = makeQuestion(s.n, s.q.ans);
    s.signPop = 0; s.msg = null;
    spawnPads(s);
  }

  function endGame(g, s, win) {
    if (win) {
      g.finish({
        title: '¡Rana campeona!', subtitle: '¡Has cruzado todo el estanque!',
        stars: Math.max(1, s.lives), score: s.correct, scoreLabel: 'Saltos',
        stats: [['Saltos', `${s.correct}/${TOTAL}`], ['Chapuzones', s.mistakes]]
      });
    } else {
      g.finish({
        win: false, title: '¡Plof! Se ha mojado', subtitle: '¡Casi llegas! Prueba otra vez.',
        stars: s.correct >= 8 ? 1 : 0, score: s.correct, scoreLabel: 'Saltos',
        stats: [['Saltos', `${s.correct}/${TOTAL}`]]
      });
    }
  }

  function update(s, dt, g) {
    s.pt += dt; s.signPop = Math.min(1, s.signPop + dt * 3.2);
    if (s.msg) s.msg.age += dt;
    for (const p of s.pads) {
      p.age += dt;
      if (p.state === 'bad') p.sink = Math.min(1, p.sink + dt * 1.8);
    }
    for (let i = s.ripples.length - 1; i >= 0; i--) { s.ripples[i].age += dt; if (s.ripples[i].age > s.ripples[i].life) s.ripples.splice(i, 1); }
    if (s.phase === 'jump' && s.pt >= JUMP_T) land(g, s);
    else if (s.phase === 'celebrate' && s.pt >= 1.15) {
      if (s.correct >= TOTAL) { s.phase = 'done'; endGame(g, s, true); } else { s.phase = 'slide'; s.pt = 0; s.slideFrom = { x: s.rest.x, y: s.rest.y }; }
    } else if (s.phase === 'slide') {
      const u = K.clamp(s.pt / SLIDE_T, 0, 1), e = u * u * (3 - 2 * u);
      s.rest = { x: K.lerp(s.slideFrom.x, REST.x, e), y: K.lerp(s.slideFrom.y, REST.y, e) };
      s.prevAlpha = 1 - Math.min(1, e * 1.6);
      s.pads.forEach(p => { p.alpha = 1 - e; });
      if (u >= 1) { s.prevRest = null; nextQuestion(s); }
    } else if (s.phase === 'swim' && s.pt >= 1.3) {
      if (s.lives <= 0) { s.phase = 'dead'; s.pt = 0; } else { s.phase = 'back'; s.pt = 0; g.sound.play('whoosh'); }
    } else if (s.phase === 'dead' && s.pt >= 0.9) { s.phase = 'done'; endGame(g, s, false); }
    else if (s.phase === 'back' && s.pt >= BACK_T) {
      s.phase = 'ask'; s.pt = 0; s.rest = { x: REST.x, y: REST.y };
      s.ripples.push({ x: REST.x, y: REST.y + 6, age: 0, life: 1 });
      if (s.sel >= 0 && s.pads[s.sel].state === 'bad') s.sel = -1;
    }
  }

  return K.start({
    id: 'rana-numeros', title: 'Rana de números', typing: false,
    best: { key: 'ranaNumerosHigh', nameKey: 'ranaNumerosHighName' },
    init() {
      const s = { n: 0, correct: 0, lives: LIVES, mistakes: 0, q: null, msg: null, ripples: [], rest: { x: REST.x, y: REST.y }, prevRest: null, prevAlpha: 1, signPop: 0, pt: 0 };
      s.q = makeQuestion(0, -1);
      s.pond = pond || (pond = buildPond());
      spawnPads(s);
      return s;
    },
    update,
    onKey(e, s, g) {
      if (s.phase !== 'ask') return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { moveSel(s, -1); g.sound.play('click'); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { moveSel(s, 1); g.sound.play('click'); }
      else if ((k === 'Enter' || k === ' ') && s.sel >= 0) jumpTo(g, s, s.sel);
    },
    onPointer(type, x, y, s, g) {
      if (s.phase !== 'ask' || type === 'up') return;
      const i = padAt(s, x, y);
      if (type === 'move') { if (i >= 0) s.sel = i; return; }
      if (type === 'down' && i >= 0) jumpTo(g, s, i);
    },
    render(ctx, s, g) {
      const t = g.t;
      A.bg(ctx, 'forest', t);
      ctx.drawImage(s.pond, 0, 0, K.W, K.H);
      drawWaterFx(ctx, t);
      s.ripples.forEach(r => {
        if (r.age < 0) return;
        const u = r.age / r.life;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - u)})`; ctx.lineWidth = 3 * (1 - u) + 1;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, 24 + u * 62, 8 + u * 20, 0, 0, K.TAU); ctx.stroke();
      });
      if (s.prevRest) lilyPad(ctx, s.prevRest.x, s.prevRest.y + Math.sin(t * 1.6) * 1.5, { rx: 58, ry: 29, alpha: s.prevAlpha });
      const rp = s.rest;
      lilyPad(ctx, rp.x, rp.y + Math.sin(t * 1.6) * 1.5, { rx: 58, ry: 29, state: s.phase === 'celebrate' ? 'good' : 'idle' });
      const pose = framePose(s, g);
      s.pads.forEach((p, i) => {
        if (p.state === 'good') return;
        const k = K.easeOutBack(K.clamp(p.age / 0.4, 0, 1)) * (i === s.sel && s.phase === 'ask' ? 1.05 : 1);
        const alpha = p.state === 'bad' ? p.alpha * (1 - p.sink * 0.65) : p.alpha;
        lilyPad(ctx, p.x, p.y + Math.sin(t * 1.6 + p.ph) * 2.5, { k, state: p.state, alpha, sink: p.sink, selected: i === s.sel && s.phase === 'ask', t, label: p.state === 'bad' && p.sink > 0.5 ? null : p.num });
        if (p.age > 0.3) {
          ctx.strokeStyle = `rgba(255,255,255,${0.18 + 0.1 * Math.sin(t * 2 + p.ph)})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 66 + 4 * Math.sin(t * 2 + p.ph), 31, 0, 0, K.TAU); ctx.stroke();
        }
      });
      drawFrog(ctx, pose.x, pose.y, { sx: pose.sx, sy: pose.sy, mood: pose.mood, t, look: pose.look, clipY: pose.clipY });
      if (pose.water) {
        const wy = s.sink.y + 14;
        ctx.save(); ctx.globalAlpha = pose.water;
        ctx.fillStyle = 'rgba(58,170,200,.8)'; ctx.beginPath(); ctx.ellipse(pose.x, wy, 46, 11, 0, 0, K.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(pose.x, wy, 46 + Math.sin(t * 9) * 2, 11, 0, 0, K.TAU); ctx.stroke();
        for (let i = 0; i < 4; i++) { const by = wy - 4 - ((t * 40 + i * 14) % 36); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(pose.x - 30 + i * 20, by, 3 + (i % 2), 0, K.TAU); ctx.fill(); }
        ctx.restore();
      }
      [0, 1].forEach(i => {
        const ph = t * 0.42 + i * 2.6;
        dragonfly(ctx, 400 + (i ? 270 : 300) * Math.sin(ph), 172 + 26 * Math.sin(t * 0.9 + i * 2), Math.cos(ph) >= 0 ? 1 : -1, t + i, i ? '#ff6b9a' : '#339af0');
      });
      drawSign(ctx, s, t);
      if (s.msg) {
        const u = K.clamp(s.msg.age / 0.3, 0, 1), a = K.clamp(2.4 - s.msg.age, 0, 1);
        if (a > 0) K.text(ctx, s.msg.text, K.W / 2, 150 - 4 * (1 - K.easeOutBack(u)), { size: 28, weight: 800, color: s.msg.good ? '#fff' : '#ffe3e3', stroke: s.msg.good ? '#1b7f4a' : '#a61e4d', strokeW: 7, alpha: a });
      }
      if (s.phase === 'ask' && s.n < 4) K.text(ctx, '← → elige un nenúfar · Espacio salta · o toca uno', K.W / 2, 486, { size: 20, weight: 700, color: '#fff', stroke: '#0b5a73', strokeW: 6 });
      g.ui.hud({ score: s.correct, level: `Salto ${Math.min(s.n + 1, TOTAL)}/${TOTAL}`, lives: s.lives, maxLives: LIVES, best: g.bestValue || undefined });
    }
  });
};
