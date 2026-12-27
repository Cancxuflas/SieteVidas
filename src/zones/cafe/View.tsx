import { useLens } from '../../core/useLens';
import { corners, type Framing, useShots } from '../../core/useShots';
import { LOOKS } from '../../creatures/cast/looks';
import { effectsOf } from './brew';
import { BAR, CLIMB, CUP, CUP_SIZE, GUEST } from './layout';
import { useCafe } from './store';

/** Lo que hay que ver en cada momento. */
function subject() {
  const { order, meeting, staged, tasted } = useCafe.getState();
  if (meeting !== null || order?.phase === 'order') return `talk/${staged.who}`;
  if (order?.phase === 'brew') return 'brew';
  if (order?.phase === 'art') return 'art';
  if (order?.phase === 'served') return `served/${staged.who}/${tasted ? effectsOf(order).join() : ''}`;
  return 'wide';
}

function frame(key: string, portrait: boolean): Framing {
  const [kind, who, effects = ''] = key.split('/') as [string, keyof typeof LOOKS, string?];
  if (kind === 'art') {
    const { inner, height } = CUP_SIZE;
    const r = inner * 1.12;
    return { points: corners([-r, r], [CUP[1] + height * 0.7, CUP[1] + height * 0.7], [CUP[2] - r, CUP[2] + r]), yaw: 0, pitch: 1.5, fov: 24 };
  }
  if (kind === 'brew') return { points: [...corners([-2.28, 2.28], [BAR.top, BAR.top + 0.5], [0.3, 0.3]), ...corners([-0.6, 0.6], [2.2, 2.2], [GUEST[2], GUEST[2]])], yaw: 0, pitch: portrait ? 0.34 : 0.27, fov: 34 };
  if (kind === 'wide') return { points: [...corners([-1.7, 1.7], [BAR.top - 0.05, BAR.top], [0.2, 0.2]), ...corners(portrait ? [-1.2, 1.2] : [-3.2, 3.2], [2.55, 2.55], [GUEST[2], GUEST[2]])], yaw: 0, pitch: 0.13, fov: 40 };
  const tall = LOOKS[who].tall;
  if (effects.includes('encoge')) {
    const z = GUEST[2] + CLIMB[2];
    return { points: corners([-0.75, 0.75], [BAR.top + 0.02, BAR.top + tall * 0.5 + 0.25], [z, z]), yaw: -0.08, pitch: 0.14, fov: 34 };
  }
  // Quien flota, bota o crece necesita más sitio.
  const room = effects.includes('crece') ? 0.44 * tall : effects.includes('flota') || effects.includes('bota') ? 0.8 : effects ? 0.25 : 0.12;
  const half = effects ? 1.15 : 0.85;
  return { points: corners([-half, half], [BAR.top + 0.02, GUEST[1] + tall + room], [GUEST[2] + 0.3, GUEST[2] + 0.3]), yaw: kind === 'talk' ? 0.1 : -0.08, pitch: 0.1, fov: 34 };
}

/** Los ojos de quien atiende. */
export function View() {
  useLens(0.1, 60);
  useShots(subject, frame);
  return null;
}
