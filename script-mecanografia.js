// Misión mecanografía · copia frases con tus mascotas y mide tu velocidad (ppm) y tu precisión.
// Las mayúsculas, las tildes y los signos se escriben solos: solo hay que acertar letras y espacios.
window.registerGame = function () {
  const K = GameKit, A = K.art;

  const MISSION = [1, 2, 2, 3];
  const TIERS = {
    1: { label: '🌱 Calentamiento', color: '#2fbf71', ink: '#1f8f55' },
    2: { label: '🔥 Reto', color: '#ff8a3d', ink: '#d9480f' },
    3: { label: '🏆 Gran final', color: '#9b5de5', ink: '#7b3fc4' }
  };

  const FRASES = [
    'Mi casa tiene un jardín', 'El pez nada en el mar', 'Vamos al cole en bici', 'Me encanta el chocolate',
    'Hoy toca clase de mates', 'El cohete sube al cielo', 'Mi perro come galletas', 'Vega toca el piano',
    'Un barco cruza el río', 'La rana salta muy alto', 'Mi bici es de color rojo', 'Las nubes parecen algodón',
    'Los pájaros cantan al amanecer', 'En otoño caen las hojas de los árboles', 'El autobús llega a la parada a las ocho',
    'Por la tarde merendamos pan con queso', 'La profesora nos cuenta una historia', 'Los delfines saltan sobre las olas del mar',
    'Mi abuelo planta tomates en su huerto', 'Cada mañana riego las flores del balcón', 'Un dragón de papel vuela sobre la ciudad',
    'Después de la lluvia sale el arcoíris', 'El payaso hace reír a todos los niños', 'Mi hermana dibuja un castillo con rotuladores',
    'Esta noche veremos las estrellas con el telescopio de mi tío', 'El domingo iremos de excursión al bosque con toda la familia',
    'Cuando sea mayor quiero ser astronauta y viajar hasta Marte', 'En verano nos bañamos en la piscina y comemos helado de fresa',
    'La tortuga caminaba despacio, pero llegó a la meta sin parar', 'Un pequeño dragón aprendió a volar cuando dejó de tener miedo',
    'Los exploradores cruzaron la montaña para encontrar el tesoro', 'Compartir los juguetes con los amigos nos hace muy felices',
    'Si cuidamos el mar, los peces y las tortugas vivirán felices', 'Bruno y Vega construyen un cohete de cartón en el salón'
  ];
  const REFRANES = [
    'A mal tiempo, buena cara', 'Más vale tarde que nunca', 'Poco a poco se va lejos', 'El que la sigue la consigue',
    'En boca cerrada no entran moscas', 'Perro ladrador, poco mordedor', 'Del dicho al hecho hay mucho trecho',
    'Cuando el río suena, agua lleva', 'No dejes para mañana lo que puedas hacer hoy', 'A caballo regalado no le mires el diente',
    'No por mucho madrugar amanece más temprano', 'Más vale pájaro en mano que ciento volando',
    'Camarón que se duerme, se lo lleva la corriente', 'Quien siembra vientos recoge tempestades'
  ];

  const norm = ch => (ch === 'ñ' || ch === 'Ñ' ? 'ñ' : K.noAccent(ch));
  const typable = ch => /[a-záéíóúüñ ]/i.test(ch);
  const tierOf = len => (len <= 26 ? 1 : len <= 48 ? 2 : 3);
  const fmtTime = sec => { const t = Math.floor(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

  function buildPool() {
    const pool = [], seen = new Set();
    const add = (list, kind) => list.forEach(raw => {
      const t = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
      if (seen.has(t) || t.length > 72) return;
      seen.add(t);
      const keys = [...t].map(c => (typable(c) ? norm(c) : null));
      pool.push({ t, kind, tier: tierOf(t.length), keys, n: keys.filter(k => k !== null).length });
    });
    add((K.data && K.data.frases) || [], 'frase');
    add(FRASES, 'frase');
    add(REFRANES, 'refrán');
    return pool;
  }

  function pickMission() {
    const pool = buildPool(), used = new Set();
    return MISSION.map(tier => {
      let list = pool.filter(p => p.tier === tier && !used.has(p.t));
      if (!list.length) list = pool.filter(p => !used.has(p.t));
      const p = K.pick(list);
      used.add(p.t);
      return p;
    });
  }

  const current = s => s.frases[Math.min(s.idx, s.frases.length - 1)];
  function skipSigns(s) {
    const f = current(s);
    while (s.pos < f.keys.length && f.keys[s.pos] === null) s.pos++;
  }
  const accuracy = s => (s.correct + s.errors ? Math.round(100 * s.correct / (s.correct + s.errors)) : 100);
  const wpmOf = s => (s.elapsed > 0 ? Math.round(s.correct / 5 / (s.elapsed / 60)) : 0);
  const mood = s => (s.sad > 0 ? 'sad' : s.cheer > 0 ? 'cheer' : s.wow > 0 ? 'wow' : 'happy');

  // Reparte la frase en líneas y calcula la caja de texto (la fuente puede tardar en cargar: no se memoiza).
  function layout(ctx, s, idx) {
    const f = s.frases[Math.min(idx === undefined ? s.idx : idx, s.frases.length - 1)];
    const card = { x: 36, y: 96, w: 728, h: s.help ? 222 : 296 };
    // Tamaño de letra: el mayor que mantiene la frase en pocas líneas (con ayuda queda menos sitio).
    const sizes = s.help ? [[42, 1], [36, 2], [32, 2]] : [[48, 1], [42, 2], [38, 3]];
    let fs = sizes[sizes.length - 1][0], rows = [];
    for (const [size, maxLines] of sizes) {
      rows = K.wrap(ctx, f.t, card.w - 96, { size, weight: 600 });
      fs = size;
      if (rows.length <= maxLines) break;
    }
    const lh = Math.round(fs * 1.5);
    let start = 0;
    const lines = rows.map(text => {
      const ln = { text, start };
      start += text.length + 1;
      return ln;
    });
    ctx.save();
    ctx.font = `600 ${fs}px ${K.FONT}`;
    lines.forEach(l => { l.w = ctx.measureText(l.text).width; });
    ctx.restore();
    const blockW = Math.max(...lines.map(l => l.w));
    const top = card.y + 52, bottom = card.y + card.h - 40;
    return { f, fs, lh, card, lines, x0: card.x + (card.w - blockW) / 2, y0: top + (bottom - top - lines.length * lh) / 2 + lh / 2 };
  }

  // Posición (en el lienzo) del carácter número `pos` de la frase actual.
  function cursorAt(ctx, s, pos) {
    const L = layout(ctx, s);
    const i = L.lines.findIndex(l => pos >= l.start && pos <= l.start + l.text.length);
    if (i < 0) return { x: K.W / 2, y: 200 };
    const ln = L.lines[i];
    ctx.save();
    ctx.font = `600 ${L.fs}px ${K.FONT}`;
    const w = ctx.measureText(ln.text.slice(0, pos - ln.start)).width;
    ctx.restore();
    return { x: L.x0 + w, y: L.y0 + i * L.lh };
  }

  function typedCount(s) {
    let n = 0;
    for (let i = 0; i < s.idx; i++) n += s.frases[i].n;
    const f = current(s);
    if (!s.done) for (let i = 0; i < s.pos && i < f.keys.length; i++) if (f.keys[i] !== null) n++;
    return s.done ? s.total : n;
  }

  function finishMission(s, g) {
    const wpm = Math.max(1, wpmOf(s)), acc = accuracy(s);
    const stars = acc >= 95 && wpm >= 12 ? 3 : acc >= 90 && wpm >= 7 ? 2 : 1;
    g.finish({
      title: stars === 3 ? '¡Mecanógrafo estrella!' : stars === 2 ? '¡Misión cumplida!' : '¡Misión completada!',
      subtitle: stars === 3 ? '¡Rápido y sin fallos!' : acc < 90 ? 'Con calma, cada letra cuenta.' : 'Cada vez irás más rápido.',
      stars, score: wpm, scoreLabel: 'Palabras por minuto',
      stats: [['Precisión', `${acc} %  ·  Tiempo ${fmtTime(s.elapsed)}`]], win: true
    });
  }

  function completePhrase(s, g, last) {
    const c = last;
    g.fx.burst(c.x, c.y, { count: 24, colors: ['#ffd23f', '#ff6b9d', '#4ecdc4', '#6c8cff', '#7bd88f'] });
    s.cheer = 1.4; s.sad = 0;
    if (s.idx >= s.frases.length - 1) { s.done = true; finishMission(s, g); return; }
    g.sound.play('great');
    g.fx.float(K.W / 2, 150, `¡Frase ${s.idx + 1} lista!`, '#fff', 38);
    s.idx++; s.pos = 0; s.pop = 0; s.errRun = 0; s.nTry = 0;
    skipSigns(s);
    g.say(`Escribe: ${current(s).t}`);
  }

  function attempt(s, g, k) {
    const f = current(s), want = f.keys[s.pos];
    s.started = true;
    s.pressed = k; s.pressedT = 0.16;
    let ok = k === want;
    if (!ok && want === 'ñ' && k === 'n') { s.nTry++; ok = s.nTry > 1; }
    if (ok) {
      const at = cursorAt(g.ctx, s, s.pos);
      s.correct++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.errRun = 0; s.nTry = 0; s.pos++;
      g.sound.play('tick');
      g.fx.burst(at.x + 10, at.y + 22, { count: 3, speed: 50, colors: ['#ffd23f', '#7bd88f', '#ffffff'], life: 0.5, size: 6, gravity: 120 });
      skipSigns(s);
      if (s.streak % 15 === 0) { s.wow = 1;       g.fx.float(s.help ? 698 : 680, s.help ? 372 : 392, `🔥 ¡Racha de ${s.streak}!`, '#ffe066', 28); g.sound.play('good'); }
      if (s.pos >= f.keys.length) completePhrase(s, g, at);
    } else {
      s.errors++; s.streak = 0; s.errRun++;
      s.err = 0.45; s.sad = 0.9;
      g.sound.play('bad');
      s.errMsg = K.pick(['¡Casi!', '¡Ojo!', '¡Otra vez!']);
      g.fx.float(s.help ? 98 : 120, s.help ? 366 : 392, s.errMsg, '#ffb4a8', 28);
    }
  }

  function drawTrack(ctx, s, vt) {
    const x0 = 76, x1 = 724, y = 72;
    ctx.save();
    K.rr(ctx, x0 - 8, y - 8, x1 - x0 + 16, 16, 8);
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    const px = x0 + (x1 - x0) * s.prog;
    if (px > x0 + 2) {
      K.rr(ctx, x0 - 8, y - 8, px - x0 + 8, 16, 8);
      const gr = ctx.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#ff7a59');
      ctx.fillStyle = gr; ctx.fill();
    }
    let acc = 0;
    s.frases.forEach((f, i) => {
      acc += f.n;
      if (i < s.frases.length - 1) {
        const done = i < s.idx;
        K.star(ctx, x0 + (x1 - x0) * acc / s.total, y, 14, done ? '#ffd23f' : '#ffffff', done ? '#c98a00' : '#b9a7d8');
      }
    });
    for (let k = 1; k <= 3; k++) {
      ctx.globalAlpha = 0.55 - k * 0.12;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(px - 14 - k * 9, y + 2, 8 - k, 0, K.TAU); ctx.fill();
    }
    ctx.restore();
    A.emoji(ctx, '🌍', 40, y, 32);
    A.emoji(ctx, '🌙', 760, y, 32);
    A.emoji(ctx, '🚀', px + 2, y - 3 + Math.sin(vt * 6) * 2, 34, { rotate: Math.PI / 4 });
  }

  function drawCard(ctx, s, vt) {
    const L = layout(ctx, s), { card, fs, lh, f } = L;
    const tier = TIERS[f.tier];
    const k = K.easeOutBack(K.clamp(s.pop / 0.35, 0, 1));
    ctx.save();
    ctx.translate(card.x + card.w / 2, card.y + card.h / 2);
    const sc = 0.93 + 0.07 * k;
    ctx.scale(sc, sc);
    ctx.translate(-(card.x + card.w / 2), -(card.y + card.h / 2));
    K.panel(ctx, card.x, card.y, card.w, card.h, { fill: '#fffdf6', stroke: s.err > 0 ? '#ff7b7b' : tier.color, lineWidth: 6, radius: 26 });
    // cabecera
    const wpm = s.elapsed >= 4 ? wpmOf(s) : '–';
    K.text(ctx, `⚡ ${wpm} ppm`, card.x + 26, card.y + 28, { size: 22, align: 'left', color: '#2b3a67', weight: 700 });
    K.text(ctx, `${tier.label} · ${f.kind === 'refrán' ? '📜 Refrán' : '💬 Frase'}`, card.x + card.w / 2, card.y + 28, { size: 22, color: tier.ink, weight: 700 });
    K.text(ctx, `🎯 ${accuracy(s)} %`, card.x + card.w - 26, card.y + 28, { size: 22, align: 'right', color: '#2b3a67', weight: 700 });
    ctx.strokeStyle = 'rgba(80,110,200,.18)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(card.x + 22, card.y + 50); ctx.lineTo(card.x + card.w - 22, card.y + 50); ctx.stroke();
    // texto con renglones de cuaderno
    ctx.font = `600 ${fs}px ${K.FONT}`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const total = f.keys.length;
    L.lines.forEach((ln, li) => {
      const y = L.y0 + li * lh;
      ctx.strokeStyle = 'rgba(80,140,220,.28)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L.x0 - 12, y + lh * 0.46); ctx.lineTo(L.x0 + ln.w + 12, y + lh * 0.46); ctx.stroke();
      const n = K.clamp(s.pos - ln.start, 0, ln.text.length);
      const typed = ln.text.slice(0, n), rest = ln.text.slice(n);
      const tw = ctx.measureText(typed).width;
      const hasCursor = !s.done && s.pos < total && s.pos >= ln.start && s.pos <= ln.start + ln.text.length;
      if (hasCursor) {
        const ch = rest[0] || ' ';
        const cw = Math.max(ctx.measureText(ch).width, fs * 0.42);
        const jitter = s.err > 0 ? Math.sin(s.err * 70) * 4 : 0;
        const bx = L.x0 + tw - 4 + jitter, by = y - lh * 0.4, bw = cw + 8, bh = lh * 0.8;
        ctx.save();
        K.rr(ctx, bx, by, bw, bh, 9);
        ctx.fillStyle = s.err > 0 ? '#ffb3b3' : '#ffe680'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = s.err > 0 ? '#e5484d' : '#ffb703'; ctx.stroke();
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(vt * 9);
        K.rr(ctx, bx + 4, by + bh + 1, bw - 8, 5, 2.5);
        ctx.fillStyle = '#ff7a59'; ctx.fill();
        ctx.restore();
        if (ch === ' ') {
          ctx.save();
          ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(bx + 9, y - 6); ctx.lineTo(bx + 9, y + 6); ctx.lineTo(bx + bw - 9, y + 6); ctx.lineTo(bx + bw - 9, y - 6); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = '#1f9d55'; ctx.fillText(typed, L.x0, y);
      ctx.fillStyle = '#34406b'; ctx.fillText(rest, L.x0 + tw, y);
    });
    // pie
    const fy = card.y + card.h - 22;
    const want = f.keys[s.pos];
    if (!s.started) {
      K.text(ctx, '✋ ¡Empieza a escribir cuando quieras!', card.x + 26, fy, { size: 20, align: 'left', color: '#e8590c', weight: 700, alpha: 0.7 + 0.3 * Math.sin(vt * 4) });
    } else if (s.errRun >= 2 && want) {
      K.text(ctx, `👉 Busca la tecla ${want === ' ' ? 'ESPACIO' : want.toUpperCase()}`, card.x + 26, fy, { size: 20, align: 'left', color: '#d6336c', weight: 700 });
    } else if (s.err > 0) {
      K.text(ctx, `😅 ${s.errMsg} Inténtalo de nuevo`, card.x + 26, fy, { size: 20, align: 'left', color: '#d6336c', weight: 700 });
    } else if (s.streak >= 8) {
      K.text(ctx, `🔥 ¡Racha de ${s.streak}!`, card.x + 26, fy, { size: 20, align: 'left', color: '#e8590c', weight: 700 });
    }
    K.text(ctx, s.help ? 'Tab · ocultar teclado de ayuda' : 'Tab · mostrar teclado de ayuda', card.x + card.w - 26, fy, { size: 18, align: 'right', color: '#6f7aa8' });
    ctx.restore();
  }

  return K.start({
    id: 'mecanografia', title: 'Misión mecanografía', typing: true,
    best: { key: 'mecanografiaRecordWpm', nameKey: 'mecanografiaRecordWpmName' },
    init: () => {
      const frases = pickMission();
      const s = {
        frases, total: frases.reduce((a, f) => a + f.n, 0), idx: 0, pos: 0, done: false, started: false, elapsed: 0,
        correct: 0, errors: 0, streak: 0, bestStreak: 0, errRun: 0, nTry: 0,
        err: 0, sad: 0, cheer: 0, wow: 0, pressed: '', pressedT: 0, pop: 0.4, prog: 0, errMsg: '¡Casi!',
        help: K.store.get('bv:mecaHelp', '1') !== '0'
      };
      skipSigns(s);
      return s;
    },
    update(s, dt) {
      if (s.started && !s.done) s.elapsed += dt;
      s.err = Math.max(0, s.err - dt); s.sad = Math.max(0, s.sad - dt); s.cheer = Math.max(0, s.cheer - dt);
      s.wow = Math.max(0, s.wow - dt); s.pressedT = Math.max(0, s.pressedT - dt); s.pop += dt;
      s.prog += (typedCount(s) / s.total - s.prog) * Math.min(1, dt * 8);
    },
    onKey(e, s, g) {
      if (s.done) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        s.help = !s.help;
        K.store.set('bv:mecaHelp', s.help ? '1' : '0');
        return;
      }
      if (e.key.length !== 1) return;
      const k = norm(e.key);
      if (!/^[a-zñ ]$/.test(k)) return;
      attempt(s, g, k);
    },
    render(ctx, s, g) {
      const vt = performance.now() / 1000;
      A.bg(ctx, 'sunset', vt);
      drawTrack(ctx, s, vt);
      drawCard(ctx, s, vt);
      const want = s.done ? null : current(s).keys[s.pos];
      const m = mood(s);
      if (s.help) {
        K.panel(ctx, 184, 326, 432, 168, { fill: 'rgba(255,255,255,.55)', stroke: null, radius: 20 });
        A.keyboard(ctx, 196, 336, 408, { highlight: want || undefined, pressed: s.pressedT > 0 ? s.pressed : undefined, dim: true });
        A.mascot(ctx, 'buho', 98, 408, 42, { mood: m, t: vt, wave: s.cheer > 0, look: 0.6 });
        A.mascot(ctx, 'robot', 702, 410, 40, { mood: m, t: vt + 1, flip: true, wave: s.cheer > 0, look: 0.6 });
      } else {
        A.mascot(ctx, 'buho', 120, 438, 36, { mood: m, t: vt, wave: s.cheer > 0, look: 0.6 });
        A.mascot(ctx, 'robot', 680, 440, 34, { mood: m, t: vt + 1, flip: true, wave: s.cheer > 0, look: 0.6 });
      }
      g.ui.hud({ level: `Frase ${Math.min(s.idx + 1, s.frases.length)} de ${s.frases.length}`, time: fmtTime(s.elapsed), best: g.bestValue ? g.bestValue + ' ppm' : undefined });
    }
  });
};
