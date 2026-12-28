// Salva la costa · un barco solar lanza su red para limpiar el mar sin tocar a los animales.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const rnd = K.rnd, clamp = K.clamp;
  const SURF = 178, DEEP = 420, GOAL = 22, ROUND = 110, MAX_HEARTS = 3;
  const NET_W = 34, NET_H = 42;
  const TRASH = ['🥤', '🛍️', '🥫', '🧴', '🧃', '🥡'];
  const ANIMALS = [
    { e: '🐢', size: 56, r: 26 },
    { e: '🐟', size: 50, r: 24 },
    { e: '🐬', size: 64, r: 30 },
    { e: '🐠', size: 50, r: 24 },
    { e: '🐙', size: 56, r: 27 }
  ];
  const FACTS = [
    '¿Sabías que una botella de plástico tarda unos 450 años en desaparecer?',
    '¿Sabías que las tortugas confunden las bolsas con medusas y se las comen?',
    '¿Sabías que el mar nos da al menos la mitad del oxígeno que respiramos?',
    '¿Sabías que cada botella que recoges es un hogar más limpio para los peces?'
  ];

  function makeDecor() {
    const kelp = [], corals = [], rocks = [];
    for (let i = 0; i < 11; i++) kelp.push({ x: 20 + i * 76 + rnd(-18, 18), h: rnd(70, 140), ph: rnd(TAU), c: i % 2 ? '#2f9e5b' : '#3fb86a' });
    for (let i = 0; i < 7; i++) corals.push({ x: 40 + i * 120 + rnd(-30, 30), s: rnd(0.8, 1.3), c: ['#ff7aa8', '#ff9f43', '#c77dff'][i % 3] });
    for (let i = 0; i < 6; i++) rocks.push({ x: 60 + i * 140 + rnd(-40, 40), w: rnd(50, 90), h: rnd(22, 40) });
    return { kelp, corals, rocks };
  }

  function spawnTrash(s) {
    const left = Math.random() < 0.5, sp = rnd(26, 42) + s.level * 7;
    s.items.push({ k: 'trash', e: K.pick(TRASH), x: left ? -40 : W + 40, y: rnd(232, 412), dir: left ? 1 : -1, sp, ph: rnd(TAU), rot: rnd(-0.4, 0.4), size: 50, r: 24, st: 'free' });
  }
  function spawnAnimal(s) {
    const a = K.pick(ANIMALS), left = Math.random() < 0.5;
    s.items.push({ k: 'animal', e: a.e, x: left ? -50 : W + 50, y: rnd(236, 416), dir: left ? 1 : -1, sp: rnd(40, 66) + s.level * 5, ph: rnd(TAU), size: a.size, r: a.r, st: 'free', scare: 0 });
  }

  function touches(n, it, pad) {
    const cx = clamp(it.x, n.x - NET_W, n.x + NET_W), cy = clamp(it.y, n.y, n.y + NET_H);
    return Math.hypot(it.x - cx, it.y - cy) < pad;
  }

  function cast(s, g) {
    const n = s.net;
    if (n.st === 'down') { n.st = 'up'; return true; }
    if (n.st !== 'idle') return false;
    n.st = 'down'; n.x = s.boat.x; n.y = SURF + 6; n.caught = [];
    g.sound.play('whoosh');
    return true;
  }

  function deliver(s, g) {
    const n = s.net, count = n.caught.length;
    if (count) {
      let gain = 0;
      for (let i = 0; i < count; i++) { s.streak++; gain += 10 + Math.min(s.streak - 1, 5) * 3; }
      if (count > 1) gain += (count - 1) * 10;
      s.score += gain; s.pieces += count; s.cheer = 1.2;
      g.fx.burst(s.boat.x, SURF - 10, { colors: ['#ffffff', '#7fe3ff', '#ffd23f', '#7bd88f'], count: 12 + count * 6 });
      g.fx.float(s.boat.x, SURF + 60, count > 1 ? `¡Doble! +${gain}` : `+${gain}`, '#fff', 26);
      g.sound.play(count > 1 ? 'great' : 'good');
      const lvl = Math.min(4, 1 + Math.floor(s.pieces / 6));
      if (lvl > s.level) {
        s.level = lvl; s.ribbon = { text: FACTS[(lvl - 2) % FACTS.length], t: 6 };
        g.fx.float(W / 2, 300, `¡Nivel ${lvl}!`, '#ffe066', 40); g.sound.play('great');
      }
    }
    n.caught = []; n.st = 'idle';
    s.items = s.items.filter(it => it.st !== 'caught');
  }

  function end(s, g, win, why) {
    if (g.state !== 'playing') return;
    let stars = 0;
    if (win) stars = Math.max(1, s.hearts);
    else if (s.pieces >= GOAL / 2) stars = 1;
    if (win) s.score += Math.ceil(s.time) * 2 + s.hearts * 20;
    g.finish({
      title: win ? '¡Costa limpia!' : why === 'time' ? '¡Casi lo logras!' : '¡Ánimo, marinero!',
      subtitle: FACTS[g.sessions % FACTS.length],
      stars, win, score: s.score, scoreLabel: 'Puntos',
      stats: [['Basura recogida', `${s.pieces} de ${GOAL}`]]
    });
  }

  function drawNet(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.beginPath(); ctx.moveTo(-NET_W, 0); ctx.bezierCurveTo(-NET_W + 2, NET_H + 8, NET_W - 2, NET_H + 8, NET_W, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 10, 2); ctx.quadraticCurveTo(i * 7.5, 26, i * 3.2, 38); ctx.stroke(); }
    for (let j = 1; j <= 3; j++) { const yy = 6 + j * 9; ctx.beginPath(); ctx.moveTo(-NET_W + 3 + j * 3, yy); ctx.quadraticCurveTo(0, yy + 8, NET_W - 3 - j * 3, yy); ctx.stroke(); }
    ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 0, NET_W + 2, 9, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -1, NET_W + 2, 9, 0, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    ctx.restore();
  }

  function drawBoat(ctx, x, t, mood) {
    ctx.save();
    ctx.translate(x, SURF + 2 + Math.sin(t * 2.2) * 3); ctx.rotate(Math.sin(t * 1.7) * 0.035);
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(44, -16); ctx.lineTo(44, -80); ctx.stroke();
    ctx.fillStyle = '#3fcf7a'; ctx.beginPath(); ctx.moveTo(44, -80); ctx.lineTo(80, -70 + Math.sin(t * 6) * 2); ctx.lineTo(44, -58); ctx.closePath(); ctx.fill();
    A.emoji(ctx, '♻️', 61, -69 + Math.sin(t * 6) * 1.5, 18, { shadow: false });
    ctx.save(); ctx.translate(-56, -36); ctx.rotate(-0.35);
    K.rr(ctx, -20, -8, 40, 16, 3); ctx.fillStyle = '#2f6fd0'; ctx.fill(); ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(-7, 8); ctx.moveTo(7, -8); ctx.lineTo(7, 8); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#6b7a99'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-56, -32); ctx.lineTo(-52, -14); ctx.stroke();
    A.mascot(ctx, 'bruno', 0, -40, 22, { mood, t, body: '#ffd23f' });
    ctx.beginPath(); ctx.moveTo(-74, -16); ctx.lineTo(74, -16); ctx.quadraticCurveTo(70, 22, 46, 26); ctx.lineTo(-50, 26); ctx.quadraticCurveTo(-72, 20, -74, -16); ctx.closePath();
    const hg = ctx.createLinearGradient(0, -16, 0, 26); hg.addColorStop(0, '#ff7a59'); hg.addColorStop(1, '#d9480f');
    ctx.fillStyle = hg; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a2c06'; ctx.stroke();
    ctx.fillStyle = '#fff'; K.rr(ctx, -68, -16, 136, 9, 4); ctx.fill();
    [-34, 0, 34].forEach(px => { ctx.beginPath(); ctx.arc(px, 6, 6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); ctx.strokeStyle = '#8a2c06'; ctx.lineWidth = 2; ctx.stroke(); });
    ctx.restore();
  }

  return K.start({
    id: 'salva-costa', title: 'Salva la costa',
    best: { key: 'salvaCostaDinero', nameKey: 'salvaCostaName' },
    init: () => ({
      boat: { x: W / 2, tx: W / 2 }, net: { st: 'idle', x: W / 2, y: SURF, caught: [] },
      items: [], bubbles: [], decor: makeDecor(),
      hearts: MAX_HEARTS, score: 0, pieces: 0, level: 1, streak: 0, time: ROUND,
      spawnIn: 0.1, animalIn: 3, hurt: 0, cheer: 0, sad: 0, queued: 0, ribbon: null, hint: 9, bubbleIn: 0
    }),

    update(s, dt, g) {
      s.time -= dt; s.hurt = Math.max(0, s.hurt - dt); s.cheer = Math.max(0, s.cheer - dt); s.sad = Math.max(0, s.sad - dt);
      s.queued = Math.max(0, s.queued - dt); s.hint = Math.max(0, s.hint - dt);
      if (s.ribbon) { s.ribbon.t -= dt; if (s.ribbon.t <= 0) s.ribbon = null; }
      const n = s.net;

      const dir = (g.isDown('ArrowRight') || g.isDown('KeyD') ? 1 : 0) - (g.isDown('ArrowLeft') || g.isDown('KeyA') ? 1 : 0);
      const speed = n.st === 'idle' ? 380 : 240;
      if (dir) { s.boat.x += dir * speed * dt; s.boat.tx = s.boat.x; }
      else s.boat.x += clamp(s.boat.tx - s.boat.x, -speed * dt, speed * dt);
      s.boat.x = clamp(s.boat.x, 76, W - 76);
      if (n.st === 'idle' && s.queued > 0 && Math.abs(s.boat.tx - s.boat.x) < 12) { s.queued = 0; cast(s, g); }

      const freeTrash = s.items.filter(i => i.k === 'trash' && i.st === 'free').length;
      const animals = s.items.filter(i => i.k === 'animal').length;
      s.spawnIn -= dt; s.animalIn -= dt;
      if ((s.spawnIn <= 0 && freeTrash < 5 + s.level) || freeTrash < 3) { spawnTrash(s); s.spawnIn = Math.max(0.6, 1.5 - s.level * 0.2); }
      if (s.animalIn <= 0 && animals < 2 + s.level) { spawnAnimal(s); s.animalIn = rnd(2.4, 4.2); }
      s.bubbleIn -= dt;
      if (s.bubbleIn <= 0) { s.bubbles.push({ x: rnd(W), y: 468, r: rnd(2, 6), v: rnd(24, 52), ph: rnd(TAU) }); s.bubbleIn = rnd(0.15, 0.5); }
      for (const b of s.bubbles) { b.y -= b.v * dt; b.x += Math.sin(g.t * 2 + b.ph) * 8 * dt; }
      s.bubbles = s.bubbles.filter(b => b.y > SURF + 6);

      for (const it of s.items) {
        if (it.st !== 'free') continue;
        it.scare = Math.max(0, it.scare || 0) - (it.scare > 0 ? dt : 0);
        it.x += it.dir * (it.scare > 0 ? 170 : it.sp) * dt;
      }
      s.items = s.items.filter(it => it.st !== 'free' || (it.x > -90 && it.x < W + 90));

      if (n.st !== 'idle') {
        n.x = s.boat.x;
        if (n.st === 'down') { n.y += 440 * dt; if (n.y >= DEEP) { n.y = DEEP; n.st = 'up'; } }
        else if (n.st === 'up') n.y -= (n.caught.length ? 330 : 420) * dt;
        else n.y -= 720 * dt;
        for (const it of s.items) {
          if (it.st !== 'free') continue;
          if (it.k === 'trash') {
            if (n.caught.length < 3 && n.st !== 'back' && touches(n, it, 16)) {
              it.st = 'caught'; it.off = n.caught.length * 26 - 26; n.caught.push(it);
              g.sound.play('pop'); g.fx.burst(it.x, it.y, { colors: ['#ffffff', '#9fe8ff'], count: 8, speed: 60 });
            }
          } else if (s.hurt <= 0 && n.st !== 'back' && touches(n, it, it.r * 0.75)) {
            s.hurt = 1.4; s.hearts--; s.streak = 0; s.sad = 1.3; it.scare = 1.2; n.st = 'back';
            g.fx.shake(5, 0.25); g.sound.play('bad');
            g.fx.float(it.x, it.y - 30, '¡Cuidado con los animales!', '#ffd0d0', 24);
            g.fx.burst(it.x, it.y, { colors: ['#ffffff', '#a8e6ff'], count: 10, speed: 70 });
          }
        }
        for (const it of n.caught) { it.x = n.x + it.off; it.y = n.y + 22; }
        if (n.y <= SURF + 6) { n.y = SURF + 6; deliver(s, g); }
      }

      if (s.hearts <= 0) end(s, g, false, 'hearts');
      else if (s.pieces >= GOAL) end(s, g, true);
      else if (s.time <= 0) { s.time = 0; end(s, g, false, 'time'); }
    },

    onKey(e, s, g) {
      if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Enter') cast(s, g);
    },
    onPointer(type, x, y, s, g) {
      if (y < 56 && type !== 'move') return;
      if (type === 'move' || type === 'down') s.boat.tx = clamp(x, 76, W - 76);
      if (type === 'down') {
        if (s.net.st === 'idle') { s.queued = 1.8; if (Math.abs(s.boat.tx - s.boat.x) < 12) { s.queued = 0; cast(s, g); } }
        else cast(s, g);
      }
    },

    render(ctx, s, g) {
      const t = g.t, clean = clamp(s.pieces / GOAL, 0, 1), n = s.net;
      A.bg(ctx, 'sea', t);
      A.sun(ctx, 700, 98, 26, t);
      A.cloud(ctx, ((t * 9 + 120) % (W + 240)) - 120, 112, 0.8, 0.9);
      A.cloud(ctx, ((t * 6 + 520) % (W + 240)) - 120, 90, 0.6, 0.8);
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const x0 = 90 + i * 170 + Math.sin(t * 0.5 + i) * 22;
        ctx.fillStyle = `rgba(255,255,255,${0.05 + clean * 0.07})`;
        ctx.beginPath(); ctx.moveTo(x0, SURF); ctx.lineTo(x0 + 60, SURF); ctx.lineTo(x0 + 170, 462); ctx.lineTo(x0 + 70, 462); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      const d = s.decor;
      for (const r of d.rocks) { ctx.fillStyle = '#7c8aa6'; ctx.beginPath(); ctx.ellipse(r.x, 466, r.w / 2, r.h / 2, 0, Math.PI, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(r.x - r.w * 0.1, 464 - r.h * 0.2, r.w * 0.2, r.h * 0.18, 0, 0, TAU); ctx.fill(); }
      for (const c of d.corals) {
        ctx.save(); ctx.translate(c.x, 470); ctx.scale(c.s, c.s); ctx.strokeStyle = c.c; ctx.fillStyle = c.c; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (const [a, h] of [[-0.5, 34], [0, 46], [0.5, 34]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * h, -Math.cos(a) * h); ctx.stroke(); ctx.beginPath(); ctx.arc(Math.sin(a) * h, -Math.cos(a) * h, 5, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      for (const k of d.kelp) {
        ctx.strokeStyle = k.c; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(k.x, 472);
        for (let i = 1; i <= 6; i++) ctx.lineTo(k.x + Math.sin(t * 1.4 + k.ph + i * 0.7) * (4 + i * 2.4), 472 - (k.h / 6) * i);
        ctx.stroke();
      }
      const murk = ctx.createLinearGradient(0, SURF, 0, H);
      murk.addColorStop(0, `rgba(120,100,50,${0.12 * (1 - clean)})`); murk.addColorStop(1, `rgba(90,75,35,${0.42 * (1 - clean)})`);
      ctx.fillStyle = murk; ctx.fillRect(0, SURF, W, H - SURF);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
      for (const b of s.bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke(); }

      if (n.st !== 'idle') { ctx.strokeStyle = '#f4e3bd'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(n.x, SURF + 4); ctx.lineTo(n.x, n.y); ctx.stroke(); }
      const sorted = s.items.slice().sort((a, b) => a.y - b.y);
      for (const it of sorted) {
        const bob = Math.sin(t * 2 + it.ph) * 4, yy = it.st === 'caught' ? it.y : it.y + bob;
        if (it.k === 'animal') {
          const halo = ctx.createRadialGradient(it.x, yy, 6, it.x, yy, it.r + 20);
          halo.addColorStop(0, 'rgba(255,255,255,.6)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(it.x, yy, it.r + 20, 0, TAU); ctx.fill();
          A.emoji(ctx, it.e, it.x, yy, it.size, { flip: it.dir > 0 });
          if (it.scare > 0) A.emoji(ctx, '💦', it.x - it.dir * 28, yy - 24, 22, { shadow: false });
        } else {
          const dirt = ctx.createRadialGradient(it.x, yy, 4, it.x, yy, 34);
          dirt.addColorStop(0, 'rgba(70,50,20,.4)'); dirt.addColorStop(1, 'rgba(70,50,20,0)');
          ctx.fillStyle = dirt; ctx.beginPath(); ctx.arc(it.x, yy, 34, 0, TAU); ctx.fill();
          A.emoji(ctx, it.e, it.x, yy, it.size, { rotate: it.rot + Math.sin(t + it.ph) * 0.25 });
        }
      }
      if (n.st !== 'idle') drawNet(ctx, n.x, n.y);
      drawBoat(ctx, s.boat.x, t, s.sad > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : n.st === 'down' ? 'wow' : 'happy');
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
      for (let x = 0; x <= W; x += 14) ctx[x ? 'lineTo' : 'moveTo'](x, SURF + 5 + Math.sin(x / 36 + t * 2) * 2.6);
      ctx.stroke();

      const bx = 236, by = 60, bw = 328;
      K.rr(ctx, bx - 6, by - 3, bw + 12, 36, 18); ctx.fillStyle = 'rgba(20,60,110,.6)'; ctx.fill();
      K.rr(ctx, bx, by, bw, 30, 15); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
      if (clean > 0) { const fg = ctx.createLinearGradient(bx, 0, bx + bw, 0); fg.addColorStop(0, '#7bd88f'); fg.addColorStop(1, '#2ec4b6'); ctx.fillStyle = fg; K.rr(ctx, bx, by, Math.max(30, bw * clean), 30, 15); ctx.fill(); }
      K.text(ctx, `🧹 Basura: ${s.pieces} / ${GOAL}`, bx + bw / 2, by + 16, { size: 20, color: '#fff', stroke: 'rgba(10,40,80,.7)', strokeW: 4, weight: 700 });

      if (s.hint > 0 && g.state === 'playing') {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint) * 0.92;
        K.panel(ctx, 150, 446, W - 300, 40, { fill: 'rgba(255,255,255,.95)', radius: 20, shadow: false });
        K.text(ctx, '¡Recoge la basura, pero no a los animales!', W / 2, 467, { size: 20, color: '#1a5a8a', weight: 700 });
        ctx.restore();
      }
      if (s.ribbon) {
        ctx.save(); ctx.globalAlpha = clamp(Math.min(s.ribbon.t, 6 - s.ribbon.t + 0.2), 0, 1) * 0.92;
        K.panel(ctx, 50, 446, W - 100, 40, { fill: 'rgba(255,255,255,.95)', radius: 20, shadow: false });
        K.text(ctx, s.ribbon.text, W / 2, 467, { size: 19, color: '#1a5a8a' });
        ctx.restore();
      }
      g.ui.hud({ score: s.score, level: 'Nivel ' + s.level, time: s.time, lives: s.hearts, maxLives: MAX_HEARTS, best: g.bestValue || undefined });
    }
  });
};
