// Adivina la sombra · reto de observación para 4–7 años. Una silueta misteriosa y varias opciones.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const TOTAL = 12, MAX_LIVES = 5, SIL = 168, BOX = Math.round(SIL * 1.35);
  const CARD = { w: 130, h: 112, gap: 20, y: 362 };
  const STAGE = { x: 230, y: 108, w: 340, h: 230, cx: 400, cy: 216 };
  const CARD_COLORS = ['#74c0fc', '#ff8787', '#69db7c', '#ffd43b'];
  const V = '\uFE0F';
  const THEMES = [
    { icon: '🐾', bg: 'forest', q: '¿De quién es esta sombra?', items: [['🐘', 'un elefante'], ['🦒', 'una jirafa'], ['🐢', 'una tortuga'], ['🦋', 'una mariposa'], ['🐟', 'un pez'], ['🐧', 'un pingüino'], ['🦆', 'un pato'], ['🐌', 'un caracol'], ['🦉', 'un búho'], ['🐎', 'un caballo'], ['🐬', 'un delfín'], ['🦀', 'un cangrejo'], ['🐙', 'un pulpo'], ['🐝', 'una abeja'], ['🐇', 'un conejo'], ['🐿' + V, 'una ardilla'], ['🦔', 'un erizo'], ['🐓', 'un gallo'], ['🐳', 'una ballena'], ['🐄', 'una vaca'], ['🦓', 'una cebra'], ['🦜', 'un loro'], ['🦘', 'un canguro'], ['🐫', 'un camello']] },
    { icon: '🍎', bg: 'candy', q: '¿Qué fruta o verdura es?', items: [['🍌', 'un plátano'], ['🍐', 'una pera'], ['🍍', 'una piña'], ['🍒', 'unas cerezas'], ['🍉', 'una sandía'], ['🍇', 'unas uvas'], ['🍓', 'una fresa'], ['🍎', 'una manzana'], ['🍋', 'un limón'], ['🥕', 'una zanahoria'], ['🍆', 'una berenjena'], ['🥦', 'un brócoli'], ['🌽', 'una mazorca']] },
    { icon: '🚗', bg: 'city', q: '¿Qué vehículo es?', items: [['🚗', 'un coche'], ['🚌', 'un autobús'], ['🚲', 'una bici'], ['🚂', 'un tren'], ['✈' + V, 'un avión'], ['🚀', 'un cohete'], ['🚁', 'un helicóptero'], ['🚢', 'un barco'], ['🚜', 'un tractor'], ['🛵', 'una moto'], ['⛵', 'un velero'], ['🛴', 'un patinete']] },
    { icon: '✏' + V, bg: 'paper', q: '¿Qué cosa del cole es?', items: [['✏' + V, 'un lápiz'], ['🎒', 'una mochila'], ['✂' + V, 'unas tijeras'], ['📏', 'una regla'], ['📚', 'unos libros'], ['📎', 'un clip'], ['🎨', 'una paleta'], ['🖍' + V, 'una cera'], ['📐', 'una escuadra'], ['🔔', 'una campana'], ['🧮', 'un ábaco'], ['🖌' + V, 'un pincel'], ['🔬', 'un microscopio']] }
  ];
  const sprites = new Map();

  function sprite(ch) {
    let e = sprites.get(ch);
    if (e) return e;
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = BOX * 2; return c; };
    const col = mk(), sil = mk();
    const cx = col.getContext('2d'); cx.scale(2, 2);
    A.emoji(cx, ch, BOX / 2, BOX / 2, SIL, { shadow: false });
    const sx = sil.getContext('2d');
    sx.drawImage(col, 0, 0);
    sx.globalCompositeOperation = 'source-in';
    sx.fillStyle = '#1f2a5c'; sx.fillRect(0, 0, BOX * 2, BOX * 2);
    e = { col, sil };
    sprites.set(ch, e);
    return e;
  }

  function textW(ctx, str, size) {
    ctx.save(); ctx.font = `700 ${size}px ${K.FONT}`;
    const w = ctx.measureText(str).width; ctx.restore();
    return w;
  }

  function themeOrder() {
    const order = [];
    while (order.length < TOTAL) {
      let cycle = K.shuffle([0, 1, 2, 3]);
      if (order.length && cycle[0] === order[order.length - 1]) cycle.push(cycle.shift());
      order.push(...cycle);
    }
    return order.slice(0, TOTAL);
  }

  function loadRound(s, g) {
    const th = THEMES[s.order[s.round]];
    const pool = th.items.filter(it => !s.used.has(it[0]));
    const target = K.pick(pool.length >= 4 ? pool : th.items);
    s.used.add(target[0]);
    const count = s.round < 5 ? 3 : 4;
    const others = K.shuffle(th.items.filter(it => it[0] !== target[0])).slice(0, count - 1);
    s.theme = th; s.target = target;
    s.options = K.shuffle([target, ...others]);
    s.wrong = new Set(); s.focus = -1; s.phase = 'enter'; s.pt = 0; s.reveal = 0; s.msg = null;
    s.mood = 'happy'; s.moodT = 0;
    sprite(target[0]);
    g.say(th.q);
  }

  function cardX(s, i) {
    const n = s.options.length, total = n * CARD.w + (n - 1) * CARD.gap;
    return (K.W - total) / 2 + i * (CARD.w + CARD.gap);
  }

  function choose(g, s, i) {
    if (g.state !== 'playing' || s.phase !== 'ask' || s.pt < 0.3 || i < 0 || i >= s.options.length || s.wrong.has(i)) return;
    const opt = s.options[i];
    if (opt[0] === s.target[0]) {
      s.solved++; s.phase = 'reveal'; s.pt = 0; s.chosen = i;
      s.msg = { text: `¡${/^unas|^unos/.test(s.target[1]) ? 'Son' : 'Es'} ${s.target[1]}!`, good: true };
      s.mood = 'cheer'; s.moodT = 3;
      g.sound.play('great');
      g.fx.burst(STAGE.cx, STAGE.cy, { count: 30, speed: 150, life: 1.1, size: 10, shape: 's', colors: ['#ffd43b', '#ff8787', '#74c0fc', '#8ce99a', '#fff'] });
      g.fx.confetti({ count: 30 });
      return;
    }
    s.wrong.add(i); s.lives--; s.mistakes++;
    s.mood = 'wow'; s.moodT = 1.1;
    g.sound.play('bad'); g.fx.shake(3, 0.2);
    if (s.lives <= 0) {
      s.phase = 'reveal'; s.pt = 0; s.chosen = -1; s.lost = true;
      s.msg = { text: `¡Era ${s.target[1]}!`, good: false };
      s.mood = 'sad'; s.moodT = 3;
    } else s.msg = { text: '¡Casi! Prueba otra vez', good: false, hold: 1.8, age: 0 };
  }

  function update(s, dt, g) {
    s.pt += dt; s.moodT = Math.max(0, s.moodT - dt);
    if (s.msg && s.msg.hold) { s.msg.age += dt; if (s.msg.age > s.msg.hold) s.msg = null; }
    if (s.phase === 'enter' && s.pt >= 0.5) { s.phase = 'ask'; s.pt = 0.3; }
    else if (s.phase === 'reveal') {
      s.reveal = Math.min(1, s.pt / 0.8);
      if (s.pt > (s.lost ? 2 : 2.1)) {
        if (s.lost) { s.phase = 'done'; g.finish({ win: false, title: '¡Buen intento!', subtitle: '¡Has descubierto muchas sombras!', stars: s.solved >= 6 ? 1 : 0, score: s.solved, scoreLabel: 'Aciertos', stats: [['Sombras', `${s.solved}/${TOTAL}`]] }); }
        else if (s.round + 1 >= TOTAL) { s.phase = 'done'; g.finish({ title: '¡Detective de sombras!', subtitle: '¡Las has descubierto todas!', stars: s.mistakes <= 2 ? 3 : s.mistakes <= 5 ? 2 : 1, score: s.solved, scoreLabel: 'Aciertos', stats: [['Sombras', `${s.solved}/${TOTAL}`], ['Fallos', s.mistakes]] }); }
        else { s.round++; loadRound(s, g); }
      }
    }
  }

  function drawStage(ctx, s, g) {
    K.panel(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, { radius: 30, fill: 'rgba(255,255,255,.84)' });
    ctx.save();
    K.rr(ctx, STAGE.x, STAGE.y, STAGE.w, STAGE.h, 30); ctx.clip();
    const spot = ctx.createRadialGradient(STAGE.cx, STAGE.cy, 10, STAGE.cx, STAGE.cy, 190);
    spot.addColorStop(0, 'rgba(255,240,170,.95)'); spot.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = spot; ctx.fillRect(STAGE.x, STAGE.y, STAGE.w, STAGE.h);
    const t = g.t, rv = s.phase === 'reveal' ? K.easeOutCubic(s.reveal) : 0;
    if (rv > 0) {
      ctx.save(); ctx.translate(STAGE.cx, STAGE.cy); ctx.rotate(t * 0.5);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(K.TAU / 12); ctx.fillStyle = `rgba(255,212,59,${0.3 * rv})`;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(260, -26); ctx.lineTo(260, 26); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    const e = sprite(s.target[0]);
    const appear = s.phase === 'enter' ? K.easeOutBack(K.clamp(s.pt / 0.5, 0, 1)) : 1;
    const bob = Math.sin(t * 2) * 5, sc = appear * (s.phase === 'reveal' ? 1 + Math.sin(K.clamp(s.reveal, 0, 1) * Math.PI) * 0.12 : 1);
    const y = STAGE.cy - 8 + (s.phase === 'reveal' ? 0 : bob), size = BOX * sc;
    if (rv < 1) ctx.drawImage(e.sil, STAGE.cx - size / 2, y - size / 2, size, size);
    if (rv > 0) {
      ctx.save(); ctx.beginPath(); ctx.arc(STAGE.cx, y, 20 + rv * BOX * 0.75, 0, K.TAU); ctx.clip();
      ctx.drawImage(e.col, STAGE.cx - size / 2, y - size / 2, size, size);
      ctx.restore();
    }
    if (s.phase === 'ask' || s.phase === 'enter') {
      for (let i = 0; i < 3; i++) {
        const a = t * 0.8 + i * 2.1, qx = STAGE.cx + Math.cos(a) * (118 + i * 6), qy = STAGE.cy - 10 + Math.sin(a) * 70;
        K.text(ctx, '?', qx, qy, { size: 30 - i * 3, color: '#1f2a5c', alpha: 0.2 + 0.1 * Math.sin(t * 3 + i), weight: 700 });
      }
    }
    ctx.restore();
    if (s.msg && (s.phase === 'reveal' || s.msg.hold)) {
      const w = textW(ctx, s.msg.text, 28) + 44, k = s.phase === 'reveal' ? K.easeOutBack(K.clamp((s.pt - 0.35) / 0.35, 0, 1)) : 1;
      if (k > 0) {
        ctx.save(); ctx.translate(STAGE.cx, 318); ctx.scale(k, k);
        K.panel(ctx, -w / 2, -22, w, 44, { radius: 22, fill: s.msg.good ? '#d3f9d8' : '#fff0f0', stroke: s.msg.good ? '#51cf66' : '#ff8787' });
        K.text(ctx, s.msg.text, 0, 1, { size: 28, weight: 700, color: s.msg.good ? '#2b8a3e' : '#c92a2a' });
        ctx.restore();
      }
    }
  }

  return K.start({
    id: 'sombras', title: 'Adivina la sombra', typing: false,
    best: { key: 'sombrasHigh', nameKey: 'sombrasHighName' },
    init(g) {
      const s = { round: 0, solved: 0, lives: MAX_LIVES, mistakes: 0, order: themeOrder(), used: new Set(), lost: false, chosen: -1, mood: 'happy', moodT: 0 };
      loadRound(s, g);
      return s;
    },
    update,
    onKey(e, s, g) {
      if (s.phase !== 'ask') return;
      const n = s.options.length, k = e.key;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') s.focus = s.focus < 0 ? 0 : (s.focus + 1) % n;
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') s.focus = s.focus < 0 ? n - 1 : (s.focus + n - 1) % n;
      else if ((k === 'Enter' || k === ' ') && s.focus >= 0) { choose(g, s, s.focus); return; }
      else return;
      g.sound.play('click');
    },
    render(ctx, s, g) {
      A.bg(ctx, s.theme.bg, g.t);
      const q = s.theme.q, w = textW(ctx, q, 28) + 100;
      K.panel(ctx, (K.W - w) / 2, 58, w, 46, { radius: 23 });
      A.emoji(ctx, s.theme.icon, (K.W - w) / 2 + 34, 82, 30, { shadow: false });
      K.text(ctx, q, K.W / 2 + 22, 82, { size: 28, color: '#2b3a67', weight: 700 });
      drawStage(ctx, s, g);
      s.options.forEach((opt, i) => {
        const x = cardX(s, i), isRight = s.phase === 'reveal' && opt[0] === s.target[0], off = s.wrong.has(i);
        g.ui.button('sil' + i, x, CARD.y, CARD.w, CARD.h, '', {
          color: isRight ? '#2f9e44' : CARD_COLORS[i], key: String(i + 1), disabled: off, selected: isRight || s.focus === i,
          onClick: () => choose(g, s, i)
        });
        A.emoji(ctx, opt[0], x + CARD.w / 2, CARD.y + CARD.h / 2 - 4, 76, { alpha: off ? 0.3 : 1, shadow: !off });
      });
      const mood = s.moodT > 0 ? s.mood : 'happy';
      A.mascot(ctx, 'bruno', 118, 230, 44, { mood, t: g.t, wave: mood === 'cheer' });
      A.mascot(ctx, 'vega', 682, 230, 44, { mood, t: g.t + 1, flip: true, wave: mood === 'cheer' });
      g.ui.hud({ score: s.solved, level: `Sombra ${Math.min(s.round + 1, TOTAL)}/${TOTAL}`, lives: s.lives, maxLives: MAX_LIVES, best: g.bestValue || undefined });
    }
  });
};
