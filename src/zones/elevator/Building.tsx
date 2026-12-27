import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import type { Model } from '../../core/Model';
import { ease, reducedMotion } from '../../core/motion';
import { grow, roundedRect } from '../../core/outline';
import { Sign, Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

/** Torre estrecha que se pierde en una nube: por fuera sube un ascensor de cristal. */
const PLAN = roundedRect(3.3, 2.9, 0.9, 10);
const FLOOR = 0.92;
const FLOORS = 5;
const TOP = 0.7 + FLOORS * FLOOR;
const SHAFT = 1.62;

const paint = (m: Model) => {
  m.slab(roundedRect(4.7, 4.5, 1.5, 12), 0.16, [0, 0, 0], '#e9dccb');
  m.slab(roundedRect(4, 3.7, 1.2, 12), 0.5, [0, 0.12, 0], '#dccdba', undefined, 0.08);
  for (let i = 0; i < FLOORS; i++) {
    // Cada planta, de su padre y de su madre.
    const color = ['#5b6fb0', '#e0a05a', '#5fa08a', '#c9657a', '#8a6fb8'][i]!;
    m.group([0, 0.6 + i * FLOOR, -0.2], [0, Math.sin(i * 2.1) * 0.05, 0], (level) => {
      level.slab(PLAN, FLOOR - 0.08, [0, 0, 0], color, undefined, 0.06);
      level.slab(grow(PLAN, 0.09), 0.12, [0, FLOOR - 0.12, 0], '#fbf2e2', undefined, 0.04);
      for (const s of [-1, 1]) level.box([0.05, 0.42, 0.52], [s * 1.64, 0.2, 0.1], '#fbf2e2');
    });
  }
  // Guías del ascensor.
  for (const x of [-0.62, 0.62]) {
    m.cylinder(0.06, TOP + 0.7, [x, 0.12, SHAFT + 0.42], '#d9a850', 0.06, 12);
    m.cylinder(0.05, TOP + 0.7, [x, 0.12, SHAFT - 0.3], '#d9a850', 0.05, 12);
  }
  for (let i = 1; i <= FLOORS; i++) m.box([1.3, 0.05, 0.06], [0, 0.6 + i * FLOOR - 0.06, SHAFT + 0.42], '#d9a850', undefined, 0.01);
  // Nube donde se pierde la torre.
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    const reach = 1.1 + (i % 4) * 0.28;
    m.ball(0.62 + (i % 3) * 0.17, [Math.sin(a) * reach, TOP + 0.55 + Math.sin(i * 1.9) * 0.26, -0.1 + Math.cos(a) * reach * 0.85], '#ffffff', 0.72);
  }
  m.ball(1.1, [0, TOP + 0.95, -0.1], '#ffffff', 0.8);
};
const glow = (m: Model) => {
  for (let i = 0; i < FLOORS; i++) {
    for (const x of [-1.15, 1.15]) m.box([0.44, 0.42, 0.05], [x, 0.8 + i * FLOOR, 1.23], i % 3 === 1 ? '#a8e6ff' : i % 3 === 2 ? '#c8ffb0' : '#ffdf9a', undefined, 0.02);
    for (const s of [-1, 1]) m.box([0.04, 0.34, 0.42], [s * 1.67, 0.84 + i * FLOOR, -0.1], '#ffdf9a', undefined, 0.02);
  }
};

const car = (m: Model) => {
  m.box([1.06, 0.08, 0.62], [0, 0, 0], '#b5452a', undefined, 0.03);
  m.box([1.06, 0.1, 0.62], [0, 0.82, 0], '#b5452a', undefined, 0.03);
  for (const x of [-0.49, 0.49]) for (const z of [-0.27, 0.27]) m.box([0.05, 0.8, 0.05], [x, 0.04, z], '#fbf2e2');
};
const carGlow = (m: Model) => void m.box([0.92, 0.7, 0.46], [0, 0.1, 0], '#fff0c0', undefined, 0.02);

/** Tiempo en cada parada y entre dos de ellas, en segundos. */
const [REST, RISE] = [1.6, 2.4];
const STOPS = [0, 3, 1, 4, 2];

export default function Tower({ open }: BuildingProps) {
  const cabin = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = (reducedMotion() ? 0 : clock.elapsedTime) / (REST + RISE);
    const i = Math.floor(t);
    const from = STOPS[i % STOPS.length]!;
    const to = STOPS[(i + 1) % STOPS.length]!;
    const going = ease(Math.min(1, Math.max(0, ((t - i) * (REST + RISE) - REST) / RISE)));
    cabin.current!.position.y = 0.64 + (from + (to - from) * going) * FLOOR;
  });
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <group ref={cabin} position={[0, 0.64, SHAFT + 0.06]}>
        <Solid paint={car} glow={carGlow} open={open} shadow={false} />
      </group>
      <Sign text="∞" color="#b5452a" size={[1.5, 1.1]} position={[0, TOP + 0.85, 1.42]} />
    </>
  );
}
