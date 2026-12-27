import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, Color, ConeGeometry, DoubleSide, type Group, LatheGeometry, MathUtils, Vector2 } from 'three';
import type { Model } from '../../../core/Model';
import { Sign, Solid } from '../../../core/Solid';
import { useDisposable } from '../../../core/useDisposable';
import { Snail } from '../../../creatures/Snail';
import type { Floor, Job, Person } from '../floors';
import { Inhabitant } from '../Inhabitant';
import { dice } from '../../../core/random';
import { Ground, Motes, Rising, scatter, terrain } from '../scenery';

export const GLOW = [0.4, 2.3, -5] as const;

const MOSS = new Color('#4f7d4a');
const TURF = new Color('#6f9a55');
const SLIME = new Color('#a9c4b4');
/** Los rastros de baba hacen de calles. */
const trail = (x: number, z: number) => Math.min(Math.abs(z + 5 - Math.sin(x * 0.5) * 0.7), Math.abs(x - 0.6 - Math.sin(z * 0.45) * 1.4));
const garden = () =>
  terrain(
    60, 90,
    (x, z) => MathUtils.smoothstep(Math.hypot(x, z + 6), 9, 24) * (2.4 + Math.sin(x * 0.4) * 1.5 + Math.cos(z * 0.35) * 1.3) + Math.sin(x * 1.3) * Math.cos(z * 1.1) * 0.05 - 0.05,
    (x, z, out) => {
      out.copy(MOSS).lerp(TURF, 0.5 + 0.5 * Math.sin(x * 1.1 + Math.sin(z)) * Math.cos(z * 0.9));
      out.lerp(SLIME, (1 - MathUtils.smoothstep(trail(x, z), 0.3, 0.75)) * 0.8);
    },
  );

const CAPS = ['#d9503f', '#b04a8a', '#e08a3a', '#5f6fc9'];
const lathe = (points: readonly (readonly [number, number])[], sides = 28) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides);

/** Seta gigante: hace de árbol, y las mayores tienen puerta y ventana. */
function mushroom(m: Model, light: Model | null, [x, z]: readonly [number, number], size: number, color: string, home: boolean, turn: number) {
  if (light) {
    light.group([x, 0, z], [0, turn, 0], (l) => {
      l.add(lathe([[0.2 * size, 1.56 * size], [0.94 * size, 1.5 * size]]), '#ffd9a0');
      if (home) {
        l.cylinder(0.12 * size, 0.05, [0, 1.12 * size, 0.24 * size], '#ffd27a', 0.12 * size, 18, [Math.PI / 2, 0, 0]);
        l.box([0.05, 0.05, 0.05], [0.09 * size, 0.38 * size, 0.42 * size], '#ffe9b0');
      }
    });
    return;
  }
  m.group([x, 0, z], [0, turn, 0], (s) => {
    s.add(lathe([[0.42 * size, -0.1], [0.36 * size, 0.2 * size], [0.26 * size, 0.8 * size], [0.22 * size, 1.3 * size], [0.26 * size, 1.6 * size]]), '#f2e6cf');
    s.add(lathe([[0.96 * size, 1.5 * size], [1.06 * size, 1.44 * size], [1.05 * size, 1.6 * size], [0.86 * size, 1.95 * size], [0.5 * size, 2.22 * size], [0, 2.32 * size]]), color);
    s.add(lathe([[0.34 * size, 1.26 * size], [0.25 * size, 1.36 * size], [0.23 * size, 1.4 * size]], 20), '#e3d2b4');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const t = 0.18 + (i / 11) * 0.72;
      const r = Math.sin((t * Math.PI) / 2);
      s.ball((0.07 + (i % 3) * 0.035) * size, [Math.sin(a) * r * 1 * size, (1.5 + Math.cos((t * Math.PI) / 2) * 0.78) * size, Math.cos(a) * r * 1 * size], '#fff4e0', 0.6);
    }
    if (home) {
      s.box([0.36 * size, 0.62 * size, 0.2 * size], [0, 0, 0.33 * size], '#8a5236', undefined, 0.05);
      s.box([0.26 * size, 0.52 * size, 0.2 * size], [0, 0, 0.345 * size], '#4f7f7a', undefined, 0.04);
      s.cylinder(0.155 * size, 0.04, [0, 1.12 * size, 0.225 * size], '#8a5236', 0.155 * size, 18, [Math.PI / 2, 0, 0]);
      s.cylinder(0.06 * size, 0.55 * size, [0.45 * size, 2 * size, -0.1], '#a0806a', 0.06 * size, 10);
    }
  });
}

