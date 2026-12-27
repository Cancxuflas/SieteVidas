import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TRAVELER_FLOORS } from '../src/achievements/list';
import { useAchievements } from '../src/achievements/store';
import { floorAt, LAST_FLOOR, parseFloor, PLACES, QUIRK_IDS, randomFloor } from '../src/zones/elevator/floors';
import { loadNotebook, NOTEBOOK_KEY, useNotebook, writeDown } from '../src/zones/elevator/notebook';
import { Ride } from '../src/zones/elevator/ride';

const every = Array.from({ length: LAST_FLOOR + 1 }, (_, n) => floorAt(n));

describe('Plantas del ascensor', () => {
  it('el mismo número da siempre el mismo mundo', () => {
    for (const n of [0, 7, 404, 8412, LAST_FLOOR]) expect(floorAt(n)).toEqual(floorAt(n));
  });

  // Los enlaces compartidos dependen de esto: si falla, cambiarían de mundo.
  it('las plantas ya compartidas no cambian', () => {
    expect([2, 31, 47].map((n) => [floorAt(n).place, floorAt(n).quirk])).toEqual([['orcos', null], ['orcos', 'techo'], ['orcos', 'gigantes']]);
    expect(floorAt(5).title).toBe('Gestoría Bruton');
  });

  it('todos los lugares, horas y rarezas aparecen a menudo', () => {
    for (const [id, { moods }] of Object.entries(PLACES)) {
      const here = every.filter(({ place }) => place === id);
      expect(here.length).toBeGreaterThan(2500);
      for (const mood of moods) expect(here.filter((floor) => floor.mood === mood).length).toBeGreaterThan(600);
      for (const quirk of QUIRK_IDS) expect(here.filter((floor) => floor.quirk === quirk).length, `${id} ${quirk}`).toBeGreaterThan(80);
    }
  });

  it('cada habitante tiene oficio propio, nombre y algo que decir', () => {
    for (const { people, quirk } of every) {
      expect(new Set(people.map(({ id }) => id)).size).toBe(people.length);
      expect(new Set(people.map(({ name }) => name)).size).toBe(quirk === 'gemelos' ? 1 : people.length);
      for (const { lines } of people) expect(lines.length).toBeGreaterThan(1);
    }
  });

  it('solo se aceptan plantas que existen', () => {
    expect(parseFloor('0')).toBe(0);
    expect(parseFloor('9999')).toBe(9999);
    for (const wrong of [undefined, '', '10000', '-1', '1.5', 'abc', '1e3']) expect(parseFloor(wrong)).toBeNull();
  });

  it('al azar siempre lleva a otro tipo de mundo', () => {
    let from = 0;
    for (let i = 0; i < 60; i++) {
      const next = randomFloor(from);
      expect(floorAt(next).place).not.toBe(floorAt(from).place);
      from = next;
    }
    expect(randomFloor(0, () => 0)).toBe(1);
  });
});

describe('Trayecto', () => {
  const run = (ride: Ride, seconds: number, target: number | null) => {
    const phases = new Set<string>();
    for (let t = 0; t < seconds; t += 1 / 60) {
      const before = ride.shown;
      ride.step(1 / 60, target);
      phases.add(ride.phase);
      // Nunca se ve cambiar el mundo.
      if (ride.shown !== before) expect(ride.door).toBe(0);
      expect(ride.door).toBeGreaterThanOrEqual(0);
      expect(ride.door).toBeLessThanOrEqual(1);
    }
    return [...phases];
  };

  it('sin planta elegida, las puertas no se abren', () => {
    const ride = new Ride();
    expect(run(ride, 3, null)).toEqual(['closed']);
  });

  it('sube, abre, y para ir a otra vuelve a cerrar', () => {
    const ride = new Ride();
    expect(run(ride, 6, 8412)).toEqual(['moving', 'opening', 'open']);
    expect([ride.shown, ride.needle, ride.door]).toEqual([8412, 8412, 1]);
    expect(run(ride, 7, 3)).toEqual(['closing', 'moving', 'opening', 'open']);
    expect(ride.shown).toBe(3);
  });

  it('cambiar de idea a medio camino lleva a la última planta pedida', () => {
    const ride = new Ride();
    run(ride, 1, 10);
    run(ride, 0.5, 20);
    run(ride, 6, 30);
    expect([ride.phase, ride.shown]).toEqual(['open', 30]);
  });

  it('no llega hasta que el mundo está preparado', () => {
    const ride = new Ride();
    for (let i = 0; i < 600; i++) ride.step(1 / 60, 10, false);
    expect([ride.phase, ride.shown, ride.door]).toEqual(['moving', null, 0]);
    run(ride, 5, 10);
    expect(ride.phase).toBe('open');
  });

  it('si se cancela, se queda cerrado', () => {
    const ride = new Ride();
    run(ride, 1, 10);
    run(ride, 2, null);
    expect([ride.phase, ride.shown]).toEqual(['closed', null]);
    run(ride, 6, 10);
    run(ride, 2, null);
    expect([ride.phase, ride.shown]).toEqual(['closed', null]);
  });
});

describe('Cuaderno', () => {
  const saved = new Map<string, string>();
  beforeEach(() => {
    saved.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => void saved.set(key, value),
    });
    useNotebook.setState(loadNotebook());
    useAchievements.setState({ unlocked: [], news: [] });
  });

  it('apunta las plantas de más nueva a más antigua y no repite', () => {
    for (const n of [5, 31, 5]) writeDown(n);
    expect(loadNotebook()).toEqual({ floors: [5, 31], quirks: ['techo'], count: 2 });
  });

  it('viajar, la 404 y las seis rarezas dan logro', () => {
    writeDown(404);
    expect(useAchievements.getState().unlocked).toEqual(['perdido']);
    for (let n = 0; n < TRAVELER_FLOORS; n++) writeDown(n);
    expect(useAchievements.getState().unlocked).toContain('viajero');
    for (const quirk of QUIRK_IDS) writeDown(every.find((floor) => floor.quirk === quirk)!.number);
    expect(useAchievements.getState().unlocked).toContain('rarezas');
  });

  it('unos datos estropeados no rompen nada', () => {
    saved.set(NOTEBOOK_KEY, JSON.stringify({ floors: [3, 'x', -1, 1e9, 3], quirks: ['nada', 'fiesta'], count: 'mil' }));
    expect(loadNotebook()).toEqual({ floors: [3], quirks: ['fiesta'], count: 1 });
  });
});
