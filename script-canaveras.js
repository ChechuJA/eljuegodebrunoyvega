// Cañaveras: Bruno recorre el camino del campo de Cuenca, salta, se agacha y llena su mochila de cosas del campo.
window.registerGame = function () {
  const K = GameKit, A = K.art, adv = K.adv;
  const { W, TAU, clamp, lerp, rnd, rint, pick, rr, text, shade, easeOutBack } = K;

  const GROUND = 432, HX = 170, HS = 1.1, RUN = 75;
  const STAND = 97, DUCK = 78, BRANCH_Y = GROUND - 88;
  const STARS = [500, 1000];

  // ---------- paisaje (capas en caché con desplazamiento parallax) ----------
  function ridge(c, w, h, base, waves, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, ridgeAt(w, base, waves, x));
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function ridgeAt(w, base, waves, x) {
    let y = base; for (const [k, a, p] of waves) y -= a * Math.sin(TAU * k * x / w + p); return y;
  }
  function stripes(c, w, h, path, col, step, slant) {
    c.save(); path(); c.clip(); c.strokeStyle = col; c.lineWidth = 2.2;
    for (let x = -h; x < w + h; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + slant, h); c.stroke(); }
    c.restore();
  }
  function pine(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#6b4a2a'; c.fillRect(-3, -10, 6, 12);
    [[0, 30, 24], [-8, 22, 20], [-16, 16, 15]].forEach(([dy, hw, hh], i) => {
      c.fillStyle = ['#2b6b3a', '#32793f', '#3b8a47'][i];
      c.beginPath(); c.moveTo(-hw, dy - 6); c.lineTo(0, dy - 6 - hh - 12); c.lineTo(hw, dy - 6); c.closePath(); c.fill();
    });
    c.restore();
  }
  function house(c, x, y, w, h, roof) {
    c.fillStyle = '#fff3dd'; c.fillRect(x, y - h, w, h);
    c.fillStyle = 'rgba(120,90,50,.15)'; c.fillRect(x + w * 0.7, y - h, w * 0.3, h);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 3, y - h); c.lineTo(x + w / 2, y - h - w * 0.36); c.lineTo(x + w + 3, y - h); c.closePath(); c.fill();
    c.fillStyle = '#5b7fa6'; c.fillRect(x + w * 0.16, y - h * 0.68, w * 0.18, h * 0.26); c.fillRect(x + w * 0.58, y - h * 0.68, w * 0.18, h * 0.26);
    c.fillStyle = '#8a5a35'; c.fillRect(x + w * 0.4, y - h * 0.4, w * 0.18, h * 0.4);
  }
  function church(c, x, y) {
    c.fillStyle = '#e4d5b2'; c.fillRect(x, y - 78, 26, 78);
    c.fillStyle = '#cdbb94'; c.fillRect(x + 18, y - 78, 8, 78);
    c.fillStyle = '#7b5c47'; c.beginPath(); c.moveTo(x - 3, y - 78); c.lineTo(x + 13, y - 112); c.lineTo(x + 29, y - 78); c.closePath(); c.fill();
    c.fillStyle = '#4a3a2c'; c.beginPath(); c.moveTo(x + 6, y - 50); c.lineTo(x + 6, y - 62); c.quadraticCurveTo(x + 13, y - 72, x + 20, y - 62); c.lineTo(x + 20, y - 50); c.closePath(); c.fill();
    c.strokeStyle = '#4a3a2c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 13, y - 112); c.lineTo(x + 13, y - 124); c.moveTo(x + 9, y - 119); c.lineTo(x + 17, y - 119); c.stroke();
    c.fillStyle = '#efe2c2'; c.fillRect(x - 46, y - 34, 46, 34);
    c.fillStyle = '#b36a45'; c.beginPath(); c.moveTo(x - 50, y - 34); c.lineTo(x - 23, y - 50); c.lineTo(x + 2, y - 34); c.closePath(); c.fill();
    c.fillStyle = '#5b7fa6'; c.fillRect(x - 36, y - 26, 8, 12); c.fillRect(x - 16, y - 26, 8, 12);
  }

  function skyLayer(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, 330);
    g.addColorStop(0, '#6fc0ff'); g.addColorStop(0.6, '#bfe5ff'); g.addColorStop(1, '#fff1cf');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const s = c.createRadialGradient(640, 104, 8, 640, 104, 190);
    s.addColorStop(0, 'rgba(255,252,210,1)'); s.addColorStop(0.3, 'rgba(255,240,160,.6)'); s.addColorStop(1, 'rgba(255,240,160,0)');
    c.fillStyle = s; c.fillRect(420, 0, 380, 300);
    c.fillStyle = '#fff7c4'; c.beginPath(); c.arc(640, 104, 30, 0, TAU); c.fill();
  }
  function farLayer(c, w, h) {
    ridge(c, w, h, 130, [[2, 46, 1], [5, 24, 0.4], [11, 9, 2]], '#a7bcde');
    ridge(c, w, h, 160, [[3, 34, 2], [7, 15, 1], [13, 6, 0.5]], '#bfd0ea');
    const g = c.createLinearGradient(0, 100, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,248,225,.7)');
    c.fillStyle = g; c.fillRect(0, 100, w, h - 100);
  }
  function midLayer(c, w, h) {
    const rand = A.seeded(11);
    const W1 = [[2, 22, 0.5], [4, 10, 1.7]], W2 = [[3, 16, 2.2], [6, 8, 0.3]], W3 = [[2, 14, 4], [5, 7, 1]], W4 = [[3, 10, 1.5], [8, 4, 0.2]];
    const hillPath = (base, waves) => () => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, ridgeAt(w, base, waves, x)); c.lineTo(w, h); c.closePath(); };
    ridge(c, w, h, 92, W1, '#e9c95f'); stripes(c, w, h, hillPath(92, W1), '#f4de8f', 9, 40);
    for (let i = 0; i < 14; i++) { const x = 40 + rand() * (w - 80); if (x > 1000 && x < 1330) continue; pine(c, x, ridgeAt(w, 92, W1, x) + 8, 0.5 + rand() * 0.3); }
    ridge(c, w, h, 126, W2, '#a98be0'); stripes(c, w, h, hillPath(126, W2), '#8d6bd0', 8, 22);
    ridge(c, w, h, 150, W3, '#86b955'); stripes(c, w, h, hillPath(150, W3), '#9ccd68', 10, -26);
    for (let i = 0; i < 12; i++) { const x = 30 + rand() * (w - 60); pine(c, x, ridgeAt(w, 150, W3, x) + 10, 0.55 + rand() * 0.35); }
    ridge(c, w, h, 176, W4, '#d9b84c'); stripes(c, w, h, hillPath(176, W4), '#eccf72', 11, 30);
    // pueblo con iglesia sobre el primer cerro
    const vy = ridgeAt(w, 92, W1, 1150) + 10;
    [[1040, 30, 24, '#c75b3a'], [1076, 26, 30, '#b8512f'], [1104, 34, 22, '#c75b3a'], [1210, 30, 28, '#b8512f'], [1250, 36, 22, '#c75b3a']].forEach(([x, hw, hh, col]) => house(c, x, vy - (x % 7), hw, hh, col));
    church(c, 1176, vy + 4);
    const my = ridgeAt(w, 126, W2, 380) + 8;
    house(c, 360, my, 40, 26, '#b8512f'); house(c, 404, my + 2, 30, 20, '#c75b3a');
  }
  function nearLayer(c, w, h) {
    const rand = A.seeded(33), base = 106;
    for (let i = 0; i < 11; i++) {
      const x = 40 + i * 102 + rand() * 30, r = 18 + rand() * 12;
      [['#3f9143', 0], ['#4fa84d', -5]].forEach(([col, dy]) => { c.fillStyle = col; c.beginPath(); c.arc(x, base - r * 0.55 + dy, r, 0, TAU); c.arc(x + r * 0.9, base - r * 0.4 + dy, r * 0.8, 0, TAU); c.arc(x - r * 0.9, base - r * 0.4 + dy, r * 0.75, 0, TAU); c.fill(); });
      for (let k = 0; k < 4; k++) { c.fillStyle = pick(['#e8312f', '#ffd23f', '#fff']); c.beginPath(); c.arc(x + (rand() - 0.5) * r * 2, base - r * 0.7 + rand() * r * 0.8, 2.6, 0, TAU); c.fill(); }
    }
    const pg = c.createRadialGradient(210, base, 5, 210, base, 90); pg.addColorStop(0, '#9edbf5'); pg.addColorStop(1, '#5fb0dc');
    c.fillStyle = pg; c.beginPath(); c.ellipse(210, base - 3, 92, 11, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(170, base - 5); c.lineTo(200, base - 5); c.moveTo(220, base - 2); c.lineTo(255, base - 2); c.stroke();
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 110 + rand() * 200, hgt = 46 + rand() * 40, lean = (rand() - 0.5) * 22;
      c.strokeStyle = pick(['#8fae45', '#a8bd55', '#78993a']); c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, base - 2); c.quadraticCurveTo(x + lean * 0.3, base - hgt * 0.6, x + lean, base - hgt); c.stroke();
      c.strokeStyle = '#8fae45'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + lean * 0.5, base - hgt * 0.55); c.lineTo(x + lean * 0.5 + 16, base - hgt * 0.4); c.stroke();
      c.fillStyle = '#c9b27a'; c.beginPath(); c.ellipse(x + lean, base - hgt - 9, 4.2, 12, lean * 0.02, 0, TAU); c.fill();
      c.fillStyle = '#e4d3a0'; c.beginPath(); c.ellipse(x + lean - 1, base - hgt - 11, 2, 8, 0, 0, TAU); c.fill();
    }
    for (let x = 560; x < 820; x += 52) {
      c.fillStyle = '#a07e4f'; rr(c, x, base - 44, 9, 48, 3); c.fill(); c.fillStyle = '#c29b62'; rr(c, x + 1, base - 44, 3, 48, 2); c.fill();
    }
    c.fillStyle = '#b48a55'; rr(c, 560, base - 36, 270, 6, 3); c.fill(); rr(c, 560, base - 20, 270, 6, 3); c.fill();
    for (let i = 0; i < 40; i++) {
      const x = 900 + rand() * 170, hgt = 22 + rand() * 18;
      c.strokeStyle = '#5f9a3d'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base - hgt * 0.5); c.stroke();
      c.strokeStyle = pick(['#8f6fd8', '#a584e8', '#7b58c9']); c.lineWidth = 4.5; c.beginPath(); c.moveTo(x, base - hgt * 0.4); c.lineTo(x, base - hgt); c.stroke();
    }
    pine(c, 1150, base + 6, 1.45); pine(c, 1105, base + 4, 1.1);
  }
  function groundLayer(c, w, h) {
    const rand = A.seeded(55);
    const gg = c.createLinearGradient(0, 0, 0, 14); gg.addColorStop(0, '#6cc04c'); gg.addColorStop(1, '#4e9f3c'); c.fillStyle = gg; c.fillRect(0, 0, w, 14);
    const dg = c.createLinearGradient(0, 12, 0, 70); dg.addColorStop(0, '#e2bf86'); dg.addColorStop(1, '#c79a5e'); c.fillStyle = dg; c.fillRect(0, 12, w, 58);
    c.fillStyle = 'rgba(120,80,30,.16)'; c.fillRect(0, 36, w, 5); c.fillRect(0, 54, w, 4);
    c.fillStyle = '#7ab648'; c.fillRect(0, 68, w, h - 68); c.fillStyle = '#5ea03b'; c.fillRect(0, 74, w, h - 74);
    c.lineCap = 'round';
    for (let i = 0; i < 50; i++) { const x = rand() * w, y = 18 + rand() * 46; c.fillStyle = pick(['#b98f56', '#f0d6a2', '#a37b45', '#d3ab72']); c.beginPath(); c.ellipse(x, y, 2 + rand() * 3.5, 1.6 + rand() * 1.8, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 40; i++) { const x = rand() * w, y = rand() < 0.5 ? 14 : 70 + rand() * 30, hh = 6 + rand() * 10; c.strokeStyle = pick(['#58a840', '#3f8c36']); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y - hh * 0.6, x + (rand() - 0.5) * 8, y - hh); c.stroke(); }
    for (let i = 0; i < 9; i++) { const x = 20 + rand() * (w - 40), y = 82 + rand() * 18; c.fillStyle = pick(['#ffffff', '#ffd23f', '#e8312f']); for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * 3.5, y + Math.sin(k * 1.257) * 3.5, 2.6, 0, TAU); c.fill(); } }
  }
  function verge(c, w, h) {
    const rand = A.seeded(77);
    c.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = rand() * w, hh = 12 + rand() * 20; c.strokeStyle = pick(['#4e9f3c', '#3b8a33', '#66b345']); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 4, h - hh * 0.6, x + (rand() - 0.5) * 12, h - hh); c.stroke(); }
    for (let i = 0; i < 12; i++) { const x = 20 + rand() * (w - 40), y = h - 10 - rand() * 14; c.strokeStyle = '#3b8a33'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, h); c.lineTo(x, y); c.stroke(); c.fillStyle = pick(['#e8312f', '#e8312f', '#ffd23f']); c.beginPath(); c.arc(x, y, 4.2, 0, TAU); c.fill(); c.fillStyle = '#2b1a1a'; c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill(); }
  }

  const SKY = adv.layer(W, 500, skyLayer);
  const FAR = adv.layer(1600, 250, farLayer);
  const MID = adv.layer(1600, 230, midLayer);
  const NEAR = adv.layer(1200, 130, nearLayer);
  const GROUND_L = adv.layer(400, 104, groundLayer);
  const VERGE = adv.layer(700, 56, verge);

  // ---------- objetos del camino ----------
  function drawSeta(c, r) {
    c.fillStyle = '#f6e7c4'; rr(c, -r * 0.3, -r * 0.15, r * 0.6, r, r * 0.22); c.fill();
    c.fillStyle = 'rgba(120,80,30,.18)'; rr(c, r * 0.02, -r * 0.1, r * 0.26, r * 0.9, r * 0.12); c.fill();
    const g = c.createRadialGradient(-r * 0.35, -r * 0.8, 2, 0, -r * 0.3, r * 1.15); g.addColorStop(0, '#ffc16a'); g.addColorStop(0.6, '#ee7d12'); g.addColorStop(1, '#c25a08');
    c.fillStyle = g; c.beginPath(); c.moveTo(-r * 1.05, -r * 0.1); c.bezierCurveTo(-r * 1.05, -r * 1.2, r * 1.05, -r * 1.2, r * 1.05, -r * 0.1); c.quadraticCurveTo(0, r * 0.18, -r * 1.05, -r * 0.1); c.fill();
    c.strokeStyle = 'rgba(150,60,0,.5)'; c.lineWidth = 1.6;
    [0.45, 0.75].forEach((k) => { c.beginPath(); c.ellipse(0, -r * 0.12, r * k, r * 0.9 * k, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); });
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * 0.45, -r * 0.72, r * 0.22, r * 0.12, -0.5, 0, TAU); c.fill();
    c.strokeStyle = '#4d9a3d'; c.lineWidth = 2.5; c.lineCap = 'round';
    [-0.5, -0.2, 0.25, 0.55].forEach((dx) => { c.beginPath(); c.moveTo(dx * r, r * 0.85); c.lineTo(dx * r * 1.3, r * 0.45); c.stroke(); });
  }
  function drawFlor(c, r) {
    c.strokeStyle = '#3c9a43'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, r * 0.95); c.quadraticCurveTo(r * 0.25, r * 0.3, 0, -r * 0.1); c.stroke();
    c.fillStyle = '#48a850'; [[-0.38, 0.6, 0.9], [0.38, 0.45, -0.9]].forEach(([dx, dy, rot]) => { c.beginPath(); c.ellipse(dx * r, dy * r, r * 0.38, r * 0.14, rot, 0, TAU); c.fill(); });
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 - Math.PI / 2, px = Math.cos(a) * r * 0.5, py = -r * 0.5 + Math.sin(a) * r * 0.5;
      const g = c.createRadialGradient(px - 2, py - 2, 1, px, py, r * 0.6); g.addColorStop(0, '#ff7a6b'); g.addColorStop(1, '#d9251f');
      c.fillStyle = g; c.beginPath(); c.arc(px, py, r * 0.52, 0, TAU); c.fill();
    }
    c.fillStyle = '#2b1a1a'; c.beginPath(); c.arc(0, -r * 0.5, r * 0.24, 0, TAU); c.fill();
    c.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(Math.cos(i * 1.05) * r * 0.2, -r * 0.5 + Math.sin(i * 1.05) * r * 0.2, 1.4, 0, TAU); c.fill(); }
  }
  function drawTomillo(c, r) {
    c.lineCap = 'round';
    [[0, 1, -0.5], [0.3, 0.9, 0.9]].forEach(([sx, sy, bend], k) => {
      c.strokeStyle = '#4c8a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx * r, sy * r); c.quadraticCurveTo(sx * r + bend * r * 0.4, 0, sx * r + bend * r * 0.7, -r * (0.85 - k * 0.2)); c.stroke();
      for (let i = 0; i < 5; i++) {
        const u = 0.2 + i * 0.17, lx = sx * r + bend * r * 0.7 * u * u * 1.4, ly = sy * r - (sy * r + r * (0.85 - k * 0.2)) * u;
        c.fillStyle = i % 2 ? '#78bf4f' : '#5fa83f'; c.beginPath(); c.ellipse(lx - 5, ly, 6, 3, -0.5, 0, TAU); c.ellipse(lx + 5, ly - 2, 6, 3, 0.5, 0, TAU); c.fill();
      }
      c.fillStyle = '#b79af0'; const tx = sx * r + bend * r * 0.7, ty = -r * (0.85 - k * 0.2);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(tx + Math.cos(i * 1.6) * 4, ty + Math.sin(i * 1.6) * 4, 3.4, 0, TAU); c.fill(); }
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(tx, ty, 2, 0, TAU); c.fill();
    });
  }
  function drawMiel(c, r, t) {
    const g = c.createLinearGradient(0, -r * 0.5, 0, r); g.addColorStop(0, '#ffd75e'); g.addColorStop(1, '#e8920a');
    c.fillStyle = g; rr(c, -r * 0.8, -r * 0.5, r * 1.6, r * 1.5, r * 0.35); c.fill();
    c.strokeStyle = '#b86d06'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.45)'; rr(c, -r * 0.6, -r * 0.35, r * 0.2, r * 1, r * 0.1); c.fill();
    c.fillStyle = '#fff4d6'; rr(c, -r * 0.48, r * 0.02, r * 0.96, r * 0.56, r * 0.12); c.fill();
    c.strokeStyle = '#e8a317'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.5; c.lineTo(Math.cos(a) * r * 0.2, r * 0.3 + Math.sin(a) * r * 0.2); } c.closePath(); c.stroke();
    c.fillStyle = '#9a6b3a'; rr(c, -r * 0.7, -r * 0.88, r * 1.4, r * 0.4, r * 0.12); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, -r * 0.6, -r * 0.82, r * 0.5, r * 0.1, r * 0.05); c.fill();
    A.emoji(c, '🐝', r * 0.85 + Math.sin(t * 6) * 3, -r * 0.8 + Math.cos(t * 5) * 3, r * 0.7, { shadow: false });
  }
  function drawPiedra(c, w, h) {
    c.fillStyle = 'rgba(40,30,10,.22)'; c.beginPath(); c.ellipse(0, 2, w * 0.58, 6, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#c9ccd2'); g.addColorStop(1, '#7d8087');
    c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * 0.62, -h * 0.7, -w * 0.2, -h * 1.05, w * 0.1, -h); c.bezierCurveTo(w * 0.5, -h * 0.95, w * 0.62, -h * 0.4, w / 2, 0); c.closePath(); c.fill();
    c.strokeStyle = '#5f6269'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-w * 0.15, -h * 0.72, w * 0.18, h * 0.11, -0.4, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(60,60,70,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w * 0.08, -h * 0.9); c.lineTo(w * 0.02, -h * 0.55); c.lineTo(w * 0.14, -h * 0.35); c.stroke();
    c.fillStyle = '#6fb34a'; c.beginPath(); c.ellipse(w * 0.22, -h * 0.9, w * 0.16, h * 0.1, 0.2, 0, TAU); c.fill();
  }
  function drawCharco(c, w, t) {
    const g = c.createLinearGradient(0, -12, 0, 10); g.addColorStop(0, '#9fdcf6'); g.addColorStop(1, '#4aa3d4');
    c.fillStyle = '#7a5a34'; c.beginPath(); c.ellipse(0, 1, w / 2 + 5, 13, 0, 0, TAU); c.fill();
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w / 2, 10, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-w * 0.3, -3); c.lineTo(-w * 0.1, -3); c.moveTo(w * 0.1, 2); c.lineTo(w * 0.3, 2); c.stroke();
    const k = (t * 0.8) % 1; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; c.beginPath(); c.ellipse(w * 0.1, 0, 6 + k * 24, 2 + k * 5, 0, 0, TAU); c.stroke();
  }
  function drawRama(c, w, t) {
    const sw = Math.sin(t * 1.7) * 2.5;
    const g = c.createLinearGradient(0, 120, 0, BRANCH_Y); g.addColorStop(0, 'rgba(34,98,48,0)'); g.addColorStop(0.35, '#2a7a3a'); g.addColorStop(1, '#3c9547');
    c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2 - 14, 120); c.lineTo(-w / 2 - 14, BRANCH_Y - 14);
    for (let i = 0; i <= 12; i++) { const px = -w / 2 - 14 + i * (w + 28) / 12; c.lineTo(px, BRANCH_Y - 10 - (i % 2) * 12 + Math.sin(i * 1.7) * 5); }
    c.lineTo(w / 2 + 14, 120); c.closePath(); c.fill();
    const rand = A.seeded(9);
    for (let i = 0; i < 18; i++) {
      const lx = -w / 2 - 6 + rand() * (w + 12), ly = 190 + rand() * (BRANCH_Y - 205);
      c.fillStyle = pick(['#2f8a3a', '#4aa653', '#277a34']); c.beginPath(); c.ellipse(lx + sw * (ly / 400), ly, 14, 8, rand() * 3, 0, TAU); c.fill();
    }
    c.lineCap = 'round'; c.strokeStyle = '#6b4a2a'; c.lineWidth = 12; c.beginPath(); c.moveTo(-w / 2 - 22, BRANCH_Y - 30); c.quadraticCurveTo(0, BRANCH_Y - 4, w / 2 + 22, BRANCH_Y - 26); c.stroke();
    c.strokeStyle = '#8a6238'; c.lineWidth = 4; c.beginPath(); c.moveTo(-w / 2 - 18, BRANCH_Y - 33); c.quadraticCurveTo(0, BRANCH_Y - 9, w / 2 + 18, BRANCH_Y - 29); c.stroke();
    for (let i = 0; i < 4; i++) {
      const vx = -w / 2 + 12 + i * (w - 24) / 3 + sw, vy = BRANCH_Y - 8 + (i % 2) * 4;
      c.strokeStyle = '#4a8a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(vx - sw, vy - 8); c.quadraticCurveTo(vx + 3, vy + 2, vx, vy + 10); c.stroke();
      c.fillStyle = '#58b252'; c.beginPath(); c.ellipse(vx, vy + 12, 4.5, 7, 0, 0, TAU); c.fill();
    }
    c.fillStyle = '#b5702a'; c.beginPath(); c.arc(-w * 0.2, BRANCH_Y + 8 + sw * 0.3, 5, 0, TAU); c.arc(w * 0.28, BRANCH_Y + 4 - sw * 0.3, 5, 0, TAU); c.fill();
  }
  function drawArco(c, t) {
    const sw = 130;
    [-1, 1].forEach((d) => {
      const px = d * sw;
      c.fillStyle = 'rgba(40,30,10,.2)'; c.beginPath(); c.ellipse(px, GROUND + 6, 34, 7, 0, 0, TAU); c.fill();
      c.fillStyle = '#d8c49a'; c.fillRect(px - 16, GROUND - 230, 32, 240);
      c.fillStyle = 'rgba(120,90,50,.25)'; c.fillRect(px + (d > 0 ? 2 : -16), GROUND - 230, 14, 240);
      c.fillStyle = '#b36a45'; c.beginPath(); c.moveTo(px - 24, GROUND - 230); c.lineTo(px, GROUND - 262); c.lineTo(px + 24, GROUND - 230); c.closePath(); c.fill();
      for (let k = 0; k < 5; k++) { c.strokeStyle = 'rgba(100,70,30,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px - 16, GROUND - 200 + k * 40); c.lineTo(px + 16, GROUND - 200 + k * 40); c.stroke(); }
    });
    c.fillStyle = '#8a5a35'; rr(c, -sw - 30, GROUND - 330, sw * 2 + 60, 62, 14); c.fill();
    c.fillStyle = '#a9733f'; rr(c, -sw - 24, GROUND - 326, sw * 2 + 48, 22, 10); c.fill();
    c.strokeStyle = '#5c3b1e'; c.lineWidth = 4; rr(c, -sw - 30, GROUND - 330, sw * 2 + 60, 62, 14); c.stroke();
    text(c, 'Cañaveras', 0, GROUND - 299, { size: 40, color: '#fff3c9', stroke: '#5c3b1e', strokeW: 6, weight: 700 });
    const cols = ['#e8312f', '#ffd23f', '#339af0', '#51cf66', '#ff8fab'];
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9, fx = -sw + u * sw * 2, fy = GROUND - 230 + Math.sin(u * Math.PI) * 34 + Math.sin(t * 3 + i) * 2;
      c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(fx - 9, fy); c.lineTo(fx + 9, fy); c.lineTo(fx, fy + 22); c.closePath(); c.fill();
    }
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i <= 18; i++) { const u = i / 18; c.lineTo(-sw + u * sw * 2, GROUND - 230 + Math.sin(u * Math.PI) * 34); } c.stroke();
    [-1, 1].forEach((d) => {
      c.fillStyle = '#b36a45'; rr(c, d * sw - 22, GROUND - 24, 44, 28, 8); c.fill();
      c.fillStyle = '#c97c55'; rr(c, d * sw - 22, GROUND - 24, 44, 8, 4); c.fill();
      [-12, 0, 12].forEach((dx, k) => { c.save(); c.translate(d * sw + dx, GROUND - 26 - k % 2 * 6); drawFlor(c, 11); c.restore(); });
    });
  }
  function drawCartel(c) {
    c.fillStyle = '#6b4a2a'; rr(c, -5, -120, 10, 124, 3); c.fill();
    c.fillStyle = '#c89a5a'; c.beginPath(); c.moveTo(-70, -118); c.lineTo(52, -118); c.lineTo(76, -96); c.lineTo(52, -74); c.lineTo(-70, -74); c.closePath(); c.fill();
    c.strokeStyle = '#6b4a2a'; c.lineWidth = 3; c.stroke();
    text(c, 'Cañaveras', -8, -96, { size: 24, color: '#4a2c10', weight: 700 });
  }
  const DRAW_ITEM = { seta: drawSeta, flor: drawFlor, tomillo: drawTomillo, miel: drawMiel };
  const ITEM_PTS = { seta: 5, flor: 2, tomillo: 3, miel: 15 };

  // ---------- generación de patrones ----------
  const collectible = (s) => {
    const miss = ['seta', 'flor', 'tomillo'].filter((k) => !s.set[k]);
    return miss.length && Math.random() < 0.55 ? pick(miss) : pick(['seta', 'flor', 'tomillo']);
  };
  const put = (s, type, x, y, extra) => s.things.push(Object.assign({ type, x, y, age: 0, ph: rnd(TAU), done: false }, extra));
  const row = (s, x, y, n, step) => { const t = collectible(s); for (let i = 0; i < n; i++) put(s, t, x + i * step, y); };
  const FLOOR = GROUND - 26;
  const PATTERNS = [
    { min: 0, wt: 3, len: 250, make: (s, x) => row(s, x, FLOOR, rint(4, 6), 46) },
    { min: 0, wt: 3, len: 300, make: (s, x) => { put(s, 'piedra', x + 110, GROUND, { w: 50, h: 38 }); [0, 46, 74, 46, 0].forEach((dy, i) => put(s, collectible(s), x + 110 + (i - 2) * 52, FLOOR - dy)); } },
    { min: 0.1, wt: 2, len: 280, make: (s, x) => { put(s, 'charco', x + 110, GROUND, { w: 96 }); [0, 50, 0].forEach((dy, i) => put(s, collectible(s), x + 110 + (i - 1) * 62, FLOOR - dy)); } },
    { min: 0.06, wt: 2.5, len: 330, make: (s, x) => { put(s, 'rama', x + 130, 0, { w: 110 }); row(s, x + 84, FLOOR, 3, 46); } },
    { min: 0.04, wt: 2.2, len: 300, make: (s, x) => { put(s, 'piedra', x + 100, GROUND, { w: 64, h: 48 }); put(s, 'miel', x + 100, GROUND - 138); put(s, collectible(s), x + 40, FLOOR); put(s, collectible(s), x + 170, FLOOR); } },
    { min: 0.3, wt: 2, len: 520, make: (s, x) => { put(s, 'piedra', x + 70, GROUND, { w: 50, h: 38 }); put(s, collectible(s), x + 70, FLOOR - 96); put(s, 'piedra', x + 360, GROUND, { w: 64, h: 48 }); put(s, collectible(s), x + 360, FLOOR - 104); row(s, x + 150, FLOOR, 4, 46); } },
    { min: 0.4, wt: 2, len: 560, make: (s, x) => { put(s, 'rama', x + 100, 0, { w: 110 }); row(s, x + 56, FLOOR, 3, 44); put(s, 'charco', x + 420, GROUND, { w: 96 }); put(s, collectible(s), x + 420, FLOOR - 78); } }
  ];
  function spawnPattern(s) {
    const open = PATTERNS.filter((p) => p.min <= s.prog);
    let pat;
    if (s.patterns === 0) pat = PATTERNS[0];
    else if (s.patterns === 1) pat = PATTERNS[1];
    else { let total = 0; open.forEach((p) => { total += p.wt; }); let r = Math.random() * total; pat = open[0]; for (const p of open) { r -= p.wt; if (r <= 0) { pat = p; break; } } }
    pat.make(s, W + 70);
    s.patterns++;
    s.untilSpawn = pat.len + rnd(120, 230) - 70 * s.prog;
  }

  // ---------- partida ----------
  function say(s, str, secs) { s.tip = { str, t: secs }; }

  function finishRun(g, s, win) {
    if (win) s.score += s.lives * 20;
    const stars = !win ? 0 : 1 + (s.score >= STARS[0] ? 1 : 0) + (s.score >= STARS[1] ? 1 : 0);
    g.finish({
      title: win ? '¡Hemos llegado!' : '¡Casi!',
      subtitle: win ? 'Bienvenidos a Cañaveras.' : 'Te has quedado sin corazones.',
      stars, score: s.score, scoreLabel: 'Puntos',
      stats: [['Meriendas completas', s.sets]], win
    });
  }

  function collect(g, s, th) {
    th.done = true;
    s.streak++; s.streakT = 5;
    const mult = Math.min(3, 1 + Math.floor(s.streak / 8)), gain = ITEM_PTS[th.type] * mult;
    s.score += gain; s.mood = 'cheer'; s.moodT = 0.5;
    g.fx.burst(HX + 16, th.y, { colors: ['#ffe066', '#fff', '#ffb84d'], count: 10, speed: 70, life: 0.6, gravity: 200 });
    g.fx.float(HX + 20, th.y - 26, '+' + gain + (mult > 1 ? ' ×' + mult : ''), mult > 1 ? '#ffe066' : '#fff', mult > 1 ? 32 : 28);
    g.sound.play(th.type === 'miel' ? 'great' : 'good');
    s.set[th.type] = true;
    if (s.set.seta && s.set.flor && s.set.tomillo && s.set.miel) {
      s.set = { seta: false, flor: false, tomillo: false, miel: false }; s.sets++; s.score += 50;
      g.fx.confetti({ count: 50 }); g.fx.float(W / 2, 170, '¡Merienda completa! +50', '#ffe066', 38); g.sound.play('win');
    }
  }

  function hit(g, s, th) {
    th.done = true; s.lives--; s.inv = 1.5; s.slow = 0.4; s.streak = 0; s.mood = 'sad'; s.moodT = 1;
    g.fx.shake(7, 0.3); g.sound.play('bad');
    g.fx.burst(HX, GROUND - 40, { colors: ['#fff3c9', '#d9b27a', '#ffd23f'], count: 12, speed: 90, life: 0.6, gravity: 300 });
    g.fx.float(HX + 40, GROUND - 120, th.type === 'rama' ? '¡Cuidado con la rama!' : '¡Ay, tropiezo!', '#ffb4a8', 28);
    if (s.lives <= 0) { s.ending = 'lose'; s.endT = 0; }
  }

  function overlaps(th, r) {
    if (th.type === 'piedra') return Math.abs(th.x - HX) < th.w / 2 - 7 + 13 && r.y1 > GROUND - th.h + 6;
    if (th.type === 'charco') return Math.abs(th.x - HX) < th.w / 2 - 10 + 13 && r.y1 > GROUND - 8;
    return Math.abs(th.x - HX) < th.w / 2 - 8 + 13 && r.y0 < BRANCH_Y;
  }

  function drawHero(ctx, s) {
    const h = s.hero, air = !h.onGround();
    let y = h.y;
    if (s.ending === 'win') y -= Math.abs(Math.sin(s.endT * 7)) * 28 * Math.min(1, s.endT * 2);
    const pose = s.ending === 'win' ? 'happy' : air ? 'jump' : h.ducking ? 'duck' : 'run';
    ctx.save(); ctx.fillStyle = 'rgba(40,30,10,.24)';
    const lift = clamp((GROUND - y) / 140, 0, 1); ctx.beginPath(); ctx.ellipse(HX, GROUND + 3, 24 * (1 - lift * 0.45), 6 * (1 - lift * 0.4), 0, 0, TAU); ctx.fill();
    if (s.inv > 0 && Math.floor(s.inv * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    const mood = s.ending === 'win' ? 'cheer' : s.ending === 'lose' ? 'sad' : s.mood;
    adv.walker(ctx, 'bruno', HX, y, { t: s.runT, pose, mood, s: HS, cadence: 10, pack: '#f59f00' });
    ctx.restore();
  }

  function drawThing(ctx, th, g) {
    ctx.save(); ctx.translate(th.x, th.y);
    if (DRAW_ITEM[th.type]) {
      if (th.done) { ctx.restore(); return; }
      const r = th.type === 'miel' ? 21 : 17, bob = Math.sin(g.t * 3 + th.ph) * 3;
      const gl = ctx.createRadialGradient(0, bob, 2, 0, bob, r * 1.9); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, bob, r * 1.9, 0, TAU); ctx.fill();
      ctx.translate(0, bob); const pop = easeOutBack(clamp(th.age / 0.3, 0, 1)); ctx.scale(pop, pop);
      DRAW_ITEM[th.type](ctx, r, g.t);
    } else if (th.type === 'piedra') drawPiedra(ctx, th.w, th.h);
    else if (th.type === 'charco') drawCharco(ctx, th.w, g.t);
    else if (th.type === 'cartel') {
      drawCartel(ctx);
      ctx.restore(); ctx.save(); ctx.translate(th.x, th.y);
      A.mascot(ctx, 'vega', 96, -52, 25, { mood: 'cheer', t: g.t, wave: true, look: -0.8 });
      if (th.x > 200) adv.bubble(ctx, '¡Corre, Bruno!', 96, -108, { size: 20, tail: -6 });
    } else if (th.type === 'arco') {
      drawArco(ctx, g.t);
      ctx.restore(); ctx.save(); ctx.translate(th.x, th.y);
      A.mascot(ctx, 'vega', 230, GROUND - 50, 26, { mood: 'cheer', t: g.t, wave: true, look: -0.8 });
      if (th.x < 620) adv.bubble(ctx, '¡Bienvenido!', 230, GROUND - 112, { size: 20 });
    }
    ctx.restore();
  }

  return K.start({
    id: 'canaveras',
    title: 'Cañaveras',
    best: { key: 'canaverasRecord' },
    onStart(s, g) { s.trip.read(g); },
    init: () => {
      const s = {
        trip: adv.trip(K.data.lugares.canaveras),
        hero: adv.hero(GROUND, { gravity: 2100, jump: 760 }), things: [], scroll: 0, speed: 0, runT: 0, slow: 1, inv: 0, duckT: 0,
        score: 0, lives: 3, streak: 0, streakT: 0, sets: 0, set: { seta: false, flor: false, tomillo: false, miel: false },
        elapsed: 0, left: RUN, prog: 0, patterns: 0, untilSpawn: 240, mood: 'happy', moodT: 0, tip: { str: 'Espacio o ↑: saltar · ↓: agacharse', t: 6 },
        tipRama: false, arco: null, ending: null, endT: 0, dust: 0
      };
      put(s, 'cartel', 560, GROUND);
      return s;
    },
    onKey(e, s, g) {
      if (s.ending) return;
      const c = e.code;
      if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW' || c === 'Enter') s.hero.jump();
      else if (c === 'ArrowDown' || c === 'KeyS') s.duckT = 0.6;
    },
    onPointer(type, x, y, s) {
      if (type !== 'down' || s.ending) return;
      if (y < 260) s.hero.jump(); else s.duckT = 0.6;
    },
    update(s, dt, g) {
      const h = s.hero;
      s.elapsed += dt; s.prog = clamp(s.elapsed / (RUN - 6), 0, 1);
      if (!s.ending) s.left -= dt;
      s.slow = Math.min(1, s.slow + dt * 0.9);
      const target = s.ending ? 0 : lerp(235, 350, s.prog) * s.slow;
      s.speed = lerp(s.speed, target, 1 - Math.exp(-(s.ending ? 3 : 8) * dt));
      s.scroll += s.speed * dt; s.runT += dt * clamp(s.speed / 250, 0, 1.6);
      s.inv = Math.max(0, s.inv - dt); s.duckT = Math.max(0, s.duckT - dt);
      s.moodT -= dt; if (s.moodT <= 0 && s.mood !== 'happy') s.mood = 'happy';
      s.streakT -= dt; if (s.streakT <= 0) s.streak = 0;
      if (s.tip) { s.tip.t -= dt; if (s.tip.t <= 0) s.tip = null; }

      const wantDuck = g.isDown('ArrowDown') || g.isDown('KeyS') || s.duckT > 0;
      h.ducking = wantDuck && h.onGround() && !s.ending;
      h.update(dt);
      if (h.justJumped) { h.justJumped = false; g.sound.play('whoosh'); g.fx.burst(HX, GROUND + 2, { colors: ['#e2c48d', '#f3e3bd'], count: 5, speed: 40, life: 0.4, gravity: 80, size: 5 }); }
      if (h.justLanded) { h.justLanded = false; g.fx.burst(HX, GROUND + 2, { colors: ['#e2c48d', '#f3e3bd'], count: 6, speed: 50, life: 0.4, gravity: 80, size: 5 }); }
      s.dust -= dt;
      if (s.dust <= 0 && h.onGround() && s.speed > 60) { s.dust = 0.18; g.fx.burst(HX - 16, GROUND + 3, { colors: ['#e2c48d', '#f3e3bd'], count: 2, speed: 25, life: 0.45, gravity: 60, size: 4 }); }

      if (!s.ending && s.left > 11) { s.untilSpawn -= s.speed * dt; if (s.untilSpawn <= 0) spawnPattern(s); }
      if (!s.arco && s.left <= 8 && !s.ending) { put(s, 'arco', W + 190, 0); s.arco = s.things[s.things.length - 1]; }

      const r = { y0: h.y - (h.ducking ? DUCK : STAND), y1: h.y };
      for (const th of s.things) {
        th.x -= s.speed * dt; th.age += dt;
        if (th.done || s.ending) continue;
        if (DRAW_ITEM[th.type]) {
          const rad = th.type === 'miel' ? 21 : 17;
          if (Math.abs(th.x - HX) < 15 + rad * 0.8 && th.y > r.y0 - rad * 0.4 && th.y < r.y1 + rad * 0.4) collect(g, s, th);
        } else if (s.inv <= 0 && (th.type === 'piedra' || th.type === 'charco' || th.type === 'rama') && overlaps(th, r)) hit(g, s, th);
        if (th.type === 'rama' && !s.tipRama && th.x < W - 60) { s.tipRama = true; say(s, '¡Agáchate bajo la rama! ↓', 2.6); }
      }
      s.things = s.things.filter((th) => th.x > -200 && !(th.done && DRAW_ITEM[th.type]));

      if (s.arco && !s.ending && s.arco.x <= 330) {
        s.ending = 'win'; s.endT = 0; g.fx.confetti({ count: 90 }); g.sound.play('win'); s.mood = 'cheer';
      }
      if (s.ending) {
        s.endT += dt;
        const win = s.ending === 'win';
        if (s.endT > (win ? 1.9 : 1)) s.trip.quiz(g, { last: true, onContinue: () => finishRun(g, s, win) });
      }
    },
    render(ctx, s, g) {
      ctx.drawImage(SKY.c, 0, 0, W, 500);
      for (let i = 0; i < 4; i++) A.cloud(ctx, ((i * 260 + 60 - s.scroll * 0.03 * (1 + i * 0.4) - g.t * 4) % 1100 + 1100) % 1100 - 120, 90 + (i % 3) * 38, 0.85 - (i % 2) * 0.18, 0.92);
      adv.tile(ctx, FAR, s.scroll * 0.1, 130);
      adv.tile(ctx, MID, s.scroll * 0.28, 192);
      adv.tile(ctx, NEAR, s.scroll * 0.6, 290);
      adv.tile(ctx, GROUND_L, s.scroll, 396);
      for (const th of s.things) if (th.type !== 'rama') drawThing(ctx, th, g);
      drawHero(ctx, s);
      for (const th of s.things) if (th.type === 'rama') { ctx.save(); ctx.translate(th.x, 0); drawRama(ctx, th.w, g.t); ctx.restore(); }
      adv.tile(ctx, VERGE, s.scroll * 1.35, 454);
      const sunset = ctx.createLinearGradient(0, 0, 0, 500); sunset.addColorStop(0, 'rgba(255,120,60,0)'); sunset.addColorStop(1, 'rgba(255,140,60,1)');
      ctx.save(); ctx.globalAlpha = 0.16 * s.prog * s.prog; ctx.fillStyle = sunset; ctx.fillRect(0, 0, W, 500); ctx.restore();

      g.ui.hud({ score: s.score, level: '📍 ' + Math.round(clamp(1 - Math.max(0, s.left - 2) / (RUN - 2), 0, 1) * 100) + ' %', time: Math.max(0, s.left), lives: s.lives, maxLives: 3, best: g.bestValue || undefined });
      ['seta', 'flor', 'tomillo', 'miel'].forEach((k, i) => {
        const x = 14 + i * 50, y = 60, got = s.set[k];
        K.panel(ctx, x, y, 44, 42, { fill: got ? 'rgba(70,170,90,.9)' : 'rgba(20,30,70,.55)', stroke: null, radius: 14, shadow: false });
        ctx.save(); ctx.globalAlpha = got ? 1 : 0.6; ctx.translate(x + 22, y + 23); DRAW_ITEM[k](ctx, k === 'miel' ? 12 : 11, g.t); ctx.restore();
      });
      text(ctx, '🧺 ×' + s.sets, 224, 82, { size: 22, color: '#fff', stroke: 'rgba(20,30,70,.7)', strokeW: 5, weight: 700, align: 'left' });
      if (s.streak >= 8) text(ctx, 'Racha ×' + Math.min(3, 1 + Math.floor(s.streak / 8)), W - 16, 76, { size: 22, color: '#ffe066', stroke: 'rgba(20,30,70,.7)', strokeW: 5, weight: 700, align: 'right' });
      if (s.tip) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.tip.t / 0.8);
        K.panel(ctx, W / 2 - 250, 112, 500, 44, { fill: 'rgba(20,30,70,.62)', stroke: null, radius: 22, shadow: false });
        text(ctx, s.tip.str, W / 2, 135, { size: 22, color: '#fff', weight: 600 });
        ctx.restore();
      }
    }
  });
};
