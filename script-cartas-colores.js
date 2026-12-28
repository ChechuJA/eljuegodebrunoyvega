// Cartas de colores · juego de cartas de descarte con diseño y reglas propios (sin marcas).
// 4 colores (rojo, azul, verde, amarillo) con números 0-9 y 3 cartas especiales: «Salta turno», «Roba 2» y «Comodín de color».
// Objetivo: quedarte sin cartas. Si no tienes carta que sirva, robas una (y si te sirve, puedes echarla).
// 1 jugador contra 1-3 ordenadores, o 2 personas en el mismo teclado con pantalla «Pasa el teclado».
// Sobre GameKit: el selector inicial lo dibuja este juego; el resto de pantallas (pausa, fin) las pone GameKit.
window.registerGame = function () {
  const K = GameKit, A = K.art, TAU = K.TAU;
  const WINS_KEY = 'cartasColoresWins', PREF_KEY = 'bv:cartasColoresPrefs';
  const COLORS = ['Rojo', 'Azul', 'Verde', 'Amarillo'];
  const COL = ['#e5383b', '#1c7ed6', '#2f9e44', '#f5b700'];
  const COL_HI = ['#ff7b7b', '#5cb3ff', '#74e08a', '#ffe36e'];
  const COL_DK = ['#9d0208', '#0b4f9c', '#1b6b2d', '#a56b00'];
  const SKIP = 10, DRAW2 = 11, WILD = 12, BACK = -1;
  const HAND0 = 7;

  // ===================== lógica pura: mazo, reglas y ordenador =====================
  const Engine = (() => {
    function shuffle(a, rand) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    function newDeck() {
      const d = []; let id = 0;
      for (let c = 0; c < 4; c++) {
        d.push({ id: id++, c, k: 0 });
        for (let k = 1; k <= 9; k++) { d.push({ id: id++, c, k }); d.push({ id: id++, c, k }); }
        for (let i = 0; i < 2; i++) { d.push({ id: id++, c, k: SKIP }); d.push({ id: id++, c, k: DRAW2 }); }
      }
      for (let i = 0; i < 4; i++) d.push({ id: id++, c: 4, k: WILD });
      return d; // 96 cartas
    }
    function create(n, rand = Math.random, hand = HAND0) {
      const draw = shuffle(newDeck(), rand);
      const st = { n, hands: Array.from({ length: n }, () => []), draw, disc: [], top: null, col: 0, turn: 0, over: -1, drawn: null, reshuffles: 0, moves: 0 };
      for (let i = 0; i < hand * n; i++) st.hands[i % n].push(draw.pop());
      let idx = draw.length - 1;
      while (draw[idx].k > 9) idx--; // la primera carta de la mesa es siempre un número
      const first = draw.splice(idx, 1)[0];
      st.disc.push(first); st.top = first; st.col = first.c;
      return st;
    }
    const next = (st, p, steps = 1) => (p + steps) % st.n;
    const playable = (st, card) => card.k === WILD || card.c === st.col || card.k === st.top.k;
    function legal(st, p) {
      const h = st.hands[p];
      if (st.drawn !== null) return h.filter(c => c.id === st.drawn && playable(st, c));
      return h.filter(c => playable(st, c));
    }
    function takeCard(st, rand) {
      if (!st.draw.length && st.disc.length > 1) {
        const top = st.disc.pop();
        st.draw = shuffle(st.disc, rand); st.disc = [top]; st.reshuffles++;
      }
      return st.draw.pop() || null;
    }
    function play(st, p, card, color, rand = Math.random) {
      const h = st.hands[p], i = h.findIndex(c => c.id === card.id);
      if (i < 0 || st.over >= 0 || !playable(st, card) || (st.drawn !== null && card.id !== st.drawn)) return null;
      h.splice(i, 1); st.disc.push(card); st.top = card;
      st.col = card.k === WILD ? (color >= 0 && color < 4 ? color : 0) : card.c;
      st.drawn = null; st.moves++;
      const res = { card, p, effect: null, victim: -1, drawn: [], reshuffled: false };
      if (h.length === 0) { st.over = p; return res; }
      let nx = next(st, p);
      if (card.k === SKIP) { res.effect = 'skip'; res.victim = nx; nx = next(st, nx); }
      else if (card.k === DRAW2) {
        res.effect = 'draw2'; res.victim = nx;
        const before = st.reshuffles;
        for (let j = 0; j < 2; j++) { const c = takeCard(st, rand); if (c) { st.hands[nx].push(c); res.drawn.push(c); } }
        res.reshuffled = st.reshuffles > before;
        nx = next(st, nx);
      }
      st.turn = nx;
      return res;
    }
    // Robar: si la carta robada sirve, el jugador conserva el turno (puede echarla o pasar).
    function draw(st, p, rand = Math.random) {
      const before = st.reshuffles, c = takeCard(st, rand);
      const res = { p, card: c, keep: false, reshuffled: st.reshuffles > before };
      if (!c) { st.drawn = null; st.turn = next(st, p); return res; }
      st.hands[p].push(c);
      if (playable(st, c)) { st.drawn = c.id; res.keep = true; } else { st.drawn = null; st.turn = next(st, p); }
      return res;
    }
    function pass(st) { st.drawn = null; st.turn = next(st, st.turn); }
    function cpuChoose(st, p, rand = Math.random) {
      const options = legal(st, p);
      if (!options.length) return null;
      const h = st.hands[p], cnt = [0, 0, 0, 0];
      for (const c of h) if (c.c < 4) cnt[c.c]++;
      const nxt = st.hands[next(st, p)].length;
      let best = null, bs = -1e9;
      for (const c of options) {
        let s = rand() * 6;
        if (c.k === WILD) s += (h.length <= 2 || nxt <= 2) ? 10 : -25; // el comodín se guarda para los apuros
        else {
          s += cnt[c.c] * 2 + (c.k <= 9 ? c.k * 0.3 : 0);
          if (c.k === SKIP || c.k === DRAW2) s += nxt <= 3 ? 30 : 8;
        }
        if (s > bs) { bs = s; best = c; }
      }
      let color = 0, m = -1;
      for (let k = 0; k < 4; k++) {
        const n = h.filter(c => c.id !== best.id && c.c === k).length + rand() * 0.6;
        if (n > m) { m = n; color = k; }
      }
      return { card: best, color };
    }
    return { newDeck, create, playable, legal, play, draw, pass, cpuChoose, shuffle };
  })();

  // ===================== dibujo de cartas por código =====================
  const CW = 70, CH = 100;
  const sprites = {};

  function shapePath(c, kind, cx, cy, r) {
    c.beginPath();
    if (kind === 0) { // corazón
      c.moveTo(cx, cy + r * 0.95);
      c.bezierCurveTo(cx + r * 1.35, cy + r * 0.05, cx + r * 0.95, cy - r * 0.95, cx, cy - r * 0.38);
      c.bezierCurveTo(cx - r * 0.95, cy - r * 0.95, cx - r * 1.35, cy + r * 0.05, cx, cy + r * 0.95);
    } else if (kind === 1) { // gota
      c.moveTo(cx, cy - r);
      c.bezierCurveTo(cx + r * 0.95, cy + r * 0.1, cx + r * 0.85, cy + r, cx, cy + r);
      c.bezierCurveTo(cx - r * 0.85, cy + r, cx - r * 0.95, cy + r * 0.1, cx, cy - r);
    } else if (kind === 2) { // hoja
      c.moveTo(cx - r, cy + r * 0.7);
      c.quadraticCurveTo(cx - r * 0.95, cy - r * 0.95, cx + r, cy - r * 0.95);
      c.quadraticCurveTo(cx + r * 0.95, cy + r * 0.95, cx - r, cy + r * 0.7);
    } else { // estrella
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r * 1.08;
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
    }
    c.closePath();
  }
  function wheel(x, cx, cy, r) {
    for (let q = 0; q < 4; q++) {
      x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, q * TAU / 4 - Math.PI / 2, (q + 1) * TAU / 4 - Math.PI / 2); x.closePath();
      x.fillStyle = COL[q]; x.fill();
    }
    x.lineWidth = 1.5; x.strokeStyle = '#fff';
    x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx + r, cy); x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); x.stroke();
    x.beginPath(); x.arc(cx - r * 0.35, cy - r * 0.4, r * 0.28, 0, TAU); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
  }
  function skipIcon(x, cx, cy, r, color, lw) {
    x.lineWidth = lw; x.strokeStyle = color; x.lineCap = 'round';
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke();
    x.beginPath(); x.moveTo(cx - r * 0.7, cy + r * 0.7); x.lineTo(cx + r * 0.7, cy - r * 0.7); x.stroke();
  }
  function paintCorner(x, c, k) {
    const cx = 12, cy = 15;
    if (k === WILD) { x.beginPath(); x.arc(cx, cy + 3, 5.5, 0, TAU); x.clip(); wheel(x, cx, cy + 3, 5.5); return; }
    if (k <= 9) K.text(x, String(k), cx, cy, { size: 15, weight: 800, color: '#fff', stroke: COL_DK[c], strokeW: 3 });
    else if (k === SKIP) skipIcon(x, cx, cy, 5, '#fff', 2.2);
    else K.text(x, '+2', cx, cy, { size: 13, weight: 800, color: '#fff', stroke: COL_DK[c], strokeW: 3 });
    shapePath(x, c, cx, cy + 15, 5); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 1; x.strokeStyle = COL_DK[c]; x.stroke();
  }
  function paintFace(x, c, k) {
    const wild = k === WILD;
    K.rr(x, 0, 0, CW, CH, 9); x.fillStyle = '#fffdf4'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#c9bd9c'; x.stroke();
    K.rr(x, 4, 4, CW - 8, CH - 8, 6);
    if (wild) { const gr = x.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#46427a'); gr.addColorStop(1, '#14122b'); x.fillStyle = gr; }
    else { const gr = x.createLinearGradient(4, 4, CW - 4, CH - 4); gr.addColorStop(0, COL_HI[c]); gr.addColorStop(0.5, COL[c]); gr.addColorStop(1, COL_DK[c]); x.fillStyle = gr; }
    x.fill();
    x.save(); K.rr(x, 4, 4, CW - 8, CH - 8, 6); x.clip();
    x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(4, 4); x.lineTo(48, 4); x.lineTo(4, 62); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.11)';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { if ((i + j) % 2) continue; x.beginPath(); x.arc(10 + i * 12.5, 12 + j * 13, 2.2, 0, TAU); x.fill(); }
    x.restore();
    // medallón central
    const mx = CW / 2, my = CH / 2;
    x.beginPath(); x.arc(mx, my, 24, 0, TAU);
    const mg = x.createRadialGradient(mx - 7, my - 9, 3, mx, my, 24); mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, '#efe8d2');
    x.fillStyle = mg; x.fill(); x.lineWidth = 3; x.strokeStyle = wild ? '#ffd23f' : COL_DK[c]; x.stroke();
    if (wild) wheel(x, mx, my, 17);
    else if (k <= 9) {
      K.text(x, String(k), mx, my + 1, { size: 36, weight: 800, color: COL[c], stroke: '#fff', strokeW: 3 });
      if (k === 6 || k === 9) { x.fillStyle = COL_DK[c]; x.fillRect(mx - 7, my + 17, 14, 2.5); }
    } else if (k === SKIP) skipIcon(x, mx, my, 14, COL_DK[c], 5);
    else {
      for (const [dx, rot, fill] of [[-6, -0.22, COL[c]], [6, 0.2, COL_HI[c]]]) {
        x.save(); x.translate(mx + dx, my - 5); x.rotate(rot); K.rr(x, -7, -10, 14, 20, 3); x.fillStyle = fill; x.fill(); x.lineWidth = 1.5; x.strokeStyle = COL_DK[c]; x.stroke(); x.restore();
      }
      K.text(x, '+2', mx, my + 14, { size: 14, weight: 800, color: COL_DK[c], stroke: '#fff', strokeW: 3 });
    }
    if (k > 9) K.text(x, k === SKIP ? 'SALTA' : k === DRAW2 ? 'ROBA 2' : 'COMODÍN', mx + 1, CH - 13, { size: 9, weight: 800, color: '#fff', stroke: wild ? '#14122b' : COL_DK[c], strokeW: 3 });
    // esquinas (la de abajo, girada)
    x.save(); paintCorner(x, c, k); x.restore();
    x.save(); x.translate(CW, CH); x.rotate(Math.PI); paintCorner(x, c, k); x.restore();
  }
  function paintBack(x) {
    K.rr(x, 0, 0, CW, CH, 9); x.fillStyle = '#fffdf4'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#c9bd9c'; x.stroke();
    K.rr(x, 4, 4, CW - 8, CH - 8, 6);
    const gr = x.createLinearGradient(4, 4, CW - 4, CH - 4); gr.addColorStop(0, '#6a4be0'); gr.addColorStop(1, '#2a1a7a'); x.fillStyle = gr; x.fill();
    x.save(); K.rr(x, 4, 4, CW - 8, CH - 8, 6); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1;
    for (let i = -CH; i < CW + CH; i += 10) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + CH, CH); x.moveTo(i + CH, 0); x.lineTo(i, CH); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(4, 4); x.lineTo(46, 4); x.lineTo(4, 60); x.closePath(); x.fill();
    x.restore();
    x.beginPath(); x.arc(CW / 2, CH / 2, 19, 0, TAU); x.fillStyle = '#ffd23f'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#ff9f1c'; x.stroke();
    shapePath(x, 3, CW / 2, CH / 2 + 1, 11); x.fillStyle = '#e8590c'; x.fill();
    x.beginPath(); x.arc(CW / 2 - 9, CH / 2 - 10, 4, 0, TAU); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
  }
  function getSprite(c, k) {
    const key = k === BACK ? 'b' : c + '-' + k;
    if (sprites[key]) return sprites[key];
    const cv = document.createElement('canvas'); cv.width = CW * 2; cv.height = CH * 2;
    const x = cv.getContext('2d'); x.scale(2, 2);
    if (k === BACK) paintBack(x); else paintFace(x, c, k);
    sprites[key] = cv;
    return cv;
  }
  function drawCard(ctx, c, k, x, y, o = {}) {
    ctx.save();
    ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.scale || 1) * (o.sx === undefined ? 1 : o.sx), o.scale || 1);
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.shadow !== false) { K.rr(ctx, -CW / 2 + 2, -CH / 2 + 4, CW, CH, 9); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); }
    if (o.glow) { K.rr(ctx, -CW / 2 - 3, -CH / 2 - 3, CW + 6, CH + 6, 12); ctx.lineWidth = 4; ctx.strokeStyle = o.glow; ctx.stroke(); }
    ctx.drawImage(getSprite(c, k), -CW / 2, -CH / 2, CW, CH);
    if (o.dim) { K.rr(ctx, -CW / 2, -CH / 2, CW, CH, 9); ctx.fillStyle = `rgba(20,30,40,${o.dim})`; ctx.fill(); }
    ctx.restore();
  }

  // ===================== mesa de fieltro =====================
  let tableCache = null;
  function tableImage() {
    if (tableCache) return tableCache;
    const cv = document.createElement('canvas'); cv.width = K.W * 2; cv.height = K.H * 2;
    const x = cv.getContext('2d'); x.scale(2, 2);
    const wood = x.createLinearGradient(0, 0, 0, K.H); wood.addColorStop(0, '#8a5a2b'); wood.addColorStop(1, '#5a3414');
    x.fillStyle = wood; x.fillRect(0, 0, K.W, K.H);
    let n = 11; const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    x.strokeStyle = 'rgba(40,20,5,.25)'; x.lineWidth = 1;
    for (let i = 0; i < 40; i++) { const y = rnd() * K.H; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(250, y + rnd() * 8 - 4, 550, y + rnd() * 8 - 4, K.W, y + rnd() * 6 - 3); x.stroke(); }
    x.save(); K.rr(x, 12, 12, K.W - 24, K.H - 24, 18); x.clip();
    const g = x.createRadialGradient(400, 235, 40, 400, 250, 520);
    g.addColorStop(0, '#34a96a'); g.addColorStop(0.6, '#1f8050'); g.addColorStop(1, '#0e4a2d');
    x.fillStyle = g; x.fillRect(0, 0, K.W, K.H);
    for (let i = 0; i < 2800; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; x.fillRect(rnd() * K.W, rnd() * K.H, 1.6, 1.6); }
    x.setLineDash([12, 9]); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.2)';
    x.beginPath(); x.ellipse(400, 236, 300, 104, 0, 0, TAU); x.stroke(); x.setLineDash([]);
    x.globalAlpha = 0.09; x.fillStyle = '#fff';
    [[132, 190, 0], [668, 190, 1], [132, 286, 2], [668, 286, 3]].forEach(([px, py, kind]) => { shapePath(x, kind, px, py, 20); x.fill(); });
    x.restore();
    x.lineWidth = 3; x.strokeStyle = 'rgba(255,210,140,.55)'; K.rr(x, 12, 12, K.W - 24, K.H - 24, 18); x.stroke();
    x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.35)'; K.rr(x, 9, 9, K.W - 18, K.H - 18, 20); x.stroke();
    tableCache = cv;
    return cv;
  }

  // ===================== estado y geometría =====================
  const DRAW = { x: 328, y: 232 }, DISC = { x: 472, y: 232 }, GEM = { x: 596, y: 232 };
  const HAND_Y = 432, HAND_W = 540, HS = 0.94;
  const OPP_X = [[400], [250, 550], [140, 400, 650]];
  const OPP_Y = 122, OPP_S = 0.46;
  const cardRot = id => (((id * 37) % 23) - 11) * 0.018;
  const cmpCards = (a, b) => a.c - b.c || a.k - b.k;

  function loadPrefs() {
    const [m, r] = String(K.store.get(PREF_KEY, '1,2')).split(',').map(Number);
    return { mode: m === 2 ? 2 : 1, rivals: K.clamp(r || 2, 1, 3) };
  }
  const RIVALS = [
    { name: 'Búho', mascot: 'buho' }, { name: 'Robi', mascot: 'robot' }, { name: 'Mimi', mascot: 'gato' }
  ];
  function makePlayers(mode, rivals) {
    if (mode === 2) return [{ name: 'Bruno', mascot: 'bruno', human: true }, { name: 'Vega', mascot: 'vega', human: true }];
    return [{ name: 'Tú', mascot: 'bruno', human: true }].concat(RIVALS.slice(0, rivals).map(r => Object.assign({ human: false }, r)));
  }
  function cardName(card, col) {
    if (card.k === WILD) return `Comodín de color (${COLORS[col]})`;
    const n = card.k <= 9 ? String(card.k) : card.k === SKIP ? 'Salta turno' : 'Roba 2';
    return `${n} ${COLORS[card.c].toLowerCase()}`;
  }
  function flash(s, str, secs = 1.8) { s.msg = str; s.msgT = secs; }

  function handPos(n, i) {
    const mid = (n - 1) / 2, norm = Math.max(mid, 1), d = i - mid;
    const sp = n > 1 ? Math.min(CW + 4, (HAND_W - CW) / (n - 1)) : 0;
    return { x: 400 + d * sp, y: HAND_Y + Math.pow(d / norm, 2) * Math.min(10, 2 * n), rot: (d / norm) * Math.min(0.22, 0.035 * n), sp };
  }
  function layout(s) {
    const n = s.players.length;
    const me = s.mode === 2 ? Math.max(0, s.viewer) : 0;
    const faceUp = !(s.mode === 2 && s.viewer < 0);
    const others = []; for (let k = 1; k < n; k++) others.push((me + k) % n);
    return { me, faceUp, others };
  }
  const shownCount = (s, p) => Math.max(0, s.st.hands[p].length - s.hold[p]);
  function viewHand(s, p) { return s.st.hands[p].slice(0, shownCount(s, p)).sort(cmpCards); }
  function oppPos(L, p) { const j = L.others.indexOf(p); return { x: OPP_X[L.others.length - 1][j], y: OPP_Y, rot: 0, scale: OPP_S }; }
  function slotPos(s, p, nTotal, idx) {
    const L = layout(s);
    if (p === L.me) { const hp = handPos(nTotal, idx); return { x: hp.x, y: hp.y, rot: hp.rot, scale: HS }; }
    return oppPos(L, p);
  }
  function slotX(s, p) { return slotPos(s, p, 1, 0).x; }
  const isHumanTurn = s => s.players[s.st.turn].human;
  function canAct(s) {
    return s.phase === 'play' && !s.closing && !s.flights.length && !s.cont && !s.wild && isHumanTurn(s) && s.st.over < 0 && (s.mode === 1 || s.viewer === s.st.turn);
  }
  function moodOf(s, p) {
    if (s.react[p] > 0) return s.reactMood[p];
    return s.st && s.st.hands[p].length === 1 ? 'wow' : 'happy';
  }
  function react(s, p, mood, secs) { s.react[p] = secs; s.reactMood[p] = mood; }

  function addFlight(s, f) { f.t = 0; f.delay = f.delay || 0; f.dur = f.dur || 0.4; s.flights.push(f); }

  // ===================== flujo de la partida =====================
  function newState(s) {
    s.st = null; s.hold = []; s.react = []; s.reactMood = []; s.flights = []; s.cont = null; s.wild = null; s.hiddenId = -1;
    s.closing = false; s.topHold = false; s.viewer = 0; s.msg = ''; s.msgT = 0; s.think = 99; s.cur = 0; s.kbd = false; s.hover = -1;
    s.lift = {}; s.shakeId = -1; s.shakeT = 0; s.pulse = 0; s.pileShake = 0; s.phase = 'menu';
  }
  function setupGame(s, st) {
    const n = st.n;
    s.st = st; s.hold = Array(n).fill(0); s.react = Array(n).fill(0); s.reactMood = Array(n).fill('happy');
    s.flights = []; s.cont = null; s.wild = null; s.hiddenId = -1; s.closing = false; s.topHold = false; s.lift = {};
  }
  function startGame(s, g) {
    K.store.set(PREF_KEY, `${s.mode},${s.rivals}`);
    s.players = makePlayers(s.mode, s.rivals);
    const st = Engine.create(s.players.length, Math.random);
    setupGame(s, st);
    const n = st.n;
    s.hold = Array(n).fill(HAND0); s.topHold = true; s.phase = 'deal';
    s.viewer = s.mode === 2 ? -1 : 0; s.msg = ''; s.msgT = 0; s.think = 99; s.cur = 0; s.kbd = false;
    // reparto animado: una carta a cada jugador por turnos
    const total = HAND0 * n, step = 0.075;
    for (let i = 0; i < total; i++) {
      const p = i % n, slot = Math.floor(i / n);
      addFlight(s, {
        c: 0, k: BACK, from: { x: DRAW.x, y: DRAW.y, rot: 0, scale: 1 }, to: slotPos(s, p, HAND0, slot),
        delay: 0.25 + i * step, dur: 0.38,
        onDone: () => { s.hold[p]--; if (i % 2 === 0) g.sound.play('tick'); }
      });
    }
    addFlight(s, {
      c: st.top.c, k: st.top.k, from: { x: DRAW.x, y: DRAW.y, rot: 0, scale: 1 }, to: { x: DISC.x, y: DISC.y, rot: cardRot(st.top.id), scale: 1 },
      delay: 0.45 + total * step, dur: 0.45, flip: true,
      onDone: () => { s.topHold = false; s.pulse = 0.7; g.sound.play('pop'); s.phase = 'play'; beginTurn(s, g); }
    });
    g.sound.play('good');
    g.say(s.mode === 2 ? 'Dos jugadores. Reparto de cartas.' : `Un jugador contra ${s.rivals} ordenador${s.rivals > 1 ? 'es' : ''}. Reparto de cartas.`);
  }

  function beginTurn(s, g) {
    const st = s.st;
    s.cont = null;
    if (st.over >= 0) { endRound(s, g); return; }
    const p = st.turn, pl = s.players[p];
    if (pl.human) {
      if (s.mode === 2 && s.viewer !== p) { s.phase = 'pass'; s.kbd = false; return; }
      s.phase = 'play';
      const hv = viewHand(s, p);
      let at = st.drawn !== null ? hv.findIndex(c => c.id === st.drawn) : hv.findIndex(c => Engine.playable(st, c));
      s.cur = Math.max(0, at);
      if (st.drawn !== null) g.say('La carta robada sirve. Échala o pasa.');
      else if (!Engine.legal(st, p).length) g.say('No tienes carta que sirva. Roba una.');
    } else { s.phase = 'play'; s.think = 0.8 + Math.random() * 0.7; }
  }
  function readyPass(s, g) {
    if (s.phase !== 'pass') return;
    s.viewer = s.st.turn; s.phase = 'play'; g.sound.play('good');
    beginTurn(s, g);
    g.say(`Turno de ${s.players[s.st.turn].name}.`);
  }

  function fromPos(s, p, card) {
    const L = layout(s);
    if (p === L.me && L.faceUp) {
      const hv = viewHand(s, p), i = Math.max(0, hv.findIndex(c => c.id === card.id)), hp = handPos(hv.length, i);
      return { x: hp.x, y: hp.y - 24, rot: hp.rot, scale: HS };
    }
    return oppPos(L, p);
  }
  function startPlay(s, g, p, card, color) {
    const L = layout(s), human = p === L.me && L.faceUp;
    const from = fromPos(s, p, card);
    s.hiddenId = human ? card.id : -1; s.wild = null;
    addFlight(s, {
      c: card.c, k: card.k, from, to: { x: DISC.x, y: DISC.y, rot: cardRot(card.id), scale: 1 }, dur: 0.42, flip: !human,
      onDone: () => landPlay(s, g, p, card, color)
    });
    g.sound.play('whoosh');
  }
  function landPlay(s, g, p, card, color) {
    s.hiddenId = -1;
    const st = s.st, res = Engine.play(st, p, card, color, Math.random);
    if (!res) { beginTurn(s, g); return; }
    s.pulse = 0.7;
    g.sound.play(card.k === WILD ? 'great' : 'pop');
    g.fx.burst(DISC.x, DISC.y, { colors: card.c < 4 ? [COL[card.c], COL_HI[card.c], '#fff'] : COL, count: 12, speed: 110, size: 6, life: 0.7 });
    const nm = s.players[p].name;
    let line = `${nm}: ${cardName(card, st.col)}`;
    if (st.over >= 0) { endRound(s, g); return; }
    if (card.k === WILD) { react(s, p, 'cheer', 1.4); line = `${nm === 'Tú' ? 'Tú eliges' : nm + ' elige'} el color ${COLORS[st.col].toLowerCase()}`; }
    if (res.effect === 'skip') {
      line += ` · ${s.players[res.victim].name === 'Tú' ? '¡Tú pierdes' : '¡' + s.players[res.victim].name + ' pierde'} el turno!`;
      react(s, res.victim, 'sad', 1.8); react(s, p, 'cheer', 1.4); g.sound.play('bad');
    } else if (res.effect === 'draw2') {
      line += ` · ${s.players[res.victim].name === 'Tú' ? '¡Tú robas' : '¡' + s.players[res.victim].name + ' roba'} ${res.drawn.length}!`;
      react(s, res.victim, 'sad', 1.8); react(s, p, 'cheer', 1.4);
      const v = res.victim;
      s.hold[v] += res.drawn.length;
      res.drawn.forEach((c, i) => {
        const n = st.hands[v].length, idx = n - s.hold[v] + i;
        const L = layout(s), faceUp = v === L.me && L.faceUp;
        addFlight(s, {
          c: faceUp ? c.c : 0, k: faceUp ? c.k : BACK, from: { x: DRAW.x, y: DRAW.y, rot: 0, scale: 1 }, to: slotPos(s, v, n, Math.min(idx, n - 1)),
          delay: 0.3 + i * 0.28, dur: 0.4, onDone: () => { s.hold[v]--; g.sound.play('pop'); }
        });
      });
    }
    if (res.reshuffled) line += ' · Se barajan las cartas';
    flash(s, line, 2.2);
    if (st.hands[p].length === 1) { react(s, p, 'wow', 2.2); g.fx.float(slotX(s, p), 150, '¡Última carta!', '#ffd23f', 26); g.say(`${nm}: última carta.`); }
    s.cont = () => beginTurn(s, g);
  }
  function startDraw(s, g, p) {
    const st = s.st, res = Engine.draw(st, p, Math.random);
    if (res.reshuffled) { flash(s, 'Se barajan las cartas del descarte', 1.8); g.sound.play('whoosh'); }
    if (!res.card) { flash(s, 'No quedan cartas: ¡pasas!', 1.8); g.sound.play('bad'); s.cont = () => beginTurn(s, g); return; }
    const L = layout(s), faceUp = p === L.me && L.faceUp, n = st.hands[p].length;
    s.hold[p]++;
    addFlight(s, {
      c: faceUp ? res.card.c : 0, k: faceUp ? res.card.k : BACK, from: { x: DRAW.x, y: DRAW.y, rot: 0, scale: 1 }, to: slotPos(s, p, n, n - 1), dur: 0.42, flip: false,
      onDone: () => { s.hold[p]--; g.sound.play('pop'); s.cont = () => beginTurn(s, g); }
    });
    if (!s.players[p].human || s.mode === 2) flash(s, `${s.players[p].name} roba una carta`, 1.4);
    g.sound.play('whoosh');
  }
  function cpuAct(s, g) {
    const st = s.st, p = st.turn;
    s.think = 99;
    const ch = Engine.cpuChoose(st, p, Math.random);
    if (ch) startPlay(s, g, p, ch.card, ch.color);
    else if (st.drawn !== null) { Engine.pass(st); beginTurn(s, g); }
    else startDraw(s, g, p);
  }

  function humanPlay(s, g, card) {
    if (!card || !canAct(s)) return;
    const st = s.st, p = st.turn;
    if (!Engine.legal(st, p).some(c => c.id === card.id)) {
      g.sound.play('bad'); s.shakeId = card.id; s.shakeT = 0.35;
      flash(s, st.drawn !== null ? 'Solo puedes echar la carta que has robado' : 'Esa carta no sirve: mira el color o el número', 1.8);
      return;
    }
    if (card.k === WILD) { s.wild = { card, sel: 0 }; g.sound.play('good'); g.say('Elige el nuevo color.'); return; }
    startPlay(s, g, p, card, -1);
  }
  function humanDraw(s, g) {
    if (!canAct(s)) return;
    const st = s.st, p = st.turn;
    if (st.drawn !== null) { Engine.pass(st); flash(s, `${s.players[p].name} pasa`, 1.2); g.sound.play('click'); beginTurn(s, g); return; }
    if (Engine.legal(st, p).length) { g.sound.play('bad'); s.pileShake = 0.35; flash(s, '¡Tienes una carta que sirve! Échala', 1.8); return; }
    startDraw(s, g, p);
  }
  function chooseColor(s, g, col) {
    if (!s.wild) return;
    startPlay(s, g, s.st.turn, s.wild.card, col);
  }

  function endRound(s, g) {
    if (s.closing) return;
    const st = s.st, w = st.over;
    s.closing = true; s.phase = 'play'; s.flights = []; s.cont = null; s.wild = null;
    s.players.forEach((pl, i) => react(s, i, i === w ? 'cheer' : 'sad', 99));
    const mine = s.mode === 1 && w === 0;
    flash(s, mine ? '¡Te has quedado sin cartas!' : `¡${s.players[w].name} se ha quedado sin cartas!`, 99);
    g.sound.play(mine || s.mode === 2 ? 'great' : 'bad');
    g.say(`${s.players[w].name} se ha quedado sin cartas.`);
    g.after(2.3, () => finishMatch(s, g));
  }
  function finishMatch(s, g) {
    const st = s.st, w = st.over, name = s.players[w].name;
    if (s.mode === 2) {
      const left = st.hands[1 - w].length;
      g.finish({ title: `¡Gana ${name}!`, subtitle: `${name} se ha quedado sin cartas. ¡Qué buena partida!`, stars: 3, stats: [[`Cartas de ${s.players[1 - w].name}`, left]], win: true });
    } else if (w === 0) {
      const total = K.store.num(WINS_KEY, 0) + 1;
      g.finish({ title: '¡Te has quedado sin cartas!', subtitle: s.rivals > 1 ? `¡Has ganado a ${s.rivals} rivales!` : '¡Has ganado a Búho! Prueba con más rivales.', stars: s.rivals >= 2 ? 3 : 2, score: total, scoreLabel: 'Victorias', stats: [['Rivales', s.rivals]], win: true });
    } else {
      g.finish({ title: '¡Casi!', subtitle: `${name} se ha quedado sin cartas primero. ¡Revancha!`, stars: 1, stats: [['Tus cartas', st.hands[0].length], ['Rivales', s.rivals]], win: false });
    }
  }

  // ===================== interfaz =====================
  function banner(ctx, str, y) {
    ctx.save();
    let size = 20; ctx.font = `700 ${size}px ${K.FONT}`;
    while (size > 14 && ctx.measureText(str).width > 560) { size--; ctx.font = `700 ${size}px ${K.FONT}`; }
    const w = Math.min(600, ctx.measureText(str).width + 44);
    K.rr(ctx, K.W / 2 - w / 2, y - 18, w, 36, 18); ctx.fillStyle = 'rgba(10,25,15,.7)'; ctx.fill();
    ctx.restore();
    K.text(ctx, str, K.W / 2, y + 1, { size, weight: 700, color: '#fff6dc' });
  }
  function bannerText(s) {
    if (s.msgT > 0 && s.msg) return s.msg;
    const st = s.st;
    if (s.phase === 'deal') return 'Repartiendo las cartas…';
    if (s.closing) return '';
    const p = st.turn, pl = s.players[p];
    if (!pl.human) return `${pl.name} está pensando…`;
    if (s.wild) return 'Elige el nuevo color';
    const who = s.mode === 2 ? `Turno de ${pl.name}` : 'Tu turno';
    if (st.drawn !== null) return `${who}: ¡esa carta sirve! Échala o pasa (D)`;
    if (!Engine.legal(st, p).length) return `${who}: no tienes carta que sirva. ¡Roba una! (D)`;
    return `${who}: elige una carta`;
  }

  function drawMenu(ctx, s, g) {
    K.panel(ctx, 120, 46, 560, 424, { fill: 'rgba(255,248,230,.96)' });
    K.text(ctx, 'Cartas de colores', 400, 92, { size: 36, color: '#7a2a0a', weight: 800 });
    drawCard(ctx, 0, 7, 188, 92, { scale: 0.62, rot: -0.2 }); drawCard(ctx, 3, DRAW2, 612, 92, { scale: 0.62, rot: 0.2 });
    const focus = (x, y, w, h) => { K.rr(ctx, x - 5, y - 5, w + 10, h + 10, 22); ctx.lineWidth = 4; ctx.strokeStyle = '#ff8f00'; ctx.stroke(); };
    const pick1 = (row, fn) => () => { s.row = row; fn(); g.sound.play('click'); };
    K.text(ctx, 'Jugadores', 150, 160, { size: 22, color: '#5b3a14', align: 'left', weight: 700 });
    [['👤 1 jugador', 1], ['👥 2 jugadores', 2]].forEach(([label, mode], i) => {
      const x = 290 + i * 200;
      g.ui.button('mode' + mode, x, 130, 186, 58, label, { color: '#2f9e44', selected: s.mode === mode, size: 22, onClick: pick1(0, () => { s.mode = mode; }) });
      if (s.row === 0 && s.mode === mode) focus(x, 130, 186, 58);
    });
    K.text(ctx, 'Rivales', 150, 240, { size: 22, color: s.mode === 2 ? '#a89878' : '#5b3a14', align: 'left', weight: 700 });
    [1, 2, 3].forEach((n, i) => {
      const x = 290 + i * 131;
      g.ui.button('riv' + n, x, 210, 118, 58, n === 1 ? '🤖 1' : '🤖 ' + n, { color: ['#4dabf7', '#7950f2', '#e64980'][i], selected: s.mode === 1 && s.rivals === n, disabled: s.mode === 2, size: 24, onClick: pick1(1, () => { s.rivals = n; }) });
      if (s.row === 1 && s.mode === 1 && s.rivals === n) focus(x, 210, 118, 58);
    });
    K.text(ctx, s.mode === 2 ? 'Bruno y Vega se turnan el teclado' : 'Elige contra cuántos ordenadores juegas', 400, 292, { size: 18, color: '#7a5a2a', weight: 600 });
    g.ui.button('go', 230, 316, 340, 66, '▶ ¡A jugar!', { color: '#f76707', size: 32, onClick: () => startFromMenu(s, g) });
    if (s.row === 2) focus(230, 316, 340, 66);
    K.text(ctx, 'Echa una carta del mismo color o número. ¡Quédate sin cartas!', 400, 414, { size: 16, color: '#5b3a14', weight: 600 });
    K.text(ctx, '← → elegir · ↑ ↓ cambiar de fila · Enter empezar', 400, 442, { size: 16, color: '#7a5a2a' });
  }
  function startFromMenu(s, g) { startGame(s, g); }

  function drawOpponent(ctx, s, g, L, p) {
    const pos = oppPos(L, p), x = pos.x, pl = s.players[p], n = shownCount(s, p);
    const active = s.st.turn === p && !s.closing && s.phase === 'play';
    if (active) { ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,224,90,${0.65 + 0.3 * Math.sin(g.t * 7)})`; ctx.beginPath(); ctx.arc(x, 40, 33, 0, TAU); ctx.stroke(); ctx.restore(); }
    A.mascot(ctx, pl.mascot, x, 40, 26, { mood: moodOf(s, p), t: g.t + p, look: 0.3 });
    const label = `${pl.name} · ${n}`;
    K.rr(ctx, x - 48, 70, 96, 22, 11); ctx.fillStyle = active ? 'rgba(255,200,40,.92)' : 'rgba(10,25,15,.55)'; ctx.fill();
    K.text(ctx, label, x, 82, { size: 14, weight: 700, color: active ? '#3a2a00' : '#fff' });
    const m = Math.min(n, 10), sp = m > 1 ? Math.min(14, 120 / (m - 1)) : 0;
    for (let i = 0; i < m; i++) drawCard(ctx, 0, BACK, x + (i - (m - 1) / 2) * sp, OPP_Y, { scale: OPP_S, rot: (i - (m - 1) / 2) * 0.03, shadow: false });
    if (n === 1) K.text(ctx, '¡Última!', x + 58, 118, { size: 15, weight: 800, color: '#ffd23f', stroke: '#5a2a00', strokeW: 4 });
  }
  function drawPiles(ctx, s, g) {
    const st = s.st, held = s.hold.reduce((a, b) => a + b, 0) + (s.topHold ? 1 : 0);
    const count = st.draw.length + held;
    const acting = canAct(s), needDraw = acting && st.drawn === null && !Engine.legal(st, st.turn).length;
    const shake = s.pileShake > 0 ? Math.sin(s.pileShake * 60) * 4 : 0;
    const layers = Math.min(5, Math.ceil(count / 12));
    for (let i = layers - 1; i >= 0; i--) drawCard(ctx, 0, BACK, DRAW.x + shake - i * 0.8, DRAW.y - i * 1.6, { shadow: i === layers - 1 });
    if (!layers) { K.rr(ctx, DRAW.x - CW / 2, DRAW.y - CH / 2, CW, CH, 9); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.stroke(); ctx.setLineDash([]); }
    if (needDraw || (acting && st.drawn !== null)) {
      ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,224,90,${0.55 + 0.4 * Math.sin(g.t * 8)})`;
      K.rr(ctx, DRAW.x - CW / 2 - 4, DRAW.y - CH / 2 - 4, CW + 8, CH + 8, 12); ctx.stroke(); ctx.restore();
    }
    K.text(ctx, st.drawn !== null && acting ? 'Pasar (D)' : `Mazo · ${count}`, DRAW.x, DRAW.y + CH / 2 + 17, { size: 15, weight: 700, color: '#eafff0' });
    // descarte: las últimas cartas apiladas
    const from = Math.max(0, st.disc.length - 3 - (s.topHold ? 1 : 0)), to = st.disc.length - (s.topHold ? 1 : 0);
    for (let i = from; i < to; i++) drawCard(ctx, st.disc[i].c, st.disc[i].k, DISC.x, DISC.y, { rot: cardRot(st.disc[i].id) });
    K.text(ctx, 'Descarte', DISC.x, DISC.y + CH / 2 + 17, { size: 15, weight: 700, color: '#eafff0' });
    // color vigente
    if (!s.topHold) {
      const pulse = 1 + Math.max(0, s.pulse) * 0.35;
      ctx.save(); ctx.translate(GEM.x, GEM.y); ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.arc(0, 0, 33, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -2, 31, 0, TAU);
      const gr = ctx.createRadialGradient(-10, -14, 4, 0, 0, 34); gr.addColorStop(0, COL_HI[st.col]); gr.addColorStop(1, COL[st.col]);
      ctx.fillStyle = gr; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
      shapePath(ctx, st.col, 0, -2, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = COL_DK[st.col]; ctx.stroke();
      ctx.restore();
      K.text(ctx, `Color: ${COLORS[st.col]}`, GEM.x, GEM.y + 52, { size: 16, weight: 800, color: '#fff', stroke: COL_DK[st.col], strokeW: 4 });
    }
  }
  function drawMe(ctx, s, g, L) {
    const p = L.me, pl = s.players[p], n = shownCount(s, p);
    const active = canAct(s) && s.st.turn === p;
    if (active) { ctx.save(); ctx.lineWidth = 5; ctx.strokeStyle = `rgba(255,224,90,${0.65 + 0.3 * Math.sin(g.t * 7)})`; ctx.beginPath(); ctx.arc(46, 338, 33, 0, TAU); ctx.stroke(); ctx.restore(); }
    A.mascot(ctx, pl.mascot, 46, 338, 26, { mood: moodOf(s, p), t: g.t, look: -0.2 });
    K.rr(ctx, 8, 370, 76, 22, 11); ctx.fillStyle = active ? 'rgba(255,200,40,.92)' : 'rgba(10,25,15,.55)'; ctx.fill();
    K.text(ctx, `${pl.name} · ${n}`, 46, 382, { size: 14, weight: 700, color: active ? '#3a2a00' : '#fff' });
  }
  function drawHand(ctx, s, g, L) {
    const hv = viewHand(s, L.me), n = hv.length;
    const acting = canAct(s) && s.st.turn === L.me;
    const ok = acting ? new Set(Engine.legal(s.st, L.me).map(c => c.id)) : null;
    hv.forEach((card, i) => {
      if (card.id === s.hiddenId) return;
      const hp = handPos(n, i);
      let x = hp.x;
      if (card.id === s.shakeId && s.shakeT > 0) x += Math.sin(s.shakeT * 70) * 4;
      const lift = s.lift[card.id] || 0, sel = acting && (s.kbd ? s.cur === i : s.hover === i);
      const o = { scale: HS, rot: hp.rot * (1 - Math.min(1, lift / 26)) };
      if (acting) { o.dim = ok.has(card.id) ? 0 : 0.34; if (ok.has(card.id) && sel) o.glow = '#fff3a0'; else if (ok.has(card.id)) o.glow = 'rgba(255,230,90,.75)'; }
      if (L.faceUp) drawCard(ctx, card.c, card.k, x, hp.y - lift, o); else drawCard(ctx, 0, BACK, x, hp.y, o);
    });
  }
  function drawFlights(ctx, s) {
    for (const f of s.flights) {
      if (f.t < f.delay) continue;
      const u = K.clamp((f.t - f.delay) / f.dur, 0, 1), e = K.easeOutCubic(u);
      const x = f.from.x + (f.to.x - f.from.x) * e, y = f.from.y + (f.to.y - f.from.y) * e - Math.sin(u * Math.PI) * 26;
      const rot = f.from.rot + (f.to.rot - f.from.rot) * e, sc = f.from.scale + (f.to.scale - f.from.scale) * e;
      let c = f.c, k = f.k, sx = 1;
      if (f.flip) { if (u < 0.3) { c = 0; k = BACK; sx = 1 - u / 0.3; } else sx = Math.min(1, (u - 0.3) / 0.25); if (sx < 0.04) sx = 0.04; }
      drawCard(ctx, c, k, x, y, { scale: sc, rot, sx });
    }
  }
  function drawWild(ctx, s, g) {
    ctx.save(); ctx.fillStyle = 'rgba(5,30,15,.55)'; ctx.fillRect(0, 0, K.W, K.H); ctx.restore();
    K.panel(ctx, 160, 130, 480, 230, { fill: 'rgba(255,248,230,.97)' });
    K.text(ctx, '¡Comodín! Elige el color', 400, 166, { size: 26, color: '#5b3a14', weight: 800 });
    COLORS.forEach((name, i) => {
      const x = 182 + i * 114, y = 192;
      g.ui.button('col' + i, x, y, 100, 120, '', { color: COL[i], selected: s.wild.sel === i, onClick: () => chooseColor(s, g, i) });
      shapePath(ctx, i, x + 50, y + 46, 24); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = COL_DK[i]; ctx.stroke();
      K.text(ctx, name, x + 50, y + 96, { size: 17, weight: 800, color: '#fff', stroke: COL_DK[i], strokeW: 4 });
      K.text(ctx, String(i + 1), x + 14, y + 14, { size: 14, weight: 800, color: '#fff', stroke: COL_DK[i], strokeW: 3 });
      if (s.wild.sel === i) { K.rr(ctx, x - 5, y - 5, 110, 130, 16); ctx.lineWidth = 4; ctx.strokeStyle = '#ff8f00'; ctx.stroke(); }
    });
    K.text(ctx, '← → elegir · Enter confirmar · 1-4 directo', 400, 336, { size: 15, color: '#7a5a2a' });
  }
  function drawPass(ctx, s, g) {
    ctx.fillStyle = 'rgba(6,34,20,.98)'; ctx.fillRect(0, 0, K.W, K.H);
    const pl = s.players[s.st.turn];
    A.mascot(ctx, pl.mascot, 400, 140, 66, { mood: 'happy', t: g.t, wave: true });
    K.text(ctx, '🔄 Pasa el teclado a ' + pl.name, 400, 258, { size: 36, weight: 800, color: '#fff6dc', stroke: '#0b3d26', strokeW: 6 });
    K.text(ctx, 'Que no mire nadie más tus cartas 🙈', 400, 300, { size: 20, weight: 600, color: '#cdeedb' });
    g.ui.button('ready', 220, 340, 360, 76, `✔ ¡Listo, soy ${pl.name}!`, { color: '#f76707', size: 28, onClick: () => readyPass(s, g) });
    K.rr(ctx, 214, 334, 372, 88, 24); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,200,60,${0.6 + 0.35 * Math.sin(g.t * 6)})`; ctx.stroke();
    K.text(ctx, 'Enter o Espacio para continuar', 400, 446, { size: 16, color: '#9fd8b4' });
  }

  function hitHand(s, L, x, y) {
    const hv = viewHand(s, L.me), n = hv.length;
    for (let i = n - 1; i >= 0; i--) {
      const hp = handPos(n, i), lift = s.lift[hv[i].id] || 0;
      if (y < hp.y - CH * HS / 2 - lift - 4 || y > hp.y + CH * HS / 2 + 8) continue;
      const half = Math.min(hp.sp, CW * HS) / 2, l = i === 0 ? CW * HS / 2 : half, r = i === n - 1 ? CW * HS / 2 : half;
      if (x >= hp.x - l && x <= hp.x + r) return i;
    }
    return -1;
  }
  const hitDraw = (x, y) => Math.abs(x - DRAW.x) <= CW / 2 + 4 && Math.abs(y - DRAW.y) <= CH / 2 + 4;

  return K.start({
    id: 'cartas-colores', title: 'Cartas de colores', countdown: false,
    best: { key: WINS_KEY, nameKey: WINS_KEY + 'Name' },
    engine: Engine,
    init: () => {
      const p = loadPrefs();
      const s = { mode: p.mode, rivals: p.rivals, row: 2, engine: Engine, players: makePlayers(p.mode, p.rivals) };
      newState(s);
      s.load = st => { // permite retomar una situación concreta (pruebas)
        s.players = makePlayers(s.mode, s.rivals); setupGame(s, st); s.phase = 'play'; s.viewer = s.mode === 2 ? -1 : 0;
        beginTurn(s, GameKit.current);
      };
      return s;
    },

    update(s, dt, g) {
      s.msgT = Math.max(0, s.msgT - dt); s.pulse = Math.max(0, s.pulse - dt); s.shakeT = Math.max(0, s.shakeT - dt); s.pileShake = Math.max(0, s.pileShake - dt);
      for (let i = 0; i < s.react.length; i++) s.react[i] = Math.max(0, s.react[i] - dt);
      if (s.phase === 'menu') return;
      // elevación suave de las cartas jugables / seleccionadas
      const L = layout(s), hv = viewHand(s, L.me), acting = canAct(s) && s.st.turn === L.me;
      const ok = acting ? new Set(Engine.legal(s.st, L.me).map(c => c.id)) : null;
      hv.forEach((card, i) => {
        const target = acting ? (ok.has(card.id) ? 10 : 0) + (ok.has(card.id) && (s.kbd ? s.cur === i : s.hover === i) ? 18 : 0) : 0;
        const cur = s.lift[card.id] || 0;
        s.lift[card.id] = cur + (target - cur) * Math.min(1, dt * 16);
      });
      // vuelos de cartas
      const done = [];
      for (const f of s.flights) { f.t += dt; if (f.t >= f.delay + f.dur) done.push(f); }
      if (done.length) { s.flights = s.flights.filter(f => !done.includes(f)); for (const f of done) if (f.onDone) f.onDone(); }
      if (s.phase === 'pass' || s.phase === 'deal' || s.closing) return;
      if (!s.flights.length && s.cont) { const fn = s.cont; s.cont = null; fn(); return; }
      if (s.flights.length || s.cont || s.wild || s.st.over >= 0) return;
      if (!isHumanTurn(s)) { s.think -= dt; if (s.think <= 0) cpuAct(s, g); }
    },

    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'menu') {
        if (k === 'Enter' || k === ' ') { startFromMenu(s, g); return; }
        const rows = s.mode === 1 ? [0, 1, 2] : [0, 2];
        if (k === 'ArrowUp' || k === 'ArrowDown') {
          const at = Math.max(0, rows.indexOf(s.row));
          s.row = rows[(at + (k === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length];
        } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
          const d = k === 'ArrowLeft' ? -1 : 1;
          if (s.row === 0) s.mode = s.mode === 1 ? 2 : 1;
          else if (s.row === 1 && s.mode === 1) s.rivals = K.clamp(s.rivals + d, 1, 3);
        } else return;
        g.sound.play('click');
        return;
      }
      if (s.phase === 'pass') { if (k === 'Enter' || k === ' ') readyPass(s, g); return; }
      if (s.closing || s.phase !== 'play') return;
      if (s.wild) {
        if (k === 'ArrowLeft') s.wild.sel = (s.wild.sel + 3) % 4;
        else if (k === 'ArrowRight') s.wild.sel = (s.wild.sel + 1) % 4;
        else if (k === 'Enter' || k === ' ') chooseColor(s, g, s.wild.sel);
        else if (k >= '1' && k <= '4') chooseColor(s, g, Number(k) - 1);
        else if (k === 'Backspace') s.wild = null;
        return;
      }
      if (!canAct(s)) return;
      const L = layout(s), hv = viewHand(s, L.me);
      if (k === 'd' || k === 'D' || k === 'ArrowDown') { humanDraw(s, g); return; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        s.kbd = true; s.cur = K.clamp(s.cur + (k === 'ArrowLeft' ? -1 : 1), 0, hv.length - 1); g.sound.play('tick');
      } else if (k === 'Enter' || k === ' ' || k === 'ArrowUp') { s.kbd = true; humanPlay(s, g, hv[K.clamp(s.cur, 0, hv.length - 1)]); }
    },

    onPointer(type, x, y, s, g) {
      if (s.phase !== 'play') return;
      const L = layout(s);
      s.hover = canAct(s) ? hitHand(s, L, x, y) : -1;
      if (type !== 'down' || !canAct(s)) return;
      if (hitDraw(x, y)) { humanDraw(s, g); return; }
      if (s.hover >= 0) { s.kbd = false; s.cur = s.hover; humanPlay(s, g, viewHand(s, L.me)[s.hover]); }
    },

    render(ctx, s, g) {
      ctx.drawImage(tableImage(), 0, 0, K.W, K.H);
      if (s.phase === 'menu') {
        A.mascot(ctx, 'bruno', 62, 252, 40, { mood: 'happy', t: g.t, look: 0.8, wave: true });
        A.mascot(ctx, 'vega', 738, 252, 40, { mood: 'cheer', t: g.t + 1, look: -0.8 });
        drawMenu(ctx, s, g);
        return;
      }
      const L = layout(s);
      for (const p of L.others) drawOpponent(ctx, s, g, L, p);
      drawPiles(ctx, s, g);
      drawMe(ctx, s, g, L);
      drawHand(ctx, s, g, L);
      drawFlights(ctx, s);
      const txt = bannerText(s);
      if (txt) banner(ctx, txt, 338);
      if (s.wild) drawWild(ctx, s, g);
      if (s.phase === 'pass') { drawPass(ctx, s, g); return; }
      g.ui.hud({ best: g.bestValue || undefined });
    }
  });
};
