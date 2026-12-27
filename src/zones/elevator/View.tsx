import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { MathUtils, type PerspectiveCamera } from 'three';
import { reducedMotion } from '../../core/motion';
import { useStage } from '../../core/stage';
import { useLens } from '../../core/useLens';
import { useSway } from '../../core/useSway';
import { type Ride, shake } from './ride';
import { useElevator } from './store';

const EYES = 1.55;
/** Dónde se está con las puertas cerradas y abiertas. */
const BACK = 2.35;
const FRONT = 0.95;
const LIMIT = { yaw: 0.95, up: 0.5, down: -0.42 };
const KEYS: Record<string, readonly [number, number]> = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** Los ojos de quien viaja: arrastrando, o con las flechas, se mira alrededor. */
export function View({ ride, flipped }: { ride: Ride; flipped: boolean }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const sway = useSway();
  const aim = useRef({ yaw: 0, pitch: 0 });
  const now = useRef({ yaw: 0, pitch: 0, door: 0 });
  const seen = useRef(useElevator.getState().gaze);
  useLens(0.05, 220);

  useEffect(() => {
    let last: { x: number; y: number; id: number } | null = null;
    const turn = (yaw: number, pitch: number) => {
      aim.current.yaw = MathUtils.clamp(aim.current.yaw + yaw, -LIMIT.yaw, LIMIT.yaw);
      aim.current.pitch = MathUtils.clamp(aim.current.pitch + pitch, LIMIT.down, LIMIT.up);
    };
    const down = (event: PointerEvent) => void (last ??= { x: event.clientX, y: event.clientY, id: event.pointerId });
    const move = (event: PointerEvent) => {
      if (last?.id !== event.pointerId) return;
      const scale = 2.2 / canvas.clientHeight;
      // Se arrastra el mundo, no la mirada: hacia la izquierda se ve lo de la derecha.
      turn((event.clientX - last.x) * scale, (event.clientY - last.y) * scale);
      last = { x: event.clientX, y: event.clientY, id: event.pointerId };
    };
    const up = (event: PointerEvent) => {
      if (last?.id === event.pointerId) last = null;
    };
    const key = (event: KeyboardEvent) => {
      const step = KEYS[event.key];
      if (!step || event.ctrlKey || event.altKey || event.metaKey) return;
      if ((event.target as HTMLElement).closest('input, dialog, [role="dialog"]')) return;
      event.preventDefault();
      turn(step[0] * 0.12, step[1] * 0.1);
    };
    const { touchAction } = canvas.style;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    return () => {
      canvas.style.touchAction = touchAction;
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
  }, [canvas]);

  useFrame(({ clock, size }, delta) => {
    const calm = reducedMotion();
    // Al viajar se vuelve a mirar a la puerta; si allí el suelo está en el techo, algo más arriba.
    if (ride.phase === 'moving') aim.current = { yaw: 0, pitch: flipped ? 0.24 : 0 };
    const { gaze } = useElevator.getState();
    if (gaze !== seen.current) {
      seen.current = gaze;
      if (gaze) {
        const yaw = Math.atan2(camera.position.x - gaze.x, camera.position.z - gaze.z);
        const half = Math.atan(Math.tan(MathUtils.degToRad(camera.fov / 2)) * (size.width / size.height));
        if (Math.abs(yaw - aim.current.yaw) > half * 0.6) aim.current.yaw = MathUtils.clamp(yaw, -LIMIT.yaw, LIMIT.yaw);
      }
    }
    const eyes = now.current;
    const pace = calm ? 60 : 9;
    eyes.yaw = MathUtils.damp(eyes.yaw, aim.current.yaw, pace, delta);
    eyes.pitch = MathUtils.damp(eyes.pitch, aim.current.pitch, pace, delta);
    eyes.door = MathUtils.damp(eyes.door, ride.door, calm ? 60 : 3.5, delta);
    const jolt = calm ? 0 : shake(ride);
    const t = clock.elapsedTime;
    const tall = size.width < size.height;
    camera.position.set(
      sway.current.x * 0.05 + Math.sin(t * 31) * jolt * 0.0022,
      EYES + Math.sin(t * 43) * jolt * 0.0045 + Math.sin(t * 0.9) * (calm ? 0 : 0.006),
      MathUtils.lerp(BACK, tall ? 0.45 : FRONT, eyes.door),
    );
    // La barra de abajo tapa parte de la vista: se mira un poco más bajo para compensar.
    const covered = Math.min(0.32, useStage.getState().bottom / size.height);
    const lens = tall ? 66 : 56;
    const lower = MathUtils.degToRad(lens) * covered * 0.3;
    camera.rotation.set(eyes.pitch + sway.current.y * 0.03 - lower, eyes.yaw - sway.current.x * 0.06, Math.sin(t * 37) * jolt * 0.0016, 'YXZ');
    if (camera.fov !== lens) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}
