import type { Case, ItemLook, Line, Topic, Verdict, Who } from './cases';

export type Phase = 'talk' | 'menu' | 'noise' | 'end';

/** Un juicio en marcha. Las funciones de abajo devuelven el siguiente estado; ninguna lo cambia. */
export interface Trial {
  readonly file: Case;
  readonly phase: Phase;
  /** Lo que se está diciendo y por dónde va. */
  readonly lines: readonly Line[];
  readonly at: number;
  /** Preguntas hechas, como `quien/tema`. */
  readonly asked: readonly string[];
  readonly seen: readonly ItemLook[];
  /** Prueba que se está enseñando mientras se habla de ella. */
  readonly showing: ItemLook | null;
  /** Se ha descubierto lo que pasó de verdad. */
  readonly truth: boolean;
  /** Cuánto murmura el público. */
  readonly noise: number;
  readonly verdict: Verdict | null;
}

/** Preguntas que aguanta el público antes de alborotarse. */
export const PATIENCE = 4;

export const openTrial = (file: Case): Trial => ({
  file,
  phase: 'talk',
  lines: file.opening,
  at: 0,
  asked: [],
  seen: [],
  showing: null,
  truth: false,
  noise: 0,
  verdict: null,
});

export const line = (trial: Trial): Line | null => (trial.phase === 'talk' ? trial.lines[trial.at]! : null);

export function advance(trial: Trial): Trial {
  if (trial.phase !== 'talk') return trial;
  if (trial.at < trial.lines.length - 1) return { ...trial, at: trial.at + 1 };
  const phase = trial.verdict ? 'end' : trial.noise >= PATIENCE ? 'noise' : 'menu';
  return { ...trial, phase, showing: null };
}

export const topicsOf = (trial: Trial, who: Who): readonly Topic[] =>
  (trial.file.topics[who] ?? []).filter(({ needs }) => !needs || trial.seen.some((id) => id === needs));

export const wasAsked = (trial: Trial, who: Who, topic: string) => trial.asked.includes(`${who}/${topic}`);

/** Queda algo por preguntarle. */
export const hasNews = (trial: Trial, who: Who) => topicsOf(trial, who).some(({ id }) => !wasAsked(trial, who, id));

export function ask(trial: Trial, who: Who, id: string): Trial {
  const topic = topicsOf(trial, who).find((one) => one.id === id);
  if (trial.phase !== 'menu' || !topic) return trial;
  const repeated = wasAsked(trial, who, id);
  return {
    ...trial,
    phase: 'talk',
    lines: topic.answer,
    at: 0,
    asked: repeated ? trial.asked : [...trial.asked, `${who}/${id}`],
    truth: trial.truth || topic.truth === true,
    noise: repeated ? trial.noise : trial.noise + 1,
  };
}

export function examine(trial: Trial, id: ItemLook): Trial {
  const item = trial.file.items.find((one) => one.id === id);
  if (trial.phase !== 'menu' || !item) return trial;
  return {
    ...trial,
    phase: 'talk',
    lines: [{ who: 'secretario', text: item.text }],
    at: 0,
    showing: id,
    seen: trial.seen.includes(id) ? trial.seen : [...trial.seen, id],
  };
}

/** Un golpe de mazo: calla al público. */
export const strike = (trial: Trial): Trial => ({ ...trial, noise: 0, phase: trial.phase === 'noise' ? 'menu' : trial.phase });

export const canRule = (trial: Trial, { grade }: Verdict) => grade !== 'justa' || trial.truth;

export function rule(trial: Trial, id: string): Trial {
  const verdict = trial.file.verdicts.find((one) => one.id === id);
  if (trial.phase !== 'menu' || !verdict || !canRule(trial, verdict)) return trial;
  return { ...trial, phase: 'talk', lines: verdict.after, at: 0, verdict, noise: 0 };
}

/** Deja el juicio como estaba justo antes de sentenciar, para probar otra sentencia. */
export const reconsider = (trial: Trial): Trial => ({ ...trial, phase: 'menu', verdict: null, showing: null });
