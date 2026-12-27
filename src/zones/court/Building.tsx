import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import type { Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { roundedRect } from '../../core/outline';
import { Solid } from '../../core/Solid';
import type { BuildingProps } from '../types';

/** Templo de justicia muy serio, si no fuera por la estatua: una tostadora. */
const STONE = '#f6ecdd';
const ROOF = 2.42;

const paint = (m: Model) => {
  m.slab(roundedRect(6, 4.3, 1.3, 10), 0.14, [0, 0, 0], '#e9dccb');
  for (let i = 0; i < 3; i++) m.slab(roundedRect(5.5 - i * 0.26, 3.86 - i * 0.26, 0.2, 5), 0.14, [0, 0.14 + i * 0.13, -0.04], i % 2 ? '#dccdba' : STONE, undefined, 0.03);
  m.box([4.3, 1.75, 2.45], [0, 0.5, -0.35], '#5fa58c', undefined, 0.05);
  for (const x of [-2.1, -1.26, -0.52, 0.52, 1.26, 2.1]) {
    m.box([0.36, 0.1, 0.36], [x, 0.5, 1.3], STONE, undefined, 0.03);
    m.cylinder(0.135, 1.5, [x, 0.58, 1.3], '#fffaf0', 0.11, 18);
    m.box([0.34, 0.12, 0.34], [x, 2.06, 1.3], STONE, undefined, 0.03);
  }
  m.box([4.9, 0.26, 3.4], [0, 2.17, -0.02], STONE);
  // Frontón y tejado a dos aguas.
  const gable = [[-2.4, 0], [2.4, 0], [0, -0.8]] as const;
  m.slab(gable, 3.3, [0, ROOF, -1.68], '#fffaf0', [Math.PI / 2, 0, 0], 0.02);
  // Cubierta: un faldón a cada lado.
  for (const s of [-1, 1]) m.box([2.78, 0.11, 3.55], [s * 1.28, ROOF + 0.4, -0.02], '#3f8f74', [0, 0, -s * 0.317], 0.03);
  m.box([0.8, 1.2, 0.08], [0, 0.52, 0.9], '#7a4f38', undefined, 0.03);
  m.cylinder(0.4, 0.08, [0, 1.72, 0.9], '#7a4f38', 0.4, 28, [Math.PI / 2, 0, 0]);
};
const glow = (m: Model) => {
  for (const x of [-1.68, -0.89, 0.89, 1.68]) m.box([0.34, 0.9, 0.05], [x, 0.85, 0.88], '#ffdf9a', undefined, 0.02);
  for (const s of [-1, 1]) for (const z of [-1.1, -0.2]) m.box([0.05, 0.9, 0.4], [s * 2.16, 0.85, z], '#ffdf9a', undefined, 0.02);
};
const toaster = (m: Model) => {
  m.box([0.7, 0.12, 0.6], [0, 0, 0], STONE, undefined, 0.03);
  m.box([0.92, 0.6, 0.5], [0, 0.12, 0], '#d8483f', undefined, 0.15);
  m.box([0.66, 0.04, 0.3], [0, 0.7, 0], '#4a2a28', undefined, 0.015);
  m.box([0.14, 0.07, 0.14], [0.5, 0.48, 0], '#33292c', undefined, 0.03);
  for (const s of [-1, 1]) m.ball(0.085, [s * 0.14, 0.48, 0.24], '#fffdf6').ball(0.045, [s * 0.13, 0.475, 0.3], '#1f1620');
  m.box([0.2, 0.035, 0.03], [0, 0.31, 0.25], '#3b1622', undefined, 0.014);
};
const toast = (m: Model) => {
  m.box([0.44, 0.34, 0.1], [0, 0, 0], '#b56a2c', undefined, 0.05);
  m.box([0.5, 0.18, 0.1], [0, 0.24, 0], '#b56a2c', undefined, 0.05);
  m.box([0.37, 0.31, 0.115], [0, 0.04, 0], '#f6dda6', undefined, 0.04);
};

/** Cada cuánto salta la tostada, y lo que tarda en caer. */
const [EVERY, AIR] = [4.2, 0.95];

export default function Courthouse({ open }: BuildingProps) {
  const slice = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime % EVERY) / AIR;
    const up = reducedMotion() ? 0.22 : t < 1 ? Math.sin(t * Math.PI) : 0;
    slice.current!.position.y = 0.34 + up * 0.85;
    slice.current!.rotation.z = t < 1 && !reducedMotion() ? Math.sin(t * Math.PI * 2) * 0.35 : 0;
  });
  return (
    <>
      <Solid paint={paint} glow={glow} open={open} />
      <group position={[0, ROOF + 0.62, 0.45]} scale={1.55}>
        <Solid paint={toaster} open={open} />
        <group ref={slice} position={[0, 0.34, 0]}>
          <Solid paint={toast} open={open} />
        </group>
      </group>
    </>
  );
}
