// Nave exploradora · cruza tres sectores esquivando asteroides, recoge cristales, alegra a los ovnis gruñones con el rayo de luz
// y convierte al asteroide gigante en polvo de estrellas. Todo amable: el rayo solo alegra y deshace las rocas.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const clamp = K.clamp, lerp = K.lerp;

  const FLY = 8400;                       // distancia de la misión antes del asteroide gigante
  const SECTOR2 = 2800, SECTOR3 = 5600;   // dónde empieza cada sector
  const LANES = [95, 160, 225, 290, 355, 420];
  const X_MIN = 50, X_MAX = 500, Y_MIN = 74, Y_MAX = 424;
  const BOSS_HP = 14, BOSS_X = 630, BOSS_R = 76;
  const ROCKS = [['#c8b2ee', '#7f63ad'], ['#e4b07a', '#9c6a3a'], ['#a9bfd6', '#60799a']];
  const GEMS = [['#9cf3ff', '#22a8d8'], ['#ffb3e6', '#d63fa3'], ['#c9ff9c', '#59b52a']];
  const DUST = ['#fff4c2', '#c9b6ff', '#9ee7ff', '#ffd1f0'];

  const PLANETS = [
    { x: 520, y: 128, r: 60, f: 0.035, c: ['#ffd18a', '#e0763a'], ring: true },
    { x: 150, y: 392, r: 34, f: 0.06, c: ['#9be7ff', '#2f87d1'], ring: false },
    { x: 840, y: 330, r: 46, f: 0.045, c: ['#e2c2ff', '#8050c4'], ring: false },
    { x: 330, y: 92, r: 16, f: 0.08, c: ['#fff6d6', '#cdb98a'], ring: false }
  ];

  function makeStars() {
    const out = [];
    [[46, 0.08, 1.3], [30, 0.2, 1.9], [18, 0.42, 2.6]].forEach(([n, f, r]) => {
      for (let i = 0; i < n; i++) out.push({ x: K.rnd(W), y: K.rnd(H), f, r: r * K.rnd(0.6, 1.1), tw: K.rnd(TAU) });
    });
    return out;
  }

  function makePts(n, lo, hi) { const a = []; for (let i = 0; i < n; i++) a.push(K.rnd(lo, hi)); return a; }

  function makeRock(x, y, r, extra) {
    const craters = [];
    for (let i = 0; i < 3; i++) craters.push({ a: K.rnd(TAU), d: K.rnd(0.15, 0.55), r: K.rnd(0.12, 0.22) });
    return {
      k: 'rock', x, y, r, big: r >= 32, hp: r >= 32 ? 2 : 1, vx: extra, vy: K.rnd(-18, 18), rot: K.rnd(TAU), vr: K.rnd(-0.9, 0.9),
      pts: makePts(11, 0.84, 1.12), col: K.pick(ROCKS), craters, flash: 0
    };
  }
  function makeCrystal(x, y) { return { k: 'gem', x, y, r: 20, c: K.pick(GEMS), ph: K.rnd(TAU) }; }
  function makeUfo(x, y) { return { k: 'ufo', x, y, by: y, r: 30, happy: false, age: 0, ph: K.rnd(TAU), flash: 0 }; }
  function makeBoss() {
    const craters = [];
    for (let i = 0; i < 5; i++) craters.push({ a: K.rnd(TAU), d: K.rnd(0.45, 0.8), r: K.rnd(0.08, 0.15) });
    return { x: W + 140, y: 250, hp: BOSS_HP, t: 0, flash: 0, state: 'enter', rockT: 1.6, volley: 0, dis: 0, pts: makePts(15, 0.92, 1.06), craters, dustT: 0 };
  }

  // ---------- generación ----------
  function spawnWave(s) {
    const prog = clamp(s.dist / FLY, 0, 1);
    const n = prog < 0.25 ? 1 : prog < 0.6 ? K.rint(1, 2) : K.rint(2, 3);
    const lanes = K.shuffle(LANES);
    const blocked = lanes.slice(0, n), free = lanes.slice(n);
    blocked.forEach(ly => {
      const big = Math.random() < 0.3 + prog * 0.2;
      const r = big ? K.rnd(34, 43) : K.rnd(20, 28);
      s.items.push(makeRock(W + 70 + K.rnd(0, 70), ly + K.rnd(-12, 12), r, K.rnd(0, 55)));
    });
    if (s.dist > SECTOR2 && Math.random() < 0.4) {
      s.items.push(makeUfo(W + 90, free.pop()));
    }
    const gl = free[0];
    const cnt = K.rint(4, 5);
    for (let i = 0; i < cnt; i++) s.items.push(makeCrystal(W + 170 + i * 56, clamp(gl + Math.sin(i * 0.9) * 16, 84, 430)));
    if (s.lives < 3 && Math.random() < 0.22) s.items.push({ k: 'heart', x: W + 330, y: K.pick(free), r: 22, ph: K.rnd(TAU) });
    s.nextWave = lerp(520, 360, prog) + K.rnd(0, 80);
  }

  function volley(g, s, b) {
    const t = 1 - b.hp / BOSS_HP;
    b.volley++;
    if (b.volley % 3 === 0) {
      const lanes = K.shuffle(LANES).slice(0, 3);
      lanes.forEach(ly => s.items.push(makeRock(b.x - 70, ly, K.rnd(17, 22), 150)));
    } else {
      const y = clamp(lerp(b.y, s.y, 0.7) + K.rnd(-26, 26), 84, 430);
      s.items.push(makeRock(b.x - 70, y, K.rnd(19, 26), 160 + t * 60));
    }
    g.sound.play('tick');
  }

  // ---------- efectos y eventos ----------
  function dust(g, x, y, count) {
    g.fx.burst(x, y, { colors: DUST, count: count || 14, shape: 's', size: 11, speed: 70, gravity: 0, life: 1.1 });
  }

  function crushRock(g, s, o, byRay) {
    dust(g, o.x, o.y, o.big ? 20 : 12);
    g.sound.play('pop');
    if (byRay) {
      s.score += o.big ? 10 : 5;
      if (Math.random() < (o.big ? 0.6 : 0.3)) s.items.push(makeCrystal(o.x, o.y));
    }
  }

  function hurt(g, s) {
    s.lives--; s.inv = 1.8; s.mood = 'sad'; s.moodT = 0.9;
    g.fx.shake(6, 0.25); g.fx.float(s.x, s.y - 44, '¡Uy!', '#ffd1cc', 32); g.sound.play('bad');
    if (s.lives <= 0 && !s.out) {
      s.out = true;
      g.after(1.1, () => g.finish({
        title: '¡Casi!', subtitle: 'La nave vuelve a la base a repostar. ¡Prepárate para otra misión!', win: false, stars: 0,
        score: s.score, scoreLabel: 'Puntos', stats: [['Cristales recogidos', s.crystals]]
      }));
    }
  }

  function bossDown(g, s, b) {
    b.state = 'dissolve'; s.won = true; s.phase = 'won';
    s.items = s.items.filter(o => { if (o.k === 'rock') { dust(g, o.x, o.y, 10); return false; } return true; });
    s.score += 100 + s.lives * 20;
    s.mood = 'cheer'; s.moodT = 9;
    g.fx.float(W / 2, 200, '¡Misión cumplida!', '#fff7b0', 44);
    dust(g, b.x, b.y, 40);
    g.after(2.4, () => g.finish({
      title: '¡Misión cumplida!', subtitle: 'El asteroide gigante es ahora polvo de estrellas. ¡Eres una gran exploradora o explorador!',
      stars: s.lives >= 3 ? 3 : s.lives === 2 ? 2 : 1, score: s.score, scoreLabel: 'Puntos', stats: [['Cristales recogidos', s.crystals]], win: true
    }));
  }

  function fire(g, s) {
    s.rays.push({ x: s.x + 48, y: s.y + 6 });
    s.cool = 0.3;
    g.sound.play('whoosh');
  }

  // ---------- dibujo ----------
  function pathLumpy(ctx, pts, r) {
    const n = pts.length, P = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; P.push([Math.cos(a) * r * pts[i], Math.sin(a) * r * pts[i]]); }
    ctx.beginPath();
    ctx.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    ctx.closePath();
  }

  function drawPlanet(ctx, p, x) {
    ctx.save(); ctx.translate(x, p.y);
    if (p.ring) {
      ctx.save(); ctx.rotate(-0.35); ctx.strokeStyle = 'rgba(255,232,190,.5)'; ctx.lineWidth = p.r * 0.17;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.46, 0, Math.PI, TAU); ctx.stroke(); ctx.restore();
    }
    const grd = ctx.createRadialGradient(-p.r * 0.35, -p.r * 0.35, p.r * 0.1, 0, 0, p.r * 1.05);
    grd.addColorStop(0, p.c[0]); grd.addColorStop(1, p.c[1]);
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(-p.r, -p.r * 0.35, p.r * 2, p.r * 0.2); ctx.fillRect(-p.r, p.r * 0.2, p.r * 2, p.r * 0.14);
    ctx.fillStyle = 'rgba(10,0,50,.22)'; ctx.beginPath(); ctx.moveTo(p.r * 1.5, p.r * 0.4); ctx.arc(p.r * 0.45, p.r * 0.4, p.r * 1.05, 0, TAU); ctx.moveTo(p.r, 0); ctx.arc(0, 0, p.r, 0, TAU, true); ctx.fill('evenodd');
    ctx.restore();
    if (p.ring) {
      ctx.save(); ctx.rotate(-0.35); ctx.strokeStyle = 'rgba(255,232,190,.6)'; ctx.lineWidth = p.r * 0.17;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.46, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  function drawBackground(ctx, s, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0c0a3a'); sky.addColorStop(0.6, '#1f1561'); sky.addColorStop(1, '#3a1a6e');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const neb = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    neb(210, 300, 260, 'rgba(255,100,200,.16)'); neb(640, 170, 280, 'rgba(70,200,255,.14)');
    ctx.save();
    PLANETS.forEach(p => {
      const span = W + 420;
      const px = (((p.x - s.scroll * p.f) % span) + span) % span - 210;
      drawPlanet(ctx, p, px);
    });
    ctx.restore();
    s.stars.forEach(st => {
      const x = (((st.x - s.scroll * st.f) % W) + W) % W;
      ctx.globalAlpha = 0.45 + 0.5 * Math.sin(t * 2 + st.tw) * 0.5 + (st.f > 0.3 ? 0.1 : 0);
      ctx.fillStyle = '#fff';
      if (st.f > 0.3) { ctx.fillRect(x - st.r * 3.2, st.y - 0.8, st.r * 3.2, 1.6); }
      ctx.beginPath(); ctx.arc(x, st.y, st.r, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawRock(ctx, o, s) {
    ctx.save(); ctx.translate(o.x, o.y);
    ctx.save(); ctx.rotate(o.rot);
    pathLumpy(ctx, o.pts, o.r);
    const grd = ctx.createRadialGradient(-o.r * 0.35, -o.r * 0.35, o.r * 0.1, 0, 0, o.r * 1.15);
    grd.addColorStop(0, o.col[0]); grd.addColorStop(1, o.col[1]);
    ctx.fillStyle = grd; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(30,10,70,.55)'; ctx.stroke();
    ctx.fillStyle = 'rgba(40,20,80,.22)';
    o.craters.forEach(c => { ctx.beginPath(); ctx.arc(Math.cos(c.a) * c.d * o.r, Math.sin(c.a) * c.d * o.r, c.r * o.r, 0, TAU); ctx.fill(); });
    ctx.restore();
    if (o.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${o.flash * 3})`; ctx.beginPath(); ctx.arc(0, 0, o.r * 0.95, 0, TAU); ctx.fill(); }
    if (o.r >= 24) {
      const dx = clamp((s.x - o.x) / 160, -1, 1) * o.r * 0.06, dy = clamp((s.y - o.y) / 160, -1, 1) * o.r * 0.06;
      [-1, 1].forEach(sx => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx * o.r * 0.3, -o.r * 0.12, o.r * 0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b1b4f'; ctx.beginPath(); ctx.arc(sx * o.r * 0.3 + dx, -o.r * 0.12 + dy, o.r * 0.09, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = '#2b1b4f'; ctx.beginPath(); ctx.ellipse(0, o.r * 0.28, o.r * 0.1, o.r * 0.13, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawGem(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 3 + o.ph) * 3); ctx.rotate(Math.sin(t * 2 + o.ph) * 0.15);
    const grd = ctx.createLinearGradient(-14, -20, 14, 22); grd.addColorStop(0, o.c[0]); grd.addColorStop(1, o.c[1]);
    ctx.fillStyle = grd; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(15, -6); ctx.lineTo(10, 16); ctx.lineTo(0, 22); ctx.lineTo(-10, 16); ctx.lineTo(-15, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-15, -6); ctx.lineTo(15, -6); ctx.moveTo(0, -21); ctx.lineTo(-5, -6); ctx.lineTo(0, 22); ctx.moveTo(0, -21); ctx.lineTo(5, -6); ctx.lineTo(0, 22); ctx.stroke();
    const tw = 0.5 + 0.5 * Math.sin(t * 5 + o.ph);
    K.star(ctx, -7, -12, 3 + tw * 3, '#fff', null);
    ctx.restore();
  }

  function drawUfo(ctx, o, t) {
    const hull = o.happy ? ['#7be0a0', '#2c9c63'] : ['#ff8aa0', '#b8324f'];
    ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 4 + o.ph) * 2);
    ctx.rotate(Math.sin(t * 3 + o.ph) * 0.07);
    const dome = ctx.createRadialGradient(-6, -16, 2, 0, -8, 22); dome.addColorStop(0, 'rgba(255,255,255,.95)'); dome.addColorStop(1, 'rgba(150,215,255,.8)');
    ctx.fillStyle = dome; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -4, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // cara
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b1b4f'; ctx.lineWidth = 1.5;
    [-7, 7].forEach(ex => {
      ctx.beginPath(); ctx.arc(ex, -11, 4.6, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b1b4f'; ctx.beginPath(); ctx.arc(ex - 1, -10.5, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff';
    });
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#2b1b4f';
    if (o.happy) {
      ctx.beginPath(); ctx.arc(0, -8, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,150,.55)'; [-13, 13].forEach(bx => { ctx.beginPath(); ctx.arc(bx, -7, 3.4, 0, TAU); ctx.fill(); });
    } else {
      ctx.beginPath(); ctx.arc(0, -2.5, 5, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, -19); ctx.lineTo(-3, -15.5); ctx.moveTo(12, -19); ctx.lineTo(3, -15.5); ctx.stroke();
    }
    const hg = ctx.createLinearGradient(0, 0, 0, 16); hg.addColorStop(0, hull[0]); hg.addColorStop(1, hull[1]);
    ctx.fillStyle = hg; ctx.strokeStyle = 'rgba(40,10,60,.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 6, 33, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = Math.sin(t * 6 + i * 2) > 0 ? '#fff3a6' : '#ffd23f';
      ctx.beginPath(); ctx.arc(i * 14, 8, 3.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawShip(ctx, s, t, near) {
    const blink = s.inv > 0 && Math.floor(s.inv * 10) % 2 === 0;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(clamp(s.vy / 330, -1, 1) * 0.22);
    if (blink) ctx.globalAlpha = 0.45;
    // llama
    const fl = 16 + Math.sin(t * 38) * 4 + clamp(s.vx / 330, -0.4, 1) * 6;
    const fg = ctx.createLinearGradient(-44 - fl, 0, -34, 0); fg.addColorStop(0, 'rgba(255,120,40,0)'); fg.addColorStop(0.5, '#ff9f1c'); fg.addColorStop(1, '#fff3a6');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-34, -7); ctx.lineTo(-44 - fl, 0); ctx.lineTo(-34, 7); ctx.closePath(); ctx.fill();
    // aletas
    ctx.fillStyle = '#ff6b6b'; ctx.strokeStyle = '#a8243b'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-34, -30); ctx.lineTo(-30, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-34, 30); ctx.lineTo(-30, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    // cuerpo
    const bg = ctx.createLinearGradient(0, -18, 0, 18); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#9cc3f0');
    ctx.fillStyle = bg; ctx.strokeStyle = '#3d5a9a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-36, -10); ctx.quadraticCurveTo(-38, -18, -26, -18); ctx.lineTo(10, -17); ctx.quadraticCurveTo(46, -12, 52, 0);
    ctx.quadraticCurveTo(46, 12, 10, 17); ctx.lineTo(-26, 18); ctx.quadraticCurveTo(-38, 18, -36, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(34, -13); ctx.quadraticCurveTo(48, -8, 52, 0); ctx.quadraticCurveTo(48, 8, 34, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2bb3c0'; ctx.fillRect(-30, -2, 40, 5);
    ctx.fillStyle = '#fff'; [-24, -14, -4].forEach(x => { ctx.beginPath(); ctx.arc(x, 8, 2.4, 0, TAU); ctx.fill(); });
    // cabina con piloto
    ctx.save();
    ctx.beginPath(); ctx.arc(10, -6, 15, Math.PI, 0); ctx.closePath(); ctx.fillStyle = 'rgba(190,235,255,.85)'; ctx.fill();
    ctx.restore();
    A.mascot(ctx, 'gato', 10, -8, 9, { mood: s.mood === 'happy' && near ? 'wow' : s.mood, t, body: false });
    ctx.beginPath(); ctx.arc(10, -6, 15, Math.PI, 0); ctx.strokeStyle = '#3d5a9a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(10, -6, 11, Math.PI * 1.12, Math.PI * 1.5); ctx.stroke();
    // cañón de luz
    if (s.cool > 0.18) { ctx.fillStyle = 'rgba(255,250,180,.9)'; ctx.beginPath(); ctx.arc(52, 6, 8 * (s.cool - 0.18) / 0.12 + 3, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function drawRay(ctx, r) {
    ctx.save(); ctx.translate(r.x, r.y);
    const gr = ctx.createLinearGradient(-6, 0, 74, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.4, '#fff7b0'); gr.addColorStop(1, '#ffffff');
    ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 14;
    ctx.fillStyle = gr; K.rr(ctx, 0, -5, 70, 10, 5); ctx.fill();
    ctx.restore();
  }

  function drawBoss(ctx, b, s, t) {
    const sc = b.state === 'dissolve' ? Math.max(0, 1 - b.dis / 1.6) : 1;
    if (sc <= 0) return;
    const ratio = b.hp / BOSS_HP;
    ctx.save(); ctx.translate(b.x + (b.flash > 0 ? K.rnd(-3, 3) : 0), b.y); ctx.scale(sc, sc);
    if (b.state === 'dissolve') ctx.globalAlpha = sc;
    ctx.save(); ctx.rotate(Math.sin(b.t * 0.5) * 0.08);
    pathLumpy(ctx, b.pts, BOSS_R);
    const grd = ctx.createRadialGradient(-26, -30, 8, 0, 0, BOSS_R * 1.15); grd.addColorStop(0, '#e3b98f'); grd.addColorStop(1, '#8a5a3a');
    ctx.fillStyle = grd; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,15,60,.6)'; ctx.stroke();
    ctx.fillStyle = 'rgba(60,30,40,.22)';
    b.craters.forEach(c => { ctx.beginPath(); ctx.arc(Math.cos(c.a) * c.d * BOSS_R, Math.sin(c.a) * c.d * BOSS_R, c.r * BOSS_R, 0, TAU); ctx.fill(); });
    const cracks = Math.floor((1 - ratio) * 4);
    ctx.strokeStyle = 'rgba(255,240,180,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < cracks; i++) {
      const a = i * 1.7 + 0.6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.lineTo(Math.cos(a + 0.2) * 48, Math.sin(a + 0.2) * 48); ctx.lineTo(Math.cos(a - 0.1) * 68, Math.sin(a - 0.1) * 68); ctx.stroke();
    }
    ctx.restore();
    // cara
    const dx = clamp((s.x - b.x) / 240, -1, 1) * 5, dy = clamp((s.y - b.y) / 240, -1, 1) * 4;
    const dizzy = ratio < 0.35;
    [-27, 23].forEach(ex => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b1b4f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ex, -12, 17, 0, TAU); ctx.fill(); ctx.stroke();
      if (dizzy) {
        ctx.lineWidth = 2.5; ctx.beginPath();
        for (let a = 0; a < 12; a += 0.4) { const rr = 1.2 * a; const px = ex + Math.cos(a + b.t * 5) * rr, py = -12 + Math.sin(a + b.t * 5) * rr; if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.stroke();
      } else {
        ctx.fillStyle = '#2b1b4f'; ctx.beginPath(); ctx.arc(ex + dx, -12 + dy, 8, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + dx - 2, -14 + dy, 2.6, 0, TAU); ctx.fill();
      }
    });
    ctx.strokeStyle = '#2b1b4f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-46, -36); ctx.lineTo(-12, -28); ctx.moveTo(42, -36); ctx.lineTo(8, -28); ctx.stroke();
    ctx.fillStyle = '#2b1b4f';
    if (b.state === 'fight' && b.rockT < 0.5) { ctx.beginPath(); ctx.ellipse(0, 30, 17, 12 + (0.5 - b.rockT) * 14, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.ellipse(0, 36, 9, 5, 0, 0, TAU); ctx.fill(); }
    else if (dizzy) { ctx.beginPath(); ctx.arc(0, 36, 12, 1.15 * Math.PI, 1.85 * Math.PI); ctx.lineWidth = 4; ctx.strokeStyle = '#2b1b4f'; ctx.stroke(); }
    else { ctx.beginPath(); ctx.ellipse(0, 32, 12, 6, 0, 0, TAU); ctx.fill(); }
    if (b.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, b.flash * 3)})`; ctx.beginPath(); ctx.arc(0, 0, BOSS_R, 0, TAU); ctx.fill(); }
    ctx.restore();
  }

  function drawProgress(ctx, s, t) {
    const x0 = 220, w = 360, y = 478, h = 18;
    ctx.save();
    K.rr(ctx, x0, y, w, h, 9); ctx.fillStyle = 'rgba(10,5,50,.6)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
    if (s.boss) {
      const f = clamp(s.boss.hp / BOSS_HP, 0, 1);
      if (f > 0) { K.rr(ctx, x0 + 2, y + 2, (w - 4) * f, h - 4, 7); ctx.fillStyle = '#ffb703'; ctx.fill(); }
      K.text(ctx, 'Asteroide gigante', x0 + w / 2, y + h / 2 + 1, { size: 18, color: '#fff', stroke: 'rgba(40,10,70,.85)', strokeW: 4, weight: 700 });
    } else {
      const f = clamp(s.dist / FLY, 0, 1);
      if (f > 0.01) { K.rr(ctx, x0 + 2, y + 2, Math.max(14, (w - 4) * f), h - 4, 7); const g2 = ctx.createLinearGradient(x0, 0, x0 + w, 0); g2.addColorStop(0, '#5ee7ff'); g2.addColorStop(1, '#c58bff'); ctx.fillStyle = g2; ctx.fill(); }
      [SECTOR2, SECTOR3].forEach(d => { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(x0 + w * d / FLY, y + h / 2, 3, 0, TAU); ctx.fill(); });
      K.text(ctx, '🚀', x0 + w * f, y + h / 2 + 1, { size: 24 });
      K.text(ctx, '🌑', x0 + w + 22, y + h / 2 + 1, { size: 24 });
    }
    ctx.restore();
  }

  // ---------- juego ----------
  return K.start({
    id: 'nave-exploradora', title: 'Nave exploradora', typing: false,
    best: { key: 'naveHighScore', nameKey: 'naveHighScoreName' },
    init: () => ({
      x: 120, y: 250, vx: 0, vy: 0, spd: 150, scroll: 0, dist: 0, sector: 1, lives: 3, inv: 0, cool: 0, score: 0, crystals: 0,
      items: [], rays: [], boss: null, phase: 'fly', won: false, out: false, nextWave: 260, crystT: 3, pt: null, mood: 'happy', moodT: 0,
      stars: makeStars(), hint: 8
    }),
    update(s, dt, g) {
      s.hint = Math.max(0, s.hint - dt);
      s.inv = Math.max(0, s.inv - dt); s.cool = Math.max(0, s.cool - dt);
      s.moodT -= dt; if (s.moodT <= 0 && s.lives > 0) s.mood = 'happy';
      if (!g.pointer.down) s.pt = null;

      // velocidad del escenario
      const prog = clamp(s.dist / FLY, 0, 1);
      const want = s.phase === 'fly' ? 150 + 60 * prog : 150;
      s.spd += (want - s.spd) * Math.min(1, 3 * dt);
      s.scroll += s.spd * dt;

      // nave
      const key = (a, b) => (g.isDown(a) || g.isDown(b)) ? 1 : 0;
      let tx = (key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA')) * 320, ty = (key('ArrowDown', 'KeyS') - key('ArrowUp', 'KeyW')) * 320;
      if (s.pt) { tx = clamp((s.pt.x - s.x) * 6, -330, 330); ty = clamp((s.pt.y - s.y) * 6, -330, 330); }
      if (s.out) { tx = 0; ty = 40; }
      s.vx += (tx - s.vx) * Math.min(1, 8 * dt); s.vy += (ty - s.vy) * Math.min(1, 8 * dt);
      s.x = clamp(s.x + s.vx * dt, X_MIN, X_MAX); s.y = clamp(s.y + s.vy * dt, Y_MIN, Y_MAX);
      if (!s.out && !s.won && s.cool <= 0 && (g.isDown('Space') || s.pt)) fire(g, s);

      // avance de la misión
      if (s.phase === 'fly') {
        s.dist += s.spd * dt;
        const sec = s.dist < SECTOR2 ? 1 : s.dist < SECTOR3 ? 2 : 3;
        if (sec !== s.sector) { s.sector = sec; g.fx.float(W / 2, 190, `¡Sector ${sec}!`, '#fff7b0', 42); g.sound.play('great'); }
        s.nextWave -= s.spd * dt;
        if (s.nextWave <= 0 && s.dist < FLY - 400) spawnWave(s);
        if (s.dist >= FLY) {
          s.phase = 'boss'; s.boss = makeBoss();
          g.fx.float(W / 2, 190, '¡Asteroide gigante!', '#ffd1cc', 42); g.sound.play('tick');
        }
      }

      // jefe
      const b = s.boss;
      if (b) {
        b.t += dt; b.flash = Math.max(0, b.flash - dt);
        if (b.state === 'enter') { b.x = Math.max(BOSS_X, b.x - 140 * dt); if (b.x <= BOSS_X) b.state = 'fight'; }
        else if (b.state === 'fight') {
          b.y = 250 + Math.sin(b.t * 0.9) * 100;
          b.rockT -= dt;
          if (b.rockT <= 0) { volley(g, s, b); b.rockT = lerp(2.1, 1.2, 1 - b.hp / BOSS_HP); }
          s.crystT -= dt;
          if (s.crystT <= 0) { s.crystT = 3.2; s.items.push(makeCrystal(W + 40, K.pick(LANES))); if (s.lives < 3 && Math.random() < 0.3) s.items.push({ k: 'heart', x: W + 90, y: K.pick(LANES), r: 22, ph: 0 }); }
        } else if (b.state === 'dissolve') {
          b.dis += dt; b.dustT -= dt;
          if (b.dustT <= 0) { b.dustT = 0.14; dust(g, b.x + K.rnd(-50, 50), b.y + K.rnd(-50, 50), 8); }
          if (b.dis >= 1.6) { s.boss = null; }
        }
      }

      // objetos
      for (let i = s.items.length - 1; i >= 0; i--) {
        const o = s.items[i];
        if (o.k === 'rock') { o.x -= (s.spd + o.vx) * dt; o.y += o.vy * dt; o.rot += o.vr * dt; o.flash = Math.max(0, o.flash - dt); }
        else if (o.k === 'ufo') {
          o.age += dt; o.flash = Math.max(0, o.flash - dt);
          if (o.happy) { o.y -= 120 * dt; o.x -= s.spd * 0.4 * dt; }
          else { o.x -= (s.spd + 50) * dt; o.y = clamp(o.by + Math.sin(o.age * 2.2 + o.ph) * 60, 84, 430); }
        } else o.x -= s.spd * dt;
        if (o.x < -100 || o.y < -80 || o.y > H + 80) { s.items.splice(i, 1); continue; }
        if (s.out || s.won) continue;
        const d = Math.hypot(o.x - (s.x + 6), o.y - s.y);
        if (o.k === 'gem' && d < 40) {
          s.items.splice(i, 1); s.crystals++; s.score += 10; s.mood = 'cheer'; s.moodT = 0.5;
          g.fx.burst(o.x, o.y, { colors: o.c.concat(['#fff']), count: 8, shape: 's', size: 10, gravity: 0 });
          g.fx.float(o.x, o.y - 14, '+10', '#fff7b0', 24); g.sound.play('good');
        } else if (o.k === 'heart' && d < 42) {
          s.items.splice(i, 1); s.lives = Math.min(3, s.lives + 1); s.mood = 'cheer'; s.moodT = 0.7;
          g.fx.burst(o.x, o.y, { colors: ['#ff5d73', '#ff9ff3', '#fff'], count: 12 }); g.fx.float(o.x, o.y - 14, '¡Escudo extra!', '#ffd1e6', 24); g.sound.play('great');
        } else if (o.k === 'rock' && s.inv <= 0 && d < o.r * 0.85 + 20) {
          crushRock(g, s, o, false); s.items.splice(i, 1); hurt(g, s);
        } else if (o.k === 'ufo' && !o.happy && s.inv <= 0 && d < 44) {
          o.happy = true; hurt(g, s);
        }
      }

      // rayos de luz
      for (let i = s.rays.length - 1; i >= 0; i--) {
        const r = s.rays[i]; r.x += 760 * dt;
        let used = false;
        for (let j = s.items.length - 1; j >= 0 && !used; j--) {
          const o = s.items[j];
          if (o.k === 'rock') {
            if (Math.abs(o.y - r.y) < o.r * 0.9 + 4 && o.x - o.r < r.x + 70 && o.x + o.r > r.x) {
              used = true; o.hp--; o.flash = 0.15;
              if (o.hp <= 0) { crushRock(g, s, o, true); s.items.splice(j, 1); }
              else { g.fx.burst(r.x + 70, r.y, { colors: DUST, count: 6, shape: 's', size: 8, gravity: 0 }); g.sound.play('tick'); }
            }
          } else if (o.k === 'ufo' && !o.happy) {
            if (Math.abs(o.y - r.y) < 30 && o.x - 32 < r.x + 70 && o.x + 32 > r.x) {
              used = true; o.happy = true; s.score += 25;
              s.items.push(makeCrystal(o.x, o.y));
              g.fx.burst(o.x, o.y, { colors: ['#7be0a0', '#fff', '#ffd23f'], count: 14, shape: 's', size: 10, gravity: 0 });
              g.fx.float(o.x, o.y - 40, '¡Ya sonríe! +25', '#d3ffe0', 24); g.sound.play('great');
            }
          }
        }
        if (!used && b && b.state !== 'dissolve') {
          if (Math.hypot(r.x + 60 - b.x, r.y - b.y) < BOSS_R + 6) {
            used = true; b.hp--; b.flash = 0.2; s.score += 5;
            g.fx.burst(r.x + 66, r.y, { colors: DUST, count: 10, shape: 's', size: 10, gravity: 0 }); g.sound.play('pop');
            if (b.hp <= 0 && !s.won) bossDown(g, s, b);
          }
        }
        if (used || r.x > W + 80) s.rays.splice(i, 1);
      }
    },
    onPointer(type, x, y, s) {
      if (type === 'down' || type === 'move') s.pt = { x, y };
      else if (type === 'up') s.pt = null;
    },
    render(ctx, s, g) {
      const t = g.t;
      drawBackground(ctx, s, t);
      s.items.forEach(o => {
        if (o.x > W + 120) return;
        if (o.k === 'rock') drawRock(ctx, o, s);
        else if (o.k === 'gem') drawGem(ctx, o, t);
        else if (o.k === 'ufo') drawUfo(ctx, o, t);
        else if (o.k === 'heart') { ctx.save(); ctx.translate(o.x, o.y + Math.sin(t * 4 + o.ph) * 3); K.heart(ctx, 0, 0, 40, '#ff5d73', '#a8243b'); ctx.restore(); }
      });
      if (s.boss) drawBoss(ctx, s.boss, s, t);
      s.rays.forEach(r => drawRay(ctx, r));
      if (s.hint > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
        K.rr(ctx, 40, 436, 690, 34, 17); ctx.fillStyle = 'rgba(20,10,80,.7)'; ctx.fill(); ctx.restore();
        K.text(ctx, '← ↑ ↓ → o WASD pilotan · Espacio lanza el rayo de luz · ¡o arrastra!', 385, 454, { size: 19, color: '#fff', alpha: Math.min(1, s.hint) });
      }
      const near = s.items.some(o => (o.k === 'rock' || (o.k === 'ufo' && !o.happy)) && o.x > s.x && o.x < s.x + 170 && Math.abs(o.y - s.y) < 70);
      drawShip(ctx, s, t, near);
      drawProgress(ctx, s, t);
      g.ui.hud({ score: s.score, level: `Sector ${s.sector}`, lives: s.lives, maxLives: 3, best: g.bestValue || undefined });
    }
  });
};
