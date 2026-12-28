// Vega la bailarina · juego de ritmo: pulsa la flecha justa cuando llegue a su casilla y Vega baila al compás.
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const clamp = K.clamp, lerp = K.lerp, shade = K.shade;

  const LANES = [
    { color: '#ff6b81', dark: '#b8284a', angle: Math.PI, pose: 'L', keys: ['ArrowLeft', 'KeyA'] },
    { color: '#4dabf7', dark: '#1c64b0', angle: Math.PI / 2, pose: 'D', keys: ['ArrowDown', 'KeyS'] },
    { color: '#69db7c', dark: '#2a8f43', angle: -Math.PI / 2, pose: 'U', keys: ['ArrowUp', 'KeyW'] },
    { color: '#ffd43b', dark: '#b88a00', angle: 0, pose: 'R', keys: ['ArrowRight', 'KeyD'] }
  ];
  const KEY_LANE = {};
  LANES.forEach((l, i) => l.keys.forEach(k => { KEY_LANE[k] = i; }));

  const PANEL_X = 372, LANE_W = 96, PANEL_Y = 62, PANEL_H = 424, PAD_Y = 410, SPAWN_Y = 74;
  const STAGE_X = 190, FLOOR_Y = 432, HEAD_R = 52;
  const WIN_PERFECT = 0.09, WIN_GOOD = 0.17, WIN_OK = 0.28;
  const QUALITY = [
    { label: '¡Perfecto!', color: '#ffe066', points: 100, gain: 3.5 },
    { label: '¡Bien!', color: '#7bf0c8', points: 70, gain: 2.5 },
    { label: '¡Vale!', color: '#d6e4ff', points: 40, gain: 1.5 }
  ];
  const laneX = i => PANEL_X + LANE_W / 2 + i * LANE_W;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  const SONGS = [
    {
      name: 'Pasito a pasito', emoji: '🐣', level: 'Fácil', rating: 1, color: '#34b36b', bpm: 92, bars: 18, travel: 1.9, miss: 4,
      rhythms: [[[0, 4], [0, 4, 6], [0, 2, 4]], [[0, 2, 4, 6], [0, 4, 6], [0, 2, 4]], [[0, 2, 4, 6], [0, 2, 4, 6], [0, 2, 3, 4, 6]]],
      chords: [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]]],
      scale: [67, 69, 72, 76], kick: [0, 4], clap: [2, 6], hat: [], bass: { 0: 0, 4: 7 }, stab: [], arp: true
    },
    {
      name: 'Fiesta de colores', emoji: '🎈', level: 'Normal', rating: 2, color: '#ff9f1c', bpm: 108, bars: 22, travel: 1.7, miss: 5,
      rhythms: [[[0, 2, 4, 6], [0, 4, 6], [0, 2, 4]], [[0, 2, 4, 6], [0, 2, 3, 4, 6], [0, 2, 4, 5, 6]], [[0, 2, 3, 4, 6], [0, 1, 2, 4, 6], [0, 2, 4, 5, 6, 7]]],
      chords: [[43, [55, 59, 62]], [40, [52, 55, 59]], [48, [55, 60, 64]], [50, [57, 62, 66]]],
      scale: [67, 69, 71, 74], kick: [0, 2, 4, 6], clap: [2, 6], hat: [1, 3, 5, 7], bass: { 0: 0, 3: 0, 4: 7, 7: 12 }, stab: [2, 6], arp: true
    },
    {
      name: 'Rumba veloz', emoji: '🔥', level: 'Difícil', rating: 3, color: '#e64980', bpm: 120, bars: 26, travel: 1.5, miss: 6,
      rhythms: [[[0, 2, 4, 6], [0, 2, 3, 4, 6], [0, 2, 4, 5, 6]], [[0, 2, 3, 4, 6, 7], [0, 1, 2, 4, 5, 6], [0, 2, 4, 5, 6, 7]], [[0, 1, 2, 3, 4, 5, 6, 7], [0, 2, 3, 4, 6, 7], [0, 1, 2, 4, 5, 6]]],
      chords: [[45, [57, 60, 64]], [41, [53, 57, 60]], [48, [55, 60, 64]], [43, [55, 59, 62]]],
      scale: [69, 72, 74, 76], kick: [0, 2, 4, 6], clap: [2, 6], hat: [1, 3, 5, 7], bass: { 0: 0, 2: 12, 3: 0, 4: 7, 6: 12, 7: 0 }, stab: [0, 3, 6], arp: false
    }
  ];

  let ac = null, master = null, noiseBuf = null, frozen = false, lastSel = 0;

  function audio() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.7;
      const comp = ac.createDynamicsCompressor();
      master.connect(comp); comp.connect(ac.destination);
      const len = Math.floor(ac.sampleRate * 0.25), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
    } catch (e) { ac = null; }
    frozen = false;
    return ac;
  }
  function closeAudio() {
    if (ac) { try { ac.close().catch(() => {}); } catch (e) { /* sin audio */ } }
    ac = null; master = null; noiseBuf = null; frozen = false;
  }
  function syncAudio(g) {
    if (!ac) return;
    const hold = g.state === 'paused' || g.state === 'over';
    if (hold && !frozen && ac.state === 'running') { frozen = true; ac.suspend().catch(() => {}); }
    else if (!hold && frozen) { frozen = false; ac.resume().catch(() => {}); }
  }
  function tone(freq, when, dur, type, vol, slideTo) {
    if (!ac) return;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, when);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, when + dur);
    gn.gain.setValueAtTime(0.0001, when);
    gn.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(gn); gn.connect(master);
    o.start(when); o.stop(when + dur + 0.05);
  }
  function noise(when, dur, vol, highpass) {
    if (!ac || !noiseBuf) return;
    const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), gn = ac.createGain();
    src.buffer = noiseBuf; flt.type = 'highpass'; flt.frequency.value = highpass;
    gn.gain.setValueAtTime(vol, when); gn.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(flt); flt.connect(gn); gn.connect(master);
    src.start(when); src.stop(when + dur + 0.02);
  }
  function playStep(song, step, when) {
    if (step < 0) { if (step % 2 === 0) tone(step === -2 ? 1320 : 990, when, 0.07, 'square', 0.07); return; }
    const bar = Math.floor(step / 8), st = step - bar * 8;
    if (bar > song.bars) return;
    const ch = song.chords[bar % 4];
    if (bar === song.bars) {
      if (st === 0) {
        ch[1].forEach(n => tone(mtof(n), when, 1.4, 'triangle', 0.1));
        tone(mtof(ch[0]), when, 1.4, 'sine', 0.2);
        [0, 1, 2].forEach(i => tone(mtof(ch[1][i] + 12), when + 0.12 + i * 0.1, 0.5, 'sine', 0.06));
      }
      return;
    }
    if (song.kick.includes(st)) tone(150, when, 0.14, 'sine', 0.42, 45);
    if (song.clap.includes(st)) noise(when, 0.12, 0.16, 1500);
    if (song.hat.includes(st)) noise(when, 0.04, 0.07, 7000);
    if (song.bass[st] !== undefined) tone(mtof(ch[0] + song.bass[st]), when, 0.28, 'triangle', 0.24);
    if (song.stab.includes(st)) ch[1].forEach(n => tone(mtof(n), when, 0.16, 'triangle', 0.07));
    if (song.arp) tone(mtof(ch[1][[0, 1, 2, 1][st % 4]] + 12), when, 0.2, 'sine', 0.05);
  }

  function makeChart(song, index) {
    const rand = A.seeded(1234 + index * 77), stepDur = 60 / song.bpm / 2, notes = [];
    let prev = 1, prev2 = -1;
    for (let b = 0; b < song.bars; b++) {
      const p = b / song.bars, last = b === song.bars - 1;
      const pool = song.rhythms[p < 0.2 ? 0 : p < 0.72 ? 1 : p < 0.92 ? 2 : 1];
      const rhythm = last ? [0] : pool[Math.floor(rand() * pool.length)];
      rhythm.forEach(st => {
        let lane;
        do { lane = Math.floor(rand() * 4); } while (lane === prev && (rand() < 0.8 || prev === prev2));
        prev2 = prev; prev = lane;
        notes.push({ t: (b * 8 + st) * stepDur, lane, state: 0, age: 0 });
      });
    }
    return notes;
  }

  function drawArrow(ctx, lane, x, y, size, o = {}) {
    const color = o.color || LANES[lane].color, s = size;
    ctx.save(); ctx.translate(x, y); ctx.rotate(LANES[lane].angle);
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    ctx.beginPath();
    ctx.moveTo(-0.55 * s, -0.24 * s); ctx.lineTo(0.05 * s, -0.24 * s); ctx.lineTo(0.05 * s, -0.56 * s); ctx.lineTo(0.6 * s, 0);
    ctx.lineTo(0.05 * s, 0.56 * s); ctx.lineTo(0.05 * s, 0.24 * s); ctx.lineTo(-0.55 * s, 0.24 * s); ctx.closePath();
    ctx.lineJoin = 'round';
    if (o.ghost) { ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.stroke(); }
    else {
      ctx.lineWidth = 7; ctx.strokeStyle = o.outline || '#fff'; ctx.stroke();
      const gr = ctx.createLinearGradient(0, -s * 0.56, 0, s * 0.56);
      gr.addColorStop(0, shade(color, 0.3)); gr.addColorStop(1, color);
      ctx.fillStyle = gr; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = shade(color, -0.35); ctx.stroke();
    }
    ctx.restore();
  }

  function drawDisco(ctx, x, y, r, t) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, y - r); ctx.stroke();
    const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#b9c6ee'); gr.addColorStop(1, '#6f7fb8');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(70,80,140,.55)'; ctx.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(x + (Math.sin(t * 0.8) * r * 0.3), y, Math.abs(i) * r * 0.2 + r * 0.12, r, 0, 0, TAU); ctx.stroke(); }
    for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(x - r, y + j * r * 0.38); ctx.lineTo(x + r, y + j * r * 0.38); ctx.stroke(); }
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    const cols = ['#ff7eb6', '#7bf0c8', '#ffe066', '#7ab8ff'];
    for (let i = 0; i < 12; i++) {
      const a = t * 0.5 + i * TAU / 12, rad = 120 + (i % 3) * 38;
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.16 + 0.1 * Math.sin(t * 3 + i);
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * rad, y + 90 + Math.sin(a) * rad * 0.7, 9, 6, a, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawBeams(ctx, t, pulse) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [['#ff7eb6', 60], ['#7ab8ff', 190], ['#ffe066', 320]].forEach(([col, x], i) => {
      ctx.save(); ctx.translate(x, -10); ctx.rotate(Math.sin(t * 0.7 + i * 2.1) * 0.32);
      const gr = ctx.createLinearGradient(0, 0, 0, 520);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.1 + 0.1 * pulse;
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(120, 520); ctx.lineTo(-120, 520); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawStageFloor(ctx, cx, y, pulse, color, rx) {
    ctx.save();
    const gr = ctx.createLinearGradient(0, y - 30, 0, y + 40);
    gr.addColorStop(0, '#9a6bff'); gr.addColorStop(1, '#4b2c9c');
    ctx.fillStyle = gr; ctx.strokeStyle = '#d9c6ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, y + 6, rx, 30, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(cx + i * rx / 4, y - 22); ctx.lineTo(cx + i * rx / 3, y + 34); ctx.stroke(); }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 + 0.3 * pulse; ctx.strokeStyle = color; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(cx, y + 6, rx * 0.77 + pulse * 16, 22 + pulse * 3, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawDancer(ctx, cx, floorY, r, d, mood, t) {
    const legLen = r * 0.95, hipY = r * 2.05;
    const headY = floorY - hipY - legLen + legLen * 0.38 * d.squat - d.jump;
    ctx.save(); ctx.translate(cx, floorY);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 6, r * 1.05 * clamp(1 - d.jump / 180, 0.5, 1), r * 0.2, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.translate(cx, headY);
    const sx = Math.cos(d.spin * TAU);
    if (d.spin > 0) ctx.scale(Math.abs(sx) < 0.06 ? 0.06 : sx, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    [-1, 1].forEach(side => {
      const hx = side * 0.3 * r, lift = side < 0 ? d.liftL : d.liftR;
      const fx = side * (0.36 + d.spread) * r, fy = floorY - headY - d.jump * 0.85 - lift;
      const kx = (hx + fx) / 2 + side * (0.1 + 0.42 * d.squat) * r, ky = (hipY + fy) / 2 - (lift > 0 ? lift * 0.2 : 0);
      ctx.strokeStyle = '#ffd3ad'; ctx.lineWidth = r * 0.2;
      ctx.beginPath(); ctx.moveTo(hx, hipY - r * 0.1); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy - r * 0.08); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = r * 0.23;
      ctx.beginPath(); ctx.moveTo(lerp(kx, fx, 0.45), lerp(ky, fy, 0.45)); ctx.lineTo(fx, fy - r * 0.1); ctx.stroke();
      ctx.fillStyle = '#ff4f9a'; ctx.strokeStyle = '#a82462'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(fx + side * r * 0.05, fy, r * 0.22, r * 0.12, side * 0.15, 0, TAU); ctx.fill(); ctx.stroke();
    });

    ctx.save();
    ctx.translate(0, hipY); ctx.rotate(d.lean); ctx.translate(0, -hipY);
    const hem = -d.lean * r * 0.7;
    ctx.fillStyle = '#ff7eb6'; ctx.strokeStyle = '#d9468a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-0.5 * r, 1.45 * r);
    ctx.bezierCurveTo(-0.7 * r, 1.8 * r, -1.0 * r + hem, 1.95 * r, -1.08 * r + hem, 2.18 * r);
    for (let i = 0; i < 6; i++) {
      const x0 = -1.08 * r + hem + i * 0.36 * r, x1 = x0 + 0.36 * r;
      ctx.quadraticCurveTo((x0 + x1) / 2, 2.4 * r, x1, 2.18 * r);
    }
    ctx.bezierCurveTo(1.0 * r + hem, 1.95 * r, 0.7 * r, 1.8 * r, 0.5 * r, 1.45 * r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-1.02 * r + hem, 2.14 * r);
    for (let i = 0; i < 6; i++) { const x0 = -1.02 * r + hem + i * 0.34 * r; ctx.quadraticCurveTo(x0 + 0.17 * r, 2.34 * r, x0 + 0.34 * r, 2.14 * r); }
    ctx.stroke();
    ctx.fillStyle = '#ff9bc9'; K.rr(ctx, -0.5 * r, 0.78 * r, 1.0 * r, 0.8 * r, 0.3 * r); ctx.fill();
    ctx.fillStyle = '#ffd23f'; K.rr(ctx, -0.52 * r, 1.42 * r, 1.04 * r, 0.17 * r, 0.08 * r); ctx.fill();
    K.star(ctx, 0, 1.1 * r, r * 0.17, '#fff2a8', '#e0a800');

    [-1, 1].forEach(side => {
      const a = side < 0 ? d.armL : d.armR, armLen = r * 0.95;
      const sx0 = side * 0.5 * r, sy0 = 0.98 * r;
      const ex = sx0 + side * Math.sin(a) * armLen, ey = sy0 + Math.cos(a) * armLen;
      ctx.strokeStyle = '#ffd3ad'; ctx.lineWidth = r * 0.2;
      ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#ff7eb6'; ctx.lineWidth = r * 0.28;
      ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(lerp(sx0, ex, 0.3), lerp(sy0, ey, 0.3)); ctx.stroke();
      ctx.fillStyle = '#ffd3ad'; ctx.beginPath(); ctx.arc(ex, ey, r * 0.17, 0, TAU); ctx.fill();
      if (d.sparkle > 0.2 && a > 2) K.star(ctx, ex, ey - r * 0.28, r * 0.2 * d.sparkle, '#fff2a8', '#e0a800');
    });

    A.mascot(ctx, 'vega', 0, 0, r, { mood, t, body: false, look: clamp(d.lean * 6, -0.8, 0.8) });
    ctx.restore();
    ctx.restore();
  }

  const POSES = {
    idle: side => ({ lean: side * 0.05, armL: 0.55 + (side > 0 ? 0.35 : 0), armR: 0.55 + (side < 0 ? 0.35 : 0), jump: 0, squat: 0, spread: 0.02, liftL: 0, liftR: 0, sparkle: 0 }),
    L: () => ({ lean: -0.16, armL: 2.5, armR: 0.35, jump: 6, squat: 0, spread: 0.3, liftL: 12, liftR: 0, sparkle: 1 }),
    R: () => ({ lean: 0.16, armL: 0.35, armR: 2.5, jump: 6, squat: 0, spread: 0.3, liftL: 0, liftR: 12, sparkle: 1 }),
    U: () => ({ lean: 0, armL: 2.8, armR: 2.8, jump: 30, squat: 0, spread: 0.12, liftL: 6, liftR: 6, sparkle: 1 }),
    D: () => ({ lean: 0, armL: 1.15, armR: 1.15, jump: 0, squat: 1, spread: 0.34, liftL: 0, liftR: 0, sparkle: 0 }),
    oops: () => ({ lean: 0.04, armL: 1.5, armR: 1.5, jump: 0, squat: 0.2, spread: 0.12, liftL: 0, liftR: 0, sparkle: 0 })
  };

  function newDancer() {
    const d = POSES.idle(1); d.spin = 0; return d;
  }
  function stepDancer(s, dt) {
    const side = Math.floor(s.pos / s.beat) % 2 ? 1 : -1;
    const pulse = beatPulse(s);
    let kind = 'idle';
    if (s.oops > 0) kind = 'oops';
    if (s.poseT > 0) kind = s.pose;
    const target = POSES[kind](side);
    if (kind === 'idle') target.jump = 5 * pulse;
    const k = 1 - Math.exp(-dt * 16);
    Object.keys(target).forEach(key => { s.dance[key] += (target[key] - s.dance[key]) * k; });
    if (s.spinning) { s.dance.spin += dt / 0.65; if (s.dance.spin >= 1) { s.dance.spin = 0; s.spinning = false; } }
  }
  function beatPulse(s) { const ph = ((s.pos / s.beat) % 1 + 1) % 1; return Math.max(0, 1 - ph * 2.2); }

  function startSong(s, g, index) {
    const song = SONGS[index];
    lastSel = index;
    closeAudio(); audio();
    s.phase = 'dance'; s.song = song; s.index = index;
    s.beat = 60 / song.bpm; s.stepDur = s.beat / 2;
    s.notes = makeChart(song, index);
    s.live = 0;
    s.pos = -4 * s.beat; s.posAt = performance.now(); s.nextStep = -8;
    s.endAt = (song.bars + 1) * 8 * s.stepDur + 0.4;
    s.speed = (PAD_Y - SPAWN_Y) / song.travel;
    s.score = 0; s.combo = 0; s.maxCombo = 0; s.mult = 1; s.meter = 65;
    s.count = [0, 0, 0, 0]; s.total = s.notes.length;
    s.padFlash = [0, 0, 0, 0]; s.hint = 9; s.banner = 0; s.ending = false;
    s.pose = 'idle'; s.poseT = 0; s.oops = 0; s.mood = 'happy'; s.moodT = 0;
    g.sound.play('good');
  }

  function judge(s, g, lane, q, note) {
    const Q = QUALITY[q], song = s.song;
    s.count[q]++;
    const mult = 1 + Math.min(3, Math.floor(s.combo / 10));
    s.mult = mult;
    s.score += Q.points * mult;
    s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.meter = Math.min(100, s.meter + Q.gain);
    note.state = 1;
    const x = laneX(lane);
    g.fx.float(clamp(x, 440, 690), PAD_Y - 54, Q.label, Q.color, 26);
    g.fx.burst(x, PAD_Y, { count: q === 0 ? 16 : 9, colors: [LANES[lane].color, '#fff', '#ffe066'], shape: 's', speed: 80, gravity: 120, size: 12 });
    if (ac && !g.sound.muted) {
      const when = ac.currentTime + 0.005;
      tone(mtof(song.scale[lane]), when, 0.35, 'triangle', 0.17);
      if (q === 0) tone(mtof(song.scale[lane] + 12), when, 0.3, 'sine', 0.05);
    }
    s.mood = q === 0 ? 'cheer' : 'happy'; s.moodT = 0.45;
    if (q === 0 && s.combo % 5 === 0) s.spinning = true;
    if (s.combo > 0 && s.combo % 10 === 0) {
      s.banner = 1.4; s.bannerText = `¡Combo ${s.combo}!`;
      s.spinning = true;
      g.fx.burst(STAGE_X, 230, { count: 26, shape: 's', speed: 140, gravity: 160, size: 14 });
      if (ac && !g.sound.muted) [0, 4, 7, 12].forEach((n, i) => tone(mtof(song.scale[2] + n), ac.currentTime + i * 0.06, 0.25, 'triangle', 0.12));
    }
  }

  function press(s, g, lane) {
    if (s.phase !== 'dance' || s.ending) return;
    s.padFlash[lane] = 0.22;
    s.pose = LANES[lane].pose; s.poseT = 0.42;
    const now = s.pos + clamp((performance.now() - s.posAt) / 1000, 0, 0.05);
    let best = null, bestD = 9;
    for (let i = s.live; i < s.notes.length; i++) {
      const n = s.notes[i];
      if (n.t - now > WIN_OK) break;
      if (n.state === 0 && n.lane === lane) { const d = Math.abs(n.t - now); if (d < bestD) { bestD = d; best = n; } }
    }
    if (best && bestD <= WIN_OK) judge(s, g, lane, bestD <= WIN_PERFECT ? 0 : bestD <= WIN_GOOD ? 1 : 2, best);
    else if (ac && !g.sound.muted) tone(mtof(s.song.scale[lane]), ac.currentTime + 0.005, 0.12, 'sine', 0.05);
  }

  function endSong(s, g, win) {
    if (s.ending) return;
    s.ending = true;
    s.mood = win ? 'cheer' : 'sad'; s.moodT = 5;
    const done = s.count[0] + s.count[1] + s.count[2];
    const acc = s.total ? (s.count[0] + s.count[1] * 0.8 + s.count[2] * 0.5) / s.total : 0;
    const stars = win ? (acc >= 0.85 ? 3 : acc >= 0.6 ? 2 : 1) : 0;
    if (win) { s.spinning = true; s.pose = 'U'; s.poseT = 1.2; }
    g.after(win ? 1.1 : 0.9, () => g.finish(win ? {
      title: stars === 3 ? '¡Qué bien bailas!' : '¡Gran baile!',
      subtitle: `«${s.song.name}»: ${done} de ${s.total} pasos acertados.`,
      stars, score: s.score, scoreLabel: 'Puntos',
      stats: [['Mejor racha', s.maxCombo]], win: true
    } : {
      title: '¡Casi!', subtitle: 'El público quiere ver más pasos. ¡Prueba otra vez, tú puedes!',
      stars: 0, score: s.score, scoreLabel: 'Puntos', stats: [['Pasos acertados', done]], win: false
    }));
  }

  function drawPicker(ctx, s, g) {
    const t = g.t;
    K.text(ctx, 'Elige una canción', 560, 66, { size: 36, color: '#fff', stroke: 'rgba(40,20,90,.9)', strokeW: 7, weight: 700 });
    SONGS.forEach((song, i) => {
      const x = 270, y = 100 + i * 108, w = 500, h = 94;
      const hover = g.pointer.inside && g.pointer.x >= x && g.pointer.x <= x + w && g.pointer.y >= y && g.pointer.y <= y + h;
      const sel = s.sel === i;
      ctx.save(); ctx.translate(0, hover || sel ? -3 : 0);
      K.rr(ctx, x, y + 6, w, h, 24); ctx.fillStyle = shade(song.color, -0.32); ctx.fill();
      K.rr(ctx, x, y, w, h, 24);
      const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, shade(song.color, 0.2)); gr.addColorStop(1, song.color);
      ctx.fillStyle = gr; ctx.fill();
      if (sel) { ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      A.emoji(ctx, song.emoji, x + 54, y + h / 2, 50, { shadow: true, rotate: Math.sin(t * 3 + i) * 0.12 });
      K.text(ctx, song.name, x + 100, y + 34, { size: 30, align: 'left', color: '#fff', stroke: 'rgba(0,0,0,.25)', strokeW: 4, weight: 700 });
      K.text(ctx, song.level, x + 100, y + 68, { size: 22, align: 'left', color: '#fff', weight: 700 });
      for (let k = 0; k < 3; k++) K.star(ctx, x + w - 110 + k * 40, y + h / 2, 17, k < song.rating ? '#ffe066' : 'rgba(255,255,255,.35)', k < song.rating ? '#b88a00' : null);
      K.text(ctx, String(i + 1), x + w - 22, y + 20, { size: 18, color: 'rgba(255,255,255,.85)', weight: 700 });
      ctx.restore();
    });
    K.text(ctx, 'Toca una canción · o usa ↑ ↓ y Intro', 520, 450, { size: 21, color: '#fff', stroke: 'rgba(40,20,90,.9)', strokeW: 5 });
  }

  function drawLanes(ctx, s, g) {
    const song = s.song, pulse = beatPulse(s);
    K.panel(ctx, PANEL_X - 6, PANEL_Y, 4 * LANE_W + 12, PANEL_H, { fill: 'rgba(14,10,50,.74)', radius: 22 });
    ctx.save();
    K.rr(ctx, PANEL_X - 6, PANEL_Y, 4 * LANE_W + 12, PANEL_H, 22); ctx.clip();
    for (let i = 0; i < 4; i++) {
      const L = LANES[i], on = s.padFlash[i] > 0 || g.isDown(L.keys[0]) || g.isDown(L.keys[1]);
      const gr = ctx.createLinearGradient(0, PANEL_Y, 0, PAD_Y + 40);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, on ? 'rgba(255,255,255,.28)' : `rgba(255,255,255,${0.04 + 0.04 * pulse})`);
      ctx.fillStyle = gr; ctx.fillRect(PANEL_X + i * LANE_W + 2, PANEL_Y, LANE_W - 4, PANEL_H);
      if (on) { ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = L.color; ctx.fillRect(PANEL_X + i * LANE_W + 2, PANEL_Y, LANE_W - 4, PANEL_H); ctx.restore(); }
    }
    ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2;
    for (let k = Math.ceil((s.pos - 0.3) / s.beat); k <= Math.floor((s.pos + song.travel) / s.beat); k++) {
      const y = PAD_Y - (k * s.beat - s.pos) * s.speed;
      ctx.beginPath(); ctx.moveTo(PANEL_X, y); ctx.lineTo(PANEL_X + 4 * LANE_W, y); ctx.stroke();
    }
    const cx = PANEL_X + 2 * LANE_W;
    if (s.pos < 0) {
      const left = Math.ceil(-s.pos / s.beat), ph = (-s.pos / s.beat) % 1;
      K.text(ctx, String(Math.min(4, left)), cx, 250, { size: 110, color: '#fff7b0', stroke: '#c2410c', strokeW: 12, weight: 700, alpha: 0.4 + 0.4 * (1 - ph) });
      K.text(ctx, '¡Prepárate!', cx, 170, { size: 34, color: '#fff', stroke: 'rgba(40,20,90,.9)', strokeW: 7, weight: 700 });
    } else if (s.pos < 0.7 && !s.ending) {
      K.text(ctx, '¡A bailar!', cx, 230, { size: 54, color: '#fff7b0', stroke: '#c2410c', strokeW: 10, weight: 700, alpha: 1 - s.pos / 0.7 });
    }
    for (let i = 0; i < 4; i++) {
      const L = LANES[i], pressed = s.padFlash[i] > 0 || g.isDown(L.keys[0]) || g.isDown(L.keys[1]), x = laneX(i), sc = pressed ? 0.92 : 1;
      ctx.save(); ctx.translate(x, PAD_Y); ctx.scale(sc, sc);
      K.rr(ctx, -42, -42, 84, 84, 22);
      ctx.fillStyle = pressed ? shade(L.color, 0.05) : 'rgba(255,255,255,.13)'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = L.color; ctx.stroke();
      ctx.restore();
      drawArrow(ctx, i, x, PAD_Y, 32 * sc, { ghost: !pressed, color: pressed ? '#fff' : L.color, alpha: pressed ? 1 : 0.9 });
      if (s.padFlash[i] > 0) {
        const f = 1 - s.padFlash[i] / 0.22;
        ctx.save(); ctx.globalAlpha = 1 - f; ctx.strokeStyle = L.color; ctx.lineWidth = 5;
        K.rr(ctx, -42 - f * 18 + x, PAD_Y - 42 - f * 18, 84 + f * 36, 84 + f * 36, 22 + f * 10); ctx.stroke(); ctx.restore();
      }
    }
    for (let i = s.live; i < s.notes.length; i++) {
      const n = s.notes[i];
      if (n.t - s.pos > song.travel + 0.05) break;
      if (n.state === 1) continue;
      const y = PAD_Y - (n.t - s.pos) * s.speed;
      if (y > PANEL_Y + PANEL_H + 40) continue;
      const alpha = clamp((y - SPAWN_Y + 30) / 60, 0, 1);
      if (n.state === 3) drawArrow(ctx, n.lane, laneX(n.lane), y, 34, { color: '#9aa3c0', outline: '#cdd3e6', alpha: 0.55 * (1 - clamp(n.age / 0.7, 0, 1)) });
      else drawArrow(ctx, n.lane, laneX(n.lane), y, 36 + 3 * pulse, { alpha });
    }
    ctx.restore();
    const prog = clamp(s.pos / (s.endAt - 0.4), 0, 1);
    K.rr(ctx, PANEL_X + 8, PANEL_Y + PANEL_H - 14, 4 * LANE_W - 16, 8, 4); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill();
    if (prog > 0.01) { K.rr(ctx, PANEL_X + 8, PANEL_Y + PANEL_H - 14, (4 * LANE_W - 16) * prog, 8, 4); ctx.fillStyle = song.color; ctx.fill(); }
  }

  function drawMeter(ctx, s) {
    K.rr(ctx, 14, 456, 350, 34, 17); ctx.fillStyle = 'rgba(20,12,60,.7)'; ctx.fill();
    K.text(ctx, 'Ánimo', 28, 474, { size: 18, align: 'left', color: '#fff', weight: 700 });
    K.rr(ctx, 100, 463, 220, 20, 10); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill();
    const m = clamp(s.meter / 100, 0, 1);
    if (m > 0.02) {
      K.rr(ctx, 100, 463, 220 * m, 20, 10);
      const gr = ctx.createLinearGradient(100, 0, 320, 0);
      gr.addColorStop(0, '#ff6b81'); gr.addColorStop(0.5, '#ffd43b'); gr.addColorStop(1, '#69db7c');
      ctx.fillStyle = gr; ctx.fill();
    }
    K.text(ctx, s.meter > 66 ? '😍' : s.meter > 33 ? '🙂' : '😟', 342, 474, { size: 24 });
  }

  function render(ctx, s, g) {
    syncAudio(g);
    const t = g.t;
    const picking = s.phase === 'pick';
    const pulse = picking ? Math.max(0, 1 - ((t / 0.6) % 1) * 2.2) : beatPulse(s);
    A.bg(ctx, 'night', t);
    drawBeams(ctx, t, pulse);
    const cx = picking ? 130 : STAGE_X;
    drawDisco(ctx, cx, 118, 26, t);
    drawStageFloor(ctx, cx, FLOOR_Y, pulse, picking ? '#ff7eb6' : s.song.color, picking ? 120 : 156);
    const mood = picking ? 'cheer' : (s.moodT > 0 ? s.mood : s.oops > 0 ? 'wow' : 'happy');
    drawDancer(ctx, cx, FLOOR_Y, picking ? 58 : HEAD_R, s.dance, mood, t);

    if (picking) {
      drawPicker(ctx, s, g);
      g.ui.hud({ best: g.bestValue || undefined });
      return;
    }

    drawLanes(ctx, s, g);
    drawMeter(ctx, s);

    if (s.hint > 0 && s.pos > 0 && s.combo < 3) {
      ctx.save(); ctx.globalAlpha = Math.min(1, s.hint);
      K.rr(ctx, 24, 150, 330, 76, 20); ctx.fillStyle = 'rgba(20,12,60,.7)'; ctx.fill(); ctx.restore();
      K.paragraph(ctx, 'Pulsa la flecha cuando llegue a su casilla. ¡También puedes tocarla!', 189, 174, 300, { size: 20, color: '#fff', lineHeight: 25 });
    } else if (s.combo >= 3 && !s.ending) {
      K.text(ctx, `Racha ${s.combo}`, STAGE_X, 168, { size: 36, color: '#fff7b0', stroke: 'rgba(40,20,90,.9)', strokeW: 7, weight: 700 });
      if (s.mult > 1) K.text(ctx, `Puntos ×${s.mult}`, STAGE_X, 202, { size: 24, color: '#7bf0c8', stroke: 'rgba(40,20,90,.9)', strokeW: 5, weight: 700 });
    }
    if (s.banner > 0) {
      const k = K.easeOutBack(clamp((1.4 - s.banner) / 0.35, 0, 1));
      ctx.save(); ctx.translate(PANEL_X + 2 * LANE_W, 140); ctx.scale(k, k);
      K.text(ctx, s.bannerText, 0, 0, { size: 52, color: '#ffe066', stroke: '#c2410c', strokeW: 10, weight: 700, alpha: Math.min(1, s.banner * 2) });
      ctx.restore();
    }
    g.ui.hud({ score: s.score, level: `${s.song.emoji} ${s.song.name}`, best: g.bestValue || undefined });
  }

  function update(s, dt, g) {
    if (s.phase === 'pick') {
      s.dance.armR += (2.6 + Math.sin(g.t * 9) * 0.35 - s.dance.armR) * (1 - Math.exp(-dt * 12));
      s.dance.armL += (0.5 - s.dance.armL) * (1 - Math.exp(-dt * 12));
      s.dance.jump = 6 * Math.max(0, 1 - ((g.t / 0.6) % 1) * 2.2);
      return;
    }
    s.pos += dt; s.posAt = performance.now();
    s.hint -= dt; s.banner -= dt; s.poseT -= dt; s.oops -= dt; s.moodT -= dt;
    for (let i = 0; i < 4; i++) s.padFlash[i] = Math.max(0, s.padFlash[i] - dt);

    while (true) {
      const tStep = s.nextStep * s.stepDur;
      if (tStep > s.pos + 0.35) break;
      if (ac && !g.sound.muted) playStep(s.song, s.nextStep, Math.max(ac.currentTime, ac.currentTime + (tStep - s.pos)));
      s.nextStep++;
    }

    if (!s.ending) {
      for (let i = s.live; i < s.notes.length; i++) {
        const n = s.notes[i];
        if (n.t - s.pos > WIN_OK) break;
        if (n.state === 0 && s.pos - n.t > WIN_OK) {
          n.state = 3; s.combo = 0; s.mult = 1; s.meter = Math.max(0, s.meter - s.song.miss);
          s.oops = 0.6;
          g.fx.float(clamp(laneX(n.lane), 440, 690), PAD_Y - 54, '¡Ups!', '#ffb4a8', 22);
          if (ac && !g.sound.muted) tone(220, ac.currentTime + 0.005, 0.2, 'triangle', 0.06, 150);
        }
      }
    }
    for (const n of s.notes) if (n.state === 3) n.age += dt;
    while (s.live < s.notes.length && s.notes[s.live].state !== 0 && (s.notes[s.live].state === 1 || s.notes[s.live].age > 0.8)) s.live++;

    stepDancer(s, dt);

    if (!s.ending) {
      if (s.meter <= 0) endSong(s, g, false);
      else if (s.pos >= s.endAt) endSong(s, g, true);
    }
  }

  function onKey(e, s, g) {
    const code = e.code;
    if (s.phase === 'pick') {
      if (code === 'ArrowUp' || code === 'KeyW') { s.sel = (s.sel + 2) % 3; g.sound.play('tick'); }
      else if (code === 'ArrowDown' || code === 'KeyS') { s.sel = (s.sel + 1) % 3; g.sound.play('tick'); }
      else if (code === 'Enter' || code === 'Space') startSong(s, g, s.sel);
      else if (code === 'Digit1' || code === 'Numpad1') startSong(s, g, 0);
      else if (code === 'Digit2' || code === 'Numpad2') startSong(s, g, 1);
      else if (code === 'Digit3' || code === 'Numpad3') startSong(s, g, 2);
      return;
    }
    if (KEY_LANE[code] !== undefined) press(s, g, KEY_LANE[code]);
  }

  function onPointer(type, x, y, s, g) {
    if (type !== 'down') return;
    if (s.phase === 'pick') {
      SONGS.forEach((song, i) => { if (x >= 270 && x <= 770 && y >= 100 + i * 108 && y <= 194 + i * 108) startSong(s, g, i); });
      return;
    }
    if (x >= PANEL_X && x < PANEL_X + 4 * LANE_W && y >= PANEL_Y) press(s, g, Math.floor((x - PANEL_X) / LANE_W));
  }

  return K.start({
    id: 'vega-bailarina', title: 'Vega la bailarina', typing: false, countdown: false,
    best: { key: 'bailarinaHighScore', nameKey: 'bailarinaHighName' },
    init: () => {
      closeAudio();
      return { phase: 'pick', sel: lastSel, dance: newDancer(), pos: 0, beat: 0.6, spinning: false, notes: [], live: 0, padFlash: [0, 0, 0, 0], score: 0, combo: 0, meter: 65 };
    },
    update, render, onKey, onPointer,
    cleanup: () => closeAudio()
  });
};
