import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { Color, type Group, LatheGeometry, MathUtils, Vector2 } from 'three';
import type { Model } from '../../../core/Model';
import { Solid } from '../../../core/Solid';
import { Orc, type OrcBones, type OrcPose, sit, stand } from '../../../creatures/Orc';
import type { Floor, Job, Person } from '../floors';
import { Inhabitant } from '../Inhabitant';
import { dice } from '../../../core/random';
import { Ground, Motes, Rising, scatter, terrain } from '../scenery';

/** Dónde está la hoguera, que es la luz del sitio. */
export const FIRE = [0, 0.75, -5.6] as const;

const EARTH = new Color('#8a6b48');
const GRASS = new Color('#7c8a46');
const MUD = new Color('#6b4f36');
const field = () =>
  terrain(
    64, 80,
    (x, z) => {
      const far = MathUtils.smoothstep(Math.hypot(x, z + 6), 11, 26);
      return far * (2.2 + Math.sin(x * 0.3) * 1.3 + Math.cos(z * 0.27 + x * 0.1) * 1.4) + Math.sin(x * 1.7) * Math.sin(z * 1.9) * 0.03 - 0.03;
    },
    (x, z, out) => {
      const worn = 1 - MathUtils.smoothstep(Math.hypot(x, (z + 6) * 0.9), 4, 10);
      const patch = 0.5 + 0.5 * Math.sin(x * 1.3 + Math.sin(z * 0.9) * 2) * Math.sin(z * 1.1);
      out.copy(GRASS).lerp(EARTH, Math.min(1, worn + patch * 0.35)).lerp(MUD, worn * patch * 0.6);
    },
  );

const HIDES = ['#a8794c', '#94603e', '#b08e5e', '#87694f'];
const CLOTHS = ['#b5452a', '#d9a441', '#3f6f7a'];

/** Choza de pieles sobre costillas de algo muy grande. */
function hut(m: Model, at: readonly [number, number], turn: number, size: number, hide: string, flag: string) {
  m.group([at[0], 0, at[1]], [0, turn, 0], (h) => {
    h.cylinder(1.75 * size, 1.5 * size, [0, 0, 0], hide, 1.5 * size, 9);
    h.cone(1.85 * size, 1.7 * size, [0, 1.42 * size, 0], hide, 9);
    h.cylinder(1.8 * size, 0.12, [0, 1.38 * size, 0], '#5c3d28', 1.72 * size, 9);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      h.group([Math.sin(a) * 1.72 * size, 0, Math.cos(a) * 1.72 * size], [0, a, 0], (rib) => {
        rib.cylinder(0.075 * size, 1.6 * size, [0, 0, 0], '#ede0c4', 0.055 * size, 8, [-0.1, 0, 0]);
        rib.cylinder(0.055 * size, 2.4 * size, [0, 1.5 * size, -0.13 * size], '#ede0c4', 0.03 * size, 8, [-0.83, 0, 0]);
      });
    }
    // Puerta y parches cosidos.
    h.box([0.95 * size, 1.25 * size, 0.2], [0, 0, 1.6 * size], '#3a2518', undefined, 0.09);
    h.box([0.14, 1.4 * size, 0.24], [-0.55 * size, 0, 1.62 * size], '#5c3d28');
    h.box([0.14, 1.4 * size, 0.24], [0.55 * size, 0, 1.62 * size], '#5c3d28');
    h.box([1.4 * size, 0.16, 0.28], [0, 1.32 * size, 1.62 * size], '#5c3d28', [0, 0, 0.05]);
    h.cylinder(0.04, 1 * size, [0, 2.9 * size, 0], '#5c3d28', 0.03, 8);
    h.box([0.62 * size, 0.36 * size, 0.03], [0.32 * size, 3.45 * size, 0], flag, [0, 0, -0.08], 0.01);
  });
}

