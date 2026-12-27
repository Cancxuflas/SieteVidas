import { Euler, MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { fitCamera, type Insets } from './fitCamera';

/** Cámara descrita por el punto al que mira: al viajar nunca lo pierde de vista. */
export interface Shot {
  look: Vector3;
  /** Giro alrededor del punto; 0 lo mira desde +z. */
  yaw: number;
  /** Altura desde la que se mira, como ángulo sobre el suelo. */
  pitch: number;
  distance: number;
  fov: number;
}

/** Encuadre más cercano en el que todos los puntos caben en la parte libre de la ventana. */
export function frameShot(
  points: readonly Vector3[],
  view: Pick<Shot, 'yaw' | 'pitch' | 'fov'>,
  size: { width: number; height: number },
  insets: Insets,
): Shot {
  const rotation = new Euler(-view.pitch, view.yaw, 0, 'YXZ');
  const position = fitCamera(points, rotation, { near: 1 } as PerspectiveCamera, view.fov, size, insets, 300);
  const ahead = new Vector3(0, 0, -1).applyEuler(rotation);
  const distance = position.y / -ahead.y;
  return { ...view, look: position.addScaledVector(ahead, distance), distance };
}

/** Encuadre intermedio; `t` va de 0 a 1. */
export function mixShots(from: Shot, to: Shot, t: number, into = { look: new Vector3() } as Shot): Shot {
  into.yaw = MathUtils.lerp(from.yaw, to.yaw, t);
  into.pitch = MathUtils.lerp(from.pitch, to.pitch, t);
  // La distancia cambia en proporción para que el acercamiento se note uniforme.
  into.distance = from.distance * (to.distance / from.distance) ** t;
  into.fov = MathUtils.lerp(from.fov, to.fov, t);
  into.look.lerpVectors(from.look, to.look, t);
  return into;
}

const mixed = { look: new Vector3() } as Shot;

/** Coloca la cámara entre dos encuadres; `t` va de 0 a 1. */
export function placeCamera(
  camera: PerspectiveCamera,
  from: Shot,
  to: Shot,
  t: number,
  sway: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 },
) {
  const { look, distance, fov, ...angles } = mixShots(from, to, t, mixed);
  const yaw = angles.yaw + sway.yaw;
  const pitch = angles.pitch + sway.pitch;
  camera.position
    .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    .multiplyScalar(distance)
    .add(look);
  camera.lookAt(look);
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}
