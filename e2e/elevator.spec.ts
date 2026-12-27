import { expect, type Page, test } from '@playwright/test';

const floorTitle = (page: Page, number: number) => page.getByRole('heading', { name: `Planta ${number}`, level: 1 });

test('del mapa al ascensor, a una planta y vuelta @movil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Zonas' }).getByRole('button', { name: 'Ascensor infinito' }).click();
  const input = page.getByRole('textbox', { name: 'Planta' });
  await input.fill('2');
  await input.press('Enter');
  await expect(floorTitle(page, 2)).toBeVisible({ timeout: 25_000 });
  await expect(page).toHaveURL(/#\/ascensor\/2$/);
  const people = page.getByRole('group', { name: 'Habitantes' }).getByRole('button');
  await expect(people).toHaveCount(5);
  // Cada saludo, una frase distinta.
  await people.first().click();
  const speech = page.locator('.tag.says');
  const first = await speech.textContent();
  await people.first().click();
  await expect(speech).not.toHaveText(first!);
  await page.getByRole('button', { name: 'Al azar' }).click();
  await expect(page).not.toHaveURL(/#\/ascensor\/2$/);
  // Atrás no repasa todas las plantas.
  await page.goBack();
  await expect(page.getByRole('navigation', { name: 'Zonas' })).toBeVisible();
});

test('el enlace de una planta lleva a ella y queda en el cuaderno', async ({ page }) => {
  await page.goto('/#/ascensor/404');
  await expect(floorTitle(page, 404)).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('.news')).toContainText('No encontrada');
  await page.getByRole('button', { name: 'Cuaderno' }).click();
  const notebook = page.getByRole('dialog', { name: 'Cuaderno de viaje' });
  await expect(notebook).toContainText('1 planta visitada');
  await page.keyboard.press('Escape');
  await expect(notebook).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cuaderno' })).toBeFocused();
  await page.goto('/#/ascensor/12345');
  await expect(page).toHaveURL(/#\/ascensor$/);
  await page.getByRole('button', { name: 'Volver al mapa' }).click();
  await expect(page.getByRole('navigation', { name: 'Zonas' })).toBeVisible();
});

test('se saluda pulsando a un habitante en la escena', async ({ page }) => {
  await page.goto('/#/ascensor/404');
  await expect(floorTitle(page, 404)).toBeVisible({ timeout: 25_000 });
  await page.waitForTimeout(1200);
  await page.locator('canvas').first().click({ position: { x: 640, y: 390 } });
  await expect(page.locator('.tag.says')).toContainText('Pulpo desconocido');
});

test('sin WebGL se visitan las plantas leyendo', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto('/#/ascensor/2');
  await expect(floorTitle(page, 2)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Aldea Urkgha');
  await page.getByRole('button', { name: /^Saludar a/ }).first().click();
  await expect(page.getByText('Sopa de piedra.')).toBeVisible();
});
