// GameKit · motor común de los juegos nuevos de Bruno y Vega.
//
// Un juego es un archivo script-*.js que registra `window.registerGame` y devuelve la
// función de limpieza que devuelve GameKit.start():
//
//   window.registerGame = () => GameKit.start({
//     id: 'mi-juego', title: 'Mi juego',
//     best: { key: 'miJuegoBest', nameKey: 'miJuegoBestName' },   // opcional (récord numérico)
//     init(g)            { return { score: 0 }; },                  // estado nuevo en cada partida
//     update(s, dt, g)   { },                                       // solo mientras se juega
//     render(ctx, s, g)  { },                                       // dibuja SIEMPRE todo el fotograma
//     onKey(e, s, g)     { },                                       // pulsación única (sin repetición)
//     onPointer(type, x, y, s, g) { },                              // 'down' | 'move' | 'up' en coordenadas 800×500
//   });
//
// El lienzo lógico mide siempre 800×500; se dibuja a doble resolución para que se vea nítido.
(function () {
  'use strict';

  const W = 800, H = 500, SCALE = 2;
  const FONT = '"Fredoka","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  const TAU = Math.PI * 2;

  // ---------- utilidades ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  // Quita tildes y diéresis pero conserva la ñ, que en español es otra letra.
  const noAccent = ch => String(ch).toLowerCase().normalize('NFD').replace(/n\u0303/g, '\u00f1').replace(/[\u0300-\u036f]/g, '');

  // ---------- almacenamiento seguro ----------
  const store = {
    get(key, fallback = null) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
    },
    num(key, fallback = 0) {
      const n = Number(store.get(key, fallback));
      return Number.isFinite(n) ? n : fallback;
    },
    set(key, value) {
      try { localStorage.setItem(key, String(value)); return true; } catch { return false; }
    },
    get available() {
      try { localStorage.setItem('bv:test', '1'); localStorage.removeItem('bv:test'); return true; } catch { return false; }
    },
    playerName() { return store.get('playerName', 'Invitado'); }
  };

  // ---------- sonido sintetizado (sin archivos) ----------
  const sound = (() => {
    let ac = null;
    let muted = store.get('bv:muted', '0') === '1';
    function ctx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ac = new AC(); } catch { return null; }
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo) {
      const a = ctx(); if (!a || muted) return;
      const t0 = a.currentTime + start;
      const o = a.createOscillator(), gn = a.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gn.gain.setValueAtTime(0.0001, t0);
      gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(gn).connect(a.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    const NOTES = { do: 523.25, re: 587.33, mi: 659.25, fa: 698.46, sol: 783.99, la: 880, si: 987.77, do2: 1046.5 };
    const sounds = {
      click: () => tone(520, 0, 0.06, 'triangle', 0.12),
      pop: () => { tone(500, 0, 0.1, 'triangle', 0.2, 1000); tone(1200, 0.02, 0.05, 'sine', 0.08); },
      good: () => { tone(660, 0, 0.12, 'triangle'); tone(880, 0.1, 0.18, 'triangle'); },
      great: () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.08, 0.16, 'triangle', 0.17)); },
      bad: () => tone(240, 0, 0.22, 'sine', 0.2, 150),
      tick: () => tone(900, 0, 0.04, 'square', 0.05),
      whoosh: () => tone(300, 0, 0.18, 'sawtooth', 0.05, 900),
      win: () => { [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.17)); },
      lose: () => { [392, 349.23, 311.13].forEach((f, i) => tone(f, i * 0.14, 0.22, 'sine', 0.16)); },
      note: name => tone(NOTES[name] || 440, 0, 0.32, 'triangle', 0.22)
    };
    return {
      play(name, arg) { try { (sounds[name] || sounds.click)(arg); } catch { /* sin audio */ } },
      note(name) { sound.play('note', name); },
      noteFreq(f, dur = 0.3) { tone(f, 0, dur, 'triangle', 0.22); },
      unlock() { ctx(); },
      get muted() { return muted; },
      setMuted(v) { muted = !!v; store.set('bv:muted', muted ? '1' : '0'); document.dispatchEvent(new CustomEvent('bv:mute', { detail: muted })); },
      toggle() { sound.setMuted(!muted); return muted; }
    };
  })();

  // ---------- trazado ----------
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Texto legible: relleno, contorno y sombra opcionales.
  function text(ctx, str, x, y, o = {}) {
    const size = o.size || 24;
    ctx.save();
    ctx.font = `${o.weight || 600} ${size}px ${o.font || FONT}`;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.rotate) { ctx.translate(x, y); ctx.rotate(o.rotate); x = 0; y = 0; }
    if (o.shadow) { ctx.fillStyle = o.shadow === true ? 'rgba(0,0,0,.28)' : o.shadow; ctx.fillText(str, x + 2, y + 3); }
    if (o.stroke) {
      ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || Math.max(3, size / 6);
      ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = o.color || '#fff';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  // Divide el texto en líneas que quepan en maxW (con la fuente actual si se pasa size).
  function wrap(ctx, str, maxW, o = {}) {
    ctx.save();
    ctx.font = `${o.weight || 600} ${o.size || 24}px ${FONT}`;
    const words = String(str).split(/\s+/), lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    ctx.restore();
    return lines;
  }
  function paragraph(ctx, str, x, y, maxW, o = {}) {
    const lh = o.lineHeight || (o.size || 24) * 1.25;
    const lines = wrap(ctx, str, maxW, o);
    lines.forEach((ln, i) => text(ctx, ln, x, y + i * lh, o));
    return lines.length * lh;
  }

  function panel(ctx, x, y, w, h, o = {}) {
    ctx.save();
    if (o.shadow !== false) { ctx.shadowColor = 'rgba(15,25,60,.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; }
    rr(ctx, x, y, w, h, o.radius === undefined ? 22 : o.radius);
    ctx.fillStyle = o.fill || 'rgba(255,255,255,.94)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (o.stroke !== null) { ctx.lineWidth = o.lineWidth || 4; ctx.strokeStyle = o.stroke || 'rgba(255,255,255,.9)'; ctx.stroke(); }
    ctx.restore();
  }

  function shade(hex, amt) {
    // Aclara (amt>0) u oscurece (amt<0) un color #rrggbb.
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    const f = c => clamp(Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt)), 0, 255);
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  // ---------- efectos ----------
  function makeFx() {
    const parts = [], floats = [];
    let shakeT = 0, shakeMag = 0;
    return {
      burst(x, y, o = {}) {
        const colors = o.colors || ['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff', '#ff9ff3'];
        const n = o.count || 18;
        for (let i = 0; i < n; i++) {
          const a = rnd(TAU), sp = rnd(o.speed || 90, (o.speed || 90) * 2.4);
          parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: rnd(0.5, o.life || 0.95), age: 0,
            size: rnd(4, o.size || 9), color: pick(colors), rot: rnd(TAU), vr: rnd(-8, 8), shape: o.shape || pick(['c', 'r', 's']), g: o.gravity === undefined ? 420 : o.gravity });
        }
      },
      confetti(o = {}) {
        for (let i = 0; i < (o.count || 70); i++) {
          parts.push({ x: rnd(W), y: rnd(-60, -5), vx: rnd(-40, 40), vy: rnd(60, 200), life: rnd(1.6, 3), age: 0, size: rnd(6, 12),
            color: pick(['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff', '#ff9ff3', '#7bd88f']), rot: rnd(TAU), vr: rnd(-6, 6), shape: 'r', g: 40 });
        }
      },
      float(x, y, str, color = '#fff', size = 30) { floats.push({ x, y, str, color, size, age: 0, life: 1.1 }); },
      shake(mag = 6, dur = 0.25) { shakeMag = mag; shakeT = dur; },
      update(dt) {
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i]; p.age += dt;
          if (p.age >= p.life) { parts.splice(i, 1); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        }
        for (let i = floats.length - 1; i >= 0; i--) { floats[i].age += dt; if (floats[i].age >= floats[i].life) floats.splice(i, 1); }
        if (shakeT > 0) shakeT -= dt;
      },
      offset() {
        if (shakeT <= 0) return [0, 0];
        return [rnd(-shakeMag, shakeMag) * Math.min(1, shakeT * 4), rnd(-shakeMag, shakeMag) * Math.min(1, shakeT * 4)];
      },
      draw(ctx) {
        for (const p of parts) {
          const a = 1 - p.age / p.life;
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.6)); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
          if (p.shape === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, TAU); ctx.fill(); }
          else if (p.shape === 's') { star(ctx, 0, 0, p.size * 0.7, p.color); }
          else ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
          ctx.restore();
        }
        for (const f of floats) {
          const k = f.age / f.life;
          text(ctx, f.str, f.x, f.y - 46 * easeOutCubic(k), { size: f.size, color: f.color, stroke: 'rgba(20,30,70,.85)', alpha: 1 - Math.max(0, (k - 0.6) / 0.4), weight: 700 });
        }
      },
      clear() { parts.length = 0; floats.length = 0; shakeT = 0; }
    };
  }

  function star(ctx, x, y, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.46 : r, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = Math.max(2, r / 6); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.stroke(); }
    ctx.restore();
  }
  function heart(ctx, x, y, s, fill, stroke) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 20, s / 20);
    ctx.beginPath();
    ctx.moveTo(0, 7); ctx.bezierCurveTo(-16, -3, -9, -15, 0, -7); ctx.bezierCurveTo(9, -15, 16, -3, 0, 7);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = 2.5; ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.restore();
  }

  // ---------- arranque ----------
  function start(cfg) {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return () => {};
    canvas.width = W * SCALE; canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

    const fx = makeFx();
    const typing = !!cfg.typing;
    const g = {
      ctx, W, H, id: cfg.id, title: cfg.title, fx, sound, store, state: 'ready', t: 0, s: null,
      keys: new Set(), pointer: { x: -99, y: -99, down: false, inside: false },
      bestKey: cfg.best && cfg.best.key, bestValue: 0, newBest: false, result: null,
      countdown: 0, overAge: 0, shakeFree: false, sessions: 0
    };
    let raf = 0, last = 0, alive = true, buttons = [], nextButtons = [], timers = [], clock = 0, inOverlay = false;
    let resumeLock = 0, card = null;
    const listeners = [];
    const on = (target, ev, fn, opt) => { target.addEventListener(ev, fn, opt); listeners.push([target, ev, fn, opt]); };

    // ----- API pública del juego -----
    g.isDown = code => g.keys.has(code);
    g.after = (sec, fn) => { timers.push({ at: clock + sec, fn }); };
    g.say = msg => canvas.setAttribute('aria-label', `${cfg.title}. ${msg}`);
    // Las fichas interactivas detienen el reloj y reciben la entrada en lugar del juego.
    g.showCard = next => {
      card = next;
      buttons = []; g.keys.clear(); g.pointer.down = false;
      g.say(card ? card.label : 'Jugando.');
    };
    g.setBest = value => {
      if (!cfg.best) return false;
      const lowerIsBetter = cfg.best.lowerIsBetter;
      const cur = store.get(cfg.best.key, null);
      const better = cur === null || cur === '' || (lowerIsBetter ? value < Number(cur) : value > Number(cur));
      if (better && (lowerIsBetter || value > 0)) {
        store.set(cfg.best.key, value);
        if (cfg.best.nameKey) store.set(cfg.best.nameKey, store.playerName());
        g.bestValue = value; return true;
      }
      return false;
    };
    g.loadBest = () => { g.bestValue = cfg.best ? store.num(cfg.best.key, 0) : 0; return g.bestValue; };
    let pausedFrom = 'playing';
    g.pause = () => { if (g.state === 'playing' || g.state === 'ready') { pausedFrom = g.state; g.state = 'paused'; g.keys.clear(); g.say('En pausa. Pulsa Escape o Enter para seguir.'); sound.play('click'); } };
    g.resume = () => {
      if (g.state !== 'paused') return;
      g.state = pausedFrom; g.keys.clear(); resumeLock = card ? 0 : 0.15;
      if (card) buttons = buttons.filter(b => !b.overlay);
      g.say(card ? card.label : 'Jugando.');
    };
    g.restart = () => reset();
    g.exit = () => { if (typeof window.goBack === 'function') window.goBack(); };
    g.finish = (res = {}) => {
      if (g.state === 'over') return;
      g.state = 'over'; g.overAge = 0; g.keys.clear();
      g.result = Object.assign({ title: '¡Muy bien!', subtitle: '', stars: 0, score: null, stats: [], win: true }, res);
      if (cfg.best && typeof g.result.score === 'number') g.newBest = g.setBest(g.result.score);
      g.loadBest();
      if (g.result.win !== false) { sound.play('win'); fx.confetti({ count: 80 }); } else sound.play('lose');
      g.say(`${g.result.title} ${g.result.subtitle || ''}`);
    };

    // ----- interfaz inmediata -----
    // Botón con ratón/táctil y, opcionalmente, atajo de teclado.
    g.ui = {
      button(id, x, y, w, h, label, o = {}) {
        const hover = !o.disabled && g.pointer.inside && g.pointer.x >= x && g.pointer.x <= x + w && g.pointer.y >= y && g.pointer.y <= y + h;
        const base = o.color || '#ff7a59';
        ctx.save();
        const lift = hover ? -2 : 0;
        ctx.translate(0, lift);
        rr(ctx, x, y + 5, w, h, o.radius === undefined ? Math.min(20, h / 2) : o.radius);
        ctx.fillStyle = shade(base, -0.28); ctx.fill();
        rr(ctx, x, y, w, h, o.radius === undefined ? Math.min(20, h / 2) : o.radius);
        const grad = ctx.createLinearGradient(0, y, 0, y + h);
        grad.addColorStop(0, shade(base, hover ? 0.28 : 0.16)); grad.addColorStop(1, base);
        ctx.fillStyle = o.disabled ? '#b7bfcc' : grad; ctx.fill();
        if (o.selected) { ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#2b3a67'; ctx.stroke(); }
        ctx.restore();
        text(ctx, label, x + w / 2, y + h / 2 + lift + 1, { size: o.size || Math.min(30, h * 0.5), color: o.textColor || '#fff', stroke: o.textColor ? null : 'rgba(0,0,0,.18)', strokeW: 3, weight: 700 });
        if (o.key) {
          rr(ctx, x + 6, y + 6 + lift, 22, 22, 7); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
          text(ctx, String(o.key).toUpperCase(), x + 17, y + 18 + lift, { size: 14, color: '#2b3a67', weight: 700 });
        }
        if (!o.disabled) nextButtons.push({ id, x, y, w, h, onClick: o.onClick, key: o.key, overlay: inOverlay });
      },
      hud(o = {}) {
        const y = 12;
        const chip = (x, w, draw) => {
          rr(ctx, x, y, w, 40, 20); ctx.fillStyle = 'rgba(20,30,70,.62)'; ctx.fill();
          // Borde claro para que el marcador se distinga también sobre fondos oscuros.
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.stroke();
          draw(x, w);
        };
        let left = 14;
        if (o.score !== undefined) {
          const label = String(o.score);
          chip(left, 56 + label.length * 13, (x) => { star(ctx, x + 22, y + 20, 14, '#ffd23f', '#b07d00'); text(ctx, label, x + 42, y + 21, { size: 24, align: 'left', color: '#fff', weight: 700 }); });
          left += 66 + label.length * 13;
        }
        if (o.level !== undefined) {
          const label = String(o.level);
          ctx.save(); ctx.font = `700 20px ${FONT}`; const tw = ctx.measureText(label).width; ctx.restore();
          chip(left, tw + 32, (x) => { text(ctx, label, x + 16, y + 21, { size: 20, align: 'left', color: '#fff', weight: 700 }); });
        }
        let right = W - 14;
        if (o.time !== undefined) {
          const label = typeof o.time === 'string' ? o.time : String(Math.max(0, Math.ceil(o.time)));
          const w = 64 + label.length * 12;
          chip(right - w, w, (x) => { text(ctx, '⏱', x + 22, y + 21, { size: 20 }); text(ctx, label, x + 40, y + 21, { size: 24, align: 'left', color: o.time <= 10 && typeof o.time === 'number' ? '#ffb4a8' : '#fff', weight: 700 }); });
          right -= w + 8;
        }
        if (o.lives !== undefined) {
          const max = o.maxLives || o.lives, w = 18 + max * 30;
          chip(right - w, w, (x) => { for (let i = 0; i < max; i++) heart(ctx, x + 30 + i * 30, y + 21, 24, i < o.lives ? '#ff5d73' : 'rgba(255,255,255,.28)', i < o.lives ? '#a8243b' : null); });
          right -= w + 8;
        }
        if (o.best) {
          const label = '🏆 ' + o.best, w = 40 + label.length * 11;
          chip(right - w, w, (x) => { text(ctx, label, x + w / 2, y + 21, { size: 19, color: '#ffe9a0', weight: 700 }); });
        }
      }
    };

    // ----- ciclo de vida -----
    function reset() {
      card = null;
      fx.clear(); timers = []; clock = 0; buttons = []; nextButtons = [];
      g.t = 0; g.result = null; g.newBest = false; g.sessions++;
      g.loadBest();
      g.s = cfg.init ? cfg.init(g) : {};
      g.countdown = cfg.countdown === false ? 0 : 2.4;
      g.state = g.countdown > 0 ? 'ready' : 'playing';
      g.keys.clear();
      g.say(cfg.countdown === false ? 'Jugando.' : 'Preparados.');
      if (g.state === 'playing' && cfg.onStart) cfg.onStart(g.s, g);
    }

    function pointerPos(e) {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    // Fuera de la partida (cuenta atrás, pausa, final) solo responden los botones del panel superpuesto.
    function hitButton(x, y) {
      for (let i = buttons.length - 1; i >= 0; i--) {
        const b = buttons[i];
        if (g.state !== 'playing' && !b.overlay) continue;
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
      }
      return null;
    }

    // Botones estándar de pausa y de fin de partida.
    function overlayButtons() {
      inOverlay = true;
      try {
        overlayButtonsInner();
      } finally { inOverlay = false; }
    }
    function overlayButtonsInner() {
      if (g.state === 'paused') {
        g.ui.button('resume', W / 2 - 130, 292, 260, 56, '▶ Seguir', { color: '#34b36b', key: '⏎', onClick: () => g.resume() });
        g.ui.button('again-p', W / 2 - 130, 360, 124, 48, '🔁 Otra vez', { color: '#5c7cff', size: 20, onClick: () => reset() });
        g.ui.button('menu-p', W / 2 + 6, 360, 124, 48, '☰ Menú', { color: '#8a6bd6', size: 20, onClick: () => g.exit() });
      } else if (g.state === 'over') {
        g.ui.button('again', W / 2 - 200, 392, 190, 56, '🔁 Otra vez', { color: '#34b36b', key: '⏎', onClick: () => { if (g.overAge > 0.4) reset(); } });
        g.ui.button('menu', W / 2 + 10, 392, 190, 56, '☰ Menú', { color: '#8a6bd6', onClick: () => g.exit() });
      }
    }

    function drawOverlays(dt) {
      if (g.state === 'ready') {
        const k = g.countdown;
        const label = k > 1.6 ? '¡Preparados!' : k > 0.8 ? '¡Listos!' : '¡YA!';
        const frac = (k % 0.8) / 0.8;
        ctx.save(); ctx.fillStyle = 'rgba(20,30,70,.28)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        const sc = 0.7 + 0.5 * easeOutBack(clamp(1 - frac, 0, 1));
        ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc);
        text(ctx, label, 0, 0, { size: 84, color: '#ffe066', stroke: '#c2410c', strokeW: 10, weight: 700, shadow: true });
        ctx.restore();
      } else if (g.state === 'paused') {
        ctx.save(); ctx.fillStyle = 'rgba(20,30,70,.62)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        panel(ctx, W / 2 - 190, 130, 380, 296, { fill: 'rgba(255,255,255,.96)' });
        text(ctx, '⏸ Pausa', W / 2, 188, { size: 52, color: '#2b3a67', weight: 700 });
        text(ctx, 'Respira y sigue cuando quieras', W / 2, 250, { size: 22, color: '#5a6b99' });
        overlayButtons();
      } else if (g.state === 'over' && g.result) {
        g.overAge += dt;
        const r = g.result, a = easeOutCubic(clamp(g.overAge / 0.4, 0, 1));
        ctx.save(); ctx.fillStyle = `rgba(20,30,70,${0.55 * a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
        ctx.save(); ctx.translate(0, (1 - a) * 40); ctx.globalAlpha = a;
        panel(ctx, W / 2 - 250, 60, 500, 410, { fill: 'rgba(255,255,255,.97)' });
        text(ctx, r.title, W / 2, 108, { size: 44, color: r.win === false ? '#d9603f' : '#2b3a67', weight: 700 });
        // Maquetación adaptable: subtítulo (máx. 2 líneas) → estrellas → puntos → récord → estadísticas, siempre por encima de los botones (y=392).
        let sh = 0;
        if (r.subtitle) {
          const lines = wrap(ctx, r.subtitle, 440, { size: 22 }).slice(0, 2);
          lines.forEach((ln, i) => text(ctx, ln, W / 2, 152 + i * 26, { size: 22, color: '#5a6b99' }));
          sh = lines.length * 26;
        }
        const starY = 150 + sh + 34;
        for (let i = 0; i < 3; i++) {
          const pop = easeOutBack(clamp((g.overAge - 0.25 - i * 0.18) / 0.35, 0, 1));
          ctx.save(); ctx.translate(W / 2 + (i - 1) * 86, starY); ctx.scale(pop, pop);
          star(ctx, 0, 0, i === 1 ? 38 : 32, i < r.stars ? '#ffd23f' : '#dfe5f2', i < r.stars ? '#c98a00' : '#bcc6dc');
          ctx.restore();
        }
        let y = starY + 68;
        if (typeof r.score === 'number') {
          text(ctx, `${r.scoreLabel || 'Puntos'}: ${r.score}`, W / 2, y, { size: 30, color: '#2b3a67', weight: 700 }); y += 34;
          if (cfg.best) {
            text(ctx, g.newBest ? '🏆 ¡Nuevo récord!' : `🏆 Récord: ${g.bestValue || 0}`, W / 2, y, { size: 22, color: g.newBest ? '#d97706' : '#5a6b99', weight: 700 }); y += 28;
          }
        }
        const stats = (r.stats || []).slice(0, 2).map(st => `${st[0]}: ${st[1]}`);
        if (stats.length && y <= 376) {
          const one = stats.join('   ·   ');
          if (wrap(ctx, one, 460, { size: 20 }).length === 1) text(ctx, one, W / 2, y, { size: 20, color: '#5a6b99' });
          else text(ctx, stats[0], W / 2, y, { size: 20, color: '#5a6b99' });
        }
        overlayButtons();
        ctx.restore();
      }
    }

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const dt = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      if (g.state === 'ready') {
        g.countdown -= dt;
        if (g.countdown <= 0) { g.state = 'playing'; g.say('Jugando.'); if (cfg.onStart) cfg.onStart(g.s, g); }
      }
      if (g.state === 'playing' && !card) {
        clock += dt; g.t += dt;
        if (resumeLock > 0) resumeLock -= dt;
        for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= clock) { const t = timers.splice(i, 1)[0]; t.fn(); }
        if (cfg.update) cfg.update(g.s, dt, g);
      }
      if (g.state !== 'paused' && !card) fx.update(dt);
      // dibujo
      nextButtons = [];
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      const [ox, oy] = card ? [0, 0] : fx.offset();
      ctx.translate(ox, oy);
      if (cfg.render) cfg.render(ctx, g.s, g);
      if (!card) fx.draw(ctx);
      ctx.restore();
      if (card) {
        nextButtons = [];
        ctx.save(); card.render(ctx); ctx.restore();
      }
      drawOverlays(dt);
      buttons = nextButtons;
    }

    // ----- entrada -----
    const isTyping = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    function onKeyDown(e) {
      if (isTyping(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key;
      // Evita desplazar la página o abrir la búsqueda rápida mientras se juega.
      if (key.length === 1 || key.startsWith('Arrow') || key === 'Backspace' || key === ' ' || key === 'Enter') e.preventDefault();
      // Tab se queda en el juego solo mientras se juega con el foco en el lienzo; en pausa o al final permite salir al resto de botones.
      if (key === 'Tab' && g.state === 'playing' && e.target === canvas) e.preventDefault();
      sound.unlock();
      if (e.repeat) { g.keys.add(e.code); return; }
      g.keys.add(e.code);
      if (g.state === 'paused') {
        if (key === 'Enter' || key === ' ' || key === 'Escape' || (!typing && (key === 'p' || key === 'P'))) g.resume();
        return;
      }
      if (g.state === 'over') {
        if (g.overAge > 0.6 && (key === 'Enter' || key === ' ' || key === 'r' || key === 'R')) reset();
        return;
      }
      if (key === 'Escape') { g.pause(); return; }
      if (!typing && (key === 'p' || key === 'P')) { g.pause(); return; }
      if (g.state === 'ready') {
        if (key === 'Enter' || key === ' ') g.countdown = Math.min(g.countdown, 0.01);
        return;
      }
      if (g.state !== 'playing' || resumeLock > 0) return;
      if (card) { card.onKey(e); return; }
      const shortcut = buttons.find(b => b.key && noAccent(b.key) === noAccent(key));
      if (shortcut && shortcut.onClick) { shortcut.onClick(); return; }
      if (cfg.onKey) cfg.onKey(e, g.s, g);
    }
    function onKeyUp(e) { g.keys.delete(e.code); }
    function pauseForFocus() {
      g.keys.clear();
      if (g.state === 'playing') g.pause();
    }
    function onPointer(type) {
      return e => {
        const p = pointerPos(e);
        g.pointer.x = p.x; g.pointer.y = p.y; g.pointer.inside = type !== 'leave';
        if (type === 'down') {
          sound.unlock(); g.pointer.down = true;
          if (canvas.focus) canvas.focus({ preventScroll: true });
          const b = hitButton(p.x, p.y);
          if (b) { if (b.onClick) b.onClick(); sound.play('click'); e.preventDefault(); return; }
          if (g.state === 'paused') { g.resume(); return; }
          if (g.state === 'ready') { g.countdown = Math.min(g.countdown, 0.01); return; }
        }
        if (type === 'up' || type === 'leave') g.pointer.down = false;
        if (!card && g.state === 'playing' && resumeLock <= 0 && cfg.onPointer && type !== 'leave') cfg.onPointer(type, p.x, p.y, g.s, g);
      };
    }

    on(document, 'keydown', onKeyDown);
    on(document, 'keyup', onKeyUp);
    on(window, 'blur', pauseForFocus);
    on(document, 'visibilitychange', () => { if (document.hidden) pauseForFocus(); });
    on(canvas, 'pointerdown', onPointer('down'));
    on(canvas, 'pointermove', onPointer('move'));
    on(canvas, 'pointerup', onPointer('up'));
    on(canvas, 'pointerleave', onPointer('leave'));
    on(canvas, 'pointercancel', onPointer('leave'));
    on(canvas, 'contextmenu', e => e.preventDefault());
    canvas.style.cursor = 'default';
    canvas.style.touchAction = 'none';

    reset();
    last = performance.now();
    raf = requestAnimationFrame(frame);
    window.GameKit.current = g;

    return function cleanup() {
      alive = false;
      if (window.GameKit.current === g) window.GameKit.current = null;
      cancelAnimationFrame(raf);
      listeners.forEach(([t, ev, fn, opt]) => t.removeEventListener(ev, fn, opt));
      listeners.length = 0;
      g.keys.clear(); timers = []; buttons = []; nextButtons = [];
      fx.clear();
      canvas.style.cursor = '';
      canvas.style.touchAction = '';
      canvas.removeAttribute('aria-label');
      if (cfg.cleanup) { try { cfg.cleanup(g.s, g); } catch (err) { console.error(err); } }
    };
  }

  window.GameKit = {
    W, H, SCALE, FONT, TAU, start, store, sound,
    clamp, lerp, rnd, rint, pick, shuffle, noAccent, easeOutBack, easeOutCubic, shade,
    rr, text, wrap, paragraph, panel, star, heart
  };
})();
