// Letras y globos · teclado para 4–6 años. Pulsa la letra del globo (o tócalo) para reventarlo.
window.registerGame = function () {
  const K = GameKit, A = K.art;
  const POOL = ['a', 's', 'd', 'f', 'j', 'k', 'l', 'ñ', 'g', 'h', 'e', 'i', 'o', 'r', 'u', 't', 'y', 'p', 'w', 'q', 'z', 'x', 'c', 'v', 'b', 'n', 'm'];
  const COLORS = ['#ff5d73', '#ff9f1c', '#2ec4b6', '#4d8bff', '#9b5de5', '#f15bb5', '#3bb273', '#ef476f'];
  const DURATION = 60;

  function lettersFor(level) { return POOL.slice(0, Math.min(POOL.length, 8 + level * 3)); }

  function spawn(s) {
    const letters = lettersFor(s.level);
    const used = new Set(s.balloons.map(b => b.ch));
    const free = letters.filter(l => !used.has(l));
    const ch = K.pick(free.length ? free : letters);
    for (let tries = 0; tries < 12; tries++) {
      const x = K.rnd(60, 740);
      if (s.balloons.every(b => Math.abs(b.x - x) > 84 || b.y < 360)) {
        s.balloons.push({ x, y: K.H + 60, ch, color: K.pick(COLORS), phase: K.rnd(6.3), vx: 0 });
        return;
      }
    }
  }

  function pop(g, s, b) {
    s.balloons.splice(s.balloons.indexOf(b), 1);
    s.pops++; s.cheer = 0.7;
    g.fx.burst(b.x, b.y, { colors: [b.color, '#fff', '#ffd23f'], count: 16 });
    g.fx.float(b.x, b.y - 20, '+1', '#fff');
    g.sound.play('pop');
    if (s.pops % 8 === 0) { s.level++; g.fx.float(K.W / 2, 150, '¡Nivel ' + s.level + '!', '#ffe066', 40); g.sound.play('great'); }
  }

  return K.start({
    id: 'letras-globos', title: 'Letras y globos', typing: true,
    best: { key: 'letrasGlobosHigh', nameKey: 'letrasGlobosHighName' },
    init: () => ({ balloons: [], level: 1, pops: 0, left: DURATION, spawnIn: 0.2, cheer: 0, oops: 0, miss: 0 }),
    update(s, dt, g) {
      s.left -= dt; s.cheer = Math.max(0, s.cheer - dt); s.oops = Math.max(0, s.oops - dt);
      s.spawnIn -= dt;
      const cap = Math.min(7, 3 + s.level);
      if (s.spawnIn <= 0 && s.balloons.length < cap) { spawn(s); s.spawnIn = Math.max(0.65, 1.7 - s.level * 0.12); }
      const speed = Math.min(120, 46 + s.level * 7);
      for (const b of s.balloons) { b.y -= speed * dt; b.x += Math.sin(g.t * 1.6 + b.phase) * 14 * dt; }
      // Los globos que escapan solo se pierden, sin castigo.
      s.balloons = s.balloons.filter(b => { if (b.y < -90) { s.miss++; return false; } return true; });
      if (s.left <= 0) {
        const stars = s.pops >= 30 ? 3 : s.pops >= 20 ? 2 : s.pops >= 10 ? 1 : 0;
        g.finish({
          title: stars >= 2 ? '¡Qué bien tecleas!' : '¡Buen trabajo!',
          subtitle: stars === 3 ? '¡Eres un campeón de los globos!' : 'Cada intento te hace más rápido.',
          stars, score: s.pops, scoreLabel: 'Globos', stats: [['Nivel', s.level]]
        });
      }
    },
    onKey(e, s, g) {
      if (e.key.length !== 1) return;
      const ch = K.noAccent(e.key);
      const matches = s.balloons.filter(b => b.y < K.H - 10 && K.noAccent(b.ch) === ch).sort((a, b) => a.y - b.y);
      if (matches.length) pop(g, s, matches[0]);
      else { s.oops = 0.45; g.sound.play('bad'); }
    },
    onPointer(type, x, y, s, g) {
      if (type !== 'down') return;
      const hit = s.balloons.filter(b => Math.hypot(b.x - x, (b.y - 6) - y) < 44).sort((a, b) => a.y - b.y)[0];
      if (hit) pop(g, s, hit);
    },
    render(ctx, s, g) {
      A.bg(ctx, 'sky', g.t);
      const target = s.balloons.filter(b => b.y < K.H - 30).sort((a, b) => a.y - b.y)[0];
      s.balloons.forEach(b => A.balloon(ctx, b.x, b.y, 34, b.color, b.ch.toUpperCase(), { sway: g.t * 2 + b.phase, size: 36 }));
      // Teclado de ayuda
      K.panel(ctx, 214, 338, 372, 150, { fill: 'rgba(255,255,255,.6)', stroke: null, radius: 18 });
      A.keyboard(ctx, 220, 342, 360, { highlight: target && target.ch, dim: true });
      A.mascot(ctx, 'bruno', 96, 420, 40, { mood: s.oops > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : 'happy', t: g.t, wave: s.cheer > 0 });
      A.mascot(ctx, 'vega', 704, 420, 40, { mood: s.oops > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : 'happy', t: g.t + 1, flip: true, wave: s.cheer > 0 });
      if (target && s.pops < 6) {
        const f = A.fingerOf(target.ch);
        if (f) K.text(ctx, `Mano ${f.hand} · dedo ${f.finger}`, K.W / 2, 322, { size: 20, color: '#2b3a67', stroke: 'rgba(255,255,255,.9)', strokeW: 5, weight: 700 });
      }
      g.ui.hud({ score: s.pops, level: 'Nivel ' + s.level, time: s.left, best: g.bestValue || undefined });
    }
  });
};
