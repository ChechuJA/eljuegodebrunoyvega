// Carrera de coches · pseudo-3D con carretera curva, rivales, estrellas y turbo.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const W = K.W, H = K.H, TAU = K.TAU, clamp = K.clamp, lerp = K.lerp;
  const HY = 205, RW = 1000, SEGL = 200, NSEG = 130, CAMH = 1000, KX = 270, KY = 216, CARZ = 900;
  const LAP_SEGS = 900, LAP_LEN = LAP_SEGS * SEGL, LAPS = 3, TOTAL = LAP_LEN * LAPS;
  const CRUISE = [6000, 6400, 6800], RIVAL_V = [3000, 3300, 3600], TURBO_ADD = 2800;
  const LANE = 2 / 3, SPACING = 3300, CAR_W = 560, CAR_Y = 452;
  const RIVAL_COLORS = ['#2f80ff', '#2ecc71', '#ff9f1c', '#9b5cff', '#ff5dac', '#18c9c0'];
  const NOTES = [523, 587, 659, 784, 880, 1047];

  const PALS = [
    { skyT: '#4fc3ff', skyB: '#d9f5ff', hill1: '#a5ddb0', hill2: '#62c273', gr1: '#5ccb5e', gr2: '#4bb950', rd1: '#6c7186', rd2: '#656a7f', rum1: '#ffffff', rum2: '#ff4d4d', fog: '#d9f5ff', nightA: 0, sunY: 88, sunR: 40 },
    { skyT: '#ff8a5c', skyB: '#ffe6a6', hill1: '#efb675', hill2: '#cf8146', gr1: '#f2cc7b', gr2: '#e8bd68', rd1: '#7c716c', rd2: '#756a66', rum1: '#ffffff', rum2: '#e8572a', fog: '#ffe6a6', nightA: 0, sunY: 150, sunR: 62 },
    { skyT: '#10175a', skyB: '#5d62c8', hill1: '#38449a', hill2: '#25307a', gr1: '#2f8a5e', gr2: '#287852', rd1: '#474d6b', rd2: '#414762', rum1: '#e8ebff', rum2: '#ffd23f', fog: '#5d62c8', nightA: 1, sunY: 260, sunR: 40 }
  ];
  const hexCache = {};
  const rgbOf = h => hexCache[h] || (hexCache[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const mixHex = (a, b, t) => { const p = rgbOf(a), q = rgbOf(b); return '#' + [0, 1, 2].map(i => Math.round(p[i] + (q[i] - p[i]) * t).toString(16).padStart(2, '0')).join(''); };
  const mixPal = (a, b, t) => { const o = {}; for (const k in a) o[k] = typeof a[k] === 'string' ? mixHex(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };

  const CURVES = new Float32Array(LAP_SEGS);
  (function buildTrack() {
    const sections = [[20, 40, 20, 1.8, 40], [25, 50, 25, -2.2, 30], [30, 60, 30, 2.6, 30], [20, 30, 20, -1.6, 15], [20, 30, 20, 1.6, 40], [30, 70, 30, -2.8, 30], [20, 35, 20, 2.0, 0]];
    let p = 30;
    for (const [en, ho, le, c, gap] of sections) {
      for (let i = 0; i < en + ho + le; i++) {
        const e = i < en ? i / en : i < en + ho ? 1 : 1 - (i - en - ho) / le;
        CURVES[(p + i) % LAP_SEGS] = c * (e * e * (3 - 2 * e));
      }
      p += en + ho + le + gap;
    }
  })();
  const curveAt = i => CURVES[((i % LAP_SEGS) + LAP_SEGS) % LAP_SEGS];

  const DECOR = new Array(LAP_SEGS).fill(null);
  for (let i = 8; i < LAP_SEGS - 4; i++) {
    if (i % 3) continue;
    const list = [];
    [-1, 1].forEach(side => {
      if (Math.random() < 0.62) list.push({ wx: side * K.rnd(1.9, 4.2) * RW, kind: K.rint(0, 3), v: Math.random() });
    });
    if (i % 12 === 0) list.push({ wx: (Math.random() < 0.5 ? -1 : 1) * K.rnd(5, 8) * RW, kind: K.rint(0, 3), v: Math.random() });
    DECOR[i] = list;
  }

  const STARS = [];
  (function buildStars() {
    let d = 7000;
    while (d < LAP_LEN - 4000) {
      const lane = K.pick([-LANE, 0, LANE]), n = K.rint(4, 6), wave = K.rint(0, 1);
      for (let i = 0; i < n; i++) STARS.push({ d: d + i * 430, x: clamp(lane + (wave ? (i / (n - 1) - 0.5) * LANE : 0), -0.9, 0.9) });
      d += K.rnd(5200, 8200);
    }
  })();

  const CX = new Float32Array(NSEG + 2), ZZ = new Float32Array(NSEG + 2);
  const BUCKETS = Array.from({ length: NSEG + 1 }, () => []);
  const SKY_STARS = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * (HY - 20), r: K.rnd(1, 2.2), p: Math.random() * TAU }));

  function placeRival(s, rv, fromRel) {
    for (let tries = 0; tries < 40; tries++) {
      const rel = fromRel + K.rnd(0, 5000), li = K.rint(0, 2);
      const near = s.rivals.filter(o => o !== rv && Math.abs(o.rel - rel) < SPACING);
      if (near.some(o => o.li === li)) continue;
      const busy = new Set(near.map(o => o.li)); busy.add(li);
      if (busy.size >= 3) continue;
      Object.assign(rv, { rel, li, x: (li - 1) * LANE, passed: false, slide: 0, spin: 0 });
      return;
    }
    const far = Math.max(fromRel, ...s.rivals.map(o => o.rel)) + SPACING + 600, li = K.rint(0, 2);
    Object.assign(rv, { rel: far, li, x: (li - 1) * LANE, passed: false, slide: 0, spin: 0 });
  }

  function newRival(s, fromRel) {
    const kind = K.pick(['sedan', 'van', 'taxi', 'sport']);
    const rv = { kind, color: kind === 'taxi' ? '#ffd23f' : K.pick(RIVAL_COLORS), rel: 0, li: 1, x: 0, passed: false, slide: 0, spin: 0 };
    s.rivals.push(rv);
    placeRival(s, rv, fromRel);
  }

  function init(g) {
    const s = {
      t: 0, pos: 0, speed: 0, x: 0, sv: 0, turbo: 0, boostT: 0, lives: 3, invuln: 0, spin: 0, lap: 0,
      theme: 0, pal: PALS[0], prevPal: PALS[0], palT: 1, bg: 0, phase: 'play', endT: 0, dead: 0,
      stars: 0, overtakes: 0, score: 0, rivals: [], touch: 0, touchDown: false, dust: 0, driver: g.sessions % 2 ? 'bruno' : 'vega',
      got: [0, 1, 2].map(() => new Uint8Array(STARS.length)), flash: 0
    };
    for (let i = 0; i < 4; i++) newRival(s, 9000 + i * 2600);
    g.say('Carrera de tres vueltas. Esquiva los coches.');
    return s;
  }

  function useTurbo(s, g) {
    if (s.phase !== 'play' || s.boostT > 0 || s.turbo < 0.5) return;
    s.boostT = 2.6 * s.turbo; s.turbo = 0;
    g.sound.play('great'); g.fx.shake(4, 0.3);
    g.fx.float(W / 2, 200, '¡TURBO!', '#ffb703', 40);
  }

  function hit(s, g, rv) {
    s.lives--; s.invuln = 2.2; s.spin = 0.9; s.boostT = 0;
    s.speed = Math.max(s.speed * 0.55, 3900);
    rv.slide = (rv.x >= s.x ? 1 : -1) * 2.2; rv.spin = 0.8; rv.slideT = 0.6;
    g.fx.shake(9, 0.4); g.sound.play('bad');
    g.fx.burst(W / 2, 400, { colors: ['#ffd23f', '#ff7a1a', '#ffffff'], count: 18, speed: 160, size: 8, shape: 's' });
    g.fx.float(W / 2, 220, '¡Ay!', '#fff', 36);
    if (s.lives <= 0) { s.phase = 'dying'; s.endT = 1.5; }
  }

  function endRace(s, g, won) {
    const lapsDone = won ? LAPS : s.lap;
    const stars = won ? 3 : Math.min(2, lapsDone);
    g.finish({
      title: won ? '¡Campeón de la carrera!' : stars ? '¡Buena carrera!' : '¡Casi!',
      win: won || stars > 0,
      subtitle: won ? '¡Has dado las tres vueltas!' : `Has completado ${lapsDone} ${lapsDone === 1 ? 'vuelta' : 'vueltas'}. ¡Otra vez!`,
      stars, score: s.score, scoreLabel: 'Puntos',
      stats: [['Metros', Math.floor(s.pos / 100)], ['Adelantamientos', s.overtakes], ['Estrellas', s.stars]]
    });
  }

  function update(s, dt, g) {
    s.t += dt;
    if (s.invuln > 0) s.invuln -= dt;
    if (s.spin > 0) s.spin -= dt;
    if (s.flash > 0) s.flash -= dt;
    if (s.palT < 1) {
      s.palT = Math.min(1, s.palT + dt / 1.4);
      s.pal = s.palT >= 1 ? PALS[s.theme] : mixPal(s.prevPal, PALS[s.theme], K.easeOutCubic(s.palT));
    }
    const playing = s.phase === 'play', lapNow = Math.min(LAPS - 1, Math.floor(s.pos / LAP_LEN));
    const steer = playing || s.phase === 'finish' ? clamp((g.isDown('ArrowRight') || g.isDown('KeyD') ? 1 : 0) - (g.isDown('ArrowLeft') || g.isDown('KeyA') ? 1 : 0) + s.touch, -1, 1) : 0;
    const sp = clamp(s.speed / 6000, 0, 1.5);
    s.sv = lerp(s.sv, steer * 1.9 * (0.55 + 0.45 * Math.min(1, s.speed / 3000)), 1 - Math.exp(-dt * 10));
    const curve = curveAt(Math.floor((s.pos + CARZ) / SEGL));
    s.x = clamp(s.x + s.sv * dt - curve * sp * sp * dt * 0.4, -1.55, 1.55);
    s.bg += curve * sp * dt * 90;

    const off = Math.abs(s.x) > 1.02;
    let cap = s.phase === 'play' ? CRUISE[lapNow] + (s.boostT > 0 ? TURBO_ADD : 0) : 0;
    if (off && s.phase === 'play') cap = Math.min(cap, 3900);
    if (s.boostT > 0) s.boostT -= dt;
    s.speed += clamp(cap - s.speed, -4200 * dt, 2600 * dt);
    s.pos += s.speed * dt;
    if (off && s.speed > 1500) {
      s.dust -= dt;
      if (s.dust <= 0) { s.dust = 0.07; g.fx.burst(W / 2 + K.rnd(-70, 70), 462, { colors: [s.pal.gr2, '#ffffff'], count: 2, speed: 70, size: 7, life: 0.5 }); }
    }

    if (s.phase === 'dying') {
      s.dead += dt; s.endT -= dt;
      if (s.endT <= 0) { s.phase = 'over'; endRace(s, g, false); }
    } else if (s.phase === 'finish') {
      s.endT -= dt;
      if (s.endT <= 0) { s.phase = 'over'; endRace(s, g, true); }
    }

    const playerZ = s.pos + CARZ;
    for (const rv of s.rivals) {
      rv.rel += (RIVAL_V[lapNow] - s.speed) * dt;
      if (rv.slideT > 0) { rv.slideT -= dt; rv.x = clamp(rv.x + rv.slide * dt, -1.7, 1.7); if (rv.spin > 0) rv.spin -= dt; }
      if (!rv.passed && rv.rel < -150 && s.phase === 'play') {
        rv.passed = true; s.overtakes++; s.turbo = Math.min(1, s.turbo + 0.08);
        g.sound.play('whoosh'); g.fx.float(W / 2 + K.rnd(-90, 90), 330, '¡Adelantado!', '#fff', 22);
      }
      if (rv.rel < -4500) placeRival(s, rv, 14000);
      if (s.phase === 'play' && s.invuln <= 0 && rv.rel < 260 && rv.rel > -170 && Math.abs(s.x - rv.x) < 0.44 && s.speed > 0) hit(s, g, rv);
    }

    if (s.phase === 'play') {
      for (let l = lapNow; l <= Math.min(LAPS - 1, lapNow + 1); l++) {
        const got = s.got[l];
        for (let i = 0; i < STARS.length; i++) {
          if (got[i]) continue;
          const rel = STARS[i].d + l * LAP_LEN - playerZ;
          if (rel < -300) { got[i] = 1; continue; }
          if (rel > 400) break;
          if (Math.abs(rel) < 300 && Math.abs(s.x - STARS[i].x) < 0.5) {
            got[i] = 1; s.stars++; s.turbo = Math.min(1, s.turbo + 0.1);
            g.sound.noteFreq(NOTES[s.stars % NOTES.length], 0.1);
            g.fx.burst(W / 2 + (STARS[i].x - s.x) * 150, 360, { colors: ['#ffd23f', '#fff6b3'], count: 8, speed: 110, size: 7 });
            g.fx.float(W / 2, 330, '+25', '#ffe066', 26);
          }
        }
      }
      if (lapNow > s.lap) {
        s.lap = lapNow; s.prevPal = s.pal; s.theme = lapNow % PALS.length; s.palT = 0;
        g.sound.play('win'); g.fx.confetti({ count: 40 });
        g.fx.float(W / 2, 190, `¡Vuelta ${lapNow + 1}!`, '#fff', 42);
        newRival(s, 16000);
      }
      if (s.pos >= TOTAL) {
        s.phase = 'finish'; s.endT = 2.4; s.boostT = 0;
        g.sound.play('win'); g.fx.confetti({ count: 120 });
        g.fx.float(W / 2, 190, '¡META!', '#ffe066', 52);
      }
    }
    s.score = Math.floor(s.pos / 100) + s.overtakes * 50 + s.stars * 25;
  }

  const circ = (ctx, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  function scenery(ctx, th, kind, x, y, k, v, t) {
    if (k * 420 < 4) return;
    if (th === 0) {
      if (kind === 1) {
        ctx.fillStyle = '#2f9e4f'; ctx.beginPath(); ctx.ellipse(x, y - 90 * k, 170 * k, 105 * k, 0, 0, TAU); ctx.fill();
        circ(ctx, x - 40 * k, y - 120 * k, 55 * k, '#4cc66a');
        [[-70, -80], [30, -60], [80, -110]].forEach(([dx, dy]) => circ(ctx, x + dx * k, y + dy * k, 20 * k, '#ff5d73'));
      } else if (kind === 2) {
        [-80, 0, 80].forEach((dx, i) => {
          ctx.fillStyle = '#2f9e4f'; ctx.fillRect(x + dx * k - 7 * k, y - (110 + i * 25) * k, 14 * k, (110 + i * 25) * k);
          circ(ctx, x + dx * k, y - (130 + i * 25) * k, 48 * k, ['#ff7eb6', '#ffe066', '#ffffff'][i]);
          circ(ctx, x + dx * k, y - (130 + i * 25) * k, 18 * k, '#ff9f1c');
        });
      } else {
        ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 30 * k, y - 300 * k, 60 * k, 300 * k);
        const r = (170 + v * 50) * k;
        circ(ctx, x, y - 440 * k, r, '#2f9e4f'); circ(ctx, x - r * 0.75, y - 340 * k, r * 0.7, '#2f9e4f'); circ(ctx, x + r * 0.75, y - 340 * k, r * 0.7, '#2f9e4f');
        circ(ctx, x - r * 0.25, y - 480 * k, r * 0.55, '#4cc66a');
        if (v > 0.55) { circ(ctx, x - r * 0.5, y - 400 * k, 24 * k, '#ff5d73'); circ(ctx, x + r * 0.45, y - 360 * k, 24 * k, '#ff5d73'); }
      }
    } else if (th === 1) {
      if (kind === 1) {
        ctx.fillStyle = '#a07050'; ctx.beginPath(); ctx.moveTo(x - 190 * k, y); ctx.lineTo(x - 130 * k, y - 140 * k); ctx.lineTo(x - 20 * k, y - 210 * k); ctx.lineTo(x + 120 * k, y - 150 * k); ctx.lineTo(x + 200 * k, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#c08a62'; ctx.beginPath(); ctx.moveTo(x - 130 * k, y - 140 * k); ctx.lineTo(x - 20 * k, y - 210 * k); ctx.lineTo(x + 20 * k, y - 100 * k); ctx.closePath(); ctx.fill();
      } else if (kind === 2) {
        ctx.strokeStyle = '#9a6a3a'; ctx.lineWidth = Math.max(2, 55 * k); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 40 * k, y - 250 * k, x + 40 * k, y - 470 * k); ctx.stroke();
        for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x + 40 * k, y - 470 * k); ctx.rotate(-2.6 + i * 0.95 + Math.sin(t * 2 + i) * 0.04); ctx.fillStyle = i % 2 ? '#2f9e4f' : '#3fb45d'; ctx.beginPath(); ctx.ellipse(120 * k, 0, 140 * k, 38 * k, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        circ(ctx, x + 30 * k, y - 450 * k, 34 * k, '#7a4a24');
      } else {
        ctx.fillStyle = '#2f9a58';
        K.rr(ctx, x - 45 * k, y - 420 * k, 90 * k, 420 * k, 45 * k); ctx.fill();
        K.rr(ctx, x - 170 * k, y - 300 * k, 110 * k, 56 * k, 28 * k); ctx.fill(); K.rr(ctx, x - 170 * k, y - 360 * k, 56 * k, 130 * k, 28 * k); ctx.fill();
        K.rr(ctx, x + 60 * k, y - 250 * k, 110 * k, 56 * k, 28 * k); ctx.fill(); K.rr(ctx, x + 114 * k, y - 310 * k, 56 * k, 130 * k, 28 * k); ctx.fill();
        ctx.fillStyle = '#58c97f'; K.rr(ctx, x - 22 * k, y - 400 * k, 18 * k, 360 * k, 9 * k); ctx.fill();
        circ(ctx, x, y - 430 * k, 30 * k, '#ff7eb6');
        if (k > 0.05) { circ(ctx, x - 18 * k, y - 300 * k, 9 * k, '#1f2a44'); circ(ctx, x + 18 * k, y - 300 * k, 9 * k, '#1f2a44'); ctx.strokeStyle = '#1f2a44'; ctx.lineWidth = Math.max(1.5, 6 * k); ctx.beginPath(); ctx.arc(x, y - 285 * k, 20 * k, 0.2, Math.PI - 0.2); ctx.stroke(); }
      }
    } else {
      if (kind === 1) {
        ctx.fillStyle = '#cfd3ea'; ctx.fillRect(x - 15 * k, y - 480 * k, 30 * k, 480 * k);
        const gl = ctx.createRadialGradient(x, y - 500 * k, 10 * k, x, y - 500 * k, 300 * k);
        gl.addColorStop(0, 'rgba(255,240,150,.85)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
        ctx.fillStyle = gl; ctx.fillRect(x - 300 * k, y - 800 * k, 600 * k, 600 * k);
        circ(ctx, x, y - 500 * k, 42 * k, '#fff6b3');
      } else if (kind === 2) {
        ctx.fillStyle = '#e6c9a8'; ctx.fillRect(x - 190 * k, y - 260 * k, 380 * k, 260 * k);
        ctx.fillStyle = '#c04b4b'; ctx.beginPath(); ctx.moveTo(x - 230 * k, y - 260 * k); ctx.lineTo(x, y - 430 * k); ctx.lineTo(x + 230 * k, y - 260 * k); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - 130 * k, y - 190 * k, 80 * k, 80 * k); ctx.fillRect(x + 60 * k, y - 190 * k, 80 * k, 80 * k);
        ctx.fillStyle = '#7a4a24'; ctx.fillRect(x - 28 * k, y - 120 * k, 56 * k, 120 * k);
      } else {
        ctx.fillStyle = '#6b4423'; ctx.fillRect(x - 25 * k, y - 90 * k, 50 * k, 90 * k);
        [[260, 130], [200, 260], [140, 390]].forEach(([w, yy], i) => {
          ctx.fillStyle = i % 2 ? '#1f8a5a' : '#2aa36b';
          ctx.beginPath(); ctx.moveTo(x - w * k, y - (yy - 40) * k); ctx.lineTo(x, y - (yy + 190) * k); ctx.lineTo(x + w * k, y - (yy - 40) * k); ctx.closePath(); ctx.fill();
        });
        [[-90, 150], [80, 260], [-40, 360]].forEach(([dx, dy], i) => circ(ctx, x + dx * k, y - dy * k, 17 * k, Math.floor(t * 2 + i) % 2 ? '#ff5d73' : '#ffe066'));
      }
    }
  }

  function drawCar(ctx, x, y, w, o) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0.02 * w, 0.62 * w, 0.09 * w, 0, 0, TAU); ctx.fill();
    if (o.angle) { ctx.translate(0, -0.4 * w); ctx.rotate(o.angle); ctx.translate(0, 0.4 * w); }
    if (o.tilt) { ctx.translate(0, -0.3 * w); ctx.rotate(o.tilt); ctx.translate(0, 0.3 * w); }
    const col = o.color, dark = K.shade(col, -0.32), light = K.shade(col, 0.28), kind = o.kind || 'sedan';
    if (w < 30) {
      ctx.fillStyle = '#1d1d2b'; ctx.fillRect(-0.5 * w, -0.28 * w, 0.2 * w, 0.28 * w); ctx.fillRect(0.3 * w, -0.28 * w, 0.2 * w, 0.28 * w);
      ctx.fillStyle = col; ctx.fillRect(-0.5 * w, -0.58 * w, w, 0.4 * w);
      ctx.fillStyle = dark; ctx.fillRect(-0.34 * w, -0.9 * w, 0.68 * w, 0.34 * w);
      ctx.fillStyle = '#ff3b4a'; ctx.fillRect(-0.42 * w, -0.46 * w, 0.2 * w, 0.1 * w); ctx.fillRect(0.22 * w, -0.46 * w, 0.2 * w, 0.1 * w);
      ctx.restore(); return;
    }
    if (o.boost) {
      for (const side of [-1, 1]) {
        const fl = 0.35 + Math.random() * 0.25;
        ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(side * 0.3 * w - 0.08 * w, -0.14 * w); ctx.lineTo(side * 0.3 * w, fl * w * 0.5); ctx.lineTo(side * 0.3 * w + 0.08 * w, -0.14 * w); ctx.fill();
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(side * 0.3 * w - 0.04 * w, -0.14 * w); ctx.lineTo(side * 0.3 * w, fl * w * 0.3); ctx.lineTo(side * 0.3 * w + 0.04 * w, -0.14 * w); ctx.fill();
      }
    }
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#1d1d2b'; K.rr(ctx, side * 0.47 * w - 0.12 * w, -0.3 * w, 0.24 * w, 0.3 * w, 0.06 * w); ctx.fill();
      ctx.strokeStyle = '#3c3f58'; ctx.lineWidth = Math.max(1, 0.02 * w);
      for (let i = 0; i < 3; i++) { const yy = -0.3 * w + (((o.phase || 0) + i / 3) % 1) * 0.3 * w; ctx.beginPath(); ctx.moveTo(side * 0.47 * w - 0.1 * w, yy); ctx.lineTo(side * 0.47 * w + 0.1 * w, yy); ctx.stroke(); }
    }
    if (kind === 'van') {
      ctx.fillStyle = dark; K.rr(ctx, -0.46 * w, -1.06 * w, 0.92 * w, 0.62 * w, 0.1 * w); ctx.fill();
      ctx.fillStyle = col; K.rr(ctx, -0.46 * w, -1.06 * w, 0.92 * w, 0.18 * w, 0.1 * w); ctx.fill();
      ctx.fillStyle = '#2b3a67'; K.rr(ctx, -0.38 * w, -0.84 * w, 0.34 * w, 0.28 * w, 0.05 * w); ctx.fill(); K.rr(ctx, 0.04 * w, -0.84 * w, 0.34 * w, 0.28 * w, 0.05 * w); ctx.fill();
    } else {
      const cabH = kind === 'sport' ? 0.24 : 0.32;
      if (o.driver) {
        ctx.fillStyle = '#2b2b3a'; K.rr(ctx, -0.34 * w, -0.78 * w, 0.68 * w, 0.26 * w, 0.1 * w); ctx.fill();
        ctx.strokeStyle = '#c9cde0'; ctx.lineWidth = Math.max(1.5, 0.03 * w); ctx.beginPath(); ctx.moveTo(-0.3 * w, -0.52 * w); ctx.lineTo(-0.3 * w, -1.0 * w); ctx.lineTo(0.3 * w, -1.0 * w); ctx.lineTo(0.3 * w, -0.52 * w); ctx.stroke();
        A.mascot(ctx, o.driver, 0, -0.8 * w, 0.2 * w, { mood: o.mood || 'happy', t: o.t || 0, body: false });
      } else {
        ctx.fillStyle = dark; K.rr(ctx, -0.36 * w, -(0.54 + cabH) * w - 0.04 * w, 0.72 * w, (cabH + 0.1) * w, 0.12 * w); ctx.fill();
        const gl = ctx.createLinearGradient(0, -(0.54 + cabH) * w, 0, -0.56 * w);
        gl.addColorStop(0, '#6f86d8'); gl.addColorStop(1, '#2b3a67');
        ctx.fillStyle = gl; K.rr(ctx, -0.3 * w, -(0.5 + cabH) * w, 0.6 * w, cabH * 0.8 * w, 0.08 * w); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, 0.025 * w); ctx.beginPath(); ctx.moveTo(-0.2 * w, -(0.5 + cabH * 0.7) * w); ctx.lineTo(-0.08 * w, -(0.5 + cabH * 0.9) * w); ctx.stroke();
        if (kind === 'taxi') { ctx.fillStyle = '#fff'; K.rr(ctx, -0.14 * w, -(0.54 + cabH) * w - 0.12 * w, 0.28 * w, 0.1 * w, 0.03 * w); ctx.fill(); ctx.fillStyle = '#1f2a44'; ctx.fillRect(-0.1 * w, -(0.54 + cabH) * w - 0.09 * w, 0.2 * w, 0.04 * w); }
      }
    }
    const body = ctx.createLinearGradient(0, -0.58 * w, 0, -0.18 * w);
    body.addColorStop(0, light); body.addColorStop(0.5, col); body.addColorStop(1, dark);
    ctx.fillStyle = body; K.rr(ctx, -0.5 * w, -0.58 * w, w, 0.4 * w, 0.12 * w); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, 0.02 * w); ctx.stroke();
    ctx.fillStyle = o.trim || '#ffffff'; ctx.fillRect(-0.06 * w, -0.58 * w, 0.12 * w, 0.4 * w);
    ctx.fillStyle = '#3a3f58'; K.rr(ctx, -0.46 * w, -0.22 * w, 0.92 * w, 0.14 * w, 0.05 * w); ctx.fill();
    ctx.fillStyle = '#e9ecf8'; K.rr(ctx, -0.12 * w, -0.2 * w, 0.24 * w, 0.09 * w, 0.02 * w); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = o.boost ? '#ffe066' : '#ff3b4a'; K.rr(ctx, side * 0.34 * w - 0.12 * w, -0.5 * w, 0.24 * w, 0.12 * w, 0.04 * w); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(side * 0.34 * w - 0.09 * w, -0.48 * w, 0.1 * w, 0.03 * w);
    }
    if (kind === 'sport') {
      ctx.fillStyle = dark; K.rr(ctx, -0.5 * w, -0.74 * w, w, 0.07 * w, 0.03 * w); ctx.fill(); ctx.fillRect(-0.36 * w, -0.68 * w, 0.06 * w, 0.12 * w); ctx.fillRect(0.3 * w, -0.68 * w, 0.06 * w, 0.12 * w);
    }
    ctx.restore();
  }

  function drawStar(ctx, x, y, k, t, i) {
    const r = 120 * k;
    if (r < 3) return;
    const bob = Math.sin(t * 4 + i) * 20 * k, sc = 0.75 + Math.abs(Math.sin(t * 3 + i)) * 0.25;
    const gl = ctx.createRadialGradient(x, y - 220 * k + bob, 2, x, y - 220 * k + bob, r * 2);
    gl.addColorStop(0, 'rgba(255,240,150,.7)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
    ctx.fillStyle = gl; ctx.fillRect(x - r * 2, y - 220 * k + bob - r * 2, r * 4, r * 4);
    ctx.save(); ctx.translate(x, y - 220 * k + bob); ctx.scale(sc, 1);
    K.star(ctx, 0, 0, r, '#ffd23f', '#b07d00');
    ctx.restore();
  }

  function drawArch(ctx, x, y, k, l) {
    const left = x - 1.32 * RW * k, right = x + 1.32 * RW * k, top = y - 1500 * k, th = 340 * k;
    if (th < 3) return;
    ctx.fillStyle = '#e8ecf8'; ctx.fillRect(left - 45 * k, top, 90 * k, 1500 * k); ctx.fillRect(right - 45 * k, top, 90 * k, 1500 * k);
    ctx.fillStyle = '#2b3a67'; ctx.fillRect(left - 45 * k, y - 120 * k, 90 * k, 120 * k); ctx.fillRect(right - 45 * k, y - 120 * k, 90 * k, 120 * k);
    ctx.fillStyle = l >= LAPS ? '#ff4d6d' : '#3b82f6'; K.rr(ctx, left - 90 * k, top - th * 0.2, right - left + 180 * k, th, th * 0.25); ctx.fill();
    ctx.fillStyle = '#ffffff';
    const sq = th * 0.2, nx = Math.ceil((right - left) / sq);
    for (let i = 0; i < nx; i++) { if (i % 2) ctx.fillRect(left - 90 * k + i * sq, top - th * 0.2, sq, sq); else ctx.fillRect(left - 90 * k + i * sq, top - th * 0.2 + sq, sq, sq); }
    if (th > 16) K.text(ctx, l >= LAPS ? 'META' : `VUELTA ${l + 1}`, x, top + th * 0.4, { size: Math.max(10, th * 0.5), color: '#fff', stroke: '#1b2a6b', strokeW: Math.max(2, th * 0.08), weight: 700 });
  }

  function drawSky(ctx, s, g, pal) {
    const gr = ctx.createLinearGradient(0, 0, 0, HY);
    gr.addColorStop(0, pal.skyT); gr.addColorStop(1, pal.skyB);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, HY + 2);
    const night = pal.nightA;
    if (night > 0.02) {
      ctx.fillStyle = '#fff';
      for (const st of SKY_STARS) { ctx.globalAlpha = night * (0.5 + 0.5 * Math.sin(g.t * 2 + st.p)); ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = night; A.moon(ctx, 600, 84, 34); ctx.globalAlpha = 1;
    }
    if (night < 0.98) { ctx.globalAlpha = 1 - night; A.sun(ctx, 620, pal.sunY, pal.sunR, g.t); ctx.globalAlpha = 1; }
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 190 - s.bg * 0.2 + g.t * 9) % (W + 260)) + (W + 260)) % (W + 260) - 130;
      A.cloud(ctx, cx, 46 + (i * 37) % 80, 0.8 + (i % 3) * 0.25, 0.9 - night * 0.6);
    }
    const ridge = (base, amp, f, off, color, pointy) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, HY + 2);
      for (let x = 0; x <= W; x += 8) {
        const p = (x + off) * f;
        let v = Math.sin(p) * 0.6 + Math.sin(p * 2.3 + 1.7) * 0.3 + Math.sin(p * 5.1 + 0.4) * 0.1;
        if (pointy) v = Math.abs(v) * 1.2 - 0.3;
        ctx.lineTo(x, base - amp * v);
      }
      ctx.lineTo(W, HY + 2); ctx.closePath(); ctx.fill();
    };
    ridge(HY - 24, 36, 0.006, s.bg * 0.15, pal.hill1, s.theme === 1);
    ridge(HY - 6, 20, 0.013, s.bg * 0.4 + 90, pal.hill2, false);
  }

  function renderWorld(ctx, s, g) {
    const pal = s.pal;
    const base = Math.floor(s.pos / SEGL), frac = (s.pos - base * SEGL) / SEGL, camX = s.x * RW;
    let x = 0, dx = -curveAt(base) * frac;
    for (let n = 0; n <= NSEG; n++) { CX[n] = x; ZZ[n] = (n - frac) * SEGL; x += dx; dx += curveAt(base + n); }
    for (let n = 0; n <= NSEG; n++) BUCKETS[n].length = 0;
    for (let n = 0; n < NSEG; n++) { const d = DECOR[(base + n) % LAP_SEGS]; if (d) for (const it of d) BUCKETS[n].push(it); }
    const lapNow = Math.min(LAPS - 1, Math.floor(s.pos / LAP_LEN));
    const slot = zc => Math.floor((zc + frac * SEGL) / SEGL);
    for (let l = 0; l <= LAPS; l++) {
      const zc = l * LAP_LEN - s.pos;
      if (zc < 260 || zc >= (NSEG - 1) * SEGL) continue;
      const n = slot(zc); if (n < NSEG) BUCKETS[n].push({ t: 'arch', zc, l });
    }
    for (let l = lapNow; l <= Math.min(LAPS - 1, lapNow + 1); l++) {
      const got = s.got[l];
      for (let i = 0; i < STARS.length; i++) {
        if (got[i]) continue;
        const zc = STARS[i].d + l * LAP_LEN - s.pos;
        if (zc < 400) continue;
        if (zc >= (NSEG - 1) * SEGL) break;
        const n = slot(zc); if (n < NSEG) BUCKETS[n].push({ t: 'star', zc, wx: STARS[i].x * RW, i });
      }
    }
    for (const rv of s.rivals) {
      const zc = CARZ + rv.rel;
      if (zc < 300 || zc >= (NSEG - 1) * SEGL) continue;
      const n = slot(zc); if (n < NSEG) BUCKETS[n].push({ t: 'car', zc, rv });
    }

    ctx.fillStyle = pal.gr1; ctx.fillRect(0, HY, W, H - HY);
    const proj = (zc, wx, n) => {
      const t = (zc + frac * SEGL) / SEGL - n, cxi = CX[n] + (CX[n + 1] - CX[n]) * t, k = KX / zc;
      return { x: W / 2 + (cxi + wx - camX) * k, y: HY + CAMH * KY / zc, k };
    };
    for (let n = NSEG - 1; n >= 0; n--) {
      const z1 = Math.max(ZZ[n], 40), z2 = ZZ[n + 1];
      if (z2 > 40) {
        const y1 = HY + CAMH * KY / z1, y2 = HY + CAMH * KY / z2;
        if (y2 < H + 2) {
          const a = base + n, band = Math.floor(a / 4) % 2, li = ((a % LAP_SEGS) + LAP_SEGS) % LAP_SEGS;
          const c1 = W / 2 + (CX[n] - camX) * KX / z1, c2 = W / 2 + (CX[n + 1] - camX) * KX / z2, w1 = RW * KX / z1, w2 = RW * KX / z2;
          const quad = (ca, cb, col) => {
            ctx.fillStyle = col; ctx.beginPath();
            ctx.moveTo(c1 + ca * w1, y1); ctx.lineTo(c1 + cb * w1, y1); ctx.lineTo(c2 + cb * w2, y2); ctx.lineTo(c2 + ca * w2, y2); ctx.closePath(); ctx.fill();
          };
          if (band) { ctx.fillStyle = pal.gr2; ctx.fillRect(0, y2, W, y1 - y2 + 1); }
          const rum = band ? pal.rum2 : pal.rum1;
          quad(-1.16, -1, rum); quad(1, 1.16, rum);
          quad(-1, 1, band ? pal.rd2 : pal.rd1);
          quad(-0.97, -0.93, '#ffffff'); quad(0.93, 0.97, '#ffffff');
          if (!band) { quad(-LANE / 2 - 0.02, -LANE / 2 + 0.02, '#ffffff'); quad(LANE / 2 - 0.02, LANE / 2 + 0.02, '#ffffff'); }
          if (li < 2) for (let c = 0; c < 8; c++) quad(-1 + c * 0.25, -0.75 + c * 0.25, (c + li) % 2 ? '#111827' : '#ffffff');
        }
      }
      const list = BUCKETS[n];
      for (let j = 0; j < list.length; j++) {
        const it = list[j];
        if (it.t === 'arch') { const p = proj(it.zc, 0, n); drawArch(ctx, p.x, p.y, p.k, it.l); }
        else if (it.t === 'star') { const p = proj(it.zc, it.wx, n); drawStar(ctx, p.x, p.y, p.k, g.t, it.i); }
        else if (it.t === 'car') {
          const rv = it.rv, p = proj(it.zc, rv.x * RW, n), w = CAR_W * p.k;
          if (p.x > -w && p.x < W + w && w > 4) drawCar(ctx, p.x, p.y, w, { color: rv.color, kind: rv.kind, angle: rv.spin > 0 ? (1 - rv.spin / 0.8) * TAU : 0, phase: (s.pos / 90) % 1 });
        } else {
          const zc = ZZ[n] + SEGL * 0.5; if (zc < 300) continue;
          const p = proj(zc, it.wx, n);
          if (p.x > -300 && p.x < W + 300) scenery(ctx, s.theme, it.kind, p.x, p.y, p.k, it.v, g.t);
        }
      }
    }
    const fog = ctx.createLinearGradient(0, HY, 0, HY + 70);
    fog.addColorStop(0, pal.fog); fog.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.85; ctx.fillStyle = fog; ctx.fillRect(0, HY, W, 70); ctx.globalAlpha = 1;
    if (s.theme === 2) {
      const bm = ctx.createLinearGradient(0, H, 0, HY + 60);
      bm.addColorStop(0, 'rgba(255,245,190,.20)'); bm.addColorStop(1, 'rgba(255,245,190,0)');
      ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(W / 2 - 110, 440); ctx.lineTo(W / 2 + 110, 440); ctx.lineTo(W / 2 + 22, HY + 60); ctx.lineTo(W / 2 - 22, HY + 60); ctx.closePath(); ctx.fill();
    }
  }

  function render(ctx, s, g) {
    drawSky(ctx, s, g, s.pal);
    renderWorld(ctx, s, g);
    const boosting = s.boostT > 0;
    if (boosting || s.speed > 7500) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, HY, W, H - HY); ctx.clip();
      ctx.strokeStyle = boosting ? 'rgba(255,240,200,.5)' : 'rgba(255,255,255,.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 22; i++) {
        const ang = 0.12 * Math.PI + (i / 21) * 0.76 * Math.PI, ph = (g.t * 2.4 + i * 0.37) % 1, r0 = 140 + ph * 420;
        ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(ang) * r0, HY + Math.sin(ang) * r0 * 0.9); ctx.lineTo(W / 2 + Math.cos(ang) * (r0 + 60 + ph * 70), HY + Math.sin(ang) * (r0 + 60 + ph * 70) * 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    if (boosting) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 480);
      vg.addColorStop(0, 'rgba(255,140,30,0)'); vg.addColorStop(1, 'rgba(255,140,30,.28)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    const mood = s.phase === 'dying' ? 'sad' : s.spin > 0 ? 'wow' : boosting || s.phase === 'finish' ? 'cheer' : 'happy';
    const flick = s.invuln > 0 && Math.floor(s.t * 14) % 2 === 0 && s.phase === 'play';
    const shake = (boosting ? 1.4 : 0) + (Math.abs(s.x) > 1.02 ? 1.6 : 0);
    const spinAng = s.phase === 'dying' ? s.dead * 7 : s.spin > 0 ? (1 - s.spin / 0.9) * TAU : 0;
    drawCar(ctx, W / 2 + Math.sin(g.t * 60) * shake, CAR_Y + Math.sin(g.t * 38) * shake * 0.6, 170, {
      color: s.driver === 'bruno' ? '#ff4d6d' : '#7a5cff', trim: '#ffe066', driver: s.driver, mood, t: g.t, boost: boosting,
      tilt: clamp(s.sv * 0.05, -0.09, 0.09), angle: spinAng, alpha: flick ? 0.4 : 1, phase: (s.pos / 90) % 1
    });

    g.ui.hud({ score: s.score, level: `Vuelta ${Math.min(LAPS, s.lap + 1)}/${LAPS}`, lives: s.lives, maxLives: 3, best: g.bestValue || undefined });
    const bx = 250, bw = 300, by = 60, prog = clamp(s.pos / TOTAL, 0, 1);
    K.rr(ctx, bx, by, bw, 10, 5); ctx.fillStyle = 'rgba(20,30,70,.55)'; ctx.fill();
    if (prog > 0.01) { K.rr(ctx, bx, by, Math.max(10, bw * prog), 10, 5); ctx.fillStyle = '#ffd23f'; ctx.fill(); }
    ctx.fillStyle = '#fff'; for (let i = 1; i < LAPS; i++) ctx.fillRect(bx + bw * i / LAPS - 1, by - 2, 3, 14);
    A.emoji(ctx, '🏎️', bx + bw * prog, by + 5, 22, { shadow: false });
    A.emoji(ctx, '🏁', bx + bw + 16, by + 5, 22, { shadow: false });

    K.text(ctx, String(Math.round(s.speed / 100 * 3.6)), 74, 446, { size: 34, color: '#fff', stroke: 'rgba(20,30,70,.8)', strokeW: 5, weight: 700 });
    K.text(ctx, 'km/h', 74, 474, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.8)', strokeW: 4, weight: 700 });
    const ready = s.turbo >= 0.5 && s.boostT <= 0, bar = boosting ? clamp(s.boostT / 2.6, 0, 1) : s.turbo;
    K.rr(ctx, 520, 450, 160, 22, 11); ctx.fillStyle = 'rgba(20,30,70,.6)'; ctx.fill();
    if (bar > 0.02) { K.rr(ctx, 520, 450, Math.max(22, 160 * bar), 22, 11); ctx.fillStyle = boosting || ready ? '#ffb703' : '#8ecbff'; ctx.fill(); }
    K.text(ctx, boosting ? '¡TURBO!' : ready ? '¡Turbo listo!' : 'Turbo', 600, 436, { size: 18, color: '#fff', stroke: 'rgba(20,30,70,.8)', strokeW: 4, weight: 700 });
    g.ui.button('turbo', 690, 424, 100, 66, '🔥 Turbo', { color: ready ? '#ff7a1a' : '#7d86a8', size: 22, onClick: () => useTurbo(s, g) });
  }

  return K.start({
    id: 'carrera', title: 'Carrera de coches',
    best: { key: 'carreraHigh', nameKey: 'carreraHighName' },
    init, update, render,
    onKey(e, s, g) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') useTurbo(s, g);
    },
    onPointer(type, x, y, s) {
      if (type === 'down') { s.touchDown = true; s.touch = x < W / 2 ? -1 : 1; }
      else if (type === 'move') { if (s.touchDown) s.touch = x < W / 2 ? -1 : 1; }
      else { s.touchDown = false; s.touch = 0; }
    }
  });
};
