// Shell de El juego de Bruno y Vega: menú generado desde games-catalog.js, instrucciones previas,
// carga/limpieza de cada juego y marcadores. Los juegos siguen el contrato window.registerGame().
(function () {
  'use strict';

  const CATS = window.GAME_CATEGORIES || [];
  const GAMES = window.GAMES_CATALOG || [];
  const VERSION = window.GAMES_VERSION || '1';
  const android = location.origin === 'https://appassets.androidplatform.net';
  const $ = id => document.getElementById(id);
  const ls = {
    get(k, f = null) { try { const v = localStorage.getItem(k); return v === null ? f : v; } catch { return f; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* almacenamiento bloqueado */ } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let current = null, cleanup = null, scriptEl = null, helpMode = 'start', pendingId = null, lastCardId = null;
  let ageFilter = ls.get('bv:age', 'all');
  const TIPS = [
    'Respira hondo antes de un reto difícil.',
    'Si fallas, no pasa nada: ¡a por otra!',
    'Más despacio y bien es mejor que rápido y mal.',
    'Descansa la vista cada pocos minutos.',
    'Pulsa ❓ para repasar cómo se juega.',
    'Con la tecla Esc puedes poner el juego en pausa.',
    'Jugar con alguien de tu familia es más divertido.'
  ];

  // ---------- Jugador ----------
  function playerName() { return ls.get('playerName', ''); }
  function updatePlayerNameDisplay() { $('currentPlayerName').textContent = playerName() || 'Invitado'; }
  function openModal(id) { $(id).classList.add('open'); }
  function closeModal(id) { $(id).classList.remove('open'); }
  function ensurePlayerName() {
    if (!playerName()) { $('playerNameInput').value = ''; openModal('playerOverlay'); $('playerNameInput').focus(); }
    updatePlayerNameDisplay();
    return !!playerName();
  }
  function showChangeNameDialog() {
    $('playerOverlay').querySelector('.apk-link')?.remove();
    $('playerNameInput').value = playerName();
    $('playerOverlayTitle').textContent = 'Cambiar nombre';
    $('cancelNameChangeBtn').style.display = '';
    openModal('playerOverlay');
    $('playerNameInput').focus();
  }
  function hideNameDialog() {
    closeModal('playerOverlay');
    $('cancelNameChangeBtn').style.display = 'none';
    $('playerOverlayTitle').textContent = '¡Hola! ¿Cómo te llamas?';
    pendingId = null;
  }
  function saveName() {
    const v = $('playerNameInput').value.trim();
    if (!v) { $('playerNameInput').focus(); return; }
    ls.set('playerName', v);
    const go = pendingId;
    closeModal('playerOverlay');
    $('cancelNameChangeBtn').style.display = 'none';
    $('playerOverlayTitle').textContent = '¡Hola! ¿Cómo te llamas?';
    pendingId = null;
    updatePlayerNameDisplay();
    if (go) startGame(go);
  }

  // ---------- Menú ----------
  function matchesAge(g) {
    if (ageFilter === '4-6') return g.ages[0] <= 6 && g.ages[1] >= 4;
    if (ageFilter === '7-10') return g.ages[1] >= 7 && g.ages[0] <= 10;
    return true;
  }
  function renderMenu() {
    const host = $('gameList');
    let shown = 0;
    host.innerHTML = CATS.map(cat => {
      const items = GAMES.filter(g => g.category === cat.id && matchesAge(g));
      if (!items.length) return '';
      shown += items.length;
      return `<section class="category" aria-labelledby="cat-${cat.id}">
        <header><h3 id="cat-${cat.id}">${cat.emoji} ${esc(cat.title)}</h3><p>${esc(cat.blurb)}</p></header>
        <div class="grid">${items.map(cardHtml).join('')}</div></section>`;
    }).join('');
    if (!shown) host.innerHTML = '<p class="empty">No hay juegos para esa edad. ¡Prueba con «Todos»!</p>';
    $('countInfo').textContent = `${shown} ${shown === 1 ? 'juego' : 'juegos'}`;
    document.querySelectorAll('[data-age]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.age === ageFilter)));
  }
  function cardHtml(g) {
    const badges = [`<span class="badge age">${g.ages[0]}–${g.ages[1]} años</span>`];
    if (g.keyboard) badges.push('<span class="badge">⌨️ teclado</span>');
    if (g.players === 2) badges.push('<span class="badge">👥 1–2 jugadores</span>');
    return `<button type="button" class="card" style="--c:${esc(g.color)}" data-id="${esc(g.id)}" onclick="startGame('${esc(g.id)}')">
      <div class="art" aria-hidden="true"><span>${g.emoji}</span></div>
      <div class="body"><div class="t">${esc(g.title)}</div><div class="d">${esc(g.tagline)}</div><div class="badges">${badges.join('')}</div></div></button>`;
  }
  function setAge(value) { ageFilter = value; ls.set('bv:age', value); renderMenu(); }

  // ---------- Instrucciones previas ----------
  function buildHelp(g) {
    $('helpEmoji').textContent = g.emoji;
    $('helpTitle').textContent = g.title;
    $('helpAges').textContent = `${g.ages[0]}–${g.ages[1]} años` + (g.players === 2 ? ' · 1–2 jugadores' : '');
    $('helpGoal').textContent = g.goal;
    $('helpControls').innerHTML = g.controls.map(([k, d]) => `<li><kbd class="key">${esc(k)}</kbd><span>${esc(d)}</span></li>`).join('');
    $('helpTip').textContent = '💡 ' + g.tip;
    $('helpTip').style.display = g.tip ? '' : 'none';
  }
  function showHelp(mode) {
    if (!current) return;
    helpMode = mode;
    buildHelp(current);
    const go = $('helpGo');
    go.textContent = mode === 'resume' ? '▶ Seguir jugando' : mode === 'restart' ? '▶ Empezar de nuevo' : '▶ ¡A jugar!';
    $('helpOverlay').classList.add('open');
    go.focus({ preventScroll: true });
  }
  function closeHelp() { $('helpOverlay').classList.remove('open'); stopSpeech(); }
  function helpIsOpen() { return $('helpOverlay').classList.contains('open'); }
  function helpGo() {
    if (!helpIsOpen() || !current) return;
    const mode = helpMode;
    closeHelp();
    if (mode === 'resume' && window.GameKit && GameKit.current) { GameKit.current.resume(); $('gameCanvas').focus(); }
    else launch(current);
  }
  function stopSpeech() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { /* sin voz */ } }
  function speak() {
    if (!current || !('speechSynthesis' in window)) return;
    stopSpeech();
    const text = `${current.title}. ${current.goal} ${current.controls.map(c => c[1]).join('. ')}. ${current.tip}`;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-ES'; u.rate = 0.92;
    const voice = speechSynthesis.getVoices().find(v => /^es/i.test(v.lang));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }

  // ---------- Carga de juegos ----------
  function stopGame() {
    if (cleanup) { try { cleanup(); } catch (e) { console.error('Error al limpiar el juego:', e); } cleanup = null; }
    if (scriptEl) { scriptEl.remove(); scriptEl = null; }
    window.registerGame = undefined;
  }
  function setStatus(msg) { $('gameStatus').textContent = msg || ''; }
  function launch(g) {
    stopGame();
    setStatus('');
    const canvas = $('gameCanvas');
    canvas.width = 800; canvas.height = 500;
    const font = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('600 20px Fredoka'), new Promise(r => setTimeout(r, 900))]) : Promise.resolve();
    font.catch(() => {}).then(() => {
      if (current !== g) return;
      const s = document.createElement('script');
      s.src = `${g.file}?v=${VERSION}`;
      s.onload = () => {
        if (scriptEl !== s) return;
        if (typeof window.registerGame !== 'function') { setStatus('Este juego no se ha podido arrancar. Vuelve al menú e inténtalo otra vez.'); return; }
        try { cleanup = window.registerGame(); canvas.focus(); }
        catch (e) { console.error('Error al iniciar el juego:', e); setStatus('Este juego ha tenido un problema. Pulsa «Reiniciar» o vuelve al menú.'); }
      };
      s.onerror = () => { if (scriptEl === s) setStatus('No se ha podido cargar el juego. Comprueba la conexión y vuelve a intentarlo.'); };
      document.body.appendChild(s);
      scriptEl = s;
    });
  }

  function startGame(id) {
    const g = GAMES.find(x => x.id === id);
    if (!g) { console.error('Juego desconocido:', id); return; }
    if (!playerName()) { pendingId = id; ensurePlayerName(); return; }
    stopGame();
    current = g; lastCardId = id;
    if (android) document.body.classList.add('game-open');
    $('menu').style.display = 'none';
    $('gameArea').style.display = 'block';
    $('gameTitle').innerHTML = `<span aria-hidden="true">${g.emoji}</span> ${esc(g.title)} <small>${g.ages[0]}–${g.ages[1]} años</small>`;
    document.title = `${g.title} · El juego de Bruno y Vega`;
    const c = $('gameCanvas'); c.width = 800; c.height = 500;
    c.setAttribute('aria-label', `${g.title}. ${g.goal}`);
    setStatus('');
    try { history.replaceState(null, '', '#juego=' + g.id); } catch { /* file:// */ }
    window.scrollTo({ top: 0 });
    showHelp('start');
  }

  function restartGame() {
    if (!current) return;
    closeHelp();
    launch(current);
  }
  function openHelpFromGame() {
    if (!current) return;
    const kit = window.GameKit && GameKit.current;
    if (kit && kit.state !== 'over') { kit.pause(); showHelp('resume'); }
    else { stopGame(); showHelp('restart'); }
  }
  function goBack() {
    closeHelp();
    stopGame();
    current = null;
    if (android) document.body.classList.remove('game-open', 'game-fullscreen');
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    const canvas = $('gameCanvas');
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.removeAttribute('aria-label');
    $('gameArea').style.display = 'none';
    $('menu').style.display = 'block';
    document.title = 'El juego de Bruno y Vega';
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* file:// */ }
    const card = lastCardId && document.querySelector(`.card[data-id="${CSS.escape(lastCardId)}"]`);
    if (card) { card.focus({ preventScroll: true }); card.scrollIntoView({ block: 'center' }); }
  }
  function fullscreenGame() {
    if (android) {
      document.body.classList.toggle('game-fullscreen');
      return;
    }
    const stage = $('stage');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
  }
  function toggleSound() {
    if (window.GameKit) GameKit.sound.toggle();
  }
  function refreshSoundButton() {
    const muted = window.GameKit ? GameKit.sound.muted : false;
    const b = $('muteBtn');
    b.textContent = muted ? '🔇 Sin sonido' : '🔊 Sonido';
    b.setAttribute('aria-pressed', String(muted));
  }

  // ---------- Marcadores ----------
  function showGlobalScores() {
    const rows = GAMES.filter(g => g.score && g.score.key).map(g => {
      const v = ls.get(g.score.key), n = g.score.name ? ls.get(g.score.name) : '';
      const unit = g.score.unit ? ' ' + esc(g.score.unit) : '';
      if (!v) return `<div class="score none"><strong>${g.emoji} ${esc(g.title)}</strong>Sin récord todavía</div>`;
      return `<div class="score"><strong>${g.emoji} ${esc(g.title)}</strong>🏆 ${esc(v)}${unit}${n ? `<br>👤 ${esc(n)}` : ''}</div>`;
    });
    $('globalScoresContent').innerHTML = rows.join('');
    openModal('globalScoresOverlay');
  }
  function hideGlobalScores() { closeModal('globalScoresOverlay'); }

  // ---------- Arranque ----------
  function init() {
    if (android) {
      document.body.classList.add('android');
      document.querySelectorAll('.apk-link').forEach(link => link.remove());
      window.androidBack = () => {
        if (document.body.classList.contains('game-fullscreen')) fullscreenGame();
        else if ($('globalScoresOverlay').classList.contains('open')) hideGlobalScores();
        else if ($('playerOverlay').classList.contains('open') && playerName()) hideNameDialog();
        else if (current) goBack();
        else return false;
        return true;
      };
    } else if (!playerName()) {
      $('playerOverlay').querySelector('.box').append(document.querySelector('.apk-link').cloneNode(true));
    }
    renderMenu();
    ensurePlayerName();
    $('savePlayerNameBtn').addEventListener('click', saveName);
    $('cancelNameChangeBtn').addEventListener('click', hideNameDialog);
    $('playerNameInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') saveName();
      if (e.key === 'Escape' && playerName()) hideNameDialog();
    });
    document.querySelectorAll('[data-age]').forEach(b => b.addEventListener('click', () => setAge(b.dataset.age)));
    $('helpGo').addEventListener('click', helpGo);
    $('helpSpeak').addEventListener('click', speak);
    if (!('speechSynthesis' in window)) $('helpSpeak').style.display = 'none';
    $('helpBtn').addEventListener('click', openHelpFromGame);
    $('muteBtn').addEventListener('click', toggleSound);
    document.addEventListener('bv:mute', refreshSoundButton);
    refreshSoundButton();

    // Con las instrucciones abiertas, Enter empieza y Esc cierra; se captura antes que el juego.
    window.addEventListener('keydown', e => {
      if (!helpIsOpen()) return;
      const onOtherButton = e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'helpGo';
      if ((e.key === 'Enter' || e.key === ' ') && !onOtherButton) { e.preventDefault(); e.stopImmediatePropagation(); helpGo(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (helpMode === 'start') goBack(); else helpGo(); }
    }, true);

    let tip = 0;
    setInterval(() => { tip = (tip + 1) % TIPS.length; $('tipBubble').textContent = '💡 ' + TIPS[tip]; }, 6500);

    const m = /[#&]juego=([\w-]+)/.exec(location.hash);
    if (m && GAMES.some(g => g.id === m[1])) startGame(m[1]);
  }

  Object.assign(window, { startGame, goBack, restartGame, fullscreenGame, showGlobalScores, hideGlobalScores, showChangeNameDialog });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
