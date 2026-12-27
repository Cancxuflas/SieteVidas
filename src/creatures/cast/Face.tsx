import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, type Group, MathUtils, type Mesh } from 'three';
import { reducedMotion } from '../../core/motion';
import { useDisposable } from '../../core/useDisposable';
import type { Vec3 } from '../../core/Model';
import type { Mood } from './types';

export interface FaceSpec {
  /** Punto entre los dos ojos, sobre la superficie del cuerpo. */
  at: Vec3;
  /** Radio de cada ojo. */
  eye: number;
  /** Del centro a cada ojo; 0 deja uno solo. */
  gap: number;
  /** De los ojos a la boca. */
  drop?: number;
  mouth?: number;
  /** Cuánto se curva la superficie hacia los lados, para que la boca no quede en el aire. */
  bend?: number;
  /** Inclinación: en negativo mira hacia arriba. */
  tilt?: number;
  lid: string;
  brow?: string;
}

/** Lo que la cara hace en un momento dado; la escena lo cambia sin volver a montar nada. */
export interface Expression {
  mood: Mood;
  talking: boolean;
  /** Hacia dónde mira, de -1 a 1. */
  x: number;
  y: number;
}

interface Gesture {
  lid: number;
  /** Giro del párpado y de la ceja; positivo es enfado. */
  frown: number;
  lift: number;
  smile: number;
  open: number;
  wide: number;
  pupil: number;
}

const GESTURES: Record<Mood, Gesture> = {
  normal: { lid: -0.62, frown: 0.05, lift: 0, smile: 0.35, open: 0.02, wide: 0.9, pupil: 1 },
  enfado: { lid: -0.18, frown: 0.42, lift: -0.35, smile: -0.7, open: 0.22, wide: 1, pupil: 0.85 },
  pena: { lid: -0.28, frown: -0.42, lift: 0.25, smile: -0.75, open: 0.03, wide: 0.72, pupil: 1.12 },
  nervios: { lid: -0.85, frown: -0.3, lift: 0.4, smile: -0.2, open: 0.08, wide: 1.1, pupil: 0.7 },
  alegria: { lid: -0.7, frown: -0.12, lift: 0.4, smile: 1.15, open: 0.4, wide: 1.1, pupil: 1.1 },
  sueno: { lid: 0.88, frown: -0.12, lift: 0.1, smile: 0.5, open: 0.16, wide: 0.5, pupil: 1 },
  sorpresa: { lid: -1.15, frown: -0.1, lift: 0.95, smile: 0, open: 0.95, wide: 0.5, pupil: 0.72 },
};
const COLUMNS = 16;
const DARK = new Color('#3b1622');
const TONGUE = new Color('#d8586a');