const scenery = (seed: number) => {
  const draw = (m: Model, light: boolean) => {
    const roll = dice(seed ^ 23);
    const homes = [[-5.6, -8.3, 1.75], [5.8, -9, 1.95], [-1.7, -11.8, 2.3], [9.2, -13.5, 2.5], [-10, -13, 2.6]] as const;
    for (const [x, z, size] of homes) {
      const at = [x + roll.between(-0.5, 0.5), z + roll.between(-0.5, 0.5)] as const;
      mushroom(m, light ? m : null, at, size * roll.between(0.92, 1.1), roll.pick(CAPS), true, Math.atan2(-at[0], -at[1]));
    }
    for (const [x, z] of scatter(seed, 22, { x: 13, near: 2.6, far: 22, clear: 4.4, gap: 1.3 })) {
      const size = roll.between(0.22, 0.75);
      mushroom(m, light ? m : null, [x, z], size, roll.pick(CAPS), false, roll.between(0, 6));
    }
  };
  const paint = (m: Model) => {
    draw(m, false);
    const roll = dice(seed ^ 29);
    for (const [x, z] of scatter(seed ^ 8, 90, { x: 11, near: 1.8, far: 18, clear: 0, gap: 0.6 })) {
      if (trail(x, z) < 0.9) continue;
      const kind = roll.next();
      if (kind < 0.62) {
        for (let i = 0; i < 5; i++) m.cone(0.035, roll.between(0.3, 0.8), [x + roll.between(-0.13, 0.13), -0.05, z + roll.between(-0.13, 0.13)], roll.pick(['#7fb05a', '#5f9a55', '#94bd62']), 4, [roll.between(-0.35, 0.35), 0, roll.between(-0.35, 0.35)]);
      } else if (kind < 0.8) {
        // Trébol de cuatro hojas: aquí es lo normal.
        const height = roll.between(0.25, 0.5);
        m.cylinder(0.016, height, [x, -0.03, z], '#6fa055', 0.012, 6);
        for (let i = 0; i < 4; i++) m.ball(0.085, [x + Math.sin(i * 1.571) * 0.085, height - 0.02, z + Math.cos(i * 1.571) * 0.085], '#7fbf62', 0.25);
      } else m.ball(roll.between(0.08, 0.24), [x, 0, z], '#9aa39a', 0.65);
    }
    // Parada de caracolbús.
    m.cylinder(0.05, 1.9, [4.1, 0, -3.5], '#8a5236', 0.045, 10);
    m.box([0.62, 0.42, 0.06], [4.1, 1.62, -3.5], '#f2e6cf', [0, -0.45, 0]);
    m.box([1.1, 0.08, 0.36], [4.85, 0.42, -3.3], '#a06a44', [0, -0.45, 0]);
    for (const x of [4.45, 5.25]) m.ball(0.17, [x, 0.22, -3.35 + (x - 4.85) * 0.45], '#e08a3a', 1.2);
  };
  return { paint, glow: (m: Model) => draw(m, true) };
};

/* Lo que cada cual ha construido en su concha; el origen es el centro de la espiral. */
const PLASTER = '#f6ead2';
const WOOD = '#8a5236';

const windowAt = (m: Model, at: readonly [number, number, number], turn: number, size: number) =>
  m.group(at, [0, turn, 0], (w) => {
    w.cylinder(size * 1.28, 0.08, [0, 0, -0.03], WOOD, size * 1.28, 22, [Math.PI / 2, 0, 0]);
    w.box([size * 2, 0.035, 0.05], [0, -0.018, 0.075], WOOD);
    w.box([0.035, size * 2, 0.05], [0, -size, 0.075], WOOD);
    w.box([size * 2.3, 0.06, 0.16], [0, -size * 1.38, 0.09], WOOD);
    for (let i = 0; i < 3; i++) w.ball(0.055, [(i - 1) * size * 0.7, -size * 1.2, 0.13], ['#ff8a7a', '#ffd25a', '#ff8ac0'][i]!);
  });
const paneAt = (m: Model, at: readonly [number, number, number], turn: number, size: number) =>
  m.group(at, [0, turn, 0], (w) => void w.cylinder(size, 0.02, [0, 0, 0.045], '#ffcf73', size, 22, [Math.PI / 2, 0, 0]));

const SIDE = 0.75;
const base = (m: Model) => {
  for (const s of [1, -1]) {
    windowAt(m, [s * SIDE, 0.06, 0], (s * Math.PI) / 2, 0.23);
    // Portal con escalerilla.
    m.group([s * 0.6, -0.72, 0.42], [0, (s * Math.PI) / 2, 0], (d) => {
      d.box([0.42, 0.62, 0.16], [0, 0, 0], WOOD, undefined, 0.07);
      d.box([0.3, 0.5, 0.18], [0, 0.02, 0.01], '#3f7a80', undefined, 0.06);
      d.ball(0.025, [0.09, 0.26, 0.11], '#ffd25a');
    });
  }
};
const baseGlow = (m: Model) => {
  for (const s of [1, -1]) paneAt(m, [s * SIDE, 0.06, 0], (s * Math.PI) / 2, 0.23);
};
const chimney = (m: Model) => {
  m.cylinder(0.13, 0.62, [0, 0.72, -0.38], '#b9705a', 0.12, 12, [-0.2, 0, 0]);
  m.cylinder(0.17, 0.1, [0, 1.3, -0.5], '#8f4f40', 0.17, 12, [-0.2, 0, 0]);
};

