// Rompe ladrillos · rebota la bola con la pala simpática y rompe ladrillos de colores.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const W = K.W, H = K.H, TAU = K.TAU;
  const L = 16, R = 784, T = 62;
  const COLS = 12, BW = 56, BH = 24, GAP = 4;
  const X0 = (W - (COLS * (BW + GAP) - GAP)) / 2, Y0 = 84;
  const PAD_Y = 438, PAD_H = 26, PAD_W = 112, PAD_BIG = 180, PAD_SPEED = 640;
  const BALL_R = 9, LOST_Y = 494, MAX_BALLS = 6;

  const PAL = { r: '#ff5d73', o: '#ff9f1c', y: '#ffd23f', g: '#3ddc84', b: '#4da8ff', p: '#a66cff', k: '#ff8fd0', w: '#f4f7ff', c: '#2ec4b6' };
  const LEVELS = [
    { name: 'Arcoíris', sky: ['#3b2a8f', '#8a3fb5'], rows: [
      '.rrrrrrrrrr.', '.oooooooooo.', '.yyyyyyyyyy.', '.gggggggggg.', '.bbbbbbbbbb.'] },
    { name: 'Corazón', sky: ['#5b1d6b', '#d1457f'], rows: [
      '..kkk..kkk..', '.kkkkkkkkkk.', '.kkkkkkkkkk.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....'] },
    { name: 'Casita', sky: ['#1f4a8f', '#4aa3d8'], rows: [
      '.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.', '..yyyyyyyy..', '..ybbyyooy..', '..ybbyyooy..', '..yyyyyooy..'] },
    { name: 'Carita sonriente', sky: ['#2b2f8f', '#7a5fd0'], rows: [
      '...yyyyyy...', '..yyyyyyyy..', '.yyyxyyxyyy.', '.yyyxyyxyyy.', '.yyyyyyyyyy.', '.yyryyyyryy.', '.yyyrrrryyy.', '..yyyyyyyy..', '...yyyyyy...'] },
    { name: 'Cohete', sky: ['#243a9f', '#6a4bc9'], rows: [
      '.y...rr...y.', '....rrrr....', '....wwww....', '....wxxw....', '....wxxw....', '....wwww....', '...rwwwwr...', '..rr.oo.rr..', '.y...oo...y.'] },
    { name: 'Pez', sky: ['#0b5ea8', '#2fb7e8'], rows: [
      '....cccc....', '..cbbbbbbc.o', '.cbbbbbbbboo', 'cbbxbbbbbbbo', '.cbbbbbbbboo', '..cbbbbbbc.o', '....cccc....'] }
  ];

  const POWER = {
    big: { label: '¡Pala grande!', color: '#2ec4b6', secs: 12 },
    slow: { label: '¡Bola lenta!', color: '#4da8ff', secs: 10 },
    multi: { label: '¡Multibola!', color: '#ff8fd0', secs: 0 },
    magnet: { label: '¡Imán!', color: '#a66cff', secs: 12 },
    heart: { label: '¡Una vida más!', color: '#ff5d73', secs: 0 }
  };
  const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const clamp = K.clamp;

  const bokeh = Array.from({ length: 22 }, (_, i) => ({ x: K.rnd(W), y: K.rnd(H), r: K.rnd(8, 34), v: K.rnd(4, 14), a: K.rnd(0.05, 0.14), ph: i }));

  function buildLevel(s, idx) {
    const def = LEVELS[idx % LEVELS.length];
    s.bricks = [];
    def.rows.forEach((row, r) => {
      for (let c = 0; c < COLS; c++) {
        const ch = row[c];
        if (!ch || ch === '.') continue;
        const hard = ch === 'x';
        s.bricks.push({ c, r, x: X0 + c * (BW + GAP), y: Y0 + r * (BH + GAP), w: BW, h: BH, hard, hp: hard ? 2 : 1,
          color: hard ? '#c5cde0' : PAL[ch], alive: true, flash: 0, born: s.t + (c + r) * 0.035 });
      }
    });
    s.left = s.bricks.length;
    s.levelName = def.name;
  }

  function newBall(s, stuck) {
    return { x: s.px, y: PAD_Y - BALL_R, dx: 0, dy: -1, stuck: !!stuck, off: 0, stuckT: 0, trail: [] };
  }

  function baseSpeed(s) { return 330 + s.level * 24 + Math.min(40, s.broken * 0.45); }

  function startLevel(s, g, idx) {
    s.level = idx;
    buildLevel(s, idx);
    s.balls = [newBall(s, true)];
    s.caps = [];
    s.eff = { big: 0, slow: 0, magnet: 0 };
    s.phase = 'play';
    s.banner = { text: `Nivel ${idx + 1} · ${s.levelName}`, age: 0 };
    s.combo = 0;
    s.sinceDrop = 0;
    g.say(`Nivel ${idx + 1}, ${s.levelName}.`);
  }

  function setMood(s, mood, secs) { s.mood = mood; s.moodT = secs; }

  function launch(s, g, b) {
    if (!b.stuck) return;
    b.stuck = false; b.stuckT = 0;
    const rel = clamp(b.off / (s.pw / 2), -1, 1);
    const ang = Math.abs(rel) < 0.08 ? K.rnd(-0.3, 0.3) : rel * 0.9;
    b.dx = Math.sin(ang); b.dy = -Math.cos(ang);
    g.sound.play('whoosh');
  }
  function launchAll(s, g) { s.balls.forEach(b => launch(s, g, b)); }

  function dropPower(s, br) {
    s.sinceDrop++;
    if (Math.random() > 0.12 + s.sinceDrop * 0.035) return;
    s.sinceDrop = 0;
    const pool = ['big', 'slow', 'multi', 'magnet', 'big', 'multi', 'slow', 'magnet'];
    if (s.lives < 5 && Math.random() < 0.12) pool.push('heart', 'heart');
    s.caps.push({ type: K.pick(pool), x: br.x + br.w / 2, y: br.y + br.h / 2, vy: 90, ph: K.rnd(6) });
  }

  function breakBrick(s, g, br) {
    br.hp--;
    if (br.hp > 0) { br.flash = 0.25; g.sound.play('tick'); g.fx.burst(br.x + br.w / 2, br.y + br.h / 2, { colors: ['#fff', '#c5cde0'], count: 5, speed: 60, size: 5 }); return; }
    br.alive = false; s.left--; s.broken++; s.combo++;
    const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    const base = br.hard ? 20 : 10;
    const bonus = s.combo >= 3 ? Math.min(s.combo, 12) : 0;
    s.score += base + bonus;
    g.fx.burst(cx, cy, { colors: [br.color, K.shade(br.color, 0.5), '#ffffff', K.shade(br.color, -0.2)], count: 14, speed: 100, size: 9, life: 0.8 });
    if (s.combo >= 4 && s.combo % 2 === 0) g.fx.float(cx, cy - 6, `¡x${s.combo}!`, '#ffe066', 26);
    g.sound.noteFreq(NOTES[Math.min(s.combo - 1, NOTES.length - 1)], 0.12);
    dropPower(s, br);
    if (s.mood !== 'sad') setMood(s, s.combo >= 5 ? 'cheer' : 'happy', 0.6);
  }

  function collideBricks(s, g, b) {
    for (const br of s.bricks) {
      if (!br.alive) continue;
      const cx = clamp(b.x, br.x, br.x + br.w), cy = clamp(b.y, br.y, br.y + br.h);
      const dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
      if (d2 > BALL_R * BALL_R) continue;
      if (d2 < 1e-6) {
        const m = Math.min(b.x - br.x, br.x + br.w - b.x, b.y - br.y, br.y + br.h - b.y);
        if (m === b.y - br.y) { b.dy = -Math.abs(b.dy); b.y = br.y - BALL_R; }
        else if (m === br.y + br.h - b.y) { b.dy = Math.abs(b.dy); b.y = br.y + br.h + BALL_R; }
        else if (m === b.x - br.x) { b.dx = -Math.abs(b.dx); b.x = br.x - BALL_R; }
        else { b.dx = Math.abs(b.dx); b.x = br.x + br.w + BALL_R; }
      } else {
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        b.x += nx * (BALL_R - d); b.y += ny * (BALL_R - d);
        const dot = b.dx * nx + b.dy * ny;
        if (dot < 0) { b.dx -= 2 * dot * nx; b.dy -= 2 * dot * ny; }
      }
      fixDir(b);
      breakBrick(s, g, br);
      return true;
    }
    return false;
  }

  function fixDir(b) {
    const m = Math.hypot(b.dx, b.dy) || 1;
    b.dx /= m; b.dy /= m;
    if (Math.abs(b.dy) < 0.22) {
      b.dy = (b.dy < 0 ? -1 : 1) * 0.22;
      const k = Math.sqrt(1 - b.dy * b.dy);
      b.dx = (b.dx < 0 ? -1 : 1) * k;
    }
  }

  function stepBall(s, g, b, dist) {
    const n = Math.max(1, Math.ceil(dist / 4)), st = dist / n;
    for (let i = 0; i < n; i++) {
      b.x += b.dx * st; b.y += b.dy * st;
      if (b.x < L + BALL_R) { b.x = L + BALL_R; b.dx = Math.abs(b.dx); g.sound.play('tick'); }
      else if (b.x > R - BALL_R) { b.x = R - BALL_R; b.dx = -Math.abs(b.dx); g.sound.play('tick'); }
      if (b.y < T + BALL_R) { b.y = T + BALL_R; b.dy = Math.abs(b.dy); g.sound.play('tick'); }
      const half = s.pw / 2;
      if (b.dy > 0 && b.y + BALL_R >= PAD_Y && b.y - BALL_R <= PAD_Y + PAD_H * 0.6 && b.x >= s.px - half - 5 && b.x <= s.px + half + 5) {
        const rel = clamp((b.x - s.px) / half, -1, 1);
        b.dx = Math.sin(rel); b.dy = -Math.cos(rel);
        b.y = PAD_Y - BALL_R;
        s.combo = 0; s.squash = 0.18;
        g.sound.play('click');
        if (s.eff.magnet > 0) { b.stuck = true; b.off = clamp(b.x - s.px, -half, half); b.stuckT = 0; return; }
      }
      if (s.phase === 'play') collideBricks(s, g, b);
      if (b.y - BALL_R > LOST_Y) return;
    }
  }

  function applyPower(s, g, type, x, y) {
    const p = POWER[type];
    g.fx.float(x, y - 10, p.label, '#fff', 26);
    g.fx.burst(x, y, { colors: [p.color, '#fff', '#ffe066'], count: 16, speed: 120 });
    g.sound.play('great');
    setMood(s, 'cheer', 1);
    if (type === 'big') s.eff.big = p.secs;
    else if (type === 'slow') s.eff.slow = p.secs;
    else if (type === 'magnet') s.eff.magnet = p.secs;
    else if (type === 'heart') s.lives = Math.min(5, s.lives + 1);
    else if (type === 'multi') {
      const copies = [];
      for (const b of s.balls) {
        if (b.stuck) launch(s, g, b);
        for (const da of [-0.45, 0.45]) {
          if (s.balls.length + copies.length >= MAX_BALLS) break;
          const a = Math.atan2(b.dy, b.dx) + da;
          copies.push({ x: b.x, y: b.y, dx: Math.cos(a), dy: Math.sin(a), stuck: false, off: 0, stuckT: 0, trail: [] });
        }
      }
      copies.forEach(c => { fixDir(c); s.balls.push(c); });
    }
  }

  function loseLife(s, g) {
    s.lives--; s.combo = 0;
    s.eff = { big: 0, slow: 0, magnet: 0 };
    s.caps = [];
    g.fx.shake(7, 0.3); g.sound.play('bad');
    setMood(s, 'sad', 1.3);
    if (s.lives <= 0) {
      s.phase = 'over';
      g.after(1.1, () => {
        g.finish({
          title: '¡Casi!', win: false,
          subtitle: `Has llegado al nivel ${s.level + 1} y has roto ${s.broken} ladrillos. ¡Otra vez!`,
          stars: s.level >= 4 ? 2 : s.level >= 2 ? 1 : 0, score: s.score, scoreLabel: 'Puntos', stats: [['Ladrillos rotos', s.broken]]
        });
      });
    } else {
      s.phase = 'lost'; s.phaseT = 1.0;
    }
  }

  function levelCleared(s, g) {
    s.phase = 'clear'; s.phaseT = 2.0;
    s.score += 100;
    g.fx.confetti({ count: 60 }); g.sound.play('win');
    g.fx.float(W / 2, 330, '¡Nivel superado! +100', '#ffe066', 34);
    setMood(s, 'cheer', 2);
    s.caps = [];
  }

  function winGame(s, g) {
    const bonus = s.lives * 50;
    s.score += bonus;
    g.finish({
      title: '¡Campeón de ladrillos!', win: true,
      subtitle: `Has roto todos los ladrillos de los ${LEVELS.length} niveles. ¡Bonus de vidas: +${bonus}!`,
      stars: clamp(s.lives, 1, 3), score: s.score, scoreLabel: 'Puntos', stats: [['Ladrillos rotos', s.broken]]
    });
  }

  function init(g) {
    const s = { t: 0, score: 0, lives: 3, level: 0, broken: 0, px: W / 2, pw: PAD_W, target: null, squash: 0, mood: 'happy', moodT: 0,
      bricks: [], balls: [], caps: [], eff: {}, phase: 'play', phaseT: 0, banner: null, combo: 0, sinceDrop: 0, left: 0, levelName: '' };
    startLevel(s, g, 0);
    return s;
  }

  function update(s, dt, g) {
    s.t += dt;
    s.squash = Math.max(0, s.squash - dt);
    if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
    if (s.banner) { s.banner.age += dt; if (s.banner.age > 2.4) s.banner = null; }
    for (const k of ['big', 'slow', 'magnet']) s.eff[k] = Math.max(0, s.eff[k] - dt);
    for (const br of s.bricks) if (br.flash > 0) br.flash -= dt;

    const left = g.isDown('ArrowLeft') || g.isDown('KeyA'), right = g.isDown('ArrowRight') || g.isDown('KeyD');
    if (left || right) { s.target = null; s.px += ((right ? 1 : 0) - (left ? 1 : 0)) * PAD_SPEED * dt; }
    else if (s.target !== null) { const m = 1700 * dt; s.px += clamp(s.target - s.px, -m, m); }
    const wantW = s.eff.big > 0 ? PAD_BIG : PAD_W;
    s.pw += (wantW - s.pw) * Math.min(1, dt * 9);
    s.px = clamp(s.px, L + s.pw / 2, R - s.pw / 2);

    if (s.phase === 'clear') {
      s.phaseT -= dt;
      if (s.phaseT <= 0) {
        if (s.level + 1 >= LEVELS.length) { s.phase = 'over'; winGame(s, g); }
        else startLevel(s, g, s.level + 1);
      }
      return;
    }
    if (s.phase === 'lost') {
      s.phaseT -= dt;
      if (s.phaseT <= 0) { s.balls = [newBall(s, true)]; s.phase = 'play'; }
      return;
    }
    if (s.phase === 'over') return;

    const speed = baseSpeed(s) * (s.eff.slow > 0 ? 0.68 : 1);
    for (const b of s.balls) {
      if (b.stuck) {
        b.stuckT += dt;
        b.off = clamp(b.off, -s.pw / 2 + 4, s.pw / 2 - 4);
        b.x = s.px + b.off; b.y = PAD_Y - BALL_R;
        if (b.stuckT > (s.eff.magnet > 0 ? 3.2 : 4.5)) launch(s, g, b);
        continue;
      }
      b.trail.push(b.x, b.y);
      if (b.trail.length > 18) b.trail.splice(0, 2);
      stepBall(s, g, b, speed * dt);
    }
    s.balls = s.balls.filter(b => b.stuck || b.y - BALL_R <= LOST_Y);

    for (let i = s.caps.length - 1; i >= 0; i--) {
      const c = s.caps[i];
      c.y += c.vy * dt; c.ph += dt * 6;
      if (c.y + 14 >= PAD_Y && c.y - 14 <= PAD_Y + PAD_H && Math.abs(c.x - s.px) <= s.pw / 2 + 24) { s.caps.splice(i, 1); applyPower(s, g, c.type, c.x, PAD_Y); }
      else if (c.y > H + 20) s.caps.splice(i, 1);
    }

    if (s.left <= 0) { levelCleared(s, g); return; }
    if (s.balls.length === 0) loseLife(s, g);
  }

  // ---------- dibujo ----------
  function drawBackground(ctx, s, g) {
    const sky = LEVELS[s.level % LEVELS.length].sky;
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    for (const b of bokeh) {
      const y = ((b.y - g.t * b.v) % (H + 60) + H + 60) % (H + 60) - 30;
      ctx.fillStyle = `rgba(255,255,255,${b.a})`;
      ctx.beginPath(); ctx.arc(b.x + Math.sin(g.t * 0.4 + b.ph) * 10, y, b.r, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(10,10,40,.26)'; ctx.fillRect(L, T, R - L, H - T);
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(L - 2, H); ctx.lineTo(L - 2, T - 2); ctx.lineTo(R + 2, T - 2); ctx.lineTo(R + 2, H); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,200,240,.5)';
    ctx.beginPath(); ctx.moveTo(L - 7, H); ctx.lineTo(L - 7, T - 7); ctx.lineTo(R + 7, T - 7); ctx.lineTo(R + 7, H); ctx.stroke();
  }

  function drawBrick(ctx, s, br, g) {
    const age = s.t - br.born;
    const sc = age < 0 ? 0 : age < 0.4 ? K.easeOutBack(clamp(age / 0.4, 0, 1)) : 1;
    if (sc <= 0.01) return;
    const { x, y, w, h } = br;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-w / 2, -h / 2);
    const col = br.color;
    K.rr(ctx, 0, 3, w, h, 7); ctx.fillStyle = K.shade(col, -0.38); ctx.fill();
    K.rr(ctx, 0, 0, w, h, 7);
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, K.shade(col, 0.5)); gr.addColorStop(0.45, col); gr.addColorStop(1, K.shade(col, -0.16));
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = K.shade(col, -0.35); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    K.rr(ctx, 5, 3, w - 10, 4, 2); ctx.fill();
    if (br.hard) {
      ctx.fillStyle = '#7e89a6';
      [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]].forEach(([rx, ry]) => { ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, TAU); ctx.fill(); });
      if (br.hp < 2) {
        ctx.strokeStyle = '#59627d'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(w * 0.35, 2); ctx.lineTo(w * 0.45, h * 0.45); ctx.lineTo(w * 0.38, h * 0.6); ctx.lineTo(w * 0.52, h - 2); ctx.stroke();
      }
    }
    const sh = ((g.t * 0.8 - (br.c + br.r) * 0.1) % 3.4 + 3.4) % 3.4;
    if (sh < 0.4) {
      const p = sh / 0.4, cx = (p * 1.5 - 0.25) * w;
      K.rr(ctx, 0, 0, w, h, 7); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath(); ctx.moveTo(cx - 3, 0); ctx.lineTo(cx + 9, 0); ctx.lineTo(cx + 2, h); ctx.lineTo(cx - 10, h); ctx.closePath(); ctx.fill();
    }
    if (br.flash > 0) { K.rr(ctx, 0, 0, w, h, 7); ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, br.flash * 2.2)})`; ctx.fill(); }
    ctx.restore();
  }

  function drawIcon(ctx, type, x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (type === 'big') {
      ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-19, 0); ctx.lineTo(-10, -6); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(10, -6); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
    } else if (type === 'multi') {
      ctx.fillStyle = '#fff';
      [[-11, 3], [0, -4], [11, 3]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 5, 0, TAU); ctx.fill(); });
    } else if (type === 'magnet') {
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 1, 9, Math.PI, 0); ctx.lineTo(9, 8); ctx.moveTo(-9, 1); ctx.lineTo(-9, 8); ctx.stroke();
      ctx.strokeStyle = '#ff5d73';
      ctx.beginPath(); ctx.moveTo(-9, 6); ctx.lineTo(-9, 9); ctx.moveTo(9, 6); ctx.lineTo(9, 9); ctx.stroke();
    } else if (type === 'slow') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 1, 10, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, -6); ctx.moveTo(0, 1); ctx.lineTo(5, 4); ctx.stroke();
    } else {
      K.heart(ctx, 0, 1, 24, '#fff', null);
    }
    ctx.restore();
  }

  function drawCapsule(ctx, c) {
    const p = POWER[c.type], w = 58, h = 30;
    ctx.save(); ctx.translate(c.x, c.y);
    ctx.rotate(Math.sin(c.ph) * 0.08);
    ctx.shadowColor = p.color; ctx.shadowBlur = 14;
    K.rr(ctx, -w / 2, -h / 2, w, h, h / 2);
    const gr = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    gr.addColorStop(0, K.shade(p.color, 0.45)); gr.addColorStop(1, p.color);
    ctx.fillStyle = gr; ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    drawIcon(ctx, c.type, 0, 0, 1);
    ctx.restore();
  }

  function drawPaddle(ctx, s, mood) {
    const w = s.pw, h = PAD_H, x = s.px - w / 2, y = PAD_Y;
    const sq = s.squash > 0 ? 1 - Math.sin(s.squash / 0.18 * Math.PI) * 0.18 : 1;
    ctx.save();
    ctx.translate(s.px, y + h); ctx.scale(2 - sq, sq); ctx.translate(-s.px, -(y + h));
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(s.px, y + h + 12, w * 0.46, 5, 0, 0, TAU); ctx.fill();
    K.rr(ctx, x, y + 4, w, h, h / 2); ctx.fillStyle = '#9c1f48'; ctx.fill();
    if (s.eff.magnet > 0) { ctx.shadowColor = '#c9a0ff'; ctx.shadowBlur = 22; }
    K.rr(ctx, x, y, w, h, h / 2);
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#ffb3c8'); gr.addColorStop(0.5, '#ff6f95'); gr.addColorStop(1, '#e63c6e');
    ctx.fillStyle = gr; ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 3; ctx.strokeStyle = s.eff.magnet > 0 ? '#a66cff' : '#a82a55'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; K.rr(ctx, x + 12, y + 3, w - 24, 4, 2); ctx.fill();
    let tx = 0, ty = 1, best = 1e9;
    for (const b of s.balls) { const d = Math.hypot(b.x - s.px, b.y - y); if (d < best) { best = d; tx = (b.x - s.px) / (d || 1); ty = (b.y - y) / (d || 1); } }
    const ex = Math.min(26, w * 0.2), ey = y + h * 0.44;
    [-ex, ex].forEach(dx => {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.px + dx, ey, 6.2, 0, TAU); ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.stroke();
      ctx.fillStyle = '#2b2b3a'; ctx.beginPath(); ctx.arc(s.px + dx + tx * 2.4, ey + ty * 2, 3.2, 0, TAU); ctx.fill();
    });
    const my = y + h * 0.76;
    ctx.strokeStyle = '#7a1736'; ctx.fillStyle = '#7a1736'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'sad') { ctx.arc(s.px, my + 5, 6, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else if (mood === 'cheer' || mood === 'wow') { ctx.arc(s.px, my - 3, 6, 0, Math.PI); ctx.closePath(); ctx.fill(); }
    else { ctx.arc(s.px, my - 4, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    if (s.eff.big > 0) {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 3; i++) { const a = s.t * 3 + i * 2.1; ctx.beginPath(); ctx.arc(s.px + Math.cos(a) * w * 0.4, y + h / 2 + Math.sin(a) * 6, 2.5, 0, TAU); ctx.fill(); }
    }
    if (s.eff.magnet > 0) { drawIcon(ctx, 'magnet', x + 16, y + h * 0.5, 0.55); drawIcon(ctx, 'magnet', x + w - 16, y + h * 0.5, 0.55); }
    ctx.restore();
  }

  function drawBall(ctx, s, b) {
    for (let i = 0; i < b.trail.length; i += 2) {
      const k = i / b.trail.length;
      ctx.fillStyle = `rgba(255,255,255,${k * 0.28})`;
      ctx.beginPath(); ctx.arc(b.trail[i], b.trail[i + 1], BALL_R * (0.35 + k * 0.5), 0, TAU); ctx.fill();
    }
    const tint = s.eff.slow > 0 ? '#9fd3ff' : '#ffffff';
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.shadowColor = s.eff.slow > 0 ? '#4da8ff' : '#fff6a8'; ctx.shadowBlur = 14;
    const gr = ctx.createRadialGradient(-3, -3, 1, 0, 0, BALL_R + 1);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, tint); gr.addColorStop(1, '#ffd166');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(190,120,0,.65)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-3, -3.5, 2.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawEffects(ctx, s) {
    let x = 232;
    for (const k of ['big', 'slow', 'magnet']) {
      if (s.eff[k] <= 0) continue;
      K.rr(ctx, x, 12, 74, 40, 20); ctx.fillStyle = 'rgba(20,30,70,.6)'; ctx.fill();
      drawIcon(ctx, k, x + 22, 32, 0.8);
      K.rr(ctx, x + 40, 28, 28, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
      K.rr(ctx, x + 40, 28, Math.max(4, 28 * s.eff[k] / POWER[k].secs), 8, 4); ctx.fillStyle = POWER[k].color; ctx.fill();
      x += 82;
    }
  }

  function render(ctx, s, g) {
    drawBackground(ctx, s, g);
    for (const br of s.bricks) if (br.alive) drawBrick(ctx, s, br, g);
    const danger = s.phase === 'play' && s.balls.some(b => !b.stuck && b.dy > 0 && b.y > 360);
    const mood = s.mood === 'sad' ? 'sad' : danger ? 'wow' : s.mood;
    A.mascot(ctx, 'bruno', 56, 500, 30, { mood, t: g.t, body: false, look: 0.4 });
    A.mascot(ctx, 'vega', 744, 500, 30, { mood, t: g.t + 1.3, body: false, flip: true, look: -0.4 });
    for (const c of s.caps) drawCapsule(ctx, c);
    drawPaddle(ctx, s, mood);
    for (const b of s.balls) drawBall(ctx, s, b);
    const held = s.balls.find(b => b.stuck);
    if (held && s.phase === 'play') {
      const k = clamp(held.stuckT / (s.eff.magnet > 0 ? 3.2 : 4.5), 0, 1);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.arc(held.x, held.y, BALL_R + 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)); ctx.stroke();
      K.text(ctx, 'Pulsa espacio o toca para lanzar', W / 2, 404, { size: 20, color: '#fff', stroke: 'rgba(20,10,60,.8)', weight: 700 });
    }
    if (s.banner) {
      const a = s.banner.age, k = K.easeOutBack(clamp(a / 0.5, 0, 1)), alpha = a > 1.9 ? clamp(1 - (a - 1.9) / 0.5, 0, 1) : 1;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(W / 2, 368); ctx.scale(k, k);
      K.text(ctx, s.banner.text, 0, 0, { size: 38, color: '#ffe066', stroke: '#6a1b9a', strokeW: 8, weight: 700, shadow: true });
      ctx.restore();
    }
    g.ui.hud({ score: s.score, level: `Nivel ${s.level + 1}`, lives: Math.max(0, s.lives), maxLives: Math.max(3, s.lives), best: g.bestValue || undefined });
    drawEffects(ctx, s);
  }

  return K.start({
    id: 'arkanoid', title: 'Rompe ladrillos',
    best: { key: 'arkanoidHighScore', nameKey: 'arkanoidHighScoreName' },
    init, update, render,
    onKey(e, s, g) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') launchAll(s, g);
    },
    onPointer(type, x, y, s, g) {
      s.target = x;
      if (type === 'down') launchAll(s, g);
    }
  });
};
