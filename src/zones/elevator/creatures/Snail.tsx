import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { type BufferGeometry, Color, type Group, type Mesh } from 'three';
import { ball, blend, egg, limb, type Shape } from '../../../core/sculpt';
import type { V } from '../../../core/vec';
import { dice } from '../random';
import { carve, clay, mirrored, type Paint, shared, union } from './clay';

/** Caracol de tres metros de largo con el pie en el suelo, mirando hacia +z. */
const tint = new Color();
const pale = new Color('#ffffff');
const cream = new Color('#fff2cf');
const blush = new Color('#f2a08c');
const clamp = (x: number) => Math.max(0, Math.min(1, x));

const body: Shape = (() => {
  const foot: Shape = (p) => {
    // Pie largo y plano, con el borde ondulado.
    const along = (p[2] + 0.1) / 1.55;
    const width = 0.5 * Math.sqrt(Math.max(0, 1 - along * along)) + Math.sin(p[2] * 13) * 0.016;
    return Math.hypot(Math.max(0, Math.abs(p[0]) - width + 0.12), p[1] - 0.08) - 0.12;
  };
  const back = union(0.2, egg([0, 0.24, -0.25], [0.34, 0.26, 1]), limb([0, 0.25, 0.55], [0, 0.78, 1.12], 0.3, 0.2), limb([0, 0.12, -0.8], [0, 0.05, -1.5], 0.17, 0.03));
  const face = union(
    0.1,
    egg([0, 0.93, 1.2], [0.25, 0.22, 0.25]),
    mirrored((s) => ball([s * 0.13, 0.86, 1.33], 0.105)),
    mirrored((s) => limb([s * 0.17, 0.81, 1.34], [s * 0.27, 0.74, 1.43], 0.042, 0.032)),
  );
  const smile = union(0.02, limb([-0.1, 0.88, 1.43], [0, 0.845, 1.442], 0.011, 0.011), limb([0, 0.845, 1.442], [0.1, 0.88, 1.43], 0.011, 0.011));
  return (p) => carve(blend(blend(foot(p), back(p), 0.16), face(p), 0.14), smile(p), 0.012);
})();

const paintBody: Paint = ([x, y, z], n) => {
  tint.copy(pale).lerp(cream, clamp((0.24 - y) / 0.16));
  const cheek = clamp(1 - Math.hypot(Math.abs(x) - 0.18, y - 0.89, z - 1.37) / 0.09);
  tint.lerp(blush, cheek * 0.7);
  // Piel granulosa por el lomo.
  const grain = Math.sin(x * 47 + Math.sin(z * 31)) * Math.sin(z * 43) * Math.sin(y * 51);
  return tint.multiplyScalar(1 - Math.max(0, n[1]) * clamp((y - 0.3) / 0.2) * Math.max(0, grain) * 0.22);
};

const SHELL: V = [0, 1.12, -0.35];
/** Concha en espiral: esferas cada vez mayores a lo largo de una caracola tumbada. */
const shell: Shape = (() => {
  const beads = Array.from({ length: 34 }, (_, i) => {
    const turn = -(i / 33) * Math.PI * 2 * 2.35 + 3.75;
    const grow = (i / 33) ** 1.55;
    const reach = 0.06 + grow * 0.52;
    const x = (1 - i / 33) * 0.3;
    return [x, Math.sin(turn) * reach, Math.cos(turn) * reach, 0.13 + grow * 0.37] as const;
  });
  return (p) => {
    // Los dos lados son iguales: basta con calcular uno.
    const side = Math.abs(p[0]);
    let d = 9;
    for (const [x, y, z, r] of beads) {
      const e = Math.sqrt(((side - x) * 1.12) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2) - r;
      d = blend(d, e, 0.035);
    }
    return d;
  };
})();
const paintShell: Paint = ([, y, z]) => {
  const angle = Math.atan2(y, z);
  const reach = Math.hypot(y, z);
  const stripe = Math.sin(angle * 9 + reach * 14);
  return tint.copy(pale).lerp(new Color('#b98a6a'), clamp((stripe - 0.35) / 0.3) * 0.55);
};

