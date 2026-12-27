import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAchievements } from '../src/achievements/store';
import { CV } from '../src/config/cv';
import { addExtra, again, canServe, decorate, effectsOf, empty, gradeOf, hintOf, listen, nameOf, openOrder, type Order, pourBase, serve } from '../src/zones/cafe/brew';
import { Artist, PATTERNS, type PatternId } from '../src/zones/cafe/art';
import { DOTS, Foam } from '../src/zones/cafe/foam';
import { BASES, CUSTOMERS, EFFECT_IDS, EXTRAS, findCustomer, ROOM } from '../src/zones/cafe/menu';
import { CAFE_KEY, loadRecords, recordDrink, useRecords } from '../src/zones/cafe/records';

const ready = (id: string) => {
  let order = openOrder(findCustomer(id)!);
  while (order.phase === 'order') order = listen(order);
  return order;
};
const mix = (order: Order, base: Order['base'], ...extras: Order['extras']) => extras.reduce(addExtra, pourBase(order, base!));

describe('Carta', () => {
  it('cada efecto sale de un ingrediente y cada cliente se puede contentar', () => {
    expect(EXTRAS.map(({ effect }) => effect).sort()).toEqual([...EFFECT_IDS].sort());
    expect(new Set(CUSTOMERS.map(({ id }) => id)).size).toBe(CUSTOMERS.length);
    for (const { id, base, wants, hates, order } of CUSTOMERS) {
      expect(id).toMatch(/^[a-z]+$/);
      expect(wants).not.toContain(hates);
      expect(gradeOf(mix(ready(id), base, ...wants)), id).toBe('perfecta');
      expect(gradeOf(mix(ready(id), base, ...wants, hates)), id).toBe('fatal');
      for (const { text } of order) expect(text.length, text).toBeLessThanOrEqual(110);
    }
    // Entre todos usan las cuatro bases.
    expect(new Set(CUSTOMERS.map(({ base }) => base)).size).toBe(BASES.length);
  });
});

describe('Pedido', () => {
  it('no admite nada sin base, ni repetido, ni de más', () => {
    const order = ready('lunes');
    expect(addExtra(order, 'risa')).toBe(order);
    expect(canServe(pourBase(order, 'cafe'))).toBe(false);
    const full = mix(order, 'cafe', 'risa', 'risa', 'menta', 'miel', 'luna');
    expect(full.extras).toEqual(['risa', 'menta', 'miel']);
    expect(full.extras).toHaveLength(ROOM);
    expect(pourBase(full, 'te').extras).toEqual([]);
    expect(empty(full)).toMatchObject({ base: null, extras: [] });
  });

  it('puntúa según lo acertado y elige lo que se nota', () => {
    const order = ready('lunes');
    expect(gradeOf(mix(order, 'te', 'risa', 'confeti'))).toBe('rica');
    expect(gradeOf(mix(order, 'cafe', 'confeti', 'luna'))).toBe('rica');
    expect(gradeOf(mix(order, 'cafe', 'luna'))).toBe('rara');
    expect(effectsOf(mix(order, 'cafe', 'risa', 'niebla'))).toEqual(['flota']);
    expect(effectsOf(mix(order, 'cafe', 'confeti', 'niebla', 'risa'))).toEqual(['rie', 'confeti']);
    expect(effectsOf(mix(order, 'cafe', 'siesta', 'niebla'))).toEqual(['duerme']);
    expect(hintOf(mix(order, 'te', 'risa'))).toBe('Prefería otra bebida y ha notado esto: risa floja. Falta algo.');
    expect(nameOf(mix(order, 'cafe', 'risa', 'niebla'))).toBe('Café con risa floja y niebla');
    expect(nameOf(mix(order, 'te', 'risa', 'niebla', 'miel'))).toBe('Té con risa floja, niebla y miel de domingo');
  });

  it('se sirve con dibujo o sin él, y se puede repetir', () => {
    const cup = mix(ready('luna'), 'te', 'menta');
    expect(serve(cup).phase).toBe('served');
    expect(serve(decorate(cup)).phase).toBe('served');
    expect(again(serve(cup))).toMatchObject({ phase: 'brew', base: null, extras: [] });
    expect(serve(ready('luna')).phase).toBe('brew');
  });
});

