import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { type Group, MathUtils } from 'three';
import { build } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { useDisposable } from '../../core/useDisposable';
import { ONLOOKERS } from '../../creatures/onlookers';
import { useCourt } from './store';
import { PATIENCE } from './trial';

const SEATS = [
  ...[-3.9, -2.75, -1.6, 0, 1.6, 2.75, 3.9].map((x) => [x, 1.35, -4.35] as const),
  ...[-4.3, -2.2, -0.75, 0.85, 2.2, 4.3].map((x) => [x, 2.05, -5.45] as const),
];
const FAN_ORDER = [0, 1, 6, 4, 2, 7, 11, 8, 5, 9, 3, 10, 1];

/** Público que ha venido a cotillear. */
export function Crowd() {
  const group = useRef<Group>(null);
  const heat = useRef(0);
  const fans = useDisposable(() => ONLOOKERS.map(build), []);
  useFrame(({ clock }, delta) => {
    const { trial } = useCourt.getState();
    const verdict = trial?.phase === 'end' || (trial?.verdict && trial.phase === 'talk') ? trial.verdict : null;
    const goal = verdict ? (verdict.grade === 'justa' ? 1.1 : 0.55) : trial?.phase === 'noise' ? 1.25 : (trial?.noise ?? 0) / PATIENCE / 2.4;
    heat.current = MathUtils.damp(heat.current, goal, 5, delta);
    if (reducedMotion()) return;
    const t = clock.elapsedTime;
    group.current!.children.forEach((fan, i) => {
      const beat = t * (5.4 + (i % 4) * 0.7) + i * 2.1;
      const h = Math.abs(Math.sin(beat)) * heat.current;
      fan.position.y = SEATS[i]![1] + h * 0.2;
      // Cuchichean girándose hacia el de al lado.
      fan.rotation.set(0, Math.sin(t * 0.7 + i * 1.7) * (0.14 + heat.current * 0.4), Math.sin(beat * 0.5) * (0.02 + heat.current * 0.13));
      fan.scale.setScalar(1.12 + Math.sin(t * 1.6 + i) * 0.008);
    });
  });
  return (
    <group ref={group}>
      {SEATS.map(([x, y, z], i) => (
        <mesh key={i} geometry={fans[FAN_ORDER[i]!]!} position={[x, y, z]} castShadow receiveShadow dispose={null}>
          <meshStandardMaterial vertexColors roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}
