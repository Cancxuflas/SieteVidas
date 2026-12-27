import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAchievements } from '../src/achievements/store';
import { CASES, CAST, findCase, type Case } from '../src/zones/court/cases';
import { COURT_KEY, loadRecords, recordEnding, useRecords } from '../src/zones/court/records';
import { advance, ask, canRule, examine, hasNews, line, openTrial, PATIENCE, reconsider, rule, strike, topicsOf, type Trial } from '../src/zones/court/trial';

const listen = (trial: Trial) => {
  while (trial.phase === 'talk') trial = advance(trial);
  return trial;
};
const truthOf = (file: Case) => Object.entries(file.topics).flatMap(([who, topics]) => topics.map((topic) => ({ who: who as keyof typeof CAST, topic }))).filter(({ topic }) => topic.truth);

describe('Casos', () => {
  it('cada uno está completo y tiene una sola verdad, ligada a una prueba suya', () => {
    expect(new Set(CASES.map(({ id }) => id)).size).toBe(CASES.length);
    for (const file of CASES) {
      expect(file.id).toMatch(/^[a-z]+$/);
      expect(new Set(file.people).size).toBe(4);
      expect(Object.keys(file.topics).sort()).toEqual([...file.people].sort());
      for (const who of file.people) expect(file.topics[who]!.filter(({ needs }) => !needs).length, `${file.id} ${who}`).toBeGreaterThanOrEqual(2);
      const truths = truthOf(file);
      expect(truths, file.id).toHaveLength(1);
      expect(file.items.map(({ id }) => id)).toContain(truths[0]!.topic.needs);
      expect(file.verdicts.map(({ grade }) => grade).sort()).toEqual(['curiosa', 'curiosa', 'injusta', 'justa']);
      expect(new Set(file.verdicts.map(({ id }) => id)).size).toBe(4);
    }
  });

  it('solo hablan los del caso y el secretario, y las frases caben en el cuadro', () => {
    for (const file of CASES) {
      const lines = [...file.opening, ...Object.values(file.topics).flatMap((topics) => topics.flatMap(({ answer }) => answer)), ...file.verdicts.flatMap(({ after }) => after)];
      for (const { who, text } of lines) {
        expect([...file.people, 'secretario']).toContain(who);
        expect(text.length, text).toBeLessThanOrEqual(130);
      }
    }
  });
});

describe('Juicio', () => {
  it('se puede llegar a la sentencia justa en todos los casos', () => {
    for (const file of CASES) {
      const fair = file.verdicts.find(({ grade }) => grade === 'justa')!;
      const [{ who, topic }] = truthOf(file) as [ReturnType<typeof truthOf>[number]];
      let trial = listen(openTrial(file));
      expect(canRule(trial, fair)).toBe(false);
      expect(rule(trial, fair.id)).toBe(trial);
      // Sin la prueba, la pregunta clave ni aparece.
      expect(topicsOf(trial, who)).not.toContain(topic);
      expect(ask(trial, who, topic.id)).toBe(trial);
      trial = listen(examine(trial, topic.needs as never));
      trial = listen(ask(trial, who, topic.id));
      expect(trial.truth).toBe(true);
      trial = rule(trial, fair.id);
      expect(line(trial)).toBe(fair.after[0]);
      expect(listen(trial).phase).toBe('end');
    }
  });

  it('el público se alborota y no se sigue hasta poner orden', () => {
    const file = CASES[0]!;
    let trial = listen(openTrial(file));
    const questions = file.people.flatMap((who) => topicsOf(trial, who).map(({ id }) => [who, id] as const));
    for (const [who, id] of questions.slice(0, PATIENCE)) {
      expect(trial.phase).toBe('menu');
      trial = listen(ask(trial, who, id));
    }
    expect(trial.phase).toBe('noise');
    expect(ask(trial, ...questions[PATIENCE]!)).toBe(trial);
    trial = strike(trial);
    expect([trial.phase, trial.noise]).toEqual(['menu', 0]);
  });

  it('repetir una pregunta no alborota y se sabe a quién le queda algo que decir', () => {
    const file = CASES[0]!;
    let trial = listen(openTrial(file));
    for (let i = 0; i < 9; i++) trial = listen(ask(trial, 'pan', 'huye'));
    expect([trial.phase, trial.noise]).toEqual(['menu', 1]);
    expect(hasNews(trial, 'pan')).toBe(true);
    trial = listen(ask(trial, 'pan', 'ultimo'));
    expect(hasNews(trial, 'pan')).toBe(false);
  });

  it('se puede cambiar de sentencia sin perder lo averiguado', () => {
    const file = findCase('luna')!;
    let trial = listen(openTrial(file));
    trial = listen(examine(trial, 'molde'));
    trial = listen(ask(trial, 'queso', 'dientes'));
    trial = reconsider(listen(rule(trial, 'relleno')));
    expect([trial.phase, trial.truth, trial.verdict]).toEqual(['menu', true, null]);
    expect(listen(rule(trial, 'raton')).verdict?.grade).toBe('justa');
  });
});

describe('Sentencias guardadas', () => {
  const saved = new Map<string, string>();
  beforeEach(() => {
    saved.clear();
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) });
    useRecords.setState(loadRecords());
    useAchievements.setState({ unlocked: [], news: [] });
  });

  it('se guardan sin repetir y dan sus logros', () => {
    recordEnding('luna', 'imagen');
    recordEnding('luna', 'imagen');
    expect(loadRecords().endings).toEqual(['luna/imagen']);
    expect(useAchievements.getState().unlocked).toEqual(['sentencia']);
    for (const { id, verdicts } of CASES) recordEnding(id, verdicts.find(({ grade }) => grade === 'justa')!.id);
    expect(useAchievements.getState().unlocked).toContain('justicia');
    expect(useAchievements.getState().unlocked).not.toContain('jurisprudencia');
    for (const { id, verdicts } of CASES) for (const verdict of verdicts) recordEnding(id, verdict.id);
    expect(useAchievements.getState().unlocked).toContain('jurisprudencia');
  });

  it('unos datos estropeados no rompen nada', () => {
    saved.set(COURT_KEY, JSON.stringify({ endings: ['luna/raton', 'nada', 3] }));
    expect(loadRecords().endings).toEqual(['luna/raton']);
    saved.set(COURT_KEY, JSON.stringify({ endings: 'x' }));
    expect(loadRecords().endings).toEqual([]);
  });
});