const parts = {
  body: () => shared('caracol-cuerpo', () => clay(body, [-0.62, -0.08, -1.72], [0.62, 1.22, 1.62], 0.038, paintBody, 0.1)),
  shell: () => shared('caracol-concha', () => clay(shell, [-0.85, -1.05, -1.1], [0.85, 1.1, 1.1], 0.042, paintShell, 0.12)),
};

export const SNAIL_PIECES: readonly (() => unknown)[] = Object.values(parts);

const SKINS = ['#c9a27a', '#a7b56a', '#d08f7a', '#8fb0a0', '#b79ac4'];
const SHELLS = ['#d9654a', '#4f8fb0', '#e0a63f', '#7a9a4a', '#a8609a', '#4aa79a'];

function Skin({ geometry, color, rough }: { geometry: BufferGeometry; color: string; rough: number }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow dispose={null}>
      <meshStandardMaterial vertexColors color={color} roughness={rough} />
    </mesh>
  );
}

interface Props {
  seed: number;
  /** La casa: puerta, ventanas y tejado, respecto al centro de la concha. */
  children?: ReactNode;
}

export function Snail({ seed, children }: Props) {
  const flesh = useRef<Group>(null);
  const house = useRef<Group>(null);
  const stalks = useRef<(Group | null)[]>([]);
  const lids = useRef<(Mesh | null)[]>([]);
  const look = useMemo(() => {
    const roll = dice(seed);
    return { skin: roll.pick(SKINS), shell: roll.pick(SHELLS), blink: roll.between(3, 6) };
  }, [seed]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime + (seed % 100);
    // Avanza encogiéndose y estirándose; la casa va detrás, bamboleándose.
    const push = Math.sin(time * 1.1);
    flesh.current!.scale.set(1 - push * 0.02, 1 - push * 0.025, 1 + push * 0.035);
    house.current!.rotation.set(Math.sin(time * 1.1 - 0.9) * 0.035, 0, Math.sin(time * 0.55) * 0.03);
    stalks.current.forEach((stalk, i) => {
      const side = i ? -1 : 1;
      stalk!.rotation.set(0.12 + Math.sin(time * 0.8 + i * 2) * 0.16, 0, side * -0.26 + Math.sin(time * 0.6 + i) * 0.12);
    });
    const closed = time % look.blink < 0.22;
    for (const lid of lids.current) lid!.rotation.x = closed ? 0.9 : -0.75;
  });

  return (
    <>
      <group ref={flesh}>
        <Skin geometry={parts.body()} color={look.skin} rough={0.35} />
        {[1, -1].map((side, i) => (
          <group key={side} position={[side * 0.12, 1.04, 1.2]} ref={(group) => void (stalks.current[i] = group)}>
            <mesh position-y={0.26} castShadow>
              <cylinderGeometry args={[0.038, 0.058, 0.54, 14]} />
              <meshStandardMaterial color={look.skin} roughness={0.35} />
            </mesh>
            <group position={[0, 0.58, 0.02]}>
              <mesh castShadow>
                <sphereGeometry args={[0.115, 24, 18]} />
                <meshStandardMaterial color="#fffdf4" roughness={0.12} />
              </mesh>
              <mesh position={[0, 0, 0.066]}>
                <sphereGeometry args={[0.059, 18, 14]} />
                <meshStandardMaterial color="#231a26" roughness={0.08} />
              </mesh>
              <mesh position={[0.022, 0.03, 0.118]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh ref={(mesh) => void (lids.current[i] = mesh)}>
                <sphereGeometry args={[0.124, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color={look.skin} roughness={0.4} side={2} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <group ref={house} position={SHELL}>
        <Skin geometry={parts.shell()} color={look.shell} rough={0.45} />
        {children}
      </group>
    </>
  );
}