describe('Espuma', () => {
  const total = (foam: Foam) => foam.milk.reduce((sum, value) => sum + value, 0) / DOTS ** 2;

  it('verter leche ocupa justo lo que se echa y aparta lo que había', () => {
    const foam = new Foam();
    foam.drop(0.5, 0.5, 0.15, 1);
    expect(total(foam)).toBeCloseTo(Math.PI * 0.15 ** 2, 2);
    foam.drop(0.5, 0.5, 0.1, 0);
    // La leche sigue siendo la misma, ahora en forma de anillo.
    expect(total(foam)).toBeCloseTo(Math.PI * 0.15 ** 2, 2);
    expect(foam.milk[(DOTS / 2) * DOTS + DOTS / 2]).toBe(0);
  });

  it('el palillo arrastra el líquido, que acaba parándose sin estropearse', () => {
    const foam = new Foam();
    foam.drop(0.5, 0.5, 0.15, 1);
    const before = foam.milk.slice();
    for (let i = 0; i < 20; i++) {
      foam.drag(0.4 + i * 0.02, 0.5, 0.02, 0, 1 / 60);
      foam.step(1 / 60);
    }
    expect(foam.milk).not.toEqual(before);
    let steps = 0;
    while (!foam.calm && steps++ < 600) foam.step(1 / 60);
    expect(foam.calm).toBe(true);
    expect(foam.milk.every((value) => value >= 0 && value <= 1)).toBe(true);
    expect(Math.abs(total(foam) - Math.PI * 0.15 ** 2)).toBeLessThan(0.02);
  });

  it('todos los dibujos terminan y dejan leche y café a la vista', () => {
    for (const id of Object.keys(PATTERNS) as PatternId[]) {
      const [foam, artist] = [new Foam(), new Artist()];
      artist.start(id);
      let steps = 0;
      while (artist.busy && steps++ < 900) {
        artist.step(foam, 1 / 60);
        foam.step(1 / 60);
      }
      expect(artist.busy, id).toBe(false);
      expect(total(foam), id).toBeGreaterThan(0.06);
      expect(total(foam), id).toBeLessThan(0.6);
    }
  });
});

describe('Recetario', () => {
  const saved = new Map<string, string>();
  beforeEach(() => {
    saved.clear();
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) });
    useRecords.setState(loadRecords());
    useAchievements.setState({ unlocked: [], news: [] });
  });

  it('guarda clientes contentos y efectos, y da sus logros', () => {
    recordDrink(mix(ready('lunes'), 'cafe', 'luna'));
    expect(loadRecords()).toEqual({ happy: [], upset: [], effects: ['brilla'] });
    expect(useAchievements.getState().unlocked).toEqual(['barista']);
    for (const { id, base, wants } of CUSTOMERS) recordDrink(mix(ready(id), base, ...wants));
    expect(useAchievements.getState().unlocked).toContain('parroquia');
    expect(loadRecords().effects).toHaveLength(EFFECT_IDS.length);
    expect(useAchievements.getState().unlocked).not.toContain('desastre');
    for (const { id, hates } of CUSTOMERS) recordDrink(mix(ready(id), 'te', hates));
    expect(useAchievements.getState().unlocked).toContain('desastre');
  });

  it('unos datos estropeados no rompen nada', () => {
    saved.set(CAFE_KEY, JSON.stringify({ happy: ['nadie', 'luna'], effects: 7 }));
    expect(loadRecords()).toEqual({ happy: ['luna'], upset: [], effects: [] });
  });
});

describe('Currículum', () => {
  it('no enseña el teléfono ni la otra cuenta de GitHub', () => {
    const text = JSON.stringify(CV);
    expect(text).not.toMatch(/\d{3}[ .-]?\d{3}[ .-]?\d{3}/);
    expect(text).not.toContain('CarlosJimenez24');
  });
});
