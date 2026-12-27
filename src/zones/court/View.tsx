import { type Framing, corners, useShots } from '../../core/useShots';
import { useLens } from '../../core/useLens';
import { LOOKS } from '../../creatures/cast/looks';
import type { Who } from './cases';
import { DESK, itemAt, spotOf } from './layout';
import { useCourt } from './store';

const WIDE = [
  ...corners([-2.95, 2.95], [0.25, 2.05], [0.15, 0.15]),
  ...corners([-1.6, 1.6], [2.65, 2.65], [-2.1, -2.1]),
  ...corners([-1.7, 1.7], [DESK.top - 0.05, DESK.top + 0.4], [DESK.z, DESK.z]),
];
const NOISE = [...corners([-4, 4], [1.2, 3.2], [-4.3, -4.3]), ...corners([-1.7, 1.7], [0.7, 2.7], [-2.1, -2.1])];

/** Lo que hay que ver en cada momento. Quién ocupa cada sitio depende del caso, así que va en la clave. */
function subject() {
  const { trial, staged, facing } = useCourt.getState();
  const at = (key: string) => `${key}/${staged?.id}`;
  if (trial?.phase === 'talk') return at(trial.showing ? `item/${trial.file.items.findIndex(({ id }) => id === trial.showing)}` : `who/${trial.lines[trial.at]!.who}`);
  if (trial?.phase === 'noise') return at('noise');
  if (trial?.phase === 'menu' && facing) return at(`who/${facing}`);
  return 'wide';
}

function frame(key: string): Framing {
  const [kind, id] = key.split('/') as [string, string];
  if (kind === 'item') {
    const [x, y, z] = itemAt(Number(id));
    return { points: corners([x - 0.55, x + 0.55], [y + 0.12, y + 0.82], [z, z]), yaw: 0, pitch: 0.16, fov: 32 };
  }
  if (kind === 'who') {
    const who = id as Who;
    const { at: [x, y, z], facing } = spotOf(useCourt.getState().staged, who);
    const tall = who === 'secretario' ? 1.1 : LOOKS[who].tall;
    return {
      points: corners([x - 0.95, x + 0.95], [y + (who === 'secretario' ? 0 : 0.05), y + tall + 0.12], [z, z]),
      yaw: who === 'secretario' ? 0 : facing * 0.72,
      // A los de delante se les mira por encima de la mesa.
      pitch: z > 0 ? 0.18 : 0.07,
      fov: 34,
    };
  }
  if (kind === 'noise') return { points: NOISE, yaw: 0, pitch: 0.12, fov: 38 };
  return { points: WIDE, yaw: 0, pitch: 0.27, fov: 36 };
}

/** Los ojos del juez: la sala entera y, cuando alguien habla, un primer plano. */
export function View() {
  useLens(0.1, 60);
  useShots(subject, frame);
  return null;
}
