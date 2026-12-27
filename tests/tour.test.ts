import { describe, expect, it } from 'vitest';
import { STEPS } from '../src/tour/steps';
import { PROGRAMS } from '../src/zones/bedroom/computer/registry';
import { openZone } from '../src/zones/registry';

describe('Visita guiada', () => {
  it('todas las paradas llevan a sitios que existen', () => {
    for (const { title, path } of STEPS) {
      const [zone, place, program] = path;
      if (zone) expect(openZone(zone), title).not.toBeNull();
      if (place) expect([zone, place], title).toEqual(['habitacion', 'ordenador']);
      if (program) expect(PROGRAMS.map(({ id }) => id), title).toContain(program);
    }
  });

  it('cabe en un minuto contando los viajes, y da tiempo a leer cada texto', () => {
    const journeys = STEPS.filter(({ path }, i) => i > 0 && path[0] !== STEPS[i - 1]!.path[0]).length;
    const total = STEPS.reduce((sum, { seconds = 0 }) => sum + seconds, 0);
    expect(total + journeys * 3).toBeLessThanOrEqual(62);
    for (const { title, text, seconds } of STEPS) {
      // Se lee a unas cuatro palabras por segundo.
      if (seconds) expect(`${title} ${text}`.split(' ').length / 4.4, title).toBeLessThan(seconds);
    }
  });

  it('acaba en el contacto y espera ahí', () => {
    expect(STEPS.at(-1)!.path.at(-1)).toBe('contacto');
    expect(STEPS.filter(({ seconds }) => seconds === undefined)).toHaveLength(1);
  });
});
