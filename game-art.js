// GameKit.art · dibujo compartido: fondos, mascotas originales, globos, teclado y más.
// Todo es vectorial (canvas) o emoji del sistema: sin imágenes externas ni marcas registradas.
(function () {
  'use strict';
  const K = window.GameKit;
  if (!K) { console.error('game-art.js necesita game-kit.js'); return; }
  const { W, H, TAU, rr, text, star, heart, clamp, shade } = K;

  function seeded(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- elementos sueltos ----------
  function cloud(ctx, x, y, s = 1, alpha = 0.95) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = alpha; ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-26, 6, 20, 0, TAU); ctx.arc(-4, -6, 26, 0, TAU); ctx.arc(24, 4, 22, 0, TAU); ctx.arc(2, 12, 22, 0, TAU);
    ctx.fill(); ctx.restore();
  }
  function sun(ctx, x, y, r = 40, t = 0) {
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.2);
    g.addColorStop(0, 'rgba(255,240,150,.85)'); g.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, TAU); ctx.fill();
    ctx.rotate(t * 0.2); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.lineTo(r * 1.5, 0); ctx.stroke(); }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.55, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function moon(ctx, x, y, r = 34) {
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2);
    g.addColorStop(0, 'rgba(255,250,210,.5)'); g.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(214,200,140,.55)';
    [[-8, -6, 7], [10, 8, 5], [4, -14, 4]].forEach(([dx, dy, rad]) => { ctx.beginPath(); ctx.arc(dx * r / 34, dy * r / 34, rad * r / 34, 0, TAU); ctx.fill(); });
    ctx.restore();
  }
  function tree(ctx, x, y, s = 1, fill = '#3fae5a') {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#8a5a35'; rr(ctx, -7, -40, 14, 42, 4); ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(0, -66, 34, 0, TAU); ctx.arc(-24, -44, 24, 0, TAU); ctx.arc(24, -44, 24, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(-10, -76, 14, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function flower(ctx, x, y, r = 8, color = '#ff6b9d', t = 0) {
    ctx.save(); ctx.translate(x, y + Math.sin(t * 2 + x) * 1.2);
    ctx.strokeStyle = '#2f8f4e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, r); ctx.lineTo(0, r * 3.4); ctx.stroke();
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * TAU / 5) * r * 0.8, Math.sin(i * TAU / 5) * r * 0.8, r * 0.7, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function balloon(ctx, x, y, r, color, label, o = {}) {
    ctx.save(); ctx.translate(x, y);
    if (o.sway) ctx.rotate(Math.sin(o.sway) * 0.06);
    ctx.strokeStyle = 'rgba(80,90,120,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, r * 1.1); ctx.quadraticCurveTo(r * 0.25, r * 1.6, -r * 0.1, r * 2.2); ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
    g.addColorStop(0, shade(color, 0.55)); g.addColorStop(0.55, color); g.addColorStop(1, shade(color, -0.25));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, r * 1.12);
    ctx.bezierCurveTo(-r * 1.2, r * 0.45, -r * 1.05, -r * 1.05, 0, -r * 1.05);
    ctx.bezierCurveTo(r * 1.05, -r * 1.05, r * 1.2, r * 0.45, 0, r * 1.12);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.moveTo(-r * 0.14, r * 1.2); ctx.lineTo(r * 0.14, r * 1.2); ctx.lineTo(0, r * 1.02); ctx.fillStyle = shade(color, -0.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.42, -r * 0.5, r * 0.16, r * 0.3, -0.5, 0, TAU); ctx.fill();
    if (label !== undefined && label !== '') text(ctx, label, 0, -r * 0.05, { size: o.size || r * 1.05, color: '#fff', stroke: 'rgba(0,0,0,.28)', weight: 700 });
    ctx.restore();
  }

  function emoji(ctx, ch, x, y, size, o = {}) {
    ctx.save(); ctx.translate(x, y);
    if (o.rotate) ctx.rotate(o.rotate);
    if (o.scale) ctx.scale(o.scale, o.scale);
    if (o.flip) ctx.scale(-1, 1);
    if (o.shadow !== false) { ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = size * 0.2; ctx.shadowOffsetY = size * 0.08; }
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    ctx.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Los emoji en color heredan la opacidad del fillStyle: se fija uno opaco.
    ctx.fillStyle = o.color || '#000';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }

  // ---------- fondos ----------
  const bgCache = {};
  const hills = (c, rand, base, colors, amp) => {
    colors.forEach((col, i) => {
      const y0 = base + i * 38, ph = rand() * 6;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) c.lineTo(x, y0 - Math.sin(x / 130 + ph + i * 1.7) * amp + Math.cos(x / 70 + ph) * amp * 0.3);
      c.lineTo(W, H); c.closePath(); c.fill();
    });
  };
  const grad = (c, stops, y1 = H) => { const g = c.createLinearGradient(0, 0, 0, y1); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, W, H); };

  const THEMES = {
    sky(c, r) {
      grad(c, [[0, '#6cc8ff'], [0.6, '#bfeaff'], [1, '#effcff']]);
      hills(c, r, 360, ['#9ad96b', '#7acb5a', '#58b84e'], 26);
      for (let i = 0; i < 16; i++) flower(c, rr0(r, 20, W - 20), rr0(r, 420, 480), 6 + r() * 3, ['#ff6b9d', '#ffd23f', '#fff', '#ff9f43'][i % 4]);
    },
    sunset(c, r) {
      grad(c, [[0, '#5b4ad6'], [0.45, '#ff8fab'], [0.8, '#ffc27a'], [1, '#ffe7a8']]);
      c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(560, 330, 56, 0, TAU); c.fill();
      hills(c, r, 380, ['#8f5fb5', '#6c4a9e', '#4b3a85'], 28);
    },
    night(c, r) {
      grad(c, [[0, '#141a4a'], [0.6, '#3c3a86'], [1, '#6b5fb0']]);
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; c.beginPath(); c.arc(r() * W, r() * 330, 0.8 + r() * 1.8, 0, TAU); c.fill(); }
      moon(c, 650, 90, 34);
      hills(c, r, 400, ['#2f3a7a', '#222b63', '#161d4d'], 24);
    },
    space(c, r) {
      grad(c, [[0, '#070a26'], [0.55, '#1a1450'], [1, '#2d1b69']]);
      [['#7a3cff', 200, 150, 230], ['#ff4fa3', 620, 320, 200], ['#2ec4ff', 420, 60, 180]].forEach(([col, x, y, rad]) => {
        const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      });
      for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; c.beginPath(); c.arc(r() * W, r() * H, 0.6 + r() * 1.7, 0, TAU); c.fill(); }
      const pl = (x, y, rad, a, b) => { const g = c.createRadialGradient(x - rad * 0.4, y - rad * 0.4, rad * 0.1, x, y, rad); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); };
      pl(110, 400, 54, '#ffcf8a', '#d9822b'); pl(700, 110, 36, '#9fe6ff', '#2a86c8');
      c.strokeStyle = 'rgba(255,230,180,.7)'; c.lineWidth = 6; c.beginPath(); c.ellipse(110, 400, 84, 16, -0.3, 0, TAU); c.stroke();
    },
    sea(c, r) {
      grad(c, [[0, '#7fdcff'], [0.3, '#bdf1ff']], 190);
      const g = c.createLinearGradient(0, 160, 0, H); g.addColorStop(0, '#2fb7e8'); g.addColorStop(0.6, '#1583c4'); g.addColorStop(1, '#0d4f93');
      c.fillStyle = g; c.fillRect(0, 160, W, H - 160);
      c.fillStyle = '#f2d89a'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, 462 + Math.sin(x / 90) * 8); c.lineTo(W, H); c.fill();
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(r() * W, 200 + r() * 240, 2 + r() * 6, 0, TAU); c.fill(); }
    },
    forest(c, r) {
      grad(c, [[0, '#a8e6b0'], [0.6, '#d6f5c4'], [1, '#f4ffe0']]);
      for (let i = 0; i < 9; i++) tree(c, 30 + i * 95 + r() * 30, 300 + r() * 40, 0.9 + r() * 0.5, ['#2f9e5b', '#3fae5a', '#4cbf62'][i % 3]);
      c.fillStyle = '#5fbf55'; c.fillRect(0, 410, W, 90);
      c.fillStyle = '#4aa845'; c.fillRect(0, 410, W, 10);
    },
    paper(c) {
      c.fillStyle = '#fff9e8'; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(80,140,220,.28)'; c.lineWidth = 2;
      for (let y = 70; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.strokeStyle = 'rgba(235,90,90,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 0); c.lineTo(70, H); c.stroke();
      c.fillStyle = 'rgba(120,150,210,.35)'; for (let y = 60; y < H; y += 120) { c.beginPath(); c.arc(26, y, 9, 0, TAU); c.fill(); }
    },
    candy(c, r) {
      grad(c, [[0, '#ffd1e8'], [1, '#c8f2ff']]);
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.3})`; c.beginPath(); c.arc(r() * W, r() * H, 6 + r() * 16, 0, TAU); c.fill(); }
    },
    city(c, r) {
      grad(c, [[0, '#8fd1ff'], [1, '#f6e8ff']]);
      for (let layer = 0; layer < 2; layer++) {
        c.fillStyle = layer ? '#6f86c9' : '#9db0e0';
        for (let x = -10; x < W; x += 56) {
          const h = 90 + r() * (layer ? 130 : 190); c.fillRect(x, 420 - h + layer * 20, 48, h + 80);
          c.fillStyle = 'rgba(255,255,200,.55)';
          for (let wy = 420 - h + 12 + layer * 20; wy < 410; wy += 24) for (let wx = x + 8; wx < x + 40; wx += 16) if (r() > 0.35) c.fillRect(wx, wy, 8, 12);
          c.fillStyle = layer ? '#6f86c9' : '#9db0e0';
        }
      }
      c.fillStyle = '#5a6a9a'; c.fillRect(0, 440, W, 60);
    },
    desert(c, r) {
      grad(c, [[0, '#ffb870'], [0.5, '#ffe0a8'], [1, '#fff3d6']]);
      c.fillStyle = '#ffe9b3'; c.beginPath(); c.arc(640, 120, 50, 0, TAU); c.fill();
      hills(c, r, 380, ['#f4c986', '#e8b56a', '#d99f55'], 22);
    }
  };
  function rr0(r, a, b) { return a + r() * (b - a); }

  function bgLayer(theme) {
    if (!THEMES[theme]) theme = 'sky';
    if (!bgCache[theme]) {
      const off = document.createElement('canvas'); off.width = W * 2; off.height = H * 2;
      const c = off.getContext('2d'); c.scale(2, 2);
      THEMES[theme](c, seeded(theme.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)));
      bgCache[theme] = off;
    }
    return bgCache[theme];
  }
  // Dibuja el fondo del tema y una capa ligera animada (nubes, estrellas, olas).
  function bg(ctx, theme = 'sky', t = 0) {
    ctx.drawImage(bgLayer(theme), 0, 0, W, H);
    if (theme === 'sky' || theme === 'forest' || theme === 'city') {
      for (let i = 0; i < 3; i++) cloud(ctx, ((t * (8 + i * 4) + i * 300) % (W + 200)) - 100, 70 + i * 55, 0.9 + i * 0.25, 0.9);
    } else if (theme === 'night' || theme === 'space') {
      const rand = seeded(5);
      for (let i = 0; i < 14; i++) {
        const x = rand() * W, y = rand() * (theme === 'night' ? 320 : H), a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.9);
        ctx.fillStyle = `rgba(255,255,255,${0.25 + a * 0.6})`; ctx.beginPath(); ctx.arc(x, y, 1.5 + a * 1.4, 0, TAU); ctx.fill();
      }
    } else if (theme === 'sea') {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const y = 175 + i * 6 + (i % 2) * 3; ctx.beginPath();
        for (let x = 0; x <= W; x += 16) ctx[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / 40 + t * 1.6 + i) * 3);
        ctx.stroke();
      }
    }
  }

  // ---------- mascotas ----------
  const LOOKS = {
    gato:   { skin: '#ffb86b', ear: 'cat',   inner: '#ff8fab', nose: '#ff8fab', whiskers: true,  muzzle: '#fff0dc' },
    perro:  { skin: '#d9a56e', ear: 'drop',  inner: '#8b5a2b', nose: '#3a2a22', muzzle: '#fbe5c8' },
    conejo: { skin: '#f6f0ff', ear: 'bunny', inner: '#ffb3cc', nose: '#ff8fab', muzzle: '#ffffff' },
    oso:    { skin: '#b07a52', ear: 'round', inner: '#8b5a2b', nose: '#3a2a22', muzzle: '#f2d2ac' },
    pollo:  { skin: '#ffe066', ear: 'tuft',  inner: '#ff6b6b', nose: '#ff9f1c', beak: true },
    buho:   { skin: '#a67c52', ear: 'tuft2', inner: '#7a5634', nose: '#ff9f1c', beak: true, bigEyes: true, muzzle: '#f0d9b5' },
    rana:   { skin: '#7bd88f', ear: 'eyes',  inner: '#fff',    nose: '#2f8f4e', muzzle: '#c8f5cf' },
    panda:  { skin: '#ffffff', ear: 'round', inner: '#2b2b2b', nose: '#2b2b2b', patch: true, muzzle: '#ffffff' },
    robot:  { skin: '#a9bde8', robot: true },
    bruno:  { skin: '#ffd3ad', human: 'bruno' },
    vega:   { skin: '#ffd3ad', human: 'vega' }
  };
  const KINDS = Object.keys(LOOKS);

  function eye(ctx, x, y, r, mood, blink, dir) {
    if (mood === 'sleep' || blink) {
      ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = Math.max(2, r * 0.3); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); return;
    }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.stroke();
    ctx.fillStyle = '#2b2b3a'; ctx.beginPath(); ctx.arc(x + dir * r * 0.25, y + r * 0.05, r * 0.58, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + dir * r * 0.25 - r * 0.2, y - r * 0.2, r * 0.2, 0, TAU); ctx.fill();
  }
  function mouth(ctx, x, y, w, mood, color = '#2b2b3a') {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(2, w * 0.1); ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'wow') { ctx.ellipse(x, y + w * 0.1, w * 0.22, w * 0.3, 0, 0, TAU); ctx.fillStyle = '#7a1f3d'; ctx.fill(); ctx.stroke(); return; }
    if (mood === 'sad') { ctx.arc(x, y + w * 0.5, w * 0.4, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); return; }
    if (mood === 'sleep') { ctx.moveTo(x - w * 0.2, y + w * 0.1); ctx.lineTo(x + w * 0.2, y + w * 0.1); ctx.stroke(); return; }
    if (mood === 'cheer') { ctx.moveTo(x - w * 0.45, y - w * 0.05); ctx.quadraticCurveTo(x, y + w * 0.75, x + w * 0.45, y - w * 0.05); ctx.closePath(); ctx.fillStyle = '#7a1f3d'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(x, y + w * 0.3, w * 0.2, w * 0.12, 0, 0, TAU); ctx.fill(); return; }
    ctx.arc(x, y - w * 0.12, w * 0.38, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }

  // Dibuja una mascota. (x, y) = centro de la cabeza, `size` = radio de la cabeza.
  // o: { mood:'happy'|'cheer'|'wow'|'sad'|'sleep', t, flip, body:'#color', look:-1..1 }
  function mascot(ctx, kind, x, y, size, o = {}) {
    const L = LOOKS[kind] || LOOKS.gato, r = size, t = o.t || 0, mood = o.mood || 'happy';
    const blink = (t % 3.4) > 3.25;
    const dir = o.look === undefined ? Math.sin(t * 0.8) * 0.6 : o.look;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * r * 0.025);
    if (o.flip) ctx.scale(-1, 1);
    if (mood === 'cheer') ctx.translate(0, -Math.abs(Math.sin(t * 8)) * r * 0.18);
    ctx.lineJoin = 'round';
    // cuerpo
    if (o.body !== false) {
      const bc = typeof o.body === 'string' ? o.body : (L.human === 'vega' ? '#ff7eb6' : L.human === 'bruno' ? '#4a90e2' : shade(L.skin, -0.08));
      ctx.fillStyle = bc; rr(ctx, -r * 0.62, r * 0.72, r * 1.24, r * 0.95, r * 0.4); ctx.fill();
      if (L.human === 'vega') { ctx.beginPath(); ctx.moveTo(-r * 0.62, r * 1.5); ctx.lineTo(-r * 0.9, r * 1.9); ctx.lineTo(r * 0.9, r * 1.9); ctx.lineTo(r * 0.62, r * 1.5); ctx.fill(); }
      const wave = o.wave ? Math.sin(t * 9) * 0.5 : 0;
      ctx.fillStyle = L.human ? '#ffd3ad' : shade(L.skin, -0.04);
      ctx.beginPath(); ctx.arc(-r * 0.72, r * 1.05 + (o.wave ? -r * 0.25 : 0), r * 0.17, 0, TAU); ctx.arc(r * 0.72, r * 1.05 - (o.wave ? r * 0.5 + wave * r * 0.2 : 0), r * 0.17, 0, TAU); ctx.fill();
    }
    // orejas / pelo detrás
    ctx.fillStyle = L.skin;
    const earTri = (sx) => { ctx.beginPath(); ctx.moveTo(sx * r * 0.2, -r * 0.8); ctx.lineTo(sx * r * 0.95, -r * 1.25); ctx.lineTo(sx * r * 0.88, -r * 0.2); ctx.closePath(); };
    if (L.ear === 'cat') { [-1, 1].forEach(s => { earTri(s); ctx.fillStyle = L.skin; ctx.fill(); ctx.fillStyle = L.inner; ctx.save(); ctx.translate(s * r * 0.08, r * 0.06); ctx.scale(0.62, 0.62); earTri(s); ctx.fill(); ctx.restore(); ctx.fillStyle = L.skin; }); }
    if (L.ear === 'bunny') { [-1, 1].forEach(s => { ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(s * r * 0.42, -r * 1.35 + (s < 0 ? Math.sin(t * 2) * 3 : 0), r * 0.26, r * 0.78, s * 0.12, 0, TAU); ctx.fill(); ctx.fillStyle = L.inner; ctx.beginPath(); ctx.ellipse(s * r * 0.42, -r * 1.3, r * 0.13, r * 0.55, s * 0.12, 0, TAU); ctx.fill(); }); }
    if (L.ear === 'round') { [-1, 1].forEach(s => { ctx.fillStyle = L.patch ? '#2b2b2b' : L.skin; ctx.beginPath(); ctx.arc(s * r * 0.74, -r * 0.78, r * 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = L.inner; ctx.beginPath(); ctx.arc(s * r * 0.74, -r * 0.78, r * 0.15, 0, TAU); ctx.fill(); }); }
    if (L.ear === 'drop') { [-1, 1].forEach(s => { ctx.fillStyle = L.inner; ctx.beginPath(); ctx.ellipse(s * r * 0.92, -r * 0.1, r * 0.28, r * 0.6, s * 0.35, 0, TAU); ctx.fill(); }); }
    if (L.ear === 'tuft' || L.ear === 'tuft2') {
      ctx.fillStyle = L.inner;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(i * r * 0.18, -r * 1.0, r * 0.12, r * 0.26, i * 0.4, 0, TAU); ctx.fill(); }
    }
    if (L.human === 'vega') {
      ctx.fillStyle = '#7b4a2a';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * r * 1.02, r * 0.2, r * 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(s * r * 1.02, r * 0.62, r * 0.2, r * 0.42, 0, 0, TAU); ctx.fill(); });
    }
    if (L.robot) {
      ctx.strokeStyle = '#7d8fb8'; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(0, -r * 0.95); ctx.lineTo(0, -r * 1.3); ctx.stroke();
      ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ff5d73' : '#ffb4bf'; ctx.beginPath(); ctx.arc(0, -r * 1.36, r * 0.14, 0, TAU); ctx.fill();
    }
    // cabeza
    const headGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.15);
    headGrad.addColorStop(0, shade(L.skin, 0.32)); headGrad.addColorStop(1, L.skin);
    ctx.fillStyle = headGrad; ctx.strokeStyle = shade(L.skin, -0.28); ctx.lineWidth = Math.max(2, r * 0.05);
    if (L.robot) { rr(ctx, -r * 0.95, -r * 0.85, r * 1.9, r * 1.7, r * 0.4); } else { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); }
    ctx.fill(); ctx.stroke();
    if (L.patch) { ctx.fillStyle = '#2b2b2b'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * r * 0.4, -r * 0.1, r * 0.2, r * 0.27, s * 0.5, 0, TAU); ctx.fill(); }); }
    if (L.muzzle) { ctx.fillStyle = L.muzzle; ctx.beginPath(); ctx.ellipse(0, r * 0.34, r * 0.5, r * 0.36, 0, 0, TAU); ctx.fill(); }
    if (L.human === 'bruno') {
      ctx.fillStyle = '#5b3a22'; ctx.beginPath(); ctx.arc(0, -r * 0.1, r * 1.04, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(r * 0.5, -r * 0.62, 0, -r * 0.55); ctx.quadraticCurveTo(-r * 0.6, -r * 0.7, -r * 1.0, -r * 0.2); ctx.fill();
      ctx.fillStyle = '#e24b4b'; ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.98, Math.PI * 1.06, Math.PI * 1.94); ctx.closePath(); ctx.fill(); rr(ctx, -r * 0.2, -r * 0.62, r * 1.3, r * 0.2, r * 0.1); ctx.fill();
    }
    if (L.human === 'vega') {
      ctx.fillStyle = '#7b4a2a'; ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 1.04, Math.PI * 1.0, Math.PI * 2.0); ctx.quadraticCurveTo(r * 0.55, -r * 0.45, 0, -r * 0.45); ctx.quadraticCurveTo(-r * 0.55, -r * 0.5, -r * 1.04, -r * 0.05); ctx.fill();
      ctx.fillStyle = '#ff5d9e'; ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.95); ctx.lineTo(r * 0.95, -r * 1.12); ctx.lineTo(r * 0.8, -r * 0.7); ctx.closePath(); ctx.moveTo(r * 0.45, -r * 0.95); ctx.lineTo(r * 0.12, -r * 1.2); ctx.lineTo(r * 0.12, -r * 0.7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.46, -r * 0.95, r * 0.1, 0, TAU); ctx.fillStyle = '#ffd23f'; ctx.fill();
    }
    // cara
    const ey = L.ear === 'eyes' ? -r * 0.55 : -r * 0.08, ex = r * 0.38, er = r * (L.bigEyes ? 0.3 : L.ear === 'eyes' ? 0.3 : 0.2);
    if (L.ear === 'eyes') { ctx.fillStyle = L.skin; ctx.strokeStyle = shade(L.skin, -0.28); ctx.lineWidth = Math.max(2, r * 0.05); [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * ex, ey, er * 1.35, 0, TAU); ctx.fill(); ctx.stroke(); }); }
    if (L.robot) {
      ctx.fillStyle = '#1b2a4a'; rr(ctx, -r * 0.7, -r * 0.5, r * 1.4, r * 0.95, r * 0.25); ctx.fill();
      ctx.fillStyle = mood === 'sad' ? '#ff8f8f' : '#7bf0c8';
      if (mood === 'sleep' || blink) { ctx.fillRect(-r * 0.45, -r * 0.1, r * 0.3, r * 0.06); ctx.fillRect(r * 0.15, -r * 0.1, r * 0.3, r * 0.06); }
      else { ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.1, r * 0.16, 0, TAU); ctx.arc(r * 0.3, -r * 0.1, r * 0.16, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = r * 0.08; ctx.lineCap = 'round'; ctx.beginPath();
      if (mood === 'sad') ctx.arc(0, r * 0.38, r * 0.22, 1.15 * Math.PI, 1.85 * Math.PI); else ctx.arc(0, r * 0.12, r * 0.25, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      eye(ctx, -ex, ey, er, mood, blink, dir); eye(ctx, ex, ey, er, mood, blink, dir);
      if (mood === 'sad') { ctx.strokeStyle = '#2b2b3a'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-ex - er, ey - er * 1.3); ctx.lineTo(-ex + er, ey - er * 1.7); ctx.moveTo(ex + er, ey - er * 1.3); ctx.lineTo(ex - er, ey - er * 1.7); ctx.stroke(); }
      if (L.beak) { ctx.fillStyle = L.nose; ctx.beginPath(); ctx.moveTo(-r * 0.16, r * 0.14); ctx.lineTo(r * 0.16, r * 0.14); ctx.lineTo(0, r * 0.42); ctx.closePath(); ctx.fill(); }
      else if (L.nose) { ctx.fillStyle = L.nose; ctx.beginPath(); ctx.ellipse(0, r * 0.18, r * 0.12, r * 0.09, 0, 0, TAU); ctx.fill(); }
      if (!L.beak) mouth(ctx, 0, r * 0.38, r * 0.7, mood);
      else if (mood === 'wow' || mood === 'cheer') mouth(ctx, 0, r * 0.52, r * 0.4, 'wow');
      ctx.fillStyle = 'rgba(255,107,157,.38)'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * r * 0.66, r * 0.28, r * 0.15, r * 0.1, 0, 0, TAU); ctx.fill(); });
      if (L.whiskers) { ctx.strokeStyle = 'rgba(60,40,30,.55)'; ctx.lineWidth = 1.6; [-1, 1].forEach(s => [0, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(s * r * 0.4, r * 0.28 + k * r * 0.1); ctx.lineTo(s * r * 0.98, r * 0.18 + k * r * 0.2); ctx.stroke(); })); }
    }
    ctx.restore();
  }

  // ---------- teclado español ----------
  const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
  const FINGER = {
    q: ['I', 'meñique'], a: ['I', 'meñique'], z: ['I', 'meñique'],
    w: ['I', 'anular'], s: ['I', 'anular'], x: ['I', 'anular'],
    e: ['I', 'corazón'], d: ['I', 'corazón'], c: ['I', 'corazón'],
    r: ['I', 'índice'], f: ['I', 'índice'], v: ['I', 'índice'], t: ['I', 'índice'], g: ['I', 'índice'], b: ['I', 'índice'],
    y: ['D', 'índice'], h: ['D', 'índice'], n: ['D', 'índice'], u: ['D', 'índice'], j: ['D', 'índice'], m: ['D', 'índice'],
    i: ['D', 'corazón'], k: ['D', 'corazón'],
    o: ['D', 'anular'], l: ['D', 'anular'],
    p: ['D', 'meñique'], 'ñ': ['D', 'meñique'],
    ' ': ['D', 'pulgar']
  };
  const FINGER_COLOR = { 'meñique': '#ff9cc2', 'anular': '#ffb86b', 'corazón': '#ffe066', 'índice': '#8be28f', 'pulgar': '#79c8ff' };
  function fingerOf(ch) {
    const k = String(ch).toLowerCase();
    const f = FINGER[k] || FINGER[K.noAccent(k)];
    if (!f) return null;
    return { hand: f[0] === 'I' ? 'izquierda' : 'derecha', finger: f[1], color: FINGER_COLOR[f[1]] };
  }
  // Teclado dibujado. o: { highlight:'a', pressed:'a', colors:true, dim:true }
  function keyboard(ctx, x, y, w, o = {}) {
    const u = w / 10.4, pad = Math.max(2, u * 0.07), hl = o.highlight ? K.noAccent(o.highlight) === ' ' ? ' ' : String(o.highlight).toLowerCase() : null;
    const pr = o.pressed ? String(o.pressed).toLowerCase() : null;
    const offs = [0, 0.3, 0.85];
    const keyAt = (ch, kx, ky, kw) => {
      const f = FINGER[ch], isHl = hl === ch || (hl && K.noAccent(hl) === ch && ch !== 'ñ'), isPr = pr === ch;
      const base = o.colors === false || !f ? '#ffffff' : FINGER_COLOR[f[1]];
      ctx.save();
      if (isHl) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 16; }
      const push = isPr ? 3 : 0;
      rr(ctx, kx + pad, ky + pad + 4, kw - pad * 2, u - pad * 2, u * 0.2); ctx.fillStyle = shade(base, -0.35); ctx.fill();
      rr(ctx, kx + pad, ky + pad + push, kw - pad * 2, u - pad * 2, u * 0.2);
      ctx.fillStyle = isHl ? '#ffffff' : (o.dim && hl ? shade(base, 0.35) : base); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = isHl ? 4 : 2; ctx.strokeStyle = isHl ? '#e63946' : 'rgba(0,0,0,.18)'; ctx.stroke();
      ctx.restore();
      if (ch !== ' ') text(ctx, ch.toUpperCase(), kx + kw / 2, ky + u / 2 + push, { size: u * 0.46, color: '#2b3a67', weight: 700 });
      else text(ctx, 'espacio', kx + kw / 2, ky + u / 2 + push, { size: u * 0.3, color: '#2b3a67', weight: 700 });
    };
    ROWS.forEach((row, ri) => row.split('').forEach((ch, ci) => keyAt(ch, x + (offs[ri] + ci) * u, y + ri * u, u)));
    keyAt(' ', x + 2.8 * u, y + 3 * u, 4.6 * u);
    return { u, height: 4 * u, key: ch => ({ x: x + 0, y }) };
  }

  function keycap(ctx, x, y, w, h, label, o = {}) {
    rr(ctx, x, y + 4, w, h, 8); ctx.fillStyle = '#9aa7c7'; ctx.fill();
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = o.fill || '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#6b7aa3'; ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, { size: o.size || Math.min(22, h * 0.55), color: '#2b3a67', weight: 700 });
  }

  K.art = { seeded, cloud, sun, moon, tree, flower, balloon, emoji, bg, themes: Object.keys(THEMES), mascot, kinds: KINDS, keyboard, keycap, fingerOf, fingerColors: FINGER_COLOR };
})();
