import { expect, type Page, test } from '@playwright/test';

const card = (page: Page) => page.getByRole('region', { name: 'Visita guiada' });
const next = (page: Page) => card(page).getByRole('button', { name: 'Siguiente' });
const stop = (page: Page, title: string) => expect(card(page).getByRole('heading', { name: title })).toBeVisible();

test('la visita recorre la web y acaba en un contacto que se puede pulsar @movil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('button', { name: 'Visita guiada' }).click();
  await stop(page, 'Bienvenido a Siete Vidas');
  await next(page).click();
  await stop(page, 'Extra Life, la sala recreativa');
  await expect(page).toHaveURL(/#\/extra-life$/);
  await next(page).click();
  await next(page).click();
  await expect(page).toHaveURL(/#\/ascensor\/2$/);
  // Al abrirse las puertas, saludan sin que nadie los pulse.
  await expect(page.locator('.tag.says')).toBeVisible({ timeout: 25_000 });
  await next(page).click();
  await expect(page).toHaveURL(/#\/juzgado\/tostadora$/);
  await expect(page.locator('.tag.says')).toContainText('El secretario');
  await next(page).click();
  await expect(page).toHaveURL(/#\/cafeteria\/nube$/);
  // El pedido se prepara y se sirve solo.
  await expect(page.locator('.tag.says')).toContainText('La nube');
  await next(page).click();
  await expect(page).toHaveURL(/#\/habitacion$/);
  await next(page).click();
  await expect(page.getByRole('dialog', { name: 'Proyectos' })).toBeVisible();
  await next(page).click();
  const link = page.getByRole('dialog', { name: 'Contacto' }).getByRole('link', { name: /LinkedIn/ });
  await link.click({ trial: true });
  await card(page).getByRole('button', { name: 'Terminar' }).click();
  await expect(card(page)).toHaveCount(0);
  await expect(link).toBeVisible();
});

test('el enlace directo la empieza; Esc la deja y los mandos vuelven', async ({ page }) => {
  await page.goto('/#/visita');
  await stop(page, 'Bienvenido a Siete Vidas');
  await expect(card(page)).toBeFocused();
  // Con menos movimiento no avanza sola.
  await expect(card(page).getByRole('button', { name: 'Seguir' })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#\/extra-life$/);
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Juegos' }).getByRole('button', { name: 'Culebrón' }).click();
  await expect(page).toHaveURL(/#\/extra-life\/serpent$/);
});

test('Atrás abandona la visita y vuelve al mapa', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visita guiada' }).click();
  await next(page).click();
  await expect(page).toHaveURL(/#\/extra-life$/);
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.goBack();
  await expect(card(page)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Zonas' })).toBeVisible();
});

test('pasar deprisa las paradas no la deja atascada', async ({ page }) => {
  await page.goto('/#/visita');
  for (let i = 0; i < 8; i++) await next(page).click();
  await expect(page.getByRole('dialog', { name: 'Contacto' })).toBeVisible();
  for (let i = 0; i < 8; i++) await card(page).getByRole('button', { name: 'Anterior' }).click();
  await stop(page, 'Bienvenido a Siete Vidas');
  await expect(page).toHaveURL(/#\/$/);
});

test('avanza sola, y en pausa espera', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/visita');
  await card(page).getByRole('button', { name: 'Pausar' }).click();
  await page.waitForTimeout(9000);
  await stop(page, 'Bienvenido a Siete Vidas');
  await card(page).getByRole('button', { name: 'Seguir' }).click();
  await expect(card(page).getByRole('heading')).toHaveText('Extra Life, la sala recreativa', { timeout: 15_000 });
  await expect(page).toHaveURL(/#\/extra-life$/);
});
