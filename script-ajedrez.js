// Ajedrez · reglas completas (enroque, captura al paso, promoción, jaque, mate y tablas), piezas dibujadas por código,
// 1 o 2 jugadores y máquina con dos niveles. Sobre GameKit: el selector inicial lo dibuja este juego.
window.registerGame = function () {
  const K = GameKit, A = K.art, TAU = K.TAU;
  const CELL = 52, BS = CELL * 8, BX = 192, BY = 62, FRAME = 9;
  const WINS_KEY = 'ajedrezWins', PREF_KEY = 'bv:ajedrezPrefs';
  const LEVELS = ['Fácil', 'Medio'];
  const NAMES = ['', 'Peón', 'Caballo', 'Alfil', 'Torre', 'Reina', 'Rey'];
  const SIDES = [
    { color: 1, name: 'Blancas', mascot: 'bruno', tone: '#fff4d6', dark: '#8a6a2b' },
    { color: -1, name: 'Negras', mascot: 'buho', tone: '#6d5f9e', dark: '#2a2250' }
  ];
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const idxOf = color => (color === 1 ? 0 : 1);
  const sqName = sq => 'abcdefgh'[sq & 7] + (8 - (sq >> 3));

  // ===================== lógica pura: reglas y máquina =====================
  const Engine = (() => {
    const VAL = [0, 100, 320, 330, 500, 900, 20000];
    const MATE = 100000;
    const KNIGHT = [], KING = [], ORTHO = [], DIAG = [];
    const ray = (r, c, dr, dc) => { const out = []; for (r += dr, c += dc; r >= 0 && r < 8 && c >= 0 && c < 8; r += dr, c += dc) out.push(r * 8 + c); return out; };
    for (let sq = 0; sq < 64; sq++) {
      const r = sq >> 3, c = sq & 7;
      KNIGHT[sq] = []; KING[sq] = [];
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KNIGHT[sq].push(rr * 8 + cc);
      }
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < 8 && cc >= 0 && cc < 8) KING[sq].push(rr * 8 + cc);
      }
      ORTHO[sq] = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dr, dc]) => ray(r, c, dr, dc));
      DIAG[sq] = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([dr, dc]) => ray(r, c, dr, dc));
    }
    // Derechos de enroque: 1 = Blancas corto, 2 = Blancas largo, 4 = Negras corto, 8 = Negras largo.
    const CMASK = new Array(64).fill(15);
    CMASK[60] = 12; CMASK[63] = 14; CMASK[56] = 13; CMASK[4] = 3; CMASK[7] = 11; CMASK[0] = 7;

    // Tablas de posición simples (de las blancas, fila 0 = octava fila).
    const PST = [null,
      [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
      [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
      [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
      [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
      [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
      [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
    ];

    function fromFen(fen) {
      const [pl, tn, ca = '-', ep = '-', hm = '0', fm = '1'] = fen.trim().split(/\s+/);
      const pos = { b: new Int8Array(64), turn: tn === 'b' ? -1 : 1, castle: 0, ep: -1, half: Number(hm) || 0, full: Number(fm) || 1, ks: [-1, -1], st: [] };
      let r = 0, c = 0;
      for (const ch of pl) {
        if (ch === '/') { r++; c = 0; } else if (ch >= '1' && ch <= '8') c += Number(ch);
        else {
          const lo = ch.toLowerCase(), t = 'pnbrqk'.indexOf(lo) + 1, v = ch === lo ? -t : t;
          pos.b[r * 8 + c] = v; if (t === 6) pos.ks[v > 0 ? 0 : 1] = r * 8 + c; c++;
        }
      }
      if (ca.includes('K')) pos.castle |= 1; if (ca.includes('Q')) pos.castle |= 2;
      if (ca.includes('k')) pos.castle |= 4; if (ca.includes('q')) pos.castle |= 8;
      if (ep !== '-') pos.ep = (8 - Number(ep[1])) * 8 + (ep.charCodeAt(0) - 97);
      return pos;
    }
    const key = pos => `${pos.turn}|${pos.castle}|${pos.ep}|${pos.b.join('.')}`;

    function attacked(b, sq, by) {
      const r = sq >> 3, c = sq & 7, pr = r + by;
      if (pr >= 0 && pr < 8) {
        if (c > 0 && b[pr * 8 + c - 1] === by) return true;
        if (c < 7 && b[pr * 8 + c + 1] === by) return true;
      }
      for (const t of KNIGHT[sq]) if (b[t] === by * 2) return true;
      for (const t of KING[sq]) if (b[t] === by * 6) return true;
      for (const rayList of ORTHO[sq]) for (const t of rayList) { const v = b[t]; if (v) { if (v === by * 4 || v === by * 5) return true; break; } }
      for (const rayList of DIAG[sq]) for (const t of rayList) { const v = b[t]; if (v) { if (v === by * 3 || v === by * 5) return true; break; } }
      return false;
    }
    const inCheck = pos => attacked(pos.b, pos.ks[pos.turn === 1 ? 0 : 1], -pos.turn);

    // Jugadas pseudo-legales. capsOnly: solo capturas y promociones (búsqueda de quietud).
    function gen(pos, capsOnly) {
      const b = pos.b, us = pos.turn, out = [];
      const push = (f, t, p, c, fl, pr) => out.push({ f, t, p, c, fl, pr });
      for (let sq = 0; sq < 64; sq++) {
        const v = b[sq];
        if (v * us <= 0) continue;
        const t = v * us, r = sq >> 3, c = sq & 7;
        if (t === 1) {
          const fwd = -us, last = us === 1 ? 0 : 7, start = us === 1 ? 6 : 1, r1 = r + fwd;
          const add = (to, cap, fl) => { if (r1 === last) { for (const pr of [5, 4, 3, 2]) push(sq, to, 1, cap, 0, pr); } else push(sq, to, 1, cap, fl, 0); };
          if (!b[r1 * 8 + c] && (!capsOnly || r1 === last)) {
            add(r1 * 8 + c, 0, 0);
            if (!capsOnly && r === start && !b[(r + 2 * fwd) * 8 + c]) push(sq, (r + 2 * fwd) * 8 + c, 1, 0, 1, 0);
          }
          for (const dc of [-1, 1]) {
            const cc = c + dc; if (cc < 0 || cc > 7) continue;
            const to = r1 * 8 + cc, w = b[to];
            if (w * us < 0) add(to, w, 0);
            else if (!w && to === pos.ep) push(sq, to, 1, -us, 2, 0);
          }
        } else if (t === 2 || t === 6) {
          for (const to of t === 2 ? KNIGHT[sq] : KING[sq]) {
            const w = b[to];
            if (w * us > 0 || (capsOnly && !w)) continue;
            push(sq, to, t, w, 0, 0);
          }
          if (t === 6 && !capsOnly) {
            const home = us === 1 ? 60 : 4, en = -us;
            if (sq === home && !attacked(b, sq, en)) {
              const kRight = us === 1 ? 1 : 4, qRight = us === 1 ? 2 : 8;
              if ((pos.castle & kRight) && !b[sq + 1] && !b[sq + 2] && b[sq + 3] === us * 4 && !attacked(b, sq + 1, en) && !attacked(b, sq + 2, en)) push(sq, sq + 2, 6, 0, 3, 0);
              if ((pos.castle & qRight) && !b[sq - 1] && !b[sq - 2] && !b[sq - 3] && b[sq - 4] === us * 4 && !attacked(b, sq - 1, en) && !attacked(b, sq - 2, en)) push(sq, sq - 2, 6, 0, 4, 0);
            }
          }
        } else {
          const lists = t === 4 ? ORTHO[sq] : t === 3 ? DIAG[sq] : ORTHO[sq].concat(DIAG[sq]);
          for (const rayList of lists) for (const to of rayList) {
            const w = b[to];
            if (!w) { if (!capsOnly) push(sq, to, t, 0, 0, 0); continue; }
            if (w * us < 0) push(sq, to, t, w, 0, 0);
            break;
          }
        }
      }
      return out;
    }

    function make(pos, m) {
      const b = pos.b, us = pos.turn;
      pos.st.push(pos.castle, pos.ep, pos.half);
      const moved = b[m.f];
      b[m.f] = 0;
      if (m.fl === 2) b[(m.f & 56) | (m.t & 7)] = 0;
      b[m.t] = m.pr ? us * m.pr : moved;
      if (m.fl === 3) { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = 0; }
      else if (m.fl === 4) { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = 0; }
      if (m.p === 6) pos.ks[us === 1 ? 0 : 1] = m.t;
      pos.castle &= CMASK[m.f] & CMASK[m.t];
      pos.ep = m.fl === 1 ? (m.f + m.t) >> 1 : -1;
      pos.half = m.p === 1 || m.c ? 0 : pos.half + 1;
      pos.turn = -us;
      if (us === -1) pos.full++;
    }
    function unmake(pos, m) {
      const b = pos.b, us = -pos.turn;
      pos.turn = us; if (us === -1) pos.full--;
      pos.half = pos.st.pop(); pos.ep = pos.st.pop(); pos.castle = pos.st.pop();
      b[m.f] = m.pr ? us : b[m.t];
      if (m.fl === 2) { b[m.t] = 0; b[(m.f & 56) | (m.t & 7)] = m.c; } else b[m.t] = m.c;
      if (m.fl === 3) { b[m.t + 1] = b[m.t - 1]; b[m.t - 1] = 0; }
      else if (m.fl === 4) { b[m.t - 2] = b[m.t + 1]; b[m.t + 1] = 0; }
      if (m.p === 6) pos.ks[us === 1 ? 0 : 1] = m.f;
    }

    function legalMoves(pos) {
      const us = pos.turn, ki = us === 1 ? 0 : 1, out = [];
      for (const m of gen(pos, false)) {
        make(pos, m);
        if (!attacked(pos.b, pos.ks[ki], -us)) out.push(m);
        unmake(pos, m);
      }
      return out;
    }
    function perft(pos, depth) {
      const ms = legalMoves(pos);
      if (depth <= 1) return ms.length;
      let n = 0;
      for (const m of ms) { make(pos, m); n += perft(pos, depth - 1); unmake(pos, m); }
      return n;
    }

    function insufficient(pos) {
      const rest = [];
      for (let sq = 0; sq < 64; sq++) { const t = Math.abs(pos.b[sq]); if (t && t !== 6) rest.push([t, sq]); }
      if (!rest.length) return true;
      if (rest.length === 1) return rest[0][0] === 2 || rest[0][0] === 3;
      if (rest.length === 2 && rest[0][0] === 3 && rest[1][0] === 3) {
        const col = sq => ((sq >> 3) + (sq & 7)) & 1;
        return col(rest[0][1]) === col(rest[1][1]) && pos.b[rest[0][1]] * pos.b[rest[1][1]] < 0;
      }
      return false;
    }
    function status(pos, legal) {
      const chk = inCheck(pos);
      if (!legal.length) return chk ? { over: true, kind: 'mate', winner: -pos.turn, check: true } : { over: true, kind: 'stalemate', winner: 0, check: false };
      if (insufficient(pos)) return { over: true, kind: 'insufficient', winner: 0, check: chk };
      if (pos.half >= 100) return { over: true, kind: 'fifty', winner: 0, check: chk };
      return { over: false, kind: '', winner: 0, check: chk };
    }

    function evaluate(pos) {
      const b = pos.b; let s = 0;
      for (let sq = 0; sq < 64; sq++) {
        const v = b[sq]; if (!v) continue;
        const t = v > 0 ? v : -v;
        if (v > 0) s += VAL[t] + PST[t][sq]; else s -= VAL[t] + PST[t][sq ^ 56];
      }
      return pos.turn === 1 ? s : -s;
    }
    const order = m => (m.c ? 10 * VAL[m.c > 0 ? m.c : -m.c] - VAL[m.p] / 10 : 0) + (m.pr ? VAL[m.pr] : 0);
    const byOrder = (a, b) => order(b) - order(a);

    function qsearch(pos, alpha, beta, qd) {
      const stand = evaluate(pos);
      if (stand >= beta) return stand;
      if (stand > alpha) alpha = stand;
      if (qd >= 5) return alpha;
      const us = pos.turn, ki = us === 1 ? 0 : 1;
      const ms = gen(pos, true).sort(byOrder);
      for (const m of ms) {
        make(pos, m);
        if (attacked(pos.b, pos.ks[ki], -us)) { unmake(pos, m); continue; }
        const sc = -qsearch(pos, -beta, -alpha, qd + 1);
        unmake(pos, m);
        if (sc >= beta) return sc;
        if (sc > alpha) alpha = sc;
      }
      return alpha;
    }
    function search(pos, depth, alpha, beta, ply) {
      if (pos.half >= 100) return 0;
      if (depth <= 0) return qsearch(pos, alpha, beta, 0);
      const ms = legalMoves(pos).sort(byOrder);
      if (!ms.length) return inCheck(pos) ? -MATE + ply : 0;
      let best = -Infinity;
      for (const m of ms) {
        make(pos, m);
        const sc = -search(pos, depth - 1, -beta, -alpha, ply + 1);
        unmake(pos, m);
        if (sc > best) best = sc;
        if (sc > alpha) alpha = sc;
        if (alpha >= beta) break;
      }
      return best;
    }

    // level 0 (Fácil): mira solo la jugada siguiente, con ruido, y siempre da mate en 1 si lo ve.
    // level 1 (Medio): busca 2 jugadas (la suya y la respuesta) más las capturas pendientes.
    function chooseMove(pos, level, rand = Math.random) {
      const moves = legalMoves(pos);
      if (!moves.length) return null;
      let best = null, bestScore = -Infinity;
      for (const m of moves.sort(byOrder)) {
        make(pos, m);
        let sc;
        if (level === 0) {
          const reply = legalMoves(pos);
          sc = !reply.length ? (inCheck(pos) ? MATE : 0) : -evaluate(pos) + rand() * 70;
        } else sc = -search(pos, 1, -Infinity, Infinity, 1) + rand() * 8;
        unmake(pos, m);
        if (sc > bestScore) { bestScore = sc; best = m; }
      }
      return best;
    }

    return { VAL, fromFen, key, attacked, inCheck, gen, make, unmake, legalMoves, perft, status, evaluate, chooseMove };
  })();

  // ===================== dibujo de piezas por código =====================
  const SPRITE = 128, UNIT = SPRITE / 100;
  const sprites = {};
  const rect = (p, x, y, w, h, r) => {
    p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); p.closePath();
  };
  const ball = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); };
  const foot = p => rect(p, 17, 79, 66, 12, 5.5);
  const poly = pts => p => { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); };
  const SHAPES = {
    1: [p => ball(p, 50, 29, 12.5), p => rect(p, 35, 40, 30, 8, 4),
      p => { p.moveTo(41, 47); p.quadraticCurveTo(46, 64, 27, 80); p.lineTo(73, 80); p.quadraticCurveTo(54, 64, 59, 47); p.closePath(); }, foot],
    2: [p => {
      p.moveTo(25, 80); p.bezierCurveTo(24, 66, 36, 62, 40, 53); p.bezierCurveTo(34, 54, 28, 57, 22, 58);
      p.bezierCurveTo(14, 60, 9, 54, 12, 47); p.bezierCurveTo(15, 41, 22, 37, 27, 29); p.lineTo(31, 13);
      p.lineTo(40, 21); p.lineTo(48, 11); p.bezierCurveTo(66, 16, 80, 35, 78, 60); p.bezierCurveTo(78, 68, 74, 74, 75, 80); p.closePath();
    }, foot],
    3: [p => ball(p, 50, 10, 5.5), p => { p.moveTo(63, 32); p.ellipse(50, 32, 13, 18, 0, 0, TAU); },
      p => { p.moveTo(68, 53); p.ellipse(50, 53, 18, 5, 0, 0, TAU); },
      p => { p.moveTo(42, 53); p.quadraticCurveTo(46, 67, 28, 80); p.lineTo(72, 80); p.quadraticCurveTo(54, 67, 58, 53); p.closePath(); }, foot],
    4: [poly([25, 12, 37, 12, 37, 19, 44, 19, 44, 12, 56, 12, 56, 19, 63, 19, 63, 12, 75, 12, 75, 30, 25, 30]),
      p => rect(p, 22, 28, 56, 8, 3.5), p => { p.moveTo(33, 35); p.lineTo(67, 35); p.lineTo(63, 44); p.lineTo(70, 79); p.lineTo(30, 79); p.lineTo(37, 44); p.closePath(); }, foot],
    5: [p => ball(p, 21, 21, 4.5), p => ball(p, 36, 14, 4.5), p => ball(p, 50, 10, 4.5), p => ball(p, 64, 14, 4.5), p => ball(p, 79, 21, 4.5),
      poly([30, 52, 21, 24, 36, 40, 37, 17, 46, 38, 50, 13, 54, 38, 63, 17, 64, 40, 79, 24, 70, 52]),
      p => rect(p, 26, 50, 48, 9, 4.5), p => { p.moveTo(35, 58); p.quadraticCurveTo(39, 70, 26, 80); p.lineTo(74, 80); p.quadraticCurveTo(61, 70, 65, 58); p.closePath(); }, foot],
    6: [p => rect(p, 45.5, 2, 9, 25, 2.5), p => rect(p, 38, 8.5, 24, 8, 2.5),
      p => { p.moveTo(29, 50); p.bezierCurveTo(22, 34, 36, 26, 50, 26); p.bezierCurveTo(64, 26, 78, 34, 71, 50); p.closePath(); },
      p => rect(p, 26, 48, 48, 9, 4.5), p => { p.moveTo(35, 57); p.quadraticCurveTo(39, 70, 26, 80); p.lineTo(74, 80); p.quadraticCurveTo(61, 70, 65, 57); p.closePath(); }, foot]
  };
  function drawDetails(c, t, white) {
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    const ink = white ? '#4a3722' : '#0f0b20', glint = white ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.55)';
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 3;
    if (t === 2) {
      c.beginPath(); c.arc(35, 33, 3.2, 0, TAU); c.fill();
      c.beginPath(); c.arc(16.5, 51, 1.8, 0, TAU); c.fill();
      c.lineWidth = 2.6; c.beginPath(); c.moveTo(55, 20); c.quadraticCurveTo(70, 33, 67, 55); c.stroke();
      c.beginPath(); c.moveTo(46, 26); c.quadraticCurveTo(56, 36, 55, 50); c.stroke();
      c.fillStyle = glint; c.beginPath(); c.arc(34, 31.8, 1.1, 0, TAU); c.fill();
    } else if (t === 3) {
      c.lineWidth = 3.2; c.beginPath(); c.moveTo(56, 22); c.lineTo(45, 37); c.stroke();
    } else if (t === 4) {
      c.lineWidth = 2; c.beginPath(); c.moveTo(35, 56); c.lineTo(65, 56); c.moveTo(34, 66); c.lineTo(66, 66); c.stroke();
    } else if (t === 1) {
      c.fillStyle = glint; c.beginPath(); c.ellipse(45, 25, 3.4, 5, 0.5, 0, TAU); c.fill();
    }
    c.restore();
  }
  function getSprite(code) {
    if (sprites[code]) return sprites[code];
    const t = Math.abs(code), white = code > 0;
    const cv = document.createElement('canvas'); cv.width = cv.height = SPRITE;
    const c = cv.getContext('2d');
    c.scale(UNIT, UNIT);
    const parts = SHAPES[t].map(fn => { const p = new Path2D(); fn(p); return p; });
    c.lineJoin = 'round';
    if (!white) { c.strokeStyle = 'rgba(255,248,225,.95)'; c.lineWidth = 11; for (const p of parts) c.stroke(p); }
    c.strokeStyle = white ? '#4a3722' : '#0f0b20'; c.lineWidth = white ? 7 : 7.5;
    for (const p of parts) c.stroke(p);
    const g = c.createLinearGradient(14, 0, 86, 0);
    if (white) { g.addColorStop(0, '#e9dcba'); g.addColorStop(0.3, '#fffdf3'); g.addColorStop(0.6, '#f0e4c4'); g.addColorStop(1, '#bba97f'); }
    else { g.addColorStop(0, '#2e2850'); g.addColorStop(0.3, '#6e66a3'); g.addColorStop(0.6, '#3b3563'); g.addColorStop(1, '#14102c'); }
    c.fillStyle = g;
    for (const p of parts) c.fill(p);
    drawDetails(c, t, white);
    sprites[code] = cv;
    return cv;
  }
  function drawPiece(ctx, code, x, y, size, o = {}) {
    const sp = getSprite(code);
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.shadow !== false) {
      ctx.fillStyle = `rgba(30,15,0,${0.28 * (o.alpha === undefined ? 1 : o.alpha)})`;
      ctx.beginPath(); ctx.ellipse(x, y + size * 0.4, size * 0.34, size * 0.075, 0, 0, TAU); ctx.fill();
    }
    ctx.drawImage(sp, x - size / 2, y - size / 2 - (o.lift || 0) + size * 0.02, size, size);
    ctx.restore();
  }

  // ===================== fondo: mesa de madera y tablero =====================
  let tableCache = null; const boardCache = {};
  function makeCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const c = cv.getContext('2d'); c.scale(2, 2); return [cv, c]; }
  function woodGrain(c, x, y, w, h, seed, alpha) {
    let n = seed;
    const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < Math.round(h / 3); i++) {
      const yy = y + rnd() * h, len = 40 + rnd() * 180, xx = x + rnd() * (w - len / 2) - len / 4;
      c.strokeStyle = rnd() < 0.5 ? `rgba(255,220,160,${alpha})` : `rgba(20,8,0,${alpha * 1.3})`;
      c.lineWidth = 0.6 + rnd() * 1.4;
      c.beginPath(); c.moveTo(xx, yy); c.bezierCurveTo(xx + len * 0.3, yy + rnd() * 3 - 1.5, xx + len * 0.7, yy + rnd() * 3 - 1.5, xx + len, yy + rnd() * 2 - 1); c.stroke();
    }
    c.restore();
  }
  function tableImage() {
    if (tableCache) return tableCache;
    const [cv, c] = makeCanvas(K.W, K.H);
    const g = c.createLinearGradient(0, 0, 0, K.H);
    g.addColorStop(0, '#5a3a22'); g.addColorStop(1, '#3a2314');
    c.fillStyle = g; c.fillRect(0, 0, K.W, K.H);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,200,130,.05)' : 'rgba(0,0,0,.07)'; c.fillRect(0, i * 84, K.W, 84);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * 84, K.W, 2);
      woodGrain(c, 0, i * 84, K.W, 84, 1234 + i * 77, 0.09);
    }
    const v = c.createRadialGradient(K.W / 2, K.H / 2, 160, K.W / 2, K.H / 2, 520);
    v.addColorStop(0, 'rgba(255,230,170,.14)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = v; c.fillRect(0, 0, K.W, K.H);
    tableCache = cv; return cv;
  }
  function boardImage(flip) {
    const k = flip ? 'f' : 'n';
    if (boardCache[k]) return boardCache[k];
    const W = BS + FRAME * 2, [cv, c] = makeCanvas(W + 8, W + 12);
    c.translate(4, 2);
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    K.rr(c, 0, 0, W, W, 12);
    const fg = c.createLinearGradient(0, 0, W, W); fg.addColorStop(0, '#a8702f'); fg.addColorStop(0.5, '#7a4a1e'); fg.addColorStop(1, '#5c3516');
    c.fillStyle = fg; c.fill(); c.restore();
    woodGrain(c, 0, 0, W, W, 99, 0.16);
    K.rr(c, 1.5, 1.5, W - 3, W - 3, 11); c.lineWidth = 2; c.strokeStyle = 'rgba(255,220,160,.35)'; c.stroke();
    c.save(); c.translate(FRAME, FRAME);
    for (let r = 0; r < 8; r++) for (let col = 0; col < 8; col++) {
      const dark = (r + col) & 1;
      const g = c.createLinearGradient(col * CELL, r * CELL, col * CELL + CELL, r * CELL + CELL);
      if (dark) { g.addColorStop(0, '#c58a4c'); g.addColorStop(1, '#a96d36'); } else { g.addColorStop(0, '#fbebc4'); g.addColorStop(1, '#ecd29a'); }
      c.fillStyle = g; c.fillRect(col * CELL, r * CELL, CELL, CELL);
    }
    woodGrain(c, 0, 0, BS, BS, 4242, 0.05);
    c.lineWidth = 2; c.strokeStyle = 'rgba(40,18,0,.6)'; c.strokeRect(0, 0, BS, BS);
    c.font = `700 11px ${K.FONT}`;
    for (let i = 0; i < 8; i++) {
      const file = flip ? 7 - i : i, rank = flip ? i : 7 - i;
      c.fillStyle = ((7 + i) & 1) ? '#fbebc4' : '#a96d36';
      c.textAlign = 'right'; c.textBaseline = 'alphabetic';
      c.fillText('abcdefgh'[file], (i + 1) * CELL - 3, BS - 4);
      c.fillStyle = (i & 1) ? '#fbebc4' : '#a96d36';
      c.textAlign = 'left'; c.textBaseline = 'top';
      c.fillText(String(rank + 1), 3, i * CELL + 3);
    }
    c.restore();
    boardCache[k] = { img: cv, w: W + 8, h: W + 12 };
    return boardCache[k];
  }

  // ===================== estado y reglas del juego =====================
  const isHuman = s => s.mode === 2 || s.pos.turn === s.human;
  const toScreen = (s, sq) => [s.flip ? 7 - (sq & 7) : sq & 7, s.flip ? 7 - (sq >> 3) : sq >> 3];
  const fromScreen = (s, c, r) => (s.flip ? 7 - r : r) * 8 + (s.flip ? 7 - c : c);
  const sqX = (s, sq) => BX + (toScreen(s, sq)[0] + 0.5) * CELL;
  const sqY = (s, sq) => BY + (toScreen(s, sq)[1] + 0.5) * CELL;
  const aiName = 'Búho';

  function loadPrefs() {
    const [m, l, c] = String(K.store.get(PREF_KEY, '1,0,1')).split(',').map(Number);
    return { mode: m === 2 ? 2 : 1, level: l === 1 ? 1 : 0, human: c === -1 ? -1 : 1 };
  }
  function flash(s, str, secs = 1.8) { s.msg = str; s.msgT = secs; }

  function recount(s) {
    s.cap = [[], []];
    for (const h of s.hist) if (h.m.c) s.cap[idxOf(h.us)].push(Math.abs(h.m.c));
    for (const l of s.cap) l.sort((a, b) => b - a);
    const sum = l => l.reduce((a, t) => a + Engine.VAL[t], 0);
    s.adv = (sum(s.cap[0]) - sum(s.cap[1])) / 100;
  }
  function refresh(s) {
    s.legal = Engine.legalMoves(s.pos);
    const st = Engine.status(s.pos, s.legal);
    if (!st.over) {
      const key = Engine.key(s.pos);
      if (s.keys.filter(k => k === key).length >= 3) { st.over = true; st.kind = 'repeat'; st.winner = 0; }
    }
    s.st = st; s.check = st.check;
    recount(s);
  }
  function newGame(s, fen) {
    s.pos = Engine.fromFen(fen || START);
    s.hist = []; s.keys = [Engine.key(s.pos)];
    s.sel = -1; s.moves = []; s.promo = null; s.anims = []; s.lock = 0; s.last = null; s.closing = false;
    s.react = [0, 0]; s.reactMood = ['happy', 'happy']; s.msg = ''; s.msgT = 0; s.kbd = false;
    s.flip = s.mode === 1 && s.human === -1;
    s.cur = s.flip ? 12 : 52;
    s.think = 0; s.phase = 'play';
    refresh(s);
    if (!isHuman(s) && !s.st.over) s.think = 0.9;
  }

  const describe = m => `${NAMES[m.p]} ${sqName(m.f)} → ${sqName(m.t)}`;

  function doMove(s, g, m) {
    const pos = s.pos, us = pos.turn, ui = idxOf(us), oi = 1 - ui;
    const moved = pos.b[m.f], capSq = m.fl === 2 ? ((m.f & 56) | (m.t & 7)) : m.t, capCode = m.c;
    s.anims = [{ from: m.f, to: m.t, code: moved, t: 0, dur: 0.3, capSq, capCode }];
    if (m.fl === 3) s.anims.push({ from: m.t + 1, to: m.t - 1, code: us * 4, t: 0, dur: 0.3, capSq: -1, capCode: 0 });
    if (m.fl === 4) s.anims.push({ from: m.t - 2, to: m.t + 1, code: us * 4, t: 0, dur: 0.3, capSq: -1, capCode: 0 });
    Engine.make(pos, m);
    s.hist.push({ m, us, text: describe(m) });
    s.keys.push(Engine.key(pos));
    s.last = { f: m.f, t: m.t };
    s.sel = -1; s.moves = []; s.promo = null; s.lock = 0.34; s.msgT = 0;
    refresh(s);
    const st = s.st;
    s.react = [0, 0];
    s.react[ui] = 1.1; s.reactMood[ui] = capCode ? 'cheer' : 'happy';
    if (capCode) {
      s.react[oi] = 1.4; s.reactMood[oi] = Math.abs(capCode) >= 4 ? 'sad' : 'wow';
      g.sound.play('pop');
    } else g.sound.play('click');
    if (m.pr) { g.sound.play('great'); g.fx.burst(sqX(s, m.t), sqY(s, m.t), { colors: ['#ffd23f', '#fff', '#ffb703'], count: 16, speed: 150 }); }
    if (capCode) g.fx.burst(sqX(s, capSq), sqY(s, capSq), { colors: ['#fff', SIDES[oi].tone, '#ffd23f'], count: 10, speed: 120, size: 6, life: 0.6 });
    if (st.over) {
      s.closing = true;
      if (st.kind === 'mate') {
        s.react[ui] = 99; s.reactMood[ui] = 'cheer'; s.react[oi] = 99; s.reactMood[oi] = 'sad';
        g.sound.play('great'); g.say('Jaque mate');
        s.msg = ''; s.msgT = 0;
      } else { s.react[0] = s.react[1] = 99; s.reactMood = ['wow', 'wow']; g.sound.play('good'); g.say('Tablas'); }
      g.after(2.5, () => finishMatch(s, g));
      return;
    }
    if (st.check) {
      s.react[oi] = 1.8; s.reactMood[oi] = 'wow';
      g.sound.play('whoosh'); g.say('Jaque');
      if (s.mode === 2 || !isHuman(s)) flash(s, '¡Jaque! Hay que proteger al rey', 2.2);
    }
    if (!isHuman(s)) s.think = 0.55 + Math.random() * 0.5 + (s.level ? 0.2 : 0);
  }

  function canUndo(s) {
    if (s.phase !== 'play' || s.closing || s.lock > 0 || s.promo || !isHuman(s)) return false;
    const n = s.mode === 2 ? 1 : 2;
    return s.hist.length >= n + (s.mode === 1 && s.human === -1 ? 1 : 0);
  }
  function doUndo(s, g) {
    if (!canUndo(s)) return;
    const n = s.mode === 2 ? 1 : 2;
    for (let i = 0; i < n; i++) { const h = s.hist.pop(); Engine.unmake(s.pos, h.m); s.keys.pop(); }
    s.last = s.hist.length ? { f: s.hist[s.hist.length - 1].m.f, t: s.hist[s.hist.length - 1].m.t } : null;
    s.sel = -1; s.moves = []; s.anims = []; s.think = 0; s.react = [0, 0];
    refresh(s);
    flash(s, '↩ Jugada deshecha. ¡Prueba otra!', 1.6);
    g.sound.play('whoosh');
  }

  function pick(s, g, sq) {
    if (s.phase !== 'play' || s.st.over || s.closing || s.lock > 0 || s.promo || !isHuman(s)) return;
    const pos = s.pos;
    if (s.sel >= 0) {
      const cands = s.moves.filter(m => m.t === sq);
      if (cands.length) {
        if (cands.length > 1) { s.promo = { moves: cands, sel: 0, side: pos.turn }; g.sound.play('good'); g.say('Elige la pieza de la promoción'); return; }
        doMove(s, g, cands[0]); return;
      }
      if (sq === s.sel) { s.sel = -1; s.moves = []; g.sound.play('tick'); return; }
    }
    if (pos.b[sq] * pos.turn > 0) {
      const ms = s.legal.filter(m => m.f === sq);
      if (ms.length) { s.sel = sq; s.moves = ms; g.sound.play('click'); }
      else {
        s.sel = -1; s.moves = [];
        flash(s, s.check ? 'Tu rey está en jaque: protégelo primero.' : 'Esa pieza no puede moverse ahora.');
        g.sound.play('bad');
      }
    } else { s.sel = -1; s.moves = []; }
  }
  function choosePromo(s, g, type) {
    const m = s.promo && s.promo.moves.find(x => x.pr === type);
    if (m) doMove(s, g, m);
  }
  const PROMO_TYPES = [5, 4, 3, 2];

  function finishMatch(s, g) {
    const st = s.st, lvl = LEVELS[s.level], n = Math.ceil(s.hist.length / 2);
    if (st.kind !== 'mate') {
      const why = { stalemate: 'Rey ahogado: no hay jugadas posibles, pero no hay jaque.', insufficient: 'Ya no quedan piezas para dar jaque mate.', fifty: 'Se jugaron 50 movimientos sin capturas ni peones.', repeat: 'Se repitió tres veces la misma posición.' }[st.kind];
      g.finish({ title: '¡Tablas!', subtitle: why + ' ¡Buena partida!', stars: 2, stats: [['Jugadas', n]], win: true });
      return;
    }
    const side = SIDES[idxOf(st.winner)];
    if (s.mode === 2) { g.finish({ title: '¡Jaque mate!', subtitle: `Ganan las ${side.name}. ¡Muy buena partida!`, stars: 3, stats: [['Jugadas', n]], win: true }); return; }
    if (st.winner === s.human) {
      const total = K.store.num(WINS_KEY, 0) + 1;
      g.finish({ title: '¡Jaque mate, has ganado!', subtitle: s.level ? '¡Increíble! Has vencido a Búho en nivel Medio.' : '¡Bien jugado! Prueba el nivel Medio.', stars: s.level ? 3 : 2, score: total, scoreLabel: 'Victorias', stats: [['Nivel', lvl]], win: true });
    } else {
      g.finish({ title: '¡Casi!', subtitle: 'Búho te ha dado jaque mate. ¡Revancha!', stars: 1, stats: [['Jugadas', n], ['Nivel', lvl]], win: false });
    }
  }

  function startFromMenu(s, g) {
    K.store.set(PREF_KEY, `${s.mode},${s.level},${s.human}`);
    g.sound.play('good');
    newGame(s);
    g.say(s.mode === 2 ? 'Dos jugadores. Empiezan las blancas.' : `Un jugador, nivel ${LEVELS[s.level]}. Juegas con las ${s.human === 1 ? 'blancas' : 'negras'}.`);
  }

  // ===================== interfaz =====================
  function banner(ctx, str, y) {
    ctx.save();
    let size = 21; ctx.font = `700 ${size}px ${K.FONT}`;
    while (size > 15 && ctx.measureText(str).width > 520) { size--; ctx.font = `700 ${size}px ${K.FONT}`; }
    const w = Math.min(580, ctx.measureText(str).width + 44);
    K.rr(ctx, K.W / 2 - w / 2, y - 19, w, 38, 19); ctx.fillStyle = 'rgba(20,10,0,.62)'; ctx.fill();
    ctx.restore();
    K.text(ctx, str, K.W / 2, y + 1, { size, weight: 700, color: '#fff6dc' });
  }
  function bannerText(s) {
    if (s.msgT > 0 && s.msg) return s.msg;
    const st = s.st;
    if (st.over) {
      if (st.kind === 'mate') {
        if (s.mode === 2) return `¡Jaque mate! Ganan las ${SIDES[idxOf(st.winner)].name}`;
        return st.winner === s.human ? '¡Jaque mate! ¡Has ganado!' : `¡Jaque mate! Ha ganado ${aiName}`;
      }
      return { stalemate: '¡Tablas! Rey ahogado', insufficient: '¡Tablas! Faltan piezas', fifty: '¡Tablas! 50 movimientos', repeat: '¡Tablas! Posición repetida' }[st.kind];
    }
    if (s.promo) return 'Elige en qué se convierte tu peón';
    if (!isHuman(s)) return `${aiName} está pensando…`;
    const who = s.mode === 2 ? `Turno de las ${SIDES[idxOf(s.pos.turn)].name}` : 'Tu turno';
    if (s.check) return `¡Jaque! ${who}: protege al rey`;
    return s.sel >= 0 ? `${who}: elige dónde mover` : `${who}: elige una pieza`;
  }

  function moodOf(s, idx) {
    return s.react[idx] > 0 ? s.reactMood[idx] : 'happy';
  }
  function sidePanel(ctx, s, g, idx) {
    const S = SIDES[idx], w = 170, x = idx === 0 ? 10 : K.W - 10 - w, y = 60, h = 424;
    const active = !s.st.over && s.pos.turn === S.color;
    ctx.save();
    if (active) { ctx.shadowColor = '#ffcf33'; ctx.shadowBlur = 20; }
    K.panel(ctx, x, y, w, h, { fill: 'rgba(255,248,230,.93)', stroke: active ? '#ffb703' : 'rgba(255,255,255,.85)', lineWidth: active ? 6 : 4, shadow: !active });
    ctx.restore();
    const winner = s.st.over && s.st.kind === 'mate' && s.st.winner === S.color;
    A.mascot(ctx, S.mascot, x + w / 2, y + 62, 36, { mood: moodOf(s, idx), t: g.t + idx * 1.3, look: idx === 0 ? 0.8 : -0.8, wave: winner });
    K.text(ctx, S.name, x + w / 2, y + 150, { size: 23, color: '#3a2a12', weight: 700 });
    const who = s.mode === 2 ? `Jugador ${idx + 1}` : s.human === S.color ? 'Tú' : aiName;
    K.text(ctx, who, x + w / 2, y + 173, { size: 17, color: '#7a5a2a', weight: 700 });
    let status = 'Esperando';
    if (s.st.over) status = s.st.kind === 'mate' ? (winner ? '¡Jaque mate!' : '¡Casi!') : '¡Tablas!';
    else if (active) status = s.check ? '¡En jaque!' : isHuman(s) ? '¡Te toca!' : 'Pensando…';
    K.text(ctx, status, x + w / 2, y + 199, { size: 19, color: active ? (s.check ? '#d6336c' : '#c25e00') : '#8a7a5a', weight: 700 });
    // piezas capturadas
    K.text(ctx, 'Capturadas', x + 12, y + 229, { size: 15, color: '#7a5a2a', align: 'left', weight: 700 });
    const adv = idx === 0 ? s.adv : -s.adv;
    if (adv > 0) K.text(ctx, `+${adv}`, x + w - 12, y + 229, { size: 16, color: '#2f9e44', align: 'right', weight: 700 });
    ctx.save();
    K.rr(ctx, x + 8, y + 238, w - 16, 84, 10); ctx.fillStyle = 'rgba(90,60,20,.12)'; ctx.fill();
    ctx.restore();
    s.cap[idx].forEach((t, i) => drawPiece(ctx, -S.color * t, x + 24 + (i % 5) * 29, y + 258 + Math.floor(i / 5) * 27, 27, { shadow: false }));
    if (idx === 0) {
      g.ui.button('undo', x + 10, y + h - 70, w - 20, 54, '↩ Deshacer', { color: '#7950f2', size: 21, key: 'z', disabled: !canUndo(s), onClick: () => doUndo(s, g) });
    } else {
      const last = s.hist.length ? s.hist[s.hist.length - 1] : null;
      K.text(ctx, 'Última jugada', x + w / 2, y + 340, { size: 15, color: '#7a5a2a', weight: 700 });
      if (last) {
        K.text(ctx, SIDES[idxOf(last.us)].name, x + w / 2, y + 360, { size: 16, color: '#3a2a12', weight: 700 });
        K.text(ctx, last.text, x + w / 2, y + 379, { size: 16, color: '#3a2a12' });
      } else K.text(ctx, '—', x + w / 2, y + 368, { size: 18, color: '#8a7a5a' });
      K.text(ctx, s.mode === 1 ? `Nivel ${LEVELS[s.level]}` : 'Dos jugadores', x + w / 2, y + h - 14, { size: 16, color: '#7a5a2a', weight: 700 });
    }
  }

  function drawMenu(ctx, s, g) {
    K.panel(ctx, 120, 46, 560, 424, { fill: 'rgba(255,248,230,.95)' });
    K.text(ctx, 'Ajedrez', 400, 90, { size: 38, color: '#5b3a14', weight: 700 });
    drawPiece(ctx, 6, 300, 86, 46, { shadow: false }); drawPiece(ctx, -2, 500, 86, 46, { shadow: false });
    const focus = (x, y, w, h) => { K.rr(ctx, x - 5, y - 5, w + 10, h + 10, 22); ctx.lineWidth = 4; ctx.strokeStyle = '#ff8f00'; ctx.stroke(); };
    const pick1 = (row, fn) => () => { s.row = row; fn(); g.sound.play('click'); };
    K.text(ctx, 'Jugadores', 150, 148, { size: 22, color: '#5b3a14', align: 'left', weight: 700 });
    [['👤 1 jugador', 1, '1'], ['👥 2 jugadores', 2, '2']].forEach(([label, mode, key], i) => {
      const x = 290 + i * 200;
      g.ui.button('mode' + mode, x, 118, 186, 58, label, { color: '#2f9e44', selected: s.mode === mode, key, size: 22, onClick: pick1(0, () => { s.mode = mode; }) });
      if (s.row === 0 && s.mode === mode) focus(x, 118, 186, 58);
    });
    K.text(ctx, 'Nivel', 150, 226, { size: 22, color: s.mode === 2 ? '#a89878' : '#5b3a14', align: 'left', weight: 700 });
    ['😊 Fácil', '🙂 Medio'].forEach((label, i) => {
      const x = 290 + i * 200;
      g.ui.button('lvl' + i, x, 196, 186, 58, label, { color: ['#4dabf7', '#7950f2'][i], selected: s.mode === 1 && s.level === i, disabled: s.mode === 2, size: 22, onClick: pick1(1, () => { s.level = i; }) });
      if (s.row === 1 && s.mode === 1 && s.level === i) focus(x, 196, 186, 58);
    });
    K.text(ctx, 'Tus piezas', 150, 304, { size: 22, color: s.mode === 2 ? '#a89878' : '#5b3a14', align: 'left', weight: 700 });
    [['⚪ Blancas', 1], ['⚫ Negras', -1]].forEach(([label, color], i) => {
      const x = 290 + i * 200;
      g.ui.button('col' + i, x, 274, 186, 58, label, { color: '#e8590c', selected: s.mode === 1 && s.human === color, disabled: s.mode === 2, size: 22, onClick: pick1(2, () => { s.human = color; }) });
      if (s.row === 2 && s.mode === 1 && s.human === color) focus(x, 274, 186, 58);
    });
    g.ui.button('go', 230, 356, 340, 66, '▶ ¡A jugar!', { color: '#f76707', size: 32, onClick: () => startFromMenu(s, g) });
    if (s.row === 3) focus(230, 356, 340, 66);
    K.text(ctx, '← → elegir · ↑ ↓ cambiar de fila · Enter empezar', 400, 448, { size: 17, color: '#7a5a2a' });
  }

  function drawPromo(ctx, s, g) {
    ctx.save(); ctx.fillStyle = 'rgba(20,8,0,.55)'; ctx.fillRect(BX - FRAME, BY - FRAME, BS + FRAME * 2, BS + FRAME * 2); ctx.restore();
    K.panel(ctx, 218, 150, 364, 200, { fill: 'rgba(255,248,230,.97)' });
    K.text(ctx, '¡Tu peón ha llegado! Elige una pieza', 400, 182, { size: 20, color: '#5b3a14', weight: 700 });
    PROMO_TYPES.forEach((t, i) => {
      const x = 232 + i * 86, y = 202;
      const enabled = s.promo.moves.some(m => m.pr === t);
      g.ui.button('promo' + t, x, y, 78, 128, '', { color: '#ffd8a8', key: String(i + 1), selected: s.promo.sel === i, disabled: !enabled, onClick: () => choosePromo(s, g, t) });
      drawPiece(ctx, s.promo.side * t, x + 39, y + 56, 66);
      K.text(ctx, NAMES[t], x + 39, y + 108, { size: 16, color: '#3a2a12', weight: 700 });
      if (s.promo.sel === i) { K.rr(ctx, x - 4, y - 4, 86, 136, 14); ctx.lineWidth = 4; ctx.strokeStyle = '#ff8f00'; ctx.stroke(); }
    });
  }

  function drawBoard(ctx, s, g) {
    const bi = boardImage(s.flip);
    ctx.drawImage(bi.img, BX - FRAME - 4, BY - FRAME - 2, bi.w, bi.h);
    const cell = sq => { const [c, r] = toScreen(s, sq); return [BX + c * CELL, BY + r * CELL]; };
    // casillas de la última jugada y rey en jaque
    if (s.last) for (const sq of [s.last.f, s.last.t]) { const [x, y] = cell(sq); ctx.fillStyle = 'rgba(255,214,0,.42)'; ctx.fillRect(x, y, CELL, CELL); }
    if (s.sel >= 0) { const [x, y] = cell(s.sel); ctx.fillStyle = 'rgba(80,190,90,.6)'; ctx.fillRect(x, y, CELL, CELL); }
    if (s.check || (s.st.over && s.st.kind === 'mate')) {
      const ksq = s.pos.ks[idxOf(s.pos.turn)], [x, y] = cell(ksq), pulse = 0.5 + 0.5 * Math.sin(g.t * 7);
      const rg = ctx.createRadialGradient(x + CELL / 2, y + CELL / 2, 4, x + CELL / 2, y + CELL / 2, CELL * 0.75);
      rg.addColorStop(0, `rgba(255,40,60,${0.75 + 0.2 * pulse})`); rg.addColorStop(1, 'rgba(255,40,60,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - 6, y - 6, CELL + 12, CELL + 12);
    }
    // piezas quietas (de arriba abajo) y en movimiento
    const moving = new Set(s.anims.map(a => a.to));
    const caps = s.anims.filter(a => a.capCode);
    const capped = new Set(caps.map(a => a.capSq));
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const sq = fromScreen(s, c, r), v = s.pos.b[sq];
      if (!v || moving.has(sq)) continue;
      const lift = sq === s.sel ? 4 + Math.sin(g.t * 8) * 1.5 : 0;
      drawPiece(ctx, v, BX + (c + 0.5) * CELL, BY + (r + 0.5) * CELL, CELL * 0.94, { lift });
    }
    for (const a of caps) { // pieza capturada que se desvanece
      const p = K.clamp(a.t / a.dur, 0, 1);
      drawPiece(ctx, a.capCode, sqX(s, a.capSq), sqY(s, a.capSq) - p * 6, CELL * 0.94 * (1 - 0.35 * p), { alpha: Math.max(0, 1 - p * 1.4) });
    }
    // marcas de jugadas legales
    for (const m of s.moves) {
      const [x, y] = cell(m.t), cap = m.c || m.fl === 2;
      ctx.save();
      if (cap) { ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(214,51,108,.85)'; ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, CELL * 0.43, 0, TAU); ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(47,158,68,.78)'; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, 8.5 + Math.sin(g.t * 6) * 0.6, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    for (const a of s.anims) {
      const p = K.easeOutCubic(K.clamp(a.t / a.dur, 0, 1)), [fx, fy] = [sqX(s, a.from), sqY(s, a.from)], [tx, ty] = [sqX(s, a.to), sqY(s, a.to)];
      drawPiece(ctx, a.code, fx + (tx - fx) * p, fy + (ty - fy) * p, CELL * 0.94, { lift: Math.sin(p * Math.PI) * 9 });
    }
    // cursor de teclado
    if (s.kbd && s.phase === 'play' && !s.promo && isHuman(s) && !s.st.over) {
      const [x, y] = cell(s.cur), pulse = 0.5 + 0.5 * Math.sin(g.t * 8);
      K.rr(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 8); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,143,0,${0.7 + 0.3 * pulse})`; ctx.stroke();
    }
    // casilla bajo el ratón
    if (s.hover >= 0 && !s.kbd && !s.promo && isHuman(s) && !s.st.over && s.lock <= 0) {
      const own = s.pos.b[s.hover] * s.pos.turn > 0, dest = s.moves.some(m => m.t === s.hover);
      if (own || dest) { const [x, y] = cell(s.hover); K.rr(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 8); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke(); }
    }
  }

  return K.start({
    id: 'ajedrez', title: 'Ajedrez', countdown: false,
    best: { key: WINS_KEY, nameKey: WINS_KEY + 'Name' },
    engine: Engine,
    init: () => {
      const p = loadPrefs();
      const s = { phase: 'menu', mode: p.mode, level: p.level, human: p.human, row: 3, hover: -1, engine: Engine };
      s.load = fen => newGame(s, fen); // también sirve para retomar una posición concreta (pruebas)
      newGame(s); s.phase = 'menu';
      return s;
    },

    update(s, dt, g) {
      s.msgT = Math.max(0, s.msgT - dt);
      s.react[0] = Math.max(0, s.react[0] - dt); s.react[1] = Math.max(0, s.react[1] - dt);
      if (s.phase !== 'play') return;
      s.lock = Math.max(0, s.lock - dt);
      for (const a of s.anims) a.t += dt;
      s.anims = s.anims.filter(a => a.t < a.dur);
      if (s.closing || s.lock > 0 || isHuman(s) || s.st.over) return;
      s.think -= dt;
      if (s.think > 0) return;
      const m = Engine.chooseMove(s.pos, s.level);
      if (m) doMove(s, g, m);
    },

    onKey(e, s, g) {
      const k = e.key;
      if (s.phase === 'menu') {
        if (k === 'Enter' || k === ' ') { startFromMenu(s, g); return; }
        const rows = s.mode === 1 ? [0, 1, 2, 3] : [0, 3];
        if (k === 'ArrowUp' || k === 'ArrowDown') {
          const at = Math.max(0, rows.indexOf(s.row));
          s.row = rows[(at + (k === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length];
        } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
          const d = k === 'ArrowLeft' ? -1 : 1;
          if (s.row === 0) s.mode = s.mode === 1 ? 2 : 1;
          else if (s.row === 1 && s.mode === 1) s.level = K.clamp(s.level + d, 0, 1);
          else if (s.row === 2 && s.mode === 1) s.human = -s.human;
        } else return;
        g.sound.play('click');
        return;
      }
      if (s.closing || s.st.over) return;
      if (s.promo) {
        if (k === 'ArrowLeft') s.promo.sel = (s.promo.sel + 3) % 4;
        else if (k === 'ArrowRight') s.promo.sel = (s.promo.sel + 1) % 4;
        else if (k === 'Enter' || k === ' ') choosePromo(s, g, PROMO_TYPES[s.promo.sel]);
        else if (k === 'Backspace' || k === 'x' || k === 'X') { s.promo = null; s.sel = -1; s.moves = []; }
        return;
      }
      if (!isHuman(s)) return;
      const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
      const dv = dirs[k] || dirs[k.toLowerCase()];
      if (dv) {
        s.kbd = true;
        const [c, r] = toScreen(s, s.cur);
        s.cur = fromScreen(s, K.clamp(c + dv[0], 0, 7), K.clamp(r + dv[1], 0, 7));
        g.sound.play('tick');
      } else if (k === 'Enter' || k === ' ') { s.kbd = true; pick(s, g, s.cur); }
      else if (k === 'Backspace' || k === 'x' || k === 'X') { s.sel = -1; s.moves = []; }
    },

    onPointer(type, x, y, s, g) {
      if (s.phase !== 'play') return;
      const c = Math.floor((x - BX) / CELL), r = Math.floor((y - BY) / CELL);
      const inside = c >= 0 && c < 8 && r >= 0 && r < 8 && x >= BX && y >= BY;
      s.hover = inside ? fromScreen(s, c, r) : -1;
      if (type !== 'down' || !inside || s.promo) return;
      s.kbd = false; s.cur = s.hover;
      pick(s, g, s.hover);
    },

    render(ctx, s, g) {
      ctx.drawImage(tableImage(), 0, 0, K.W, K.H);
      if (s.phase === 'menu') {
        A.mascot(ctx, 'bruno', 60, 236, 40, { mood: 'happy', t: g.t, look: 0.8, wave: true });
        A.mascot(ctx, 'buho', 740, 236, 40, { mood: 'cheer', t: g.t + 1, look: -0.8 });
        drawMenu(ctx, s, g);
        return;
      }
      drawBoard(ctx, s, g);
      sidePanel(ctx, s, g, 0); sidePanel(ctx, s, g, 1);
      banner(ctx, bannerText(s), 27);
      if (s.promo) drawPromo(ctx, s, g);
      g.ui.hud({ best: g.bestValue || undefined });
    }
  });
};
