import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { collectErrors, openMenu, startFromMenu, touchCanvas } from './helpers.js';

test.describe('Controles táctiles', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 892 } });

  async function play(page, id) {
    await openMenu(page);
    await page.locator(`.card[data-id="${id}"]`).tap();
    await page.locator('#helpGo').tap();
    await page.waitForFunction(() => window.GameKit?.current?.state === 'playing');
    return touchCanvas(page);
  }

  for (const id of ['quiz', 'constelaciones']) {
    test(`${id}: Siguiente permite avanzar sin teclado`, async ({ page }) => {
      const touch = await play(page, id);
      const points = id === 'quiz' ? [[250, 275]] : await page.evaluate(() => GameKit.current.s.fig.pts);
      for (const point of points) {
        await touch('touchStart', [point]);
        await touch('touchEnd');
      }
      await page.waitForFunction(() => {
        const s = GameKit.current.s;
        return s.fbAge > 0.35 || (s.phase === 'done' && s.fa - s.doneAt > 1.1);
      });
      await touch('touchStart', [[630, 455]]);
      await touch('touchEnd');
      expect(await page.evaluate(() => GameKit.current.s.idx ?? GameKit.current.s.fi)).toBe(1);
    });
  }

  test('Planeta azul: un toque corto lleva el satélite hasta el lado elegido', async ({ page }) => {
    const touch = await play(page, 'planeta-azul');
    await touch('touchStart', [[550, 276]]);
    await touch('touchEnd');
    await expect.poll(() => page.evaluate(() => GameKit.current.s.sat)).toBeCloseTo(0, 1);
  });

  test('Moto: se puede acelerar y frenar manteniendo el dedo', async ({ page }) => {
    const touch = await play(page, 'moto-desierto');
    await touch('touchStart', [[400, 270]]);
    await expect.poll(() => page.evaluate(() => GameKit.current.s.vx)).toBeGreaterThan(220);
    await touch('touchMove', [[90, 450]]);
    await expect.poll(() => page.evaluate(() => GameKit.current.s.vx)).toBeLessThan(140);
    await touch('touchEnd');
  });
});

