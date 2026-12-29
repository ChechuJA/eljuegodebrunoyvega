import { test, expect } from '@playwright/test';
import { collectErrors, openMenu, startFromMenu } from './helpers.js';

async function touchCard(page, x) {
  const box = await page.locator('#gameCanvas').boundingBox();
  await page.mouse.click(box.x + box.width * x / 800, box.y + box.height * 395 / 500);
}

const adventures = [
  ['recoge-moras', 'MORASVERDES · SALAMANCA', '230', /¡Casi!/],
  ['canaveras', 'CAÑAVERAS · CUENCA', '230', /sin corazones/],
  ['alcala-canas-tapas', 'ALCALÁ DE HENARES · MADRID', '203 208'],
  ['sonseca-camino', 'SONSECA · TOLEDO', '11 452']
];

for (const [id, place, population, result] of adventures) {
  test(`${id}: lectura, pregunta y ${result ? 'resultado' : 'siguiente pista'}`, async ({ page }) => {
    const errors = collectErrors(page);
    await openMenu(page, '/coleccion/');
    await startFromMenu(page, id);
    const canvas = page.locator('#gameCanvas');
    await expect(canvas).toHaveAttribute('aria-label', /¿SABÍAS QUE…\?/, { timeout: 12000 });
    const reading = await canvas.getAttribute('aria-label');
    expect(reading).toContain(`${place}. ${population} HABITANTES EN 2025`);
    const fact = reading.split('¿SABÍAS QUE…? ')[1].split(' ESPACIO')[0];
    expect(fact).toEqual(fact.toUpperCase());
    await page.keyboard.press('Escape');
    await expect(canvas).toHaveAttribute('aria-label', /En pausa/);
    await page.keyboard.press('Escape');
    await expect(canvas).toHaveAttribute('aria-label', reading);
    await touchCard(page, 400);
    await expect(canvas).toHaveAttribute('aria-label', /Jugando/);

    // Acerca la partida a una transición sin tener que esperar un recorrido completo.
    await page.evaluate(id => {
      const s = GameKit.current.s;
      if (id === 'recoge-moras') s.left = 0;
      if (id === 'canaveras') { s.ending = 'lose'; s.endT = 1; s.lives = 0; }
      if (id === 'alcala-canas-tapas') { s.spawned = 3; s.spawnT = 0; }
      if (id === 'sonseca-camino') { s.phase = 'arrive'; s.arriveT = 1.6; s.speed = 0; }
    }, id);
    await expect(canvas).toHaveAttribute('aria-label', /¿VERDADERO O FALSO\?/);
    const question = await canvas.getAttribute('aria-label');
    const truth = question.includes(fact);
    await page.keyboard.press('Space');
    await expect(canvas).toHaveAttribute('aria-label', question);
    if (result) await touchCard(page, truth ? 550 : 250);
    else await page.keyboard.press(truth ? 'v' : 'f');
    await expect(canvas).toHaveAttribute('aria-label', result ? /¡CASI!/ : /¡MUY BIEN!/);
    const feedback = await canvas.getAttribute('aria-label');
    expect(feedback).toContain(truth ? 'ES VERDADERO' : 'ES FALSO');
    expect(feedback).toContain(fact);
    await page.keyboard.press('Space');
    await expect(canvas).toHaveAttribute('aria-label', result || /¿SABÍAS QUE…\?/);
    if (!result) {
      expect(await canvas.getAttribute('aria-label')).not.toContain(fact);
      await page.keyboard.press('Space');
      await expect(canvas).toHaveAttribute('aria-label', /Jugando/);
    }
    expect(errors).toEqual([]);
  });
}
