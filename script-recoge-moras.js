// Recoge moras: Bruno y Vega sostienen juntos una cesta bajo la zarza. Usa el motor «cesta» de game-catcher.js.
window.registerGame = function () {
  const K = GameKit, A = K.art, adv = K.adv;
  const { W, TAU, clamp, rr, text, shade } = K;

  // ---------- fondo y zarza (se dibujan una sola vez en lienzos de caché) ----------
  function leaf3(c, x, y, s, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.strokeStyle = shade(col, -0.35); c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(0, s * 0.5); c.lineTo(0, -s * 0.3); c.stroke();
    [[0, -s * 1.15, 0], [-s * 0.72, -s * 0.38, -0.95], [s * 0.72, -s * 0.38, 0.95]].forEach(([lx, ly, lr]) => {
      c.save(); c.translate(lx, ly); c.rotate(lr);
      c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.92, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, s * 0.8); c.lineTo(0, -s * 0.8); c.stroke();
      c.strokeStyle = shade(col, -0.3); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.92, 0, 0, TAU); c.stroke();
      c.restore();
    });
    c.restore();
  }

  function bloom(c, x, y, r) {
    c.save(); c.translate(x, y);
    for (let i = 0; i < 5; i++) {
      c.save(); c.rotate(i * TAU / 5);
      c.fillStyle = '#fff5fa'; c.strokeStyle = '#f2a6c4'; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.46, r * 0.62, 0, 0, TAU); c.fill(); c.stroke();
      c.restore();
    }
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, 0, r * 0.32, 0, TAU); c.fill();
    c.fillStyle = '#e8a317'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(Math.cos(i * 1.05) * r * 0.2, Math.sin(i * 1.05) * r * 0.2, 1.4, 0, TAU); c.fill(); }
    c.restore();
  }

  function cane(c, x0, y0, cx, cy, x1, y1, rnd) {
    const pt = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
    c.lineCap = 'round';
    c.strokeStyle = '#5f3144'; c.lineWidth = 7; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
    c.strokeStyle = '#8a566b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0 - 1, y0); c.quadraticCurveTo(cx - 1, cy, x1 - 1, y1); c.stroke();
    c.fillStyle = '#4a2434';
    for (let u = 0.12; u < 1; u += 0.11) {
      const [px, py] = pt(u), [qx, qy] = pt(u + 0.02), a = Math.atan2(qy - py, qx - px) + (rnd() < 0.5 ? 1.6 : -1.6);
      c.beginPath(); c.moveTo(px - Math.sin(a) * 2.4, py + Math.cos(a) * 2.4); c.lineTo(px + Math.sin(a) * 2.4, py - Math.cos(a) * 2.4); c.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); c.closePath(); c.fill();
    }
    return pt;
  }

  function smallBerry(c, x, y, r, col) {
    c.fillStyle = col;
    [[0, 0], [-r * 0.9, r * 0.7], [r * 0.9, r * 0.7], [0, r * 1.5]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.3, r * 0.3, 0, TAU); c.fill();
  }

  function drawCanopy(c) {
    const rnd = A.seeded(21);
    const edge = (x) => 52 + Math.sin(x / 53) * 14 + Math.sin(x / 17 + 1) * 6;
    const g = c.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, '#184d27'); g.addColorStop(1, '#2f7d3a');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, edge(0));
    for (let x = 0; x <= W; x += 14) c.lineTo(x, edge(x));
    c.lineTo(W, 0); c.closePath(); c.fill();
    const greens = ['#2f8a3a', '#3fa34a', '#2a7a35', '#58b45a', '#337f3d'];
    for (let x = -10; x < W + 20; x += 24) leaf3(c, x, rnd() * 26 + 12, 15 + rnd() * 5, rnd() * 6, greens[(rnd() * 5) | 0]);
    for (let i = 0; i < 10; i++) {
      const x0 = i * 86 - 20 + rnd() * 50, dx = (rnd() - 0.5) * 120, len = 55 + rnd() * 55;
      const pt = cane(c, x0, 24, x0 + dx * 0.25, 30 + len * 0.55, x0 + dx, 30 + len, rnd);
      [0.45, 0.72, 1].forEach((u) => { const [px, py] = pt(u); leaf3(c, px, py, 13 + rnd() * 4, Math.PI + (rnd() - 0.5) * 1.8, greens[(rnd() * 5) | 0]); });
      if (i % 3 === 1) { const [px, py] = pt(0.86); smallBerry(c, px + 6, py, 5.5, i % 2 ? '#d6336c' : '#7bb33e'); }
    }
    for (let x = 6; x < W; x += 30) leaf3(c, x + rnd() * 16, edge(x) + rnd() * 10 - 2, 14 + rnd() * 6, Math.PI + (rnd() - 0.5) * 1.5, greens[(rnd() * 5) | 0]);
    for (let i = 0; i < 9; i++) bloom(c, 40 + i * 88 + rnd() * 30, edge(60 + i * 88) + 6 + rnd() * 12, 9 + rnd() * 3);
  }

  function drawBackdrop(c) {
    const rnd = A.seeded(7);
    const sky = c.createLinearGradient(0, 0, 0, 340); sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(0.65, '#d4f0ff'); sky.addColorStop(1, '#fff1cc');
    c.fillStyle = sky; c.fillRect(0, 0, W, 500);
    const sun = c.createRadialGradient(620, 190, 6, 620, 190, 170);
    sun.addColorStop(0, 'rgba(255,250,205,1)'); sun.addColorStop(0.3, 'rgba(255,238,160,.55)'); sun.addColorStop(1, 'rgba(255,238,160,0)');
    c.fillStyle = sun; c.fillRect(380, 20, 420, 340);
    c.fillStyle = '#fff6bf'; c.beginPath(); c.arc(620, 190, 28, 0, TAU); c.fill();
    const hill = (base, amp, fq, ph, col) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, 500);
      for (let x = 0; x <= W; x += 10) c.lineTo(x, base - Math.sin(x * fq + ph) * amp - Math.cos(x * fq * 2.3 + ph) * amp * 0.3);
      c.lineTo(W, 500); c.closePath(); c.fill();
    };
    hill(300, 26, 0.009, 0.6, '#b9e393'); hill(325, 22, 0.013, 2.4, '#98d070');
    [[70, 292, 0.55], [150, 300, 0.4], [330, 286, 0.5], [455, 300, 0.42], [700, 292, 0.5], [770, 302, 0.38]].forEach(([x, y, s]) => A.tree(c, x, y, s, '#4aa859'));
    // muro de piedra seca
    c.fillStyle = '#8b7c62'; c.fillRect(0, 338, W, 64);
    const palette = ['#cdbf9f', '#bfae8b', '#d6c9a9', '#b3a381', '#c8b891'];
    for (let row = 0; row < 4; row++) {
      let x = -((row * 23) % 40);
      while (x < W) {
        const sw = 34 + rnd() * 24, y = 338 + row * 16;
        c.fillStyle = palette[(rnd() * palette.length) | 0]; rr(c, x + 1, y + 1, sw - 2, 15, 5); c.fill();
        c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, x + 5, y + 3, sw * 0.5, 3.5, 2); c.fill();
        c.fillStyle = 'rgba(70,55,30,.2)'; rr(c, x + 3, y + 12, sw - 6, 3, 2); c.fill();
        if (rnd() < 0.22) { c.fillStyle = 'rgba(96,152,60,.6)'; c.beginPath(); c.ellipse(x + sw * rnd(), y + 12, 9, 3.4, 0, 0, TAU); c.fill(); }
        x += sw;
      }
    }
    c.fillStyle = '#e6dcc0'; for (let x = 0; x < W; x += 46) { rr(c, x + rnd() * 6, 334, 40 + rnd() * 6, 9, 4); c.fill(); }
    // zarzas laterales
    [[-8, 1], [W + 8, -1]].forEach(([bx, dir]) => {
      for (let i = 0; i < 16; i++) {
        const px = bx + dir * (rnd() * 90), py = 250 + rnd() * 140;
        c.fillStyle = ['#2b7a36', '#37923f', '#276d33'][(rnd() * 3) | 0]; c.beginPath(); c.arc(px, py, 24 + rnd() * 20, 0, TAU); c.fill();
      }
      for (let i = 0; i < 22; i++) {
        const px = bx + dir * (4 + rnd() * 100), py = 240 + rnd() * 150;
        smallBerry(c, px, py, 5.2, ['#4b1f7a', '#d6336c', '#4b1f7a', '#7bb33e'][(rnd() * 4) | 0]);
      }
      for (let i = 0; i < 6; i++) bloom(c, bx + dir * (10 + rnd() * 90), 235 + rnd() * 120, 8);
    });
    // hierba
    const gr = c.createLinearGradient(0, 388, 0, 500); gr.addColorStop(0, '#80d05a'); gr.addColorStop(1, '#3f9a39');
    c.fillStyle = gr; c.beginPath(); c.moveTo(0, 500); c.lineTo(0, 396);
    for (let x = 0; x <= W; x += 14) c.lineTo(x, 394 + Math.sin(x / 41) * 5);
    c.lineTo(W, 500); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, 396, W, 5);
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = rnd() * W, y = 400 + rnd() * 100, h = 8 + rnd() * 14;
      c.strokeStyle = rnd() < 0.5 ? '#5fb348' : '#3d8f37'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rnd() - 0.5) * 8, y - h * 0.6, x + (rnd() - 0.5) * 12, y - h); c.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const x = rnd() * W, y = 412 + rnd() * 84, r = 3 + rnd() * 2.6, col = ['#ffffff', '#ffd23f', '#ff8fab', '#b197fc'][(rnd() * 4) | 0];
      c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.8, 0, TAU); c.fill(); }
      c.fillStyle = '#f6a623'; c.beginPath(); c.arc(x, y, r * 0.6, 0, TAU); c.fill();
    }
  }

  const BACK = adv.layer(W, 500, drawBackdrop);
  const CANOPY = adv.layer(W, 130, drawCanopy);

  function butterfly(ctx, x, y, s, t, col) {
    const flap = Math.abs(Math.sin(t * 9));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = col;
    [-1, 1].forEach((d) => {
      ctx.beginPath(); ctx.ellipse(d * 7 * flap, -4, 8 * flap + 1.5, 9, d * 0.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(d * 5 * flap, 6, 5 * flap + 1, 6, -d * 0.4, 0, TAU); ctx.fill();
    });
    ctx.fillStyle = '#4a2c3a'; rr(ctx, -1.6, -8, 3.2, 18, 1.6); ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx, t) {
    ctx.drawImage(BACK.c, 0, 0, W, 500);
    for (let i = 0; i < 3; i++) A.cloud(ctx, ((t * (6 + i * 3) + i * 330) % 1000) - 100, 150 + i * 45, 0.9 - i * 0.12, 0.9);
    butterfly(ctx, 180 + Math.sin(t * 0.7) * 90, 300 + Math.sin(t * 1.9) * 24, 1.1, t, '#ff8fab');
    butterfly(ctx, 560 + Math.cos(t * 0.5) * 120, 270 + Math.sin(t * 1.3) * 28, 0.9, t + 2, '#ffd23f');
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 12; i++) {
      const px = (i * 97 + t * 14 + Math.sin(t + i) * 20) % W, py = 190 + ((i * 53) % 160) + Math.sin(t * 1.5 + i * 2) * 14;
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i); ctx.beginPath(); ctx.arc(px, py, 2.2, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawForeground(ctx, t) {
    ctx.drawImage(CANOPY.c, Math.sin(t * 0.9) * 1.5, 0, W, 130);
  }

  // ---------- jugadores: Bruno y Vega con la cesta ----------
  const PILE = (() => { const r = A.seeded(5), a = []; for (let i = 0; i < 24; i++) a.push({ u: r() * 2 - 1, v: r() }); return a.sort((p, q) => q.v - p.v); })();

  function pileBerry(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r);
    g.addColorStop(0, '#9b5fd6'); g.addColorStop(0.5, '#4b1f7a'); g.addColorStop(1, '#2d1050');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.38, r * 0.25, 0, TAU); ctx.fill();
  }

  function basket(ctx, x, y, w, pulse, score) {
    const hw = w / 2, bw = hw * 0.74, d = 40;
    ctx.save(); ctx.translate(x, y + d); ctx.scale(1 + pulse * 0.05, 1 - pulse * 0.08); ctx.translate(0, -d);
    ctx.fillStyle = '#4d2f1a'; ctx.beginPath(); ctx.ellipse(0, 0, hw, 10, 0, 0, TAU); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#a8692a';
    ctx.beginPath(); ctx.ellipse(0, 0, hw, 10, 0, Math.PI, TAU); ctx.stroke();
    const n = Math.min(PILE.length, Math.floor(score * 0.55)), pile = Math.min(24, 5 + Math.sqrt(score) * 2.6);
    for (let i = 0; i < n; i++) {
      const p = PILE[i], px = p.u * hw * 0.82;
      pileBerry(ctx, px, 4 - p.v * pile * (1 - Math.abs(p.u) * 0.55), 9.5);
    }
    const bg = ctx.createLinearGradient(0, 0, 0, d); bg.addColorStop(0, '#e2b066'); bg.addColorStop(1, '#b57a36');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-hw, 0); ctx.lineTo(hw, 0); ctx.lineTo(bw, d);
    ctx.quadraticCurveTo(0, d + 9, -bw, d); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(120,70,20,.55)'; ctx.lineWidth = 1.6;
    for (let yy = 8; yy < d + 10; yy += 8) { ctx.beginPath(); ctx.moveTo(-hw, yy); ctx.lineTo(hw, yy); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,230,170,.5)';
    for (let row = 0; row < 5; row++) for (let xx = -hw + (row % 2) * 9; xx < hw; xx += 18) { rr(ctx, xx, row * 8 + 2, 8, 5, 2.5); ctx.fill(); }
    ctx.restore();
    ctx.lineWidth = 7; ctx.strokeStyle = '#c4812f';
    ctx.beginPath(); ctx.ellipse(0, 0, hw, 10, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,238,190,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -1.5, hw - 6, 7, 0, 0.15 * Math.PI, 0.5 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#a8692a'; ctx.beginPath(); ctx.arc(-hw, 0, 5.5, 0, TAU); ctx.arc(hw, 0, 5.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawPlayer(ctx, p, t, s) {
    const x = p.x, k = p.widthK, spread = 36 + (k - 1) * 42, bob = Math.abs(Math.sin(t * 14)) * 3 * Math.abs(p.lean);
    const headY = 448 - bob, r = 20, mood = p.mood;
    ctx.save();
    ctx.fillStyle = 'rgba(30,60,20,.25)'; ctx.beginPath(); ctx.ellipse(x, 494, spread + 52, 9, 0, 0, TAU); ctx.fill();
    ctx.translate(x, 500); ctx.rotate(p.lean * 0.05); ctx.translate(-x, -500);
    if (s.power.magnet > 0) {
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = `rgba(255,190,60,${0.45 - i * 0.12})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, p.y - 4, 70 + i * 34 + Math.sin(t * 5 + i) * 5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      }
    }
    [['bruno', x - spread, headY, 0, '#4a90e2'], ['vega', x + spread, headY + 2, 1.4, '#ff7eb6']]
      .forEach(([kind, hx, hy, off, body]) => A.mascot(ctx, kind, hx, hy, r, { mood, t: t + off, look: clamp(p.lean, -1, 1) * 0.8, body }));
    ctx.lineCap = 'round'; ctx.strokeStyle = '#ffd3ad'; ctx.lineWidth = 8;
    const hy = p.y + 34, hxL = x - p.w / 2 + 6, hxR = x + p.w / 2 - 6;
    ctx.beginPath(); ctx.moveTo(x - spread - 14, headY + 22); ctx.lineTo(hxL, hy); ctx.moveTo(x - spread + 14, headY + 22); ctx.lineTo(x - 4, hy + 6);
    ctx.moveTo(x + spread + 14, headY + 24); ctx.lineTo(hxR, hy); ctx.moveTo(x + spread - 14, headY + 24); ctx.lineTo(x + 4, hy + 6); ctx.stroke();
    basket(ctx, x, p.y, p.w, p.pulse, p.score);
    ctx.fillStyle = '#ffd3ad'; ctx.beginPath(); ctx.arc(hxL + 1, hy - 2, 6, 0, TAU); ctx.arc(hxR - 1, hy - 2, 6, 0, TAU); ctx.fill();
    if (k > 1.2) {
      ctx.strokeStyle = `rgba(255,224,102,${0.5 + 0.3 * Math.sin(t * 8)})`; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.ellipse(x, p.y, p.w / 2 + 6, 15, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // ---------- objetos que caen ----------
  function cluster(ctx, r, base, light, rot, t, ripe, giant) {
    ctx.save(); ctx.rotate(rot * 0.5 + Math.sin(t * 3) * 0.06);
    ctx.shadowColor = 'rgba(30,10,50,.3)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    ctx.fillStyle = shade(base, -0.4); ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, TAU); ctx.fill();
    ctx.shadowColor = 'transparent';
    const N = 15, dr = r * 0.32;
    for (let i = N - 1; i >= 0; i--) {
      const rad = r * 0.68 * Math.sqrt((i + 0.5) / N), ang = i * 2.39996, px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      ctx.fillStyle = base; ctx.beginPath(); ctx.arc(px, py, dr, 0, TAU); ctx.fill();
      ctx.fillStyle = light; ctx.beginPath(); ctx.arc(px - dr * 0.3, py - dr * 0.34, dr * 0.42, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(px - dr * 0.38, py - dr * 0.42, dr * 0.16, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = ripe ? '#3f9a3a' : '#5c8f26';
    for (let k = 0; k < 5; k++) {
      ctx.save(); ctx.translate(0, -r * 0.82); ctx.rotate(-1.2 + k * 0.6);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.14, r * 0.09, r * 0.22, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = '#5a7d2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -r * 0.85); ctx.quadraticCurveTo(r * 0.12, -r * 1.12, r * 0.3, -r * 1.12); ctx.stroke();
    const ey = -r * 0.04, ex = r * 0.3;
    if (ripe) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-ex, ey, r * 0.15, r * 0.19, 0, 0, TAU); ctx.ellipse(ex, ey, r * 0.15, r * 0.19, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2b1744'; ctx.beginPath(); ctx.arc(-ex + 1, ey + 1.5, r * 0.085, 0, TAU); ctx.arc(ex + 1, ey + 1.5, r * 0.085, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffd6f2'; ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.26, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    } else {
      ctx.strokeStyle = '#2f4a10'; ctx.lineWidth = Math.max(2, r * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-ex - r * 0.14, ey - r * 0.04); ctx.lineTo(-ex + r * 0.14, ey + r * 0.06); ctx.moveTo(ex + r * 0.14, ey - r * 0.04); ctx.lineTo(ex - r * 0.14, ey + r * 0.06); ctx.stroke();
      ctx.fillStyle = '#2f4a10'; ctx.beginPath(); ctx.ellipse(0, r * 0.3, r * 0.14, r * 0.17, 0, 0, TAU); ctx.fill();
    }
    if (giant) {
      for (let i = 0; i < 4; i++) {
        const a = t * 2 + i * TAU / 4, sx = Math.cos(a) * r * 1.2, sy = Math.sin(a) * r * 1.2;
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 6, sy); ctx.lineTo(sx + 2, sy + 2); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 2, sy + 2); ctx.lineTo(sx - 6, sy); ctx.lineTo(sx - 2, sy - 2); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWasp(ctx, x, y, r, t, o) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 7) * 0.14 + o.rot * 0.3);
    const fl = Math.sin(t * 42);
    ctx.fillStyle = 'rgba(222,242,255,.8)'; ctx.strokeStyle = 'rgba(110,150,195,.9)'; ctx.lineWidth = 1.6;
    [-1, 1].forEach((d) => { ctx.beginPath(); ctx.ellipse(d * r * 0.78, -r * 0.3, r * 0.34, r * (0.6 + 0.2 * fl), d * 0.65, 0, TAU); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.moveTo(-r * 0.13, r * 0.78); ctx.lineTo(r * 0.13, r * 0.78); ctx.lineTo(0, r * 1.2); ctx.closePath(); ctx.fill();
    const bg = ctx.createRadialGradient(-r * 0.25, -r * 0.3, 2, 0, 0, r); bg.addColorStop(0, '#ffe680'); bg.addColorStop(1, '#f2b705');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.64, r * 0.86, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.64, r * 0.86, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = '#26211a'; ctx.fillRect(-r, r * 0.22, r * 2, r * 0.2); ctx.fillRect(-r, r * 0.58, r * 2, r * 0.2);
    ctx.restore();
    ctx.strokeStyle = '#26211a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.64, r * 0.86, 0, 0, TAU); ctx.stroke();
    ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.7); ctx.quadraticCurveTo(-r * 0.4, -r * 1.05, -r * 0.5, -r * 1.1); ctx.moveTo(r * 0.2, -r * 0.7); ctx.quadraticCurveTo(r * 0.4, -r * 1.05, r * 0.5, -r * 1.1); ctx.stroke();
    ctx.fillStyle = '#26211a'; ctx.beginPath(); ctx.arc(-r * 0.5, -r * 1.1, 3, 0, TAU); ctx.arc(r * 0.5, -r * 1.1, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.2, r * 0.2, r * 0.23, 0, 0, TAU); ctx.ellipse(r * 0.25, -r * 0.2, r * 0.2, r * 0.23, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#26211a'; ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.16, r * 0.09, 0, TAU); ctx.arc(r * 0.22, -r * 0.16, r * 0.09, 0, TAU); ctx.fill();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.46, -r * 0.5); ctx.lineTo(-r * 0.08, -r * 0.36); ctx.moveTo(r * 0.46, -r * 0.5); ctx.lineTo(r * 0.08, -r * 0.36);
    ctx.moveTo(-r * 0.16, r * 0.04); ctx.quadraticCurveTo(0, -r * 0.08, r * 0.16, r * 0.04); ctx.stroke();
    ctx.restore();
  }

  function badge(ctx, r, col, draw) {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r);
    g.addColorStop(0, shade(col, 0.5)); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    draw();
  }

  const ITEMS = [
    { id: 'mora', kind: 'good', r: 22, weight: 9, points: 1, burst: ['#7a3fc0', '#c9a6f2', '#ffd6f2'], draw: (c, x, y, r, t, o) => cluster(c, r, '#4b1f7a', '#9b5fd6', o.rot, t, true, false) },
    { id: 'mora-gigante', kind: 'good', r: 30, weight: 1.3, minLevel: 2, points: 3, speed: 0.9, burst: ['#ffe066', '#9b5fd6', '#fff'], draw: (c, x, y, r, t, o) => cluster(c, r, '#4b1f7a', '#9b5fd6', o.rot, t, true, true) },
    { id: 'mora-verde', kind: 'bad', r: 21, weight: 3, hit: { life: 1, points: 0, msg: '¡Puaj! Está verde' }, burst: ['#8ac24a', '#d4f08a'], draw: (c, x, y, r, t, o) => cluster(c, r, '#6fae2e', '#c3e66e', o.rot, t, false, false) },
    { id: 'avispa', kind: 'bad', r: 22, weight: 3.2, minLevel: 2, speed: 1.12, paths: ['zig', 'sway', 'diag'], hit: { life: 0, points: -1, msg: '¡Zumbido! Pierdes una mora' }, burst: ['#ffd23f', '#26211a'], draw: drawWasp },
    { id: 'cesta-grande', kind: 'power', power: 'wide', r: 24, weight: 1, minLevel: 2, draw: (c, x, y, r) => badge(c, r, '#339af0', () => text(c, '↔', 0, 1, { size: r * 1.3, color: '#fff', stroke: 'rgba(0,0,0,.25)', weight: 700 })) },
    { id: 'miel', kind: 'power', power: 'magnet', r: 24, weight: 1, minLevel: 2, draw: (c, x, y, r) => badge(c, r, '#ffa94d', () => A.emoji(c, '🍯', 0, 1, r * 1.15, { shadow: false })) },
    { id: 'caracol', kind: 'power', power: 'slow', r: 24, weight: 1, minLevel: 3, draw: (c, x, y, r) => badge(c, r, '#51cf66', () => A.emoji(c, '🐌', 0, 1, r * 1.15, { shadow: false })) },
    { id: 'corazon', kind: 'power', power: 'heart', r: 24, weight: 0.8, minLevel: 3, draw: (c, x, y, r) => badge(c, r, '#ff6b81', () => K.heart(c, 0, 1, r * 1.1, '#fff', '#ffd0d8')) }
  ];

  const SKIN = {
    id: 'recoge-moras',
    title: 'Recoge moras',
    place: K.data.lugares.morasverdes,
    best: { key: 'recogeMorasRecord' },
    scoreLabel: 'Puntos',
    hint: 'Moras negras sí · verdes y avispas no',
    duration: 75,
    lives: 3,
    levelEvery: 9,
    thresholds: [30, 60, 100],
    catcher: { w: 124, y: 372, speed: 580 },
    items: ITEMS,
    messages: {
      good: ['¡Qué rica!', '¡Ñam, ñam!', '¡Madurita!', '¡Dulce!'],
      combo: (n) => '¡Racha de ' + n + ' moras!',
      level: (n) => 'Nivel ' + n,
      power: { wide: '¡Cesta grande!', magnet: '¡Miel pegajosa!', slow: '¡Caracol lento!', heart: '¡Un corazón más!' }
    },
    drawBackground,
    drawForeground,
    drawPlayer,
    finish: (s, st, out) => ({
      title: st === 3 ? '¡Cesta rebosante!' : st === 2 ? '¡Gran cosecha!' : st === 1 ? '¡Qué ricas!' : '¡Casi!',
      subtitle: out && st === 0 ? 'Sin corazones. ¡Otra vez será!' : 'Habéis recogido ' + s.goodCaught + (s.goodCaught === 1 ? ' mora.' : ' moras.'),
      stats: [['Mejor racha', s.bestCombo]]
    })
  };

  return K.catcher.start(SKIN);
};
