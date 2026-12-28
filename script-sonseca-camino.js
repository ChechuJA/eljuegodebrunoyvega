// Sonseca: andando se hace el camino. Paseo tranquilo por La Mancha toledana con saltos, objetos y preguntas «¿Sabías que…?».
window.registerGame = function () {
  const K = GameKit, A = K.art, adv = K.adv;
  const { W, TAU, clamp, lerp, rnd, rint, pick, rr, text, paragraph, panel, easeOutBack } = K;

  const GROUND = 430, HX = 190, HS = 1.1, STAGES = 5, STAR_SCORE = 900;
  const FLOOR = GROUND - 30;

  const FACTS = [
    { q: '¿Qué dulce se hace en los obradores de Sonseca?', o: ['El mazapán', 'Los churros', 'La tarta de manzana'], ex: 'El mazapán se hace con almendra y azúcar, y en Sonseca hay obradores artesanos.' },
    { q: '¿En qué provincia está Sonseca?', o: ['Toledo', 'Cuenca', 'Madrid'], ex: 'Sonseca está en la provincia de Toledo, en Castilla-La Mancha.' },
    { q: '¿Qué símbolo llevan los peregrinos del Camino de Santiago?', o: ['Una concha de vieira', 'Una pluma', 'Una campana'], ex: 'La concha de vieira señala el camino y los peregrinos la llevan en la mochila.' },
    { q: '¿Para qué servían los molinos de La Mancha?', o: ['Para moler el grano', 'Para hacer queso', 'Para dar luz'], ex: 'Con sus aspas movidas por el viento molían el trigo para hacer harina.' },
    { q: '¿Quién escribió Don Quijote de la Mancha?', o: ['Cervantes', 'Lope de Vega', 'Bécquer'], ex: 'Miguel de Cervantes, nacido en Alcalá de Henares, lo publicó en 1605.' },
    { q: '¿Qué fruto dan las encinas?', o: ['Bellotas', 'Naranjas', 'Cerezas'], ex: 'Las encinas dan bellotas, que comen cerdos, ciervos y otros animales del monte.' },
    { q: '¿Qué se cultiva mucho en los campos de La Mancha?', o: ['Cereales, como el trigo', 'Plátanos', 'Arroz'], ex: 'En La Mancha hay muchos campos de cereal, además de viñas y olivos.' }
  ];
  const shuffled = (arr) => arr.slice().sort(() => Math.random() - 0.5);

  // ---------- paisaje ----------
  function ridgeAt(w, base, waves, x) { let y = base; for (const [k, a, p] of waves) y -= a * Math.sin(TAU * k * x / w + p); return y; }
  function ridge(c, w, h, base, waves, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, ridgeAt(w, base, waves, x));
    c.lineTo(w, h); c.closePath(); c.fill();
  }
  function encina(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = '#5b4030'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-4, -34); c.lineTo(-16, -52); c.lineTo(-11, -54); c.lineTo(-2, -42); c.lineTo(2, -60); c.lineTo(7, -58); c.lineTo(5, -38); c.lineTo(16, -50); c.lineTo(19, -46); c.lineTo(6, -30); c.lineTo(7, 0); c.closePath(); c.fill();
    [['#35592f', 0, -74, 30], ['#3f6b36', -22, -62, 22], ['#3f6b36', 24, -64, 23], ['#4d7c3f', -6, -86, 22], ['#58893f', 12, -80, 17]].forEach(([col, dx, dy, r]) => { c.fillStyle = col; c.beginPath(); c.arc(dx, dy, r, 0, TAU); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(-8, -92, 12, 0, TAU); c.fill();
    c.restore();
  }
  function windmill(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(60,40,20,.16)'; c.beginPath(); c.ellipse(4, 2, 40, 8, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.7, '#f3e7d2'); g.addColorStop(1, '#d9c8a8');
    c.fillStyle = g; c.beginPath(); c.moveTo(-28, 0); c.lineTo(-19, -78); c.lineTo(19, -78); c.lineTo(28, 0); c.closePath(); c.fill();
    c.fillStyle = '#8a5a35'; c.beginPath(); c.moveTo(-24, -78); c.lineTo(0, -112); c.lineTo(24, -78); c.closePath(); c.fill();
    c.fillStyle = '#6b4226'; c.beginPath(); c.moveTo(0, -112); c.lineTo(24, -78); c.lineTo(10, -78); c.closePath(); c.fill();
    c.fillStyle = '#7a4b2a'; rr(c, -7, -26, 14, 26, 6); c.fill();
    c.fillStyle = '#5b7fa6'; rr(c, -5, -60, 10, 14, 4); c.fill();
    c.translate(0, -84); c.rotate(t * 0.55);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -62); c.stroke();
      c.fillStyle = '#fff8e8'; c.strokeStyle = '#8a6a44'; c.lineWidth = 2; rr(c, 4, -62, 16, 44, 2); c.fill(); c.stroke();
      c.strokeStyle = '#c8b58f'; c.lineWidth = 1.5; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(4, -62 + k * 11); c.lineTo(20, -62 + k * 11); c.stroke(); }
    }
    c.fillStyle = '#5b3d22'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
    c.restore();
  }
  function skyLayer(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, '#5fb4f2'); g.addColorStop(0.65, '#bfe4fb'); g.addColorStop(1, '#fff2d2');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  function farLayer(c, w, h) {
    ridge(c, w, h, 100, [[2, 30, 0.8], [5, 14, 2], [9, 6, 1]], '#9db0d8');
    ridge(c, w, h, 130, [[3, 24, 2.4], [7, 10, 0.2]], '#b4c3e4');
    const g = c.createLinearGradient(0, 70, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,244,215,.8)');
    c.fillStyle = g; c.fillRect(0, 70, w, h - 70);
  }
  function midLayer(c, w, h) {
    const rand = A.seeded(21);
    const W1 = [[2, 20, 0.4], [5, 9, 1.4]], W2 = [[3, 15, 2], [6, 7, 0.5]], W3 = [[2, 11, 4], [7, 4, 1]];
    const path = (base, waves) => () => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, ridgeAt(w, base, waves, x)); c.lineTo(w, h); c.closePath(); };
    const field = (base, waves, col, line, step, slant) => {
      ridge(c, w, h, base, waves, col);
      c.save(); path(base, waves)(); c.clip(); c.strokeStyle = line; c.lineWidth = 2.4;
      for (let x = -h; x < w + h; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + slant, h); c.stroke(); } c.restore();
    };
    field(88, W1, '#e6c765', '#f3dc92', 9, 38);
    for (let i = 0; i < 9; i++) { const x = 30 + rand() * (w - 60); encina(c, x, ridgeAt(w, 88, W1, x) + 6, 0.26 + rand() * 0.1); }
    field(122, W2, '#d6b24e', '#e9cf7a', 8, -30);
    for (let i = 0; i < 9; i++) { const x = 20 + rand() * (w - 40); encina(c, x, ridgeAt(w, 122, W2, x) + 8, 0.3 + rand() * 0.14); }
    field(152, W3, '#b9a24a', '#8eaa4a', 10, 24);
    const vx = 1180, vy = ridgeAt(w, 88, W1, vx) + 8;
    [[0, 26, 20], [30, 22, 26], [58, 28, 18], [98, 24, 22]].forEach(([dx, hw, hh], i) => {
      c.fillStyle = '#fff6e4'; c.fillRect(vx + dx, vy - hh, hw, hh); c.fillStyle = '#c4623b'; c.beginPath(); c.moveTo(vx + dx - 3, vy - hh); c.lineTo(vx + dx + hw / 2, vy - hh - 11); c.lineTo(vx + dx + hw + 3, vy - hh); c.closePath(); c.fill();
      c.fillStyle = '#5b7fa6'; c.fillRect(vx + dx + hw * 0.3, vy - hh * 0.65, 5, 7);
    });
    c.fillStyle = '#eadcb8'; c.fillRect(vx + 128, vy - 58, 22, 58); c.fillStyle = '#b36a45'; c.beginPath(); c.moveTo(vx + 125, vy - 58); c.lineTo(vx + 139, vy - 80); c.lineTo(vx + 153, vy - 58); c.closePath(); c.fill();
    c.fillStyle = '#4a3a2c'; c.beginPath(); c.moveTo(vx + 134, vy - 36); c.lineTo(vx + 134, vy - 46); c.quadraticCurveTo(vx + 139, vy - 54, vx + 144, vy - 46); c.lineTo(vx + 144, vy - 36); c.closePath(); c.fill();
  }
  function nearLayer(c, w, h) {
    const rand = A.seeded(43), base = 92;
    for (let i = 0; i < 9; i++) { const x = 60 + i * 130 + rand() * 40; if (i % 2 === 0) encina(c, x, base + 4, 0.85 + rand() * 0.35); else { c.fillStyle = pick(['#8a9a3c', '#a1a847']); c.beginPath(); c.arc(x, base - 8, 18 + rand() * 8, Math.PI, 0); c.arc(x + 20, base - 6, 14, Math.PI, 0); c.fill(); } }
    for (let i = 0; i < 70; i++) {
      const x = rand() * w, hh = 18 + rand() * 18;
      c.strokeStyle = pick(['#c9a83a', '#d9b94d', '#b79632']); c.lineWidth = 2; c.beginPath(); c.moveTo(x, base + 2); c.quadraticCurveTo(x + 3, base - hh * 0.6, x + (rand() - 0.5) * 8, base - hh); c.stroke();
      c.fillStyle = '#e3c15c'; c.beginPath(); c.ellipse(x + (rand() - 0.5) * 6, base - hh - 4, 2.4, 7, 0, 0, TAU); c.fill();
    }
    for (let i = 0; i < 10; i++) { const x = rand() * w; c.strokeStyle = '#4e8a36'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, base + 2); c.lineTo(x, base - 12); c.stroke(); c.fillStyle = '#e8312f'; c.beginPath(); c.arc(x, base - 14, 4.5, 0, TAU); c.fill(); c.fillStyle = '#2b1a1a'; c.beginPath(); c.arc(x, base - 14, 1.4, 0, TAU); c.fill(); }
  }
  function groundLayer(c, w, h) {
    const rand = A.seeded(77);
    c.fillStyle = '#c7b052'; c.fillRect(0, 0, w, 14);
    const dg = c.createLinearGradient(0, 12, 0, 70); dg.addColorStop(0, '#ecd7a6'); dg.addColorStop(1, '#d3b378'); c.fillStyle = dg; c.fillRect(0, 12, w, 58);
    c.fillStyle = 'rgba(120,80,30,.14)'; c.fillRect(0, 34, w, 5); c.fillRect(0, 52, w, 4);
    c.fillStyle = '#b8a84a'; c.fillRect(0, 68, w, h - 68); c.fillStyle = '#9d9440'; c.fillRect(0, 76, w, h - 76);
    for (let i = 0; i < 55; i++) { const x = rand() * w, y = 18 + rand() * 46; c.fillStyle = pick(['#bd9a60', '#f7e5bd', '#a58250', '#d9bb86']); c.beginPath(); c.ellipse(x, y, 2 + rand() * 3.5, 1.5 + rand() * 1.6, 0, 0, TAU); c.fill(); }
    c.lineCap = 'round';
    for (let i = 0; i < 36; i++) { const x = rand() * w, y = rand() < 0.5 ? 14 : 70 + rand() * 24, hh = 6 + rand() * 9; c.strokeStyle = pick(['#a89a3e', '#86913a']); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y - hh * 0.6, x + (rand() - 0.5) * 8, y - hh); c.stroke(); }
  }
  function vergeLayer(c, w, h) {
    const rand = A.seeded(88); c.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const x = rand() * w, hh = 12 + rand() * 18; c.strokeStyle = pick(['#a89a3e', '#86913a', '#c4b050']); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 4, h - hh * 0.6, x + (rand() - 0.5) * 12, h - hh); c.stroke(); }
    for (let i = 0; i < 9; i++) { const x = 20 + rand() * (w - 40), y = h - 10 - rand() * 12; c.strokeStyle = '#6b8f3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, h); c.lineTo(x, y); c.stroke(); c.fillStyle = pick(['#e8312f', '#ffd23f', '#fff']); c.beginPath(); c.arc(x, y, 3.8, 0, TAU); c.fill(); }
  }
  const SKY = adv.layer(W, 500, skyLayer);
  const FAR = adv.layer(1600, 220, farLayer);
  const MID = adv.layer(1600, 230, midLayer);
  const NEAR = adv.layer(1200, 110, nearLayer);
  const GROUND_L = adv.layer(400, 104, groundLayer);
  const VERGE = adv.layer(700, 56, vergeLayer);
  const MILLS = [[260, 0.7], [900, 0.9], [1390, 0.6]];

  // ---------- objetos ----------
  function drawAgua(c, r) {
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, '#6aa6e8'); g.addColorStop(0.5, '#a5d0ff'); g.addColorStop(1, '#4a86d0');
    c.fillStyle = '#8a5a35'; rr(c, -r * 0.3, -r * 1.2, r * 0.6, r * 0.4, 4); c.fill();
    c.fillStyle = g; rr(c, -r * 0.62, -r * 0.85, r * 1.24, r * 1.85, r * 0.4); c.fill();
    c.strokeStyle = '#2f5ea8'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#e8f4ff'; c.beginPath(); c.moveTo(0, -r * 0.35); c.quadraticCurveTo(r * 0.38, r * 0.15, 0, r * 0.4); c.quadraticCurveTo(-r * 0.38, r * 0.15, 0, -r * 0.35); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, -r * 0.5, -r * 0.65, r * 0.16, r * 1.1, 4); c.fill();
  }
  function drawMazapan(c, r) {
    const n = 14;
    c.fillStyle = 'rgba(80,40,10,.2)'; c.beginPath(); c.ellipse(0, r * 0.1, r * 1.1, r * 0.95, 0, 0, TAU); c.fill();
    c.fillStyle = '#e1b36a'; c.beginPath();
    for (let i = 0; i < n; i++) { const a0 = i * TAU / n, a1 = (i + 1) * TAU / n, am = (a0 + a1) / 2; c.quadraticCurveTo(Math.cos(am) * r * 1.22, Math.sin(am) * r * 1.22, Math.cos(a1) * r, Math.sin(a1) * r); }
    c.closePath(); c.fill(); c.strokeStyle = '#a8742f'; c.lineWidth = 1.8; c.stroke();
    const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r * 0.85); g.addColorStop(0, '#f0b45e'); g.addColorStop(0.7, '#c9812f'); g.addColorStop(1, '#a8621a');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.78, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.35, r * 0.25, r * 0.12, -0.6, 0, TAU); c.fill();
    c.fillStyle = '#f6e2b5'; for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.translate(r * 0.4, 0); c.beginPath(); c.ellipse(0, 0, r * 0.13, r * 0.08, 0.3, 0, TAU); c.fill(); c.restore(); }
  }
  function drawPiedra(c, w, h) {
    c.fillStyle = 'rgba(40,30,10,.22)'; c.beginPath(); c.ellipse(0, 2, w * 0.6, 6, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, '#d2c9b8'); g.addColorStop(1, '#8a8274');
    c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w * 0.62, -h * 0.7, -w * 0.2, -h * 1.05, w * 0.1, -h); c.bezierCurveTo(w * 0.5, -h * 0.95, w * 0.62, -h * 0.4, w / 2, 0); c.closePath(); c.fill();
    c.strokeStyle = '#6a6355'; c.lineWidth = 2; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-w * 0.15, -h * 0.72, w * 0.18, h * 0.11, -0.4, 0, TAU); c.fill();
  }
  function drawHito(c, n) {
    c.fillStyle = 'rgba(40,30,10,.22)'; c.beginPath(); c.ellipse(0, 2, 30, 6, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#d7d2c6'); g.addColorStop(1, '#a8a294');
    c.fillStyle = g; c.beginPath(); c.moveTo(-22, 0); c.lineTo(-22, -92); c.quadraticCurveTo(0, -112, 22, -92); c.lineTo(22, 0); c.closePath(); c.fill();
    c.strokeStyle = '#7d7768'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#2f6ec8'; c.beginPath(); c.arc(0, -66, 17, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    adv.shell(c, 0, -67, 9);
    text(c, 'Etapa ' + n, 0, -28, { size: 17, color: '#3c3a33', weight: 700 });
  }
  function drawMeta(c, t) {
    [-1, 1].forEach((d) => {
      const px = d * 118;
      c.fillStyle = 'rgba(40,30,10,.2)'; c.beginPath(); c.ellipse(px, GROUND + 6, 40, 7, 0, 0, TAU); c.fill();
      c.fillStyle = '#fff6e4'; c.fillRect(px - 20, GROUND - 220, 40, 226);
      c.fillStyle = 'rgba(120,90,50,.18)'; c.fillRect(px + (d > 0 ? 2 : -20), GROUND - 220, 18, 226);
      c.fillStyle = '#c4623b'; c.beginPath(); c.moveTo(px - 30, GROUND - 220); c.lineTo(px, GROUND - 252); c.lineTo(px + 30, GROUND - 220); c.closePath(); c.fill();
      c.fillStyle = '#5b7fa6'; rr(c, px - 7, GROUND - 170, 14, 26, 6); c.fill();
    });
    c.fillStyle = '#8a5a35'; rr(c, -166, GROUND - 330, 332, 70, 16); c.fill();
    c.fillStyle = '#a9733f'; rr(c, -160, GROUND - 326, 320, 24, 10); c.fill();
    c.strokeStyle = '#5c3b1e'; c.lineWidth = 4; rr(c, -166, GROUND - 330, 332, 70, 16); c.stroke();
    text(c, '¡Sonseca!', 0, GROUND - 295, { size: 44, color: '#fff3c9', stroke: '#5c3b1e', strokeW: 6, weight: 700 });
    for (let i = 0; i < 3; i++) { c.save(); c.translate(-80 + i * 80, GROUND - 346 + Math.sin(t * 3 + i) * 2); drawMazapan(c, 15); c.restore(); }
    const cols = ['#e8312f', '#ffd23f', '#339af0', '#51cf66', '#ff8fab'];
    for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, fx = -118 + u * 236, fy = GROUND - 218 + Math.sin(u * Math.PI) * 30; c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(fx - 9, fy); c.lineTo(fx + 9, fy); c.lineTo(fx, fy + 20); c.closePath(); c.fill(); }
  }

  const ITEM = { concha: { r: 17, pts: 10 }, agua: { r: 17, pts: 5 }, mazapan: { r: 19, pts: 25 } };
  const put = (s, type, x, y, extra) => s.things.push(Object.assign({ type, x, y, age: 0, ph: rnd(TAU), done: false }, extra));
  const row = (s, type, x, y, n, step) => { for (let i = 0; i < n; i++) put(s, type, x + i * step, y); };
  const PATTERNS = [
    { min: 1, wt: 3, len: 260, make: (s, x) => row(s, 'concha', x, FLOOR, rint(3, 5), 48) },
    { min: 1, wt: 3, len: 320, make: (s, x) => { put(s, 'piedra', x + 120, GROUND, { w: 50, h: 38 }); [0, 50, 76, 50, 0].forEach((dy, i) => put(s, 'concha', x + 120 + (i - 2) * 50, FLOOR - dy)); } },
    { min: 1, wt: 2, len: 300, make: (s, x) => { put(s, 'mazapan', x + 90, FLOOR - 92); row(s, 'concha', x + 20, FLOOR, 2, 48); row(s, 'concha', x + 130, FLOOR, 2, 48); } },
    { min: 2, wt: 2, len: 520, make: (s, x) => { put(s, 'piedra', x + 70, GROUND, { w: 50, h: 38 }); row(s, 'concha', x + 150, FLOOR, 3, 46); put(s, 'piedra', x + 420, GROUND, { w: 56, h: 42 }); put(s, 'mazapan', x + 420, FLOOR - 100); } },
    { min: 1, wt: 1.4, len: 260, make: (s, x) => { put(s, 'agua', x + 60, FLOOR); row(s, 'concha', x + 110, FLOOR, 3, 46); } },
    { min: 3, wt: 2, len: 300, make: (s, x) => { put(s, 'mazapan', x + 40, FLOOR); put(s, 'piedra', x + 150, GROUND, { w: 50, h: 38 }); put(s, 'mazapan', x + 150, FLOOR - 98); } }
  ];
  function spawnPattern(s) {
    let pat;
    const thirsty = s.thirst < 55 && !s.things.some((t) => t.type === 'agua' && !t.done);
    if (s.patterns === 0) pat = PATTERNS[0];
    else if (s.patterns === 1) pat = PATTERNS[1];
    else if (thirsty) pat = PATTERNS[4];
    else {
      const open = PATTERNS.filter((p) => p.min <= s.stage + 1); let total = 0; open.forEach((p) => { total += p.wt; });
      let r = Math.random() * total; pat = open[0]; for (const p of open) { r -= p.wt; if (r <= 0) { pat = p; break; } }
    }
    pat.make(s, W + 70); s.patterns++; s.untilSpawn = pat.len + rnd(140, 260);
  }

  // ---------- partida ----------
  function newQuiz(s) {
    const f = s.facts[s.stage];
    const opts = shuffled(f.o.map((t, i) => ({ t, ok: i === 0 })));
    s.quiz = { q: f.q, opts, ex: f.ex, picked: -1 };
  }
  function finishRun(g, s) {
    const stars = 1 + (s.correct >= 3 ? 1 : 0) + (s.score >= STAR_SCORE ? 1 : 0);
    g.finish({ title: '¡Hemos llegado a Sonseca!', subtitle: 'Bruno y Vega ya huelen el mazapán.', stars, score: s.score, scoreLabel: 'Puntos', stats: [['Sabías que… acertadas', s.correct + ' de ' + STAGES]], win: true });
  }
  function collect(g, s, th) {
    th.done = true; const d = ITEM[th.type];
    s.score += d.pts; s.mood = 'cheer'; s.moodT = 0.5;
    g.fx.burst(HX + 14, th.y, { colors: ['#ffe066', '#fff', '#ffb84d'], count: 10, speed: 70, life: 0.6, gravity: 200 });
    g.fx.float(HX + 20, th.y - 28, '+' + d.pts, th.type === 'mazapan' ? '#ffe066' : '#fff', th.type === 'mazapan' ? 34 : 28);
    if (th.type === 'agua') { s.thirst = Math.min(100, s.thirst + 40); g.fx.float(HX + 20, th.y - 58, '¡Agua fresca!', '#bfe4ff', 24); }
    g.sound.play(th.type === 'mazapan' ? 'great' : 'good');
  }
  function stumble(g, s, th) {
    th.hit = true; s.slowT = 0.9; s.mood = 'sad'; s.moodT = 1; s.stumbles++;
    g.fx.shake(4, 0.2); g.sound.play('bad');
    g.fx.burst(HX, GROUND - 6, { colors: ['#e2c48d', '#f3e3bd'], count: 10, speed: 70, life: 0.5, gravity: 200 });
    g.fx.float(HX + 30, GROUND - 100, '¡Ups, una piedra!', '#ffe0a8', 26);
  }
  function nextStage(g, s) {
    s.quiz = null; s.stage++;
    if (s.stage >= STAGES) { put(s, 'meta', W + 160, 0); s.meta = s.things[s.things.length - 1]; s.phase = 'walk'; s.spawning = false; }
    else { s.phase = 'walk'; s.stageDist = 0; s.stageLen = 2900 + s.stage * 170; s.spawning = true; s.untilSpawn = 120; s.noStumble = s.stumbles; say(s, 'Etapa ' + (s.stage + 1) + ' de ' + STAGES, 2.2); }
  }
  function say(s, str, secs) { s.tip = { str, t: secs }; }

  function drawHeroes(ctx, s) {
    const h = s.hero, air = !h.onGround(), win = s.phase === 'end';
    const pose = win ? 'happy' : air ? 'jump' : 'run';
    const mood = win ? 'cheer' : s.thirst <= 0 ? 'sad' : s.mood;
    let yB = GROUND; const want = s.clock - 0.3;
    for (let i = s.hist.length - 1; i >= 0; i--) if (s.hist[i][0] <= want) { yB = s.hist[i][1]; break; }
    if (win) yB -= Math.abs(Math.sin(s.endT * 7 + 1)) * 24;
    const yV = h.y - (win ? Math.abs(Math.sin(s.endT * 7)) * 28 : 0);
    const t = s.runT, moving = s.speed > 20;
    ctx.save();
    [[HX - 88, yB, 'bruno', yB < GROUND - 2 ? 'jump' : win ? 'happy' : 'run', '#2f9e44', 0.3], [HX, yV, 'vega', pose, '#e8590c', 0]].forEach(([x, y, who, pz, pack, off]) => {
      ctx.fillStyle = 'rgba(40,30,10,.22)'; const lift = clamp((GROUND - y) / 140, 0, 1);
      ctx.beginPath(); ctx.ellipse(x, GROUND + 3, 24 * (1 - lift * 0.4), 6 * (1 - lift * 0.4), 0, 0, TAU); ctx.fill();
      adv.walker(ctx, who, x, y, { t: moving || win ? t + off : 0, pose: moving || win || y < GROUND - 2 ? pz : 'happy', mood: who === 'vega' ? mood : (win ? 'cheer' : 'happy'), s: HS, cadence: 7.5, pack, shell: who === 'vega' });
    });
    ctx.restore();
  }
  function drawThing(ctx, th, g) {
    ctx.save(); ctx.translate(th.x, th.y);
    if (ITEM[th.type]) {
      if (!th.done) {
        const r = ITEM[th.type].r, bob = Math.sin(g.t * 3 + th.ph) * 3;
        const gl = ctx.createRadialGradient(0, bob, 2, 0, bob, r * 1.9); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, bob, r * 1.9, 0, TAU); ctx.fill();
        ctx.translate(0, bob); const pop = easeOutBack(clamp(th.age / 0.3, 0, 1)); ctx.scale(pop, pop);
        if (th.type === 'concha') adv.shell(ctx, 0, 0, r * 0.95); else if (th.type === 'agua') drawAgua(ctx, r * 0.85); else drawMazapan(ctx, r);
      }
    } else if (th.type === 'piedra') drawPiedra(ctx, th.w, th.h);
    else if (th.type === 'hito') drawHito(ctx, th.n);
    else if (th.type === 'meta') {
      drawMeta(ctx, g.t);
      A.mascot(ctx, 'bruno', 232, GROUND - 50, 26, { mood: 'cheer', t: g.t, wave: true, look: -0.8 });
      A.mascot(ctx, 'vega', 296, GROUND - 48, 25, { mood: 'cheer', t: g.t, wave: true, look: -0.8 });
    }
    ctx.restore();
  }
  function renderQuiz(ctx, s, g) {
    const q = s.quiz;
    ctx.fillStyle = 'rgba(20,30,70,.35)'; ctx.fillRect(0, 0, W, 500);
    panel(ctx, 70, 78, 660, 360, { fill: 'rgba(255,252,240,.97)', stroke: '#e8b84a', radius: 26 });
    text(ctx, '¿Sabías que…?', W / 2, 104, { size: 28, color: '#b36a1a', weight: 700 });
    text(ctx, 'Etapa ' + (s.stage + 1) + ' de ' + STAGES, 700, 104, { size: 16, color: '#8a7a5a', weight: 700, align: 'right' });
    A.mascot(ctx, 'vega', 124, 160, 26, { mood: q.picked < 0 ? 'happy' : q.opts[q.picked].ok ? 'cheer' : 'wow', t: g.t });
    A.mascot(ctx, 'bruno', 676, 160, 26, { mood: q.picked < 0 ? 'happy' : q.opts[q.picked].ok ? 'cheer' : 'wow', t: g.t, flip: true });
    paragraph(ctx, q.q, W / 2, 150, 450, { size: 25, color: '#2b3a67', weight: 700, lineHeight: 31 });
    if (q.picked < 0) {
      q.opts.forEach((o, i) => g.ui.button('opt' + i, 140, 222 + i * 70, 520, 58, (i + 1) + ' · ' + o.t, { color: '#4263eb', key: String(i + 1), size: 24, onClick: () => answer(g, s, i) }));
    } else {
      const ok = q.opts[q.picked].ok, right = q.opts.find((o) => o.ok).t;
      text(ctx, ok ? '¡Correcto! +30' : '¡Casi! Era: ' + right, W / 2, 226, { size: 30, color: ok ? '#2f9e44' : '#d9480f', weight: 700 });
      paragraph(ctx, q.ex, W / 2, 274, 540, { size: 23, color: '#3a3a3a', weight: 600, lineHeight: 30 });
      g.ui.button('next', 250, 364, 300, 58, s.stage + 1 >= STAGES ? '¡A Sonseca!' : 'Seguir andando', { color: '#2f9e44', size: 24, onClick: () => nextStage(g, s) });
    }
  }
  function answer(g, s, i) {
    const q = s.quiz; if (q.picked >= 0) return;
    q.picked = i;
    if (q.opts[i].ok) { s.score += 30; s.correct++; g.fx.confetti({ count: 40 }); g.sound.play('win'); } else g.sound.play('click');
  }

  return K.start({
    id: 'sonseca-camino',
    title: 'Sonseca: andando se hace el camino',
    best: { key: 'sonsecaCaminoHigh' },
    init: () => {
      const s = {
        hero: adv.hero(GROUND, { gravity: 1750, jump: 690 }), things: [], hist: [], clock: 0, scroll: 0, speed: 0, runT: 0, slowT: 0,
        score: 0, thirst: 100, stage: 0, stageDist: 0, stageLen: 2900, spawning: true, untilSpawn: 260, patterns: 0, phase: 'walk',
        mood: 'happy', moodT: 0, correct: 0, stumbles: 0, noStumble: 0, quiz: null, meta: null, arriveT: 0, endT: 0,
        facts: shuffled(FACTS).slice(0, STAGES), tip: { str: 'Espacio, ↑ o clic: saltar', t: 6 }, tipWater: false, dust: 0
      };
      return s;
    },
    onKey(e, s, g) {
      if (s.phase === 'quiz') { if ((e.code === 'Space' || e.code === 'Enter') && s.quiz && s.quiz.picked >= 0) nextStage(g, s); return; }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') s.hero.jump();
    },
    onPointer(type, x, y, s) { if (type === 'down' && s.phase === 'walk') s.hero.jump(); },
    update(s, dt, g) {
      s.clock += dt;
      s.hist.push([s.clock, s.hero.y]); while (s.hist.length > 60 && s.hist[0][0] < s.clock - 1) s.hist.shift();
      s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy';
      if (s.tip) { s.tip.t -= dt; if (s.tip.t <= 0) s.tip = null; }
      if (s.phase === 'quiz') { s.speed = 0; return; }
      s.slowT = Math.max(0, s.slowT - dt);
      const base = 170 + s.stage * 12;
      let target = s.phase === 'walk' ? base : 0;
      if (s.slowT > 0) target *= 0.35;
      if (s.thirst <= 0) target *= 0.75;
      s.speed = lerp(s.speed, target, 1 - Math.exp(-(s.phase === 'walk' ? 6 : 3.2) * dt));
      s.scroll += s.speed * dt; s.runT += dt * clamp(s.speed / 180, 0, 1.4); s.stageDist += s.speed * dt;
      if (s.phase !== 'end') s.thirst = Math.max(0, s.thirst - dt * 1.5);
      if (s.thirst < 25 && !s.tipWater) { s.tipWater = true; say(s, '¡Busca una botella de agua! 💧', 3); }
      if (s.thirst > 60) s.tipWater = false;

      const h = s.hero; h.update(dt);
      if (h.justJumped) { h.justJumped = false; g.sound.play('whoosh'); g.fx.burst(HX, GROUND + 2, { colors: ['#e2c48d', '#f3e3bd'], count: 5, speed: 40, life: 0.4, gravity: 80, size: 5 }); }
      if (h.justLanded) { h.justLanded = false; g.fx.burst(HX, GROUND + 2, { colors: ['#e2c48d', '#f3e3bd'], count: 6, speed: 50, life: 0.4, gravity: 80, size: 5 }); }
      s.dust -= dt;
      if (s.dust <= 0 && h.onGround() && s.speed > 60) { s.dust = 0.2; g.fx.burst(HX - 14, GROUND + 3, { colors: ['#e2c48d', '#f3e3bd'], count: 2, speed: 25, life: 0.45, gravity: 60, size: 4 }); }

      if (s.phase === 'walk' && s.spawning && s.stageDist < s.stageLen - 760) { s.untilSpawn -= s.speed * dt; if (s.untilSpawn <= 0) spawnPattern(s); }
      if (s.phase === 'walk' && s.spawning && s.stageDist >= s.stageLen - 760) { put(s, 'hito', W + 80, GROUND, { n: s.stage + 1 }); s.hitoRef = s.things[s.things.length - 1]; s.spawning = false; }

      for (const th of s.things) {
        th.x -= s.speed * dt; th.age += dt;
        if (th.done) continue;
        if (ITEM[th.type]) {
          const r = ITEM[th.type].r;
          if (Math.abs(th.x - HX) < 16 + r * 0.8 && th.y > h.y - 100 && th.y < h.y + 12) collect(g, s, th);
        } else if (th.type === 'piedra' && !th.hit && s.slowT <= 0 && Math.abs(th.x - HX) < th.w / 2 + 6 && h.y > GROUND - th.h + 8) stumble(g, s, th);
      }
      s.things = s.things.filter((th) => th.x > -240 && !(th.done && ITEM[th.type]));

      if (s.phase === 'walk' && s.hitoRef && s.hitoRef.x <= HX + 150) {
        s.phase = 'arrive'; s.arriveT = 0; s.mood = 'cheer'; s.moodT = 2; g.sound.play('great'); g.fx.confetti({ count: 30 });
        s.hitoRef = null;
      }
      if (s.phase === 'arrive') {
        s.arriveT += dt;
        if (s.arriveT > 1.5 && s.speed < 10) {
          if (s.stumbles === s.noStumble && s.stage > 0) { s.score += 20; g.fx.float(W / 2, 170, '¡Etapa sin tropiezos! +20', '#ffe066', 30); }
          if (s.thirst >= 50) { s.score += 10; }
          s.phase = 'quiz'; newQuiz(s); g.sound.play('tick');
        }
      }
      if (s.meta && s.phase === 'walk' && s.meta.x <= 250) { s.phase = 'end'; s.endT = 0; g.fx.confetti({ count: 100 }); g.sound.play('win'); }
      if (s.phase === 'end') { s.endT += dt; if (s.endT > 2.2) finishRun(g, s); }
    },
    render(ctx, s, g) {
      const p = clamp((s.stage + clamp(s.stageDist / s.stageLen, 0, 1)) / STAGES, 0, 1);
      ctx.drawImage(SKY.c, 0, 0, W, 500);
      A.sun(ctx, lerp(660, 540, p), lerp(96, 150, p), 34, g.t);
      for (let i = 0; i < 4; i++) A.cloud(ctx, ((i * 270 + 70 - s.scroll * 0.03 * (1 + i * 0.4) - g.t * 4) % 1100 + 1100) % 1100 - 120, 80 + (i % 3) * 36, 0.85 - (i % 2) * 0.18, 0.92);
      adv.tile(ctx, FAR, s.scroll * 0.08, 120);
      adv.tile(ctx, MID, s.scroll * 0.22, 190);
      for (const [mx, ms] of MILLS) {
        const off = s.scroll * 0.22, x0 = (((mx - off) % 1600) + 1600) % 1600;
        [x0, x0 - 1600].forEach((x) => { if (x > -80 && x < W + 80) windmill(ctx, x, 190 + ridgeAt(1600, 122, [[3, 15, 2], [6, 7, 0.5]], mx) + 10, ms * 0.9, g.t); });
      }
      adv.tile(ctx, NEAR, s.scroll * 0.55, 300);
      adv.tile(ctx, GROUND_L, s.scroll, 396);
      for (const th of s.things) drawThing(ctx, th, g);
      drawHeroes(ctx, s);
      adv.tile(ctx, VERGE, s.scroll * 1.35, 454);
      ctx.save(); ctx.globalAlpha = 0.2 * p; const sg = ctx.createLinearGradient(0, 0, 0, 500); sg.addColorStop(0, 'rgba(255,130,60,0)'); sg.addColorStop(1, 'rgba(255,140,60,1)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, 500); ctx.restore();

      g.ui.hud({ score: s.score, level: 'Etapa ' + Math.min(STAGES, s.stage + 1) + '/' + STAGES, best: g.bestValue || undefined });
      K.panel(ctx, 14, 60, 190, 34, { fill: 'rgba(20,30,70,.55)', stroke: null, radius: 17, shadow: false });
      text(ctx, '💧', 34, 78, { size: 18 });
      rr(ctx, 54, 71, 138, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
      if (s.thirst > 1) { rr(ctx, 54, 71, Math.max(14, 138 * s.thirst / 100), 14, 7); ctx.fillStyle = s.thirst < 25 ? (Math.floor(g.t * 4) % 2 ? '#ff8f8f' : '#ffd0d0') : '#6ab7ff'; ctx.fill(); }
      if (s.tip) {
        ctx.save(); ctx.globalAlpha = Math.min(1, s.tip.t / 0.8);
        panel(ctx, W / 2 - 250, 112, 500, 44, { fill: 'rgba(20,30,70,.62)', stroke: null, radius: 22, shadow: false });
        text(ctx, s.tip.str, W / 2, 135, { size: 22, color: '#fff', weight: 600 });
        ctx.restore();
      }
      if (s.phase === 'quiz' && s.quiz) renderQuiz(ctx, s, g);
    }
  });
};
