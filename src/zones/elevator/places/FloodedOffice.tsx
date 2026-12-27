import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DoubleSide, type Group, MathUtils, type Mesh, type MeshBasicMaterial, SphereGeometry } from 'three';
import type { Model } from '../../../core/Model';
import { Sign, Solid } from '../../../core/Solid';
import { useDisposable } from '../../../core/useDisposable';
import { armAngle, type ArmPose, Octopus } from '../../../creatures/Octopus';
import type { Arm } from '../../../creatures/tentacle';
import type { Floor, Job, Person } from '../floors';
import { Inhabitant } from '../Inhabitant';
import { dice } from '../../../core/random';
import { Ground, Motes, Rising, terrain } from '../scenery';

export const LAMP = [0, 3.4, -5.2] as const;

const SAND = new Color('#cbb98c');
const TILE = [new Color('#d8d2bd'), new Color('#7fa6a4')] as const;
const MOSS = new Color('#5f8f6a');
const floorTiles = () =>
  terrain(
    50, 100,
    (x, z) => {
      const out = MathUtils.smoothstep(Math.max(Math.abs(x) - 7, -z - 13), 0, 9);
      return out * (1.6 + Math.sin(x * 0.7) * 0.7 + Math.cos(z * 0.6) * 0.8) - 0.01;
    },
    (x, z, tint) => {
      const inside = Math.abs(x) < 7 && z > -13;
      const checker = (Math.floor(x) + Math.floor(z)) & 1;
      const growth = Math.max(0, Math.sin(x * 1.7 + z * 0.6) * Math.sin(z * 1.3 - x * 0.4) - 0.35);
      tint.copy(inside ? TILE[checker as 0 | 1] : SAND).lerp(MOSS, Math.min(0.8, growth * 1.5));
    },
    true,
  );

const PAPER = '#f6f1e2';
const WOODS = ['#9a6b4a', '#7d5a48', '#a87c52'];
const CORALS = ['#f0806a', '#f2a65a', '#c86aa8', '#e8d06a'];

/** Coral que se ramifica solo. */
function coral(m: Model, at: readonly [number, number, number], size: number, color: string, next: () => number, depth = 0, tilt = 0, turn = 0) {
  m.group(at, [Math.cos(turn) * tilt, 0, Math.sin(turn) * tilt], (branch) => {
    const r = 0.075 * size * 0.72 ** depth;
    const length = 0.42 * size * 0.8 ** depth;
    branch.cylinder(r, length, [0, 0, 0], color, r * 0.72, 7);
    if (depth === 3) branch.ball(r * 1.05, [0, length, 0], '#fff0dc');
    else {
      const count = depth === 0 ? 3 : 2;
      for (let i = 0; i < count; i++) coral(branch, [0, length * 0.95, 0], size, color, next, depth + 1, 0.42 + next() * 0.3, (i / count) * Math.PI * 2 + next() * 1.2);
    }
  });
}

const cabinet = (m: Model, at: readonly [number, number, number], turn: number, open: number) =>
  m.group(at, [0, turn, 0], (c) => {
    c.box([0.8, 2, 0.7], [0, 0, 0], '#6d8f94');
    for (let i = 0; i < 4; i++) {
      const out = i === open ? 0.36 : 0.02;
      c.box([0.72, 0.44, 0.7], [0, 0.05 + i * 0.485, out], '#86aab0', undefined, 0.02);
      c.box([0.22, 0.045, 0.05], [0, 0.31 + i * 0.485, out + 0.37], '#e8d9a8');
      if (i === open) for (let j = 0; j < 5; j++) c.box([0.6, 0.38, 0.02], [0, 0.18 + i * 0.485, 0.42 + j * 0.055], j % 2 ? '#e8c87a' : PAPER, [0.05 * j, 0, 0]);
    }
  });

