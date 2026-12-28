// Las diferencias · reto de observación para 6–10 años. Dos escenas casi iguales dibujadas por código.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const SW = 372, SH = 288, PX = [18, 410], PY = 64;
  const TOTAL = 4, SEC_PER_DIFF = 16, MISS_COST = 3, HINT_COST = 8, HINT_SHOW = 3, MISS_COOL = 0.45;
  const V = '\uFE0F';

  // ---------- objetos que se dibujan en las escenas (coordenadas locales 372×288) ----------
  const DRAW = {
    e: (c, o) => A.emoji(c, o.ch, o.x, o.y, o.s, { flip: o.flip }),
    sun: (c, o, t) => A.sun(c, o.x, o.y, o.r, t),
    cloud: (c, o) => A.cloud(c, o.x, o.y, o.s, 0.95),
    tree: (c, o) => A.tree(c, o.x, o.y, o.s, o.fill),
    flower: (c, o, t) => A.flower(c, o.x, o.y, o.r, o.c, t),
    balloon: (c, o, t) => A.balloon(c, o.x, o.y, o.r, o.c, '', { sway: t }),
    mascot: (c, o, t) => A.mascot(c, o.kind, o.x, o.y, o.r, { mood: 'happy', t }),
    barn(c, o) {
      const w = 84, h = 56, x = o.x, y = o.y;
      c.save(); c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
      c.fillStyle = o.c; K.rr(c, x - w / 2, y - h, w, h, 5); c.fill(); c.restore();
      c.fillStyle = K.shade(o.c, -0.3); c.beginPath(); c.moveTo(x - w / 2 - 8, y - h + 4); c.lineTo(x, y - h - 34); c.lineTo(x + w / 2 + 8, y - h + 4); c.closePath(); c.fill();
      c.fillStyle = '#fff'; K.rr(c, x - 15, y - 38, 30, 38, 4); c.fill();
      c.strokeStyle = o.c; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 15, y - 38); c.lineTo(x + 15, y); c.moveTo(x + 15, y - 38); c.lineTo(x - 15, y); c.stroke();
      K.rr(c, x - 15, y - 38, 30, 38, 4); c.stroke();
      c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(x, y - h - 10, 7, 0, K.TAU); c.fill();
    },
    fence(c, o) {
      c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1.5;
      for (let i = 0; i < o.n; i++) { K.rr(c, o.x + i * 22, o.y - 30, 14, 30, 4); c.fill(); c.stroke(); }
      c.fillStyle = '#f1f3f5'; K.rr(c, o.x, o.y - 22, o.n * 22 - 8, 5, 2); c.fill(); K.rr(c, o.x, o.y - 10, o.n * 22 - 8, 5, 2); c.fill();
    },
    boat(c, o) {
      const x = o.x, y = o.y;
      c.strokeStyle = '#8a5a35'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x, y - 64); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 4, y - 62); c.lineTo(x + 4, y - 22); c.lineTo(x + 34, y - 22); c.closePath(); c.fill();
      c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(x - 4, y - 56); c.lineTo(x - 4, y - 22); c.lineTo(x - 26, y - 22); c.closePath(); c.fill();
      c.fillStyle = o.c; c.beginPath(); c.moveTo(x - 38, y - 16); c.lineTo(x + 38, y - 16); c.lineTo(x + 24, y + 2); c.lineTo(x - 24, y + 2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 30, y - 12, 60, 4);
    },
    fish(c, o) {
      c.save(); c.translate(o.x, o.y); c.scale(o.s * (o.flip ? -1 : 1), o.s);
      c.fillStyle = K.shade(o.c, -0.15); c.beginPath(); c.moveTo(-14, 0); c.lineTo(-34, -14); c.lineTo(-34, 14); c.closePath(); c.fill();
      c.fillStyle = o.c; c.beginPath(); c.ellipse(0, 0, 24, 15, 0, 0, K.TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-2, -6, 14, 5, 0, 0, K.TAU); c.fill();
      c.fillStyle = K.shade(o.c, -0.15); c.beginPath(); c.moveTo(-4, -13); c.lineTo(6, -24); c.lineTo(12, -12); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(13, -3, 5, 0, K.TAU); c.fill();
      c.fillStyle = '#1f2a5c'; c.beginPath(); c.arc(14.5, -3, 2.4, 0, K.TAU); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.beginPath(); c.arc(20, 4, 5, 0.2, 1.6); c.stroke();
      c.restore();
    },
    weed(c, o) {
      c.strokeStyle = '#2f9e44'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(o.x, o.y);
      for (let i = 1; i <= 4; i++) c.quadraticCurveTo(o.x + (i % 2 ? 14 : -14), o.y - o.h * (i - 0.5) / 4, o.x, o.y - o.h * i / 4);
      c.stroke(); c.lineCap = 'butt';
    },
    bubble(c, o) {
      c.fillStyle = 'rgba(255,255,255,.25)'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2;
      c.beginPath(); c.arc(o.x, o.y, o.r, 0, K.TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(o.x - o.r * 0.35, o.y - o.r * 0.35, o.r * 0.25, 0, K.TAU); c.fill();
    },
    rug(c, o) {
      c.fillStyle = o.c; c.beginPath(); c.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, K.TAU); c.fill();
      c.fillStyle = K.shade(o.c, 0.35); c.beginPath(); c.ellipse(o.x, o.y, o.rx * 0.72, o.ry * 0.66, 0, 0, K.TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.setLineDash([8, 7]);
      c.beginPath(); c.ellipse(o.x, o.y, o.rx * 0.88, o.ry * 0.82, 0, 0, K.TAU); c.stroke(); c.setLineDash([]);
    },
    win(c, o) {
      const x = o.x - o.w / 2, y = o.y - o.h / 2;
      c.fillStyle = '#fff'; K.rr(c, x - 6, y - 6, o.w + 12, o.h + 12, 10); c.fill();
      const g = c.createLinearGradient(0, y, 0, y + o.h); g.addColorStop(0, '#74c0fc'); g.addColorStop(1, '#d0ebff');
      c.fillStyle = g; c.fillRect(x, y, o.w, o.h);
      c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x + o.w * 0.72, y + o.h * 0.28, 9, 0, K.TAU); c.fill();
      c.fillStyle = '#fff'; c.fillRect(o.x - 2, y, 4, o.h); c.fillRect(x, o.y - 2, o.w, 4);
    },
    picture(c, o) {
      const x = o.x - o.w / 2, y = o.y - o.h / 2;
      c.save(); c.shadowColor = 'rgba(0,0,0,.2)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
      c.fillStyle = '#8a5a35'; K.rr(c, x - 6, y - 6, o.w + 12, o.h + 12, 6); c.fill(); c.restore();
      c.fillStyle = '#bde0fe'; c.fillRect(x, y, o.w, o.h);
      c.save(); c.beginPath(); c.rect(x, y, o.w, o.h); c.clip();
      c.fillStyle = '#69db7c'; c.beginPath(); c.ellipse(x + o.w * 0.35, y + o.h + 6, o.w * 0.6, o.h * 0.5, 0, 0, K.TAU); c.fill();
      c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x + o.w * 0.78, y + o.h * 0.3, 8, 0, K.TAU); c.fill();
      c.restore();
    },
    planet(c, o) {
      const r = o.r;
      c.save(); c.translate(o.x, o.y); c.rotate(-0.35);
      c.strokeStyle = o.c; c.lineWidth = r * 0.22; c.beginPath(); c.ellipse(0, 0, r * 1.5, r * 0.42, 0, Math.PI, K.TAU); c.stroke();
      const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, K.shade(o.cb, 0.4)); g.addColorStop(0.6, o.cb); g.addColorStop(1, K.shade(o.cb, -0.25));
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, K.TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-r * 0.2, -r * 0.45, r * 0.45, r * 0.14, 0.2, 0, K.TAU); c.fill();
      c.strokeStyle = o.c; c.lineWidth = r * 0.22; c.beginPath(); c.ellipse(0, 0, r * 1.5, r * 0.42, 0, 0, Math.PI); c.stroke();
      c.restore();
    }
  };

  // círculo aproximado [x, y, radio] de cada objeto, para calcular las zonas de acierto
  const BOUNDS = {
    e: o => [o.x, o.y, o.s * 0.5], sun: o => [o.x, o.y, o.r * 1.4], cloud: o => [o.x, o.y, 40 * o.s],
    tree: o => [o.x, o.y - 48 * o.s, 46 * o.s], flower: o => [o.x, o.y + o.r, o.r * 2.4],
    balloon: o => [o.x, o.y + o.r * 0.3, o.r * 1.5], barn: o => [o.x, o.y - 42, 52], boat: o => [o.x, o.y - 30, 40],
    fish: o => [o.x, o.y, 28 * o.s], rug: o => [o.x, o.y, o.rx * 0.8], planet: o => [o.x, o.y, o.r * 1.35],
    mascot: o => [o.x, o.y + o.r * 0.8, o.r * 1.8]
  };
  const Z_KIND = { sun: -300, cloud: -250, win: -200, picture: -200, rug: -100, planet: -50 };

  // ---------- fondos de las escenas ----------
  function vGrad(c, y0, y1, a, b) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; }
  function bgGranja(c) {
    vGrad(c, 0, SH, '#74c0fc', '#e7f5ff'); c.fillRect(0, 0, SW, SH);
    c.fillStyle = '#a9e34b'; c.beginPath(); c.ellipse(70, 172, 200, 56, 0, 0, K.TAU); c.fill();
    c.fillStyle = '#8ce99a'; c.beginPath(); c.ellipse(310, 178, 190, 50, 0, 0, K.TAU); c.fill();
    vGrad(c, 160, SH, '#69db7c', '#37b24d'); c.fillRect(0, 172, SW, SH - 172);
    const r = A.seeded(5); c.fillStyle = 'rgba(255,255,255,.2)';
    for (let i = 0; i < 24; i++) { c.beginPath(); c.ellipse(r() * SW, 190 + r() * 92, 8, 2.5, 0, 0, K.TAU); c.fill(); }
  }
  function bgMar(c) {
    vGrad(c, 0, 62, '#bfe3ff', '#eaf6ff'); c.fillRect(0, 0, SW, 64);
    vGrad(c, 62, SH, '#4dabf7', '#1864ab'); c.fillRect(0, 62, SW, SH - 62);
    c.fillStyle = 'rgba(255,255,255,.08)';
    [40, 150, 250, 330].forEach(x => { c.beginPath(); c.moveTo(x, 62); c.lineTo(x + 36, 62); c.lineTo(x + 14, SH); c.lineTo(x - 40, SH); c.closePath(); c.fill(); });
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= SW; x += 10) { const y = 62 + Math.sin(x / 14) * 3; x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    c.fillStyle = '#f4e2b0'; c.beginPath(); c.moveTo(0, SH);
    for (let x = 0; x <= SW; x += 12) c.lineTo(x, 266 + Math.sin(x / 40) * 6);
    c.lineTo(SW, SH); c.closePath(); c.fill();
    const r = A.seeded(9); c.fillStyle = 'rgba(160,120,60,.25)';
    for (let i = 0; i < 20; i++) { c.beginPath(); c.arc(r() * SW, 272 + r() * 14, 1.8, 0, K.TAU); c.fill(); }
  }
  function bgJardin(c) {
    vGrad(c, 0, 130, '#a5d8ff', '#e3fafc'); c.fillRect(0, 0, SW, 140);
    c.fillStyle = '#b2f2bb'; c.beginPath(); c.ellipse(180, 128, 260, 34, 0, 0, K.TAU); c.fill();
    vGrad(c, 118, SH, '#8ce99a', '#40c057'); c.fillRect(0, 120, SW, SH - 120);
    const r = A.seeded(3); c.fillStyle = 'rgba(255,255,255,.2)';
    for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * SW, 140 + r() * 140, 8, 2.5, 0, 0, K.TAU); c.fill(); }
  }
  function bgCuarto(c) {
    vGrad(c, 0, 176, '#ffe8cc', '#ffd8a8'); c.fillRect(0, 0, SW, 180);
    const r = A.seeded(11); c.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(r() * SW, r() * 170, 3, 0, K.TAU); c.fill(); }
    c.fillStyle = '#fff'; c.fillRect(0, 170, SW, 12);
    vGrad(c, 182, SH, '#e0a96d', '#c98d52'); c.fillRect(0, 182, SW, SH - 182);
    c.strokeStyle = 'rgba(120,70,30,.3)'; c.lineWidth = 2;
    for (let y = 208, row = 0; y < SH; y += 26, row++) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(SW, y); c.stroke();
      for (let x = row % 2 ? 40 : 90; x < SW; x += 100) { c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x, y); c.stroke(); }
    }
  }
  function bgEspacio(c) {
    vGrad(c, 0, SH, '#1b1f4b', '#432c85'); c.fillRect(0, 0, SW, SH);
    [[260, 70, 120, 'rgba(244,143,177,.35)'], [60, 240, 110, 'rgba(116,192,252,.25)']].forEach(([x, y, rad, col]) => {
      const g = c.createRadialGradient(x, y, 4, x, y, rad); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, SW, SH);
    });
    const r = A.seeded(7);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; c.beginPath(); c.arc(r() * SW, r() * SH, 0.8 + r() * 1.3, 0, K.TAU); c.fill(); }
  }

  // ---------- datos de las escenas: cada una con sus 5 diferencias ----------
  const E = (ch, x, y, s, id) => ({ k: 'e', ch, x, y, s, id });
  const SCENES = [
    {
      name: 'granja', theme: 'sky', bg: bgGranja,
      objs: [
        { k: 'sun', x: 56, y: 52, r: 22 }, { k: 'cloud', x: 170, y: 46, s: 0.9 }, { id: 'nube', k: 'cloud', x: 300, y: 70, s: 1 },
        { id: 'granero', k: 'barn', x: 92, y: 178, c: '#e03131' }, { k: 'fence', x: 140, y: 196, n: 6 },
        { k: 'tree', x: 320, y: 176, s: 0.8, fill: '#3fae5a' },
        E('🐄', 208, 222, 54, 'vaca'), E('🐑', 288, 232, 44, 'oveja'), E('🐔', 50, 248, 36), E('🌻', 340, 258, 32)
      ],
      diffs: [
        { ref: 'granero', type: 'color', set: { c: '#1c7ed6' }, msg: '¡El granero cambia de color!' },
        { ref: 'oveja', type: 'missing', msg: '¡Falta una oveja!' },
        { type: 'extra', add: E('🦆', 130, 262, 36), msg: '¡Hay un pato de más!' },
        { ref: 'vaca', type: 'size', set: { s: 78 }, msg: '¡La vaca es más grande!' },
        { ref: 'nube', type: 'move', set: { x: 250, y: 98 }, msg: '¡Esa nube está en otro sitio!' }
      ]
    },
    {
      name: 'mar', theme: 'sea', bg: bgMar,
      objs: [
        { k: 'boat', x: 290, y: 64, c: '#e03131' },
        E('🐙', 78, 150, 46, 'pulpo'), { id: 'pez', k: 'fish', x: 240, y: 120, s: 1, c: '#ff922b' },
        E('🐬', 150, 105, 44, 'delfin'), E('🐢', 170, 185, 46, 'tortuga'),
        E('🐠', 330, 160, 34), E('🦀', 215, 246, 38), E('🐚', 50, 248, 32),
        { k: 'weed', x: 20, y: 280, h: 60 }, { k: 'weed', x: 112, y: 280, h: 50 }, { k: 'weed', x: 352, y: 280, h: 70 },
        { k: 'bubble', x: 60, y: 95, r: 7 }, { k: 'bubble', x: 70, y: 72, r: 5 }, { k: 'bubble', x: 325, y: 100, r: 6 }
      ],
      diffs: [
        { ref: 'pulpo', type: 'size', set: { s: 66 }, msg: '¡El pulpo es más grande!' },
        { ref: 'pez', type: 'color', set: { c: '#9775fa' }, msg: '¡El pez cambia de color!' },
        { ref: 'tortuga', type: 'missing', msg: '¡Falta una tortuga!' },
        { type: 'extra', add: E('⭐', 310, 238, 32), msg: '¡Hay una estrella de más!' },
        { ref: 'delfin', type: 'flip', set: { flip: true }, msg: '¡El delfín mira al otro lado!' }
      ]
    },
    {
      name: 'jardín', theme: 'forest', bg: bgJardin,
      objs: [
        { k: 'sun', x: 322, y: 48, r: 20 }, { k: 'cloud', x: 90, y: 42, s: 0.85 }, { k: 'fence', x: 20, y: 132, n: 15 },
        { k: 'tree', x: 62, y: 182, s: 0.85, fill: '#3fae5a' }, { id: 'arbol', k: 'tree', x: 322, y: 178, s: 0.8, fill: '#2f9e44' },
        { k: 'flower', x: 150, y: 215, r: 10, c: '#ff922b' }, { k: 'flower', x: 40, y: 232, r: 9, c: '#ff6b9d' },
        E('🐇', 200, 248, 42), E('🍎', 110, 256, 28, 'manzana'), E('🦋', 215, 105, 36, 'mariposa'), E('🐌', 300, 252, 30, 'caracol')
      ],
      diffs: [
        { ref: 'arbol', type: 'color', set: { fill: '#f08c00' }, msg: '¡El árbol cambia de color!' },
        { ref: 'manzana', type: 'missing', msg: '¡Falta una manzana!' },
        { type: 'extra', add: E('🐞', 250, 200, 26), msg: '¡Hay una mariquita de más!' },
        { ref: 'mariposa', type: 'move', set: { x: 265, y: 62 }, msg: '¡La mariposa se ha movido!' },
        { ref: 'caracol', type: 'size', set: { s: 50 }, msg: '¡El caracol es más grande!' }
      ]
    },
    {
      name: 'cuarto', theme: 'candy', bg: bgCuarto,
      objs: [
        { k: 'win', x: 80, y: 78, w: 84, h: 84 }, { k: 'picture', x: 190, y: 70, w: 70, h: 54 },
        E('⏰', 270, 64, 34, 'reloj'), { id: 'alfombra', k: 'rug', x: 195, y: 238, rx: 72, ry: 24, c: '#4dabf7' },
        E('🧸', 95, 222, 44, 'osito'), { id: 'globo', k: 'balloon', x: 340, y: 130, r: 20, c: '#ff6b6b' },
        E('🪴', 338, 218, 42), E('🎲', 50, 258, 26)
      ],
      diffs: [
        { ref: 'alfombra', type: 'color', set: { c: '#ff922b' }, msg: '¡La alfombra cambia de color!' },
        { ref: 'osito', type: 'missing', msg: '¡Falta un osito!' },
        { ref: 'globo', type: 'color', set: { c: '#51cf66' }, msg: '¡El globo cambia de color!' },
        { type: 'extra', add: E('🧩', 318, 262, 28), msg: '¡Hay un puzle de más!' },
        { ref: 'reloj', type: 'move', set: { x: 240, y: 125 }, msg: '¡El reloj está en otro sitio!' }
      ]
    },
    {
      name: 'espacio', theme: 'night', bg: bgEspacio,
      objs: [
        { id: 'planeta', k: 'planet', x: 100, y: 108, r: 40, cb: '#74c0fc', c: '#ffd43b' },
        E('🛸', 270, 70, 46, 'ovni'), E('🌙', 318, 196, 34, 'luna'), E('🚀', 190, 230, 50, 'cohete'),
        { k: 'mascot', kind: 'robot', x: 215, y: 112, r: 20 }, E('🛰' + V, 45, 255, 34), E('☄' + V, 330, 120, 36)
      ],
      diffs: [
        { ref: 'planeta', type: 'color', set: { c: '#f783ac' }, msg: '¡El anillo cambia de color!' },
        { ref: 'ovni', type: 'missing', msg: '¡Falta una nave!' },
        { type: 'extra', add: E('🌟', 60, 200, 30), msg: '¡Hay una estrella de más!' },
        { ref: 'luna', type: 'size', set: { s: 58 }, msg: '¡La luna es más grande!' },
        { ref: 'cohete', type: 'flip', set: { flip: true }, msg: '¡El cohete mira al otro lado!' }
      ]
    }
  ];

  // ---------- lógica de escenas ----------
  const zOf = o => o.z !== undefined ? o.z : Z_KIND[o.k] !== undefined ? Z_KIND[o.k] : o.y;
  const zoneOf = o => { const b = BOUNDS[o.k](o); return { x: b[0], y: b[1], r: K.clamp(b[2] + 6, 32, 64) }; };

  function zonesFor(scene, d) {
    if (d.type === 'extra') return [zoneOf(d.add)];
    const base = scene.objs.find(o => o.id === d.ref), mod = Object.assign({}, base, d.set);
    if (d.type === 'missing') return [zoneOf(base)];
    if (d.type === 'move') return [zoneOf(base), zoneOf(mod)];
    const a = zoneOf(base), b = zoneOf(mod);
    return [{ x: a.x, y: a.y, r: Math.max(a.r, b.r) }];
  }

  function makeDiffs(scene, sides) {
    return scene.diffs.map((d, i) => Object.assign({}, d, { side: sides ? sides[i] : 'L', found: false, t0: 0, zones: zonesFor(scene, d) }));
  }

  function sceneList(scene, diffs, side) {
    const list = [];
    scene.objs.forEach(o => {
      let cur = o, gone = false;
      diffs.forEach(d => {
        if (d.type === 'extra' || d.ref !== o.id || d.side !== side) return;
        if (d.type === 'missing') gone = true; else cur = Object.assign({}, cur, d.set);
      });
      if (!gone) list.push(cur);
    });
    diffs.forEach(d => { if (d.type === 'extra' && d.side === side) list.push(d.add); });
    return list.map((o, i) => ({ o, i })).sort((a, b) => zOf(a.o) - zOf(b.o) || a.i - b.i).map(e => e.o);
  }

  function drawScene(ctx, scene, diffs, side, t) {
    scene.bg(ctx);
    sceneList(scene, diffs, side).forEach(o => DRAW[o.k](ctx, o, t));
  }

  function loadScene(s, g) {
    const scene = SCENES[s.order[s.idx]], n = scene.diffs.length;
    const sides = K.shuffle(Array.from({ length: n }, (_, i) => i % 2 ? 'R' : 'L'));
    s.scene = scene; s.diffs = makeDiffs(scene, sides);
    s.found = 0; s.timeMax = SEC_PER_DIFF * n; s.time = s.timeMax; s.missCool = 0;
    s.marks = []; s.floats = []; s.hint = null; s.phase = 'play'; s.pt = 0;
    s.say = `¡Encuentra las ${n} diferencias!`; s.mood = 'happy'; s.moodT = 0;
    g.say(`Escena ${s.idx + 1} de ${TOTAL}. Encuentra ${n} diferencias.`);
  }

  function tryHit(g, s, lx, ly) {
    if (g.state !== 'playing' || s.phase !== 'play') return;
    let best = null, bd = 1e9, known = false;
    s.diffs.forEach(d => d.zones.forEach(z => {
      const dd = Math.hypot(lx - z.x, ly - z.y);
      if (dd > z.r) return;
      if (d.found) { known = true; return; }
      if (dd < bd) { bd = dd; best = d; }
    }));
    if (best) return foundDiff(g, s, best);
    if (known || s.missCool > 0) return;
    s.missCool = MISS_COOL; s.misses++;
    s.time = Math.max(0, s.time - MISS_COST);
    s.marks.push({ x: lx, y: ly, t0: g.t });
    s.floats.push({ x: lx, y: ly, t0: g.t, text: `−${MISS_COST} s` });
    s.say = 'Ups, por ahí no. ¡Sigue mirando!'; s.mood = 'wow'; s.moodT = 0.9;
    g.sound.play('bad');
  }

  function foundDiff(g, s, d) {
    d.found = true; d.t0 = g.t; s.found++; s.score += 10; s.totalFound++;
    s.say = d.msg; s.mood = 'cheer'; s.moodT = 1.6;
    if (s.hint && s.hint.d === d) s.hint = null;
    d.zones.forEach(z => [0, 1].forEach(p => g.fx.burst(PX[p] + z.x, PY + z.y, { count: 14, speed: 120, life: 0.8, size: 8, shape: 's', colors: ['#ffd43b', '#69db7c', '#fff', '#74c0fc'] })));
    if (s.found < s.diffs.length) { g.sound.play('good'); return; }
    s.phase = 'clear'; s.pt = 0; s.bonus = Math.floor(s.time); s.score += s.bonus; s.fracSum += s.time / s.timeMax;
    s.say = '¡Las has encontrado todas!';
    g.sound.play('great'); g.fx.confetti({ count: 50 });
  }

  function askHint(g, s) {
    if (g.state !== 'playing' || s.phase !== 'play' || (s.hint && g.t < s.hint.until)) return;
    const left = s.diffs.filter(d => !d.found);
    if (!left.length) return;
    s.hint = { d: K.pick(left), until: g.t + HINT_SHOW };
    s.time = Math.max(Math.min(s.time, 3), s.time - HINT_COST);
    s.hints++; s.say = '¡Pista! Mira dentro del aro'; s.mood = 'happy'; s.moodT = 0;
    s.floats.push({ x: SW / 2, y: SH / 2, t0: g.t, text: `−${HINT_COST} s` });
    g.sound.play('whoosh');
  }

  function update(s, dt, g) {
    s.pt += dt; s.moodT = Math.max(0, s.moodT - dt); s.missCool = Math.max(0, s.missCool - dt);
    if (s.phase === 'play') {
      s.time -= dt;
      const k = g.keys, sp = 200 * dt;
      if (k.has('ArrowLeft') || k.has('KeyA')) s.cur.x -= sp;
      if (k.has('ArrowRight') || k.has('KeyD')) s.cur.x += sp;
      if (k.has('ArrowUp') || k.has('KeyW')) s.cur.y -= sp;
      if (k.has('ArrowDown') || k.has('KeyS')) s.cur.y += sp;
      s.cur.x = K.clamp(s.cur.x, 0, SW); s.cur.y = K.clamp(s.cur.y, 0, SH);
      if (s.time <= 0) {
        s.time = 0; s.phase = 'timeup'; s.pt = 0; s.mood = 'sad'; s.moodT = 9; s.say = '¡Se acabó el tiempo!';
        g.sound.play('lose');
      }
    } else if (s.phase === 'clear') {
      if (s.pt > 2) {
        if (s.idx + 1 >= TOTAL) {
          s.phase = 'done';
          const calm = s.misses + s.hints <= 6, fast = s.fracSum / TOTAL >= 0.4;
          g.finish({ title: '¡Ojo de águila!', subtitle: '¡Has encontrado todas las diferencias!', stars: 1 + (calm ? 1 : 0) + (fast ? 1 : 0), score: s.score, scoreLabel: 'Puntos', stats: [['Fallos', s.misses], ['Pistas', s.hints]] });
        } else { s.idx++; loadScene(s, g); }
      }
    } else if (s.phase === 'timeup' && s.pt > 2.8) {
      s.phase = 'done';
      g.finish({ win: false, title: '¡Casi lo logras!', subtitle: 'Se acabó el tiempo. ¡Prueba otra vez!', stars: s.idx >= 2 ? 1 : 0, score: s.score, scoreLabel: 'Puntos', stats: [['Escenas', `${s.idx}/${TOTAL}`], ['Diferencias', s.totalFound]] });
    }
    s.floats = s.floats.filter(f => g.t - f.t0 < 1.2);
    s.marks = s.marks.filter(m => g.t - m.t0 < 0.9);
  }

  // ---------- dibujo ----------
  function ring(ctx, x, y, r, color, fill) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(r, 1), 0, K.TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    ctx.lineWidth = 4.5; ctx.strokeStyle = color; ctx.stroke();
  }

  function localOf(g) {
    for (let p = 0; p < 2; p++) {
      const lx = g.pointer.x - PX[p], ly = g.pointer.y - PY;
      if (g.pointer.inside && lx >= 0 && lx <= SW && ly >= 0 && ly <= SH) return { x: lx, y: ly };
    }
    return null;
  }

  function drawPanel(ctx, s, g, p, hover) {
    const x = PX[p], t = g.t;
    K.panel(ctx, x - 6, PY - 6, SW + 12, SH + 12, { radius: 26, fill: '#fff' });
    ctx.save(); K.rr(ctx, x, PY, SW, SH, 20); ctx.clip(); ctx.translate(x, PY);
    drawScene(ctx, s.scene, s.diffs, p ? 'R' : 'L', t);
    s.diffs.forEach(d => {
      if (d.found) {
        const k = K.easeOutBack(K.clamp((t - d.t0) / 0.45, 0, 1));
        d.zones.forEach(z => ring(ctx, z.x, z.y, Math.min(z.r - 3, 48) * k * (1 + Math.sin(t * 4) * 0.03), '#37b24d', 'rgba(81,207,102,.16)'));
      } else if (s.phase === 'timeup' && s.pt > 0.3) {
        d.zones.forEach(z => ring(ctx, z.x, z.y, Math.min(z.r - 3, 48) * (1 + Math.sin(t * 6) * 0.05), '#fd7e14', 'rgba(253,126,20,.14)'));
      }
    });
    if (s.hint && t < s.hint.until && s.phase === 'play') {
      const z = s.hint.d.zones[0];
      ctx.save(); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r + 2 + Math.sin(t * 8) * 3, 0, K.TAU);
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#fab005'; ctx.stroke(); ctx.restore();
    }
    s.marks.forEach(m => {
      if (m.p !== undefined && m.p !== p) return;
      const a = 1 - (t - m.t0) / 0.9;
      ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
      [[9, '#fff'], [5, '#e03131']].forEach(([w, col]) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(m.x - 12, m.y - 12); ctx.lineTo(m.x + 12, m.y + 12); ctx.moveTo(m.x + 12, m.y - 12); ctx.lineTo(m.x - 12, m.y + 12); ctx.stroke(); });
      ctx.restore();
    });
    s.floats.forEach(f => {
      const age = t - f.t0;
      K.text(ctx, f.text, f.x, f.y - 22 - age * 36, { size: 26, weight: 700, color: '#e03131', stroke: '#fff', strokeW: 5, alpha: K.clamp(1.2 - age, 0, 1) });
    });
    const pt = s.kbd ? s.cur : hover;
    if (pt && s.phase === 'play') {
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 18, 0, K.TAU); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#1f2a5c'; ctx.stroke();
      if (s.kbd) { ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#1f2a5c'; ctx.beginPath(); ctx.moveTo(pt.x + 13, pt.y + 13); ctx.lineTo(pt.x + 26, pt.y + 26); ctx.stroke(); }
    }
    ctx.restore();
  }

  function banner(ctx, s, title, sub, good) {
    const k = K.easeOutBack(K.clamp(s.pt / 0.4, 0, 1));
    ctx.save(); ctx.translate(400, 214); ctx.scale(k, k);
    K.panel(ctx, -170, -50, 340, 100, { radius: 28, fill: good ? '#fff9db' : '#fff0f0', stroke: good ? '#fcc419' : '#ff8787', lineWidth: 4 });
    K.text(ctx, title, 0, -14, { size: 32, weight: 700, color: good ? '#e8590c' : '#c92a2a' });
    K.text(ctx, sub, 0, 24, { size: 22, weight: 700, color: '#2b3a67' });
    ctx.restore();
  }

  function drawBottom(ctx, s, g) {
    const frac = s.time / s.timeMax;
    ctx.fillStyle = 'rgba(20,30,70,.28)'; K.rr(ctx, 18, 362, 764, 10, 5); ctx.fill();
    if (frac > 0) { ctx.fillStyle = frac > 0.5 ? '#51cf66' : frac > 0.25 ? '#fcc419' : '#ff6b6b'; K.rr(ctx, 18, 362, Math.max(10, 764 * frac), 10, 5); ctx.fill(); }
    K.panel(ctx, 18, 382, 764, 98, { radius: 28, fill: 'rgba(255,255,255,.82)' });
    const mood = s.moodT > 0 ? s.mood : 'happy';
    A.mascot(ctx, 'bruno', 66, 418, 24, { mood, t: g.t, wave: mood === 'cheer' });
    K.panel(ctx, 112, 398, 360, 66, { radius: 22, fill: '#fff', stroke: '#d0d8f0' });
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(114, 420); ctx.lineTo(100, 432); ctx.lineTo(114, 442); ctx.closePath(); ctx.fill();
    K.text(ctx, s.say, 292, 431, { size: 21, weight: 700, color: '#2b3a67' });
    K.panel(ctx, 486, 398, 112, 66, { radius: 22, fill: '#e7f5ff', stroke: '#74c0fc' });
    K.text(ctx, `🔎 ${s.found}/${s.diffs.length}`, 542, 432, { size: 30, weight: 700, color: '#1864ab' });
    const over = s.phase !== 'play';
    g.ui.button('pista', 612, 398, 160, 66, '💡 Pista', { color: '#f59f00', size: 26, disabled: over, onClick: () => askHint(g, s) });
  }

  return K.start({
    id: 'diferencias', title: 'Las diferencias', typing: false,
    best: { key: 'diferenciasHigh', nameKey: 'diferenciasHighName' },
    init(g) {
      const s = { order: K.shuffle(SCENES.map((_, i) => i)).slice(0, TOTAL), idx: 0, score: 0, misses: 0, hints: 0, totalFound: 0, fracSum: 0, bonus: 0, cur: { x: SW / 2, y: SH / 2 }, kbd: false };
      s.tools = { SCENES, makeDiffs, drawScene, SW, SH };
      loadScene(s, g);
      return s;
    },
    update,
    onPointer(type, x, y, s, g) {
      if (type !== 'down') return;
      for (let p = 0; p < 2; p++) {
        const lx = x - PX[p], ly = y - PY;
        if (lx >= 0 && lx <= SW && ly >= 0 && ly <= SH) {
          const before = s.marks.length;
          s.kbd = false; tryHit(g, s, lx, ly);
          if (s.marks.length > before) s.marks[s.marks.length - 1].p = p;
          return;
        }
      }
    },
    onKey(e, s, g) {
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'A', 'd', 'D', 'w', 'W', 's', 'S'].includes(k)) s.kbd = true;
      else if (k === 'Enter') { s.kbd = true; tryHit(g, s, s.cur.x, s.cur.y); }
      else if (k === ' ') askHint(g, s);
    },
    render(ctx, s, g) {
      A.bg(ctx, s.scene.theme, g.t);
      const hover = s.kbd ? null : localOf(g);
      drawPanel(ctx, s, g, 0, hover);
      drawPanel(ctx, s, g, 1, hover);
      drawBottom(ctx, s, g);
      if (s.phase === 'clear') banner(ctx, s, '🎉 ¡Muy bien!', `+${s.bonus} puntos por el tiempo`, true);
      else if (s.phase === 'timeup') banner(ctx, s, '⏰ ¡Tiempo!', 'Mira las que faltaban', false);
      g.ui.hud({ score: s.score, level: `Escena ${s.idx + 1}/${TOTAL}`, time: s.time, best: g.bestValue || undefined });
    }
  });
};
