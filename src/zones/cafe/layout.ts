import type { Vec3 } from '../../core/Model';
import { BASES, EXTRAS } from './menu';

/** Se ve desde dentro de la barra: el cliente está al otro lado, mirando hacia +z. */
export const BAR = { top: 0.95, back: -0.42, front: 0.86, half: 2.75 };
export const CUP: Vec3 = [0, BAR.top + 0.03, 0.12];
export const CUP_SIZE = { radius: 0.3, inner: 0.262, height: 0.44, floor: 0.05 };
export const GUEST: Vec3 = [0, 0.62, -1.2];
/** Dónde deja la taza el cliente al acabar. */
export const RETURNED = -0.12;
/** Quien encoge se sube a la barra para que se le vea: lo que se mueve desde su taburete. */
export const CLIMB: Vec3 = [0, BAR.top - GUEST[1], 1.62];
/** Escalón de la fila de atrás. */
export const STEP = 0.2;

const COLUMNS = [0.72, 1.12, 1.52];
/** Los ingredientes, seis a cada lado; las bebidas, en las puntas. */
const PLACES = new Map<string, Vec3>([
  ...EXTRAS.map(({ id }, i): [string, Vec3] => {
    const side = i < 6 ? -1 : 1;
    const row = Math.floor((i % 6) / 3);
    return [id, [side * COLUMNS[i % 3]!, BAR.top + row * STEP, row ? -0.16 : 0.34]];
  }),
  ...BASES.map(({ id }, i): [string, Vec3] => [id, [(i < 2 ? -1 : 1) * (i % 2 ? 2.06 : 2.1), BAR.top + (i % 2) * STEP, i % 2 ? -0.16 : 0.36]]),
]);
export const placeOf = (id: string) => PLACES.get(id)!;
