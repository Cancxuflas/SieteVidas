import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { Color, DoubleSide, type Group, Vector3 } from 'three';
import { ball, blend, egg, limb, type Shape } from '../../../core/sculpt';
import { useDisposable } from '../../../core/useDisposable';
import type { V } from '../../../core/vec';
import { dice } from '../random';
import { carve, clay, mirrored, type Paint, shared, union } from './clay';
import { type Arm, Tentacles } from './tentacle';

/** Pulpo de un metro, con el origen donde nacen los brazos y mirando hacia +z. */
const EYE: V = [0.165, 0.31, 0.19];
const tint = new Color();
const pale = new Color('#ffffff');
const rosy = new Color('#ffe0c8');
const spot = new Color('#c77a8c');

const body: Shape = (() => {
  const mass = union(
    0.14,
    egg([0, 0.66, -0.13], [0.31, 0.39, 0.35]),
    egg([0, 0.27, 0.03], [0.24, 0.22, 0.23]),
    egg([0, 0.03, 0], [0.27, 0.13, 0.27]),
  );
  const orbits = mirrored((s) => ball([s * EYE[0], EYE[1], EYE[2] - 0.02], 0.098));
  const siphon = limb([0.2, 0.2, -0.02], [0.32, 0.27, 0.05], 0.055, 0.042);
  const spout = limb([0.29, 0.255, 0.035], [0.36, 0.3, 0.075], 0.026, 0.03);
  const smile = limb([-0.05, 0.155, 0.262], [0.05, 0.155, 0.262], 0.012, 0.012);
  const sockets = mirrored((s) => ball([s * (EYE[0] + 0.008), EYE[1], EYE[2] + 0.028], 0.079));
  return (p) => {
    let d = blend(blend(mass(p), orbits(p), 0.05), siphon(p), 0.05);
    d = carve(d, spout(p), 0.01);
    d = carve(d, smile(p), 0.015);
    return carve(d, sockets(p), 0.015);
  };
})();

const paintBody: Paint = ([x, y, z]) => {
  tint.copy(pale);
  tint.lerp(rosy, Math.max(0, Math.min(1, (z - 0.05) / 0.25)) * Math.max(0, 1 - Math.abs(y - 0.2) / 0.25) * 0.8);
  // Lunares de distinto tamaño, más juntos por arriba.
  const dots = Math.sin(x * 23 + 1.3) * Math.sin(y * 21 + z * 5) * Math.sin(z * 24 - 0.6);
  if (y > 0.42) tint.lerp(spot, Math.max(0, Math.min(1, (dots - 0.28) / 0.12)) * 0.75);
  return tint;
};

const eyeball = mirrored((s) => ball([s * EYE[0], 0, 0], 0.076));
const dark = new Color('#1c1420');
const gold = new Color('#f2c24e');
/** Pupila apaisada, como la de los pulpos de verdad. */
const paintEye: Paint = ([x, y]) => {
  const across = Math.abs(x) - EYE[0];
  if (Math.abs(across) < 0.036 && Math.abs(y) < 0.0125) return tint.copy(dark);
  return tint.copy(Math.hypot(across, y * 1.15) < 0.053 ? gold : pale);
};

const parts = {
  body: () => shared('pulpo-cuerpo', () => clay(body, [-0.42, -0.16, -0.54], [0.44, 1.1, 0.36], 0.022, paintBody, 0.07)),
  eyes: () => shared('pulpo-ojos', () => clay(eyeball, [-0.26, -0.09, -0.09], [0.26, 0.09, 0.09], 0.0095, paintEye, 0.02)),
};

export const OCTOPUS_PIECES: readonly (() => unknown)[] = Object.values(parts);

const SKINS = ['#e0705a', '#d85f86', '#9a6fd0', '#e39a4a', '#5f9fc9', '#c95a5a'];

export type ArmPose = (arms: readonly Arm[], time: number) => void;

interface Props {
  seed: number;
  /** Coloca la punta de cada uno de los ocho brazos. */
  pose: ArmPose;
  /** Gafas, corbata o sombrero. */
  children?: ReactNode;
  /** Lo que sujeta la punta de algún brazo. */
  held?: Readonly<Record<number, ReactNode>>;
  /** Lo caídos que lleva los párpados. */
  sleepy?: number;
}

/** Ángulo con el que sale cada brazo. Delante están el 3 y el 4; detrás, el 0 y el 7. */
export const armAngle = (i: number) => (1 - (i + 0.5) / 4) * Math.PI;

export function Octopus({ seed, pose, children, held = {}, sleepy = -0.35 }: Props) {
  const torso = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const lids = useRef<Group>(null);
  const hands = useRef<Record<string, Group | null>>({});
  const look = useMemo(() => {
    const roll = dice(seed);
    const color = new Color(roll.pick(SKINS)).offsetHSL(roll.between(-0.03, 0.03), 0, roll.between(-0.03, 0.05));
    return { color: `#${color.getHexString()}`, blink: roll.between(2.4, 5.2), size: roll.between(0.92, 1.08) };
  }, [seed]);
  const tentacles = useDisposable(
    () =>
      new Tentacles(
        Array.from({ length: 8 }, (_, i) => {
          const angle = armAngle(i);
          const out = new Vector3(Math.sin(angle), 0, Math.cos(angle));
          return { base: out.clone().multiplyScalar(0.17).setY(0), out, tip: out.clone().multiplyScalar(0.7).setY(-0.4), curl: 1, thickness: 0.085 };
        }),
      ),
    [],
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime + (seed % 100);
    pose(tentacles.arms, time);
    tentacles.update();
    for (const i in held) hands.current[i]!.position.copy(tentacles.arms[Number(i)]!.tip);
    const breath = Math.sin(time * 1.3);
    torso.current!.scale.set(1 + breath * 0.018, 1 - breath * 0.018, 1 + breath * 0.018);
    torso.current!.rotation.z = Math.sin(time * 0.7) * 0.04;
    const closed = time % look.blink < 0.16;
    for (const lid of lids.current!.children) lid.rotation.x = closed ? 0.75 : sleepy;
    eyes.current!.rotation.y = Math.sin(time * 0.43) * 0.14;
  });

  return (
    <group scale={look.size}>
      <mesh geometry={tentacles.geometry} castShadow receiveShadow frustumCulled={false} dispose={null}>
        <meshStandardMaterial vertexColors color={look.color} roughness={0.42} />
      </mesh>
      <group ref={torso}>
        <mesh geometry={parts.body()} castShadow receiveShadow dispose={null}>
          <meshStandardMaterial vertexColors color={look.color} roughness={0.42} />
        </mesh>
        <group position={[0, EYE[1], EYE[2]]}>
          <group ref={eyes}>
            <mesh geometry={parts.eyes()} dispose={null}>
              <meshStandardMaterial vertexColors roughness={0.12} />
            </mesh>
          </group>
          <group ref={lids}>
            {[EYE[0], -EYE[0]].map((x) => (
              <mesh key={x} position-x={x}>
                <sphereGeometry args={[0.084, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color={look.color} roughness={0.42} side={DoubleSide} />
              </mesh>
            ))}
          </group>
        </group>
        {children}
      </group>
      {Object.entries(held).map(([i, thing]) => (
        <group key={i} ref={(group) => void (hands.current[i] = group)}>
          {thing}
        </group>
      ))}
    </group>
  );
}
