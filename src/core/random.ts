/** Azar repetible: la misma semilla da siempre la misma serie, y por eso cada planta es siempre igual. */
export interface Dice {
  /** De 0 a 1. */
  next: () => number;
  between: (min: number, max: number) => number;
  pick: <T>(list: readonly T[]) => T;
  /** Copia desordenada. */
  shuffle: <T>(list: readonly T[]) => T[];
}

export function dice(seed: number): Dice {
  // Los números seguidos deben dar plantas sin parecido: se remueve la semilla antes de usarla.
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)]!;
  return {
    next,
    between: (min, max) => min + next() * (max - min),
    pick,
    shuffle: (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j]!, copy[i]!];
      }
      return copy;
    },
  };
}
