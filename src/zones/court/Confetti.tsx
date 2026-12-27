import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, DoubleSide, type InstancedMesh, Object3D } from 'three';
import { reducedMotion } from '../../core/motion';
import { dice } from '../../core/random';
import { useCourt } from './store';

const COUNT = 150;
const COLORS = ['#e0584a', '#f0b94e', '#5fb0a0', '#5a8fd0', '#e88ab0', '#fffaf0'].map((color) => new Color(color));
const LASTS = 6;
const bit = new Object3D();

/** Papelillos cuando se hace justicia. Con movimiento reducido no caen. */
export function Confetti() {
  const mesh = useRef<InstancedMesh>(null);
  const start = useRef<number | null>(null);
  const bits = useMemo(() => {
    const roll = dice(24);
    return Array.from({ length: COUNT }, () => ({ x: roll.between(-3.6, 3.6), z: roll.between(-3, 1.6), late: roll.between(0, 1.6), fall: roll.between(1.1, 1.9), spin: roll.between(2, 6), color: roll.pick(COLORS) }));
  }, []);
  useFrame(({ clock }) => {
    const { trial } = useCourt.getState();
    const on = trial?.verdict?.grade === 'justa' && !reducedMotion();
    if (!on) start.current = null;
    else start.current ??= clock.elapsedTime;
    const t = on ? clock.elapsedTime - start.current! : LASTS;
    mesh.current!.visible = t < LASTS;
    if (t >= LASTS) return;
    bits.forEach(({ x, z, late, fall, spin, color }, i) => {
      const age = t - late;
      const y = 5.6 - Math.max(0, age) * fall;
      bit.position.set(x + Math.sin(age * 2 + i) * 0.18, Math.max(0.03, y), z + Math.cos(age * 1.6 + i) * 0.12);
      bit.rotation.set(y > 0.03 ? age * spin : Math.PI / 2, age * spin * 0.6, i);
      bit.scale.setScalar(age < 0 ? 0 : Math.min(1, (LASTS - t) * 2));
      bit.updateMatrix();
      mesh.current!.setMatrixAt(i, bit.matrix);
      if (!mesh.current!.instanceColor || t < 0.1) mesh.current!.setColorAt(i, color);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.instanceColor!.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false} visible={false}>
      <planeGeometry args={[0.075, 0.12]} />
      <meshStandardMaterial roughness={0.6} side={DoubleSide} />
    </instancedMesh>
  );
}
