import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { type Group, MathUtils, Vector3 } from 'three';
import { reducedMotion } from '../../core/motion';
import { useDisposable } from '../../core/useDisposable';
import { type Arm, Tentacles } from '../../creatures/tentacle';
import type { Mood, Who } from './cases';
import { type Expression, Face } from './Face';
import { LOOKS, type Look } from './looks';

/** Manos de cada gesto, como distancia al hombro: hacia fuera, arriba y adelante. */
const HANDS: Record<Mood, readonly [out: number, up: number, front: number]> = {
  normal: [0.2, -0.34, 0.14],
  enfado: [0.3, 0.2, 0.26],
  pena: [0.02, -0.42, 0.2],
  nervios: [-0.2, -0.12, 0.42],
  alegria: [0.42, 0.34, 0.1],
  sorpresa: [0.36, 0.1, 0.2],
};

export interface Acting {
  mood: Mood;
  talking: boolean;
  /** Punto al que mira. */
  target: Vector3;
}

const point = new Vector3();

function Arms({ arms, acting, seed }: { arms: NonNullable<Look['arms']>; acting: { current: Acting }; seed: number }) {
  const hands = useRef<(Group | null)[]>([]);
  const limbs = useDisposable(
    () =>
      new Tentacles(
        [1, -1].map((side): Arm => {
          const base = new Vector3(arms.at[0] * side, arms.at[1], arms.at[2]);
          const outward = Math.sign(base.x);
          return { base, out: new Vector3(outward, -0.25, 0.1).normalize(), tip: base.clone().add(new Vector3(outward * 0.2, -0.34, 0.14)), curl: 0, thickness: 0.052 };
        }),
        true,
      ),
    [arms],
  );
  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime + seed;
    const { mood, talking } = acting.current;
    const calm = reducedMotion();
    const [out, up, front] = HANDS[mood];
    const long = arms.long ?? 1;
    limbs.arms.forEach(({ base, tip }, i) => {
      const outward = Math.sign(base.x);
      const beat = time * (mood === 'enfado' ? 13 : 5.2) + i * (mood === 'enfado' ? Math.PI : 1.9);
      const wave = calm ? 0 : talking ? Math.sin(beat) * 0.1 : Math.sin(time * 1.4 + i) * 0.02;
      const shiver = mood === 'nervios' && !calm ? Math.sin(time * 31 + i) * 0.012 : 0;
      point.set(base.x + outward * (out * long + shiver), base.y + (up + wave) * long, base.z + front * long + Math.abs(wave) * 0.4);
      const pace = calm ? 60 : 9;
      tip.set(MathUtils.damp(tip.x, point.x, pace, delta), MathUtils.damp(tip.y, point.y, pace, delta), MathUtils.damp(tip.z, point.z, pace, delta));
      hands.current[i]!.position.copy(tip);
    });
    limbs.update();
  });
  return (
    <>
      <mesh geometry={limbs.geometry} castShadow frustumCulled={false} dispose={null}>
        <meshStandardMaterial color={arms.color} roughness={0.6} />
      </mesh>
      {[0, 1].map((i) => (
        <group key={i} ref={(group) => void (hands.current[i] = group)}>
          <mesh castShadow scale={[1, 0.9, 1.1]}>
            <sphereGeometry args={[0.092, 20, 14]} />
            <meshStandardMaterial color={arms.hand ?? '#fffaf0'} roughness={0.6} />
          </mesh>
          <mesh castShadow position={[i ? -0.07 : 0.07, 0.055, 0.03]}>
            <sphereGeometry args={[0.042, 14, 10]} />
            <meshStandardMaterial color={arms.hand ?? '#fffaf0'} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Legs({ x, y, color, shoe }: NonNullable<Look['legs']>) {
  return [-1, 1].map((side) => (
    <group key={side} position={[side * x, 0, 0]}>
      <mesh position-y={y / 2 + 0.06} castShadow>
        <cylinderGeometry args={[0.048, 0.048, y, 14]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[side * 0.02, 0.062, 0.06]} scale={[0.85, 0.62, 1.35]} castShadow>
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshStandardMaterial color={shoe} roughness={0.35} />
      </mesh>
    </group>
  ));
}

interface Props {
  who: Exclude<Who, 'secretario'>;
  acting: { current: Acting };
  seed: number;
  children?: ReactNode;
}

/** Una parte o un testigo: cuerpo, cara y brazos, con el carácter de cada momento. */
export function Actor({ who, acting, seed, children }: Props) {
  const look = LOOKS[who];
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const expression = useRef<Expression>({ mood: 'normal', talking: false, x: 0, y: 0 });
  const pieces = useMemo(() => look.parts.map((part) => ({ ...part, geometry: part.make() })), [look]);
  const born = useRef<number | null>(null);
  const last = useRef({ mood: 'normal' as Mood, since: -9 });

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    const time = now + seed * 2.3;
    const calm = reducedMotion();
    const { mood, talking, target } = acting.current;
    if (last.current.mood !== mood) last.current = { mood, since: now };
    born.current ??= now;

    // Aparece creciendo desde su estrado, uno detrás de otro.
    const t = calm ? 1 : MathUtils.clamp((now - born.current - seed * 0.09) / 0.5, 0.001, 1);
    root.current!.scale.setScalar(t === 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);

    root.current!.worldToLocal(point.copy(target)).sub(point.clone().set(...look.face.at));
    expression.current = { mood, talking, x: MathUtils.clamp(point.x / Math.max(1, Math.abs(point.z)), -1, 1), y: MathUtils.clamp(point.y / Math.max(1, Math.hypot(point.x, point.z)), -1, 1) };

    const { position, rotation, scale } = body.current!;
    const breath = Math.sin(time * 1.7);
    const bounce = talking && !calm ? Math.abs(Math.sin(time * 7)) * (mood === 'enfado' || mood === 'alegria' ? 0.07 : 0.03) : 0;
    const since = now - last.current.since;
    // El susto levanta del suelo.
    const jump = mood === 'sorpresa' && since < 0.42 && !calm ? Math.sin((since / 0.42) * Math.PI) * 0.24 : 0;
    position.y = jump + bounce + (look.floats ? 0.12 + Math.sin(time * 1.1) * (calm ? 0 : 0.05) : 0);
    const squash = calm ? 0 : breath * 0.011 - bounce * 0.5;
    scale.set(1 - squash, 1 + squash, 1 - squash);
    rotation.z = calm ? 0 : Math.sin(time * (talking ? 3.4 : 0.9)) * (talking ? 0.045 : 0.014);
    rotation.x = MathUtils.damp(rotation.x, mood === 'pena' ? 0.13 : mood === 'enfado' ? 0.07 : 0, 6, 1 / 60);
  });

  return (
    <group ref={root}>
      {look.legs && <Legs {...look.legs} />}
      <group ref={body}>
        {pieces.map(({ geometry, rough = 0.6, metal = 0, glow = 0, clear = 1 }, i) => (
          <mesh key={i} geometry={geometry} castShadow={clear === 1} receiveShadow={clear === 1} dispose={null} renderOrder={clear < 1 ? 2 : 0}>
            {glow > 0 ? (
              // El color de los vértices no llega a la luz propia: se da con uno liso.
              <meshStandardMaterial vertexColors roughness={rough} emissive={who === 'sol' ? '#ff9a1e' : '#cfc6b0'} emissiveIntensity={glow} />
            ) : (
              <meshStandardMaterial vertexColors roughness={rough} metalness={metal} transparent={clear < 1} opacity={clear} depthWrite={clear === 1} />
            )}
          </mesh>
        ))}
        <Face spec={look.face} expression={expression} seed={seed} />
        {look.arms && <Arms arms={look.arms} acting={acting} seed={seed} />}
        {children}
      </group>
    </group>
  );
}