const scenery = (seed: number) => {
  const paint = (m: Model) => {
    const roll = dice(seed ^ 41);
    // Pared del fondo, con un ventanal al arrecife.
    const wall = '#c9d4c0';
    m.box([5.2, 4.2, 0.3], [-5.6, 0, -13], wall);
    m.box([5.2, 4.2, 0.3], [5.6, 0, -13], wall);
    m.box([6.4, 0.9, 0.3], [0, 0, -13], wall);
    m.box([6.4, 0.6, 0.3], [0, 3.6, -13], wall);
    for (const x of [-3, -1, 1, 3]) m.box([0.14, 2.8, 0.36], [x, 0.85, -13], '#7d5a48');
    m.box([6.3, 0.13, 0.5], [0, 0.85, -12.85], '#7d5a48');
    m.box([6.2, 0.12, 0.34], [0, 2.3, -13], '#7d5a48');
    // Paredes laterales rotas, por las que entra el mar.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) m.box([0.3, roll.between(0.7, 3.9), 2.02], [side * 8.1, 0, -2.2 - i * 2], i % 2 ? '#bccab8' : wall);
    }
    cabinet(m, [-5.5, 0, -12.2], 0, 1);
    cabinet(m, [-4.6, 0, -12.2], 0, 3);
    cabinet(m, [4.7, 0, -12.2], 0, 2);
    cabinet(m, [7.4, 0, -6.8], -Math.PI / 2, 2);
    cabinet(m, [7.4, 0, -7.7], -Math.PI / 2, 0);
    // Reloj parado.
    m.cylinder(0.5, 0.1, [-5, 3.1, -12.85], '#7d5a48', 0.5, 28, [Math.PI / 2, 0, 0]);
    m.cylinder(0.43, 0.04, [-5, 3.1, -12.76], PAPER, 0.43, 28, [Math.PI / 2, 0, 0]);
    m.box([0.04, 0.3, 0.03], [-5, 3.1, -12.7], '#3a2f3a');
    m.box([0.04, 0.22, 0.03], [-5, 3.1, -12.7], '#3a2f3a', [0, 0, -1.9]);
    // Fuente: bajo el agua, lo que se bebe es aire.
    m.box([0.46, 0.95, 0.46], [-6.9, 0, -5.3], '#e6ebe4');
    m.cylinder(0.2, 0.55, [-6.9, 0.95, -5.3], '#bfeff2', 0.23, 20);
    m.box([0.2, 0.1, 0.1], [-6.9, 0.62, -5.02], '#e0705a');
    for (let i = 0; i < 17; i++) {
      const side = roll.next() < 0.5 ? -1 : 1;
      const back = roll.next() < 0.35;
      const at = [back ? roll.between(-9, 9) : side * roll.between(5.4, 10), -0.02, back ? -roll.between(14, 18) : -roll.between(2.5, 13)] as const;
      if (roll.next() < 0.6) coral(m, at, roll.between(0.8, 1.7), roll.pick(CORALS), roll.next);
      else {
        for (let j = 0; j < 3; j++) m.ball(roll.between(0.2, 0.5), [at[0] + roll.between(-0.5, 0.5), 0.05, at[2] + roll.between(-0.5, 0.5)], '#7f8f8c', 0.75);
      }
    }
    // Papeles por el suelo: algún día se archivarán.
    for (let i = 0; i < 26; i++) m.box([0.21, 0.006, 0.3], [roll.between(-6, 6), 0.004 + i * 0.0006, -roll.between(1.6, 12)], PAPER, [0, roll.between(0, 3), 0], 0.001);
  };
  return paint;
};

