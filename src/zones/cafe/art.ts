import type { Foam } from './foam';

/** Un paso de un dibujo: gota de leche, gota de café o pasada de palillo. */
type Stroke =
  | { kind: 'leche' | 'cafe'; at: readonly [x: number, y: number]; r: number }
  | { kind: 'palillo'; from: readonly [x: number, y: number]; to: readonly [x: number, y: number]; reach?: number };

const milk = (x: number, y: number, r: number): Stroke => ({ kind: 'leche', at: [x, y], r });
const coffee = (x: number, y: number, r: number): Stroke => ({ kind: 'cafe', at: [x, y], r });
const pull = (from: readonly [number, number], to: readonly [number, number], reach?: number): Stroke => ({ kind: 'palillo', from, to, ...(reach && { reach }) });
const rings = (count: number, r: number, x = 0.5, y = 0.5) => Array.from({ length: count }, (_, i) => (i % 2 ? coffee(x, y, r) : milk(x, y, r)));
const spokes = (count: number, near: number, far: number, inward = false) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const point = (d: number) => [0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d] as const;
    return inward ? pull(point(far), point(near), 0.03) : pull(point(near), point(far), 0.03);
  });

/** Dibujos que se hacen solos: para quien no puede, o no quiere, dibujar a mano. */
export const PATTERNS = {
  corazon: { title: 'Corazón', strokes: [milk(0.5, 0.42, 0.17), coffee(0.5, 0.38, 0.08), milk(0.5, 0.38, 0.12), pull([0.5, 0.14], [0.5, 0.86], 0.045)] },
  hoja: {
    title: 'Hoja',
    strokes: [...Array.from({ length: 9 }, (_, i) => (i % 2 ? coffee(0.5, 0.74 - i * 0.055, 0.07) : milk(0.5, 0.74 - i * 0.055, 0.085))), pull([0.5, 0.12], [0.5, 0.92], 0.035)],
  },
  flor: { title: 'Flor', strokes: [...rings(7, 0.105), ...spokes(8, 0.06, 0.42)] },
  gato: {
    title: 'Gato',
    strokes: [
      milk(0.5, 0.54, 0.25),
      pull([0.35, 0.44], [0.29, 0.3], 0.06),
      pull([0.65, 0.44], [0.71, 0.3], 0.06),
      coffee(0.41, 0.52, 0.035),
      coffee(0.59, 0.52, 0.035),
      coffee(0.5, 0.61, 0.022),
    ],
  },
} as const satisfies Record<string, { title: string; strokes: readonly Stroke[] }>;
export type PatternId = keyof typeof PATTERNS;

const DROP_SECONDS = 0.16;
const PULL_SECONDS = 0.34;

/** Hace un dibujo poco a poco. */
export class Artist {
  private strokes: readonly Stroke[] = [];
  private index = 0;
  private time = 0;

  start(id: PatternId) {
    this.strokes = PATTERNS[id].strokes;
    this.index = 0;
    this.time = 0;
  }
  stop() {
    this.strokes = [];
  }
  get busy() {
    return this.index < this.strokes.length;
  }

  step(foam: Foam, delta: number) {
    const stroke = this.strokes[this.index];
    if (!stroke) return;
    const before = this.time;
    this.time += delta;
    if (stroke.kind === 'palillo') {
      const { from, to, reach } = stroke;
      const [a, b] = [before / PULL_SECONDS, Math.min(1, this.time / PULL_SECONDS)];
      const [dx, dy] = [(to[0] - from[0]) * (b - a), (to[1] - from[1]) * (b - a)];
      foam.drag(from[0] + (to[0] - from[0]) * b, from[1] + (to[1] - from[1]) * b, dx, dy, delta, reach);
      if (b < 1) return;
    } else {
      // La gota entra en varios golpes que suman la misma superficie.
      const steps = DROP_SECONDS / delta;
      foam.drop(stroke.at[0], stroke.at[1], stroke.r / Math.sqrt(steps), stroke.kind === 'leche' ? 1 : 0);
      if (this.time < DROP_SECONDS - delta / 2) return;
    }
    this.index++;
    this.time = 0;
  }
}
