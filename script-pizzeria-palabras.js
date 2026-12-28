// Pizzería de palabras · mecanografía (6–10 años).
// Llegan clientes con un pedido (una palabra). Cada letra acertada añade un ingrediente; al terminar la palabra, la pizza va al horno
// y se entrega. Si la paciencia de un cliente se agota, se va triste; con 3 clientes perdidos se cierra la pizzería (sin drama).
window.registerGame = function () {
  const K = GameKit, A = K.art, W = K.W, H = K.H, TAU = K.TAU;
  const INK = '#3a2a1a';
  const GREEN = '#1fa35c';
  const COUNTER_Y = 262;     // borde trasero del mostrador
  const PIZZA_Y = 304;       // centro de las pizzas sobre el mostrador
  const HEAD_Y = 206;        // centro de la cabeza de los clientes
  const OVEN = { x: 63, y: 222 };
  const MAX_LOST = 3;

  // Palabras válidas (solo letras) y rango de longitud por nivel.
  const POOL = [].concat(K.data.palabras.cortas, K.data.palabras.medias, K.data.palabras.largas).filter(w => /^[a-zñáéíóúü]+$/i.test(w));
  const LEN = [[3, 4], [3, 5], [5, 6], [5, 7], [6, 8], [7, 9], [7, 11], [8, 11]];
  const SEATS = { 1: [440], 2: [325, 555], 3: [215, 440, 665] };
  const KINDS = [['gato', 'Mimi'], ['perro', 'Toby'], ['conejo', 'Lola'], ['pollo', 'Pipo'], ['rana', 'Ranita'], ['panda', 'Bambú'], ['robot', 'Robi'], ['buho', 'Teo']];
  const SHIRTS = ['#ff6b6b', '#4b7bec', '#20bf6b', '#f7b731', '#a55eea', '#26c6da', '#ff9f43'];
  const TOPPINGS = ['pepperoni', 'champi', 'aceituna', 'pimiento', 'albahaca'];
  const TOP_COLORS = { salsa: ['#e03a2f', '#ff8a7a'], queso: ['#ffd34d', '#fff1a8'], pepperoni: ['#c8322b', '#ff8a7a'], champi: ['#ead7b4', '#ffffff'], aceituna: ['#2f2f35', '#8d8d99'], pimiento: ['#34a853', '#b8f0c2'], albahaca: ['#2f9e44', '#b8f0c2'] };

  const norm = ch => { const c = String(ch).toLowerCase(); return c === 'ñ' ? 'ñ' : K.noAccent(c); };
  const capOf = level => (level <= 2 ? 1 : level <= 4 ? 2 : 3);
  const levelOf = served => Math.min(8, 1 + Math.floor(served / 4));
  const ease2 = p => p * p;

  // ---------- medición de letras (se cachea) ----------
  const mctx = document.createElement('canvas').getContext('2d');
  const layCache = new Map();
  function lay(str, size, maxW, minSize) {
    const key = str + '|' + size + '|' + maxW;
    if (layCache.has(key)) return layCache.get(key);
    let sz = size, ws = [], total = 0;
    for (let guard = 0; guard < 8; guard++) {
      mctx.font = `700 ${sz}px ${K.FONT}`;
      ws = [...str].map(ch => mctx.measureText(ch).width + 1.5);
      total = ws.reduce((a, b) => a + b, 0);
      if (total <= maxW || sz <= minSize) break;
      sz = Math.max(minSize, Math.floor(sz * maxW / total));
    }
    const res = { size: sz, ws, total };
    layCache.set(key, res);
    return res;
  }
  // Dibuja una palabra letra a letra: tecleadas en verde, la siguiente resaltada y el resto en tinta.
  function drawWord(ctx, word, pos, cx, cy, L, o = {}) {
    let x = cx - L.total / 2;
    [...word].forEach((ch, i) => {
      const done = i < pos, next = i === pos && o.next;
      const col = done ? GREEN : next ? '#ff6b00' : INK;
      if (next) {
        const bob = Math.sin((o.t || 0) * 8) * 2;
        K.rr(ctx, x - 1, cy + L.size * 0.5 + 1 + bob, L.ws[i] + 1, 5, 2.5); ctx.fillStyle = '#ffb300'; ctx.fill();
      }
      K.text(ctx, ch, x, cy, { size: L.size, color: col, weight: 700, align: 'left', baseline: 'middle', stroke: o.stroke, strokeW: o.strokeW });
      x += L.ws[i];
    });
  }

  // ---------- fondo (se dibuja una sola vez en lienzos de 2×) ----------
  function layer() {
    const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
    const c = cv.getContext('2d'); c.scale(2, 2);
    return { cv, c };
  }

  function buildBack() {
    const { cv, c } = layer();
    // pared con papel pintado
    const wall = c.createLinearGradient(0, 0, 0, COUNTER_Y);
    wall.addColorStop(0, '#ffe7b8'); wall.addColorStop(1, '#ffd08a');
    c.fillStyle = wall; c.fillRect(0, 0, W, COUNTER_Y);
    c.fillStyle = 'rgba(255,255,255,.22)';
    for (let x = -20; x < W; x += 44) c.fillRect(x, 0, 22, COUNTER_Y);
    c.globalAlpha = 0.2;
    for (let row = 0; row < 3; row++) for (let x = 30 + (row % 2) * 40; x < W; x += 80) A.emoji(c, row === 1 ? '🌿' : '🍅', x, 92 + row * 38, 20, { shadow: false });
    c.globalAlpha = 1;
    // friso de azulejos
    c.fillStyle = '#8a5a2b'; c.fillRect(0, 190, W, 8);
    c.fillStyle = '#b5793d'; c.fillRect(0, 190, W, 3);
    for (let y = 198, r = 0; y < COUNTER_Y; y += 22, r++) for (let x = 0, i = 0; x < W; x += 22, i++) {
      c.fillStyle = (i + r) % 2 ? '#fdfdf6' : '#35c1c8'; c.fillRect(x, y, 22, 22);
      c.strokeStyle = 'rgba(20,90,100,.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, 21, 21);
    }
    // horno de ladrillo
    const dome = new Path2D(); dome.moveTo(4, COUNTER_Y + 4); dome.lineTo(4, 192); dome.quadraticCurveTo(4, 108, 63, 108); dome.quadraticCurveTo(122, 108, 122, 192); dome.lineTo(122, COUNTER_Y + 4); dome.closePath();
    // chimenea
    c.fillStyle = '#a8512c'; c.fillRect(46, 52, 34, 70);
    c.fillStyle = '#6b2e17'; c.fillRect(42, 48, 42, 12);
    c.save(); c.clip(dome);
    const brick = c.createLinearGradient(0, 108, 0, COUNTER_Y);
    brick.addColorStop(0, '#d9774a'); brick.addColorStop(1, '#b24f2a');
    c.fillStyle = brick; c.fillRect(0, 100, 130, 170);
    c.strokeStyle = '#7e3319'; c.lineWidth = 2;
    for (let y = 120, r = 0; y < COUNTER_Y + 10; y += 15, r++) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(130, y); c.stroke();
      for (let x = (r % 2) * 14; x < 130; x += 28) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 15); c.stroke(); }
    }
    c.restore();
    c.lineWidth = 4; c.strokeStyle = '#6b2e17'; c.stroke(dome);
    const mouth = new Path2D(); mouth.moveTo(28, 258); mouth.lineTo(28, 206); mouth.quadraticCurveTo(28, 168, 63, 168); mouth.quadraticCurveTo(98, 168, 98, 206); mouth.lineTo(98, 258); mouth.closePath();
    c.fillStyle = '#2a0f06'; c.fill(mouth);
    c.lineWidth = 7; c.strokeStyle = '#ecd2a6'; c.stroke(mouth);
    c.lineWidth = 2; c.strokeStyle = '#a97f4c'; c.stroke(mouth);
    // toldo a rayas con festón
    const n = 16, sw = W / n;
    for (let i = 0; i < n; i++) {
      const x = i * sw, col = i % 2 ? '#fff6e0' : '#e63946';
      c.fillStyle = col; c.fillRect(x, 0, sw + 0.5, 46);
      c.beginPath(); c.arc(x + sw / 2, 46, sw / 2, 0, Math.PI); c.fill();
    }
    const shade = c.createLinearGradient(0, 0, 0, 72);
    shade.addColorStop(0, 'rgba(60,0,0,.28)'); shade.addColorStop(0.65, 'rgba(60,0,0,0)'); shade.addColorStop(1, 'rgba(60,0,0,0)');
    c.fillStyle = shade; c.fillRect(0, 0, W, 72);
    c.strokeStyle = 'rgba(120,20,30,.45)'; c.lineWidth = 2;
    for (let i = 0; i < n; i++) { c.beginPath(); c.arc(i * sw + sw / 2, 46, sw / 2 - 1, 0, Math.PI); c.stroke(); }
    // sombra bajo el toldo
    const drop = c.createLinearGradient(0, 70, 0, 96);
    drop.addColorStop(0, 'rgba(90,40,0,.22)'); drop.addColorStop(1, 'rgba(90,40,0,0)');
    c.fillStyle = drop; c.fillRect(0, 70, W, 26);
    // cartel central
    K.rr(c, 286, 5, 228, 40, 14); c.fillStyle = '#6d3a14'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#ffe9b0'; c.stroke();
    K.text(c, '🍕 PIZZERÍA 🍕', 400, 26, { size: 24, color: '#fff3c4', weight: 700, stroke: '#3a1d08', strokeW: 4 });
    return cv;
  }

  function buildFront() {
    const { cv, c } = layer();
    // superficie del mostrador
    const top = c.createLinearGradient(0, COUNTER_Y, 0, 344);
    top.addColorStop(0, '#d9a066'); top.addColorStop(1, '#f0c288');
    c.fillStyle = top; c.fillRect(0, COUNTER_Y, W, 82);
    c.strokeStyle = 'rgba(120,70,20,.16)'; c.lineWidth = 2;
    for (let y = COUNTER_Y + 14; y < 336; y += 16) { c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(200, y - 3, 500, y + 3, W, y - 1); c.stroke(); }
    c.fillStyle = 'rgba(90,50,10,.35)'; c.fillRect(0, COUNTER_Y, W, 5);
    // mantel de cuadros en el borde
    for (let x = 0, i = 0; x < W; x += 14, i++) { c.fillStyle = i % 2 ? '#fff6e0' : '#e63946'; c.fillRect(x, 332, 14, 12); c.fillStyle = i % 2 ? '#e63946' : '#fff6e0'; c.fillRect(x, 344, 14, 0); }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 344, W, 3);
    // torre de cajas de pizza
    [[744, 314, 62, 20, 0.03], [748, 295, 56, 20, -0.04], [746, 276, 58, 20, 0.02]].forEach((b, i) => {
      c.save(); c.translate(b[0] + b[2] / 2, b[1] + b[3] / 2); c.rotate(b[4]);
      K.rr(c, -b[2] / 2, -b[3] / 2 + 3, b[2], b[3], 4); c.fillStyle = 'rgba(60,30,0,.3)'; c.fill();
      K.rr(c, -b[2] / 2, -b[3] / 2, b[2], b[3], 4); c.fillStyle = i % 2 ? '#e6b873' : '#dba95f'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#8a5a2b'; c.stroke();
      c.fillStyle = '#e63946'; c.fillRect(-b[2] / 2 + 6, -b[3] / 2 + 8, b[2] - 12, 4);
      c.restore();
    });
    A.emoji(c, '🍕', 775, 280, 15, { shadow: false });
    // frente de madera con tablones
    const front = c.createLinearGradient(0, 344, 0, H);
    front.addColorStop(0, '#a8662f'); front.addColorStop(1, '#7c4520');
    c.fillStyle = front; c.fillRect(0, 347, W, H - 347);
    c.strokeStyle = '#64360f'; c.lineWidth = 3;
    for (let x = 0; x <= W; x += 62) { c.beginPath(); c.moveTo(x, 347); c.lineTo(x, H); c.stroke(); }
    c.strokeStyle = 'rgba(255,220,160,.18)'; c.lineWidth = 2;
    for (let x = 6; x <= W; x += 62) { c.beginPath(); c.moveTo(x, 350); c.lineTo(x, H); c.stroke(); }
    return cv;
  }

  // ---------- dibujo de pizzas ----------
  function toppingSpot(k) {
    const a = k * 2.399 + 0.6, r = 0.3 + 0.5 * ((k * 0.618) % 1);
    return { x: Math.cos(a) * r * 40, y: Math.sin(a) * r * 17 };
  }
  function drawTopping(ctx, type, x, y, p) {
    ctx.save();
    ctx.translate(x, y - (1 - p) * 22); ctx.scale(p, p * 0.8); ctx.globalAlpha *= Math.min(1, p * 1.5);
    ctx.lineWidth = 1.5;
    if (type === 'pepperoni') {
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fillStyle = '#c8322b'; ctx.fill(); ctx.strokeStyle = '#8f1d1a'; ctx.stroke();
      ctx.fillStyle = '#8f1d1a'; [[-3, -2], [3, 1], [-1, 4]].forEach(d => { ctx.beginPath(); ctx.arc(d[0], d[1], 1.4, 0, TAU); ctx.fill(); });
    } else if (type === 'champi') {
      ctx.beginPath(); ctx.arc(0, -1, 7.5, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#ead7b4'; ctx.fill(); ctx.strokeStyle = '#a98a58'; ctx.stroke();
      ctx.fillStyle = '#f8efdc'; ctx.fillRect(-2.5, -1, 5, 6); ctx.strokeRect(-2.5, -1, 5, 6);
    } else if (type === 'aceituna') {
      ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 5, 0, 0, TAU); ctx.fillStyle = '#2f2f35'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 2, 0, 0, TAU); ctx.fillStyle = '#ffd34d'; ctx.fill();
    } else if (type === 'pimiento') {
      ctx.lineCap = 'round'; ctx.strokeStyle = '#2d8f45'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 4, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.strokeStyle = '#4fcf6c'; ctx.lineWidth = 3.5; ctx.stroke();
    } else if (type === 'albahaca') {
      ctx.rotate(-0.5);
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 5, 0, 0, TAU); ctx.fillStyle = '#2f9e44'; ctx.fill(); ctx.strokeStyle = '#1b6b2d'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPizza(ctx, x, y, sc, ings, golden, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.ellipse(0, 4, 58, 30, 0, 0, TAU); ctx.fillStyle = '#b97a2b'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 58, 30, 0, 0, TAU); ctx.fillStyle = '#f3c37a'; ctx.fill();
    if (golden > 0) { ctx.fillStyle = `rgba(206,106,22,${0.55 * golden})`; ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = '#c98a35'; ctx.stroke();
    ings.forEach(ing => {
      const p = K.easeOutBack(K.clamp(ing.age / 0.3, 0, 1));
      if (ing.type === 'salsa') {
        ctx.save(); ctx.scale(p, p);
        ctx.beginPath(); ctx.ellipse(0, 0, 50, 24, 0, 0, TAU); ctx.fillStyle = '#e03a2f'; ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.ellipse(-14, -8, 18, 5, -0.2, 0, TAU); ctx.fill();
        ctx.restore();
      } else if (ing.type === 'queso') {
        ctx.save(); ctx.scale(p, p);
        ctx.beginPath(); ctx.ellipse(0, 0, 45, 21, 0, 0, TAU); ctx.fillStyle = golden > 0 ? '#ffc933' : '#ffd34d'; ctx.fill();
        ctx.fillStyle = 'rgba(240,170,0,.55)';
        [[-20, -6, 7, 3], [12, -9, 6, 3], [24, 4, 8, 4], [-6, 8, 7, 3], [-30, 6, 5, 3]].forEach(b => { ctx.beginPath(); ctx.ellipse(b[0], b[1], b[2], b[3], 0, 0, TAU); ctx.fill(); });
        ctx.restore();
      } else {
        const s1 = toppingSpot(ing.k);
        drawTopping(ctx, ing.type, s1.x, s1.y, p);
        drawTopping(ctx, ing.type, -s1.x * 0.9 + 4, -s1.y * 0.9 + 2, p);
      }
    });
    if (golden > 0) { ctx.fillStyle = `rgba(255,255,255,${0.22 * golden})`; ctx.beginPath(); ctx.ellipse(-16, -12, 22, 5, -0.25, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawPlate(ctx, x, y, alpha, k) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0;
    ctx.beginPath(); ctx.ellipse(x + 3, y + 11, 76, 34, 0, 0, TAU); ctx.fillStyle = 'rgba(60,30,10,.25)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y + 4, 74, 36, 0, 0, TAU); ctx.fillStyle = '#d9cfbf'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, 74, 36, 0, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#cfc5b3'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, 66, 31, 0, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = '#e8e0d2'; ctx.stroke();
    ctx.restore();
  }
  function drawCoin(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#b87d00'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, 0, TAU); ctx.lineWidth = 1.5; ctx.strokeStyle = '#e0a000'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.25, r * 0.12, -0.6, 0, TAU); ctx.fill();
    K.text(ctx, '€', 0, 1, { size: Math.round(r * 1.1), color: '#b87d00', weight: 700 });
    ctx.restore();
  }

  // ---------- clientes ----------
  function spawn(s, g) {
    const cap = capOf(s.level);
    if (s.cust.length >= cap) return false;
    const used = new Set(s.cust.map(c => c.seat));
    let seat = 0; while (used.has(seat)) seat++;
    if (seat >= cap) return false;
    const firsts = new Set(s.cust.filter(c => c.state === 'arriving' || c.state === 'waiting').map(c => c.keys[0]));
    const [lo, hi] = LEN[Math.min(s.level, LEN.length) - 1];
    const inRange = w => w.length >= lo && w.length <= hi;
    let cands = POOL.filter(w => inRange(w) && !s.recent.includes(w) && !firsts.has(norm(w[0])));
    if (!cands.length) cands = POOL.filter(w => inRange(w) && !firsts.has(norm(w[0])));
    if (!cands.length) cands = POOL.filter(w => !firsts.has(norm(w[0])));
    const word = K.pick(cands);
    s.recent.push(word); if (s.recent.length > 6) s.recent.shift();
    const kinds = KINDS.filter(k => !s.cust.some(c => c.kind === k[0]));
    const [kind, name] = K.pick(kinds.length ? kinds : KINDS);
    const L = lay(word, 30, 176, 24);
    const patMax = (7 + word.length * 1.8) * Math.max(0.6, 1 - 0.05 * (s.level - 1));
    const x = SEATS[cap][seat];
    s.cust.push({
      id: s.nextId++, seat, kind, name, shirt: K.pick(SHIRTS), word, keys: [...word].map(norm), pos: 0,
      state: 'arriving', st: 0, age: 0, x, tx: x, pat: patMax, patMax, ings: [], shake: 0, sad: false, fx: {}, L
    });
    g.sound.play('tick');
    return true;
  }

  function ingredientFor(i) {
    if (i === 0) return { type: 'salsa', k: 0, age: 0 };
    if (i === 1) return { type: 'queso', k: 0, age: 0 };
    const k = i - 2;
    return { type: TOPPINGS[k % TOPPINGS.length], k, age: 0 };
  }

  function setChef(s, mood, dur) { s.chef = mood; s.chefT = dur; }
  function pizzaCenter(c) { return { x: c.x, y: PIZZA_Y }; }

  function addLetter(c, s, g) {
    c.pos++;
    c.ings.push(ingredientFor(c.pos - 1));
    const col = TOP_COLORS[c.ings[c.ings.length - 1].type];
    g.fx.burst(c.x + K.rnd(-20, 20), PIZZA_Y - 6, { count: 8, colors: [col[0], col[1], '#ffffff'], speed: 90, life: 0.55, size: 6 });
    g.sound.play('pop');
    if (c.pos >= c.keys.length) {
      if (s.lock === c) s.lock = null;
      c.state = 'baking'; c.st = 0; c.fx = {};
      c.bubbleBounce = 0.4;
      g.sound.play('whoosh');
      setChef(s, 'cheer', 1.2);
    }
  }

  function wrongKey(c, s, g) {
    s.err = 0.3;
    if (c) c.shake = 0.3;
    g.sound.play('bad');
    setChef(s, 'wow', 0.45);
    g.fx.float(c ? c.x : 400, c ? 272 : 362, '¡Casi!', '#ffe1a8', 30);
  }

  function lose(c, s, g) {
    c.state = 'leaving'; c.sad = true; c.st = 0;
    if (s.lock === c) s.lock = null;
    s.lost++;
    s.spawnIn = Math.max(s.spawnIn, 1);
    g.sound.play('lose');
    g.fx.float(c.x, 150, '😢 Se fue sin pizza', '#ffffff', 22);
    setChef(s, 'sad', 1.4);
    if (s.lost >= MAX_LOST && !s.ending) {
      s.ending = true;
      g.after(1.3, () => endShift(s, g));
    }
  }

  function endShift(s, g) {
    const n = s.served, stars = n >= 20 ? 3 : n >= 12 ? 2 : n >= 5 ? 1 : 0;
    g.finish({
      title: '¡Hoy cerramos!',
      subtitle: n ? `Has servido ${n} ${n === 1 ? 'pizza' : 'pizzas'}. ¡Buen turno!` : 'Hoy había mucha prisa. ¡Mañana más!',
      stars, score: n, scoreLabel: 'Pizzas', stats: [['Nivel', s.level], ['Monedas', s.coins]], win: n > 0
    });
  }

  function served(c, s, g) {
    s.served++;
    const target = levelOf(s.served);
    c.state = 'leaving'; c.sad = false; c.st = 0;
    const n = K.clamp(c.word.length, 3, 8);
    for (let i = 0; i < n; i++) s.flyers.push({ sx: c.x + K.rnd(-14, 14), sy: 190, tx: 726, ty: 450, t: -i * 0.07, dur: 0.8 });
    g.fx.confetti({ count: 24 });
    g.fx.float(c.x, 150, `¡Gracias, ${c.name}!`, '#fff2a8', 24);
    g.sound.play('great');
    s.spawnIn = Math.max(s.spawnIn, 0.5);
    if (target > s.level) {
      s.level = target;
      g.fx.float(W / 2, 330, `¡Nivel ${target}!`, '#ffe066', 40);
      g.sound.play('win');
    }
  }

  // Posición de la pizza de un cliente según la fase del horneado.
  function pizzaState(c) {
    const base = { x: c.x, y: PIZZA_Y, sc: 1, alpha: 1, golden: 0, visible: true };
    if (c.state !== 'baking') return Object.assign(base, { visible: c.state === 'arriving' || c.state === 'waiting' });
    const st = c.st;
    if (st < 0.5) {
      const p = K.easeOutCubic(st / 0.5);
      return Object.assign(base, { x: K.lerp(c.x, OVEN.x, p), y: K.lerp(PIZZA_Y, OVEN.y, p) - Math.sin(p * Math.PI) * 46, sc: K.lerp(1, 0.5, p) });
    }
    if (st < 1.1) return Object.assign(base, { visible: false });
    if (st < 1.7) {
      const p = K.easeOutCubic((st - 1.1) / 0.6);
      return Object.assign(base, { x: K.lerp(OVEN.x, c.x, p), y: K.lerp(OVEN.y, PIZZA_Y, p) - Math.sin(p * Math.PI) * 40, sc: K.lerp(0.5, 1, p), golden: 1 });
    }
    const p = K.clamp((st - 1.7) / 0.4, 0, 1), e = p * p;
    return Object.assign(base, { x: c.x, y: K.lerp(PIZZA_Y, HEAD_Y + 12, e), sc: K.lerp(1, 0.35, e), alpha: 1 - 0.4 * e, golden: 1 });
  }

  function custOffset(c) {
    if (c.state === 'arriving') return (1 - K.easeOutBack(K.clamp(c.st / 0.5, 0, 1))) * 125;
    if (c.state === 'leaving') {
      if (c.sad) return ease2(K.clamp(c.st / 1.0, 0, 1)) * 135;
      const hop = -Math.sin(K.clamp(c.st / 0.35, 0, 1) * Math.PI) * 18;
      return hop + (c.st > 0.35 ? ease2(K.clamp((c.st - 0.35) / 0.65, 0, 1)) * 135 : 0);
    }
    return 0;
  }
  function moodOf(c) {
    if (c.state === 'leaving') return c.sad ? 'sad' : 'cheer';
    if (c.state === 'baking') return c.st > 1.7 ? 'cheer' : 'happy';
    if (c.state === 'waiting' && c.pat / c.patMax < 0.3) return 'wow';
    return 'happy';
  }

  // ---------- dibujo de escena ----------
  function drawBubble(ctx, c, s, g, locked) {
    const alpha = c.state === 'leaving' ? 1 - K.clamp(c.st / 0.3, 0, 1) : c.state === 'arriving' ? K.clamp((c.st - 0.2) / 0.3, 0, 1) : 1;
    if (alpha <= 0) return;
    const w = Math.max(116, c.L.total + 30), h = 62;
    const dx = c.shake > 0 ? Math.sin(c.age * 60) * 5 * (c.shake / 0.3) : 0;
    const sc = (locked ? 1.06 : 1) * (1 + Math.max(0, c.bubbleBounce || 0) * 0.25);
    const cx = c.x + dx, top = 78;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.translate(cx, top + h / 2); ctx.scale(sc, sc); ctx.translate(-cx, -(top + h / 2));
    ctx.shadowColor = 'rgba(60,30,0,.28)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    K.rr(ctx, cx - w / 2, top, w, h, 18);
    ctx.fillStyle = locked ? '#fff4b8' : '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 11, top + h - 2); ctx.lineTo(cx, top + h + 17); ctx.lineTo(cx + 11, top + h - 2); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = locked ? 4 : 3; ctx.strokeStyle = locked ? '#ff8a00' : INK;
    K.rr(ctx, cx - w / 2, top, w, h, 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 11, top + h); ctx.lineTo(cx, top + h + 17); ctx.lineTo(cx + 11, top + h); ctx.stroke();
    ctx.fillStyle = locked ? '#fff4b8' : '#ffffff'; ctx.fillRect(cx - 9, top + h - 3, 18, 4);
    const waiting = c.state === 'waiting' || c.state === 'arriving';
    drawWord(ctx, c.word, c.pos, cx, top + 25, c.L, { next: waiting, t: g.t });
    // barra de paciencia / mensaje
    const bx = cx - w / 2 + 14, bw = w - 28, by = top + h - 19;
    if (waiting) {
      const f = K.clamp(c.pat / c.patMax, 0, 1);
      K.rr(ctx, bx, by, bw, 11, 5.5); ctx.fillStyle = '#eadfca'; ctx.fill();
      if (f > 0.01) {
        const pulse = f < 0.25 ? 0.5 + 0.5 * Math.sin(g.t * 12) : 1;
        K.rr(ctx, bx, by, Math.max(11, bw * f), 11, 5.5); ctx.fillStyle = f > 0.5 ? '#3ec46d' : f > 0.25 ? '#ffb830' : `rgba(255,${Math.round(60 + 40 * pulse)},60,1)`; ctx.fill();
      }
      K.rr(ctx, bx, by, bw, 11, 5.5); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    } else if (c.state === 'baking') {
      K.text(ctx, c.st > 1.7 ? '¡Qué rica! 😋' : '¡Al horno! 🔥', cx, by + 5, { size: 18, color: '#c2410c', weight: 700 });
    }
    ctx.restore();
  }

  function drawCustomer(ctx, c, s, g) {
    const dy = custOffset(c);
    const locked = s.lock === c;
    if (locked) {
      ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(c.x, HEAD_Y + dy, 48 + Math.sin(g.t * 6) * 2, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const dx = c.shake > 0 ? Math.sin(c.age * 60) * 4 * (c.shake / 0.3) : 0;
    A.mascot(ctx, c.kind, c.x + dx, HEAD_Y + dy, 38, { mood: moodOf(c), t: g.t + c.id * 0.9, body: c.shirt, wave: c.state === 'leaving' && !c.sad });
    if (c.state !== 'leaving' || c.st < 0.3) drawBubble(ctx, c, s, g, locked);
  }

  function drawBulbs(ctx, t) {
    const n = 16, sw = W / n;
    for (let i = 0; i < n; i++) {
      const x = i * sw + sw / 2, tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.3);
      ctx.fillStyle = `rgba(255,236,150,${0.25 * tw})`; ctx.beginPath(); ctx.arc(x, 56, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,${210 + Math.round(40 * tw)},90,1)`; ctx.beginPath(); ctx.arc(x, 56, 4.2, 0, TAU); ctx.fill();
    }
  }

  const MOUTH = new Path2D();
  MOUTH.moveTo(28, 258); MOUTH.lineTo(28, 206); MOUTH.quadraticCurveTo(28, 168, 63, 168); MOUTH.quadraticCurveTo(98, 168, 98, 206); MOUTH.lineTo(98, 258); MOUTH.closePath();
  function drawOvenFire(ctx, s, g) {
    const I = s.ovenI, t = g.t;
    ctx.save(); ctx.clip(MOUTH);
    const glow = ctx.createRadialGradient(63, 250, 4, 63, 232, 64);
    glow.addColorStop(0, `rgba(255,214,70,${0.55 + 0.45 * I})`); glow.addColorStop(0.5, `rgba(255,120,20,${0.4 + 0.5 * I})`); glow.addColorStop(1, 'rgba(60,12,0,.9)');
    ctx.fillStyle = glow; ctx.fillRect(20, 160, 90, 100);
    for (let i = 0; i < 4; i++) {
      const fx = 40 + i * 15, fh = (18 + Math.sin(t * 8 + i * 1.9) * 7) * (0.6 + 0.8 * I);
      ctx.beginPath(); ctx.moveTo(fx - 8, 258); ctx.quadraticCurveTo(fx - 7, 258 - fh * 0.6, fx + Math.sin(t * 6 + i) * 3, 258 - fh); ctx.quadraticCurveTo(fx + 7, 258 - fh * 0.6, fx + 8, 258); ctx.closePath();
      ctx.fillStyle = '#ff9d1c'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 4, 258); ctx.quadraticCurveTo(fx - 3, 258 - fh * 0.35, fx, 258 - fh * 0.6); ctx.quadraticCurveTo(fx + 3, 258 - fh * 0.35, fx + 4, 258); ctx.closePath();
      ctx.fillStyle = '#fff1a8'; ctx.fill();
    }
    ctx.restore();
  }

  function drawTicket(ctx, s, g) {
    const x = 150, y = 372, w = 500, h = 118;
    const dx = s.err > 0 ? Math.sin(g.t * 60) * 5 * (s.err / 0.3) : 0;
    ctx.save(); ctx.translate(dx, 0);
    ctx.shadowColor = 'rgba(40,20,0,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
    K.rr(ctx, x, y, w, h, 14); ctx.fillStyle = '#fffdf2'; ctx.fill(); ctx.shadowColor = 'transparent';
    K.rr(ctx, x, y, w, 8, 4); ctx.fillStyle = '#e63946'; ctx.fill();
    ctx.setLineDash([7, 6]); ctx.lineWidth = 2; ctx.strokeStyle = '#d9c9a3'; K.rr(ctx, x + 8, y + 14, w - 16, h - 22, 10); ctx.stroke(); ctx.setLineDash([]);
    const act = s.cust.filter(c => c.state === 'waiting' || c.state === 'arriving');
    const c = s.lock || (act.length === 1 ? act[0] : null);
    if (c) {
      K.text(ctx, `Pedido de ${c.name}`, x + w / 2, y + 30, { size: 22, color: '#7a4b1c', weight: 700 });
      const L = lay(c.word, 52, 452, 36);
      drawWord(ctx, c.word, c.pos, x + w / 2, y + 74, L, { next: true, t: g.t });
    } else if (act.length > 1) {
      K.text(ctx, 'Elige un pedido: pulsa su primera letra', x + w / 2, y + 32, { size: 22, color: '#7a4b1c', weight: 700 });
      const gap = 14, kw = 52, total = act.length * kw + (act.length - 1) * gap;
      act.forEach((cu, i) => {
        const kx = x + w / 2 - total / 2 + i * (kw + gap), bob = Math.sin(g.t * 6 + i) * 2;
        A.keycap(ctx, kx, y + 50 + bob, kw, 52, cu.word[0].toUpperCase(), { fill: cu.shirt, size: 32 });
      });
    } else {
      K.text(ctx, 'Esperando clientes… 🍕', x + w / 2, y + 66, { size: 26, color: '#7a4b1c', weight: 700 });
    }
    ctx.restore();
  }

  function drawHat(ctx, x, y) {
    ctx.save(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c9d1e3'; ctx.fillStyle = '#ffffff';
    [[-13, -14, 11], [0, -22, 13], [13, -14, 11]].forEach(p => { ctx.beginPath(); ctx.arc(x + p[0], y + p[1], p[2], 0, TAU); ctx.fill(); ctx.stroke(); });
    K.rr(ctx, x - 20, y - 12, 40, 16, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function drawChef(ctx, s, g) {
    const cx = 66, cy = 438;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 50, 0, TAU); ctx.fillStyle = '#fff2d6'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#b2682b'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 47, 0, TAU); ctx.clip();
    A.mascot(ctx, 'oso', cx, cy - 6, 26, { mood: s.chefT > 0 ? s.chef : 'happy', t: g.t, body: '#ffffff', wave: s.chefT > 0 && s.chef === 'cheer' });
    ctx.restore();
    drawHat(ctx, cx, cy - 33);
  }
  function drawCoins(ctx, s) {
    const x = 664, y = 424, w = 124, h = 56, bump = 1 + s.coinBump * 0.5;
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.scale(bump, bump); ctx.translate(-(x + w / 2), -(y + h / 2));
    K.rr(ctx, x, y, w, h, 18); ctx.fillStyle = 'rgba(58,42,26,.88)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23f'; ctx.stroke();
    drawCoin(ctx, x + 28, y + h / 2, 17);
    K.text(ctx, String(s.coins), x + 54, y + h / 2 + 1, { size: 28, color: '#fff3c4', weight: 700, align: 'left', baseline: 'middle' });
    ctx.restore();
  }

  let cacheBack = null, cacheFront = null;

  return K.start({
    id: 'pizzeria-palabras', title: 'Pizzería de palabras', typing: true,
    best: { key: 'pizzeriaHigh', nameKey: 'pizzeriaHighName' },
    init: () => ({
      t: 0, cust: [], nextId: 1, served: 0, lost: 0, coins: 0, level: 1, spawnIn: 0.3, lock: null, recent: [],
      flyers: [], ending: false, chef: 'happy', chefT: 0, err: 0, coinBump: 0, ovenI: 0.2
    }),
    update(s, dt, g) {
      s.t += dt;
      s.err = Math.max(0, s.err - dt); s.coinBump = Math.max(0, s.coinBump - dt * 3); s.chefT = Math.max(0, s.chefT - dt);
      const cap = capOf(s.level);
      if (!s.ending) {
        s.spawnIn -= dt;
        if (s.spawnIn <= 0) s.spawnIn = spawn(s, g) ? K.rnd(0.9, 1.8) : 0.25;
      }
      let baking = false;
      for (const c of s.cust) {
        c.st += dt; c.age += dt;
        c.shake = Math.max(0, c.shake - dt); c.bubbleBounce = Math.max(0, (c.bubbleBounce || 0) - dt);
        c.tx = SEATS[cap][Math.min(c.seat, cap - 1)];
        c.x += (c.tx - c.x) * Math.min(1, dt * 7);
        c.ings.forEach(i => { i.age += dt; });
        if (c.state === 'arriving' && c.st >= 0.5) { c.state = 'waiting'; c.st = 0; }
        else if (c.state === 'waiting' && !s.ending) { c.pat -= dt; if (c.pat <= 0) lose(c, s, g); }
        else if (c.state === 'baking') {
          baking = baking || (c.st > 0.35 && c.st < 1.3);
          if (c.st >= 0.5 && !c.fx.a) { c.fx.a = 1; g.fx.burst(OVEN.x, 214, { count: 14, colors: ['#ffd23f', '#ff8a00', '#fff1a8'], speed: 130, life: 0.6, size: 6 }); }
          if (c.st >= 1.1 && !c.fx.b) { c.fx.b = 1; g.sound.play('good'); g.fx.burst(OVEN.x, 214, { count: 12, colors: ['#ffd23f', '#ffffff'], speed: 110, life: 0.5, size: 5 }); }
          if (c.st >= 2.1) served(c, s, g);
        }
      }
      s.ovenI += ((baking ? 1 : 0.2) - s.ovenI) * Math.min(1, dt * 8);
      s.cust = s.cust.filter(c => !(c.state === 'leaving' && c.st > 1.0));
      if (s.lock && !s.cust.includes(s.lock)) s.lock = null;
      s.flyers = s.flyers.filter(f => {
        f.t += dt;
        if (f.t >= f.dur) { s.coins++; s.coinBump = 0.3; g.sound.play('tick'); return false; }
        return true;
      });
    },
    onKey(e, s, g) {
      if (s.ending) return;
      const k = e.key;
      if (k === 'Backspace') {
        const c = s.lock;
        if (c && c.pos > 0) { c.pos--; c.ings.pop(); if (c.pos === 0) s.lock = null; g.sound.play('tick'); }
        return;
      }
      if (k.length !== 1 || k === ' ') return;
      const ch = norm(k);
      let c = s.lock;
      if (!c) {
        c = s.cust.find(x => (x.state === 'waiting' || x.state === 'arriving') && x.keys[0] === ch) || null;
        if (c) s.lock = c; else { wrongKey(null, s, g); return; }
      }
      if (c.keys[c.pos] === ch) addLetter(c, s, g); else wrongKey(c, s, g);
    },
    render(ctx, s, g) {
      if (!cacheBack) { cacheBack = buildBack(); cacheFront = buildFront(); }
      ctx.drawImage(cacheBack, 0, 0, W, H);
      drawBulbs(ctx, g.t);
      drawOvenFire(ctx, s, g);
      s.cust.forEach(c => drawCustomer(ctx, c, s, g));
      ctx.drawImage(cacheFront, 0, 0, W, H);
      s.cust.forEach(c => {
        const pa = c.state === 'leaving' ? 1 - K.clamp(c.st / 0.5, 0, 1) : c.state === 'arriving' ? K.clamp(c.st / 0.3, 0, 1) : 1;
        const k = capOf(s.level) === 1 ? 1.15 : 1;
        if (pa > 0) drawPlate(ctx, c.x, PIZZA_Y, pa, k);
        const p = pizzaState(c);
        if (p.visible) drawPizza(ctx, p.x, p.y, p.sc * k, c.ings, p.golden, p.alpha * pa);
      });
      s.flyers.forEach(f => {
        if (f.t < 0) return;
        const p = K.easeOutCubic(f.t / f.dur);
        drawCoin(ctx, K.lerp(f.sx, f.tx, p), K.lerp(f.sy, f.ty, p) - Math.sin(p * Math.PI) * 70, 13);
      });
      drawTicket(ctx, s, g);
      drawChef(ctx, s, g);
      drawCoins(ctx, s);
      g.ui.hud({ score: s.served, level: 'Nivel ' + s.level, lives: MAX_LOST - s.lost, maxLives: MAX_LOST, best: g.bestValue || undefined });
    }
  });
};