/** Boca de dos labios que se recalcula en cada fotograma: así pasa de un gesto a otro sin saltos. */
function mouthGeometry() {
  const count = (COLUMNS + 1) * 3;
  const geometry = new BufferGeometry();
  const colors = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const index: number[] = [];
  for (let i = 0; i <= COLUMNS; i++) {
    for (let row = 0; row < 3; row++) {
      const { r, g, b } = row === 2 ? TONGUE : DARK;
      colors.set([r, g, b], (i * 3 + row) * 3);
      normals.set([0, 0, 1], (i * 3 + row) * 3);
      if (i < COLUMNS && row < 2) {
        const a = i * 3 + row;
        index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4);
      }
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

export function Face({ spec, expression, seed }: { spec: FaceSpec; expression: { current: Expression }; seed: number }) {
  const { eye, gap, drop = eye * 2.1, mouth = eye * 1.9, bend = 0, tilt = 0, lid, brow = '#3a2620' } = spec;
  const now = useRef<Gesture>({ ...GESTURES.normal });
  const eyes = useRef<(Group | null)[]>([]);
  const lids = useRef<(Mesh | null)[]>([]);
  const brows = useRef<(Mesh | null)[]>([]);
  const pupils = useRef<(Group | null)[]>([]);
  const gaze = useRef({ x: 0, y: 0 });
  const lips = useDisposable(mouthGeometry, []);
  const sides = gap === 0 ? [0] : [-1, 1];

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime + seed * 1.7;
    const { mood, talking, x, y } = expression.current;
    const goal = GESTURES[mood];
    const g = now.current;
    const pace = reducedMotion() ? 60 : 11;
    for (const key in goal) g[key as keyof Gesture] = MathUtils.damp(g[key as keyof Gesture], goal[key as keyof Gesture], pace, delta);
    gaze.current.x = MathUtils.damp(gaze.current.x, x, 8, delta);
    gaze.current.y = MathUtils.damp(gaze.current.y, y, 8, delta);
    const closed = time % (3.1 + (seed % 5) * 0.4) < 0.13;
    sides.forEach((side, i) => {
      const inner = side || 0.4;
      lids.current[i]!.rotation.set(closed ? 0.95 : g.lid, 0, inner * g.frown, 'ZXY');
      brows.current[i]!.rotation.z = Math.PI / 2 + inner * g.frown * 1.15;
      brows.current[i]!.position.y = eye * (1.42 + g.lift * 0.42);
      pupils.current[i]!.rotation.set(-gaze.current.y * 0.45, gaze.current.x * 0.5, 0);
      // Asoma siempre lo mismo del ojo: si no, al encoger se hundiría en él.
      const pupil = pupils.current[i]!.children[0]!;
      pupil.scale.setScalar(g.pupil);
      pupil.position.z = eye * (1.09 - 0.54 * g.pupil);
      eyes.current[i]!.scale.setScalar(1 + (g.lift > 0.6 ? 0.1 : 0));
    });
    const chatter = talking ? 0.32 + 0.3 * Math.sin(time * 17) + 0.22 * Math.sin(time * 27.7) : 0;
    const open = Math.max(0.085, g.open * (talking ? 0.6 : 1) + Math.max(0, chatter));
    const position = lips.getAttribute('position') as BufferAttribute;
    const width = mouth * g.wide * (talking ? 1 - Math.max(0, chatter) * 0.22 : 1);
    for (let i = 0; i <= COLUMNS; i++) {
      const u = (i / COLUMNS) * 2 - 1;
      const px = u * width;
      const line = g.smile * mouth * 0.34 * (u * u - 0.5);
      // Las comisuras no llegan a cerrarse del todo: la línea de la boca se ve siempre.
      const round = Math.sqrt(1 - u * u) * 0.95 + 0.05;
      const tall = open * mouth * 0.62 * round;
      const z = -bend * px * px;
      position.setXYZ(i * 3, px, line + tall * 0.45, z);
      position.setXYZ(i * 3 + 1, px, line - tall * 0.35, z);
      position.setXYZ(i * 3 + 2, px, line - tall, z);
    }
    position.needsUpdate = true;
  });

  return (
    <group position={[...spec.at]} rotation-x={tilt}>
      {sides.map((side, i) => (
        <group key={side} position={[side * gap, 0, -bend * gap * gap]} ref={(group) => void (eyes.current[i] = group)}>
          <mesh scale={[1, 1.12, 0.62]} castShadow>
            <sphereGeometry args={[eye, 28, 20]} />
            <meshStandardMaterial color="#fffdf6" roughness={0.16} />
          </mesh>
          <group scale={[1, 1.12, 0.62]}>
            <group ref={(group) => void (pupils.current[i] = group)}>
              <mesh>
                <sphereGeometry args={[eye * 0.54, 22, 16]} />
                <meshStandardMaterial color="#1f1620" roughness={0.08} />
              </mesh>
              <mesh position={[eye * 0.2, eye * 0.24, eye * 1.02]}>
                <sphereGeometry args={[eye * 0.13, 10, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
            <mesh ref={(mesh) => void (lids.current[i] = mesh)}>
              <sphereGeometry args={[eye * 1.09, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={lid} roughness={0.5} side={DoubleSide} />
            </mesh>
          </group>
          <mesh ref={(mesh) => void (brows.current[i] = mesh)} position-z={eye * 0.42} castShadow>
            <capsuleGeometry args={[eye * 0.15, eye * 1.25, 6, 12]} />
            <meshStandardMaterial color={brow} roughness={0.7} />
          </mesh>
        </group>
      ))}
      <mesh geometry={lips} position={[0, -drop, 0.012]} frustumCulled={false} dispose={null}>
        <meshStandardMaterial vertexColors roughness={0.45} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  );
}
