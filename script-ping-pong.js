function registerGame(){
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 800;
  canvas.height = 500;
  let af = null;
  const FONT = '"Fredoka","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  const font = (size, weight = 600) => `${weight} ${size}px ${FONT}`;

  // Game state
  let gameState = 'intro';
  let player1Name = '';
  let player2Name = '';
  const characters = [
    { name: 'Mateo', hair: '#e8b94f', skin: '#f5cbaa', style: 0, badge: '⭐', color: '#55d6be' },
    { name: 'Pablo', hair: '#38251e', skin: '#dfab83', style: 1, badge: '🚀', color: '#79baff' },
    { name: 'Alejandra', hair: '#653722', skin: '#f1bf9c', style: 2, badge: '🌈', color: '#e7a5ef' },
    { name: 'Julia', hair: '#efc663', skin: '#f5cbaa', style: 3, badge: '🌸', color: '#ffb5ce' },
    { name: 'Martina', hair: '#28212b', skin: '#c88d68', style: 2, badge: '✨', color: '#b5a2ff' },
    { name: 'Alonso', hair: '#ad5731', skin: '#f1bf9c', style: 0, badge: '☀️', color: '#ffc76e' },
    { name: 'Alex', hair: '#493226', skin: '#dfab83', style: 1, badge: '🎨', color: '#91d7ff' },
    { name: 'Gabriel', hair: '#24202a', skin: '#b77d59', style: 0, badge: '⚡', color: '#c6e979' },
    { name: 'Vera', hair: '#ce873c', skin: '#f5cbaa', style: 3, badge: '🦋', color: '#b9b1ff' },
    { name: 'Paula', hair: '#513225', skin: '#dfab83', style: 2, badge: '🌻', color: '#ffd68c' },
    { name: 'Claudia', hair: '#e7bb62', skin: '#f1bf9c', style: 2, badge: '🎵', color: '#ffb5ce' },
    { name: 'Kloe', hair: '#29222d', skin: '#c88d68', style: 3, badge: '💎', color: '#89e1df' },
    { name: 'Atenea', hair: '#874b2b', skin: '#f1bf9c', style: 3, badge: '🌟', color: '#e7a5ef' },
    { name: 'Ali', hair: '#372724', skin: '#b77d59', style: 1, badge: '🏓', color: '#a5d9ff' }
  ];
  const modes = [
    { id: 'cpu', label: 'CPU contra CPU' },
    { id: 'solo', label: 'Yo contra CPU' },
    { id: 'humans', label: 'Dos personas' }
  ];
  let modeIndex = 0;
  const selected = [0, 1];
  let selectionStage = 0;
  let cursor = 0;
  let lastTime = null;
  let cpuTargets = [0, 0];
  const previousLabel = canvas.getAttribute('aria-label');

  // Game objects
  const ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: 5,
    vy: 3,
    radius: 8,
    speed: 5
  };

  const paddle1 = {
    x: 30,
    y: canvas.height / 2 - 40,
    width: 12,
    height: 80,
    speed: 6,
    score: 0
  };

  const paddle2 = {
    x: canvas.width - 42,
    y: canvas.height / 2 - 40,
    width: 12,
    height: 80,
    speed: 6,
    score: 0
  };

  // Controls state
  const keys = {};
  const fingers = new Map();
  const pauseButton = { x: 316, y: 18, width: 168, height: 58 };
  const maxScore = 5; // Win condition

  // Efectos solo visuales: no influyen en la simulación.
  const palettes = [
    { light: '#9dffd2', main: '#00e57a', dark: '#00995a', text: '#00ff88' },
    { light: '#ffcaa8', main: '#ff6b35', dark: '#bf3f14', text: '#ff8a5c' }
  ];
  const confettiColors = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff', '#ff9ff3', '#7bd88f'];
  const modeButtons = modes.map((_, i) => ({ x: 19 + i * 257, y: 46, width: 248, height: 56 }));
  const playButton = { x: 250, y: 393, width: 300, height: 56 };
  const pauseButtons = {
    resume: { x: 250, y: 280, width: 300, height: 56 },
    menu: { x: 250, y: 344, width: 300, height: 56 }
  };
  const endButtons = {
    again: { x: 230, y: 342, width: 340, height: 56 },
    menu: { x: 230, y: 406, width: 340, height: 56 }
  };
  let trail = [];
  let hitFlash = null;
  let visualClock = 0;
  let finishedAt = 0;
  const pulses = [-1000, -1000];
  let scene = null;

  function sfx(name) {
    try {
      if (window.GameKit && GameKit.sound && !GameKit.sound.muted) GameKit.sound.play(name);
    } catch (error) { /* sin audio */ }
  }

  function unlockAudio() {
    try {
      if (window.GameKit && GameKit.sound && !GameKit.sound.muted) GameKit.sound.unlock();
    } catch (error) { /* sin audio */ }
  }

  function roundPath(x, y, width, height, radius) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, width, height, radius);
      return;
    }
    const r = Math.min(radius, width / 2, height / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  // Mesa vista desde arriba: se pinta una sola vez en un lienzo auxiliar.
  function paintTable(g) {
    const surface = g.createLinearGradient(0, 0, 0, 500);
    surface.addColorStop(0, '#2f8cf0');
    surface.addColorStop(1, '#1757b5');
    g.fillStyle = surface;
    g.fillRect(0, 0, 800, 500);
    const glow = g.createRadialGradient(400, 250, 20, 400, 250, 470);
    glow.addColorStop(0, 'rgba(255,255,255,0.24)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 800, 500);
    g.fillStyle = 'rgba(255,255,255,0.045)';
    for (let band = 0; band < 8; band++) g.fillRect(0, band * 66, 800, 33);
    g.strokeStyle = '#0d2c5c';
    g.lineWidth = 14;
    g.strokeRect(0, 0, 800, 500);
    g.strokeStyle = '#f6fbff';
    g.lineWidth = 4;
    g.strokeRect(11, 11, 778, 478);
    g.globalAlpha = 0.8;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(11, 250);
    g.lineTo(789, 250);
    g.stroke();
    g.globalAlpha = 1;
    const netShadow = g.createLinearGradient(404, 0, 432, 0);
    netShadow.addColorStop(0, 'rgba(0,20,70,0.38)');
    netShadow.addColorStop(1, 'rgba(0,20,70,0)');
    g.fillStyle = netShadow;
    g.fillRect(404, 0, 28, 500);
    g.fillStyle = 'rgba(255,255,255,0.93)';
    g.fillRect(396, 0, 8, 500);
    g.strokeStyle = 'rgba(30,70,130,0.5)';
    g.lineWidth = 1;
    g.beginPath();
    for (let y = 0; y < 500; y += 10) {
      g.moveTo(396, y);
      g.lineTo(404, y + 5);
    }
    g.stroke();
    g.fillStyle = '#d92d4b';
    g.fillRect(388, 0, 24, 14);
    g.fillRect(388, 486, 24, 14);
  }

  function getScene() {
    if (scene === null) {
      try {
        const layer = document.createElement('canvas');
        layer.width = 800;
        layer.height = 500;
        paintTable(layer.getContext('2d'));
        scene = layer;
      } catch (error) {
        scene = false;
      }
    }
    return scene;
  }

  function resetBall() {
    trail = [];
    hitFlash = null;
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.vx = (Math.random() > 0.5 ? 1 : -1) * ball.speed;
    ball.vy = (Math.random() - 0.5) * 4;
    cpuTargets = [Math.random() * 130 - 65, Math.random() * 130 - 65];
  }

  function resetGame() {
    player1Name = characters[selected[0]].name;
    player2Name = characters[selected[1]].name;
    paddle1.score = 0;
    paddle2.score = 0;
    paddle1.y = canvas.height / 2 - 40;
    paddle2.y = canvas.height / 2 - 40;
    pulses[0] = pulses[1] = -1000;
    resetBall();
    gameState = 'playing';
    clearKeys();
    lastTime = null;
    updateLabel();
  }

  function markHit(x, y) {
    hitFlash = { x, y, time: visualClock };
    sfx('pop');
  }

  function markPoint(side) {
    pulses[side] = visualClock;
    const mode = modes[modeIndex].id;
    sfx(mode === 'solo' ? (side === 0 ? 'good' : 'bad') : 'good');
  }

  function updateBall(step) {
    trail.push({ x: ball.x, y: ball.y });
    if (trail.length > 9) trail.shift();
    ball.x += ball.vx * step;
    ball.y += ball.vy * step;

    // Wall collisions (top/bottom)
    if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= canvas.height) {
      ball.vy = -ball.vy;
      ball.y = Math.max(ball.radius, Math.min(canvas.height - ball.radius, ball.y));
    }

    // Paddle collisions
    // Left paddle
    if (ball.x - ball.radius <= paddle1.x + paddle1.width &&
        ball.y >= paddle1.y && ball.y <= paddle1.y + paddle1.height &&
        ball.vx < 0) {
      ball.vx = -ball.vx;
      // Add some spin based on where ball hits paddle
      const hitPos = (ball.y - paddle1.y) / paddle1.height;
      ball.vy += (hitPos - 0.5) * 3;
      markHit(paddle1.x + paddle1.width, ball.y);
    }

    // Right paddle
    if (ball.x + ball.radius >= paddle2.x &&
        ball.y >= paddle2.y && ball.y <= paddle2.y + paddle2.height &&
        ball.vx > 0) {
      ball.vx = -ball.vx;
      // Add some spin based on where ball hits paddle
      const hitPos = (ball.y - paddle2.y) / paddle2.height;
      ball.vy += (hitPos - 0.5) * 3;
      markHit(paddle2.x, ball.y);
    }

    // Score conditions
    if (ball.x < 0) {
      paddle2.score++;
      markPoint(1);
      resetBall();
    } else if (ball.x > canvas.width) {
      paddle1.score++;
      markPoint(0);
      resetBall();
    }

    // Check win condition
    if (paddle1.score >= maxScore || paddle2.score >= maxScore) {
      gameState = 'gameOver';
      finishedAt = visualClock;
      const humanLost = modes[modeIndex].id === 'solo' && paddle2.score >= maxScore;
      sfx(humanLost ? 'lose' : 'win');
      updateLabel();
    }
  }

  function updatePaddles(step) {
    const mode = modes[modeIndex].id;
    // Player 1 controls (A/Z keys)
    if (mode !== 'cpu' && keys['KeyA']) {
      paddle1.y = Math.max(0, paddle1.y - paddle1.speed * step);
    }
    if (mode !== 'cpu' && keys['KeyZ']) {
      paddle1.y = Math.min(canvas.height - paddle1.height, paddle1.y + paddle1.speed * step);
    }

    // Player 2 controls (Arrow Up/Down)
    if (mode === 'humans' && keys['ArrowUp']) {
      paddle2.y = Math.max(0, paddle2.y - paddle2.speed * step);
    }
    if (mode === 'humans' && keys['ArrowDown']) {
      paddle2.y = Math.min(canvas.height - paddle2.height, paddle2.y + paddle2.speed * step);
    }
    [paddle1, paddle2].forEach((paddle, index) => {
      if (mode === 'humans' || (mode === 'solo' && index === 0)) return;
      const target = ball.y + cpuTargets[index] - paddle.height / 2;
      const movement = Math.max(-4.2 * step, Math.min(4.2 * step, target - paddle.y));
      paddle.y = Math.max(0, Math.min(canvas.height - paddle.height, paddle.y + movement));
    });
  }

  function draw() {
    // Clear canvas
    ctx.fillStyle = '#0f1419';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (gameState === 'intro') {
      drawIntro();
    } else {
      drawGame();
    }
  }

  function drawPortrait(character, x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const oval = (cx, cy, rx, ry, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    oval(0, 23, 24, 14, character.color);
    if (character.style >= 2) oval(0, 0, 22, 27, character.hair);
    if (character.style === 3) {
      oval(-23, 7, 9, 15, character.hair);
      oval(23, 7, 9, 15, character.hair);
    }
    oval(0, 0, 18, 22, character.skin);
    oval(0, -16, 19, 9, character.hair);
    if (character.style === 1) {
      for (let i = 0; i < 5; i++) oval(-15 + i * 7, -19, 7, 7, character.hair);
    } else {
      oval(-11, -11, 8, 10, character.hair);
    }
    oval(-7, 0, 2, 3, '#302333');
    oval(7, 0, 2, 3, '#302333');
    ctx.strokeStyle = '#874a42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 6, 6, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.font = font(18, 500);
    ctx.textAlign = 'center';
    ctx.fillText(character.badge, 26, -13);
    ctx.restore();
  }

  function cardBounds(index) {
    return { x: 19 + (index % 7) * 110, y: 174 + Math.floor(index / 7) * 110, width: 102, height: 101 };
  }

  function panel(x, y, width, height, text, active, accent = '#8df4dc') {
    roundPath(x, y, width, height, 10);
    ctx.fillStyle = active ? '#365875' : '#202c46';
    ctx.fill();
    ctx.strokeStyle = active ? accent : '#7889a7';
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    if (!text) return;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = font(18, 700);
    ctx.fillText(text, x + width / 2, y + height / 2 + 7, width - 16);
  }

  function drawIntro() {
    ctx.save();
    const backdrop = ctx.createLinearGradient(0, 0, 0, 500);
    backdrop.addColorStop(0, '#1a2b5c');
    backdrop.addColorStop(1, '#0d1630');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, 800, 500);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = font(30, 700);
    ctx.fillText('🏓 Elige tu equipo de Ping Pong', 400, 37, 760);
    modeButtons.forEach(({ x, y, width, height }, i) => panel(x, y, width, height, `${i + 1}. ${modes[i].label}`, modeIndex === i));
    panel(19, 110, 375, 30, `Izquierda: ${characters[selected[0]].name}`, selectionStage === 0, palettes[0].text);
    panel(406, 110, 375, 30, `Derecha: ${characters[selected[1]].name}`, selectionStage === 1, palettes[1].text);
    ctx.font = font(18, 500);
    ctx.fillStyle = '#dbedff';
    ctx.fillText(selectionStage < 2 ? `Elige personaje para la ${selectionStage === 0 ? 'izquierda' : 'derecha'}` : '¡Todo listo! Pulsa ESPACIO o Jugar', 400, 160, 760);
    characters.forEach((character, index) => {
      const { x, y, width, height } = cardBounds(index);
      const side = selected[0] === index ? 0 : selected[1] === index ? 1 : -1;
      panel(x, y, width, height, '', cursor === index, '#ffd23f');
      if (side >= 0) {
        roundPath(x + 4, y + 4, width - 8, height - 8, 8);
        ctx.strokeStyle = palettes[side].text;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawPortrait(character, x + width / 2, y + 28, 0.78);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = font(18, 700);
      ctx.fillText(character.name, x + width / 2, y + 72, width - 12);
      if (side >= 0) {
        ctx.fillStyle = palettes[side].text;
        ctx.fillText(side === 0 ? 'IZQ.' : 'DER.', x + width / 2, y + 91);
      }
    });
    ctx.globalAlpha = selectionStage === 2 ? 1 : 0.55;
    panel(playButton.x, playButton.y, playButton.width, playButton.height, 'Jugar · ESPACIO', selectionStage === 2, '#ffd23f');
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.font = font(18, 500);
    ctx.fillStyle = '#e1eaff';
    ctx.fillText('Toca o usa flechas + Intro para elegir · 1/2/3: modo · Espacio: jugar', 400, 467, 770);
    ctx.fillText('Arrastra en tu lado · A/Z: izquierda · ↑/↓: derecha · Gana quien llegue a 5', 400, 487, 770);
    ctx.restore();
  }

  function pill(x, y, width, height, alpha = 0.55) {
    roundPath(x, y, width, height, 14);
    ctx.fillStyle = `rgba(8, 20, 52, ${alpha})`;
    ctx.fill();
  }

  function drawScoreBox(index) {
    const paddle = index === 0 ? paddle1 : paddle2;
    const palette = palettes[index];
    const left = index === 0;
    const x = left ? 56 : 500;
    pill(x, 18, 244, 58);
    ctx.strokeStyle = palette.main;
    ctx.lineWidth = 3;
    ctx.stroke();
    drawPortrait(characters[selected[index]], left ? x + 32 : x + 212, 47, 0.62);
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillStyle = palette.text;
    ctx.font = font(22, 700);
    ctx.fillText((left ? player1Name : player2Name) || `Jugador ${index + 1}`, left ? x + 68 : x + 176, 55, 112);
    const age = visualClock - pulses[index];
    const bump = age >= 0 && age < 420 ? Math.sin(age / 420 * Math.PI) * 10 : 0;
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillStyle = '#fff';
    ctx.font = font(Math.round(44 + bump), 700);
    ctx.fillText(String(paddle.score), left ? x + 232 : x + 12, 64);
  }

  function drawHud() {
    ctx.save();
    drawScoreBox(0);
    drawScoreBox(1);
    pill(pauseButton.x, pauseButton.y, pauseButton.width, pauseButton.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = font(18, 700);
    ctx.fillText('Pausa · P', 400, 43);
    ctx.fillStyle = '#fff';
    ctx.font = font(18, 500);
    ctx.fillText(modes[modeIndex].label, 400, 66, 156);
    ctx.restore();
  }

  function drawPaddle(paddle, index) {
    const palette = palettes[index];
    roundPath(paddle.x + 4, paddle.y + 6, paddle.width, paddle.height, 5);
    ctx.fillStyle = 'rgba(0, 20, 60, 0.35)';
    ctx.fill();
    roundPath(index === 0 ? paddle.x - 7 : paddle.x + paddle.width, paddle.y + paddle.height / 2 - 8, 7, 16, 3);
    ctx.fillStyle = '#e8c27a';
    ctx.fill();
    const body = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.width, 0);
    body.addColorStop(0, palette.light);
    body.addColorStop(0.5, palette.main);
    body.addColorStop(1, palette.dark);
    ctx.fillStyle = body;
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(paddle.x + 2, paddle.y + 5, 3, paddle.height - 10);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);
  }

  function drawBall() {
    trail.forEach((point, index) => {
      const amount = (index + 1) / trail.length;
      ctx.globalAlpha = 0.3 * amount;
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath();
      ctx.ellipse(point.x, point.y, 3 + 4 * amount, 3 + 4 * amount, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = 'rgba(0, 20, 60, 1)';
    ctx.beginPath();
    ctx.ellipse(ball.x + 4, ball.y + 8, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (hitFlash) {
      const age = (visualClock - hitFlash.time) / 280;
      if (age >= 0 && age < 1) {
        ctx.globalAlpha = 1 - age;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(hitFlash.x, hitFlash.y, 12 + 24 * age, 12 + 24 * age, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    const shine = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, ball.radius);
    shine.addColorStop(0, '#ffffff');
    shine.addColorStop(1, '#ffd9a0');
    ctx.fillStyle = shine;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f08a24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawConfetti() {
    const age = Math.max(0, visualClock - finishedAt);
    for (let i = 0; i < 40; i++) {
      const x = 400 + Math.sin(i * 12.9898) * 380 + Math.sin(age / 380 + i) * 14;
      const y = (i * 37 + age / 1000 * (70 + (i % 6) * 20)) % 540 - 20;
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.fillRect(x, y, 7, 11);
    }
  }

  function drawPauseScreen() {
    ctx.fillStyle = 'rgba(10, 17, 35, 0.88)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = font(40, 700);
    ctx.fillText('Partido en pausa', 400, 200);
    ctx.font = font(24, 500);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(`${player1Name} ${paddle1.score} - ${paddle2.score} ${player2Name}`, 400, 248, 700);
    panel(pauseButtons.resume.x, pauseButtons.resume.y, pauseButtons.resume.width, pauseButtons.resume.height, 'Seguir · P', true, '#ffd23f');
    panel(pauseButtons.menu.x, pauseButtons.menu.y, pauseButtons.menu.width, pauseButtons.menu.height, 'Elegir personajes · Esc', false);
  }

  function drawEndScreen() {
    ctx.fillStyle = 'rgba(5, 10, 28, 0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const leftWins = paddle1.score >= maxScore;
    const cpuBeatYou = modes[modeIndex].id === 'solo' && !leftWins;
    if (!cpuBeatYou) drawConfetti();
    const winner = (leftWins ? player1Name : player2Name) || (leftWins ? 'Jugador 1' : 'Jugador 2');
    ctx.textAlign = 'center';
    ctx.fillStyle = palettes[leftWins ? 0 : 1].text;
    ctx.font = font(54, 700);
    ctx.fillText(cpuBeatYou ? '¡Casi!' : '¡GANADOR!', 400, 150);
    ctx.font = font(40, 700);
    ctx.fillText(cpuBeatYou ? `Gana ${winner} (CPU)` : winner, 400, 206, 740);
    ctx.fillStyle = '#fff';
    ctx.font = font(26, 600);
    ctx.fillText(`Marcador final: ${paddle1.score} a ${paddle2.score}`, 400, 255);
    ctx.font = font(22, 500);
    ctx.fillStyle = '#dbedff';
    ctx.fillText(cpuBeatYou ? 'Con un poco de práctica ganarás. ¡Pide la revancha!' : '¡Buen partido!', 400, 300, 740);
    panel(endButtons.again.x, endButtons.again.y, endButtons.again.width, endButtons.again.height, 'Jugar otra vez · R', true, '#ffd23f');
    panel(endButtons.menu.x, endButtons.menu.y, endButtons.menu.width, endButtons.menu.height, 'Elegir personajes · Esc', false);
  }

  function drawGame() {
    const layer = getScene();
    if (layer) {
      ctx.drawImage(layer, 0, 0);
    } else {
      ctx.fillStyle = '#1757b5';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    drawHud();
    drawPaddle(paddle1, 0);
    drawPaddle(paddle2, 1);
    drawBall();

    if (gameState === 'playing') {
      ctx.save();
      pill(100, 462, 600, 30);
      ctx.font = font(18, 500);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      const controls = modes[modeIndex].id === 'cpu' ? 'Partido automático' :
        modes[modeIndex].id === 'solo' ? 'Arrastra la pala izquierda o usa A/Z' : 'Arrastra en tu lado · A/Z o ↑/↓';
      ctx.fillText(`${controls}  ·  Gana a ${maxScore}  ·  Esc: selección`, 400, 484, 580);
      ctx.restore();
    }
    if (gameState === 'gameOver') drawEndScreen();
    if (gameState === 'paused') drawPauseScreen();
  }

  function updateLabel() {
    const roster = characters.map(character => character.name).join(', ');
    const description = gameState === 'intro' ?
      `Selección de personajes. ${roster}. ${modes[modeIndex].label}. Elige con flechas y Enter; 1, 2 o 3 cambia el modo. ${selectionStage < 2 ? `Elige ${selectionStage === 0 ? 'izquierda' : 'derecha'}.` : 'Listo. Espacio para jugar.'}` :
      `${gameState === 'paused' ? 'Partido en pausa' : gameState === 'gameOver' ? 'Partido terminado' : 'Partido en curso'}. ${modes[modeIndex].label}. ${player1Name} contra ${player2Name}. Marcador ${paddle1.score} a ${paddle2.score}.`;
    canvas.setAttribute('aria-label', `Ping Pong. ${description}`);
  }

  function clearKeys() {
    Object.keys(keys).forEach(key => delete keys[key]);
    fingers.clear();
  }

  function chooseCharacter(index) {
    if (selectionStage === 2) selectionStage = 0;
    const otherSide = 1 - selectionStage;
    if (selected[otherSide] === index) selected[otherSide] = selected[selectionStage];
    selected[selectionStage] = index;
    cursor = index;
    selectionStage++;
    updateLabel();
  }

  function togglePause() {
    if (gameState !== 'playing' && gameState !== 'paused') return;
    gameState = gameState === 'playing' ? 'paused' : 'playing';
    clearKeys();
    lastTime = null;
  }

  function goToSelection() {
    gameState = 'intro';
    selectionStage = 0;
    clearKeys();
  }

  function movePaddle(event) {
    const paddle = fingers.get(event.pointerId);
    if (!paddle || gameState !== 'playing') return;
    const bounds = canvas.getBoundingClientRect();
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
    paddle.y = Math.max(0, Math.min(canvas.height - paddle.height, y - paddle.height / 2));
  }

  function releasePaddle(event) {
    fingers.delete(event.pointerId);
  }

  function handlePointerDown(event) {
    unlockAudio();
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
    const contains = rect => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
    if (gameState === 'playing') {
      const mode = modes[modeIndex].id;
      if (contains(pauseButton)) togglePause();
      else if (mode !== 'cpu') {
        const paddle = mode === 'solo' || x < canvas.width / 2 ? paddle1 : paddle2;
        fingers.set(event.pointerId, paddle);
        canvas.setPointerCapture(event.pointerId);
        movePaddle(event);
      }
    } else if (gameState === 'paused') {
      if (contains(pauseButtons.resume)) togglePause();
      else if (contains(pauseButtons.menu)) goToSelection();
    } else if (gameState === 'gameOver') {
      if (contains(endButtons.again)) resetGame();
      else if (contains(endButtons.menu)) goToSelection();
    } else if (gameState === 'intro') {
      if (y >= 51 && y <= 87) {
        const index = modeButtons.findIndex(contains);
        if (index >= 0) modeIndex = index;
      } else if (y >= 99 && y <= 137) {
        if (x >= 19 && x <= 394) selectionStage = 0;
        if (x >= 406 && x <= 781) selectionStage = 1;
      } else {
        const index = characters.findIndex((character, i) => contains(cardBounds(i)));
        if (index >= 0) chooseCharacter(index);
        else if (selectionStage === 2 && contains(playButton)) resetGame();
      }
    }
    updateLabel();
    canvas.focus();
  }

  function handleKeyDown(e) {
    if (e.target instanceof HTMLElement && (e.target.matches('input, textarea, select, button') || e.target.isContentEditable)) return;
    const controls = ['KeyA', 'KeyZ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Space', 'KeyP', 'KeyR', 'Escape', 'Digit1', 'Digit2', 'Digit3'];
    if (!controls.includes(e.code)) return;
    e.preventDefault();
    const held = keys[e.code];
    keys[e.code] = true;
    if (held || e.repeat) return;
    unlockAudio();
    if (gameState === 'intro') {
      if (e.code.startsWith('Digit')) modeIndex = Number(e.code.slice(-1)) - 1;
      const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (moves[e.code]) cursor = (cursor + moves[e.code] + characters.length) % characters.length;
      if (e.code === 'Enter') chooseCharacter(cursor);
      if (e.code === 'Space' && selectionStage === 2) resetGame();
    } else if (e.code === 'Escape') {
      goToSelection();
    } else if (e.code === 'KeyR' && gameState === 'gameOver') {
      resetGame();
    } else if (e.code === 'KeyP') {
      togglePause();
    }
    updateLabel();
  }

  function handleKeyUp(e) {
    keys[e.code] = false;
  }

  function handleBlur() {
    clearKeys();
    if (gameState === 'playing') {
      gameState = 'paused';
      updateLabel();
    }
    lastTime = null;
  }

  function handleVisibility() {
    if (document.hidden) handleBlur();
  }

  function loop(timestamp) {
    visualClock = timestamp;
    const step = lastTime === null ? 0 : Math.min((timestamp - lastTime) / (1000 / 60), 2);
    lastTime = timestamp;
    if (gameState === 'playing') {
      const oldScore = paddle1.score + paddle2.score;
      updatePaddles(step);
      updateBall(step);
      if (oldScore !== paddle1.score + paddle2.score) updateLabel();
    }
    draw();
    af = requestAnimationFrame(loop);
  }

  // Initialize
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', handleVisibility);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', movePaddle);
  canvas.addEventListener('lostpointercapture', releasePaddle);
  canvas.focus();
  updateLabel();
  draw();
  af = requestAnimationFrame(loop);

  // Cleanup function
  return function cleanup() {
    if (af) cancelAnimationFrame(af);
    af = null;
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    document.removeEventListener('visibilitychange', handleVisibility);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointermove', movePaddle);
    canvas.removeEventListener('lostpointercapture', releasePaddle);
    clearKeys();
    if (previousLabel === null) canvas.removeAttribute('aria-label');
    else canvas.setAttribute('aria-label', previousLabel);
  };
}

window.registerGame = registerGame;