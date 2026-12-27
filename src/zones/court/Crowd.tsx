import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { type Group, MathUtils, SphereGeometry, TorusGeometry } from 'three';
import { build, type Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { useDisposable } from '../../core/useDisposable';
import { useCourt } from './store';
import { PATIENCE } from './trial';

/** Ojos de quien solo mira: van pintados en su propio cuerpo. */
const eyes = (m: Model, y: number, z: number, gap = 0.1, r = 0.075) => {
  for (const s of [-1, 1]) {
    m.ball(r, [s * gap, y, z], '#fffdf6', 1.1);
    m.ball(r * 0.52, [s * gap * 0.94, y - 0.006, z + r * 0.66], '#1f1620');
  }
};

/** Público que ha venido a cotillear. */
const FANS: readonly ((m: Model) => void)[] = [
  // Bombilla.
  (m) => {
    m.ball(0.29, [0, 0.62, 0], '#ffe9a0').cylinder(0.13, 0.22, [0, 0.16, 0], '#a9b3c0', 0.16, 20).cylinder(0.08, 0.06, [0, 0.1, 0], '#3a3036');
    eyes(m, 0.62, 0.255);
  },
  // Cactus en su maceta.
  (m) => {
    m.cylinder(0.2, 0.28, [0, 0, 0], '#c96a45', 0.27, 24).cylinder(0.29, 0.07, [0, 0.27, 0], '#d97d55', 0.29, 24);
    m.cylinder(0.19, 0.46, [0, 0.32, 0], '#5f9a5f', 0.19, 20).ball(0.19, [0, 0.78, 0], '#5f9a5f');
    for (const s of [-1, 1]) m.ball(0.09, [s * 0.25, 0.56 + s * 0.05, 0], '#6fae6a', 1.4);
    m.ball(0.075, [0.03, 0.99, 0], '#e87a9a');
    eyes(m, 0.7, 0.165, 0.085, 0.065);
  },
  // Libro.
  (m) => {
    m.box([0.5, 0.66, 0.2], [0, 0.04, 0], '#fdf6e6', undefined, 0.02);
    for (const z of [-0.12, 0.12]) m.box([0.55, 0.72, 0.04], [0, 0.01, z], '#4a6f98', undefined, 0.015);
    m.box([0.3, 0.035, 0.02], [0, 0.18, 0.145], '#dcab4c');
    eyes(m, 0.48, 0.16);
  },
  // Rollo de papel.
  (m) => {
    m.cylinder(0.29, 0.6, [0, 0.03, 0], '#fbf7ee', 0.29, 32).cylinder(0.1, 0.02, [0, 0.625, 0], '#a8845a').box([0.3, 0.42, 0.02], [0.14, -0.03, 0.27], '#fffdf6', [0, 0.4, 0], 0.005);
    eyes(m, 0.42, 0.265);
  },
  // Pato de goma.
  (m) => {
    m.ball(0.32, [0, 0.26, -0.02], '#ffd23f', 0.8).ball(0.21, [0, 0.64, 0.05], '#ffd23f').ball(0.1, [0, 0.59, 0.27], '#f0862e', 0.5);
    eyes(m, 0.69, 0.2, 0.09, 0.055);
  },
  // Bola de nieve de recuerdo: el monumento se le ve dentro.
  (m) => {
    m.cylinder(0.27, 0.2, [0, 0, 0], '#8a5228', 0.24, 28).ball(0.27, [0, 0.44, 0], '#bfe2f2').box([0.12, 0.05, 0.02], [0, 0.07, 0.26], '#dcab4c');
    eyes(m, 0.46, 0.235);
  },
  // Rosquilla.
  (m) => {
    m.add(new TorusGeometry(0.24, 0.13, 18, 36), '#d99a56', [0, 0.38, 0]).add(new TorusGeometry(0.24, 0.125, 18, 36), '#e87aa4', [0, 0.38, 0.03]);
    for (let i = 0; i < 14; i++) m.box([0.03, 0.07, 0.02], [Math.sin(i * 2.4) * (0.2 + (i % 3) * 0.05), 0.36 + Math.cos(i * 2.4) * (0.2 + (i % 3) * 0.05), 0.145], ['#fff3a0', '#8fdcf0', '#ffffff'][i % 3]!, [0, 0, i], 0.01);
    eyes(m, 0.58, 0.14, 0.1, 0.07);
  },
  // Hucha.
  (m) => {
    m.ball(0.33, [0, 0.36, -0.04], '#f0a0a8', 0.88).cylinder(0.1, 0.1, [0, 0.33, 0.27], '#e58a94', 0.095, 24, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) m.cylinder(0.065, 0.14, [s * 0.16, 0, 0.1], '#e58a94').cone(0.08, 0.15, [s * 0.18, 0.58, 0.02], '#e58a94', 16, [0, 0, -s * 0.4]).ball(0.018, [s * 0.035, 0.335, 0.37], '#a8505c');
    eyes(m, 0.5, 0.22, 0.12, 0.062);
  },
  // Regadera.
  (m) => {
    m.cylinder(0.27, 0.46, [0, 0, 0], '#5fa89a', 0.23, 28).cylinder(0.05, 0.42, [0.24, 0.16, 0], '#4f9486', 0.04, 14, [0, 0, -0.85]).cylinder(0.05, 0.05, [0.55, 0.43, 0], '#4f9486', 0.11, 18, [0, 0, -0.85]);
    m.add(new TorusGeometry(0.21, 0.032, 10, 28, Math.PI), '#4f9486', [0, 0.45, 0]);
    eyes(m, 0.31, 0.235);
  },
  // Flan.
  (m) => {
    m.cylinder(0.34, 0.03, [0, 0, 0], '#f7f2ea', 0.38, 32).cylinder(0.3, 0.42, [0, 0.03, 0], '#f2c55c', 0.21, 32).cylinder(0.22, 0.07, [0, 0.43, 0], '#8f4a1e', 0.2, 32);
    eyes(m, 0.29, 0.24);
  },
  // Balón.
  (m) => {
    m.ball(0.32, [0, 0.32, 0], '#e2743a').add(new TorusGeometry(0.321, 0.01, 8, 40), '#5a2c18', [0, 0.32, 0], [Math.PI / 2, 0, 0]).add(new TorusGeometry(0.321, 0.01, 8, 40), '#5a2c18', [0, 0.32, 0], [0, Math.PI / 2, 0]);
    eyes(m, 0.42, 0.285);
  },
  // Campana de cristal con una flor.
  (m) => {
    m.cylinder(0.17, 0.26, [0, 0, 0], '#7f6fc0', 0.22, 24).cylinder(0.025, 0.3, [0, 0.26, 0], '#5f9a5f');
    for (let i = 0; i < 7; i++) m.add(new SphereGeometry(0.1, 14, 10).scale(1, 1, 0.4), '#f6a8c4', [Math.sin(i * 0.898) * 0.19, 0.7 + Math.cos(i * 0.898) * 0.19, 0]);
    m.ball(0.15, [0, 0.7, 0.03], '#ffd23f');
    eyes(m, 0.72, 0.15, 0.065, 0.05);
  },
];
const SEATS = [
  ...[-3.9, -2.75, -1.6, 0, 1.6, 2.75, 3.9].map((x) => [x, 1.35, -4.35] as const),
  ...[-4.3, -2.2, -0.75, 0.85, 2.2, 4.3].map((x) => [x, 2.05, -5.45] as const),
];
const FAN_ORDER = [0, 1, 6, 4, 2, 7, 11, 8, 5, 9, 3, 10, 1];

export function Crowd() {
  const group = useRef<Group>(null);
  const heat = useRef(0);
  const fans = useDisposable(() => FANS.map(build), []);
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