/** Algas que se mecen: cada una es una cinta. */
function Kelp({ seed }: { seed: number }) {
  const group = useRef<Group>(null);
  const plants = useMemo(() => {
    const roll = dice(seed ^ 9);
    return Array.from({ length: 16 }, (_, i) => ({
      at: [(i % 2 ? 1 : -1) * roll.between(5.7, 9.5), 0, -roll.between(3, 17)] as [number, number, number],
      height: roll.between(1.8, 4.6),
      turn: roll.between(0, 3),
      color: roll.pick(['#3f9a6a', '#5fae5a', '#2f8a7a', '#8aa84a']),
    }));
  }, [seed]);
  const ribbon = useDisposable(() => {
    const points: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= 14; i++) {
      const y = i / 14;
      const w = 0.13 * Math.sin(Math.PI * (0.12 + y * 0.86));
      points.push(-w + Math.sin(y * 9) * 0.1, y, Math.cos(y * 7) * 0.08, w + Math.sin(y * 9) * 0.1, y, Math.sin(y * 8) * 0.08);
      if (i < 14) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    }
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3)).setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  useFrame(({ clock }) => {
    group.current!.children.forEach((plant, i) => {
      plant.rotation.z = Math.sin(clock.elapsedTime * 0.8 + i) * 0.13;
      plant.rotation.x = Math.cos(clock.elapsedTime * 0.6 + i * 2) * 0.08;
    });
  });
  return (
    <group ref={group}>
      {plants.map(({ at, height, turn, color }, i) => (
        <group key={i} position={at}>
          {[0, 1.1, 2.3].map((more) => (
            <mesh key={more} geometry={ribbon} rotation-y={turn + more} scale={[1.6, height * (1 - more * 0.16), 1.6]}>
              <meshStandardMaterial color={color} side={DoubleSide} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Medusas en lugar de lámparas. */
function Jellyfish({ at, color, phase }: { at: readonly [number, number, number]; color: string; phase: number }) {
  const all = useRef<Group>(null);
  const bell = useRef<Mesh>(null);
  const threads = useRef<Group>(null);
  const shine = useMemo(() => new Color(color).multiplyScalar(1.5), [color]);
  const dome = useDisposable(() => new SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 1.5 + phase;
    const pump = Math.sin(t);
    all.current!.position.set(at[0] + Math.sin(t * 0.21) * 0.25, at[1] + Math.sin(t - 0.8) * 0.11, at[2]);
    bell.current!.scale.set(1 + pump * 0.09, 0.82 - pump * 0.1, 1 + pump * 0.09);
    threads.current!.children.forEach((thread, i) => {
      thread.rotation.x = Math.sin(t * 0.8 + i) * 0.16;
      thread.rotation.z = Math.cos(t * 0.7 + i * 1.3) * 0.16;
    });
  });
  return (
    <group ref={all}>
      <mesh ref={bell} geometry={dome}>
        <meshBasicMaterial color={shine} transparent opacity={0.62} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position-y={0.12}>
        <sphereGeometry args={[0.15, 14, 10]} />
        <meshBasicMaterial color={shine} toneMapped={false} />
      </mesh>
      <group ref={threads} position-y={0.05}>
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} position={[Math.sin(i * 0.7) * 0.29, 0, Math.cos(i * 0.7) * 0.29]}>
            <mesh position-y={-0.45 - (i % 3) * 0.12}>
              <cylinderGeometry args={[0.013, 0.003, 0.9 + (i % 3) * 0.24, 5]} />
              <meshBasicMaterial color={shine} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const fish = (color: string) => (m: Model) => {
  m.ball(0.1, [0, 0, 0], color, 0.72);
  m.ball(0.08, [0, 0, 0.075], color, 0.75);
  m.ball(0.07, [0, 0, -0.08], color, 0.72);
  m.cone(0.09, 0.15, [0, 0, -0.25], '#fff3d6', 4, [Math.PI / 2, 0, 0]);
  m.cone(0.05, 0.1, [0, 0.055, -0.02], '#fff3d6', 4, [-0.5, 0, 0]);
  for (const s of [-1, 1]) m.ball(0.019, [s * 0.066, 0.02, 0.09], '#1c1420');
};
const FISH = ['#ffb03a', '#ff7f6a', '#8fd0ff', '#ffe27a'].map(fish);

/** Un banco de peces que cruza la oficina en fila, como quien va a una reunión. */
function School({ seed }: { seed: number }) {
  const group = useRef<Group>(null);
  const { paint, height } = useMemo(() => {
    const roll = dice(seed ^ 3);
    return { paint: roll.pick(FISH), height: roll.between(1.9, 2.9) };
  }, [seed]);
  useFrame(({ clock }) => {
    group.current!.children.forEach((one, i) => {
      const t = clock.elapsedTime * 0.24 - i * 0.075 - (i % 2) * 0.03;
      const x = Math.sin(t) * 7;
      const z = -7.5 + Math.sin(t * 2) * 2.6;
      one.position.set(x + Math.sin(i * 5) * 0.25, height + Math.sin(t * 5 + i) * 0.14 + Math.sin(i * 3) * 0.24, z + Math.cos(i * 4) * 0.25);
      one.rotation.set(0, Math.atan2(Math.cos(t) * 7, Math.cos(t * 2) * 5.2) + Math.sin(clock.elapsedTime * 9 + i) * 0.16, 0);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 13 }, (_, i) => (
        <group key={i} scale={0.9 + (i % 4) * 0.2}>
          <Solid paint={paint} shadow={false} />
        </group>
      ))}
    </group>
  );
}
/** Haces de luz que bajan de la superficie. */
function Shafts() {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current!.children.forEach((shaft, i) => {
      ((shaft as Mesh).material as MeshBasicMaterial).opacity = 0.05 + 0.035 * Math.sin(clock.elapsedTime * 0.5 + i * 1.9);
    });
  });
  return (
    <group ref={group}>
      {[-5, -2.2, 1.2, 3.6, 6.2].map((x, i) => (
        <mesh key={x} position={[x, 3.6, -7.5 - (i % 3) * 1.6]} rotation-z={0.24}>
          <planeGeometry args={[0.9 + (i % 2) * 0.8, 9]} />
          <meshBasicMaterial color="#e6fff8" transparent depthWrite={false} side={DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

const desk = (width: number, wood: string) => (m: Model) => {
  m.box([width, 0.08, 0.8], [0, 0.72, 0], wood, undefined, 0.03);
  m.box([0.46, 0.68, 0.7], [-width / 2 + 0.28, 0.02, 0], '#8a6248');
  for (let i = 0; i < 3; i++) m.box([0.36, 0.17, 0.04], [-width / 2 + 0.28, 0.08 + i * 0.21, 0.35], wood);
  for (const z of [-0.3, 0.3]) m.box([0.07, 0.72, 0.07], [width / 2 - 0.1, 0, z], '#8a6248');
  m.box([width - 0.62, 0.44, 0.04], [0.2, 0.27, 0.3], '#8a6248');
};
const DESKS = WOODS.map((wood) => ({ wide: desk(2.1, wood), short: desk(1.6, wood) }));
const stool = (m: Model) => {
  m.cylinder(0.3, 0.07, [0, 0, 0], '#4a5a68', 0.26, 20);
  m.cylinder(0.05, 0.5, [0, 0.05, 0], '#8a98a4');
  m.cylinder(0.3, 0.13, [0, 0.48, 0], '#e0705a', 0.32, 24);
};
const computer = (m: Model) => {
  m.box([0.62, 0.5, 0.46], [0, 0.08, -0.02], '#e6dfc8', undefined, 0.06);
  m.box([0.36, 0.08, 0.34], [0, 0, 0], '#d2cab2');
  m.box([0.1, 0.03, 0.02], [0.2, 0.12, -0.26], '#7fbf7a');
};
const keyboard = (m: Model) => {
  m.box([0.66, 0.045, 0.24], [0, 0, 0], '#d2cab2');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) m.box([0.055, 0.03, 0.055], [-0.26 + c * 0.065, 0.035, -0.07 + r * 0.07], r === 1 && c === 4 ? '#e0705a' : '#fbf6e6', undefined, 0.01);
};
const pile = (count: number) => (m: Model) => {
  for (let i = 0; i < count; i++) m.box([0.27, 0.022, 0.36], [Math.sin(i * 5) * 0.018, i * 0.023, Math.cos(i * 3) * 0.015], i % 6 === 5 ? '#8fc7c4' : PAPER, [0, Math.sin(i * 7) * 0.13, 0], 0.004);
};
const PILES = [pile(9), pile(22), pile(38)] as const;
const mug = (m: Model) => {
  m.cylinder(0.062, 0.13, [0, 0, 0], '#e8b13a', 0.066, 18);
  m.cylinder(0.055, 0.01, [0, 0.125, 0], '#4a2c1c', 0.055, 18);
  m.box([0.05, 0.075, 0.018], [0.08, 0.03, 0], '#e8b13a', undefined, 0.008);
};
const handset = (m: Model) => {
  m.box([0.055, 0.25, 0.05], [0, -0.12, 0], '#b8433a', undefined, 0.024);
  for (const y of [-0.13, 0.13]) m.cylinder(0.048, 0.06, [0, y - 0.02, 0.015], '#b8433a', 0.052, 14, [Math.PI / 2, 0, 0]);
};
const switchboard = (m: Model) => {
  m.box([1.7, 0.08, 0.7], [0, 0.72, 0], '#7d5a48');
  m.box([1.7, 0.7, 0.62], [0, 0, 0], '#9a6b4a');
  m.box([1.6, 0.42, 0.22], [0, 0.8, 0.16], '#6b4c3c', undefined, 0.04);
  for (let i = 0; i < 4; i++) m.box([0.22, 0.13, 0.2], [-0.6 + i * 0.4, 0.8, -0.17], '#b8433a', undefined, 0.04);
};
const boardLights = (m: Model) => {
  for (let i = 0; i < 24; i++) m.ball(0.024, [-0.7 + (i % 8) * 0.2, 0.88 + Math.floor(i / 8) * 0.12, 0.275], ['#ffd25a', '#7affb0', '#ff7a6a'][(i * 7) % 3]!);
};
const stamp = (m: Model) => {
  m.cylinder(0.075, 0.05, [0, -0.13, 0], '#6b3a2c', 0.075, 16);
  m.cylinder(0.03, 0.12, [0, -0.09, 0], '#9a6b4a', 0.04, 12);
};
const counter = (m: Model) => {
  m.box([2.2, 1, 0.55], [0, 0, 0], '#5f8a8c');
  m.box([2.36, 0.09, 0.72], [0, 0.98, 0], '#9a6b4a', undefined, 0.03);
  for (let i = 0; i < 5; i++) m.box([0.36, 0.76, 0.03], [-0.84 + i * 0.42, 0.12, 0.28], '#7aa5a6', undefined, 0.012);
  for (const x of [-1.05, 1.05]) m.box([0.09, 1.25, 0.09], [x, 1.05, 0], '#7d5a48');
  m.box([2.3, 0.42, 0.14], [0, 2.25, 0], '#7d5a48', undefined, 0.04);
};
const bow = (m: Model) => {
  // Corbata: el nudo bajo la boca y la tira por delante de los brazos.
  m.box([0.085, 0.065, 0.05], [0, 0.075, 0.265], '#c23a4a', undefined, 0.02);
  m.box([0.1, 0.2, 0.022], [0, -0.13, 0.29], '#c23a4a', [-0.12, 0, 0], 0.01);
  m.cone(0.07, 0.07, [0, -0.195, 0.305], '#c23a4a', 4, [Math.PI, Math.PI / 4, 0]);
  for (const y of [-0.02, -0.08]) m.box([0.102, 0.018, 0.024], [0, y, 0.291], '#f0d9a0', [-0.12, 0, 0.4], 0.004);
};
const bowler = (m: Model) => {
  m.cylinder(0.33, 0.035, [0, 1, -0.17], '#2c2a38', 0.33, 30, [-0.12, 0, 0]);
  m.cylinder(0.222, 0.06, [0, 1.02, -0.17], '#a83a44', 0.222, 30, [-0.12, 0, 0]);
  m.ball(0.22, [0, 1.09, -0.18], '#2c2a38', 0.85);
};
const cap = (m: Model) => {
  m.ball(0.24, [0, 0.96, -0.12], '#e8b13a', 0.6);
  m.cylinder(0.2, 0.03, [0, 0.96, 0.08], '#d09a2a', 0.2, 24, [0.16, 0, 0]);
};
const headset = (m: Model) => {
  for (let i = 0; i < 15; i++) {
    const a = -1.45 + (i / 14) * 2.9;
    m.ball(0.026, [Math.sin(a) * 0.32, 0.45 + Math.cos(a) * 0.62, -0.13], '#2c2a38');
  }
  m.cylinder(0.085, 0.07, [-0.345, 0.47, -0.11], '#e0705a', 0.085, 18, [0, 0, Math.PI / 2]);
  m.cylinder(0.02, 0.32, [-0.31, 0.44, -0.08], '#2c2a38', 0.014, 8, [1.15, 0.5, 0]);
};
const boxes = (m: Model) => {
  let y = 0;
  [[0.62, 0.3, '#c79d6b'], [0.52, 0.24, '#b98a55'], [0.56, 0.2, '#d8b07a'], [0.4, 0.26, '#c79d6b'], [0.34, 0.16, '#8fc7c4']].forEach(([w, h, color], i) => {
    m.box([w as number, h as number, (w as number) * 0.8], [Math.sin(i * 4) * 0.05, y, 0], color as string, [0, Math.sin(i * 9) * 0.2, 0], 0.012);
    m.box([0.07, (h as number) * 0.5, 0.01], [Math.sin(i * 4) * 0.05, y + (h as number) * 0.5, (w as number) * 0.41], '#f0e0b8', [0, Math.sin(i * 9) * 0.2, 0], 0.003);
    y += h as number;
  });
};
const spectacles = (
  <group position={[0, 0.31, 0.285]}>
    {[-0.165, 0.165].map((x) => (
      <mesh key={x} position-x={x}>
        <torusGeometry args={[0.098, 0.012, 8, 30]} />
        <meshStandardMaterial color="#2c2a38" roughness={0.3} />
      </mesh>
    ))}
    <mesh rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.011, 0.011, 0.14, 8]} />
      <meshStandardMaterial color="#2c2a38" roughness={0.3} />
    </mesh>
  </group>
);

/** Los brazos que no trabajan cuelgan y se enroscan a su ritmo. */
export function rest(arms: readonly Arm[], time: number, down: number, which: readonly number[], reach = 0.56) {
  for (const i of which) {
    const a = armAngle(i) + Math.sin(time * 0.6 + i) * 0.1;
    const { tip } = arms[i]!;
    tip.set(Math.sin(a) * reach, down + Math.max(0, Math.sin(time * 0.8 + i * 1.7)) * 0.12, Math.cos(a) * reach);
    arms[i]!.curl = 0.9 + Math.sin(time * 0.5 + i) * 0.35;
  }
}
const put = (arm: Arm, x: number, y: number, z: number, curl = 0) => {
  arm.tip.set(x, y, z);
  arm.curl = curl;
};
/** Toques cortos, como al teclear. */
const tap = (t: number) => Math.max(0, Math.sin(t)) ** 3;

const SEAT = 0.68;
const POSES: Partial<Record<Job, ArmPose>> = {
  direccion: (arms, t) => {
    rest(arms, t, -0.52, [0, 7]);
    // Un informe en cada brazo, café y teléfono.
    put(arms[1]!, 0.72, 0.62 + Math.sin(t * 0.9) * 0.05, 0.25);
    const sip = MathUtils.smoothstep(Math.sin(t * 0.7), 0.5, 0.8);
    put(arms[2]!, 0.55 - sip * 0.38, 0.24 - sip * 0.05, 0.62 - sip * 0.18);
    put(arms[3]!, 0.26 + Math.sin(t * 2.2) * 0.07, 0.2, 0.7 + Math.cos(t * 4.4) * 0.03);
    put(arms[4]!, -0.24, 0.17 + tap(t * 5) * 0.08, 0.68);
    put(arms[5]!, -0.62, 0.42 + Math.sin(t * 1.1) * 0.05, 0.5);
    put(arms[6]!, -0.42, 0.42 + Math.sin(t * 0.8) * 0.02, 0.06);
  },
  contable: (arms, t) => {
    rest(arms, t, -0.52, [0, 1, 7]);
    [2, 3, 4, 5].forEach((i, k) => put(arms[i]!, 0.24 - k * 0.16 + Math.sin(t * 1.7 + k * 2) * 0.05, 0.19 + tap(t * 11 + k * 1.9) * 0.1, 0.62 + (k % 2) * 0.05));
    put(arms[6]!, -0.6, 0.32 + Math.sin(t) * 0.03, 0.28);
  },
  centralita: (arms, t) => {
    rest(arms, t, -0.52, [0, 7]);
    // Se pasa los auriculares de un brazo a otro.
    const swing = (k: number) => Math.sin(t * 1.3 + k * 1.6);
    put(arms[1]!, 0.44, 0.4 + swing(0) * 0.12, 0.05);
    put(arms[2]!, 0.62, 0.5 + swing(1) * 0.2, 0.4);
    put(arms[3]!, 0.24 + Math.sin(t * 0.9) * 0.14, 0.24 + tap(t * 4) * 0.1, 0.62);
    put(arms[4]!, -0.24 + Math.cos(t * 0.8) * 0.14, 0.24 + tap(t * 4 + 2) * 0.1, 0.62);
    put(arms[5]!, -0.62, 0.52 + swing(2) * 0.2, 0.4);
    put(arms[6]!, -0.44, 0.4 + swing(3) * 0.12, 0.05);
  },
  becario: (arms, t) => {
    // Anda con los de atrás y lleva las cajas con los de delante.
    for (const i of [0, 1, 6, 7]) {
      const a = armAngle(i);
      const step = Math.sin(t * 2.4 + i * 2.1);
      put(arms[i]!, Math.sin(a) * 0.52, -0.45 + Math.max(0, step) * 0.14, Math.cos(a) * 0.45 + Math.cos(t * 2.4 + i * 2.1) * 0.13, 0.7);
    }
    put(arms[2]!, 0.36, 0.0, 0.5);
    put(arms[3]!, 0.16, -0.09, 0.62);
    put(arms[4]!, -0.16, -0.09, 0.62);
    put(arms[5]!, -0.36, 0.0, 0.5);
  },
  sellos: (arms, t) => {
    rest(arms, t, -0.95, [0, 1, 6, 7]);
    const hit = (phase: number) => 1 - Math.abs(Math.sin(t * 2.6 + phase)) ** 0.5;
    put(arms[2]!, 0.58, 0.36, 0.44 + Math.sin(t * 2.6) * 0.06);
    put(arms[3]!, 0.3, 0.4 - hit(0) * 0.26, 0.56);
    put(arms[4]!, -0.3, 0.4 - hit(1.57) * 0.26, 0.56);
    put(arms[5]!, -0.62, 0.66 + Math.sin(t * 1.3) * 0.1, 0.36);
  },
  perdido: (arms, t) => {
    rest(arms, t, -0.42, [0, 1, 2, 5, 6, 7], 0.62);
    put(arms[3]!, 0.26, 0.12 + Math.sin(t) * 0.02, 0.5);
    put(arms[4]!, -0.26, 0.12 + Math.sin(t) * 0.02, 0.5);
  },
};
export const officePose = (job: Job) => POSES[job]!;

const Screen = ({ at }: { at: readonly [number, number, number] }) => {
  const lines = useRef<Group>(null);
  const shine = useMemo(() => new Color('#7affc0').multiplyScalar(1.2), []);
  useFrame(({ clock }) => {
    lines.current!.children.forEach((line, i) => {
      const t = (clock.elapsedTime * 0.5 + i * 0.17) % 1;
      line.scale.x = Math.max(0.02, Math.min(1, t * 2.4) * (0.45 + ((i * 7) % 5) * 0.12));
    });
  });
  return (
    <group position={[...at]} rotation-y={Math.PI}>
      <mesh>
        <planeGeometry args={[0.48, 0.36]} />
        <meshBasicMaterial color="#0f3a36" />
      </mesh>
      <group ref={lines}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0, 0.13 - i * 0.052, 0.004]}>
            <planeGeometry args={[0.4, 0.018]} />
            <meshBasicMaterial color={shine} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Asiento con su pulpo, a la altura de una mesa. */
const Seated = ({ children }: { children: ReactNode }) => (
  <>
    <Solid paint={stool} />
    <group position-y={SEAT}>{children}</group>
  </>
);

function Station({ person: { job, seed } }: { person: Person }) {
  const pose = POSES[job]!;
  const tables = DESKS[seed % DESKS.length]!;
  switch (job) {
    case 'direccion':
      return (
        <>
          <Seated>
            <Octopus seed={seed} pose={pose} held={{ 1: <Solid paint={PILES[0]} />, 2: <Solid paint={mug} />, 5: <group rotation={[0.9, 0.3, 0]}><Solid paint={PILES[0]} /></group>, 6: <Solid paint={handset} /> }}>
              <Solid paint={bow} />
              <Solid paint={bowler} />
            </Octopus>
          </Seated>
          <group position-z={0.86}><Solid paint={tables.wide} /></group>
          <group position={[0.82, 0.8, 0.86]}><Solid paint={PILES[2]} /></group>
          <group position={[-0.84, 0.8, 0.9]}><Solid paint={PILES[1]} /></group>
          <Sign text="DIRECCIÓN" color="#fff3d6" size={[0.8, 0.2]} position={[0.2, 0.49, 1.19]} />
        </>
      );
    case 'contable':
      return (
        <>
          <Seated>
            <Octopus seed={seed} pose={pose} held={{ 6: <Solid paint={mug} /> }}>
              {spectacles}
            </Octopus>
          </Seated>
          <group position-z={0.86}><Solid paint={tables.short} /></group>
          <group position={[0, 0.8, 0.68]}><Solid paint={keyboard} /></group>
          <group position={[0.56, 0.8, 1.02]} rotation-y={0.65}>
            <Solid paint={computer} />
            <Screen at={[0, 0.34, -0.262]} />
          </group>
          <group position={[-0.58, 0.8, 1]}><Solid paint={PILES[1]} /></group>
        </>
      );
    case 'centralita':
      return (
        <>
          <Seated>
            <Octopus seed={seed} pose={pose} held={{ 1: <Solid paint={handset} />, 2: <Solid paint={handset} />, 5: <Solid paint={handset} />, 6: <Solid paint={handset} /> }}>
              <Solid paint={headset} />
            </Octopus>
          </Seated>
          <group position-z={0.95}><Solid paint={switchboard} glow={boardLights} /></group>
        </>
      );
    case 'becario':
      return (
        <Pacing>
          <group position-y={0.5}>
            <Octopus seed={seed} pose={pose} sleepy={-0.75}>
              <Solid paint={cap} />
            </Octopus>
            <group position={[0, -0.06, 0.6]}><Solid paint={boxes} /></group>
          </group>
        </Pacing>
      );
    default:
      return (
        <>
          <group position-y={1.16}>
            <Octopus seed={seed} pose={pose} sleepy={-0.05} held={{ 3: <Solid paint={stamp} />, 4: <Solid paint={stamp} />, 5: <group rotation={[1.2, 0, 0]}><Solid paint={PILES[0]} /></group> }}>
              <Solid paint={bow} />
            </Octopus>
          </group>
          <group position-z={0.68}>
            <Solid paint={counter} />
            <Sign text="VUELVA MAÑANA" color="#fff3d6" size={[2, 0.34]} position={[0, 2.46, 0.08]} />
          </group>
          <group position={[0.82, 1.07, 0.66]}><Solid paint={PILES[2]} /></group>
        </>
      );
  }
}

function Pacing({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35;
    group.current!.position.x = Math.sin(t) * 0.7;
    group.current!.rotation.y = Math.cos(t) * 0.75;
  });
  return <group ref={group}>{children}</group>;
}

const SPOTS = [
  { at: [0, -5.6], facing: 0 },
  { at: [-2.9, -4.6], facing: 0.42 },
  { at: [2.9, -4.7], facing: -0.42 },
  { at: [2.6, -9], facing: -0.2 },
] as const;

export default function FloodedOffice({ floor }: { floor: Floor }) {
  const { seed, people, quirk } = floor;
  const paint = useMemo(() => scenery(seed), [seed]);
  return (
    <>
      <Ground make={floorTiles} rough={0.45} />
      <Solid paint={paint} />
      <Kelp seed={seed} />
      <School seed={seed} />
      <Shafts />
      {([[-1.7, 3.3, -4.2], [2, 3.5, -5.6], [-3, 3.6, -8.6], [3.9, 3.3, -9.6], [0.3, 3.7, -10.2]] as const).map((at, i) => (
        <Jellyfish key={i} at={at} phase={i * 1.7} color={(['#ffd0a0', '#ffb0d8', '#b8f0ff'] as const)[(i + seed) % 3]!} />
      ))}
      <Rising at={[-6.9, 1.5, -5.3]} count={10} height={3.6} size={0.075} color="#e6ffff" speed={0.3} spread={0.22} bubbles />
      <Rising at={[4.9, 0, -3.3]} count={9} height={4.6} size={0.06} color="#e6ffff" speed={0.22} spread={0.3} bubbles />
      <Motes count={150} color="#c8fff0" area={[14, 4.6, 12]} size={0.022} seed={seed} />
      {people.map((person, i) => (
        <Inhabitant key={person.id} person={person} quirk={quirk} tall={person.job === 'sellos' ? 2.95 : 2.1} {...SPOTS[i]!}>
          <Station person={person} />
        </Inhabitant>
      ))}
    </>
  );
}
