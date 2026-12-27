import { expect, type Page, test } from '@playwright/test';

const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
/** Escucha hasta que ya no queda nada que decir. */
async function listen(page: Page) {
  const next = page.getByRole('button', { name: 'Seguir', exact: true });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
}

test('un juicio completo, del mapa a la sentencia justa @movil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Zonas' }).getByRole('button', { name: 'Juzgado absurdo' }).click();
  await press(page, /^La tostadora contra el pan/);
  await expect(page).toHaveURL(/#\/juzgado\/tostadora$/);
  await expect(page.locator('.speech')).toContainText('El secretario');
  await listen(page);
  // Sin saber la verdad, la sentencia justa no se puede dictar.
  await press(page, 'Dictar sentencia');
  await expect(page.getByRole('button', { name: /^Sentencia por descubrir/ })).toBeDisabled();
  await press(page, 'Seguir investigando');
  await press(page, /^La tostadora/);
  await expect(page.getByRole('button', { name: /^Lea la página 3/ })).toHaveCount(0);
  await press(page, 'Preguntar a otro');
  await press(page, /^Manual de instrucciones/);
  await expect(page.locator('.speech')).toContainText('el muelle expulsará el pan');
  await listen(page);
  await press(page, /^La tostadora/);
  await press(page, /^Lea la página 3/);
  await listen(page);
  await press(page, 'Preguntar a otro');
  await press(page, 'Dictar sentencia');
  await press(page, /^Nadie huye/);
  await listen(page);
  await expect(page.getByRole('heading', { name: 'El pan aterriza en blando por primera vez' })).toBeVisible();
  await expect(page.getByText('Sentencia justa.')).toBeVisible();
  // Se guarda y Atrás vuelve a los casos.
  await page.goBack();
  await expect(page.getByRole('button', { name: /^La tostadora contra el pan/ })).toContainText('1 de 4 sentencias');
  await page.reload();
  await expect(page.getByText('1 de 24 sentencias dictadas')).toBeVisible();
});

test('se juega con el teclado y hay que poner orden', async ({ page }) => {
  await page.goto('/#/juzgado/calcetin');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await page.getByRole('button', { name: 'Seguir', exact: true }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
  // El foco pasa solo al siguiente paso.
  await expect(page.getByRole('button', { name: /^El calcetín izquierdo/ })).toBeFocused();
  for (const [who, questions] of [['La pinza', [/^¿Vio usted/, /^¿Por qué no lo contó/]], ['El detergente', [/^¿Había tensión/, /^¿Se fía/]]] as const) {
    await press(page, new RegExp(`^${who}`));
    for (const question of questions) {
      await press(page, question);
      await listen(page);
    }
    if (who === 'La pinza') await press(page, 'Preguntar a otro');
  }
  const order = page.getByRole('button', { name: '¡Orden en la sala!' });
  await expect(order).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(order).toBeHidden();
});

test('se interroga pulsando a alguien en la escena', async ({ page }) => {
  await page.goto('/#/juzgado/tostadora');
  await expect(page.locator('.veil.on')).toHaveCount(0);
  await listen(page);
  await page.waitForTimeout(1500);
  await page.locator('canvas').first().click({ position: { x: 935, y: 330 } });
  await expect(page.getByRole('group', { name: 'Preguntas: El pan' })).toBeVisible();
});

test('un caso que no existe lleva a la lista', async ({ page }) => {
  await page.goto('/#/juzgado/no-existe');
  await expect(page.getByRole('button', { name: /^La luna contra el queso/ })).toBeVisible();
  await expect(page).toHaveURL(/#\/juzgado$/);
});

test('sin WebGL el juicio se celebra igual', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...rest]);
    } as typeof original;
  });
  await page.goto('/#/juzgado/luna');
  await expect(page.getByText('el juicio se celebra igual')).toBeVisible();
  await listen(page);
  await press(page, 'Dictar sentencia');
  await press(page, /^Custodia compartida/);
  await listen(page);
  await expect(page.getByText('Sentencia curiosa.')).toBeVisible();
});
