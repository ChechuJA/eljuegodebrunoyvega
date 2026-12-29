import { test, expect } from '@playwright/test';
import { touchCanvas } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.setContent('<canvas id="gameCanvas" tabindex="0" style="width:640px;height:400px;touch-action:none"></canvas>');
  await page.evaluate(() => {
    let seed = 42;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    window.requestAnimationFrame = callback => {
      window.nextFrame = callback;
      return 1;
    };
    window.cancelAnimationFrame = () => { window.nextFrame = null; };
    const context = document.querySelector('canvas').getContext('2d');
    const fillRect = context.fillRect.bind(context);
    const arc = context.arc.bind(context);
    window.rects = [];
    window.balls = [];
    context.fillRect = (...args) => {
      window.rects.push(args);
      fillRect(...args);
    };
    context.arc = (...args) => {
      if (args[2] === 8) window.balls.push(args.slice(0, 2));
      arc(...args);
    };
    window.step = (count = 1) => {
      for (let i = 0; i < count; i++) {
        window.rects = [];
        window.balls = [];
        window.timestamp = (window.timestamp || 0) + 1000 / 60;
        window.nextFrame(window.timestamp);
      }
      return { paddles: window.rects.filter(rect => rect[2] === 12), ball: window.balls[0] };
    };
  });
  await page.addScriptTag({ path: 'script-ping-pong.js' });
  await page.evaluate(() => { window.cleanupPingPong = window.registerGame(); });
});

async function start(page, mode = '1') {
  await page.keyboard.press(mode);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.evaluate(() => window.step());
}

test('all 14 names are offered, repeated Enter is ignored and selections stay distinct', async ({ page }) => {
  const canvas = page.locator('canvas');
  const label = await canvas.getAttribute('aria-label');
  for (const name of ['Mateo', 'Pablo', 'Alejandra', 'Julia', 'Martina', 'Alonso', 'Alex', 'Gabriel', 'Vera', 'Paula', 'Claudia', 'Kloe', 'Atenea', 'Ali']) {
    expect(label).toContain(name);
  }
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await expect(canvas).toHaveAttribute('aria-label', /Elige derecha/);
  await page.keyboard.up('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(canvas).toHaveAttribute('aria-label', /Pablo contra Mateo/);
});

test('scaled mouse selection chooses characters and mode', async ({ page }) => {
  const canvas = page.locator('canvas');
  // Canvas logical coordinates are 800x500, displayed at 640x400.
  await canvas.click({ position: { x: 400 * 0.8, y: 69 * 0.8 } });
  await canvas.click({ position: { x: 290 * 0.8, y: 220 * 0.8 } });
  await canvas.click({ position: { x: 620 * 0.8, y: 330 * 0.8 } });
  await canvas.click({ position: { x: 400 * 0.8, y: 417 * 0.8 } });
  await expect(canvas).toHaveAttribute('aria-label', /Yo contra CPU.*Alejandra contra Atenea/);
});

test('dos dedos mueven las palas por separado y se puede pausar sin teclado', async ({ page }) => {
  const touch = await touchCanvas(page);
  for (const point of [[660, 69], [290, 220], [620, 330], [400, 417]]) {
    await touch('touchStart', [point]);
    await touch('touchEnd');
  }
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en curso.*Dos personas/);
  await touch('touchStart', [[120, 250], [680, 250]]);
  await touch('touchMove', [[120, 100], [680, 400]]);
  const { paddles } = await page.evaluate(() => window.step());
  expect(paddles[0][1]).toBeCloseTo(60, 0);
  expect(paddles[1][1]).toBeCloseTo(360, 0);
  await touch('touchEnd');
  await touch('touchStart', [[400, 45]]);
  await touch('touchEnd');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en pausa/);
  await touch('touchStart', [[400, 310]]);
  await touch('touchEnd');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en curso/);
});

test('human controls are independent and solo mode delegates the right paddle', async ({ page }) => {
  await start(page, '3');
  const before = await page.evaluate(() => window.step());
  await page.keyboard.down('a');
  const left = await page.evaluate(() => window.step(5));
  await page.keyboard.up('a');
  expect(left.paddles[0][1]).toBeLessThan(before.paddles[0][1]);
  expect(left.paddles[1][1]).toBe(before.paddles[1][1]);
  await page.keyboard.down('ArrowDown');
  const right = await page.evaluate(() => window.step(5));
  await page.keyboard.up('ArrowDown');
  expect(right.paddles[0][1]).toBe(left.paddles[0][1]);
  expect(right.paddles[1][1]).toBeGreaterThan(left.paddles[1][1]);
  await page.keyboard.press('Escape');
  await start(page, '2');
  const solo = await page.evaluate(() => window.step(30));
  expect(solo.paddles[0][1]).toBe(210);
  expect(solo.paddles[1][1]).not.toBe(210);
});

test('pause and blur freeze play, clear held input and require explicit resume', async ({ page }) => {
  await start(page, '3');
  await page.keyboard.down('a');
  await page.evaluate(() => window.step(5));
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  const paused = await page.evaluate(() => window.step());
  expect(await page.evaluate(() => window.step(30))).toEqual(paused);
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en pausa/);
  await page.keyboard.up('a');
  await page.keyboard.press('p');
  const resumed = await page.evaluate(() => window.step(5));
  expect(resumed.paddles).toEqual(paused.paddles);
  expect(resumed.ball).not.toEqual(paused.ball);
  await page.keyboard.press('p');
  const manualPause = await page.evaluate(() => window.step());
  expect(await page.evaluate(() => window.step(10))).toEqual(manualPause);
});

test('CPU finishes a match, supports a rematch and removes listeners on exit', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(() => {
    const context = document.querySelector('canvas').getContext('2d');
    for (const method of ['fillRect', 'strokeRect', 'fillText', 'arc', 'ellipse', 'beginPath', 'fill', 'stroke', 'save', 'restore', 'translate', 'scale', 'moveTo', 'lineTo', 'setLineDash']) {
      context[method] = () => {};
    }
    for (let i = 0; i < 36000; i++) {
      window.step();
      const label = document.querySelector('canvas').getAttribute('aria-label');
      if (label.includes('Partido terminado')) return label;
    }
    return document.querySelector('canvas').getAttribute('aria-label');
  });
  expect(result).toMatch(/Partido terminado.*Marcador (5 a [0-4]|[0-4] a 5)/);
  await page.keyboard.press('r');
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Partido en curso.*Mateo contra Pablo.*0 a 0/);
  await page.evaluate(() => window.cleanupPingPong());
  expect(await page.evaluate(() => window.nextFrame)).toBeNull();
  const prevented = await page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { code: 'Space', cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented).toBe(false);
  await expect(page.locator('canvas')).not.toHaveAttribute('aria-label');
});