test.describe('Menú y juegos clásicos', () => {
  test('la página principal carga sin errores y enseña las categorías', async ({ page }) => {
    const errors = collectErrors(page);
    await openMenu(page);
    await expect(page).toHaveTitle(/El juego de Bruno y Vega/);
    await expect(page.getByRole('heading', { name: '¡Hola! Elige tu juego' })).toBeVisible();
    expect(await page.locator('.category').count()).toBeGreaterThanOrEqual(5);
    expect(await page.locator('.card').count()).toBeGreaterThanOrEqual(40);
    expect(errors).toEqual([]);
  });

  test('la APK se descarga desde Pages antes y después de guardar el nombre', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 892 });
    await page.goto('/coleccion/');
    for (const area of ['#playerOverlay', '#menu']) {
      const link = page.locator(area).getByRole('link', { name: /Descargar APK para Android/ });
      await expect(link).toBeInViewport();
      const pending = page.waitForEvent('download');
      await link.click();
      const download = await pending;
      expect(download.suggestedFilename()).toBe('bruno-y-vega.apk');
      expect(readFileSync(await download.path()).equals(readFileSync('descargas/bruno-y-vega.apk'))).toBe(true);
      if (area === '#playerOverlay') {
        await page.locator('#playerNameInput').fill('Prueba');
        await page.locator('#savePlayerNameBtn').click();
      }
    }
  });

  test('pide el nombre al empezar y lo recuerda', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#playerOverlay')).toHaveClass(/open/);
    await page.locator('#playerNameInput').fill('Lucía');
    await page.locator('#savePlayerNameBtn').click();
    await expect(page.locator('#playerOverlay')).not.toHaveClass(/open/);
    await expect(page.locator('#currentPlayerName')).toHaveText('Lucía');
    await page.reload();
    await expect(page.locator('#currentPlayerName')).toHaveText('Lucía');
  });

  test('el filtro de edad reduce y restaura la lista', async ({ page }) => {
    await openMenu(page);
    const total = await page.locator('.card').count();
    await page.locator('[data-age="4-6"]').click();
    const small = await page.locator('.card').count();
    expect(small).toBeGreaterThan(10);
    expect(small).toBeLessThan(total);
    await expect(page.locator('[data-age="4-6"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-age="7-10"]').click();
    expect(await page.locator('.card').count()).toBeGreaterThan(10);
    await page.locator('[data-age="all"]').click();
    expect(await page.locator('.card').count()).toBe(total);
  });

  test('un enlace directo #juego=id abre las instrucciones de ese juego', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('playerName', 'Jugador de prueba'));
    await page.goto('/#juego=memoria');
    await expect(page.locator('#helpOverlay')).toHaveClass(/open/);
    await expect(page.locator('#helpTitle')).not.toBeEmpty();
  });

  test('las instrucciones aparecen antes de jugar y Esc vuelve al menú', async ({ page }) => {
    await openMenu(page);
    await startFromMenu(page, '4enraya', { go: false });
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#helpGoal')).not.toBeEmpty();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('#gameArea')).toBeHidden();
  });

  test('volver al menú funciona', async ({ page }) => {
    await openMenu(page);
    await startFromMenu(page, '4enraya');
    await page.locator('#menuBtn').click();
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('#gameArea')).toBeHidden();
  });

  test('la sección de acción por el clima existe y todos sus juegos se cargan', async ({ page }) => {
    const errors = collectErrors(page);
    await openMenu(page);
    await expect(page.getByRole('heading', { name: /Acción por el Clima/ })).toBeVisible();
    for (const id of ['salva-costa', 'bosque-verde', 'aire-limpio', 'energia-sabia', 'planeta-azul', 'recicla']) {
      await startFromMenu(page, id);
      await page.locator('#menuBtn').click();
      await expect(page.locator('#menu')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('ping pong elige personajes y arranca sin cuadros de diálogo', async ({ page }) => {
    await openMenu(page);
    const prompts = [];
    page.on('dialog', async dialog => { prompts.push(dialog.message()); await dialog.dismiss(); });

    await startFromMenu(page, 'ping-pong');
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toHaveAttribute('aria-label', /Selección de personajes.*Mateo.*Ali/);
    await canvas.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await expect(canvas).toHaveAttribute('aria-label', /Partido en curso.*CPU contra CPU.*Mateo contra Pablo/);
    expect(prompts).toEqual([]);
    await expect(page.locator('#menu')).toBeHidden();
  });

  test('el fútbol multijugador carga y empieza', async ({ page }) => {
    const errors = collectErrors(page);
    await openMenu(page);
    await startFromMenu(page, 'futbol');
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toHaveAttribute('aria-label', /Fútbol 7.*Almudena, de negro/);
    const roster = await canvas.getAttribute('aria-label');
    const captains = [...roster.matchAll(/([A-Za-z]+) \(Portero y capitán\)/g)].map(([, name]) => name).sort();
    expect(captains).toEqual(['Julia', 'Mateo']);
    await expect(canvas).toHaveAttribute('aria-label', /elige jugar dos personas o CPU 1 contra CPU 2/);
    await canvas.focus();
    await page.keyboard.press('Space');
    await expect(canvas).toHaveAttribute('aria-label', /Partido de fútbol 7 en curso/);
    await expect(canvas).toHaveAttribute('aria-label', /máximo 3 minutos o 5 goles/);
    await page.waitForTimeout(100);
    expect(errors).toEqual([]);
  });

  test('el fútbol en modo CPU arranca un partido automático', async ({ page }) => {
    const errors = collectErrors(page);
    await openMenu(page);
    await startFromMenu(page, 'futbol');
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toHaveAttribute('aria-label', /elige jugar dos personas o CPU 1 contra CPU 2/);
    await canvas.focus();
    await page.keyboard.press('2');
    await expect(canvas).toHaveAttribute('aria-label', /CPU 1 contra CPU 2/);
    await expect(canvas).toHaveAttribute('aria-label', /5 minutos, máximo 4 goles;.*tanda de penaltis/);
    await page.waitForTimeout(100);
    expect(errors).toEqual([]);
  });

  test('el marcador global abre y cierra', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('button', { name: /Marcadores/ }).click();
    await expect(page.locator('#globalScoresOverlay')).toHaveClass(/open/);
    await expect(page.locator('#globalScoresContent .score').first()).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar' }).click();
    await expect(page.locator('#globalScoresOverlay')).not.toHaveClass(/open/);
  });
});
