import { test, expect } from '@playwright/test';
import { touchCanvas } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.setContent('<canvas id="gameCanvas" tabindex="0" style="touch-action:none"></canvas>');
  await page.evaluate(() => {
    const ctx = document.querySelector('canvas').getContext('2d');
    const translate = ctx.translate.bind(ctx);
    window.positions = [];
    ctx.translate = (x, y) => {
      window.positions.push({ x, y });
      translate(x, y);
    };
    window.requestAnimationFrame = callback => {
      window.nextFrame = callback;
      return 1;
    };
    window.cancelAnimationFrame = () => { window.nextFrame = null; };
    window.step = () => {
      window.positions = [];
      window.timestamp = (window.timestamp || 0) + 16.67;
      window.nextFrame(window.timestamp);
      return window.positions;
    };
  });
  await page.addScriptTag({ path: 'script-futbol.js' });
  await page.evaluate(() => { window.cleanupFootball = window.registerGame(); });
});

async function key(page, code, type = 'keydown', repeat = false) {
  await page.evaluate(({ code, type, repeat }) => {
    window.dispatchEvent(new KeyboardEvent(type, { code, repeat, cancelable: true }));
  }, { code, type, repeat });
}

async function frame(page) {
  return page.evaluate(() => window.step());
}

test('dos dedos controlan los equipos, soltar detiene el movimiento y tocar permite chutar', async ({ page }) => {
  const touch = await touchCanvas(page);
  await touch('touchStart', [[240, 270]]);
  await touch('touchEnd');
  const before = await frame(page);
  await touch('touchStart', [[110, 200], [690, 200]]);
  await touch('touchMove', [[180, 200], [690, 300]]);
  const moved = await page.evaluate(() => {
    for (let i = 0; i < 10; i++) window.step();
    return window.step();
  });
  expect(moved[6].x).toBeGreaterThan(before[6].x);
  expect(moved[13].y).toBeGreaterThan(before[13].y);
  await touch('touchEnd');
  const stopped = await frame(page);
  expect(stopped[6]).toEqual(moved[6]);
  expect(stopped[13]).toEqual(moved[13]);
  await touch('touchStart', [[75, 470]]);
  await touch('touchEnd');
  expect((await frame(page))[14].x).toBeGreaterThan(stopped[14].x);
  await touch('touchStart', [[400, 470]]);
  await touch('touchEnd');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en pausa/);
  await touch('touchStart', [[400, 260]]);
  await touch('touchEnd');
  await expect(page.locator('canvas')).not.toHaveAttribute('aria-label', /Partido en pausa/);
  await touch('touchStart', [[110, 200]]);
  await touch('touchMove', [[110, 110]]);
  const moving = await frame(page);
  expect(moving[6].y).toBeLessThan(stopped[6].y);
  await touch('touchCancel');
  expect((await frame(page))[6]).toEqual(moving[6]);
});

test('Ctrl switches each team to its nearest player', async ({ page }) => {
  await key(page, 'Space');
  await key(page, 'Space', 'keyup');
  for (const [control, movement, offset] of [
    ['ControlLeft', 'KeyW', 0],
    ['ControlRight', 'ArrowUp', 7]
  ]) {
    // Move the original forward away so the nearest teammate is a different player.
    await key(page, movement);
    for (let index = 0; index < 70; index += 1) await frame(page);
    await key(page, movement, 'keyup');
    const before = await frame(page);
    const ball = before[14];
    const players = before.slice(offset, offset + 7);
    const nearest = players.reduce((best, player, index) =>
      Math.hypot(player.x - ball.x, player.y - ball.y) <
      Math.hypot(players[best].x - ball.x, players[best].y - ball.y) ? index : best, 0);
    expect(nearest).not.toBe(6);
    await key(page, control);
    await key(page, movement);
    const after = await frame(page);
    expect(after[offset + nearest].y).toBeCloseTo(before[offset + nearest].y - 3.6, 5);
    await key(page, movement, 'keyup');
    // Holding Ctrl must not select another player as distances change.
    await key(page, control, 'keydown', true);
    const stable = await frame(page);
    expect(stable[offset + nearest]).toEqual(after[offset + nearest]);
    await key(page, control, 'keyup');
  }
});

test('Ctrl leaves CPU mode unchanged and cleanup removes its handlers', async ({ page }) => {
  await key(page, 'Digit2');
  await key(page, 'ControlLeft');
  await key(page, 'ControlRight');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /CPU 1 contra CPU 2/);
  await frame(page);
  await page.evaluate(() => window.cleanupFootball());
  const prevented = await page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { code: 'ControlLeft', cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);
});

test('CPU plays the full five-minute match and resolves its ending', async ({ page }) => {
  await key(page, 'Digit2');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /5 minutos.*tanda de penaltis/);

  const finalLabel = await page.evaluate(() => {
    const context = document.querySelector('canvas').getContext('2d');
    const noOp = () => {};
    for (const method of [
      'arc', 'beginPath', 'clearRect', 'closePath', 'ellipse', 'fill', 'fillRect',
      'fillText', 'lineTo', 'moveTo', 'quadraticCurveTo', 'restore', 'roundRect',
      'save', 'stroke', 'strokeRect', 'strokeText', 'translate'
    ]) context[method] = noOp;
    context.createLinearGradient = context.createRadialGradient = () => ({ addColorStop: noOp });
    context.measureText = () => ({ width: 10 });

    let timestamp = 0;
    for (let frameIndex = 0; frameIndex < 12000 && window.nextFrame; frameIndex += 1) {
      window.positions = [];
      const callback = window.nextFrame;
      window.nextFrame = null;
      timestamp += 33.34;
      callback(timestamp);
    }
    return document.querySelector('canvas').getAttribute('aria-label');
  });

  expect(finalLabel).toMatch(/Partido terminado|Tanda de penaltis/);
});
