import { expect, type Page, test } from '@playwright/test';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
async function hear(page: Page) {
  const ready = page.getByRole('button', { name: 'Preparar la taza' });
  while (!(await ready.isVisible())) await press(page, 'Seguir');
  await ready.click();
}

test('una taza perfecta, del mapa al cliente contento @movil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Zonas' }).getByRole('button', { name: 'Cafetería' }).click();
  await press(page, /^La tostadora/);
  await expect(page).toHaveURL(/#\/cafeteria\/tostadora$/);
  await expect(page.locator('.speech')).toContainText('dos minutos');
  await hear(page);
  await expect(page.getByRole('button', { name: 'Servir' })).toBeDisabled();
  // Primero, una que no soporta; después, la suya.
  await press(page, /^Té/);
  await press(page, /^Chispa/);
  await press(page, 'Servir');
  await expect(page.getByRole('heading', { name: 'Taza fatal' })).toBeVisible();
  await press(page, 'Probar otra mezcla');
  await press(page, /^Cacao/);
  await press(page, /^Miel de domingo/);
  await press(page, /^Recuerdo/);
  await press(page, 'Servir');
  await expect(page.getByRole('heading', { name: 'Taza perfecta' })).toBeVisible();
  // Se guarda y Atrás vuelve a los clientes.
  await page.goBack();
  await expect(page.getByRole('button', { name: /^La tostadora/ })).toContainText('Se fue feliz');
  await page.reload();
  await expect(page.getByRole('button', { name: /^La tostadora/ })).toContainText('Se fue feliz');
  await press(page, 'Recetario');
  await expect(page.getByRole('dialog', { name: 'Recetario' })).toContainText('Cacao con miel de domingo y recuerdo');
});

test('se atiende con el teclado y el foco no se pierde', async ({ page }) => {
  await page.goto('/#/cafeteria/luna');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('button', { name: 'Seguir' }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /^Café/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /^Melodía/ }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dibujar en la espuma' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Echar leche' })).toBeFocused();
  await page.getByRole('button', { name: 'Corazón' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Servir' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.speech')).toContainText('¡Y con dibujo!');
  await expect(page.getByRole('button', { name: 'Probar otra mezcla' })).toBeFocused();
});

test('se dibuja arrastrando sobre la taza', async ({ page }) => {
  await page.goto('/#/cafeteria/luna');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await hear(page);
  await press(page, /^Té/);
  await press(page, /^Melodía/);
  await press(page, 'Dibujar en la espuma');
  await page.waitForTimeout(1500);
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2 - 30, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width / 2 + 30, height * 0.42, { steps: 6 });
  await page.mouse.up();
  await press(page, 'Servir');
  await expect(page.locator('.speech')).toContainText('¡Y con dibujo!');
});

test('la lupa pide el currículum, que se imprime en una hoja', async ({ page }) => {
  await page.goto('/#/cafeteria/lupa');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await press(page, 'Seguir');
  await press(page, 'Enseñarle el currículum');
  await expect(page).toHaveURL(/#\/cafeteria\/curriculum$/);
  const sheet = page.getByRole('dialog', { name: 'Carlos Jiménez Lucas' });
  await expect(sheet.getByRole('link', { name: '@Cancxuflas' })).toBeVisible();
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/cafeteria$/);
  await expect(page.getByRole('button', { name: /^La lupa/ })).toBeVisible();
});

test('sin WebGL se atiende y se dibuja igual', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto('/#/cafeteria/no-existe');
  await expect(page).toHaveURL(/#\/cafeteria$/);
  await expect(page.getByText('no puede mostrar la barra en 3D')).toBeVisible();
  await press(page, /^El lunes/);
  await hear(page);
  await press(page, /^Café/);
  await press(page, /^Risa floja/);
  await press(page, 'Dibujar en la espuma');
  await page.getByRole('img', { name: 'Taza vista desde arriba' }).click();
  await press(page, 'Servir');
  await expect(page.locator('.speech')).toContainText('¡Y con dibujo!');
});