const scenery = (seed: number) => {
  const paint = (m: Model) => {
    const roll = dice(seed ^ 77);
    const spots = [[-6.6, -9.8, 0.75], [6.9, -10.4, -0.7], [-1.7, -14.6, 0.12], [-9.5, -15.5, 0.6], [6, -16.5, -0.35]] as const;
    for (const [x, z, turn] of spots) {
      hut(m, [x + roll.between(-0.5, 0.5), z + roll.between(-0.6, 0.6)], turn + roll.between(-0.2, 0.2), roll.between(0.9, 1.2), roll.pick(HIDES), roll.pick(CLOTHS));
    }
    // Empalizada, con cada tronco a su aire.
    for (let i = 0; i < 46; i++) {
      const a = -1.75 + (i / 45) * 3.5;
      const height = roll.between(2.3, 3.1);
      const at = [Math.sin(a) * 15.5, 0, -8 - Math.cos(a) * 12.5] as const;
      m.group(at, [roll.between(-0.05, 0.05), roll.between(0, 1), roll.between(-0.06, 0.06)], (log) => {
        const wood = roll.pick(['#7a5638', '#6b4a30', '#855f40']);
        log.cylinder(0.3, height, [0, 0, 0], wood, 0.27, 8);
        log.cone(0.27, 0.5, [0, height, 0], '#c79d6b', 8);
      });
    }
    // Arco de colmillos a la entrada del poblado.
    for (const side of [-1, 1]) {
      // Tramos encadenados: cada uno empieza donde acaba el anterior, un poco más tumbado.
      let [x, y, lean] = [side * 3.7, -0.1, 0.25];
      for (let i = 0; i < 10; i++) {
        const r = 0.27 - i * 0.025;
        m.cylinder(r, 0.5, [x, y, -11.3], i % 4 === 3 ? '#b5452a' : '#efe2c6', r - 0.02, 12, [0, 0, -side * lean]);
        x += side * Math.sin(lean) * 0.46;
        y += Math.cos(lean) * 0.46;
        lean -= 0.17;
      }
    }
    // Tendedero.
    m.cylinder(0.06, 2.1, [-6.3, 0, -5.6], '#6b4a30', 0.05, 8);
    m.cylinder(0.06, 2.1, [-3.6, 0, -8.6], '#6b4a30', 0.05, 8);
    m.group([-6.3, 1.98, -5.6], [0, 0.84, 0], (line) => {
      line.cylinder(0.012, 4.05, [0, 0, 0], '#e8dcc0', 0.012, 6, [0, 0, -Math.PI / 2]);
      ['#b5452a', '#e8dcc0', '#3f6f7a', '#d9a441'].forEach((color, i) => {
        const x = 0.6 + i * 0.9;
        if (i % 2) {
          // Calcetines, uno distinto del otro.
          line.box([0.16, 0.5, 0.07], [x, -0.52, 0], color, undefined, 0.03);
          line.box([0.32, 0.15, 0.08], [x + 0.08, -0.56, 0], color, undefined, 0.05);
        } else {
          line.box([0.56, 0.68, 0.05], [x, -0.7, 0], color, undefined, 0.02);
          line.box([0.95, 0.2, 0.05], [x, -0.22, 0], color, undefined, 0.02);
        }
      });
    });
    for (const [x, z] of scatter(seed ^ 5, 34, { x: 12, near: 3, far: 18, clear: 3.6, gap: 0.9 })) {
      const kind = roll.next();
      if (kind < 0.55) {
        for (let i = 0; i < 6; i++) m.cone(0.045, roll.between(0.25, 0.5), [x + roll.between(-0.14, 0.14), 0, z + roll.between(-0.14, 0.14)], roll.pick(['#8c9a4c', '#74843c']), 4, [roll.between(-0.4, 0.4), 0, roll.between(-0.4, 0.4)]);
      } else if (kind < 0.85) m.ball(roll.between(0.15, 0.42), [x, 0.06, z], '#8f8a84', 0.7);
      else {
        m.cylinder(0.32, 0.7, [x, 0, z], '#7a5236', 0.32, 14);
        for (const y of [0.12, 0.5]) m.cylinder(0.335, 0.06, [x, y, z], '#4c4a50', 0.335, 14);
      }
    }
    // Montañas.
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3;
      m.cone(roll.between(9, 14), roll.between(11, 20), [Math.sin(a) * 52, -2, -Math.cos(a) * 52], '#7d7690', 6, [0, roll.between(0, 2), 0]);
    }
    // Troncos alrededor del fuego.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      m.ball(0.17, [Math.sin(a) * 0.86, 0.06, FIRE[2] + Math.cos(a) * 0.86], '#77736f', 0.8);
      m.cylinder(0.08, 0.72, [Math.sin(a) * 0.56, 0.08, FIRE[2] + Math.cos(a) * 0.56], '#4a3222', 0.07, 8, [Math.cos(a) * -1.15, 0, Math.sin(a) * 1.15]);
    }
  };
  const glow = (m: Model) => {
    const roll = dice(seed ^ 78);
    // Farolillos de calabaza en la empalizada.
    for (let i = 0; i < 7; i++) {
      const a = -1.1 + (i / 6) * 2.2;
      m.ball(0.17, [Math.sin(a) * 14.6, roll.between(2, 2.5), -8 - Math.cos(a) * 11.7], '#ffb04a', 0.85);
    }
  };
  return { paint, glow };
};