const bakery = (m: Model) => {
  base(m);
  chimney(m);
  for (const s of [1, -1]) {
    // Toldo a rayas y mostrador con pan.
    for (let i = 0; i < 7; i++) m.box([0.5, 0.04, 0.17], [s * 0.93, 0.36, -0.51 + i * 0.17], i % 2 ? PLASTER : '#d9503f', [0, 0, -s * 0.42], 0.015);
    m.box([0.34, 0.06, 1], [s * 0.94, -0.36, 0], WOOD);
    for (let i = 0; i < 4; i++) m.add(lathe([[0, -0.12], [0.06, -0.08], [0.075, 0], [0.06, 0.08], [0, 0.12]], 12), i % 2 ? '#e0a050' : '#c97f3a', [s * 0.98, -0.23, -0.36 + i * 0.24], [Math.PI / 2, 0, 0.5]);
  }
  // Un cruasán que se ve desde lejos.
  for (let i = 0; i < 9; i++) {
    const a = -1.25 + (i / 8) * 2.5;
    m.ball(0.17 - Math.abs(i - 4) * 0.026, [0, 1.62 - Math.cos(a) * 0.36 + 0.2, Math.sin(a) * 0.45 + 0.12], i % 2 ? '#d9963f' : '#e6ad58');
  }
};
const lighthouse = (m: Model) => {
  base(m);
  for (let i = 0; i < 5; i++) m.cylinder(0.44 - i * 0.045, 0.42, [0, 0.8 + i * 0.42, -0.05], i % 2 ? '#d9503f' : PLASTER, 0.395 - i * 0.045, 22);
  m.cylinder(0.38, 0.08, [0, 2.9, -0.05], '#4a4a58', 0.38, 22);
  for (let i = 0; i < 10; i++) m.cylinder(0.012, 0.2, [Math.sin(i * 0.628) * 0.35, 2.96, -0.05 + Math.cos(i * 0.628) * 0.35], '#4a4a58', 0.012, 6);
  m.cone(0.28, 0.32, [0, 3.36, -0.05], '#d9503f', 20);
  m.ball(0.05, [0, 3.7, -0.05], '#ffd25a');
  windowAt(m, [0, 1.62, 0.31], 0, 0.1);
};
const lighthouseGlow = (m: Model) => {
  baseGlow(m);
  m.cylinder(0.18, 0.36, [0, 2.98, -0.05], '#fff0b0', 0.18, 16);
  paneAt(m, [0, 1.62, 0.31], 0, 0.1);
};
const post = (m: Model) => {
  base(m);
  chimney(m);
  // Buzón, saca y cartas.
  m.box([0.5, 0.42, 0.7], [0, 0.98, 0.1], '#e8b13a', undefined, 0.12);
  m.box([0.52, 0.05, 0.4], [0, 1.25, 0.1], '#4a3a30');
  m.box([0.03, 0.36, 0.05], [0.28, 1.2, -0.12], '#d9503f');
  m.box([0.03, 0.14, 0.2], [0.28, 1.46, -0.04], '#d9503f');
  for (const s of [1, -1]) {
    m.ball(0.26, [s * 0.86, -0.5, -0.42], '#a87c52', 1.15);
    for (let i = 0; i < 4; i++) m.box([0.03, 0.17, 0.25], [s * (0.8 + i * 0.045), -0.28, -0.5 + i * 0.05], i % 2 ? '#fbf3de' : '#f0c8b8', [0.3 * i, 0, 0.25 * s], 0.006);
  }
};
const attic = (m: Model) => {
  base(m);
  // Planta sobre planta, cada una donde cupo.
  const rooms = [[0.02, 0.86, 0, 0.95, 0.6, 0.08], [0.12, 1.5, -0.06, 0.74, 0.52, -0.12], [-0.08, 2.05, 0.04, 0.56, 0.46, 0.1]] as const;
  rooms.forEach(([x, y, z, w, h, tilt], i) => {
    m.group([x, y, z], [0, tilt * 2, tilt], (r) => {
      r.box([w, h, w], [0, 0, 0], ['#f6ead2', '#a9cfc8', '#f2c8a0'][i]!, undefined, 0.04);
      r.box([w + 0.12, 0.07, w + 0.12], [0, h - 0.02, 0], WOOD);
      for (const s of [1, -1]) r.box([0.04, 0.3, 0.26], [s * (w / 2), 0.12, 0], WOOD);
      if (i === 2) r.cone(0.52, 0.52, [0, h, 0], '#d9503f', 4, [0, Math.PI / 4, 0]);
    });
  });
  m.cylinder(0.05, 0.6, [0.28, 2.6, 0.1], '#8f959e', 0.05, 10);
  // Lo que no cupo dentro va atado por fuera.
  m.box([0.34, 0.5, 0.4], [0.86, -0.42, -0.3], '#c79d6b', [0, 0.2, 0], 0.03);
  m.cylinder(0.02, 0.5, [-0.84, -0.4, -0.3], '#e2b04a', 0.02, 8);
  m.cone(0.2, 0.22, [-0.84, 0.06, -0.3], '#ff9a7a', 16);
};
const atticGlow = (m: Model) => {
  baseGlow(m);
  for (const [x, y, w] of [[0.02, 1.0, 0.95], [0.12, 1.62, 0.74], [-0.08, 2.17, 0.56]] as const) for (const s of [1, -1]) m.box([0.03, 0.22, 0.18], [x + s * (w / 2 + 0.035), y, 0], '#ffcf73', undefined, 0.01);
};

