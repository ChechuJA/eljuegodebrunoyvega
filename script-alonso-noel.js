// Alonso Noel: Papá Noel, Bruno y Vega reparten regalos desde el trineo apuntando a las chimeneas.
window.registerGame = function () {
  const K = GameKit, A = K.art, adv = K.adv;
  const { W, TAU, clamp, lerp, rnd, rint, pick, rr, text, easeOutBack } = K;

  const RX = 198, SX = 170, T_FLY = 0.85, GRAV = 500, MARK_Y = 335, MIN_M = 320, MAX_M = 690, GROUND = 440;
  const DURATION = 75, COOLDOWN = 0.7, WIN_MIN = 6, STAR2 = 18, STAR3 = 30;
  const WALLS = ['#f7d9a8', '#cfe6f5', '#f4c6cf', '#d7ecc4', '#f1e0b8', '#d9cff2'];
  const ROOFS = ['#b23a48', '#3d6fb4', '#2f8f5b', '#8a5a9e', '#c2692b'];
  const RIBBONS = ['#e8312f', '#ffd23f', '#339af0', '#51cf66', '#ff8fab'];

  // ---------- fondo en caché ----------
  function skyLayer(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, '#0e1a4f'); g.addColorStop(0.55, '#2c3b8f'); g.addColorStop(1, '#7b6fc4');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const rand = A.seeded(5);
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.5})`; c.beginPath(); c.arc(rand() * w, rand() * 250, 0.8 + rand() * 1.4, 0, TAU); c.fill(); }
  }
  function ridge(c, w, h, base, waves, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) { let y = base; for (const [k, a, p] of waves) y -= a * Math.sin(TAU * k * x / w + p); c.lineTo(x, y); }
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function pineSnow(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#3a2a24'; c.fillRect(-3, -8, 6, 10);
    [[0, 28, 22], [-14, 21, 19], [-27, 14, 16]].forEach(([dy, hw, hh]) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(-hw, dy - 6); c.lineTo(0, dy - 6 - hh - 10); c.lineTo(hw, dy - 6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(-hw * 0.55, dy - 6 - hh * 0.45); c.lineTo(0, dy - 6 - hh - 10); c.lineTo(hw * 0.55, dy - 6 - hh * 0.45); c.quadraticCurveTo(0, dy - 6 - hh * 0.2, -hw * 0.55, dy - 6 - hh * 0.45); c.fill();
    });
    c.restore();
  }
  function farLayer(c, w, h) {
    ridge(c, w, h, 150, [[2, 40, 1], [5, 18, 0.2], [9, 8, 2]], '#5a63b0');
    c.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; c.beginPath(); c.moveTo(x - 46, 150 - 40 * Math.sin(TAU * 2 * x / w + 1)); c.lineTo(x, 70); c.lineTo(x + 46, 150); c.closePath(); }
    ridge(c, w, h, 190, [[3, 26, 2], [6, 10, 0.7]], '#444d9c');
  }
  function midLayer(c, w, h) {
    const rand = A.seeded(9);
    ridge(c, w, h, 110, [[3, 16, 1.2], [7, 7, 0.3]], '#e9efff');
    for (let i = 0; i < 26; i++) pineSnow(c, 20 + rand() * (w - 40), 126 + rand() * 20, 0.5 + rand() * 0.3, pick(['#244a4f', '#2b5a55', '#1f3f4d']));
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 175 + rand() * 50, y = 134 + rand() * 6, hw = 34 + rand() * 20, hh = 22 + rand() * 12;
      c.fillStyle = '#c9d1f0'; c.fillRect(x, y - hh, hw, hh); c.fillStyle = '#7e86c4'; c.beginPath(); c.moveTo(x - 4, y - hh); c.lineTo(x + hw / 2, y - hh - 16); c.lineTo(x + hw + 4, y - hh); c.closePath(); c.fill();
      c.fillStyle = '#ffd666'; c.fillRect(x + hw * 0.22, y - hh * 0.7, 7, 8); c.fillRect(x + hw * 0.6, y - hh * 0.7, 7, 8);
    }
  }
  function groundLayer(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dfe8fb'); g.addColorStop(1, '#b8c6ee');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) c.lineTo(x, 10 + 5 * Math.sin(TAU * 2 * x / w) + 3 * Math.sin(TAU * 5 * x / w));
    c.lineTo(w, h); c.closePath(); c.fill();
    c.fillStyle = 'rgba(120,140,210,.28)'; const rand = A.seeded(3);
    for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(rand() * w, 22 + rand() * 34, 14 + rand() * 24, 3 + rand() * 3, 0, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 20; i++) { c.beginPath(); c.arc(rand() * w, 14 + rand() * 40, 1.6, 0, TAU); c.fill(); }
  }
  const SKY = adv.layer(W, 500, skyLayer);
  const FAR = adv.layer(1600, 230, farLayer);
  const MID = adv.layer(1600, 170, midLayer);
  const GROUND_L = adv.layer(400, 80, groundLayer);
  const TWINKLE = (() => { const r = A.seeded(14), a = []; for (let i = 0; i < 18; i++) a.push({ x: r() * W, y: 20 + r() * 220, ph: r() * TAU }); return a; })();

  // ---------- dibujo de personajes y casas ----------
  function drawReindeer(c, x, y, t, ph) {
    const gal = Math.sin(t * 8 + ph);
    c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round';
    [[-18, 1], [-12, -1], [14, -1], [20, 1]].forEach(([lx, d], i) => {
      const sw = Math.sin(t * 8 + ph + i * 1.6) * 9;
      c.strokeStyle = i % 2 ? '#6b4426' : '#8a5a35'; c.lineWidth = 5; c.beginPath(); c.moveTo(lx, 8); c.lineTo(lx + sw * 0.6 * d, 20); c.lineTo(lx + sw, 28 - Math.max(0, -sw) * 0.5); c.stroke();
      c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc(lx + sw, 29 - Math.max(0, -sw) * 0.5, 3, 0, TAU); c.fill();
    });
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-27, -2, 5, 4, 0.5, 0, TAU); c.fill();
    const bg = c.createLinearGradient(0, -12, 0, 14); bg.addColorStop(0, '#a46a3c'); bg.addColorStop(1, '#7a4a28');
    c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, 28, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#f0d9b5'; c.beginPath(); c.ellipse(2, 7, 17, 5, 0, 0, TAU); c.fill();
    c.fillStyle = '#8a5a35'; c.beginPath(); c.moveTo(16, -8); c.lineTo(34, -26 + gal * 1.5); c.lineTo(38, -16 + gal * 1.5); c.lineTo(24, 4); c.closePath(); c.fill();
    c.fillStyle = '#d93a3a'; c.beginPath(); c.moveTo(18, -6); c.lineTo(30, -18); c.lineTo(34, -10); c.lineTo(22, 2); c.closePath(); c.fill();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(22, -4); c.lineTo(32, -14); c.stroke();
    c.fillStyle = '#c04040'; c.beginPath(); c.moveTo(20, 2); c.quadraticCurveTo(10, 8 + gal * 2, 4, 14 + gal * 3); c.lineTo(8, 16 + gal * 3); c.quadraticCurveTo(14, 8, 24, 4); c.fill();
    c.save(); c.translate(38, -30 + gal * 1.5);
    c.fillStyle = '#9a6035'; c.beginPath(); c.ellipse(0, 0, 13, 9, 0.2, 0, TAU); c.fill();
    c.fillStyle = '#7a4a28'; c.beginPath(); c.ellipse(-6, -7, 3, 6, -0.6, 0, TAU); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(11, 2, 3.4, 2.6, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(1, -2, 3, 0, TAU); c.fill(); c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(2, -2, 1.6, 0, TAU); c.fill();
    c.strokeStyle = '#d9b27a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-4, -9); c.lineTo(-8, -24); c.moveTo(-7, -17); c.lineTo(-14, -20); c.moveTo(-8, -24); c.lineTo(-4, -30);
    c.moveTo(2, -9); c.lineTo(6, -22); c.moveTo(5, -16); c.lineTo(12, -18); c.stroke();
    c.restore(); c.restore();
  }
  function drawSleigh(c, x, y, t, s, g) {
    const bob = Math.sin(t * 1.6) * 5, tilt = Math.sin(t * 1.6 + 1) * 0.03;
    c.save(); c.translate(x, y + bob); c.rotate(tilt);
    [[92, -8, 0], [150, 2, 1.4]].forEach(([dx, dy, ph]) => {
      c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(56, 0); c.quadraticCurveTo(dx - 20, dy + 12, dx - 12, dy + 2); c.stroke();
      drawReindeer(c, dx + 8, dy + Math.sin(t * 3 + ph) * 4, t, ph);
    });
    c.fillStyle = '#c9a36a'; c.beginPath(); c.ellipse(-42, -8, 22, 20, -0.3, 0, TAU); c.fill();
    c.fillStyle = '#b08850'; c.beginPath(); c.ellipse(-48, -12, 8, 12, -0.3, 0, TAU); c.fill();
    RIBBONS.slice(0, 3).forEach((col, i) => { c.fillStyle = col; rr(c, -56 + i * 14, -34 - (i % 2) * 5, 14, 14, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(-50 + i * 14, -34 - (i % 2) * 5, 2, 14); });
    A.mascot(c, 'bruno', -34, -22, 14, { mood: s.mood, t, body: false, look: 0.9 });
    A.mascot(c, 'vega', -10, -26, 14, { mood: s.mood, t, body: false, look: 0.9 });
    c.fillStyle = '#d62d2d'; rr(c, 14, -24, 30, 26, 10); c.fill();
    c.fillStyle = '#fff'; c.fillRect(14, -6, 30, 4);
    c.fillStyle = '#ffd3ad'; c.beginPath(); c.arc(30, -36, 13, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(30, -30, 13, 0.2, Math.PI - 0.2); c.arc(24, -28, 6, 0, TAU); c.arc(36, -28, 6, 0, TAU); c.fill();
    c.fillStyle = '#d62d2d'; c.beginPath(); c.moveTo(16, -40); c.quadraticCurveTo(30, -64, 48, -42); c.lineTo(46, -38); c.quadraticCurveTo(30, -46, 18, -36); c.closePath(); c.fill();
    c.fillStyle = '#fff'; rr(c, 15, -42, 32, 7, 3); c.fill(); c.beginPath(); c.arc(50, -44, 5, 0, TAU); c.fill();
    c.fillStyle = '#1b1b1b'; c.beginPath(); c.arc(34, -39, 1.8, 0, TAU); c.arc(25, -39, 1.8, 0, TAU); c.fill();
    c.fillStyle = '#f08a8a'; c.beginPath(); c.arc(30, -34, 3, 0, TAU); c.fill();
    const wv = Math.sin(t * 6) * 0.4; c.strokeStyle = '#d62d2d'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, -18); c.lineTo(52, -32 + wv * 8); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(53, -34 + wv * 8, 4.5, 0, TAU); c.fill();
    const body = c.createLinearGradient(0, -6, 0, 24); body.addColorStop(0, '#e8453c'); body.addColorStop(1, '#a8242e');
    c.fillStyle = body; c.beginPath(); c.moveTo(-50, -14); c.quadraticCurveTo(-52, 22, -22, 24); c.lineTo(36, 24); c.quadraticCurveTo(60, 22, 66, -12); c.quadraticCurveTo(46, -4, 32, -3); c.lineTo(-30, -3); c.quadraticCurveTo(-42, -4, -50, -14); c.closePath(); c.fill();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(0, 2, 36, 3, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, 34); c.lineTo(54, 34); c.quadraticCurveTo(76, 34, 72, 12); c.stroke();
    c.lineWidth = 3; [-28, 34].forEach((sx) => { c.beginPath(); c.moveTo(sx, 22); c.lineTo(sx, 34); c.stroke(); });
    c.restore();
  }
  function drawHouse(c, h, t) {
    const top = GROUND - h.bh, cx = h.x + h.chimDx;
    c.fillStyle = 'rgba(0,0,40,.18)'; c.beginPath(); c.ellipse(h.x + h.w / 2, GROUND + 4, h.w * 0.62, 8, 0, 0, TAU); c.fill();
    if (h.tree) {
      c.save(); c.translate(h.x + h.w + 16, GROUND + 4); c.fillStyle = '#2f6b45'; c.beginPath(); c.moveTo(-18, 0); c.lineTo(0, -62); c.lineTo(18, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(-8, -34); c.lineTo(0, -62); c.lineTo(8, -34); c.quadraticCurveTo(0, -28, -8, -34); c.fill();
      for (let i = 0; i < 6; i++) { c.fillStyle = RIBBONS[(i + Math.floor(t * 2)) % 5]; c.beginPath(); c.arc(-9 + (i % 3) * 9 + (i > 2 ? 4 : 0), -14 - i * 7, 2.6, 0, TAU); c.fill(); }
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -64, 4, 0, TAU); c.fill(); c.restore();
    }
    const gx = cx - 12;
    c.fillStyle = h.gold ? '#e0a800' : '#a3473a'; c.fillRect(gx, h.mouthY, 24, top - h.mouthY + 8);
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(gx + 14, h.mouthY, 10, top - h.mouthY + 8);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let y = h.mouthY + 10; y < top; y += 10) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx + 24, y); c.stroke(); }
    c.fillStyle = h.gold ? '#fff0a8' : '#e8e8f4'; rr(c, gx - 4, h.mouthY - 5, 32, 8, 3); c.fill();
    c.fillStyle = '#2a1a1a'; c.beginPath(); c.ellipse(cx, h.mouthY - 1, 10, 3, 0, 0, TAU); c.fill();
    if (h.gold) { c.fillStyle = `rgba(255,230,120,${0.25 + 0.15 * Math.sin(t * 5)})`; c.beginPath(); c.arc(cx, h.mouthY - 2, 30, 0, TAU); c.fill(); }
    for (let i = 0; i < 3; i++) { const k = ((t * 0.5 + i / 3 + h.ph) % 1); c.fillStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx + Math.sin(k * 5 + i) * 6 + k * 14, h.mouthY - 8 - k * 40, 5 + k * 8, 0, TAU); c.fill(); }
    c.fillStyle = h.wall; rr(c, h.x, top, h.w, h.bh + 6, 6); c.fill();
    c.fillStyle = 'rgba(0,0,0,.08)'; for (let y = top + 12; y < GROUND; y += 12) c.fillRect(h.x, y, h.w, 2);
    const rh = 34;
    c.fillStyle = h.roof; c.beginPath(); c.moveTo(h.x - 10, top + 2); c.lineTo(h.x + h.w / 2, top - rh); c.lineTo(h.x + h.w + 10, top + 2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(h.x + h.w / 2, top - rh); c.lineTo(h.x + h.w + 10, top + 2); c.lineTo(h.x + h.w / 2, top + 2); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(h.x - 12, top + 4); c.lineTo(h.x + h.w / 2, top - rh - 4); c.lineTo(h.x + h.w + 12, top + 4);
    for (let i = 0; i <= 8; i++) { const u = 1 - i / 8; c.quadraticCurveTo(h.x + h.w * u + 8, top + 13, h.x + h.w * (u - 1 / 16), top + 8 + (i % 2) * 3); }
    c.closePath(); c.fill();
    for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, bx = h.x + 2 + u * (h.w - 4), by = top + 9 + Math.sin(u * Math.PI) * 5; c.fillStyle = RIBBONS[(i + Math.floor(t * 2.2)) % 5]; c.beginPath(); c.arc(bx, by, 3.2, 0, TAU); c.fill(); }
    const lit = h.flash > 0 ? 1 : 0.8;
    [h.w * 0.2, h.w * 0.62].forEach((wx) => {
      const gl = c.createLinearGradient(0, top + 14, 0, top + 40); gl.addColorStop(0, '#fff2a8'); gl.addColorStop(1, '#ffc24a');
      c.globalAlpha = lit; c.fillStyle = gl; rr(c, h.x + wx, top + 14, 22, 26, 4); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = '#7a5a3a'; c.lineWidth = 2; c.strokeRect(h.x + wx, top + 14, 22, 26); c.beginPath(); c.moveTo(h.x + wx + 11, top + 14); c.lineTo(h.x + wx + 11, top + 40); c.moveTo(h.x + wx, top + 27); c.lineTo(h.x + wx + 22, top + 27); c.stroke();
    });
    c.fillStyle = '#7a4b2a'; rr(c, h.x + h.w * 0.42, GROUND - 30, 18, 32, 5); c.fill();
    if (h.flash > 0) { const k = h.flash; c.fillStyle = `rgba(255,240,150,${0.5 * k})`; c.beginPath(); c.arc(h.x + h.w / 2, top + 26, 50 * (1.3 - k * 0.3), 0, TAU); c.fill(); }
  }
  function drawGift(c, col, r, rot) {
    c.save(); c.rotate(rot); c.fillStyle = col; rr(c, -r, -r, r * 2, r * 2, 3); c.fill();
    c.fillStyle = '#fff'; c.fillRect(-r, -2, r * 2, 4); c.fillRect(-2, -r, 4, r * 2);
    c.beginPath(); c.arc(-3, -r, 3.4, 0, TAU); c.arc(3, -r, 3.4, 0, TAU); c.fill(); c.restore();
  }

  // ---------- lógica ----------
  const DENSITY_GAP = [38, 90];
  function makeHouse(s, x) {
    const w = rint(104, 146), bh = rint(60, 84), fr = Math.random() < 0.5 ? 0.25 : 0.72;
    const top = GROUND - bh, roofAt = 34 * (1 - Math.abs(2 * fr - 1));
    const h = { x, w, bh, wall: pick(WALLS), roof: pick(ROOFS), chimDx: w * fr, mouthY: top - roofAt - rint(12, 24), gold: false, done: false, flash: 0, tree: Math.random() < 0.35, ph: Math.random() };
    s.count++; if (s.count > 2 && s.count % 6 === 0) h.gold = true;
    s.houses.push(h);
    s.nextX = x + w + (h.tree ? 40 : 0) + rint(DENSITY_GAP[0], DENSITY_GAP[1]);
  }
  function aimInfo(s) {
    const ry = s.sleighY + 42, vx = (s.markX - RX) / T_FLY, vy = ((MARK_Y - ry) - 0.5 * GRAV * T_FLY * T_FLY) / T_FLY;
    return { ry, vx, vy };
  }
  function throwGift(g, s) {
    if (s.cool > 0) return;
    const a = aimInfo(s); s.cool = COOLDOWN;
    s.gifts.push({ wx: s.scroll + RX, wy: a.ry, vx: a.vx, vy: a.vy, rot: 0, col: pick(RIBBONS), age: 0 });
    g.sound.play('whoosh'); s.mood = 'cheer'; s.moodT = 0.4;
    g.fx.burst(RX, a.ry, { colors: ['#fff', '#ffe066'], count: 6, speed: 60, life: 0.4, gravity: 0, size: 4 });
  }
  function deliver(g, s, h, gift) {
    h.done = true; h.flash = 1; s.delivered++;
    const base = 10 + 2 * Math.min(s.combo, 5), pts = h.gold ? base * 2 : base;
    s.combo++; s.score += pts;
    const sx = h.x + h.chimDx - s.scroll;
    g.fx.burst(sx, h.mouthY, { colors: ['#ffe066', '#fff', '#ff8fab', '#74c0fc'], count: h.gold ? 30 : 16, speed: 130, life: 0.8, gravity: 120 });
    g.fx.float(sx, h.mouthY - 24, '+' + pts + (h.gold ? ' ¡Dorada!' : ''), '#ffe066', h.gold ? 34 : 30);
    if (s.combo >= 3 && s.combo % 3 === 0) g.fx.float(W / 2, 190, '¡Racha de ' + s.combo + '!', '#fff', 34);
    g.sound.play(h.gold ? 'great' : 'good'); s.mood = 'cheer'; s.moodT = 1; s.hoT = 1.1;
    if (h.gold) g.fx.confetti({ count: 30 });
    gift.gone = true;
  }
  function missGift(g, s, gift) {
    gift.gone = true; s.combo = 0; s.mood = 'wow'; s.moodT = 0.7;
    const sx = gift.wx - s.scroll;
    g.fx.burst(sx, Math.min(gift.wy, 436), { colors: ['#fff', '#dbe4ff'], count: 10, speed: 70, life: 0.6, gravity: 120, size: 5 });
    g.fx.float(sx, Math.min(gift.wy, 436) - 20, '¡Casi!', '#dbe4ff', 22);
    g.sound.play('tick');
  }
  function finishRun(g, s) {
    const win = s.delivered >= WIN_MIN, stars = !win ? 0 : 1 + (s.delivered >= STAR2 ? 1 : 0) + (s.delivered >= STAR3 ? 1 : 0);
    g.finish({
      title: win ? '¡Feliz Navidad!' : '¡Casi!', subtitle: win ? 'Todos los niños tienen su regalo.' : 'Pon la mira sobre una chimenea y lanza.',
      stars, score: s.score, scoreLabel: 'Puntos', stats: [['Regalos entregados', s.delivered]], win
    });
  }

  return K.start({
    id: 'alonso-noel',
    title: 'Alonso Noel',
    best: { key: 'alonsoNoelHigh', nameKey: 'alonsoNoelHighName' },
    init: () => {
      const s = {
        scroll: 0, speed: 92, houses: [], gifts: [], count: 0, nextX: 420, left: DURATION, score: 0, delivered: 0, combo: 0, cool: 0,
        markX: 470, sleighY: 118, mood: 'happy', moodT: 0, hoT: 0, endT: -1, clock: 0,
        flakes: Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * 500, r: 1 + Math.random() * 2.4, v: 24 + Math.random() * 40, ph: Math.random() * TAU })),
        tip: { str: 'Pon la mira sobre una chimenea y pulsa Espacio', t: 7 }
      };
      while (s.nextX < W + 400) makeHouse(s, s.nextX);
      return s;
    },
    onKey(e, s, g) {
      if (s.endT >= 0) return;
      if (e.code === 'Space' || e.code === 'Enter') throwGift(g, s);
    },
    onPointer(type, x, y, s, g) {
      if (s.endT >= 0) return;
      if (type === 'move' || type === 'down') s.markX = clamp(x, MIN_M, MAX_M);
      if (type === 'down') throwGift(g, s);
    },
    update(s, dt, g) {
      s.clock += dt;
      s.speed = lerp(92, 125, 1 - s.left / DURATION);
      if (s.endT < 0) s.left -= dt;
      s.scroll += s.speed * dt;
      s.cool = Math.max(0, s.cool - dt); s.hoT = Math.max(0, s.hoT - dt);
      s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy';
      if (s.tip) { s.tip.t -= dt; if (s.tip.t <= 0) s.tip = null; }
      s.sleighY = 118 + Math.sin(s.clock * 1.6) * 5;
      const dir = (g.isDown('ArrowUp') || g.isDown('KeyW') ? 1 : 0) - (g.isDown('ArrowDown') || g.isDown('KeyS') ? 1 : 0);
      if (dir) s.markX = clamp(s.markX + dir * 230 * dt, MIN_M, MAX_M);
      while (s.nextX < s.scroll + W + 400) makeHouse(s, s.nextX);
      s.houses = s.houses.filter((h) => h.x + h.w + 80 > s.scroll);
      for (const h of s.houses) h.flash = Math.max(0, h.flash - dt * 1.6);
      for (const f of s.flakes) { f.y += f.v * dt; f.x += Math.sin(s.clock + f.ph) * 10 * dt - s.speed * 0.25 * dt; if (f.y > 500) { f.y = -4; f.x = Math.random() * W; } if (f.x < -4) f.x = W + 4; }

      for (const gf of s.gifts) {
        const py = gf.wy;
        gf.age += dt; gf.vy += GRAV * dt; gf.wx += gf.vx * dt; gf.wy += gf.vy * dt; gf.rot += dt * 5;
        if (Math.random() < dt * 30) g.fx.burst(gf.wx - s.scroll, gf.wy, { colors: ['#fff', '#ffe066'], count: 1, speed: 20, life: 0.4, gravity: 0, size: 3 });
        for (const h of s.houses) {
          if (h.done || gf.gone) continue;
          const cx = h.x + h.chimDx;
          if (py < h.mouthY && gf.wy >= h.mouthY && Math.abs(gf.wx - cx) < 34) deliver(g, s, h, gf);
        }
        if (!gf.gone && gf.wy >= GROUND - 6) missGift(g, s, gf);
      }
      s.gifts = s.gifts.filter((gf) => !gf.gone);
      if (s.left <= 0 && s.endT < 0) { s.endT = 0; s.left = 0; }
      if (s.endT >= 0) { s.endT += dt; if (s.gifts.length === 0 && s.endT > 0.8 || s.endT > 2) finishRun(g, s); }
    },
    render(ctx, s, g) {
      ctx.drawImage(SKY.c, 0, 0, W, 500);
      TWINKLE.forEach((st) => { const a = 0.5 + 0.5 * Math.sin(g.t * 2.2 + st.ph); ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * a})`; ctx.beginPath(); ctx.arc(st.x, st.y, 1.5 + a * 1.6, 0, TAU); ctx.fill(); });
      A.moon(ctx, 110, 92, 38);
      adv.tile(ctx, FAR, s.scroll * 0.06, 150);
      adv.tile(ctx, MID, s.scroll * 0.25, 290);
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (const f of s.flakes) if (f.r < 1.8) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(-s.scroll, 0);
      for (const h of s.houses) drawHouse(ctx, h, g.t);
      ctx.restore();
      adv.tile(ctx, GROUND_L, s.scroll, 430);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 490, W, 10);

      const info = aimInfo(s);
      if (s.endT < 0) {
        ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.85)';
        for (let i = 1; i <= 10; i++) { const tt = T_FLY * i / 10; ctx.beginPath(); ctx.arc(RX + info.vx * tt, info.ry + info.vy * tt + 0.5 * GRAV * tt * tt, i === 10 ? 0 : 3, 0, TAU); ctx.fill(); }
        const pulse = 1 + 0.08 * Math.sin(g.t * 6);
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(s.markX, MARK_Y, 36 * pulse, 14 * pulse, 0, 0, TAU); ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(s.markX - 46, MARK_Y); ctx.lineTo(s.markX - 22, MARK_Y); ctx.moveTo(s.markX + 22, MARK_Y); ctx.lineTo(s.markX + 46, MARK_Y); ctx.stroke();
        ctx.restore();
      }
      drawSleigh(ctx, SX, 118, s.clock, s, g);
      if (s.hoT > 0) adv.bubble(ctx, '¡Ho, ho, ho!', SX + 30, 60, { size: 20, tail: -4 });
      for (const gf of s.gifts) { ctx.save(); ctx.translate(gf.wx - s.scroll, gf.wy); drawGift(ctx, gf.col, 8, gf.rot); ctx.restore(); }
      ctx.fillStyle = '#fff';
      for (const f of s.flakes) if (f.r >= 1.8) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill(); }

      g.ui.hud({ score: s.score, level: '🎁 ' + s.delivered, time: s.left, best: g.bestValue || undefined });
      const rdy = 1 - s.cool / COOLDOWN;
      rr(ctx, 14, 60, 120, 12, 6); ctx.fillStyle = 'rgba(20,30,70,.5)'; ctx.fill();
      rr(ctx, 14, 60, Math.max(12, 120 * rdy), 12, 6); ctx.fillStyle = rdy >= 1 ? '#7be08a' : '#ffd666'; ctx.fill();
      if (s.combo >= 2) text(ctx, 'Racha ×' + s.combo, W - 16, 76, { size: 22, color: '#ffe066', stroke: 'rgba(20,30,70,.7)', strokeW: 5, weight: 700, align: 'right' });
      if (s.tip) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.tip.t / 0.8);
        K.panel(ctx, W / 2 - 290, 160, 580, 44, { fill: 'rgba(20,30,70,.7)', stroke: null, radius: 22, shadow: false });
        text(ctx, s.tip.str, W / 2, 183, { size: 22, color: '#fff', weight: 600 });
        ctx.restore();
      }
    }
  });
};
