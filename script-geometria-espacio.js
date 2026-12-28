// Geometría en carrera · pilota la nave por 3 carriles y elige la puerta con la figura o el dato geométrico correcto.
// Flechas ← → (o A/D, o teclas 1·2·3) o toca un carril. Tres vidas; 15 puertas para llegar a la meta.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const WIN = 15, LIVES = 3, ARRIVE = 0.92, END = 1.25;

  const SH = {
    tri: { n: 'triángulo', art: 'el', sides: 3, fact: 'El triángulo tiene 3 lados y 3 esquinas.' },
    sq: { n: 'cuadrado', art: 'el', sides: 4, fact: 'El cuadrado tiene 4 lados iguales.' },
    rect: { n: 'rectángulo', art: 'el', sides: 4, fact: 'El rectángulo tiene 4 lados iguales de dos en dos.' },
    circ: { n: 'círculo', art: 'el', sides: 0, fact: 'El círculo es redondo: no tiene lados ni esquinas.' },
    pent: { n: 'pentágono', art: 'el', sides: 5, fact: 'El pentágono tiene 5 lados.' },
    hex: { n: 'hexágono', art: 'el', sides: 6, fact: 'El hexágono tiene 6 lados, como las celdas de las abejas.' },
    oct: { n: 'octógono', art: 'el', sides: 8, fact: 'El octógono tiene 8 lados, como una señal de stop.' },
    star: { n: 'estrella', art: 'la', sides: 10, fact: 'La estrella de cinco puntas tiene 10 lados.' },
    rhomb: { n: 'rombo', art: 'el', sides: 4, fact: 'El rombo tiene 4 lados iguales, como un cuadrado torcido.' }
  };
  const BD = {
    sphere: { n: 'esfera', art: 'la', fact: 'La esfera es redonda por todos lados, como un balón.' },
    cube: { n: 'cubo', art: 'el', fact: 'El cubo tiene 6 caras cuadradas, como un dado.' },
    cyl: { n: 'cilindro', art: 'el', fact: 'El cilindro tiene dos bases redondas, como una lata.' },
    cone: { n: 'cono', art: 'el', fact: 'El cono acaba en punta, como un gorro de fiesta.' }
  };
  const BLOBS = {
    b1: [[-0.9, -0.5], [0.2, -0.9], [0.9, -0.1], [0.4, 0.9], [-0.7, 0.6]],
    b2: [[-0.8, 0.8], [-0.9, -0.2], [0.1, -0.9], [0.9, 0.3], [0.2, 0.15]],
    b3: [[-0.9, 0], [0, -0.9], [0.9, -0.3], [0.5, 0.9], [-0.2, 0.5]],
    b4: [[-0.8, -0.9], [-0.1, -0.9], [-0.1, 0.3], [0.9, 0.3], [0.9, 0.9], [-0.8, 0.9]]
  };
  const ALL = Object.keys(SH), POLY = ['tri', 'sq', 'pent', 'hex', 'oct'], SYM = ['circ', 'sq', 'tri', 'star', 'hex', 'rhomb', 'rect', 'pent', 'oct'];
  const PAL = ['#ff5d73', '#ffb703', '#3ddc97', '#4cc9f0', '#c77dff', '#ff8fab', '#f77f00'];
  const LANE_COL = ['#ff6b9d', '#4cc9f0', '#ffd166'];

  // Perspectiva: carril l (0..2) a profundidad z (0 = horizonte, 1 = cerca de la nave).
  const LX = (l, z) => 400 + (l - 1) * (40 + 170 * z);
  const LY = z => 160 + 270 * z;
  const LW = z => 14 + 78 * z;

  const un = id => (SH[id].art === 'la' ? 'una ' : 'un ') + SH[id].n;
  const num = v => ({ kind: 'num', text: String(v) });
  const shp = id => ({ kind: 'shape', id });
  const bdy = id => ({ kind: 'body', id });

  function numOpts(correct) {
    const cand = K.shuffle([correct - 2, correct - 1, correct + 1, correct + 2, correct + 3].filter(v => v >= 2 && v !== correct)).slice(0, 2);
    return [num(correct), ...cand.map(num)];
  }

  const GEN = {
    pick(lvl) {
      const pool = lvl === 1 ? ['tri', 'sq', 'circ', 'star', 'rect'] : ALL;
      const id = K.pick(pool);
      const bad = { sq: ['rect', 'rhomb'], rect: ['sq', 'rhomb'], rhomb: ['sq', 'rect'] }[id] || [];
      const others = K.shuffle(pool.filter(x => x !== id && !bad.includes(x))).slice(0, 2);
      return { q: `Elige ${SH[id].art} ${SH[id].n}`, opts: [shp(id), ...others.map(shp)], info: SH[id].fact };
    },
    sides() {
      const id = K.pick(POLY);
      return { q: `¿Cuántos lados tiene ${un(id)}?`, opts: numOpts(SH[id].sides), info: `${un(id)[0].toUpperCase()}${un(id).slice(1)} tiene ${SH[id].sides} lados.` };
    },
    corners() {
      const id = K.pick(['tri', 'sq', 'pent', 'hex']);
      return { q: `¿Cuántas esquinas (vértices) tiene ${un(id)}?`, opts: numOpts(SH[id].sides), info: `${un(id)[0].toUpperCase()}${un(id).slice(1)} tiene ${SH[id].sides} esquinas.` };
    },
    sidesToShape() {
      const id = K.pick(POLY);
      const others = K.shuffle(POLY.filter(x => SH[x].sides !== SH[id].sides)).slice(0, 2);
      return { q: `Busca la figura con ${SH[id].sides} lados`, opts: [shp(id), ...others.map(shp)], info: `${SH[id].art === 'la' ? 'La' : 'El'} ${SH[id].n} tiene ${SH[id].sides} lados.` };
    },
    noCorner() {
      const others = K.shuffle(['tri', 'sq', 'pent', 'hex', 'star', 'rhomb']).slice(0, 2);
      return { q: '¿Qué figura no tiene esquinas?', opts: [shp('circ'), ...others.map(shp)], info: 'El círculo es redondo: no tiene esquinas.' };
    },
    sym() {
      const others = K.shuffle(Object.keys(BLOBS)).slice(0, 2);
      return { q: '¿Cuál es simétrica?', opts: [shp(K.pick(SYM)), ...others.map(shp)], info: 'Se puede doblar por la mitad y las dos partes encajan.' };
    },
    symNo() {
      const others = K.shuffle(SYM).slice(0, 2);
      return { q: '¿Cuál NO es simétrica?', opts: [shp(K.pick(Object.keys(BLOBS))), ...others.map(shp)], info: 'Al doblarla por la mitad, las partes no encajan.' };
    },
    body() {
      const id = K.pick(Object.keys(BD));
      const others = K.shuffle(Object.keys(BD).filter(x => x !== id)).slice(0, 2);
      return { q: `Elige ${BD[id].art} ${BD[id].n}`, opts: [bdy(id), ...others.map(bdy)], info: BD[id].fact };
    },
    bodyReal() {
      const items = [['¿Cuál parece un balón?', 'sphere'], ['¿Cuál parece un dado?', 'cube'], ['¿Cuál parece una lata?', 'cyl'], ['¿Cuál parece un gorro de fiesta?', 'cone']];
      const [q, id] = K.pick(items);
      const others = K.shuffle(Object.keys(BD).filter(x => x !== id)).slice(0, 2);
      return { q, opts: [bdy(id), ...others.map(bdy)], info: BD[id].fact };
    },
    cubeFaces() {
      return { q: '¿Cuántas caras tiene un cubo?', opts: numOpts(6), info: BD.cube.fact };
    },
    sum() {
      const [a, b] = K.shuffle(['tri', 'sq', 'pent', 'hex']).slice(0, 2);
      const t = SH[a].sides + SH[b].sides;
      return { q: `¿Cuántos lados tienen juntos ${un(a)} y ${un(b)}?`, opts: numOpts(t), info: `${SH[a].sides} + ${SH[b].sides} = ${t} lados.` };
    }
  };
  const BY_LEVEL = {
    1: ['pick', 'sides', 'sidesToShape'],
    2: ['pick', 'corners', 'noCorner', 'sym', 'body', 'sidesToShape', 'sides'],
    3: ['sum', 'cubeFaces', 'bodyReal', 'symNo', 'sym', 'corners', 'body', 'pick']
  };

  function level(n) { return n < 5 ? 1 : n < 10 ? 2 : 3; }
  function travel(n) { return Math.max(3.6, 6.2 - 0.2 * n); }

  function makeGate(s) {
    const lvl = level(s.n);
    let type, d;
    for (let i = 0; i < 12; i++) {
      type = K.pick(BY_LEVEL[lvl]);
      if (type === s.lastType) continue;
      d = GEN[type](lvl);
      if (d.q !== s.lastQ) break;
    }
    s.lastType = type; s.lastQ = d.q;
    const colors = K.shuffle(PAL);
    const opts = d.opts.map((o, i) => Object.assign({ ok: i === 0, color: colors[i] }, o));
    const order = K.shuffle([0, 1, 2]);
    const placed = order.map(i => opts[i]);
    return { q: d.q, info: d.info, opts: placed, correct: placed.findIndex(o => o.ok), z: 0, T: travel(s.n), resolved: false, picked: -1, ok: false, age: 0 };
  }

  // ---------- dibujo de figuras y cuerpos ----------
  function poly(ctx, n, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = rot + i * K.TAU / n;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  }
  function paint(ctx, color, y0, y1) {
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, K.shade(color, 0.3)); gr.addColorStop(1, color);
    ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  function drawShape(ctx, id, x, y, r, color) {
    const top = y - r, bot = y + r;
    if (id === 'tri') poly(ctx, 3, x, y + r * 0.12, r * 1.08, -Math.PI / 2);
    else if (id === 'sq') { K.rr(ctx, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, 3); }
    else if (id === 'rect') { K.rr(ctx, x - r * 1.05, y - r * 0.55, r * 2.1, r * 1.1, 3); }
    else if (id === 'circ') { ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, K.TAU); }
    else if (id === 'pent') poly(ctx, 5, x, y + r * 0.06, r, -Math.PI / 2);
    else if (id === 'hex') poly(ctx, 6, x, y, r, 0);
    else if (id === 'oct') poly(ctx, 8, x, y, r, Math.PI / 8);
    else if (id === 'rhomb') { ctx.beginPath(); ctx.moveTo(x, y - r * 1.05); ctx.lineTo(x + r * 0.82, y); ctx.lineTo(x, y + r * 1.05); ctx.lineTo(x - r * 0.82, y); ctx.closePath(); }
    else if (id === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rad = i % 2 ? r * 0.5 : r * 1.12, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + 0.05 * r + Math.sin(a) * rad); }
      ctx.closePath();
    } else if (BLOBS[id]) {
      ctx.beginPath();
      BLOBS[id].forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](x + p[0] * r, y + p[1] * r));
      ctx.closePath();
    }
    paint(ctx, color, top, bot);
  }
  function drawBody(ctx, id, x, y, r, color) {
    ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff';
    if (id === 'sphere') {
      const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, K.shade(color, 0.3)); gr.addColorStop(1, K.shade(color, -0.25));
      ctx.beginPath(); ctx.arc(x, y, r * 0.95, 0, K.TAU); ctx.fillStyle = gr; ctx.fill(); ctx.stroke();
    } else if (id === 'cube') {
      const s = r * 0.75, d = r * 0.4;
      const fx = x - s * 0.55, fy = y - s * 0.3;
      ctx.beginPath(); ctx.rect(fx, fy, s * 1.2, s * 1.2); ctx.fillStyle = color; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + d, fy - d); ctx.lineTo(fx + s * 1.2 + d, fy - d); ctx.lineTo(fx + s * 1.2, fy); ctx.closePath(); ctx.fillStyle = K.shade(color, 0.4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + s * 1.2, fy); ctx.lineTo(fx + s * 1.2 + d, fy - d); ctx.lineTo(fx + s * 1.2 + d, fy + s * 1.2 - d); ctx.lineTo(fx + s * 1.2, fy + s * 1.2); ctx.closePath(); ctx.fillStyle = K.shade(color, -0.25); ctx.fill(); ctx.stroke();
    } else if (id === 'cyl') {
      const w = r * 0.72, h = r * 0.95, ry = r * 0.26;
      ctx.beginPath(); ctx.moveTo(x - w, y - h * 0.6); ctx.lineTo(x - w, y + h * 0.6); ctx.ellipse(x, y + h * 0.6, w, ry, 0, Math.PI, 0, true); ctx.lineTo(x + w, y - h * 0.6); ctx.ellipse(x, y - h * 0.6, w, ry, 0, 0, Math.PI, true); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y - h * 0.6, w, ry, 0, 0, K.TAU); ctx.fillStyle = K.shade(color, 0.4); ctx.fill(); ctx.stroke();
    } else if (id === 'cone') {
      const w = r * 0.8, h = r * 1.05, ry = r * 0.26;
      ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - w, y + h * 0.55); ctx.ellipse(x, y + h * 0.55, w, ry, 0, Math.PI, 0, true); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    }
  }

  function textW(ctx, str, size, weight) {
    ctx.save(); ctx.font = `${weight} ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }
  function fitText(ctx, str, maxW, maxH, sizes) {
    let best = null;
    for (const size of sizes) {
      const lines = K.wrap(ctx, str, maxW, { size, weight: 700 });
      const lh = size * 1.18;
      const ok = lines.length * lh <= maxH && Math.max(...lines.map(l => textW(ctx, l, size, 700))) <= maxW + 0.5;
      best = { size, lines, lh, ok };
      if (ok) return best;
    }
    return best;
  }

  // ---------- reglas ----------
  function laneFromX(x) { return x < 295 ? 0 : x < 505 ? 1 : 2; }
  function setLane(s, g, l) { if (s.phase === 'play' && l !== s.lane) { s.lane = l; g.sound.play('click'); } }

  function resolve(s, g) {
    const gt = s.gate;
    gt.resolved = true; gt.picked = s.lane; gt.ok = s.lane === gt.correct; gt.age = 0;
    const x = LX(s.lane, ARRIVE);
    if (gt.ok) {
      s.correct++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
      const pts = 100 + 20 * Math.min(s.streak - 1, 5);
      s.score += pts; s.mood = 'cheer'; s.moodT = 1.1;
      g.fx.burst(x, 380, { count: 26, colors: ['#ffd23f', '#7bd88f', '#fff', '#4cc9f0'] });
      g.fx.float(x, 330, '+' + pts, '#ffe066', 36);
      g.sound.play(s.streak >= 3 ? 'great' : 'good');
    } else {
      s.lives--; s.streak = 0; s.mood = 'sad'; s.moodT = 1.4; s.hit = 0.5;
      g.fx.shake(6, 0.3);
      g.fx.burst(x, 400, { count: 14, colors: ['#ff6b6b', '#ffb703', '#ffffff'], speed: 110 });
      g.sound.play('bad');
      if (s.lives <= 0) {
        s.phase = 'lost';
        g.after(1.2, () => g.finish({
          title: '¡Nave dañada!', subtitle: `Has pasado ${s.n + 1} de ${WIN} puertas. ¡Con otro intento llegas a la meta!`,
          stars: 0, score: s.score, scoreLabel: 'Puntos', win: false, stats: [['Aciertos', s.correct]]
        }));
      }
    }
  }

  function win(s, g) {
    const stars = s.lives >= 3 ? 3 : s.lives === 2 ? 2 : 1;
    g.fx.confetti({ count: 80 });
    g.finish({
      title: stars === 3 ? '¡Piloto estelar!' : '¡Misión cumplida!', subtitle: `Has cruzado las ${WIN} puertas del espacio.`,
      stars, score: s.score, scoreLabel: 'Puntos', win: true, stats: [['Mejor racha', s.bestStreak]]
    });
  }

  function newGate(s, g) {
    s.gate = makeGate(s);
    g.say(s.gate.q);
  }

  // ---------- render ----------
  function drawRoad(ctx, s, g) {
    const z1 = 1.26;
    for (let l = 0; l < 3; l++) {
      const mine = l === s.lane;
      ctx.beginPath();
      ctx.moveTo(LX(l, 0) - LW(0), LY(0)); ctx.lineTo(LX(l, 0) + LW(0), LY(0));
      ctx.lineTo(LX(l, z1) + LW(z1), LY(z1)); ctx.lineTo(LX(l, z1) - LW(z1), LY(z1)); ctx.closePath();
      const gr = ctx.createLinearGradient(0, LY(0), 0, 500);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(1, mine ? K.shade(LANE_COL[l], 0).replace('rgb(', 'rgba(').replace(')', ',.5)') : 'rgba(30,40,110,.5)');
      ctx.fillStyle = gr; ctx.fill();
      ctx.lineWidth = mine ? 3 : 1.5; ctx.strokeStyle = mine ? LANE_COL[l] : 'rgba(255,255,255,.35)'; ctx.stroke();
    }
    const off = (g.t * 0.8) % 1;
    for (let k = 0; k < 9; k++) {
      const u = (k + off) / 9, z = u * u * z1;
      ctx.strokeStyle = `rgba(255,255,255,${0.1 + 0.3 * u})`; ctx.lineWidth = 1 + 3 * u;
      ctx.beginPath(); ctx.moveTo(LX(0, z) - LW(z), LY(z)); ctx.lineTo(LX(2, z) + LW(z), LY(z)); ctx.stroke();
    }
  }

  function drawCard(ctx, o, l, gt, z) {
    const sc = 0.3 + 0.7 * Math.min(z, 1.2), size = 150 * sc;
    const x = LX(l, z), y = LY(z) - size * 0.5;
    const fade = 1 - K.clamp((z - 1.02) / 0.22, 0, 1);
    let border = LANE_COL[l], dim = 1;
    if (gt.resolved) {
      if (l === gt.correct) border = '#3ddc97';
      else if (l === gt.picked) border = '#ff5d5d';
      else dim = 0.55;
    }
    ctx.save();
    ctx.globalAlpha = fade * dim;
    ctx.shadowColor = border; ctx.shadowBlur = gt.resolved && l === gt.correct ? 26 : 10;
    K.rr(ctx, x - size / 2, y - size / 2, size, size, 22 * sc); ctx.fillStyle = 'rgba(18,26,78,.88)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = gt.resolved && (l === gt.correct || l === gt.picked) ? 7 : 4; ctx.strokeStyle = border; ctx.stroke();
    if (o.kind === 'shape') drawShape(ctx, o.id, x, y, size * 0.34, o.color);
    else if (o.kind === 'body') drawBody(ctx, o.id, x, y, size * 0.4, o.color);
    else K.text(ctx, o.text, x, y + size * 0.03, { size: Math.max(19, size * 0.52), color: '#fff', stroke: 'rgba(0,0,0,.35)', strokeW: 5, weight: 700 });
    if (gt.resolved && (l === gt.correct || l === gt.picked)) {
      const r = Math.max(16, size * 0.13), bx = x + size / 2 - r * 0.6, by = y - size / 2 + r * 0.6;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, K.TAU); ctx.fillStyle = l === gt.correct ? '#3ddc97' : '#ff5d5d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.beginPath();
      if (l === gt.correct) { ctx.moveTo(bx - r * 0.45, by); ctx.lineTo(bx - r * 0.1, by + r * 0.4); ctx.lineTo(bx + r * 0.5, by - r * 0.4); }
      else { ctx.moveTo(bx - r * 0.4, by - r * 0.4); ctx.lineTo(bx + r * 0.4, by + r * 0.4); ctx.moveTo(bx + r * 0.4, by - r * 0.4); ctx.lineTo(bx - r * 0.4, by + r * 0.4); }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShip(ctx, s, g) {
    const x = s.px, hit = s.hit > 0;
    const sx = x + (hit ? Math.sin(s.hit * 70) * 5 : 0), y = 446;
    const fl = 12 + Math.sin(g.t * 30) * 5;
    ctx.save();
    [-34, 34].forEach(dx => {
      ctx.beginPath(); ctx.moveTo(sx + dx - 9, y + 16); ctx.lineTo(sx + dx + 9, y + 16); ctx.lineTo(sx + dx, y + 16 + fl + 8); ctx.closePath();
      ctx.fillStyle = '#ff9f1c'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx + dx - 4.5, y + 16); ctx.lineTo(sx + dx + 4.5, y + 16); ctx.lineTo(sx + dx, y + 16 + fl); ctx.closePath();
      ctx.fillStyle = '#fff3b0'; ctx.fill();
    });
    A.mascot(ctx, s.pilot, sx, y - 26, 24, { mood: s.phase === 'lost' ? 'sad' : s.mood, t: g.t });
    ctx.beginPath(); ctx.arc(sx, y - 20, 36, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = 'rgba(190,235,255,.3)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
    const gr = ctx.createLinearGradient(0, y - 6, 0, y + 24);
    gr.addColorStop(0, '#e6ecff'); gr.addColorStop(1, '#7f8fd1');
    ctx.beginPath(); ctx.ellipse(sx, y + 2, 62, 17, 0, 0, K.TAU); ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
    [-38, -19, 0, 19, 38].forEach((dx, i) => {
      ctx.beginPath(); ctx.arc(sx + dx, y + 4, 4, 0, K.TAU);
      ctx.fillStyle = Math.floor(g.t * 4 + i) % 2 ? '#ffd23f' : '#ff6b9d'; ctx.fill();
    });
    ctx.restore();
  }

  function drawBanner(ctx, s) {
    const gt = s.gate;
    const text = gt.resolved ? (gt.ok ? '¡Bien! ' : '¡Casi! ') + gt.info : gt.q;
    if (gt.fitFor !== text) { gt.fitFor = text; gt.fit = fitText(ctx, text, 548, 54, [30, 28, 26, 24, 22, 20]); }
    const f = gt.fit;
    const border = gt.resolved ? (gt.ok ? '#3ddc97' : '#ff9f43') : '#7c5cff';
    K.panel(ctx, 100, 56, 600, 70, { fill: 'rgba(255,255,255,.96)', stroke: border, lineWidth: 5, radius: 22 });
    const y0 = 91 - (f.lines.length - 1) * f.lh / 2;
    f.lines.forEach((ln, i) => K.text(ctx, ln, 400, y0 + i * f.lh, { size: f.size, color: '#26335f', weight: 700 }));
  }

  return K.start({
    id: 'geometria-espacio', title: 'Geometría en carrera',
    best: { key: 'geometriaEspacioHighScore', nameKey: 'geometriaEspacioHighScoreName' },
    init(g) {
      const s = { n: 0, score: 0, lives: LIVES, correct: 0, streak: 0, bestStreak: 0, lane: 1, px: 400, phase: 'play', wait: 0, mood: 'happy', moodT: 0, hit: 0, pilot: K.pick(['bruno', 'vega']), lastType: '', lastQ: '' };
      newGate(s, g);
      return s;
    },
    update(s, dt, g) {
      s.px += (LX(s.lane, 1) - s.px) * Math.min(1, dt * 14);
      if (s.hit > 0) s.hit -= dt;
      if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy'; }
      if (s.phase === 'lost') { if (s.gate) s.gate.age += dt; return; }
      const gt = s.gate;
      if (!gt) {
        s.wait -= dt;
        if (s.wait <= 0) newGate(s, g);
        return;
      }
      gt.z += dt / gt.T; gt.age += dt;
      if (!gt.resolved && gt.z >= ARRIVE) resolve(s, g);
      if (!gt.resolved && gt.z > 0.7 && s.mood === 'happy') s.mood = 'wow';
      if (gt.z >= END) {
        s.gate = null; s.n++;
        if (s.phase === 'play' && s.n >= WIN) win(s, g);
        else s.wait = 0.3;
      }
    },
    onKey(e, s, g) {
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') setLane(s, g, Math.max(0, s.lane - 1));
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') setLane(s, g, Math.min(2, s.lane + 1));
      else if (k === '1' || k === '2' || k === '3') setLane(s, g, Number(k) - 1);
    },
    onPointer(type, x, y, s, g) {
      if (type === 'down' || (type === 'move' && g.pointer.down)) setLane(s, g, laneFromX(x));
    },
    render(ctx, s, g) {
      A.bg(ctx, 'space', g.t);
      drawRoad(ctx, s, g);
      const gt = s.gate;
      if (gt) {
        const z = gt.z;
        ctx.fillStyle = `rgba(255,255,255,${gt.resolved ? 0.05 : 0.1})`;
        ctx.fillRect(0, LY(z) - 3, 800, 6 + 26 * z);
        for (let l = 0; l < 3; l++) drawCard(ctx, gt.opts[l], l, gt, z);
        drawBanner(ctx, s);
      }
      drawShip(ctx, s, g);
      if (s.n < 2 && s.phase === 'play') K.text(ctx, 'Mueve la nave: ← → o toca un carril', 400, 144, { size: 20, color: '#fff', stroke: 'rgba(10,15,50,.85)', strokeW: 5, weight: 700 });
      g.ui.hud({ score: s.score, level: `Nivel ${level(Math.min(s.n, WIN - 1))} · ${Math.min(s.n + 1, WIN)}/${WIN}`, lives: s.lives, maxLives: LIVES, best: g.bestValue || undefined });
    }
  });
};