/** Haz del faro, que da vueltas. */
function Beam() {
  const beam = useRef<Group>(null);
  // La luz se apaga con la distancia.
  const cone = useDisposable(() => {
    const geometry = new ConeGeometry(0.62, 5, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 2.6);
    const position = geometry.getAttribute('position');
    const colors = Array.from({ length: position.count }, (_, i) => (position.getZ(i) < 2 ? [1, 0.9, 0.62] : [0, 0, 0])).flat();
    return geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  }, []);
  useFrame(({ clock }) => void (beam.current!.rotation.y = clock.elapsedTime * 0.7));
  return (
    <group ref={beam} position={[0, 3.16, -0.05]}>
      {[0, Math.PI].map((turn) => (
        <group key={turn} rotation-y={turn}>
          <mesh geometry={cone}>
            <meshBasicMaterial vertexColors transparent opacity={0.2} blending={AdditiveBlending} side={DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const HOUSES: Partial<Record<Job, { paint: (m: Model) => void; glow: (m: Model) => void }>> = {
  panaderia: { paint: bakery, glow: baseGlow },
  faro: { paint: lighthouse, glow: lighthouseGlow },
  cartero: { paint: post, glow: baseGlow },
  mudanza: { paint: attic, glow: atticGlow },
};

function Station({ person: { job, seed } }: { person: Person }) {
  const { paint, glow } = HOUSES[job]!;
  return (
    <Snail seed={seed}>
      <Solid paint={paint} glow={glow} />
      {(job === 'panaderia' || job === 'cartero') && <Rising at={[0, 1.4, -0.52]} count={6} height={1.5} size={0.13} color="#f4efe6" speed={0.25} spread={0.1} />}
      {job === 'faro' && <Beam />}
    </Snail>
  );
}

const SPOTS = [
  { at: [-2.5, -5.2], facing: 0.82 },
  { at: [2.7, -5.6], facing: -0.74 },
  { at: [-3.6, -9.2], facing: 0.75 },
  { at: [2.3, -10.2], facing: -1.2 },
] as const;
const TALL: Partial<Record<Job, number>> = { faro: 5.2, mudanza: 4.3 };

export default function SnailTown({ floor }: { floor: Floor }) {
  const { seed, people, quirk, mood } = floor;
  const { paint, glow } = useMemo(() => scenery(seed), [seed]);
  return (
    <>
      <Ground make={garden} rough={0.7} />
      <Solid paint={paint} glow={glow} />
      <group position={[4.1, 0, -3.5]} rotation-y={-0.45}>
        <Sign text="BUS" color="#b5452a" size={[0.5, 0.3]} position={[0, 1.83, 0.045]} />
      </group>
      {mood.stars && (
        <mesh position={[-24, 30, -62]}>
          <sphereGeometry args={[6, 32, 24]} />
          <meshBasicMaterial color="#fff6da" fog={false} toneMapped={false} />
        </mesh>
      )}
      <Motes count={90} color="#e6ff8a" area={[13, 3.6, 12]} size={0.05} seed={seed} drift={0.7} />
      {people.map((person, i) => (
        <Inhabitant key={person.id} person={person} quirk={quirk} tall={TALL[person.job] ?? 3.2} {...SPOTS[i]!}>
          <group scale={0.92}>
            <Station person={person} />
          </group>
        </Inhabitant>
      ))}
    </>
  );
}
