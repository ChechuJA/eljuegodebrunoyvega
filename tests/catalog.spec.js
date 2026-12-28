import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import vm from 'node:vm';
import { collectErrors, openMenu, startFromMenu, canvasColors, canvasIsBlank } from './helpers.js';

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync('games-catalog.js', 'utf8'), sandbox);
const games = sandbox.window.GAMES_CATALOG;
const categories = sandbox.window.GAME_CATEGORIES.map(c => c.id);
// Juegos «clásicos»: conservan su propio motor y menú interno (no usan GameKit).
const CLASSIC = new Set(['ping-pong', 'futbol']);

const read = file => fs.readFileSync(file, 'utf8');
const scriptFiles = fs.readdirSync('.').filter(f => /^script-.*\.js$/.test(f));
const codeFiles = ['index.html', 'app.js', 'games-catalog.js', 'game-kit.js', 'game-art.js', 'game-data.js', 'game-catcher.js', ...scriptFiles]
  .filter(f => fs.existsSync(f));

test.describe('inventario del catálogo', () => {
  test('cada juego tiene ficha completa y coherente', () => {
    expect(games.length).toBeGreaterThanOrEqual(40);
    const ids = new Set();
    const scoreKeys = new Set();
    for (const g of games) {
      expect(ids.has(g.id), `id repetido ${g.id}`).toBe(false);
      ids.add(g.id);
      expect(g.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(g.file, g.id).toBe(`script-${g.id}.js`);
      expect(fs.existsSync(g.file), `${g.file} no existe`).toBe(true);
      expect(g.title?.length, `${g.id} título`).toBeGreaterThan(2);
      expect(g.emoji, `${g.id} emoji`).toBeTruthy();
      expect(g.color, `${g.id} color`).toMatch(/^#[0-9a-f]{6}$/i);
      expect(categories, `${g.id} categoría`).toContain(g.category);
      expect(g.ages[0], `${g.id} edad mínima`).toBeGreaterThanOrEqual(4);
      expect(g.ages[1], `${g.id} edad máxima`).toBeLessThanOrEqual(10);
      expect(g.ages[0], `${g.id} rango de edad`).toBeLessThanOrEqual(g.ages[1]);
      expect(g.tagline?.length, `${g.id} tagline`).toBeGreaterThan(10);
      expect(g.goal?.length, `${g.id} objetivo`).toBeGreaterThan(25);
      expect(g.tip?.length, `${g.id} consejo`).toBeGreaterThan(10);
      expect(g.controls?.length, `${g.id} controles`).toBeGreaterThan(0);
      for (const c of g.controls) { expect(c, g.id).toHaveLength(2); expect(c.every(x => typeof x === 'string' && x.length), g.id).toBe(true); }
      if (g.score === null) {
        // Sin récord solo se admite en partidos entre dos (ping-pong, fútbol).
        expect(g.players, `${g.id} sin récord pero no es de 2 jugadores`).toBe(2);
        continue;
      }
      expect(g.score?.key, `${g.id} clave de récord`).toBeTruthy();
      expect(scoreKeys.has(g.score.key), `clave de récord repetida ${g.score.key}`).toBe(false);
      scoreKeys.add(g.score.key);
      expect(read(g.file), `${g.file} no usa la clave ${g.score.key}`).toContain(g.score.key);
    }
  });

  test('no hay scripts huérfanos ni juegos sin ficha', () => {
    const listed = new Set(games.map(g => g.file));
    expect(scriptFiles.filter(f => !listed.has(f))).toEqual([]);
  });

  test('todas las edades de 4 a 10 y todas las categorías tienen oferta', () => {
    for (let age = 4; age <= 10; age++) {
      expect(games.filter(g => g.ages[0] <= age && age <= g.ages[1]).length, `edad ${age}`).toBeGreaterThanOrEqual(10);
    }
    for (const cat of categories) expect(games.filter(g => g.category === cat).length, cat).toBeGreaterThanOrEqual(5);
    expect(games.filter(g => g.keyboard).length).toBeGreaterThanOrEqual(5);
  });

  test('el código no depende de recursos externos ni usa marcas o contenido no apto', () => {
    const external = /(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:|fetch\(\s*["']https?:|new Image\(\)[^;]*https?:|@import\s+url\(\s*["']?https?:|<iframe/i;
    const banned = /\b(Mario|Nintendo|Pok[eé]mon|Tetris|Minecraft|Fortnite|Angry Birds|Candy Crush|Pac-?Man|Flappy Bird|Arkanoid|UNO)\b|🍺|🍻|🍷|🥃|🍸|🍾|🥂|🍹|🚬|cerveza|\bbeer\b/;
    const visible = games.map(g => [g.title, g.tagline, g.goal, g.tip, ...g.controls.flat()].join(' ')).join('\n');
    expect(visible).not.toMatch(banned);
    for (const f of codeFiles) {
      const src = read(f);
      expect(src, `${f} recurso externo`).not.toMatch(external);
      expect(src, `${f} marca o contenido no apto`).not.toMatch(banned);
      expect(src, `${f} usa alert/prompt/confirm`).not.toMatch(/\b(alert|prompt|confirm)\s*\(/);
      expect(src, `${f} usa eval`).not.toMatch(/\beval\s*\(/);
    }
  });

  test('la fuente local y su licencia están incluidas', () => {
    expect(fs.existsSync('assets/fonts/Fredoka.ttf')).toBe(true);
    expect(fs.existsSync('assets/fonts/OFL-Fredoka.txt')).toBe(true);
    expect(fs.existsSync('.nojekyll')).toBe(true);
  });
});

test.describe('cada juego, como lo usa un niño (subdirectorio /coleccion/ como GitHub Pages)', () => {
  for (const g of games) {
    test(`${g.title} (${g.id})`, async ({ page }, testInfo) => {
      test.setTimeout(45000);
      const errors = collectErrors(page);
      await openMenu(page, '/coleccion/');
      await startFromMenu(page, g.id, { go: false });

      // Instrucciones antes de jugar
      await expect(page.locator('#helpTitle')).toHaveText(g.title);
      await expect(page.locator('#helpGoal')).toHaveText(g.goal);
      await expect(page.locator('#helpControls li')).toHaveCount(g.controls.length);
      await expect(page.locator('#helpTip')).toContainText(g.tip);
      await page.locator('#helpGo').click();
      await expect(page.locator('#helpOverlay')).not.toHaveClass(/open/);

      if (CLASSIC.has(g.id)) {
        await page.waitForTimeout(500);
        expect(await page.evaluate(() => !!(window.GameKit && GameKit.current))).toBe(false);
        await page.locator('#gameCanvas').focus();
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
      } else {
        await expect.poll(() => page.evaluate(() => (window.GameKit && GameKit.current && GameKit.current.state) || 'none'), { timeout: 10000 }).toBe('playing');
      }
      expect(await canvasColors(page), 'el lienzo parece vacío').toBeGreaterThan(12);
      await testInfo.attach(g.id, { body: await page.locator('#gameCanvas').screenshot(), contentType: 'image/png' });

      if (!CLASSIC.has(g.id)) {
        // Pausa y reanudación con Esc
        await page.keyboard.press('Escape');
        await expect.poll(() => page.evaluate(() => GameKit.current.state)).toBe('paused');
        await page.keyboard.press('Escape');
        await expect.poll(() => page.evaluate(() => GameKit.current.state)).toBe('playing');

        // «Cómo se juega» durante la partida pausa y se reanuda desde la ficha
        await page.locator('#helpBtn').click();
        await expect(page.locator('#helpOverlay')).toHaveClass(/open/);
        await expect(page.locator('#helpGo')).toContainText('Seguir');
        expect(await page.evaluate(() => GameKit.current.state)).toBe('paused');
        await page.locator('#helpGo').click();
        await expect.poll(() => page.evaluate(() => GameKit.current.state)).toBe('playing');

        // Reiniciar crea una partida nueva
        await page.evaluate(() => { window.__before = GameKit.current; });
        await page.locator('#restartBtn').click();
        await expect.poll(() => page.evaluate(() => !!GameKit.current && GameKit.current !== window.__before)).toBe(true);
      }

      // Volver al menú no deja nada vivo
      await page.locator('#menuBtn').click();
      await expect(page.locator('#menu')).toBeVisible();
      await page.waitForTimeout(120);
      expect(await page.evaluate(() => (window.GameKit && GameKit.current) || null)).toBeNull();
      expect(await canvasIsBlank(page), 'queda un bucle residual pintando').toBe(true);
      expect(errors).toEqual([]);
    });
  }
});

test('recorrer todo el catálogo dos veces (iniciar, reiniciar, salir) no deja bucles residuales', async ({ page }) => {
  test.setTimeout(240000);
  const errors = collectErrors(page);
  await openMenu(page);
  for (let pass = 0; pass < 2; pass++) {
    for (const { id } of games) {
      await page.evaluate(id => startGame(id), id);
      await page.locator('#helpGo').click();
      await page.waitForTimeout(80);
      await page.evaluate(() => restartGame());
      await page.waitForTimeout(80);
      await page.evaluate(() => goBack());
      await page.waitForTimeout(80);
      expect.soft(await canvasIsBlank(page), `${id}, pasada ${pass}: bucle residual`).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});
