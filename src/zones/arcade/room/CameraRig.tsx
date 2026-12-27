import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Euler, MathUtils, type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { fitCamera } from '../../../core/fitCamera';
import { ease, reducedMotion } from '../../../core/motion';
import { useLens } from '../../../core/useLens';
import { live } from '../../../engine/live';
import { Claw } from '../../../games/claw/claw';
import { BOX } from '../../../games/claw/machine';
import { TABLE } from '../../../games/pinball/table';
import type { GameId } from '../../../games/registry';
import type { View } from '../../../tour/steps';
import { tourView } from '../../../tour/store';
import { useArcade } from '../store';
import { CABINET_SCALE, CABINETS, CLAW, CLAW_POSE, PINBALL } from './layout';
import { tableToRoom } from './tableToRoom';

const HOME_TARGET = new Vector3(0, 1.35, -1.6);
const SCREEN_HEIGHT = 1.25 * CABINET_SCALE;
const APPROACH_SECONDS = 1.25;

/** Mirada de quien juega de pie ante un mueble de la sala: lo que debe verse y desde qué ángulo. */
interface Seat {
  corners: readonly Vector3[];
  fov: number;
  pitch: number;
  /** Giro al asomarse por el lateral. */
  aside?: number;
}
const SEATS: Partial<Record<GameId, Seat>> = {
  // Inclinado sobre la mesa.
  pinball: {
    corners: [0, TABLE.width].flatMap((x) => [0.6, TABLE.length].map((y) => tableToRoom(PINBALL, x, y, 1))),
    fov: 34,
    pitch: MathUtils.degToRad(-57),
  },
  claw: {
    corners: [-1, 1].flatMap((x) => [[-14, 38], [BOX.height + 3, 31], [BOX.height, -28]].map(([y, z]) =>
      new Vector3(x * 33, y, z).multiplyScalar(CLAW_POSE.scale).add(new Vector3(CLAW.position[0], CLAW_POSE.height, CLAW.position[2])),
    )),
    fov: 34,
    pitch: MathUtils.degToRad(-17),
    aside: MathUtils.degToRad(-80),
  },
};

/** Encuadres de la visita guiada: dónde se pone la cámara y a qué mira. */
const TOUR_SPOTS: Partial<Record<View, { at: Vector3; look: Vector3 }>> = {
  maquinas: { at: new Vector3(1.1, 1.75, 3.1), look: new Vector3(-1.9, 1.25, -0.5) },
  mesas: { at: new Vector3(0, 1.75, -0.6), look: new Vector3(0, 1.1, -3.7) },
};

/** Lleva la cámara de la entrada a la máquina elegida y de vuelta. */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const aspect = size.width / size.height;
  useLens(0.05, 30);
  const progress = useRef(0);
  const sway = useRef({ x: 0, y: 0 });
  const lastGame = useRef<string | null>(null);

  // En vertical se abre el ángulo para que quepan las máquinas de ambos lados.
  const roomFov = useMemo(() => {
    const horizontal = MathUtils.degToRad(66);
    const fitted = 2 * Math.atan(Math.tan(horizontal / 2) / aspect);
    return MathUtils.clamp(MathUtils.radToDeg(fitted), 42, 78);
  }, [aspect]);

  const scratch = useMemo(
    () => ({
      home: new Vector3(),
      near: new Vector3(),
      screen: new Vector3(),
      look: new Vector3(),
      turn: new Quaternion(),
      seated: new Quaternion(),
      gaze: new Euler(0, 0, 0, 'YXZ'),
    }),
    [],
  );
  /** Cuánto se asoma por el lateral, de 0 a 1. */
  const aside = useRef(0);
  /** Cuánto manda la visita guiada, de 0 a 1, y desde dónde mira. */
  const guided = useRef({ weight: 0, at: new Vector3(), look: new Vector3() });
  /** Zona libre suavizada: al aparecer los mandos, el mueble se recoloca sin saltos. */
  const insets = useRef({ top: 90, bottom: 20, left: 0, right: 0 });

  useFrame((state, delta) => {
    const { view, gameId, arrive } = useArcade.getState();
    if (gameId) lastGame.current = gameId;
    const spot = CABINETS.find((cabinet) => cabinet.game === lastGame.current);
    const seat = SEATS[lastGame.current as GameId];
    const still = reducedMotion();

    const direction = view === 'room' ? -1 : 1;
    const change = still ? 1 : Math.min(delta, 0.1) / APPROACH_SECONDS;
    progress.current = MathUtils.clamp(progress.current + direction * change, 0, 1);
    if (view === 'approach' && progress.current === 1) arrive();
    const t = ease(progress.current);

    sway.current.x = MathUtils.damp(sway.current.x, still ? 0 : state.pointer.x, 3, delta);
    sway.current.y = MathUtils.damp(sway.current.y, still ? 0 : state.pointer.y, 3, delta);
    const { home, near, screen, look, turn, seated, gaze } = scratch;
    home.set(sway.current.x * 0.45, 1.75 + sway.current.y * 0.15, aspect < 1 ? 6.8 : 5.4);
    look.copy(HOME_TARGET);
    look.x += sway.current.x * 0.5;

    const { current: tour } = guided;
    const wanted = TOUR_SPOTS[tourView()!];
    if (wanted) {
      // De un encuadre a otro se pasa andando, no de golpe.
      const pace = still || tour.weight < 0.01 ? 1 : 1 - Math.exp(-1.5 * delta);
      tour.at.lerp(wanted.at, pace);
      tour.look.lerp(wanted.look, pace);
    }
    tour.weight = still ? Number(!!wanted) : MathUtils.damp(tour.weight, wanted ? 1 : 0, 1.5, delta);
    home.lerp(tour.at, tour.weight);
    look.lerp(tour.look, tour.weight);
    if (!still) home.x += Math.sin(state.clock.elapsedTime * 0.35) * 0.25 * tour.weight;

    if (spot) {
      const [x, , z] = spot.position;
      const facing = [Math.sin(spot.rotation), Math.cos(spot.rotation)] as const;
      screen.set(x + facing[0] * 0.15, SCREEN_HEIGHT, z + facing[1] * 0.15);
      near.set(x + facing[0] * 1.05, SCREEN_HEIGHT + 0.22, z + facing[1] * 1.05);
      home.lerp(near, t);
      look.lerp(screen, t);
    }
    camera.position.copy(home);
    camera.lookAt(look);

    let fov = roomFov;
    if (seat && t > 0) {
      if (live.area) {
        for (const side of ['top', 'bottom', 'left', 'right'] as const) {
          insets.current[side] = MathUtils.damp(insets.current[side], live.area[side], 8, delta);
        }
      }
      const leaning = live.game instanceof Claw && live.game.fromSide ? 1 : 0;
      aside.current = still ? leaning : MathUtils.damp(aside.current, leaning, 6, delta);
      gaze.set(seat.pitch, (seat.aside ?? 0) * aside.current, 0);
      const spotted = fitCamera(seat.corners, gaze, camera, seat.fov, size, insets.current);
      camera.position.lerp(spotted, t);
      camera.quaternion.copy(turn.copy(camera.quaternion).slerp(seated.setFromEuler(gaze), t));
      fov = MathUtils.lerp(roomFov, seat.fov, t);
    }
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
