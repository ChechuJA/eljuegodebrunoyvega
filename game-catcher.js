// Motor compartido de «Nuestras aventuras» (se carga tras game-kit.js, game-art.js y game-data.js).
//
//  GameKit.catcher.start(skin)  → motor «cesta»: un recipiente móvil recoge objetos que caen.
//  GameKit.adv                  → utilidades de dibujo y física para los juegos de aventuras
//                                 (capas de fondo en caché, niño que corre, bocadillos, concha, héroe con salto).
//
// Skin del motor «cesta» (todo opcional salvo id, title, best, items, drawBackground y drawPlayer):
//   id, title, best { key, nameKey? }, scoreLabel, hint (pista corta al empezar)
//   duration (s, 0 = sin límite), lives, levelEvery (aciertos por nivel), thresholds [★1, ★2, ★3]
//   catcher { w (boca de la cesta), y (borde donde se atrapa), speed, spawnY, groundY }
//   items [{ id, kind:'good'|'bad'|'power', r, weight, minLevel, speed, paths, spin, points,
//            hit:{ life, points, msg }, power:'wide'|'magnet'|'slow'|'heart', burst:[colores],
//            draw(ctx, x, y, r, t, o) }]
//   messages { good:[…], combo:n=>texto, level:n=>texto, power:{ wide, magnet, slow, heart } }
//   drawBackground(ctx, t, s), drawForeground(ctx, t, s), drawPlayer(ctx, p, t, s)
//   finish(s, stars, sinVidas) → { title, subtitle, … }
(function () {
  'use strict';
  const K = window.GameKit;
  if (!K || !K.art) { console.error('game-catcher.js necesita game-kit.js y game-art.js'); return; }
  const { W, H, TAU, clamp, lerp, rnd, pick, easeOutBack, text, rr, shade } = K;
  const A = K.art;

  // ---------- utilidades de dibujo compartidas ----------
  // Capa de fondo en caché (lienzo fuera de pantalla a doble resolución).
  function layer(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * K.SCALE); c.height = Math.round(h * K.SCALE);
    const x = c.getContext('2d'); x.scale(K.SCALE, K.SCALE);
    draw(x, w, h);
    return { c, w, h };
  }
  // Dibuja la capa repetida en horizontal, desplazada `scroll` píxeles hacia la izquierda.
  function tile(ctx, L, scroll, y = 0) {
    const off = -Math.floor(((scroll % L.w) + L.w) % L.w);
    for (let x = off; x < W; x += L.w) ctx.drawImage(L.c, x, y, L.w, L.h);
  }

  function bubble(ctx, str, x, y, o = {}) {
    const size = o.size || 20;
    ctx.save(); ctx.font = `700 ${size}px ${K.FONT}`;
    const w = Math.max(o.minW || 0, ctx.measureText(str).width + 28), h = size + 18;
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(15,25,60,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    rr(ctx, x - w / 2, y - h, w, h, 16); ctx.fillStyle = o.fill || '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.beginPath(); ctx.moveTo(x - 9, y - 2); ctx.lineTo(x + 9, y - 2); ctx.lineTo(x + (o.tail || 0), y + 12); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = o.stroke || '#2b3a67'; rr(ctx, x - w / 2, y - h, w, h, 16); ctx.stroke();
    ctx.restore();
    text(ctx, str, x, y - h / 2 + 1, { size, color: o.color || '#2b3a67', weight: 700 });
  }

  // Concha de vieira (símbolo de los peregrinos). (x, y) = centro; r = tamaño.
  function shell(ctx, x, y, r, fill = '#ffd23f', line = '#b07d00') {
    ctx.save(); ctx.translate(x, y + r * 0.15);
    const bx = 0, by = r * 0.7, R = r * 1.55, n = 7, from = -72 * Math.PI / 180, step = (144 * Math.PI / 180) / n;
    const g = ctx.createRadialGradient(0, by - R * 0.5, r * 0.1, 0, by - R * 0.4, R * 1.1);
    g.addColorStop(0, shade(fill, 0.45)); g.addColorStop(1, fill);
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (let i = 0; i < n; i++) {
      const a0 = from + i * step, a1 = a0 + step, am = (a0 + a1) / 2;
      ctx.quadraticCurveTo(bx + Math.sin(am) * R * 1.12, by - Math.cos(am) * R * 1.12, bx + Math.sin(a1) * R, by - Math.cos(a1) * R);
    }
    ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.strokeStyle = line; ctx.stroke();
    ctx.lineWidth = Math.max(1, r * 0.07);
    for (let i = 0; i <= n; i++) { const a = from + i * step; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.sin(a) * R * 0.96, by - Math.cos(a) * R * 0.96); ctx.stroke(); }
    ctx.fillStyle = line; rr(ctx, -r * 0.38, by - r * 0.12, r * 0.76, r * 0.32, r * 0.12); ctx.fill();
    ctx.restore();
  }

  // Niño o niña de perfil que corre mirando a la derecha. (x, y) = centro de los pies.
  // o: { t, pose:'run'|'jump'|'duck'|'happy', mood, s (escala), cadence, pack (color o false), shell }
  function walker(ctx, who, x, y, o = {}) {
    const s = o.s || 1, t = o.t || 0, pose = o.pose || 'run', vega = who === 'vega';
    const shirt = vega ? '#ff7eb6' : '#4a90e2', pants = vega ? '#8e5bd6' : '#2f5ea8', skin = '#ffd3ad', shoe = '#6b3f2a';
    const air = pose === 'jump', duck = pose === 'duck', idle = pose === 'happy';
    const ph = t * (o.cadence || 10);
    const hipY = duck ? -15 : -26, shY = duck ? -34 : -48, headY = duck ? -50 : -68;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const limb = (a, b, c, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); };
    const leg = k => {
      let fx, fy;
      if (air) { fx = k ? -13 : 11; fy = k ? -16 : -9; }
      else if (duck) { fx = k ? -3 : 4; fy = 0; }
      else if (idle) { fx = k ? -5 : 5; fy = 0; }
      else { const st = Math.sin(ph + k * Math.PI); fx = st * 15; fy = -Math.max(0, Math.cos(ph + k * Math.PI)) * 8; }
      const kx = duck ? (k ? 8 : 14) : fx / 2 + 5, ky = duck ? -7 : (hipY + fy) / 2 - 2;
      limb([0, hipY], [kx, ky], [fx, fy], 8, vega ? skin : pants);
      if (vega) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo((kx + fx) / 2, (ky + fy) / 2); ctx.lineTo(fx, fy); ctx.stroke(); }
      ctx.fillStyle = shoe; ctx.beginPath(); ctx.ellipse(fx + 2, fy, 7, 4.5, 0, 0, TAU); ctx.fill();
    };
    const arm = k => {
      const sx = 2, sy = shY + 5; let hx, hy;
      if (air) { hx = k ? -9 : 15; hy = k ? -64 : -66; }
      else if (duck) { hx = k ? 12 : 20; hy = -26; }
      else if (idle) { hx = k ? -8 : 12 + Math.sin(t * 8) * 3; hy = k ? -26 : -62 + Math.sin(t * 8) * 4; }
      else { const st = Math.sin(ph + (k ? 0 : Math.PI)); hx = 3 + st * 12; hy = -30 - Math.max(0, -st) * 4; }
      limb([sx, sy], [(sx + hx) / 2 + 3, (sy + hy) / 2 + 3], [hx, hy], 6.5, skin);
      ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx, hy, 4.2, 0, TAU); ctx.fill();
    };
    leg(1); arm(1);
    const pk = o.pack === undefined ? '#f59f00' : o.pack;
    if (pk) {
      ctx.fillStyle = shade(pk, -0.18); rr(ctx, -27, shY - 2, 20, 30, 8); ctx.fill();
      ctx.fillStyle = pk; rr(ctx, -29, shY - 5, 20, 27, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(ctx, -26, shY - 1, 6, 12, 3); ctx.fill();
      ctx.strokeStyle = shade(pk, -0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-28, shY + 8); ctx.lineTo(-10, shY + 8); ctx.stroke();
      if (o.shell) shell(ctx, -19, shY + 15, 6);
    }
    const tg = ctx.createLinearGradient(0, shY, 0, shY + 28); tg.addColorStop(0, shade(shirt, 0.18)); tg.addColorStop(1, shirt);
    ctx.fillStyle = tg; rr(ctx, -13, shY, 26, duck ? 22 : 28, 10); ctx.fill();
    if (vega) { ctx.fillStyle = '#ffb3d6'; ctx.beginPath(); ctx.moveTo(-13, hipY - 5); ctx.lineTo(-19, hipY + 9); ctx.lineTo(19, hipY + 9); ctx.lineTo(13, hipY - 5); ctx.closePath(); ctx.fill(); }
    else { ctx.fillStyle = pants; rr(ctx, -13, hipY - 6, 26, 12, 5); ctx.fill(); }
    leg(0); arm(0);
    A.mascot(ctx, who, 2, headY, 23, { mood: o.mood || 'happy', t, look: 0.9, body: false });
    ctx.restore();
  }

  // Héroe de los juegos de carrera: salto de altura fija, agacharse y suelo.
  function hero(groundY, o = {}) {
    const h = { y: groundY, vy: 0, ground: groundY, ducking: false, air: 0, jumpBuf: 0, grav: o.gravity || 2100, jumpV: o.jump || 740, duckT: 0, justJumped: false, justLanded: false };
    h.jump = () => { h.jumpBuf = 0.14; };
    h.duck = (on, hold) => { h.ducking = on; h.duckT = on && hold ? hold : 0; };
    h.onGround = () => h.y >= h.ground - 0.5;
    h.update = dt => {
      if (h.duckT > 0) { h.duckT -= dt; if (h.duckT <= 0) h.ducking = false; }
      if (h.jumpBuf > 0) {
        h.jumpBuf -= dt;
        if (h.onGround()) { h.vy = -h.jumpV; h.ducking = false; h.duckT = 0; h.jumpBuf = 0; h.justJumped = true; }
      }
      if (!h.onGround() || h.vy < 0) { h.vy += h.grav * dt; h.y += h.vy * dt; h.air += dt; }
      if (h.y >= h.ground) { const landed = h.air > 0.05; h.y = h.ground; h.vy = 0; h.air = 0; if (landed) h.justLanded = true; }
    };
    return h;
  }

  // ---------- postales de las aventuras ----------
  function trip(place) {
    const location = place.nombre + ' · ' + place.provincia;
    const population = place.habitantes + ' HABITANTES EN 2025';
    let deck = [], fact, joke, answers = [];

    function show(g, title, message, { action = 'V · VERDADERO / F · FALSO', onContinue, onAnswer }) {
      g.showCard({
        label: `${location}. ${population}. ${title} ${message} ${action}`,
        onKey(e) {
          if (onAnswer) {
            if (e.code === 'KeyV' || e.code === 'KeyF') onAnswer(e.code === 'KeyV');
          } else if (e.code === 'Space' || e.code === 'Enter') onContinue();
        },
        render(ctx) {
          ctx.fillStyle = 'rgba(20,30,70,.52)'; ctx.fillRect(0, 0, W, H);
          K.panel(ctx, 52, 42, 696, 416, { fill: '#fffcf1', stroke: '#ffd45c', radius: 32 });
          A.mascot(ctx, 'vega', 119, 100, 32, { mood: 'happy', body: false, look: 1 });
          A.mascot(ctx, 'bruno', 681, 100, 32, { mood: 'happy', body: false, look: -1 });
          text(ctx, location, 400, 85, { size: 27, color: '#2b3a67', weight: 700 });
          text(ctx, population, 400, 119, { size: 21, color: '#49577b' });
          text(ctx, title, 400, 179, { size: 32, color: '#6434ad', weight: 700 });
          const style = { size: 28, color: '#21305b', weight: 600 };
          const lines = K.wrap(ctx, message, 612, style);
          lines.forEach((line, i) => text(ctx, line, 400, 272 + (i - (lines.length - 1) / 2) * 36, style));
          if (onAnswer) {
            g.ui.button('true', 104, 363, 286, 64, 'V · VERDADERO', { color: '#087754', size: 25, onClick: () => onAnswer(true) });
            g.ui.button('false', 410, 363, 286, 64, 'F · FALSO', { color: '#9c3974', size: 25, onClick: () => onAnswer(false) });
          } else {
            g.ui.button('continue', 144, 363, 512, 64, action, { color: '#334ebc', size: 24, onClick: onContinue });
          }
        }
      });
    }

    function read(g) {
      if (!deck.length) {
        deck = K.shuffle(place.pistas);
        if (deck[deck.length - 1][0] === fact) deck.unshift(deck.pop());
      }
      [fact, joke] = deck.pop();
      show(g, '¿SABÍAS QUE…?', fact, { action: 'ESPACIO · SEGUIR', onContinue: () => g.showCard(null) });
    }

    function quiz(g, { last = false, onCorrect, onContinue } = {}) {
      if (!answers.length) answers = K.shuffle([true, false]);
      const truth = answers.pop();
      function answerQuestion(answer) {
        const ok = answer === truth;
        if (ok && onCorrect) onCorrect();
        g.sound.play(ok ? 'great' : 'tick');
        const title = (ok ? '¡MUY BIEN! ' : '¡CASI! ') + (truth ? 'ES VERDADERO.' : 'ES FALSO.');
        show(g, title, fact, {
          action: last ? 'ESPACIO · CONTINUAR' : 'ESPACIO · OTRA PISTA',
          onContinue() {
            g.showCard(null);
            if (onContinue) onContinue();
            if (!last) read(g);
          }
        });
      }
      show(g, '¿VERDADERO O FALSO?', truth ? fact : joke, { onAnswer: answerQuestion });
    }
    return { read, quiz };
  }

  // ---------- motor «cesta» ----------
  const POWER_SECONDS = 7;
  const POWER_DEFAULT = { wide: '¡Cesta grande!', magnet: '¡Imán!', slow: '¡Cámara lenta!', heart: '¡Un corazón más!' };

  function start(skin) {
    const cat = Object.assign({ w: 120, y: 372, speed: 560, spawnY: 84, groundY: 470 }, skin.catcher);
    const items = skin.items;
    const msg = skin.messages || {};
    const levelEvery = skin.levelEvery || 8;
    const maxLives = skin.lives || 3;

    function pickItem(s) {
      const badNow = s.items.filter(i => i.def.kind === 'bad').length;
      const allowBad = badNow < (s.level < 3 ? 1 : s.level < 6 ? 2 : 3);
      const hasPower = s.items.some(i => i.def.kind === 'power') || s.powerCool > 0;
      const choices = items.filter(d => (d.minLevel || 1) <= s.level && (d.kind !== 'bad' || allowBad) && (d.kind !== 'power' || !hasPower));
      let total = 0; choices.forEach(d => { total += d.weight || 1; });
      let r = Math.random() * total;
      for (const d of choices) { r -= d.weight || 1; if (r <= 0) return d; }
      return choices[0] || items[0];
    }

    function spawn(s) {
      const def = pickItem(s);
      const allowed = def.paths || ['straight', 'sway', 'diag', 'zig'].slice(0, s.level < 2 ? 1 : s.level < 3 ? 2 : s.level < 5 ? 3 : 4);
      const path = pick(allowed);
      const x = rnd(50, W - 50);
      s.items.push({ def, x, y: cat.spawnY, vx: path === 'diag' ? (Math.random() < 0.5 ? -1 : 1) * rnd(40, 75) : 0,
        path, phase: rnd(TAU), age: 0, rot: rnd(-0.4, 0.4), zig: rnd(0.3, 0.6), dir: Math.random() < 0.5 ? -1 : 1 });
    }

    function setMood(s, mood, secs) { s.mood = mood; s.moodT = secs; }
    function addScore(s, n) { s.score = Math.max(0, s.score + n); }

    function levelUp(g, s) {
      s.level = Math.min(9, s.level + 1);
      s.banner = { str: msg.level ? msg.level(s.level) : '¡Nivel ' + s.level + '!', age: 0 };
      g.sound.play('great'); g.fx.confetti({ count: 40 });
    }

    function catchItem(g, s, it) {
      const d = it.def, py = cat.y;
      s.items.splice(s.items.indexOf(it), 1);
      s.pulse = 1;
      if (d.kind === 'good') {
        s.goodCaught++; s.combo++; s.comboT = 4; s.bestCombo = Math.max(s.bestCombo, s.combo);
        const mult = Math.min(3, 1 + Math.floor(s.combo / 8));
        const gain = (d.points || 1) * mult;
        addScore(s, gain);
        g.fx.burst(it.x, py - 6, { colors: d.burst || ['#ffd23f', '#fff'], count: 12, speed: 80, life: 0.7 });
        g.fx.float(it.x, py - 30, '+' + gain + (mult > 1 ? ' ×' + mult : ''), mult > 1 ? '#ffe066' : '#fff', mult > 1 ? 34 : 30);
        g.sound.play(s.combo % 5 === 0 ? 'great' : 'good');
        setMood(s, 'cheer', 0.55);
        if (s.combo % 5 === 0) {
          g.fx.float(W / 2, 190, msg.combo ? msg.combo(s.combo) : '¡Racha de ' + s.combo + '!', '#ffe066', 38);
          g.fx.confetti({ count: 24 });
        } else if (msg.good && Math.random() < 0.12) g.fx.float(s.x, py - 70, pick(msg.good), '#fff', 24);
        if (s.goodCaught % levelEvery === 0) levelUp(g, s);
      } else if (d.kind === 'bad') {
        const h = d.hit || {};
        s.combo = 0; s.bad++;
        if (h.points) addScore(s, h.points);
        if (h.life) s.lives = Math.max(0, s.lives - h.life);
        g.fx.burst(it.x, py - 6, { colors: d.burst || ['#9a9a9a', '#fff'], count: 10, speed: 70, life: 0.6, gravity: 500 });
        g.fx.shake(h.life ? 7 : 4, 0.3);
        g.fx.float(W / 2, 190, h.msg || '¡Ay!', '#ffb4a8', 34);
        if (h.points) g.fx.float(it.x, py - 30, String(h.points), '#ffb4a8', 30);
        g.sound.play('bad');
        setMood(s, 'sad', 0.9);
      } else {
        g.sound.play('pop'); setMood(s, 'wow', 0.8);
        g.fx.burst(it.x, py - 10, { colors: ['#fff', '#ffe066', '#7bd88f'], count: 18, speed: 120, shape: 's' });
        if (d.power === 'heart') s.lives = Math.min(maxLives, s.lives + 1);
        else s.power[d.power] = POWER_SECONDS;
        s.powerCool = 6;
        g.fx.float(W / 2, 190, (msg.power && msg.power[d.power]) || POWER_DEFAULT[d.power], '#ffe066', 36);
      }
    }

    function stars(s) {
      const th = skin.thresholds || [20, 40, 60];
      return s.score >= th[2] ? 3 : s.score >= th[1] ? 2 : s.score >= th[0] ? 1 : 0;
    }
    function end(g, s, outOfLives) {
      const st = stars(s);
      const custom = skin.finish ? skin.finish(s, st, outOfLives) : {};
      g.finish(Object.assign({
        title: st >= 2 ? '¡Qué bien!' : st === 1 ? '¡Buen trabajo!' : '¡Casi!',
        subtitle: st === 0 ? 'Inténtalo otra vez, ¡seguro que ahora te sale mejor!' : '¡Lo has hecho genial!',
        stars: st, score: s.score, scoreLabel: skin.scoreLabel || 'Puntos',
        stats: [['Mejor racha', s.bestCombo]], win: st > 0
      }, custom));
    }

    return K.start({
      id: skin.id, title: skin.title, best: skin.best,
      init: () => ({
        x: W / 2, vx: 0, tx: null, lean: 0, widthK: 1, items: [], spawnIn: 0.5, powerCool: 3,
        score: 0, lives: maxLives, level: 1, goodCaught: 0, combo: 0, comboT: 0, bestCombo: 0, bad: 0,
        left: skin.duration || 0, power: { wide: 0, magnet: 0, slow: 0 }, mood: 'happy', moodT: 0, pulse: 0,
        banner: null, hintT: 7, trip: skin.place && trip(skin.place)
      }),
      onStart(s, g) { if (s.trip) s.trip.read(g); },
      update(s, dt, g) {
        const previousLevel = s.level;
        const L = g.isDown('ArrowLeft') || g.isDown('KeyA'), R = g.isDown('ArrowRight') || g.isDown('KeyD');
        if (L || R) { s.tx = null; s.vx = lerp(s.vx, ((R ? 1 : 0) - (L ? 1 : 0)) * cat.speed, 1 - Math.exp(-16 * dt)); }
        else if (s.tx !== null) {
          const dx = s.tx - s.x;
          if (Math.abs(dx) < 3) { s.tx = null; s.vx = 0; } else s.vx = lerp(s.vx, clamp(dx * 9, -cat.speed * 1.5, cat.speed * 1.5), 1 - Math.exp(-18 * dt));
        } else s.vx = lerp(s.vx, 0, 1 - Math.exp(-16 * dt));
        s.x = clamp(s.x + s.vx * dt, 56, W - 56);
        s.lean = lerp(s.lean, clamp(s.vx / cat.speed, -1, 1), 1 - Math.exp(-12 * dt));

        for (const k in s.power) s.power[k] = Math.max(0, s.power[k] - dt);
        s.widthK = lerp(s.widthK, s.power.wide > 0 ? 1.55 : 1, 1 - Math.exp(-10 * dt));
        s.powerCool = Math.max(0, s.powerCool - dt);
        s.pulse = Math.max(0, s.pulse - dt * 4);
        s.moodT -= dt; if (s.moodT <= 0) s.mood = 'happy';
        s.comboT -= dt; if (s.comboT <= 0 && s.combo > 0) s.combo = 0;
        s.hintT = Math.max(0, s.hintT - dt);
        if (s.banner) { s.banner.age += dt; if (s.banner.age > 1.6) s.banner = null; }

        s.spawnIn -= dt;
        if (s.spawnIn <= 0 && s.items.length < Math.min(8, 3 + s.level)) { spawn(s); s.spawnIn = Math.max(0.42, 1.2 - s.level * 0.085) * rnd(0.8, 1.2); }

        const slow = s.power.slow > 0 ? 0.5 : 1;
        const fall = Math.min(240, 100 + s.level * 15) * slow;
        const mouthHalf = cat.w * s.widthK / 2;
        for (let i = s.items.length - 1; i >= 0; i--) {
          const it = s.items[i], d = it.def;
          it.age += dt;
          it.y += fall * (d.speed || 1) * dt;
          if (it.path === 'sway') it.x += Math.cos(it.age * 2.2 + it.phase) * 80 * slow * dt;
          else if (it.path === 'diag') { it.x += it.vx * slow * dt; if (it.x < 40 || it.x > W - 40) it.vx = -it.vx; }
          else if (it.path === 'zig') { it.zig -= dt; if (it.zig <= 0) { it.dir = -it.dir; it.zig = rnd(0.35, 0.65); } it.x += it.dir * 120 * slow * dt; }
          if (d.kind === 'good' && s.power.magnet > 0 && it.y > 130 && Math.abs(s.x - it.x) < 260) it.x += clamp(s.x - it.x, -1, 1) * 150 * dt;
          it.x = clamp(it.x, 30, W - 30);
          it.rot += (d.spin || 0) * dt;
          if (it.y > cat.y - 16 && it.y < cat.y + 26 && Math.abs(it.x - s.x) < mouthHalf + d.r * 0.25) { catchItem(g, s, it); continue; }
          if (it.y > cat.groundY) {
            if (d.kind === 'good') g.fx.burst(it.x, cat.groundY, { colors: d.burst || ['#c9a063'], count: 6, speed: 40, life: 0.45, gravity: 300, size: 5 });
            s.items.splice(i, 1);
          }
        }

        if (skin.duration) s.left -= dt;
        if (s.lives <= 0 || (skin.duration && s.left <= 0)) {
          const finish = () => end(g, s, s.lives <= 0);
          if (s.trip) s.trip.quiz(g, { last: true, onContinue: finish });
          else finish();
        } else if (s.trip && s.level !== previousLevel) s.trip.quiz(g);
      },
      render(ctx, s, g) {
        skin.drawBackground(ctx, g.t, s);
        for (const it of s.items) {
          const d = it.def, pop = easeOutBack(clamp(it.age / 0.35, 0, 1));
          ctx.save(); ctx.translate(it.x, it.y); ctx.scale(pop, pop);
          if (d.kind === 'power') {
            const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, d.r * 1.9); gl.addColorStop(0, 'rgba(255,255,255,.85)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, d.r * 1.9, 0, TAU); ctx.fill();
          }
          d.draw(ctx, 0, 0, d.r, g.t + it.phase, { rot: it.rot, age: it.age });
          ctx.restore();
        }
        skin.drawPlayer(ctx, { x: s.x, y: cat.y, w: cat.w * s.widthK, widthK: s.widthK, mood: s.mood, pulse: s.pulse, lean: s.lean, score: s.score, vx: s.vx }, g.t, s);
        if (skin.drawForeground) skin.drawForeground(ctx, g.t, s);
        g.ui.hud({ score: s.score, level: 'Nivel ' + s.level, time: skin.duration ? Math.max(0, s.left) : undefined, lives: s.lives, maxLives, best: g.bestValue || undefined });
        let px = 16;
        for (const d of items) {
          if (d.kind !== 'power' || !s.power[d.power]) continue;
          const k = s.power[d.power] / POWER_SECONDS;
          K.panel(ctx, px, 62, 92, 34, { fill: 'rgba(20,30,70,.6)', stroke: null, radius: 17, shadow: false });
          ctx.save(); ctx.translate(px + 20, 79); ctx.scale(0.62, 0.62); d.draw(ctx, 0, 0, d.r, g.t, { rot: 0, age: 1 }); ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(ctx, px + 40, 73, 44, 12, 6); ctx.fill();
          ctx.fillStyle = k < 0.25 ? '#ffb4a8' : '#7bd88f'; rr(ctx, px + 40, 73, Math.max(6, 44 * k), 12, 6); ctx.fill();
          px += 100;
        }
        if (s.hintT > 0 && skin.hint) {
          ctx.save(); ctx.globalAlpha = Math.min(1, s.hintT / 1.2);
          K.panel(ctx, W / 2 - 230, 128, 460, 44, { fill: 'rgba(20,30,70,.62)', stroke: null, radius: 22, shadow: false });
          text(ctx, skin.hint, W / 2, 151, { size: 21, color: '#fff', weight: 600 });
          ctx.restore();
        }
        if (s.banner) {
          const k = s.banner.age / 1.6, sc = 0.6 + 0.4 * easeOutBack(clamp(k * 3, 0, 1));
          ctx.save(); ctx.globalAlpha = 1 - clamp((k - 0.75) / 0.25, 0, 1); ctx.translate(W / 2, 200); ctx.scale(sc, sc);
          text(ctx, s.banner.str, 0, 0, { size: 56, color: '#ffe066', stroke: '#9a3412', strokeW: 9, weight: 700, shadow: true });
          ctx.restore();
        }
      },
      onPointer(type, x, y, s, g) {
        if (type === 'down' || (type === 'move' && g.pointer.down)) s.tx = clamp(x, 56, W - 56);
      }
    });
  }

  K.catcher = { start };
  K.adv = { layer, tile, bubble, shell, walker, hero, trip };
  void H;
})();
