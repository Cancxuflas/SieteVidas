import { Color } from 'three';
import { reducedMotion } from '../../core/motion';
import { Artist, type PatternId } from './art';
import { DOTS, Foam } from './foam';
import { baseOf, type BaseId, extraOf, type ExtraId } from './menu';

/** La taza que hay en la barra. La mueve el tiempo y no React: por eso vive fuera del estado. */

export type Tool = 'leche' | 'cafe' | 'palillo';
type Source = BaseId | ExtraId;

/** Segundos que tarda un tarro en ir, servir y volver, y cuándo empieza a caer. */
export const FLIGHT = 1.15;
export const SPILL = [0.36, 0.72] as const;
const GAP = 0.7;
/** Lo que tarda el cliente en coger la taza y darle un trago. */
export const SIP = 1.5;

const seconds = () => performance.now() / 1000;

export interface Pour {
  id: Source;
  start: number;
  done: boolean;
}

export const cup = {
  pours: [] as Pour[],
  /** Lo que ya ha caído dentro. */
  inside: [] as Source[],
  /** Momento en que se la lleva el cliente. */
  served: null as number | null,
};
export const foam = new Foam();
export const artist = new Artist();

const isBase = (id: Source): id is BaseId => ['cafe', 'te', 'cacao', 'leche'].includes(id);
export const colorOf = (id: Source) => (isBase(id) ? baseOf(id) : extraOf(id)).color;

/** Color de la mezcla; la base pesa más que lo que se le echa. */
export function mixColor(items: readonly Source[], into = new Color()) {
  into.set(items[0] ? colorOf(items[0]) : '#ffffff');
  items.slice(1).forEach((id) => into.lerp(new Color(colorOf(id)), 0.3));
  return into;
}
/** Hasta dónde llega, de 0 a 1. */
export const levelOf = (items: readonly Source[]) => (items.length ? 0.5 + (items.length - 1) * 0.14 : 0);

export function clearCup() {
  Object.assign(cup, { pours: [], inside: [], served: null });
  foam.clear();
  artist.stop();
}

export function pour(id: Source) {
  if (isBase(id)) clearCup();
  if (reducedMotion()) {
    cup.inside.push(id);
    return;
  }
  const last = cup.pours.at(-1);
  cup.pours.push({ id, start: Math.max(seconds(), last ? last.start + GAP : 0), done: false });
}

/** Echa dentro lo que ya ha llegado. Devuelve lo que acaba de caer. */
export function settlePours(): Source | null {
  const now = seconds();
  let landed: Source | null = null;
  for (const one of cup.pours) {
    if (one.done || now < one.start + FLIGHT * SPILL[0]) continue;
    one.done = true;
    cup.inside.push(one.id);
    landed = one.id;
  }
  if (cup.pours.length && now > cup.pours.at(-1)!.start + FLIGHT) cup.pours = [];
  return landed;
}
/** De 0 a 1, por dónde va el vuelo de un tarro; `null` si está en su sitio. */
export function flightOf(id: Source): number | null {
  const one = cup.pours.find((candidate) => candidate.id === id);
  if (!one) return null;
  const t = (seconds() - one.start) / FLIGHT;
  return t > 0 && t < 1 ? t : null;
}

/** Entrega la taza cuando acabe de caer lo que falte. Devuelve cuánto hay que esperar a que la pruebe. */
export function handOver(): number {
  artist.stop();
  const now = seconds();
  const last = cup.pours.at(-1);
  cup.served = Math.max(now, last ? last.start + FLIGHT : 0);
  return reducedMotion() ? 0 : cup.served - now + SIP;
}
export const sinceServed = () => (cup.served === null ? -1 : seconds() - cup.served);

const STEP = 1 / 60;
let spare = 0;
/** Mueve el líquido a paso fijo. */
export function moveFoam(delta: number) {
  spare = Math.min(spare + delta, STEP * 3);
  for (; spare >= STEP; spare -= STEP) {
    artist.step(foam, STEP);
    foam.step(STEP);
  }
}

const pen = { x: 0, y: 0, time: 0 };
/** Empieza un trazo en un punto de la taza, de 0 a 1. */
export function startStroke(tool: Tool, x: number, y: number) {
  artist.stop();
  Object.assign(pen, { x, y, time: seconds() });
  if (tool !== 'palillo') foam.drop(x, y, 0.045, tool === 'leche' ? 1 : 0);
}
export function keepStroke(tool: Tool, x: number, y: number) {
  const [dx, dy] = [x - pen.x, y - pen.y];
  const far = Math.hypot(dx, dy);
  if (tool === 'palillo') {
    if (far < 0.004) return;
    // Un gesto rápido llega en pocos puntos: se recorre entero.
    const steps = Math.min(8, Math.ceil(far / 0.03));
    const delta = Math.max(1 / 120, seconds() - pen.time) / steps;
    for (let i = 1; i <= steps; i++) foam.drag(pen.x + (dx * i) / steps, pen.y + (dy * i) / steps, dx / steps, dy / steps, delta);
  } else {
    if (far < 0.02) return;
    foam.drop(x, y, 0.03, tool === 'leche' ? 1 : 0);
  }
  Object.assign(pen, { x, y, time: seconds() });
}

export function drawPattern(id: PatternId) {
  foam.clear();
  artist.start(id);
  if (!reducedMotion()) return;
  // Con menos movimiento el dibujo sale hecho.
  while (artist.busy) {
    artist.step(foam, STEP);
    foam.step(STEP);
  }
}

/** Crema más oscura junto al borde. */
const SHADE = Float32Array.from({ length: DOTS * DOTS }, (_, k) => 1 - Math.max(0, Math.hypot(((k % DOTS) + 0.5) / DOTS - 0.5, (Math.floor(k / DOTS) + 0.5) / DOTS - 0.5) * 2 - 0.82) * 1.3);
const drink = new Color();
const CINNAMON = new Color('#8a4a1e');
const MILK = [255, 247, 232] as const;
/** Pinta la superficie en píxeles RGBA. Con `flip`, la primera fila es la de abajo, como en las texturas. */
export function paintFoam(pixels: Uint8Array | Uint8ClampedArray, color: Color, flip: boolean) {
  drink.copy(color);
  // Sobre una bebida clara, la leche no se vería: se le espolvorea canela.
  const light = drink.r * 0.3 + drink.g * 0.6 + drink.b * 0.1;
  if (light > 0.2) drink.lerp(CINNAMON, 0.7);
  const { r, g, b } = drink.convertLinearToSRGB();
  const [red, green, blue] = [r * 255, g * 255, b * 255];
  for (let j = 0; j < DOTS; j++) {
    const row = flip ? DOTS - 1 - j : j;
    for (let i = 0; i < DOTS; i++) {
      const t = Math.max(0, Math.min(1, (foam.milk[j * DOTS + i]! - 0.3) / 0.4));
      const soft = t * t * (3 - 2 * t);
      const shade = SHADE[j * DOTS + i]!;
      const at = (row * DOTS + i) * 4;
      pixels[at] = (red + (MILK[0] - red) * soft) * shade;
      pixels[at + 1] = (green + (MILK[1] - green) * soft) * shade;
      pixels[at + 2] = (blue + (MILK[2] - blue) * soft) * shade;
      pixels[at + 3] = 255;
    }
  }
}