function Fire() {
  const flames = useRef<Group>(null);
  useFrame(({ clock }) => {
    flames.current!.children.forEach((flame, i) => {
      const t = clock.elapsedTime * (5 + (i % 3)) + i * 1.7;
      flame.scale.set(0.85 + Math.sin(t * 1.3) * 0.16, 0.8 + Math.sin(t) * 0.22 + Math.sin(t * 2.3) * 0.1, 1);
      flame.rotation.z = Math.sin(t * 0.7) * 0.12;
    });
  });
  const colors = useMemo(() => [new Color(2.2, 0.62, 0.1), new Color(2.6, 1.1, 0.2), new Color(3, 2, 0.6)], []);
  return (
    <group ref={flames} position={[0, 0.08, FIRE[2]]}>
      {Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4;
        const reach = 0.42 * (1 - i / 14);
        return (
          <mesh key={i} position={[Math.sin(a) * reach, 0.26, Math.cos(a) * reach]}>
            <coneGeometry args={[0.13, 0.6, 7]} />
            <meshBasicMaterial color={colors[i % 3]} toneMapped={false} transparent opacity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

const POT = [[0, 0], [0.3, 0.02], [0.5, 0.16], [0.6, 0.38], [0.57, 0.6], [0.5, 0.7], [0.57, 0.76], [0.55, 0.8], [0.46, 0.72], [0.46, 0.6], [0, 0.6]].map(([x, y]) => new Vector2(x, y));
const cauldron = (m: Model) => {
  m.add(new LatheGeometry(POT, 30), '#3b3a42', [0, 0.5, 0]);
  for (const a of [0.5, 2.6, 4.7]) m.cylinder(0.05, 0.62, [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], '#3b3a42', 0.06, 8);
  m.cylinder(0.45, 0.03, [0, 1.13, 0], '#8fae3e', 0.45, 28);
  // Un hueso y la famosa piedra.
  m.cylinder(0.035, 0.4, [-0.15, 1.12, 0.12], '#f2e6cc', 0.035, 8, [0, 0.4, 0.75]);
  m.ball(0.06, [-0.42, 1.42, 0.12], '#f2e6cc');
  m.ball(0.13, [0.2, 1.16, 0.1], '#9b9690', 0.8);
};
const stick = (length: number, radius: number, color: string) => (m: Model) => void m.cylinder(radius, length, [0, 0, 0], color, radius * 0.9, 8);
const ladle = (m: Model) => {
  stick(0.95, 0.024, '#8a5a34')(m);
  m.ball(0.09, [0, 0, 0], '#6b4428', 0.7);
};
const drumStick = (m: Model) => {
  stick(0.42, 0.018, '#c79d6b')(m);
  m.ball(0.05, [0, 0.42, 0], '#efe2c6');
};
const drum = (m: Model) => {
  m.cylinder(0.24, 0.68, [0, 0, 0], '#94452e', 0.33, 20);
  m.cylinder(0.34, 0.05, [0, 0.66, 0], '#f0dfba', 0.33, 20);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    m.cylinder(0.014, 0.66, [Math.sin(a) * 0.25, 0.02, Math.cos(a) * 0.25], '#efe2c6', 0.014, 6, [Math.cos(a) * 0.14, 0, -Math.sin(a) * 0.14 + (i % 2 ? 0.12 : -0.12)]);
  }
};
const log = (m: Model) => {
  m.cylinder(0.27, 1.5, [-0.75, 0.25, 0], '#6b4a30', 0.25, 12, [0, 0, -Math.PI / 2]);
  m.cylinder(0.2, 1.52, [-0.76, 0.25, 0], '#c79d6b', 0.2, 12, [0, 0, -Math.PI / 2]);
};
const rockingChair = (m: Model) => {
  m.box([0.86, 0.08, 0.72], [0, 0.44, 0], '#7a4f30');
  for (const x of [-0.4, 0.4]) {
    m.box([0.07, 0.48, 0.07], [x, 0, 0.28], '#6b4428');
    m.box([0.07, 1.5, 0.07], [x, 0, -0.34], '#6b4428', [-0.12, 0, 0]);
    m.box([0.08, 0.06, 0.8], [x * 1.12, 0.8, 0], '#7a4f30');
    m.box([0.07, 0.32, 0.07], [x * 1.12, 0.5, 0.3], '#6b4428');
    for (let i = 0; i < 7; i++) {
      const z = -0.6 + i * 0.2;
      m.box([0.07, 0.06, 0.23], [x, z * z * 0.24 - 0.02, z], '#6b4428', [-z * 0.48, 0, 0]);
    }
  }
  for (let i = 0; i < 4; i++) m.box([0.8, 0.1, 0.05], [0, 0.75 + i * 0.2, -0.44 - i * 0.024], '#7a4f30', [-0.12, 0, 0]);
};
/** La bufanda del dragón: baja del regazo y da vueltas por el suelo. */
const scarf = (m: Model) => {
  const colors = ['#c9483a', '#f0d9a0', '#3f7a80'];
  let [x, z, a] = [0.1, 0.62, 0.2];
  for (let i = 0; i < 4; i++) m.box([0.36, 0.2, 0.05], [0.04, 0.68 - i * 0.18, 0.55 + i * 0.025], colors[i % 3]!, [-0.15, 0, 0], 0.02);
  for (let i = 0; i < 34; i++) {
    m.box([0.36, 0.045, 0.17], [x, 0.02 + (i % 2) * 0.004, z], colors[(i + 1) % 3]!, [0, a, 0], 0.02);
    x += Math.sin(a) * 0.15;
    z += Math.cos(a) * 0.15;
    a += Math.sin(i * 0.32) * 0.36 + 0.05;
  }
  m.ball(0.15, [0.62, 0.14, 0.45], '#3f7a80');
};
const anvil = (m: Model) => {
  m.cylinder(0.36, 0.5, [0, 0, 0], '#7a5638', 0.34, 12);
  m.cylinder(0.31, 0.02, [0, 0.5, 0], '#c79d6b', 0.31, 12);
  m.box([0.34, 0.1, 0.26], [0, 0.51, 0], '#4c4d57');
  m.box([0.2, 0.14, 0.18], [0, 0.6, 0], '#4c4d57');
  m.box([0.62, 0.13, 0.27], [0, 0.73, 0], '#6a6c78', undefined, 0.03);
  m.cone(0.11, 0.34, [0.3, 0.79, 0], '#6a6c78', 12, [0, 0, -Math.PI / 2]);
};
const hammer = (m: Model) => {
  m.cylinder(0.026, 0.56, [0, -0.12, 0], '#8a5a34', 0.026, 8);
  m.box([0.15, 0.17, 0.32], [0, 0.4, 0], '#5a5c68', undefined, 0.03);
};
const teapot = (m: Model) => {
  m.ball(0.14, [0, 0.1, 0], '#c9703a', 0.85);
  m.ball(0.035, [0, 0.24, 0], '#e2a04a');
  m.cylinder(0.035, 0.2, [0.1, 0.08, 0], '#c9703a', 0.018, 8, [0, 0, -0.8]);
};
const spear = (m: Model) => {
  m.cylinder(0.026, 2.3, [0, -1, 0], '#8a5a34', 0.024, 8);
  m.cone(0.09, 0.42, [0, 1.3, 0], '#b9bec8', 4);
  m.cylinder(0.05, 0.1, [0, 1.22, 0], '#b5452a', 0.05, 8);
  m.box([0.05, 0.36, 0.03], [0.05, 0.9, 0], '#b5452a', [0, 0, 0.2]);
};
const shield = (m: Model) => {
  m.cylinder(0.46, 0.07, [0, 0, 0], '#7a4f30', 0.42, 20);
  m.cylinder(0.48, 0.04, [0, 0, 0], '#8f949e', 0.48, 20);
  m.ball(0.12, [0, 0.08, 0], '#b9bec8', 0.7);
  for (let i = 0; i < 6; i++) m.ball(0.03, [Math.sin(i * 1.047) * 0.39, 0.06, Math.cos(i * 1.047) * 0.39], '#d8a94a');
};
const helmet = (m: Model) => {
  m.cylinder(0.185, 0.07, [0, 0.3, 0], '#6a6c78', 0.18, 20);
  m.ball(0.18, [0, 0.34, 0], '#8f949e', 0.85);
  for (const s of [-1, 1]) {
    m.cylinder(0.05, 0.17, [s * 0.15, 0.36, 0], '#efe2c6', 0.036, 10, [0, 0, -s * 1.1]);
    m.cone(0.037, 0.24, [s * 0.29, 0.43, 0], '#efe2c6', 10, [0, 0, -s * 0.3]);
  }
};
const sword = (m: Model) => {
  m.cylinder(0.03, 0.2, [0, -0.1, 0], '#6b4428', 0.03, 8);
  m.box([0.26, 0.05, 0.06], [0, 0.1, 0], '#8a5a34');
  m.box([0.09, 0.62, 0.03], [0, 0.14, 0], '#d9b07a', undefined, 0.012);
};
const glasses = (
  <group position={[0, 0.222, 0.182]}>
    {[-0.069, 0.069].map((x) => (
      <mesh key={x} position-x={x}>
        <torusGeometry args={[0.046, 0.006, 8, 24]} />
        <meshStandardMaterial color="#e2b04a" metalness={0.8} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

type Side = 'L' | 'R';
const arm = (bones: OrcBones, side: Side, raise: number, out: number, bend: number, turn = 0) => {
  const s = side === 'L' ? 1 : -1;
  bones[`arm${side}`].rotation.set(-raise, turn * s, out * s);
  bones[`elbow${side}`].rotation.set(-bend, 0, 0);
};

const TAU = Math.PI * 2;
/** Golpe de martillo: sube despacio, baja de golpe y rebota. De 0, arriba, a 1, abajo. */
export const strike = (time: number, period: number) => {
  const t = (time / period) % 1;
  if (t < 0.55) return 1 - MathUtils.smoothstep(t, 0, 0.55);
  if (t < 0.66) return ((t - 0.55) / 0.11) ** 2;
  return 1 - Math.sin(((t - 0.66) / 0.34) * Math.PI) * 0.06;
};

const POSES: Partial<Record<Job, OrcPose>> = {
  cocina: (b, t) => {
    stand(b);
    const a = t * 1.9;
    b.torso.rotation.set(0.13, Math.sin(a) * 0.09, Math.cos(a) * 0.03);
    arm(b, 'R', 0.72 + Math.sin(a) * 0.12, 0.14, 0.95 + Math.sin(a) * 0.14, 0.32 + Math.cos(a) * 0.2);
    arm(b, 'L', 0.12, 0.62, 1.35, -0.6);
    // De vez en cuando prueba la sopa con la mirada.
    b.head.rotation.set(0.2 + Math.sin(t * 0.5) * 0.12, Math.sin(t * 0.37) * 0.3, 0);
  },
  tambor: (b, t) => {
    sit(b, 0.5);
    const beat = (side: number) => strike(t + side * 0.35, 0.7);
    b.torso.rotation.set(0.12, Math.sin(t * TAU / 1.4) * 0.12, 0);
    arm(b, 'L', 0.95 + (1 - beat(0)) * 0.7, 0.2, 0.75, -0.28);
    arm(b, 'R', 0.95 + (1 - beat(1)) * 0.7, 0.2, 0.75, -0.28);
    b.head.rotation.set(Math.abs(Math.sin((t * Math.PI) / 0.7)) * 0.22 - 0.08, Math.sin(t * 1.1) * 0.2, 0);
  },
  abuela: (b, t) => {
    sit(b, 0.5);
    b.torso.rotation.set(0.02, 0, 0);
    const knit = Math.sin(t * 7);
    arm(b, 'L', 0.55 + knit * 0.04, 0.12, 1.25, -0.45);
    arm(b, 'R', 0.55 - knit * 0.04, 0.12, 1.25, -0.45);
    // Mira la labor y, a ratos, por encima de las gafas.
    const peek = MathUtils.smoothstep(Math.sin(t * 0.45), 0.35, 0.6);
    b.head.rotation.set(0.38 - peek * 0.42, peek * 0.25, 0);
  },
  herreria: (b, t) => {
    stand(b);
    const hit = strike(t, 1.5);
    b.torso.rotation.set(0.08 + hit * 0.2, -0.18 + hit * 0.22, 0);
    arm(b, 'R', 2.35 - hit * 1.5, 0.15, 1.25 - hit * 0.72, 0.18);
    arm(b, 'L', 0.62, 0.1, 0.9, -0.12);
    b.head.rotation.set(0.24, 0.1 - hit * 0.12, 0);
  },
  cria: (b, t) => {
    stand(b);
    const jump = Math.abs(Math.sin(t * 3.4));
    b.body.position.y = jump * 0.34;
    b.torso.rotation.set(0, Math.sin(t * 1.7) * 0.25, 0);
    arm(b, 'R', 2.5 + Math.sin(t * 6.8) * 0.35, 0.3, 0.4);
    arm(b, 'L', 0.3 + jump * 0.6, 0.55 + jump * 0.5, 0.5);
    b.legL.rotation.x = -0.1 - jump * 0.6;
    b.legR.rotation.x = -0.1 - jump * 0.35;
    b.kneeL.rotation.x = 0.1 + jump * 0.9;
    b.kneeR.rotation.x = 0.1 + jump * 0.6;
    b.head.rotation.set(-0.12, Math.sin(t * 1.3) * 0.25, Math.sin(t * 3.4) * 0.08);
  },
  guardia: (b, t) => {
    stand(b);
    // Se va durmiendo y se despierta de un respingo.
    const nap = (t % 6) / 6;
    const drowsy = nap < 0.86 ? MathUtils.smoothstep(nap, 0.2, 0.84) : 0;
    b.torso.rotation.set(drowsy * 0.16, 0.08, drowsy * -0.1);
    b.head.rotation.set(drowsy * 0.62 + Math.sin(t * 1.6) * 0.02, (1 - drowsy) * Math.sin(t * 1.4) * 0.35, drowsy * 0.1);
    arm(b, 'R', 0.62, 0.3, 1.3, -0.1);
    arm(b, 'L', 0.22, 0.24, 0.5, 0.1);
  },
};

function Rocking({ children }: { children: ReactNode }) {
  const chair = useRef<Group>(null);
  useFrame(({ clock }) => void (chair.current!.rotation.x = Math.sin(clock.elapsedTime * 1.5) * 0.085));
  return <group ref={chair}>{children}</group>;
}

/** Chispas que saltan del yunque con cada golpe. */
function Sparks({ seed }: { seed: number }) {
  const group = useRef<Group>(null);
  const hot = useMemo(() => new Color(3, 1.7, 0.5), []);
  useFrame(({ clock }) => {
    const since = (((clock.elapsedTime + (seed % 100)) / 1.5) % 1) - 0.66;
    group.current!.visible = since > 0 && since < 0.26;
    group.current!.children.forEach((spark, i) => {
      const t = since * 1.5;
      const a = i * 2.4;
      const speed = 1.1 + (i % 4) * 0.35;
      spark.position.set(Math.sin(a) * speed * t, (1.6 + (i % 3) * 0.5) * t - 5 * t * t, Math.cos(a) * speed * t);
    });
  });
  return (
    <group ref={group} position={[0, 0.98, 0.66]}>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.016, 6, 5]} />
          <meshBasicMaterial color={hot} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Cada oficio, con su orco y sus trastos. */
function Station({ person: { job, seed } }: { person: Person }) {
  const pose = POSES[job]!;
  switch (job) {
    case 'cocina':
      return (
        <group position={[0.62, 0, -0.98]} rotation-y={-0.32}>
          <Orc seed={seed} pose={pose} top="apron" topColor="#e8dcc0" hair="moño"
            right={<group rotation={[2.75, 0, 0.1]}><Solid paint={ladle} /></group>} />
        </group>
      );
    case 'tambor':
      return (
        <>
          <Solid paint={log} />
          <group position={[0, 0, 0.72]}><Solid paint={drum} /></group>
          <Orc seed={seed} pose={pose} hair="cresta"
            left={<group rotation-x={1.75}><Solid paint={drumStick} shadow={false} /></group>}
            right={<group rotation-x={1.75}><Solid paint={drumStick} shadow={false} /></group>} />
        </>
      );
    case 'abuela':
      return (
        <>
          <Rocking>
            <Solid paint={rockingChair} />
            <Orc seed={seed} pose={pose} hair="abuela" hairColor="#dcd8d0" beard={false} top="shawl" topColor="#8f4a78" onHead={glasses}
              left={<group rotation={[0.9, 0, 0.9]}><Solid paint={stick(0.4, 0.011, '#e8dcc0')} shadow={false} /></group>}
              right={<group rotation={[0.9, 0, -0.9]}><Solid paint={stick(0.4, 0.011, '#e8dcc0')} shadow={false} /></group>} />
          </Rocking>
          <Solid paint={scarf} />
        </>
      );
    case 'herreria':
      return (
        <>
          <group position={[0, 0, 0.7]}><Solid paint={anvil} /></group>
          <group position={[-0.02, 0.86, 0.68]} scale={0.8}><Solid paint={teapot} /></group>
          <Sparks seed={seed} />
          <Orc seed={seed} pose={pose} top="apron" topColor="#6b4a34" hair="trenzas" beard
            right={<group rotation-x={1.6}><Solid paint={hammer} /></group>} />
        </>
      );
    case 'cria':
      return (
        <group scale={0.56}>
          <Orc seed={seed} pose={pose} hair="cria" beard={false} top="none"
            right={<group rotation-x={0.5}><Solid paint={sword} /></group>} />
        </group>
      );
    default:
      return (
        <Orc seed={seed} pose={pose} pauldrons hair="rapado"
          onHead={<Solid paint={helmet} />}
          right={<group rotation-x={1.92}><Solid paint={spear} /></group>}
          left={<group position={[0.12, 0.06, 0.03]} rotation={[0, 0, -Math.PI / 2]}><Solid paint={shield} /></group>} />
      );
  }
}

/** Sitios junto al fuego: el primero es el de la cocina. */
const SPOTS = [
  { at: [0, -5.6], facing: 0 },
  { at: [-2.75, -4.7], facing: 0.55 },
  { at: [2.7, -4.8], facing: -0.5 },
  { at: [-2.5, -8.6], facing: 0.25 },
  { at: [2.9, -8.5], facing: -0.3 },
] as const;

const TALL: Partial<Record<Job, number>> = { cria: 1.65, abuela: 2.05, tambor: 2.15, guardia: 2.45 };

export default function OrcVillage({ floor }: { floor: Floor }) {
  const { seed, people, quirk } = floor;
  const { paint, glow } = useMemo(() => scenery(seed), [seed]);
  return (
    <>
      <Ground make={field} />
      <Solid paint={paint} glow={glow} />
      <Fire />
      <group position={[0, 0, FIRE[2]]}>
        <Solid paint={cauldron} />
      </group>
      <Rising at={[0, 1.25, FIRE[2]]} count={7} height={2} size={0.15} color="#a89c90" speed={0.2} spread={0.1} />
      <Motes count={70} color="#ff9a3c" area={[9, 4.5, 9]} size={0.04} seed={seed} drift={0.8} />
      {people.map((person, i) => (
        <Inhabitant key={person.id} person={person} quirk={quirk} tall={TALL[person.job] ?? 2.45} {...SPOTS[i]!}>
          <Station person={person} />
        </Inhabitant>
      ))}
    </>
  );
}
