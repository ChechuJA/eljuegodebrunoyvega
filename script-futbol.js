function registerGame() {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const width = 800;
  const height = 500;
  const field = { left: 40, right: 760, top: 54, bottom: 446 };
  const goalTop = 177;
  const goalBottom = 323;
  const keys = new Set();
  const winningScore = 5;
  const humanMatchDuration = 180;
  const cpuMatchDuration = 300;
  const cpuScoreLimit = 4;
  const cpuStyles = [
    { name: 'Presión total', speed: 1.2, passChance: 0.42, shotChance: 0.64 },
    { name: 'Pases en equipo', speed: 1.08, passChance: 0.76, shotChance: 0.42 },
    { name: 'Contraataque', speed: 1.28, passChance: 0.3, shotChance: 0.7 },
    { name: 'Defensa valiente', speed: 1.12, passChance: 0.56, shotChance: 0.52 }
  ];
  const playerNames = ['Mateo', 'Pablo', 'Alejandra', 'Julia', 'Martina', 'Alonso', 'Alex', 'Gabriel', 'Vera', 'Paula', 'Claudia', 'Kloe', 'Atenea', 'Ali'];
  let animationFrame;
  let gameState = 'intro';
  let gameMode = 'humans';
  let remainingTime = humanMatchDuration;
  let rosterDescription = '';
  let possession = null;
  let intendedPassReceiver = null;
  let actionMessage = '';
  let actionTimer = 0;
  let goalFlash = 0;
  let goalCelebration = 0;
  let goalScorer = null;
  let cpuRound = 0;
  let cpuRoundRemaining = 0;
  let penaltyScores = [[], []];
  let penaltyTeamIndex = 0;
  let penaltyFirstTeam = 0;
  let penaltyTimer = 0;
  let penaltyMessage = '';
  let penaltyWinner = -1;
  let matchWinner = -1;
  let cpuGoldenGoal = false;
  let lastTime = 0;
  let paused = false;
  let finishedAt = 0;
  const FONT = '"Fredoka","Trebuchet MS","Segoe UI",system-ui,sans-serif';
  const font = (size, weight = 700) => `${weight} ${size}px ${FONT}`;
  // Zonas de clic compartidas entre el dibujo y los manejadores de puntero.
  const introButtons = {
    humans: { x: 150, y: 240, width: 240, height: 72 },
    cpu: { x: 410, y: 240, width: 240, height: 72 }
  };
  const pauseButtons = {
    resume: { x: 250, y: 230, width: 300, height: 56 },
    restart: { x: 250, y: 294, width: 300, height: 56 }
  };
  const pauseButton = { x: 324, y: 444, width: 152, height: 56 };
  const cpuPauseButton = { x: 672, y: 444, width: 124, height: 56 };
  const teamButtons = [0, 1].map(i => ({
    shoot: { x: i ? 648 : 4, y: 444, width: 148, height: 56 },
    change: { x: i ? 492 : 160, y: 444, width: 148, height: 56 }
  }));

  // Sonidos opcionales: respetan el silencio global del motor si está disponible.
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

  canvas.width = width;
  canvas.height = height;

  const formations = [
    [[78, 250], [175, 130], [175, 250], [175, 370], [300, 155], [300, 345], [320, 250]],
    [[722, 250], [625, 130], [625, 250], [625, 370], [500, 155], [500, 345], [480, 250]]
  ];
  const teams = [
    { name: 'Los Blancos', score: 0, color: '#f5f9ff', dark: '#15508d', highlight: '#ffffff', ink: '#174477', direction: 1 },
    { name: 'Los Azules', score: 0, color: '#3989e8', dark: '#103f7c', highlight: '#b8dcff', ink: '#ffffff', direction: -1 }
  ];
  teams.forEach((team, teamIndex) => {
    team.controlledIndex = 6;
    team.players = formations[teamIndex].map(([x, y], index) => ({
      x, y, homeX: x, homeY: y, radius: 14, speed: 3.6,
      color: team.color, dark: team.dark, highlight: team.highlight, ink: team.ink,
      facingX: team.direction, facingY: 0, kickCooldown: 0, tackleCooldown: 0, dribbleCooldown: 0, index,
      teamIndex,
      name: playerNames[teamIndex * 7 + index], role: index === 0 ? 'Portero' : 'Jugador'
    }));
  });
  const ball = { x: 400, y: 250, vx: 0, vy: 0, radius: 12, spin: 0 };

  function announceAction(message) {
    actionMessage = message;
    actionTimer = 150;
  }

  function setPossession(team, player, message = `${player.name} conduce`) {
    possession = { team, player };
    intendedPassReceiver = null;
    ball.vx = 0;
    ball.vy = 0;
    team.aiActionCooldown = 42 + Math.random() * 35;
    announceAction(message);
  }

  function chooseCpuStyles() {
    teams.forEach(team => {
      team.cpuStyle = cpuStyles[Math.floor(Math.random() * cpuStyles.length)];
    });
    cpuRoundRemaining = 38 + Math.random() * 24;
    cpuRound += 1;
    if (gameMode === 'cpu' && gameState === 'playing') {
      announceAction(`Almudena: ronda ${cpuRound}, ${teams[0].cpuStyle.name} contra ${teams[1].cpuStyle.name} ⚽`);
    }
  }

  function randomizeTeams() {
    const goalkeepers = ['Mateo', 'Julia'];
    if (Math.random() < 0.5) goalkeepers.reverse();
    const shuffledNames = playerNames.filter(name => !goalkeepers.includes(name));
    for (let index = shuffledNames.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffledNames[index], shuffledNames[swapIndex]] = [shuffledNames[swapIndex], shuffledNames[index]];
    }
    teams.forEach((team, teamIndex) => {
      team.players.forEach((player, index) => {
        player.name = index === 0 ? goalkeepers[teamIndex] : shuffledNames[teamIndex * 6 + index - 1];
        player.role = index === 0 ? 'Portero y capitán' : 'Jugador';
      });
    });
    rosterDescription = teams.map(team => `${team.name}: ${team.players.map(player => `${player.name} (${player.role})`).join(', ')}`).join('. ');
  }

  function resetPositions(kickoffTeamIndex = null) {
    teams.forEach(team => { team.controlledIndex = 6; team.stick = null; });
    possession = null;
    intendedPassReceiver = null;
    if (gameMode === 'cpu' && kickoffTeamIndex !== null) {
      const team = teams[kickoffTeamIndex];
      setPossession(team, team.players[6], `¡Saca ${team.name}! Almudena da la señal`);
    } else {
      actionMessage = '';
      actionTimer = 0;
    }
    teams.forEach(team => team.players.forEach(player => {
      player.x = player.homeX;
      player.y = player.homeY;
      player.tackleCooldown = 0;
      player.dribbleCooldown = 0;
    }));
    ball.x = 400;
    ball.y = 250;
    ball.vx = 0;
    ball.vy = 0;
  }

  function startMatch(mode = 'humans') {
    gameMode = mode;
    teams.forEach(team => { team.score = 0; });
    remainingTime = mode === 'cpu' ? cpuMatchDuration : humanMatchDuration;
    goalFlash = 0;
    goalCelebration = 0;
    goalScorer = null;
    cpuRound = 0;
    penaltyScores = [[], []];
    penaltyTeamIndex = 0;
    penaltyFirstTeam = 0;
    penaltyTimer = 0;
    penaltyMessage = '';
    penaltyWinner = -1;
    matchWinner = -1;
    cpuGoldenGoal = false;
    randomizeTeams();
    resetPositions(mode === 'cpu' ? Math.floor(Math.random() * teams.length) : null);
    setGameState('playing');
    if (mode === 'cpu') chooseCpuStyles();
  }

  function setGameState(state) {
    gameState = state;
    paused = false;
    if (state === 'gameOver') {
      finishedAt = lastTime;
      sfx('win');
    }
    updateLabel();
  }

  function updateLabel() {
    const penaltyWinnerDescription = matchWinner !== -1
      ? `Gana ${teams[matchWinner].name} con gol de oro. Partido terminado: pulsa R o toca el campo para repetir.`
      : penaltyWinner === -1
        ? 'Partido terminado: pulsa R o toca el campo para repetir.'
        : `Gana ${teams[penaltyWinner].name} en los penaltis. Partido terminado: pulsa R o toca el campo para repetir.`;
    const labels = {
      intro: 'Fútbol 7: elige jugar dos personas o CPU 1 contra CPU 2. Espacio inicia dos personas y 2 inicia CPU.',
      playing: `Partido de fútbol 7 en curso: ${gameMode === 'cpu' ? `CPU 1 contra CPU 2, 5 minutos, máximo 4 goles; ${cpuGoldenGoal ? '4-4, gol de oro: el siguiente decide' : 'si empatan al final, tanda de penaltis'}` : 'dos jugadores, máximo 3 minutos o 5 goles'}.${gameMode === 'humans' ? ' Ctrl izquierdo: cambiar jugador blanco. Ctrl derecho: cambiar jugador azul.' : ''}`,
      penalties: `Tanda de penaltis entre ${teams[0].name} y ${teams[1].name}. Almudena arbitra. Marcador ${teams[0].score} - ${teams[1].score}.`,
      gameOver: penaltyWinnerDescription
    };
    const pauseNote = paused ? 'Partido en pausa: pulsa P o Escape para continuar. ' : '';
    canvas.setAttribute('aria-label', `${pauseNote}${labels[gameState]} ${rosterDescription}. Árbitra: Almudena, de negro.`);
  }

  function setPaused(value) {
    if (value === paused) return;
    if (value && gameState !== 'playing' && gameState !== 'penalties') return;
    paused = value;
    keys.clear();
    teams.forEach(team => { team.stick = null; });
    updateLabel();
  }

  function activeStick(player) {
    const team = teams[player.teamIndex], stick = team.stick;
    return team.controlledIndex === player.index && stick && Math.hypot(stick.dx, stick.dy) > 8 ? stick : null;
  }

  function movePlayer(player, up, down, left, right, delta) {
    let moveX = Number(keys.has(right)) - Number(keys.has(left));
    let moveY = Number(keys.has(down)) - Number(keys.has(up));
    const stick = activeStick(player);
    if (stick) {
      moveX = stick.dx;
      moveY = stick.dy;
    }
    const magnitude = Math.hypot(moveX, moveY);
    if (magnitude > 0) {
      moveX /= magnitude;
      moveY /= magnitude;
      player.facingX = moveX;
      player.facingY = moveY;
      player.x += moveX * player.speed * delta;
      player.y += moveY * player.speed * delta;
    }
    player.x = Math.max(field.left + player.radius, Math.min(field.right - player.radius, player.x));
    player.y = Math.max(field.top + player.radius, Math.min(field.bottom - player.radius, player.y));
    player.kickCooldown = Math.max(0, player.kickCooldown - delta);
  }

  function kick(player, opponentGoalDirection) {
    if (gameState !== 'playing' || player.kickCooldown > 0) return;
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > player.radius + ball.radius + 22) return;

    let aimX = dx / (distance || 1) + opponentGoalDirection * 0.72;
    let aimY = dy / (distance || 1) + (ball.y - 250) / 300;
    const aimLength = Math.hypot(aimX, aimY) || 1;
    ball.vx = (aimX / aimLength) * 9.5;
    ball.vy = (aimY / aimLength) * 9.5;
    player.kickCooldown = 12;
    sfx('pop');
  }

  function closestPlayerToBall(team) {
    return team.players.reduce((closest, player) => {
      return Math.hypot(ball.x - player.x, ball.y - player.y) < Math.hypot(ball.x - closest.x, ball.y - closest.y)
        ? player
        : closest;
    }, team.players[0]);
  }

  function kickWithTeam(team) {
    kick(closestPlayerToBall(team), team.direction);
  }

  function switchPlayer(team) {
    const player = closestPlayerToBall(team);
    team.controlledIndex = player.index;
    announceAction(`${team.name}: controlas a ${player.name}`);
  }

  function attemptTackle(team, defender, carrier) {
    if (!possession || possession.team === team || defender.tackleCooldown > 0) return;
    const distance = Math.hypot(carrier.x - defender.x, carrier.y - defender.y);
    if (distance > defender.radius + carrier.radius + 22) return;
    defender.tackleCooldown = 36;
    const scoreGap = gameMode === 'cpu'
      ? teams.find(otherTeam => otherTeam !== team).score - team.score
      : 0;
    const stealChance = gameMode === 'cpu' ? 0.4 + (scoreGap >= 2 ? 0.18 : 0) : 0.48;
    if (Math.random() < stealChance) setPossession(team, defender, `${defender.name} roba el balón a ${carrier.name}`);
    else announceAction(`${defender.name} intenta robar el balón`);
  }

  function resolveCpuTackle() {
    if (gameMode !== 'cpu' || !possession) return;
    const carrier = possession.player;
    const defendingTeam = teams.find(team => team !== possession.team);
    const nearestDefender = defendingTeam.players.slice(1).reduce((closest, player) =>
      Math.hypot(player.x - carrier.x, player.y - carrier.y) < Math.hypot(closest.x - carrier.x, closest.y - carrier.y)
        ? player
        : closest
    );
    attemptTackle(defendingTeam, nearestDefender, carrier);
  }

  function moveTeammates(team, delta) {
    const availablePlayers = team.players.slice(1).filter(player =>
      gameMode === 'humans'
        ? player.index !== team.controlledIndex
        : player.index !== 6 || (possession && possession.team === team && possession.player !== player)
    ).filter(player => !possession || possession.player !== player);
    const teamHasBall = possession && possession.team === team;
    const chasers = teamHasBall ? [] : availablePlayers
      .slice()
      .sort((first, second) =>
        Math.hypot(ball.x - first.x, ball.y - first.y) - Math.hypot(ball.x - second.x, ball.y - second.y)
      )
      .slice(0, gameMode === 'cpu' ? 2 : 1);

    availablePlayers.forEach(player => {
      const chasing = !teamHasBall && chasers.includes(player) &&
        Math.hypot(ball.x - player.x, ball.y - player.y) < (gameMode === 'cpu' ? 270 : 190);
      const targetX = teamHasBall
        ? player.homeX + (ball.x - width / 2) * 0.12 + team.direction * 38
        : chasing ? ball.x - team.direction * 24 : player.homeX + (ball.x - width / 2) * 0.08;
      const targetY = teamHasBall
        ? player.homeY + (ball.y - height / 2) * 0.12
        : chasing ? ball.y : player.homeY + (ball.y - height / 2) * 0.08;
      const dx = targetX - player.x;
      const dy = targetY - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        const scoreGap = gameMode === 'cpu'
          ? teams.find(otherTeam => otherTeam !== team).score - team.score
          : 0;
        const comebackBoost = scoreGap >= 2 ? 1.45 : scoreGap === 1 ? 1.2 : 1;
        const chaseSpeed = gameMode === 'cpu' ? 3.3 * (team.cpuStyle?.speed || 1) * comebackBoost : 2.5;
        const step = Math.min(distance, (chasing ? chaseSpeed : 1.2) * Math.min(delta, 2));
        player.x += dx / distance * step;
        player.y += dy / distance * step;
      }
      player.x = Math.max(field.left + player.radius, Math.min(field.right - player.radius, player.x));
      player.y = Math.max(field.top + player.radius, Math.min(field.bottom - player.radius, player.y));
      player.facingX = dx === 0 ? player.facingX : Math.sign(dx);
      player.facingY = dy === 0 ? player.facingY : Math.sign(dy);
      player.kickCooldown = Math.max(0, player.kickCooldown - delta);
      player.tackleCooldown = Math.max(0, player.tackleCooldown - delta);
      if (gameMode === 'cpu' && chasing && possession && possession.team !== team) {
        attemptTackle(team, player, possession.player);
      }
    });
  }

  function moveCpuPlayer(team, delta) {
    const player = team.players[6];
    const opponentPossession = possession && possession.team !== team;
    const target = opponentPossession ? possession.player : null;
    const dx = (target ? target.x : ball.x) - team.direction * 22 - player.x;
    const dy = (target ? target.y : ball.y) - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 1) {
      const scoreGap = teams.find(otherTeam => otherTeam !== team).score - team.score;
      const comebackBoost = scoreGap >= 2 ? 1.45 : scoreGap === 1 ? 1.2 : scoreGap <= -2 ? 0.9 : 1;
      const step = Math.min(distance, player.speed * 1.05 * (team.cpuStyle?.speed || 1) * comebackBoost * delta);
      player.x += dx / distance * step;
      player.y += dy / distance * step;
      player.facingX = Math.sign(dx) || player.facingX;
      player.facingY = Math.sign(dy) || player.facingY;
    }
    player.x = Math.max(field.left + player.radius, Math.min(field.right - player.radius, player.x));
    player.y = Math.max(field.top + player.radius, Math.min(field.bottom - player.radius, player.y));
    player.kickCooldown = Math.max(0, player.kickCooldown - delta);
    player.tackleCooldown = Math.max(0, player.tackleCooldown - delta);
    if (target) attemptTackle(team, player, target);
  }

  function moveCpuGoalkeeper(team, delta) {
    const keeper = team.players[0];
    const targetY = Math.max(goalTop + 18, Math.min(goalBottom - 18, ball.y));
    const difference = targetY - keeper.y;
    const step = Math.min(Math.abs(difference), 1.5 * delta);
    keeper.y += Math.sign(difference) * step;
    keeper.x = keeper.homeX;
  }

  function moveCpuCarrier(team, delta) {
    const player = possession.player;
    const opponents = teams.find(otherTeam => otherTeam !== team).players.slice(1);
    const nearestOpponent = opponents.reduce((closest, opponent) =>
      Math.hypot(opponent.x - player.x, opponent.y - player.y) < Math.hypot(closest.x - player.x, closest.y - player.y)
        ? opponent
        : closest
    );
    const pressure = Math.hypot(nearestOpponent.x - player.x, nearestOpponent.y - player.y);
    player.dribbleCooldown = Math.max(0, player.dribbleCooldown - delta);
    let moveY = Math.sin((player.x + player.y + cpuRound * 53) * 0.025) * 0.32;
    if (pressure < 88) {
      moveY = player.y <= nearestOpponent.y ? -0.9 : 0.9;
      if (player.dribbleCooldown === 0) {
        announceAction(`${player.name} regatea a ${nearestOpponent.name}`);
        player.dribbleCooldown = 90;
      }
    }
    if (player.y < field.top + 55) moveY = 0.65;
    if (player.y > field.bottom - 55) moveY = -0.65;
    const magnitude = Math.hypot(1, moveY);
    const scoreGap = teams.find(otherTeam => otherTeam !== team).score - team.score;
    const lateBoost = remainingTime < 75 ? 1.12 : 1;
    const comebackBoost = scoreGap >= 2 ? 1.55 : scoreGap === 1 ? 1.3 : scoreGap <= -2 ? 0.9 : 1;
    player.x += team.direction / magnitude * player.speed * (team.cpuStyle?.speed || 1) *
      0.76 * lateBoost * comebackBoost * delta;
    player.y += moveY / magnitude * player.speed * (team.cpuStyle?.speed || 1) * 0.76 * delta;
    player.x = Math.max(field.left + player.radius, Math.min(field.right - player.radius, player.x));
    player.y = Math.max(field.top + player.radius, Math.min(field.bottom - player.radius, player.y));
    player.facingX = team.direction;
    player.facingY = moveY === 0 ? 0 : Math.sign(moveY);
    ball.x = player.x + team.direction * (player.radius + ball.radius - 2);
    ball.y = player.y + player.facingY * 3;
    ball.vx = 0;
    ball.vy = 0;
  }

  function claimLooseBall() {
    const candidates = teams.flatMap(team => team.players.slice(1).map(player => ({ team, player })));
    const nearest = candidates.reduce((closest, candidate) =>
      Math.hypot(candidate.player.x - ball.x, candidate.player.y - ball.y) < Math.hypot(closest.player.x - ball.x, closest.player.y - ball.y)
        ? candidate
        : closest
    );
    if (Math.hypot(nearest.player.x - ball.x, nearest.player.y - ball.y) <= nearest.player.radius + ball.radius + 7) {
      const message = intendedPassReceiver
        ? nearest.player === intendedPassReceiver ? `${nearest.player.name} recibe el pase` : `${nearest.player.name} intercepta el pase`
        : `${nearest.player.name} recupera el balón`;
      intendedPassReceiver = null;
      setPossession(nearest.team, nearest.player, message);
    }
  }

  function choosePassTarget(team, carrier) {
    const opponents = teams.find(otherTeam => otherTeam !== team).players.slice(1);
    return team.players.slice(1).filter(player => player !== carrier).map(player => {
      const distance = Math.hypot(player.x - carrier.x, player.y - carrier.y);
      const openSpace = Math.min(...opponents.map(opponent => Math.hypot(opponent.x - player.x, opponent.y - player.y)));
      const progress = (player.x - carrier.x) * team.direction;
      return {
        player,
        distance,
        score: progress * 0.8 + openSpace * 0.45 - distance * 0.16 + (Math.random() - 0.5) * 70
      };
    }).filter(candidate => candidate.distance > 65 && candidate.distance < 330)
      .sort((first, second) => second.score - first.score)[0]?.player || null;
  }

  function passBall(team, carrier, receiver) {
    const dx = receiver.x - ball.x;
    const dy = receiver.y - ball.y;
    const distance = Math.hypot(dx, dy) || 1;
    possession = null;
    intendedPassReceiver = receiver;
    ball.vx = dx / distance * (7.2 + Math.random() * 1.8);
    ball.vy = dy / distance * (7.2 + Math.random() * 1.8);
    team.aiActionCooldown = 48 + Math.random() * 40;
    announceAction(`${carrier.name} pasa a ${receiver.name}`);
  }

  function shootAtGoal(team, player) {
    const goalAimY = goalTop + 22 + Math.random() * (goalBottom - goalTop - 44);
    const dx = (team.direction > 0 ? field.right + 35 : field.left - 35) - ball.x;
    const dy = goalAimY - ball.y;
    const distance = Math.hypot(dx, dy) || 1;
    const trailing = teams.find(otherTeam => otherTeam !== team).score > team.score;
    const shotPower = 11.5 + Math.random() * 1.5 + (trailing ? 0.7 : 0);
    possession = null;
    intendedPassReceiver = null;
    ball.vx = dx / distance * shotPower;
    ball.vy = dy / distance * shotPower;
    team.aiActionCooldown = 55 + Math.random() * 45;
    sfx('whoosh');
    announceAction(`${player.name} chuta a portería`);
  }

  function decideCpuAction(delta) {
    if (!possession) return;
    const { team, player } = possession;
    team.aiActionCooldown = Math.max(0, team.aiActionCooldown - delta);
    const opponents = teams.find(otherTeam => otherTeam !== team).players.slice(1);
    const pressure = Math.min(...opponents.map(opponent => Math.hypot(opponent.x - player.x, opponent.y - player.y)));
    const goalDistance = team.direction > 0 ? field.right - ball.x : ball.x - field.left;
    const style = team.cpuStyle || cpuStyles[0];
    if (team.aiActionCooldown === 0 && goalDistance < 400 && Math.random() < Math.max(style.shotChance, 0.78)) {
      shootAtGoal(team, player);
      return;
    }
    if (pressure < 54 || (team.aiActionCooldown === 0 && Math.random() < style.passChance)) {
      const receiver = choosePassTarget(team, player);
      if (receiver && Math.random() < style.passChance) passBall(team, player, receiver);
      else       if (goalDistance < 450 && Math.random() < Math.max(style.shotChance, 0.72)) shootAtGoal(team, player);
      else team.aiActionCooldown = 24 + Math.random() * 30;
    }
  }

  function beginPenalties() {
    gameState = 'penalties';
    penaltyScores = [[], []];
    penaltyFirstTeam = Math.random() < 0.5 ? 0 : 1;
    penaltyTeamIndex = penaltyFirstTeam;
    penaltyTimer = 48;
    penaltyMessage = '¡Empate! Almudena prepara la tanda de penaltis';
    setGameState('penalties');
  }

  function updatePenalties(delta) {
    penaltyTimer -= delta;
    if (penaltyTimer > 0 || penaltyWinner !== -1) return;

    const teamIndex = penaltyTeamIndex;
    const team = teams[teamIndex];
    const shotIndex = penaltyScores[teamIndex].length;
    const shooter = team.players[1 + (shotIndex % (team.players.length - 1))];
    const keeper = teams[1 - teamIndex].players[0];
    const scoreChance = 0.68 + Math.random() * 0.18;
    const scored = Math.random() < scoreChance;
    penaltyScores[teamIndex].push(scored);
    penaltyMessage = scored
      ? `${shooter.name} marca... ¡GOOOL! ⚽`
      : `${keeper.name} para el penalti... ¡PARADÓN! 🧤`;
    sfx(scored ? 'good' : 'pop');
    announceAction(`Almudena: ${penaltyMessage}`);

    if (teamIndex === penaltyFirstTeam) {
      penaltyTeamIndex = 1 - penaltyFirstTeam;
    } else {
      penaltyTeamIndex = penaltyFirstTeam;
      const firstScore = penaltyScores[0].filter(Boolean).length;
      const secondScore = penaltyScores[1].filter(Boolean).length;
      const roundsCompleted = penaltyScores[0].length;
      const suddenDeath = roundsCompleted > 5;
      const suddenDeathDecided = suddenDeath &&
        penaltyScores[0][roundsCompleted - 1] !== penaltyScores[1][roundsCompleted - 1];
      if (roundsCompleted >= 5 && (firstScore !== secondScore || suddenDeathDecided)) {
        penaltyWinner = suddenDeathDecided
          ? penaltyScores[0][roundsCompleted - 1] ? 0 : 1
          : firstScore > secondScore ? 0 : 1;
        if (suddenDeathDecided) {
          penaltyMessage = `¡Muerte súbita! Gana ${teams[penaltyWinner].name}`;
        }
        setGameState('gameOver');
      }
    }
    penaltyTimer = 58;
  }

  function update(delta) {
    if (paused) return;
    if (gameState === 'penalties') {
      updatePenalties(delta);
      return;
    }
    if (gameState !== 'playing') return;
    if (gameMode === 'cpu') {
      cpuRoundRemaining -= delta / 60;
      if (cpuRoundRemaining <= 0) chooseCpuStyles();
      teams.forEach(team => moveCpuGoalkeeper(team, delta));
    }
    if (gameMode === 'humans') {
      movePlayer(teams[0].players[teams[0].controlledIndex], 'KeyW', 'KeyS', 'KeyA', 'KeyD', delta);
      movePlayer(teams[1].players[teams[1].controlledIndex], 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', delta);
    } else {
      teams.forEach(team => {
        if (possession && possession.team === team) moveCpuCarrier(team, delta);
        else moveCpuPlayer(team, delta);
      });
    }
    teams.forEach(team => moveTeammates(team, delta));
    resolveCpuTackle();
    if (gameMode === 'cpu') decideCpuAction(delta);

    if (gameMode === 'cpu' && possession) {
      ball.x = possession.player.x + possession.team.direction * (possession.player.radius + ball.radius - 2);
      ball.y = possession.player.y + possession.player.facingY * 3;
      ball.vx = 0;
      ball.vy = 0;
    } else {
      ball.x += ball.vx * delta;
      ball.y += ball.vy * delta;
      ball.vx *= Math.pow(0.985, delta);
      ball.vy *= Math.pow(0.985, delta);
      ball.spin += Math.hypot(ball.vx, ball.vy) * delta * 0.03;
    }

    if (!possession && (ball.y - ball.radius < field.top || ball.y + ball.radius > field.bottom)) {
      ball.y = Math.max(field.top + ball.radius, Math.min(field.bottom - ball.radius, ball.y));
      ball.vy *= -0.78;
    }

    if (!possession && ball.x - ball.radius < field.left && (ball.y < goalTop || ball.y > goalBottom)) {
      ball.x = field.left + ball.radius;
      ball.vx *= -0.78;
    } else if (!possession && ball.x + ball.radius > field.right && (ball.y < goalTop || ball.y > goalBottom)) {
      ball.x = field.right - ball.radius;
      ball.vx *= -0.78;
    }

    if (!possession) {
      for (const player of teams.flatMap(team => team.players)) {
        const dx = ball.x - player.x;
        const dy = ball.y - player.y;
        const distance = Math.hypot(dx, dy);
        const minDistance = player.radius + ball.radius;
        if (distance < minDistance && distance > 0) {
          const normalX = dx / distance;
          const normalY = dy / distance;
          ball.x = player.x + normalX * minDistance;
          ball.y = player.y + normalY * minDistance;
          const push = Math.max(2.2, Math.hypot(ball.vx, ball.vy) * 0.8);
          const moving = keys.size || activeStick(player);
          ball.vx = normalX * push + (moving ? player.facingX * 0.9 : 0);
          ball.vy = normalY * push + (moving ? player.facingY * 0.9 : 0);
        }
      }
      if (gameMode === 'cpu') claimLooseBall();
    }

    const scored = ball.x < field.left - 10 && ball.y > goalTop && ball.y < goalBottom
      ? 1
      : ball.x > field.right + 10 && ball.y > goalTop && ball.y < goalBottom ? 0 : -1;
    if (scored !== -1) {
      if (gameMode === 'cpu' && !cpuGoldenGoal && teams[scored].score >= cpuScoreLimit) {
        announceAction(`Almudena: ¡Parada! El reto espera el empate a ${cpuScoreLimit}-${cpuScoreLimit}`);
        resetPositions(1 - scored);
      } else {
        teams[scored].score += 1;
        goalFlash = 75;
        goalScorer = scored;
        goalCelebration = 105;
        sfx('great');
        if (gameMode === 'humans' && teams[scored].score >= winningScore) {
          setGameState('gameOver');
        } else if (gameMode === 'cpu' && cpuGoldenGoal) {
          matchWinner = scored;
          setGameState('gameOver');
        } else if (gameMode === 'cpu' &&
          teams[0].score >= cpuScoreLimit && teams[1].score >= cpuScoreLimit) {
          cpuGoldenGoal = true;
          announceAction('Almudena: ¡4-4! ¡GOL DE ORO, el siguiente decide! ⚽');
          setGameState('playing');
          resetPositions(1 - scored);
        } else {
          resetPositions(gameMode === 'cpu' ? 1 - scored : null);
        }
      }
    }
    remainingTime = Math.max(0, remainingTime - delta / 60);
    if (remainingTime === 0 && gameState === 'playing') {
      if (gameMode === 'cpu' && teams[0].score === teams[1].score) beginPenalties();
      else setGameState('gameOver');
    }
    goalFlash = Math.max(0, goalFlash - delta);
    goalCelebration = Math.max(0, goalCelebration - delta);
    actionTimer = Math.max(0, actionTimer - delta);
    if (actionTimer === 0) actionMessage = '';
  }

  function drawField() {
    const stadium = ctx.createLinearGradient(0, 0, 0, height);
    stadium.addColorStop(0, '#102f56');
    stadium.addColorStop(0.5, '#174879');
    stadium.addColorStop(1, '#0d2545');
    ctx.fillStyle = stadium;
    ctx.fillRect(0, 0, width, height);

    for (let row = 0; row < 5; row += 1) {
      ctx.fillStyle = row % 2 ? '#164477' : '#1b5087';
      ctx.fillRect(18, 18 + row * 7, width - 36, 4);
    }
    // Grada de barrio original: público y bufandas, fuera del campo de colisión.
    ctx.save();
    for (let seat = 0; seat < 48; seat += 1) {
      const x = 20 + seat * 16;
      const y = 464 + (seat % 2) * 12;
      ctx.fillStyle = ['#ffd4aa', '#b97952', '#edb58b'][seat % 3];
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = seat % 3 ? '#f5f9ff' : '#3989e8';
      ctx.fillRect(x - 4, y + 4, 8, 7);
      ctx.strokeStyle = '#ffdb70';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 1);
      ctx.lineTo(x + 5, y + 1);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#258443';
    ctx.fillRect(field.left, field.top, field.right - field.left, field.bottom - field.top);
    ctx.restore();

    const stripeWidth = (field.right - field.left) / 10;
    for (let stripe = 0; stripe < 10; stripe += 1) {
      ctx.fillStyle = stripe % 2 ? 'rgba(8,75,35,0.2)' : 'rgba(220,255,222,0.11)';
      ctx.fillRect(field.left + stripe * stripeWidth, field.top, stripeWidth, field.bottom - field.top);
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(246,250,255,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(field.left, field.top, field.right - field.left, field.bottom - field.top);
    ctx.beginPath();
    ctx.moveTo(width / 2, field.top);
    ctx.lineTo(width / 2, field.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 63, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f5f9ff';
    ctx.fill();
    ctx.strokeRect(field.left, 154, 90, 192);
    ctx.strokeRect(field.left, 195, 38, 110);
    ctx.strokeRect(field.right - 90, 154, 90, 192);
    ctx.strokeRect(field.right - 38, 195, 38, 110);
    ctx.beginPath();
    ctx.arc(field.left + 63, height / 2, 3, 0, Math.PI * 2);
    ctx.arc(field.right - 63, height / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawGoal(field.left - 27, goalTop, 27, goalBottom - goalTop);
    drawGoal(field.right, goalTop, 27, goalBottom - goalTop);
  }

  function drawGoal(x, y, goalWidth, goalHeight) {
    ctx.save();
    ctx.fillStyle = 'rgba(5,24,52,0.5)';
    ctx.fillRect(x, y, goalWidth, goalHeight);
    ctx.strokeStyle = '#f5f9ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, goalWidth, goalHeight);
    ctx.strokeStyle = 'rgba(232,243,255,0.48)';
    ctx.lineWidth = 1;
    for (let lineX = x + 7; lineX < x + goalWidth; lineX += 7) {
      ctx.beginPath();
      ctx.moveTo(lineX, y);
      ctx.lineTo(lineX, y + goalHeight);
      ctx.stroke();
    }
    for (let lineY = y + 8; lineY < y + goalHeight; lineY += 12) {
      ctx.beginPath();
      ctx.moveTo(x, lineY);
      ctx.lineTo(x + goalWidth, lineY);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer(player) {
    const bounce = goalCelebration > 0 && player.teamIndex === goalScorer
      ? Math.sin((105 - goalCelebration) * 0.24 + player.index) * 3
      : 0;
    ctx.save();
    ctx.translate(player.x, player.y - bounce);
    if (gameMode === 'humans' && gameState === 'playing' &&
        teams.some(team => team.players[team.controlledIndex] === player)) {
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 9, 20, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(1.2, 1.2);
    ctx.fillStyle = 'rgba(5,24,52,0.38)';
    ctx.beginPath();
    ctx.ellipse(2, 17, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#172b43';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-3, 7);
    ctx.lineTo(-4, 16);
    ctx.moveTo(3, 7);
    ctx.lineTo(5, 16);
    ctx.stroke();
    ctx.strokeStyle = '#f5f8fc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, 15);
    ctx.lineTo(-7, 17);
    ctx.moveTo(5, 15);
    ctx.lineTo(8, 17);
    ctx.stroke();

    ctx.strokeStyle = player.dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-11, 1);
    ctx.moveTo(6, -6);
    ctx.lineTo(11, 1);
    ctx.stroke();
    ctx.strokeStyle = '#d99b72';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11, 1);
    ctx.lineTo(-12, 6);
    ctx.moveTo(11, 1);
    ctx.lineTo(12, 6);
    ctx.stroke();

    ctx.fillStyle = player.dark;
    ctx.beginPath();
    ctx.roundRect(-7, 5, 14, 7, 3);
    ctx.fill();
    const jersey = ctx.createLinearGradient(-7, -8, 7, 8);
    jersey.addColorStop(0, player.highlight);
    jersey.addColorStop(0.42, player.color);
    jersey.addColorStop(1, player.dark);
    ctx.fillStyle = jersey;
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(-9, -5);
    ctx.lineTo(-7, 5);
    ctx.quadraticCurveTo(0, 9, 7, 5);
    ctx.lineTo(9, -5);
    ctx.lineTo(5, -8);
    ctx.quadraticCurveTo(0, -5, -5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const skin = ['#d99b72', '#f0bc91', '#9c6245', '#c68b61'][player.index % 4];
    const hair = ['#35271f', '#754624', '#211d29', '#b57b35', '#51352d', '#302b24', '#8a5132'][player.index % 7];
    const mood = goalCelebration > 0
      ? player.teamIndex === goalScorer ? 'happy' : 'sad'
      : 'ready';
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(-5.6, -13.6, 2, 0, Math.PI * 2);
    ctx.arc(5.6, -13.6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#392b2b';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(-2.7, -11.2, 5.4, 5.6, 2.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -14, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#392b2b';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -15.7, 6.3, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(6, -14.5, 3.4, -14.2);
    ctx.lineTo(1.7, -16.3);
    ctx.lineTo(-0.2, -14.3);
    ctx.lineTo(-2.2, -16.2);
    ctx.quadraticCurveTo(-4.3, -14.2, -6.1, -14.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-2.2, -14, 1.35, mood === 'happy' ? 0.65 : 1.25, 0, 0, Math.PI * 2);
    ctx.ellipse(2.2, -14, 1.35, mood === 'happy' ? 0.65 : 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    if (mood !== 'happy') {
      ctx.fillStyle = '#30251f';
      ctx.beginPath();
      ctx.arc(-2, -13.9, 0.65, 0, Math.PI * 2);
      ctx.arc(2.4, -13.9, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#392b2b';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    if (mood === 'sad') {
      ctx.moveTo(-3.2, -15.7); ctx.lineTo(-1.3, -15.2);
      ctx.moveTo(1.3, -15.2); ctx.lineTo(3.2, -15.7);
      ctx.moveTo(-2.2, -10.7); ctx.quadraticCurveTo(0, -12.4, 2.2, -10.7);
    } else if (mood === 'happy') {
      ctx.moveTo(-3.4, -16.1); ctx.quadraticCurveTo(-2.2, -17.2, -1, -16.1);
      ctx.moveTo(1, -16.1); ctx.quadraticCurveTo(2.2, -17.2, 3.4, -16.1);
      ctx.moveTo(-3, -11.4); ctx.quadraticCurveTo(0, -8.7, 3, -11.4);
    } else {
      ctx.moveTo(-3.1, -15.7); ctx.lineTo(-1.3, -15.5);
      ctx.moveTo(1.3, -15.5); ctx.lineTo(3.1, -15.7);
      ctx.moveTo(-2.2, -11.2); ctx.quadraticCurveTo(0, -10.1, 2.2, -11.2);
    }
    ctx.stroke();
    if (mood === 'happy') {
      ctx.fillStyle = 'rgba(255,111,125,0.65)';
      ctx.beginPath();
      ctx.arc(-4.1, -12.2, 1.25, 0, Math.PI * 2);
      ctx.arc(4.1, -12.2, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = player.ink;
    ctx.font = font(10, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.index + 1), 0, 0);
    ctx.restore();
    ctx.restore();

    // Nombre sobre el campo: único texto menor de 18 px (hay 14 a la vez y cada uno cubre poco campo).
    const labelY = Math.min(player.y + 28, field.bottom + 11);
    ctx.save();
    ctx.font = font(14, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelWidth = ctx.measureText(player.name).width + 10;
    ctx.fillStyle = 'rgba(7,31,20,0.78)';
    ctx.beginPath();
    ctx.roundRect(player.x - labelWidth / 2, labelY - 9, labelWidth, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(player.name, player.x, labelY);
    ctx.restore();
  }

  function drawReferee() {
    const x = width / 2;
    const y = field.top + 27;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 11, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111820';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f2c9a5';
    ctx.beginPath();
    ctx.arc(x, y - 13, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = font(14, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(7,31,20,0.85)';
    ctx.strokeText('Almudena', x, y + 21);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Almudena', x, y + 21);
    ctx.restore();
  }

  function drawBall() {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.fillStyle = 'rgba(5,24,52,0.34)';
    ctx.beginPath();
    ctx.ellipse(3, 9, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(ball.spin);
    const surface = ctx.createRadialGradient(-5, -6, 1, 0, 0, ball.radius + 2);
    surface.addColorStop(0, '#ffffff');
    surface.addColorStop(0.75, '#e6f0fc');
    surface.addColorStop(1, '#9bb8d8');
    ctx.fillStyle = surface;
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#174477';
    drawPentagon(0, 0, 3.7);
    for (let patch = 0; patch < 5; patch += 1) {
      const angle = patch * Math.PI * 2 / 5 - Math.PI / 2;
      drawPentagon(Math.cos(angle) * 7.3, Math.sin(angle) * 7.3, 2.4);
    }
    ctx.restore();
  }

  function drawPentagon(x, y, radius) {
    ctx.beginPath();
    for (let point = 0; point < 5; point += 1) {
      const angle = point * Math.PI * 2 / 5 - Math.PI / 2;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawScoreboard() {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 30, 58, 0.92)';
    ctx.beginPath();
    ctx.roundRect(236, 5, 328, 56, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(221,239,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(18, 700);
    ctx.textAlign = 'right';
    ctx.fillText('BLANCOS', 346, 24);
    ctx.fillStyle = '#8fc5ff';
    ctx.textAlign = 'left';
    ctx.fillText('AZULES', 454, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(30, 700);
    ctx.textAlign = 'center';
    ctx.fillText(String(teams[0].score), 372, 25);
    ctx.fillText('-', 400, 24);
    ctx.fillText(String(teams[1].score), 428, 25);
    ctx.fillStyle = '#ffe66d';
    ctx.font = font(20, 600);
    ctx.fillText(formatTime(remainingTime), 400, 48);

    const labels = gameMode === 'cpu'
      ? ['CPU 1', 'CPU 2']
      : teams.map(team => `${team.name}: ${team.players[team.controlledIndex].name}`);
    ctx.font = font(18, 600);
    [[14, 'left', 24, labels[0]], [786, 'right', 776, labels[1]]].forEach(([edge, align, textX, label]) => {
      const labelWidth = Math.min(210, ctx.measureText(label).width + 20);
      ctx.fillStyle = 'rgba(8, 30, 58, 0.82)';
      ctx.beginPath();
      ctx.roundRect(align === 'left' ? edge : edge - labelWidth, 8, labelWidth, 30, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = align;
      ctx.fillText(label, textX, 23, 190);
    });
    ctx.restore();
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${remainder}`;
  }

  function panelButton(rect, title, subtitle, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(20, 700);
    ctx.fillText(title, rect.x + rect.width / 2, rect.y + (subtitle ? 26 : rect.height / 2), rect.width - 16);
    if (subtitle) {
      ctx.font = font(18, 500);
      ctx.fillText(subtitle, rect.x + rect.width / 2, rect.y + 52, rect.width - 16);
    }
  }

  function drawIntro() {
    ctx.save();
    ctx.fillStyle = 'rgba(8,24,42,0.78)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(12,37,62,0.97)';
    ctx.beginPath();
    ctx.roundRect(120, 84, 560, 340, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(221,239,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(44, 700);
    ctx.fillText('⚽ FÚTBOL 7', width / 2, 130);
    ctx.fillStyle = '#d8eaff';
    ctx.font = font(18, 500);
    ctx.fillText('Dos jugadores: 3 minutos o 5 goles', width / 2, 180, 520);
    ctx.fillText('CPU: 5 minutos · 4-4 gol de oro · empate: penaltis', width / 2, 206, 520);
    panelButton(introButtons.humans, 'DOS JUGADORES', 'Toca o pulsa Espacio', '#1768ad');
    panelButton(introButtons.cpu, 'CPU 1 vs CPU 2', 'Toca o pulsa 2', '#2c8750');
    ctx.fillStyle = '#a9cefa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(18, 600);
    ctx.fillText('Arrastra en tu mitad para moverte y toca «Chutar».', width / 2, 346, 520);
    ctx.fillText('Blancos: WASD + F · Azules: flechas + Intro', width / 2, 376, 520);
    ctx.restore();
  }

  function drawConfetti() {
    const age = Math.max(0, lastTime - finishedAt);
    const colors = ['#ffd23f', '#ff6b6b', '#4ecdc4', '#6c8cff', '#ff9ff3', '#7bd88f'];
    for (let i = 0; i < 40; i += 1) {
      const x = 400 + Math.sin(i * 12.9898) * 380 + Math.sin(age / 380 + i) * 14;
      const y = (i * 37 + age / 1000 * (70 + (i % 6) * 20)) % 540 - 20;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 7, 11);
    }
  }

  function drawOverlay(title, lines, accent = '#d7ff70', celebrate = false) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,24,42,0.76)';
    ctx.fillRect(0, 0, width, height);
    if (celebrate) drawConfetti();
    ctx.fillStyle = 'rgba(12,37,62,0.96)';
    ctx.beginPath();
    ctx.roundRect(140, 100, 520, 300, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(221,239,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = font(38, 700);
    ctx.fillText(title, width / 2, 160, 480);
    ctx.fillStyle = '#eff6ff';
    ctx.font = font(22, 500);
    lines.forEach((line, index) => ctx.fillText(line, width / 2, 220 + index * 34, 480));
    ctx.fillStyle = '#8fc5ff';
    ctx.font = font(20, 700);
    ctx.fillText('Pulsa R o haz clic para repetir', width / 2, 360, 480);
    ctx.restore();
  }

  function drawPauseScreen() {
    ctx.save();
    ctx.fillStyle = 'rgba(8,24,42,0.82)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(12,37,62,0.97)';
    ctx.beginPath();
    ctx.roundRect(190, 120, 420, 244, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(221,239,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(38, 700);
    ctx.fillText('Partido en pausa', width / 2, 164, 380);
    ctx.fillStyle = '#ffe66d';
    ctx.font = font(22, 600);
    ctx.fillText(`Blancos ${teams[0].score} - ${teams[1].score} Azules`, width / 2, 204, 380);
    panelButton(pauseButtons.resume, 'Seguir · P o Esc', '', '#1768ad');
    panelButton(pauseButtons.restart, 'Empezar de nuevo · R', '', '#2c8750');
    ctx.restore();
  }

  function drawGoalCelebration() {
    if (goalScorer === null || !teams[goalScorer]) return;
    const progress = 1 - goalCelebration / 105;
    const pulse = 1 + Math.sin(progress * Math.PI * 7) * 0.045;
    const alpha = Math.min(1, goalCelebration / 18);
    const team = teams[goalScorer];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(width / 2, 112);
    ctx.scale(pulse * 1.3, pulse * 1.3);
    ctx.fillStyle = '#fff5ad';
    ctx.strokeStyle = '#20334c';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let point = 0; point < 20; point += 1) {
      const angle = point * Math.PI / 10 - Math.PI / 2;
      const radius = point % 2 === 0 ? 53 : 42;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * 0.62;
      if (point === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = team.color === '#f5f9ff' ? '#174477' : '#103f7c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(24, 700);
    ctx.fillText('¡GOOOL!', -9, 0);
    ctx.font = font(22, 400);
    ctx.fillText('⚽', 66, 1);
    ctx.font = font(20, 400);
    ctx.fillText('✨', -84, -4);
    ctx.fillText('🎉', 93, -21);
    ctx.restore();
  }

  function drawPenalties() {
    const scored = penaltyScores.map(shots => shots.filter(Boolean).length);
    const round = Math.max(penaltyScores[0].length, penaltyScores[1].length);
    ctx.save();
    ctx.fillStyle = 'rgba(5,15,34,0.84)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(12,37,62,0.98)';
    ctx.beginPath();
    ctx.roundRect(120, 72, 560, 356, 24);
    ctx.fill();
    ctx.strokeStyle = '#ffe66d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe66d';
    ctx.font = font(36, 700);
    ctx.fillText('¡TANDA DE PENALTIS!', width / 2, 118, 500);
    ctx.fillStyle = '#eff6ff';
    ctx.font = font(18, 500);
    ctx.fillText('La profe Almudena vigila la línea... 👩‍🏫', width / 2, 158, 500);
    ctx.fillStyle = teams[0].color;
    ctx.font = font(22, 700);
    ctx.fillText(`${teams[0].name}: ${scored[0]}`, 270, 206, 220);
    ctx.fillStyle = teams[1].color;
    ctx.fillText(`${teams[1].name}: ${scored[1]}`, 530, 206, 220);
    ctx.fillStyle = '#d7e8f7';
    ctx.font = font(18, 700);
    ctx.fillText(round < 5 ? `RONDA ${Math.min(round + 1, 5)} DE 5` : '¡MUERTE SÚBITA!', width / 2, 247);

    penaltyScores.forEach((shots, teamIndex) => {
      const startX = teamIndex === 0 ? 190 : 430;
      shots.slice(0, 5).forEach((didScore, shotIndex) => {
        const x = startX + shotIndex * 38;
        ctx.fillStyle = didScore ? '#62e28b' : '#ff7485';
        ctx.beginPath();
        ctx.arc(x, 285, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#102b43';
        ctx.font = font(18, 700);
        ctx.fillText(didScore ? '✓' : '×', x, 285);
      });
    });

    ctx.fillStyle = '#ffffff';
    ctx.font = font(20, 700);
    ctx.fillText(penaltyMessage || '¡Todo el mundo aguanta la respiración! 😮', width / 2, 342, 500);
    ctx.fillStyle = '#b7d7fa';
    ctx.font = font(18, 500);
    ctx.fillText(`Turno de ${teams[penaltyTeamIndex].name} · ¡Vamos, ${teams[penaltyTeamIndex].players[1 + (penaltyScores[penaltyTeamIndex].length % 6)].name}!`, width / 2, 384, 500);
    ctx.restore();
  }

  function draw() {
    drawField();
    teams.forEach(team => team.players.forEach(drawPlayer));
    drawReferee();
    drawBall();
    drawScoreboard();

    if (goalFlash > 0 && gameState === 'playing') {
      ctx.save();
      ctx.fillStyle = `rgba(220,240,255,${Math.min(0.25, goalFlash / 240)})`;
      ctx.fillRect(field.left, field.top, field.right - field.left, field.bottom - field.top);
      ctx.restore();
    }
    if (goalCelebration > 0 && gameState === 'playing') drawGoalCelebration();
    if (gameState === 'intro') {
      drawIntro();
    } else if (gameState === 'gameOver') {
      const winnerName = index => (index === 0 ? 'EQUIPO BLANCO' : 'EQUIPO AZUL');
      const tied = matchWinner === -1 && penaltyWinner === -1 && teams[0].score === teams[1].score;
      const winnerIndex = matchWinner !== -1
        ? matchWinner
        : penaltyWinner !== -1
          ? penaltyWinner
          : teams[0].score > teams[1].score ? 0 : 1;
      const title = matchWinner !== -1 ? '¡GOL DE ORO!' : tied ? '¡EMPATE!' : `¡GANA ${winnerName(winnerIndex)}!`;
      const color = tied ? '#ffffff' : teams[winnerIndex].color;
      const goldenLine = matchWinner !== -1 ? [`Gana ${winnerName(winnerIndex)}`] : [];
      const penaltyResult = penaltyWinner === -1 ? [] : [
        `Penaltis: ${penaltyScores[0].filter(Boolean).length} - ${penaltyScores[1].filter(Boolean).length}`
      ];
      drawOverlay(title, [...goldenLine, `Marcador final: ${teams[0].score} - ${teams[1].score}`, ...penaltyResult, `Tiempo: ${formatTime(remainingTime)}`], color, !tied);
      if (goalCelebration > 0) drawGoalCelebration();
    } else if (gameState === 'penalties') {
      drawPenalties();
    }
    if (gameState === 'playing' || gameState === 'penalties') {
      ctx.save();
      if (gameMode === 'humans') {
        teamButtons.forEach(({ shoot, change }, i) => {
          const color = i ? '#1757b5' : '#334660';
          panelButton(shoot, 'Chutar', '', color);
          panelButton(change, 'Cambiar', '', color);
        });
      } else if (gameState === 'playing') drawBottomPill();
      panelButton(gameMode === 'cpu' ? cpuPauseButton : pauseButton, 'Pausa · P', '', '#603b9c');
      ctx.restore();
    }
    if (paused) drawPauseScreen();
  }

  function drawBottomPill() {
    const message = actionMessage
      ? (cpuGoldenGoal ? '¡GOL DE ORO! El siguiente decide ⚽' : actionMessage)
      : 'CPU 1 contra CPU 2';
    ctx.save();
    ctx.fillStyle = 'rgba(8,30,58,0.86)';
    ctx.beginPath();
    ctx.roundRect(16, 456, 642, 32, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = font(18, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, 337, 472, 622);
    ctx.restore();
  }

  function restartMatch() {
    keys.clear();
    startMatch(gameMode);
  }

  function pointerPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * width / bounds.width,
      y: (event.clientY - bounds.top) * height / bounds.height
    };
  }

  function insideButton(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  }

  function handleKeyDown(event) {
    const controls = ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'KeyR', 'KeyP', 'ControlLeft', 'ControlRight'];
    const isSpace = event.code === 'Space' || event.key === ' ';
    if (controls.includes(event.code) || isSpace) event.preventDefault();
    const code = event.code || (isSpace ? 'Space' : event.key);
    const wasPressed = keys.has(code);
    unlockAudio();

    if (paused) {
      // En pausa solo responden P/Esc (seguir) y R (empezar de nuevo); no se acumulan teclas de juego.
      if (!event.repeat && !wasPressed) {
        if (code === 'KeyP' || code === 'Escape') setPaused(false);
        else if (code === 'KeyR') restartMatch();
      }
      return;
    }
    keys.add(code);

    if ((gameState === 'playing' || gameState === 'penalties') && (code === 'KeyP' || code === 'Escape')) {
      if (!event.repeat && !wasPressed) setPaused(true);
    } else if (gameState === 'playing' && gameMode === 'humans' && (code === 'ControlLeft' || code === 'ControlRight')) {
      if (!event.repeat && !wasPressed) switchPlayer(teams[code === 'ControlRight' ? 1 : 0]);
    } else if (gameState === 'intro' && (isSpace || code === 'Enter')) {
      if (!event.repeat) startMatch('humans');
    } else if (gameState === 'intro' && (code === 'Digit2' || event.key === '2')) {
      if (!event.repeat) startMatch('cpu');
    } else if (gameState === 'playing' && gameMode === 'humans' && code === 'KeyF') {
      kickWithTeam(teams[0]);
    } else if (gameState === 'playing' && gameMode === 'humans' && code === 'Enter') {
      kickWithTeam(teams[1]);
    } else if (gameState === 'gameOver' && code === 'KeyR') {
      if (!event.repeat) startMatch(gameMode);
    }
  }

  function handleKeyUp(event) {
    keys.delete(event.code || (event.key === ' ' ? 'Space' : event.key));
  }

  function handleBlur() {
    keys.clear();
    setPaused(true);
  }

  function handleVisibility() {
    if (document.hidden) handleBlur();
  }

  function handlePointerDown(event) {
    unlockAudio();
    const point = pointerPosition(event);
    if (paused) {
      if (insideButton(point, pauseButtons.resume)) setPaused(false);
      else if (insideButton(point, pauseButtons.restart)) restartMatch();
    } else if (gameState === 'intro') {
      startMatch(insideButton(point, introButtons.cpu) ? 'cpu' : 'humans');
    } else if (gameState === 'gameOver') {
      startMatch(gameMode);
    } else if (insideButton(point, gameMode === 'cpu' ? cpuPauseButton : pauseButton)) {
      setPaused(true);
    } else if (gameState === 'playing' && gameMode === 'humans') {
      const side = point.x < width / 2 ? 0 : 1;
      const team = teams[side], buttons = teamButtons[side];
      if (insideButton(point, buttons.shoot)) kickWithTeam(team);
      else if (insideButton(point, buttons.change)) switchPlayer(team);
      else if (!team.stick) {
        team.stick = { id: event.pointerId, x: point.x, y: point.y, dx: 0, dy: 0 };
        canvas.setPointerCapture(event.pointerId);
      }
    }
  }

  function handlePointerMove(event) {
    const team = teams.find(t => t.stick?.id === event.pointerId);
    if (!team) return;
    const point = pointerPosition(event);
    team.stick.dx = point.x - team.stick.x;
    team.stick.dy = point.y - team.stick.y;
  }

  function releaseStick(event) {
    const team = teams.find(t => t.stick?.id === event.pointerId);
    if (team) team.stick = null;
  }

  function loop(timestamp = 0) {
    const elapsed = Math.max(0, timestamp - lastTime);
    const delta = Math.min(elapsed / 16.67 || 1, 2);
    lastTime = timestamp;
    update(delta);
    draw();
    animationFrame = requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', handleVisibility);
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('lostpointercapture', releaseStick);
  randomizeTeams();
  setGameState('intro');
  canvas.focus();
  loop();

  return function cleanup() {
    cancelAnimationFrame(animationFrame);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    document.removeEventListener('visibilitychange', handleVisibility);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('lostpointercapture', releaseStick);
    keys.clear();
    animationFrame = null;
  };
}

window.registerGame = registerGame;