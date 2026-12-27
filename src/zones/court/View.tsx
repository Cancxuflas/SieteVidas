import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { ease, reducedMotion } from '../../core/motion';
import { frameShot, mixShots, placeCamera, type Shot } from '../../core/shot';
import { useStage } from '../../core/stage';
import { useLens } from '../../core/useLens';
import { useSway } from '../../core/useSway';
import type { Case, Who } from './cases';
import { DESK, itemAt, spotOf } from './layout';
import { LOOKS } from './looks';
import { useCourt } from './store';

const box = (x: readonly [number, number], y: readonly [number, number], z: readonly [number, number]) => x.flatMap((a) => y.flatMap((b) => z.map((c) => new Vector3(a, b, c))));
const WIDE = [...box([-2.95, 2.95], [0.25, 2.05], [0.15, 0.15]), ...box([-1.6, 1.6], [2.65, 2.65], [-2.1, -2.1]), ...box([-1.7, 1.7], [DESK.top - 0.05, DESK.top + 0.4], [DESK.z, DESK.z])];
const NOISE = [...box([-4, 4], [1.2, 3.2], [-4.3, -4.3]), ...box([-1.7, 1.7], [0.7, 2.7], [-2.1, -2.1])];

/** Lo que hay que ver en cada momento. */
function subject() {
  const { trial, staged, facing } = useCourt.getState();
  if (trial?.phase === 'talk') return trial.showing ? `item/${trial.file.items.findIndex(({ id }) => id === trial.showing)}` : `who/${trial.lines[trial.at]!.who}`;
  if (trial?.phase === 'noise') return 'noise';
  if (trial?.phase === 'menu' && facing) return `who/${facing}`;
  return staged ? 'wide' : 'empty';
}

function pointsOf(key: string, file: Case | null) {
  const [kind, id] = key.split('/') as [string, string];
  if (kind === 'item') {
    const [x, y, z] = itemAt(Number(id));
    return { points: box([x - 0.55, x + 0.55], [y + 0.12, y + 0.82], [z, z]), yaw: 0, pitch: 0.16, fov: 32 };
  }
  if (kind === 'who') {
    const who = id as Who;
    const { at: [x, y, z], facing } = spotOf(file, who);
    const tall = who === 'secretario' ? 1.1 : LOOKS[who].tall;
    return { points: box([x - 0.95, x + 0.95], [y + (who === 'secretario' ? 0 : 0.05), y + tall + 0.12], [z, z]), yaw: who === 'secretario' ? 0 : facing * 0.72,
      // A los de delante se les mira por encima de la mesa.
      pitch: z > 0 ? 0.18 : 0.07, fov: 34 };
  }
  if (kind === 'noise') return { points: NOISE, yaw: 0, pitch: 0.12, fov: 38 };
  return { points: WIDE, yaw: 0, pitch: 0.27, fov: 36 };
}

/** Los ojos del juez: la sala entera y, cuando alguien habla, un primer plano. */
export function View() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const sway = useSway();
  const move = useRef<{ key: string; from: Shot; to: Shot; t: number; time: number } | null>(null);
  useLens(0.1, 60);
  useFrame(({ size }, delta) => {
    const { staged } = useCourt.getState();
    const { bottom } = useStage.getState();
    const target = subject();
    const key = `${target}|${staged?.id}|${size.width}x${size.height}|${Math.round(bottom / 6)}`;
    if (move.current?.key !== key) {
      const { points, ...view } = pointsOf(target, staged);
      const low = size.height < 520;
      const insets = { top: low ? 48 : 100, bottom: Math.min(bottom + 8, size.height * 0.62), left: 14, right: 14 };
      const to = frameShot(points, view, size, insets);
      const before = move.current;
      const from = before ? mixShots(before.from, before.to, ease(before.t)) : to;
      // Si solo cambia el alto de la barra o la ventana, se corrige deprisa.
      const same = before?.key.split('|')[0] === target;
      move.current = { key, from, to, t: before && !reducedMotion() ? 0 : 1, time: same ? 0.35 : 0.85 };
    }
    const now = move.current!;
    now.t = Math.min(1, now.t + delta / now.time);
    // En horizontal muy ancho sobra sitio: el balanceo no saca nada del encuadre.
    placeCamera(camera, now.from, now.to, ease(now.t), { yaw: sway.current.x * -0.035, pitch: MathUtils.clamp(sway.current.y * -0.018, -0.02, 0.02) });
  });
  return null;
}
