import { Vector3 } from 'three';
import type { Vec3 } from '../../core/Model';
import type { Case, Who } from './cases';

/** Sitios de la sala, en el orden de `people`: denunciante, acusado y dos testigos. */
export interface Spot {
  at: Vec3;
  facing: number;
}
export const SPOTS: readonly [Spot, Spot, Spot, Spot] = [
  { at: [-2.05, 0.5, 0.15], facing: 0.42 },
  { at: [2.05, 0.5, 0.15], facing: -0.42 },
  { at: [-0.98, 1.02, -2.1], facing: 0.14 },
  { at: [0.98, 1.02, -2.1], facing: -0.14 },
];
export const CLERK: Spot = { at: [-4.1, 1.12, -1.2], facing: 0.42 };

/** La mesa del juez: ahí están las pruebas y el mazo. */
export const DESK = { z: 2.45, top: 0.82 };
export const itemAt = (i: number): Vec3 => [(i - 1) * 0.72 - 0.35, DESK.top, DESK.z];
export const GAVEL: Vec3 = [1.42, DESK.top, DESK.z + 0.05];

export const spotOf = (file: Case | null, who: Who): Spot => {
  const i = who === 'secretario' || !file ? -1 : file.people.indexOf(who);
  return SPOTS[i] ?? CLERK;
};
/** Más o menos la cabeza de quien esté ahí. */
export const headOf = ({ at }: Spot, into = new Vector3()) => into.set(at[0], at[1] + 0.95, at[2] + 0.2);
