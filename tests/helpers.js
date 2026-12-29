import { expect } from '@playwright/test';

// Permite mantener dos dedos a la vez en los partidos, incluso con el lienzo escalado.
export async function touchCanvas(page) {
  const canvas = page.locator('#gameCanvas');
  const box = await canvas.boundingBox();
  const session = await page.context().newCDPSession(page);
  return (type, points = []) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map(([x, y], id) => ({
      id, x: box.x + x * box.width / 800, y: box.y + y * box.height / 500
    }))
  });
}

export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.on('requestfailed', r => {
    if (!r.failure()?.errorText.includes('ERR_ABORTED')) errors.push(`${r.url()}: ${r.failure()?.errorText}`);
  });
  return errors;
}

// Abre el menú con un jugador ya guardado; `base` permite simular el subdirectorio de GitHub Pages.
export async function openMenu(page, base = '/', name = 'Jugador de prueba') {
  await page.addInitScript(n => localStorage.setItem('playerName', n), name);
  page.on('dialog', d => d.dismiss());
  await page.goto(base);
  await page.waitForFunction(() => window.GAMES_CATALOG && window.startGame);
}

export async function catalogOf(page) {
  return page.evaluate(() => JSON.parse(JSON.stringify({ games: window.GAMES_CATALOG, categories: window.GAME_CATEGORIES })));
}

// Inicia un juego como lo hace un niño: pide el juego, lee la ficha y pulsa «¡A jugar!».
export async function startFromMenu(page, id, { go = true } = {}) {
  await page.locator(`.card[data-id="${id}"]`).click();
  await expect(page.locator('#helpOverlay')).toHaveClass(/open/);
  if (go) {
    await page.locator('#helpGo').click();
    await expect(page.locator('#helpOverlay')).not.toHaveClass(/open/);
    await expect(page.locator('#gameCanvas')).toBeVisible();
  }
}

export function canvasColors(page) {
  return page.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const values = new Set();
    for (let i = 0; i < data.length; i += 160) values.add(`${data[i]},${data[i + 1]},${data[i + 2]}`);
    return values.size;
  });
}

export function canvasIsBlank(page) {
  return page.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    return !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v !== 0);
  });
}
