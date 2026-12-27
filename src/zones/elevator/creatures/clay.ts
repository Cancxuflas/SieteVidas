import { BufferAttribute, type BufferGeometry, Color } from 'three';
import { blend, mesh, type Shape } from '../../../core/sculpt';
import type { V } from '../../../core/vec';

/** Resta una forma a otra, con el borde fundido. */
export const carve = (d: number, tool: number, k: number) => -blend(-d, tool, k);

/** La misma forma a los dos lados del cuerpo. */
export const mirrored = (make: (side: 1 | -1) => Shape): Shape => {
  const [a, b] = [make(1), make(-1)];
  return (p) => Math.min(a(p), b(p));
};

/** Funde varias formas en una. */
export const union = (k: number, ...shapes: Shape[]): Shape => (p) => {
  let d = shapes[0]!(p);
  for (let i = 1; i < shapes.length; i++) d = blend(d, shapes[i]!(p), k);
  return d;
};

export type Paint = (p: V, normal: V) => Color;

/**
 * Esculpe una pieza y la pinta por vértices. Los huecos se oscurecen un poco:
 * es lo que da volumen a una cara o a un pliegue sin necesidad de texturas.
 */
export function clay(shape: Shape, min: V, max: V, cell: number, paint: Paint | string, depth = 0.05): BufferGeometry {
  const geometry = mesh(shape, min, max, cell);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colors = new Float32Array(position.count * 3);
  const plain = typeof paint === 'string' ? new Color(paint) : null;
  for (let i = 0; i < position.count; i++) {
    const p: V = [position.getX(i), position.getY(i), position.getZ(i)];
    const n: V = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    const open = shape([p[0] + n[0] * depth, p[1] + n[1] * depth, p[2] + n[2] * depth]) / depth;
    const shade = 0.45 + 0.55 * Math.max(0, Math.min(1, open));
    const { r, g, b } = plain ?? (paint as Paint)(p, n);
    colors.set([r * shade, g * shade, b * shade], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

const shelf = new Map<string, BufferGeometry>();

/** Cada pieza se esculpe una vez y la comparten todos los que la llevan. */
export function shared(key: string, make: () => BufferGeometry): BufferGeometry {
  let geometry = shelf.get(key);
  if (!geometry) shelf.set(key, (geometry = make()));
  return geometry;
}

/** Al salir del ascensor se libera todo lo esculpido. */
export function clearShelf() {
  for (const geometry of shelf.values()) geometry.dispose();
  shelf.clear();
}
