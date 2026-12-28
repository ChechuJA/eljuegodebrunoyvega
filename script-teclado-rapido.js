// Teclado rápido · estrellas fugaces amistosas caen del cielo con una letra o una palabra.
// Escríbela antes de que la estrella toque el suelo: 8 niveles, combos y 3 vidas (corazones).
window.registerGame = function () {
  const K = GameKit, A = K.art;

  const GROUND = 418;        // el suelo: si el rótulo de una estrella llega aquí, se pierde una vida
  const BOT = 75;            // distancia entre el centro de la estrella y el borde inferior de su rótulo
  const SPAWN_Y = 108;
  const QUOTA = 10;          // estrellas por nivel
  const MAX_LIVES = 3;
  const LEVELS = 8;
  const COLORS = [
    ['#ffd23f', '#e09f00'], ['#ff8fab', '#d6336c'], ['#74d7ff', '#1c7ed6'],
    ['#8ce99a', '#2f9e44'], ['#c3a6ff', '#7048e8'], ['#ffa94d', '#d9480f']
  ];
  const PRAISE = ['¡Genial!', '¡Muy bien!', '¡Fantástico!', '¡Así se hace!', '¡Qué rápido!', '¡Increíble!', '¡Bravo!'];
  const SUBS = [
    '¡Atrapa las estrellas fugaces!', 'Aparecen letras nuevas', '¡Llegan las palabras cortas!', '¡Más palabras!',
    'Cada vez más rápido', '¡Palabras más largas!', '¡Casi todo son palabras!', '¡Último nivel! ¡Tú puedes!'
  ];
  const norm = ch => (ch === 'ñ' || ch === 'Ñ' ? 'ñ' : K.noAccent(ch));
  const ALPHABET = 'abcdefghijklmnñopqrstuvwxyz'.split('');

  // Parámetros de cada nivel (índice = nivel - 1).
  const SPEED = l => 30 + 6 * (l - 1);
  const INTERVAL = l => Math.max(1.25, 3 - 0.25 * (l - 1));
  const MAXON = [2, 3, 3, 4, 4, 4, 5, 5];
  const PWORD = [0, 0, 0.3, 0.5, 0.7, 0.85, 1, 1];
  const WMIN = [3, 3, 3, 3, 4, 4, 4, 5];
  const WMAX = [3, 3, 4, 5, 5, 6, 7, 8];
  const lettersFor = l => (l === 1 ? 'asdfjklñ'.split('') : l === 2 ? 'asdfghjklñeiour'.split('') : ALPHABET);

  let WORDS = null;
  function wordPool() {
    if (!WORDS) {
      const d = (K.data && K.data.palabras) || {};
      WORDS = [...(d.cortas || []), ...(d.medias || []), ...(d.largas || [])].filter(w => /^[a-záéíóúüñ]+$/i.test(w));
    }
    return WORDS;
  }

  function makeItem(s, level) {
    const taken = new Set(s.items.filter(i => i.state === 'fall').map(i => i.keys[0]));
    let text = null;
    if (Math.random() < PWORD[level - 1]) {
      const pool = wordPool().filter(w => w.length >= WMIN[level - 1] && w.length <= WMAX[level - 1] && !taken.has(norm(w[0])) && !s.items.some(i => i.text === w));
      if (pool.length) text = K.pick(pool);
    }
    if (!text) {
      const free = lettersFor(level).filter(l => !taken.has(l));
      if (!free.length) return null;
      text = K.pick(free);
    }
    const [c1, c2] = COLORS[s.colorIdx++ % COLORS.length];
    return {
      text, keys: [...text].map(norm), typed: 0, x: 0, y: SPAWN_Y, age: 0, state: 'fall', phase: K.rnd(6.3), shake: 0, flash: 0,
      c1, c2, vy: SPEED(level) * (text.length > 1 ? 0.8 : 1), isWord: text.length > 1
    };
  }

  function pillWidth(ctx, it) {
    ctx.save(); ctx.font = `700 ${it.isWord ? 26 : 30}px ${K.FONT}`;
    const w = ctx.measureText(it.text.toUpperCase()).width + 30;
    ctx.restore();
    return Math.max(52, w);
  }

  function spawn(s, g) {
    const it = makeItem(s, s.level);
    if (!it) return false;
    const w = pillWidth(g.ctx, it);
    for (let tries = 0; tries < 24; tries++) {
      const x = K.rnd(w / 2 + 24, K.W - w / 2 - 24);
      const clash = s.items.some(o => o.state === 'fall' && o.y < 230 && Math.abs(o.x - x) < (o.w + w) / 2 + 20);
      if (!clash) {
        it.x = x; it.w = w; s.items.push(it); s.spawned++;
        return true;
      }
    }
    return false;
  }

  const ordered = s => s.items.filter(i => i.state === 'fall').sort((a, b) => b.y - a.y);

  function complete(s, g, it) {
    it.state = 'pop'; it.age = 0;
    if (s.locked === it) s.locked = null;
    s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
    const mult = 1 + Math.min(4, Math.floor(s.combo / 5));
    const pts = it.keys.length * 10 * mult;
    s.score += pts; s.cheer = 0.8; s.sad = 0;
    g.sound.play(it.isWord ? 'good' : 'pop');
    const colors = [it.c1, it.c2, '#ffffff', '#ffd23f'];
    g.fx.burst(it.x, it.y, { count: 22, colors, speed: 110 });
    let label = `+${pts}`;
    if (s.combo % 5 === 0) {
      label = `🔥 ¡Racha de ${s.combo}! +${pts}`;
      s.wow = 1.1; g.sound.play('great');
    } else if (Math.random() < 0.4) label = `${K.pick(PRAISE)} +${pts}`;
    g.fx.float(Math.min(K.W - 110, Math.max(110, it.x)), it.y - 24, label, '#fff', 28);
    for (let i = 0; i < 3; i++) s.flyers.push({ x: it.x, y: it.y, t: -i * 0.08 });
  }

  function advance(s, g, it) {
    it.typed++; it.flash = 0.18; s.hits++; s.nTry = 0;
    g.sound.play('tick');
    g.fx.burst(it.x, it.y + 56, { count: 4, speed: 40, life: 0.45, size: 6, gravity: 80, colors: ['#ffffff', it.c1] });
    if (it.typed >= it.keys.length) complete(s, g, it);
  }

  function wrong(s, g, it) {
    s.errors++; s.combo = 0; s.sad = 0.55;
    g.sound.play('bad');
    if (it) it.shake = 0.35;
    const at = it || { x: s.catX, y: 330 };
    g.fx.float(Math.min(K.W - 60, Math.max(60, at.x)), at.y + 24, K.pick(['¡Ojo!', '¡Casi!', '¡Uy!']), '#ffb4a8', 26);
  }

  function press(s, g, k) {
    const live = ordered(s);
    let it = s.locked && s.locked.state === 'fall' ? s.locked : null;
    if (it) {
      const want = it.keys[it.typed];
      if (k === want || (want === 'ñ' && k === 'n' && ++s.nTry > 1)) return advance(s, g, it);
      const other = live.find(o => o !== it && o.typed === 0 && o.keys[0] === k);
      if (other) { it.typed = 0; s.locked = other; return advance(s, g, other); }
      return wrong(s, g, it);
    }
    const cand = live.find(o => o.keys[0] === k) || (k === 'n' && live.find(o => o.keys[0] === 'ñ') && ++s.nTry > 1 ? live.find(o => o.keys[0] === 'ñ') : null);
    if (cand) { s.locked = cand; return advance(s, g, cand); }
    wrong(s, g, null);
  }

  function miss(s, g, it) {
    it.state = 'splat'; it.age = 0;
    if (s.locked === it) s.locked = null;
    s.lives--; s.combo = 0; s.sad = 1.1; s.missed++;
    g.sound.play('bad');
    g.fx.shake(5, 0.3);
    g.fx.burst(it.x, GROUND, { count: 14, colors: ['#b197fc', '#8f7bd6', '#ffe066'], speed: 70, gravity: 260, life: 0.8 });
    g.fx.float(Math.min(K.W - 70, Math.max(70, it.x)), GROUND - 70, s.lives > 0 ? '¡Ay! 💔' : '¡Oh!', '#ffb4a8', 30);
    if (s.lives <= 0) endGame(s, g, false);
  }

  const accuracy = s => (s.hits + s.errors ? Math.round(100 * s.hits / (s.hits + s.errors)) : 100);

  function endGame(s, g, win) {
    if (s.over) return;
    s.over = true;
    let stars;
    if (win) { s.score += s.lives * 50; stars = s.lives >= 2 ? 3 : 2; }
    else stars = s.level >= 6 ? 2 : s.level >= 3 ? 1 : 0;
    g.finish({
      title: win ? '¡Campeón del teclado!' : '¡Casi lo logras!',
      subtitle: win ? '¡Has atrapado todas las estrellas!' : `Llegaste al nivel ${s.level} de ${LEVELS}.`,
      stars, score: s.score, scoreLabel: 'Puntos',
      stats: [['Mejor racha', `${s.bestCombo}  ·  Precisión ${accuracy(s)} %`]], win: stars > 0
    });
  }

  function startLevel(s, g, first) {
    s.spawned = 0; s.spawnIn = 1.5; s.locked = null;
    s.banner = { text: `Nivel ${s.level}`, sub: SUBS[s.level - 1], t: 0 };
    s.hint = s.level === 1 ? 'Escribe la letra de la estrella' : s.level === 3 ? 'Escribe la palabra letra a letra' : '';
    s.hintT = s.hint ? 5 : 0;
    if (!first) { g.sound.play('great'); g.fx.burst(K.W / 2, 200, { count: 26, speed: 150 }); }
    g.say(`Nivel ${s.level}. ${SUBS[s.level - 1]}`);
  }

  function levelDone(s, g) {
    if (s.level >= LEVELS) { endGame(s, g, true); return; }
    if ((s.level === 3 || s.level === 6) && s.lives < MAX_LIVES) {
      s.lives++;
      g.fx.float(K.W / 2, 330, '❤️ ¡Vida extra!', '#ffd6e0', 34);
    }
    s.level++;
    startLevel(s, g, false);
  }

  // ---------- dibujo ----------
  function starPath(ctx, R, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r : R, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
  }

  function drawStar(ctx, it, s, vt) {
    const danger = it.state === 'fall' && it.y + BOT > GROUND - 85;
    const locked = s.locked === it;
    let sc = 1, alpha = Math.min(1, it.age / 0.35 + 0.15), dx = 0;
    if (it.state === 'pop') { const k = it.age / 0.45; sc = 1 + 0.7 * k; alpha = 1 - k; }
    if (it.state === 'splat') { const k = it.age / 0.6; sc = 1 - 0.3 * k; alpha = 1 - k; }
    if (it.shake > 0) dx = Math.sin(it.shake * 60) * 5;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(it.x + dx, it.y);
    // estela
    const tail = ctx.createLinearGradient(0, -8, 0, -92);
    tail.addColorStop(0, it.c1); tail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.max(0, alpha) * 0.55;
    ctx.fillStyle = tail;
    ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(16, -12); ctx.lineTo(3, -92); ctx.lineTo(-3, -92); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.max(0, alpha);
    for (let i = 0; i < 3; i++) {
      const ty = -36 - i * 22, tx = Math.sin(vt * 5 + it.phase + i * 2) * 14;
      ctx.fillStyle = i % 2 ? '#ffffff' : it.c1;
      ctx.globalAlpha = Math.max(0, alpha) * (0.8 - i * 0.2);
      ctx.beginPath(); ctx.arc(tx, ty, 4 - i, 0, K.TAU); ctx.fill();
    }
    ctx.globalAlpha = Math.max(0, alpha);
    // cuerpo
    ctx.rotate(Math.sin(s.clock * 2 + it.phase) * 0.12);
    ctx.scale(sc, sc);
    if (locked) { ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = 24; }
    starPath(ctx, 32, 17);
    const body = ctx.createRadialGradient(-6, -8, 4, 0, 0, 34);
    body.addColorStop(0, K.shade(it.c1, 0.5)); body.addColorStop(1, it.c1);
    ctx.fillStyle = body; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = it.c2; ctx.stroke();
    // cara
    const dead = it.state === 'splat';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2f4a'; ctx.lineWidth = 2;
    if (dead) {
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      [-9, 9].forEach(ex => { ctx.beginPath(); ctx.moveTo(ex - 4, -6); ctx.lineTo(ex + 4, 2); ctx.moveTo(ex + 4, -6); ctx.lineTo(ex - 4, 2); ctx.stroke(); });
    } else {
      [-9, 9].forEach(ex => {
        ctx.beginPath(); ctx.arc(ex, -3, danger || locked ? 6.5 : 5.5, 0, K.TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2b2f4a'; ctx.beginPath(); ctx.arc(ex + (locked ? 0 : 1), -2 + (danger ? 1 : 0), 2.6, 0, K.TAU); ctx.fill(); ctx.fillStyle = '#fff';
      });
    }
    ctx.strokeStyle = '#2b2f4a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    if (dead) { ctx.moveTo(-6, 12); ctx.quadraticCurveTo(0, 6, 6, 12); }
    else if (danger) { ctx.moveTo(-6, 13); ctx.quadraticCurveTo(0, 7, 6, 13); }
    else if (locked || it.flash > 0) { ctx.arc(0, 8, 6, 0, Math.PI); ctx.fillStyle = '#c92a4b'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 8, 6, 0, Math.PI); }
    else { ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,140,.55)';
    ctx.beginPath(); ctx.arc(-18, 6, 4, 0, K.TAU); ctx.arc(18, 6, 4, 0, K.TAU); ctx.fill();
    ctx.restore();
  }

  function drawPill(ctx, it, s) {
    if (it.state === 'pop') return;
    const locked = s.locked === it, danger = it.state === 'fall' && it.y + BOT > GROUND - 85;
    const alpha = it.state === 'splat' ? Math.max(0, 1 - it.age / 0.6) : Math.min(1, it.age / 0.35 + 0.15);
    const w = it.w, h = 38, x = it.x - w / 2 + (it.shake > 0 ? Math.sin(it.shake * 60) * 5 : 0), y = it.y + 38;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (locked) { ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = 18; }
    K.rr(ctx, x, y, w, h, 19);
    ctx.fillStyle = locked ? '#fff3b0' : 'rgba(255,255,255,.96)'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = locked ? 4 : 3;
    ctx.strokeStyle = danger ? (Math.floor(s.clock * 6) % 2 ? '#ff5d73' : '#ff9aa8') : locked ? '#ff922b' : it.c2;
    ctx.stroke();
    const label = it.text.toUpperCase(), size = it.isWord ? 26 : 30;
    ctx.font = `700 ${size}px ${K.FONT}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const typed = label.slice(0, it.typed), rest = label.slice(it.typed);
    const tw = ctx.measureText(typed).width, full = ctx.measureText(label).width;
    const sx = it.x - full / 2 + (it.shake > 0 ? Math.sin(it.shake * 60) * 5 : 0);
    ctx.fillStyle = '#1f9d55'; ctx.fillText(typed, sx, y + h / 2 + 2);
    ctx.fillStyle = '#2b3a67'; ctx.fillText(rest, sx + tw, y + h / 2 + 2);
    ctx.restore();
  }

  function drawGround(ctx, s, vt) {
    ctx.save();
    // línea de aviso
    ctx.setLineDash([10, 10]); ctx.lineDashOffset = -vt * 14;
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, GROUND - 3); ctx.lineTo(K.W, GROUND - 3); ctx.stroke();
    ctx.setLineDash([]);
    // colina con hierba
    const gr = ctx.createLinearGradient(0, GROUND, 0, K.H);
    gr.addColorStop(0, '#4cc58b'); gr.addColorStop(0.35, '#2f9e6b'); gr.addColorStop(1, '#1d6b52');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(0, K.H); ctx.lineTo(0, GROUND + 6);
    for (let x = 0; x <= K.W; x += 20) ctx.lineTo(x, GROUND + 4 + Math.sin(x * 0.03) * 5);
    ctx.lineTo(K.W, K.H); ctx.closePath(); ctx.fill();
    ctx.restore();
    [[40, '#ff6b9d'], [150, '#ffd23f'], [250, '#74d7ff'], [560, '#c3a6ff'], [650, '#ff8fab'], [760, '#ffd23f']].forEach(([x, c]) => A.flower(ctx, x, GROUND + 26, 8, c, vt));
  }

  function drawBanner(ctx, s) {
    const b = s.banner;
    if (!b || b.t > 1.9) return;
    const k = K.easeOutBack(K.clamp(b.t / 0.4, 0, 1)), a = K.clamp((1.9 - b.t) / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = a; ctx.translate(K.W / 2, 238); ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    K.text(ctx, b.text, 0, -16, { size: 64, color: '#ffe066', stroke: '#c2410c', strokeW: 10, weight: 700, shadow: true });
    K.text(ctx, b.sub, 0, 34, { size: 26, color: '#fff', stroke: 'rgba(20,30,70,.85)', strokeW: 6, weight: 700 });
    ctx.restore();
  }

  function drawChips(ctx, s) {
    const chip = (x, w, align, draw) => {
      const left = align === 'right' ? x - w : x;
      K.rr(ctx, left, 58, w, 30, 15); ctx.fillStyle = 'rgba(20,30,70,.5)'; ctx.fill(); draw(left, w);
    };
    const prog = Math.min(QUOTA, s.spawned - s.items.filter(i => i.state === 'fall').length);
    chip(14, 112, 'left', (x, w) => K.text(ctx, `⭐ ${Math.max(0, prog)}/${QUOTA}`, x + w / 2, 74, { size: 20, weight: 700 }));
    if (s.combo >= 3) {
      const mult = 1 + Math.min(4, Math.floor(s.combo / 5));
      chip(K.W - 14, 186, 'right', (x, w) => K.text(ctx, `🔥 Racha ${s.combo} · ×${mult}`, x + w / 2, 74, { size: 20, color: '#ffe9a0', weight: 700 }));
    }
  }

  return K.start({
    id: 'teclado-rapido', title: 'Teclado rápido', typing: true,
    best: { key: 'tecladoRapidoHigh', nameKey: 'tecladoRapidoHighName' },
    init: () => ({
      items: [], flyers: [], level: 1, spawned: 0, spawnIn: 1.5, colorIdx: K.rint(0, 5), locked: null, nTry: 0,
      score: 0, lives: MAX_LIVES, combo: 0, bestCombo: 0, hits: 0, errors: 0, missed: 0, over: false, clock: 0,
      cheer: 0, sad: 0, wow: 0, catX: K.W / 2, banner: null, hint: '', hintT: 0
    }),
    onStart(s, g) { startLevel(s, g, true); },
    update(s, dt, g) {
      s.clock += dt;
      s.cheer = Math.max(0, s.cheer - dt); s.sad = Math.max(0, s.sad - dt); s.wow = Math.max(0, s.wow - dt);
      if (s.banner) s.banner.t += dt;
      s.hintT = Math.max(0, s.hintT - dt);
      const lv = s.level;
      // aparición de estrellas
      if (s.spawned < QUOTA && !s.over) {
        const alive = s.items.filter(i => i.state === 'fall').length;
        s.spawnIn -= dt;
        if (alive === 0 && s.spawnIn > 0.5) s.spawnIn = 0.5;
        if (s.spawnIn <= 0 && alive < MAXON[lv - 1]) s.spawnIn = spawn(s, g) ? INTERVAL(lv) * K.rnd(0.85, 1.15) : 0.25;
      }
      // movimiento
      for (const it of s.items.slice()) {
        it.age += dt; it.shake = Math.max(0, it.shake - dt); it.flash = Math.max(0, it.flash - dt);
        if (it.state === 'fall') {
          it.y += it.vy * dt;
          if (it.y + BOT >= GROUND) miss(s, g, it);
        } else if (it.age > (it.state === 'pop' ? 0.45 : 0.6)) s.items.splice(s.items.indexOf(it), 1);
        if (s.over) return;
      }
      s.flyers = s.flyers.filter(f => (f.t += dt) < 0.6);
      // la gata sigue la estrella en juego
      const focus = (s.locked && s.locked.state === 'fall') ? s.locked : ordered(s)[0];
      const tx = focus ? focus.x : K.W / 2;
      s.catX += (K.clamp(tx, 70, K.W - 70) - s.catX) * Math.min(1, dt * 4);
      if (s.spawned >= QUOTA && s.items.length === 0) levelDone(s, g);
    },
    onKey(e, s, g) {
      if (s.over) return;
      if (e.key === 'Backspace') { if (s.locked) { s.locked.typed = 0; s.locked = null; } return; }
      if (e.key.length !== 1) return;
      const k = norm(e.key);
      if (!/^[a-zñ]$/.test(k)) return;
      press(s, g, k);
    },
    render(ctx, s, g) {
      const vt = performance.now() / 1000;
      A.bg(ctx, 'night', vt);
      // estrellas: primero estela y cuerpo, luego rótulos (así los rótulos nunca quedan tapados)
      const list = s.items.slice().sort((a, b) => a.y - b.y);
      drawGround(ctx, s, vt);
      list.forEach(it => drawStar(ctx, it, s, vt));
      list.forEach(it => drawPill(ctx, it, s));
      // estrellitas que vuelan hacia la gata
      s.flyers.forEach(f => {
        if (f.t < 0) return;
        const k = f.t / 0.6, e = k * k;
        K.star(ctx, f.x + (s.catX - f.x) * e, f.y + (GROUND + 10 - f.y) * e, 9 * (1 - 0.4 * k), '#ffd23f', '#c98a00');
      });
      const near = s.items.some(i => i.state === 'fall' && i.y + BOT > GROUND - 85);
      const m = s.sad > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : s.wow > 0 ? 'wow' : near ? 'wow' : 'happy';
      A.mascot(ctx, 'gato', s.catX, 444, 32, { mood: m, t: vt, wave: s.cheer > 0, look: 0 });
      drawChips(ctx, s);
      if (s.hintT > 0) K.text(ctx, '👆 ' + s.hint, K.W / 2, 72, { size: 20, color: '#fff', stroke: 'rgba(20,30,70,.85)', strokeW: 5, weight: 700, alpha: Math.min(1, s.hintT) });
      drawBanner(ctx, s);
      g.ui.hud({ score: s.score, level: `Nivel ${s.level} de ${LEVELS}`, lives: s.lives, maxLives: MAX_LIVES, best: g.bestValue || undefined });
    }
  });
};
