import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { ease, reducedMotion } from './motion';
import { frameShot, mixShots, placeCamera, type Shot } from './shot';
import { useStage } from './stage';
import { useSway } from './useSway';

export interface Framing extends Pick<Shot, 'yaw' | 'pitch' | 'fov'> {
  /** Lo que tiene que verse. */
  points: readonly Vector3[];
}

type Range = readonly [number, number];
/** Las ocho esquinas de una caja. */
export const corners = (x: Range, y: Range, z: Range) => x.flatMap((a) => y.flatMap((b) => z.map((c) => new Vector3(a, b, c))));

/**
 * Lleva la cámara de un encuadre a otro. `subject` dice qué se mira ahora y `frame`, cómo se encuadra;
 * `frame` solo se llama cuando cambia eso, la ventana o la barra de abajo.
 */
export function useShots(subject: () => string, frame: (key: string, portrait: boolean) => Framing) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const sway = useSway();
  const move = useRef<{ key: string; from: Shot; to: Shot; t: number; time: number } | null>(null);
  useFrame(({ size }, delta) => {
    const { bottom } = useStage.getState();
    const target = subject();
    const key = `${target}|${size.width}x${size.height}|${Math.round(bottom / 6)}`;
    if (move.current?.key !== key) {
      const { points, ...view } = frame(target, size.width < size.height);
      const insets = { top: size.height < 520 ? 48 : 100, bottom: Math.min(bottom + 8, size.height * 0.62), left: 14, right: 14 };
      const to = frameShot(points, view, size, insets);
      const before = move.current;
      const from = before ? mixShots(before.from, before.to, ease(before.t)) : to;
      // Si solo cambia el alto de la barra o la ventana, se corrige deprisa.
      const same = before?.key.split('|')[0] === target;
      move.current = { key, from, to, t: before && !reducedMotion() ? 0 : 1, time: same ? 0.35 : 0.85 };
    }
    const now = move.current!;
    now.t = Math.min(1, now.t + delta / now.time);
    placeCamera(camera, now.from, now.to, ease(now.t), { yaw: sway.current.x * -0.035, pitch: MathUtils.clamp(sway.current.y * -0.018, -0.02, 0.02) });
  });
}
