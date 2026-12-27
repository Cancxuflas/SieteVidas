import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
import { build, type Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { Sign, Solid } from '../../core/Solid';
import { useDisposable } from '../../core/useDisposable';
import { ONLOOKERS } from '../../creatures/onlookers';
import { BAR, CUP, GUEST, STEP } from './layout';

const CREAM = '#fdf3e0';
const BLUE = '#3f86b5';
const SKY = '#4f9fd6';
const WOOD = '#d9a066';
const DARK = '#9a6238';
const GOLD = '#dcab4c';
const LEAF = '#4f9a62';
const BACK = -7.6;
const BAYS = [-5, -2.5, 0, 2.5, 5] as const;

/** Mesas del fondo, con quién se sienta en cada una. */
const TABLES = [
  { at: [-3.7, -4.1], fans: [6, 9] },
  { at: [3.7, -4.1], fans: [4, 0] },
  { at: [-1.55, -5.7], fans: [2, 7] },
  { at: [1.6, -5.7], fans: [10, 11] },
] as const;
const FANS = TABLES.flatMap(({ at: [x, z], fans }) => fans.map((fan, i) => ({ fan, x: x + (i ? 0.78 : -0.78), z, turn: (i ? -1 : 1) * 0.75 })));

const mug = (m: Model, x: number, y: number, z: number, color: string) => {
  m.cylinder(0.075, 0.13, [x, y, z], color, 0.09, 20).add(new TorusGeometry(0.042, 0.013, 8, 16), color, [x + 0.095, y + 0.065, z]);
};
const plant = (m: Model, x: number, y: number, z: number, size = 1) => {
  m.cylinder(0.15 * size, 0.26 * size, [x, y, z], '#d2744a', 0.2 * size, 24);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    m.add(new SphereGeometry(0.2 * size, 12, 8).scale(0.3, 0.09, 1).translate(0, 0, 0.16 * size), i % 3 ? LEAF : '#6fb878', [x, y + 0.27 * size, z], [-0.35 - (i % 4) * 0.27, a, 0]);
  }
};

const paint = (m: Model) => {
  // Suelo de baldosas en dos tonos.
  m.box([14.4, 0.1, 13], [0, -0.14, -2.4], '#b9855a', undefined, 0.01);
  for (let i = -9; i < 9; i++) for (let j = -10; j < 3; j++) m.box([0.785, 0.05, 0.785], [i * 0.8 + 0.4, -0.05, j * 0.8 + 0.4], (i + j) % 2 ? '#fbeed6' : '#9cc9e2', undefined, 0.012);

  // Cristalera del fondo: zócalo, pilares y dintel.
  m.box([14.4, 0.95, 0.34], [0, 0, BACK], CREAM, undefined, 0.03).box([14.4, 0.1, 0.5], [0, 0.95, BACK + 0.06], WOOD, undefined, 0.03).box([14.4, 1.5, 0.34], [0, 4.35, BACK], CREAM, undefined, 0.03);
  for (const x of [-6.25, -3.75, -1.25, 1.25, 3.75, 6.25]) m.box([0.24, 3.5, 0.3], [x, 0.95, BACK], CREAM, undefined, 0.04);
  for (const x of BAYS) m.box([2.3, 0.07, 0.12], [x, 3.4, BACK], CREAM, undefined, 0.02).box([0.07, 2.4, 0.12], [x, 1, BACK], CREAM, undefined, 0.02);
  // Toldo de rayas por dentro.
  for (let i = 0; i < 24; i++) {
    const x = (i - 11.5) * 0.58;
    m.box([0.58, 0.07, 1.15], [x, 4.28, BACK + 0.6], i % 2 ? SKY : '#fffaf0', [0.5, 0, 0], 0.01);
    m.add(new CylinderGeometry(0.29, 0.29, 0.05, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), i % 2 ? SKY : '#fffaf0', [x, 4.02, BACK + 1.13]);
  }

  // Paredes laterales, con tablas azules hasta media altura.
  for (const s of [-1, 1]) {
    m.box([0.3, 5.9, 10.4], [s * 7.1, 0, -2.6], CREAM, undefined, 0.02).box([0.14, 1.7, 10.2], [s * 6.9, 0, -2.6], BLUE, undefined, 0.02).box([0.24, 0.1, 10.2], [s * 6.88, 1.7, -2.6], WOOD, undefined, 0.03);
    for (let i = 0; i < 15; i++) m.box([0.03, 1.6, 0.05], [s * 6.82, 0.05, -7.1 + i * 0.68], '#2f6f9f', undefined, 0.01);
  }

  // Estante de tazas a la izquierda y máquina de café debajo.
  m.group([-5.35, 0, -1.6], [0, 0.95, 0], (corner) => {
    corner.box([2.6, 1, 0.8], [0, 0, 0], WOOD, undefined, 0.04).box([2.7, 0.08, 0.9], [0, 1, 0], '#fffaf0', undefined, 0.03);
    corner.box([1.5, 0.82, 0.62], [-0.3, 1.2, 0], '#c4473a', undefined, 0.12).box([1.56, 0.12, 0.68], [-0.3, 1.96, 0], '#d9dde4', undefined, 0.05).box([1.4, 0.08, 0.5], [-0.3, 1.08, 0.12], '#8c95a3', undefined, 0.03);
    for (const x of [-0.7, 0.1]) corner.cylinder(0.1, 0.1, [x, 1.42, 0.36], '#d9dde4', 0.1, 20).cylinder(0.022, 0.3, [x, 1.44, 0.4], '#2f2622', 0.03, 12, [Math.PI / 2 - 0.2, 0, 0]);
    corner.cylinder(0.11, 0.03, [-0.3, 1.74, 0.31], '#fffaf0', 0.11, 28, [Math.PI / 2, 0, 0]).box([0.012, 0.08, 0.01], [-0.3, 1.74, 0.345], '#c4473a', [0, 0, 0.5], 0.003);
    for (let i = 0; i < 5; i++) mug(corner, -0.85 + i * 0.27, 2.08, 0, [CREAM, SKY, '#f0b94e', '#e88ab0', CREAM][i]!);
    mug(corner, 0.8, 1.08, 0.1, SKY);
    mug(corner, 1.05, 1.08, -0.1, '#f0b94e');
  });
  // Vitrina de bollos a la derecha.
  m.group([5.35, 0, -1.6], [0, -0.95, 0], (corner) => {
    corner.box([2.6, 1, 0.8], [0, 0, 0], WOOD, undefined, 0.04).box([2.7, 0.08, 0.9], [0, 1, 0], '#fffaf0', undefined, 0.03);
    for (const [row, y] of [[0, 1.16], [1, 1.62]] as const) {
      corner.box([2.2, 0.04, 0.6], [0, y - 0.05, 0], '#e9f2f6', undefined, 0.01);
      for (let i = 0; i < 6; i++) {
        const x = -0.9 + i * 0.36;
        if ((i + row) % 3 === 0) corner.add(new TorusGeometry(0.09, 0.05, 12, 24), '#e87aa4', [x, y + 0.04, 0.06], [Math.PI / 2, 0, 0]);
        else if ((i + row) % 3 === 1) for (let k = 0; k < 5; k++) corner.ball(0.055 - Math.abs(k - 2) * 0.01, [x - 0.1 + k * 0.05, y + 0.03 + (2 - Math.abs(k - 2)) * 0.012, 0.06 + Math.abs(k - 2) * 0.02], '#d98f42');
        else corner.cylinder(0.07, 0.09, [x, y - 0.03, 0.06], '#8fb8d0', 0.09, 18).ball(0.095, [x, y + 0.08, 0.06], '#a8653a', 0.7);
      }
    }
    for (const s of [-1, 1]) corner.box([0.05, 1, 0.62], [s * 1.12, 1.08, 0], WOOD, undefined, 0.015);
    corner.box([2.32, 0.06, 0.68], [0, 2.06, 0], WOOD, undefined, 0.02);
    plant(corner, 0.7, 2.12, 0, 0.9);
  });

  // La barra, vista desde dentro, con un escalón para la fila de atrás.
  const depth = BAR.front - BAR.back;
  const middle = (BAR.front + BAR.back) / 2;
  m.box([BAR.half * 2, 0.09, depth], [0, BAR.top - 0.09, middle], WOOD, undefined, 0.04).box([BAR.half * 2 - 0.2, BAR.top - 0.09, depth - 0.3], [0, 0, middle - 0.06], BLUE, undefined, 0.03);
  for (let i = 0; i < 6; i++) m.box([BAR.half * 2 - 0.05, 0.004, 0.012], [0, BAR.top - 0.001, BAR.back + 0.2 + i * 0.2], '#c08a52', undefined, 0.001);
  for (const s of [-1, 1]) m.box([1.92, STEP, 0.38], [s * 1.5, BAR.top - 0.005, -0.18], CREAM, undefined, 0.03).box([1.94, 0.025, 0.4], [s * 1.5, BAR.top + STEP - 0.025, -0.18], DARK, undefined, 0.01);
  // Posavasos y paño.
  m.cylinder(0.42, 0.03, [CUP[0], BAR.top, CUP[2]], DARK, 0.42, 48).add(new TorusGeometry(0.4, 0.012, 10, 56), GOLD, [CUP[0], BAR.top + 0.028, CUP[2]], [Math.PI / 2, 0, 0]);
  m.box([0.44, 0.014, 0.26], [0.62, BAR.top, 0.72], '#fffaf0', [0, 0.3, 0], 0.005).box([0.44, 0.017, 0.03], [0.62, BAR.top, 0.72], '#c4473a', [0, 0.3, 0], 0.005);

  // Taburete del cliente.
  m.cylinder(0.5, 0.05, [GUEST[0], 0, GUEST[2]], DARK, 0.46, 40).cylinder(0.07, GUEST[1] - 0.15, [GUEST[0], 0.05, GUEST[2]], GOLD).cylinder(0.52, 0.12, [GUEST[0], GUEST[1] - 0.12, GUEST[2]], '#c4473a', 0.52, 48);
  m.add(new TorusGeometry(0.52, 0.018, 10, 56), GOLD, [GUEST[0], GUEST[1] - 0.1, GUEST[2]], [Math.PI / 2, 0, 0]);

  // Mesas y sillas.
  for (const { at: [x, z] } of TABLES) {
    m.cylinder(0.34, 0.05, [x, 0, z], DARK, 0.3, 32).cylinder(0.05, 0.78, [x, 0.04, z], DARK).cylinder(0.56, 0.06, [x, 0.8, z], '#fffaf0', 0.56, 44).add(new TorusGeometry(0.56, 0.022, 10, 48), WOOD, [x, 0.83, z], [Math.PI / 2, 0, 0]);
    mug(m, x - 0.25, 0.86, z + 0.1, SKY);
    mug(m, x + 0.22, 0.86, z - 0.05, '#f0b94e');
    m.cylinder(0.035, 0.16, [x + 0.02, 0.86, z - 0.22], '#bfe2f2', 0.045, 16).ball(0.06, [x + 0.02, 1.08, z - 0.22], '#e87aa4');
    for (const s of [-1, 1]) m.cylinder(0.3, 0.06, [x + s * 0.78, 0.48, z], SKY, 0.3, 32).cylinder(0.05, 0.48, [x + s * 0.78, 0, z], DARK, 0.05, 14).cylinder(0.22, 0.04, [x + s * 0.78, 0, z], DARK, 0.2, 24);
  }
  plant(m, -6.2, 0, -6.6, 2);
  plant(m, 6.2, 0, -6.6, 2);

  // Banderines de lado a lado.
  for (let i = 0; i < 21; i++) {
    const t = i / 20;
    const y = 4.75 - Math.sin(t * Math.PI) * 0.6;
    m.cone(0.16, 0.3, [-6.4 + t * 12.8, y - 0.3, -3.4], ['#e0584a', '#f0b94e', SKY, '#5fb0a0'][i % 4]!, 3, [Math.PI, 0.5, 0]);
  }
  // Lámparas.
  for (const x of [-2.4, 2.4]) m.cylinder(0.014, 1.4, [x, 4, -1.9], DARK, 0.014, 8).cone(0.42, 0.32, [x, 3.72, -1.9], SKY, 36).cylinder(0.43, 0.03, [x, 3.7, -1.9], '#fffaf0', 0.43, 36);
  // Pizarra.
  m.box([1.9, 1.15, 0.08], [-6.86, 2.5, -4.6], DARK, [0, Math.PI / 2, 0], 0.03).box([1.72, 0.97, 0.05], [-6.8, 2.59, -4.6], '#2c3f3a', [0, Math.PI / 2, 0], 0.01);
};

/** Lo de fuera: cielo, mar, un velero y el sol, a plena luz. */
const outside = (m: Model) => {
  ['#5aa5d0', '#69b0d6', '#7cbcdb', '#92c9de', '#aed4da'].forEach((color, i) => m.box([26, 1.1, 0.1], [0, 5.2 - i * 0.9, -13], color, undefined, 0.01));
  m.cylinder(0.75, 0.05, [-3.4, 3.7, -12.9], '#f6e6a8', 0.75, 48, [Math.PI / 2, 0, 0]);
  ['#2f86b0', '#3b93b8', '#4fa3c2', '#6cb5cb'].forEach((color, i) => m.box([26, 0.5, 0.1], [0, 1.2 - i * 0.42, -12.8 + i * 0.3], color, undefined, 0.01));
  for (const [x, y, s] of [[2.6, 3.9, 1], [5.6, 3.4, 0.7], [-6.4, 3.3, 0.8]] as const) for (let i = 0; i < 4; i++) m.add(new SphereGeometry(0.42 * s, 16, 10).scale(1.2, 0.7, 0.2), '#d3e3ea', [x + (i - 1.5) * 0.48 * s, y + (i % 2) * 0.16 * s, -12.7]);
};
const boat = (m: Model) => {
  m.box([0.9, 0.18, 0.1], [0, 0, 0], '#c4473a', undefined, 0.05).box([0.03, 1, 0.03], [0, 0.15, 0], '#7a4a2a', undefined, 0.01).cone(0.36, 0.8, [0.2, 0.25, 0], '#fffaf0', 3, [0, 0.5, 0]);
};
const bulbs = (m: Model) => {
  for (const x of [-2.4, 2.4]) m.ball(0.12, [x, 3.68, -1.9], '#ffe6ae');
};
const nothing = (m: Model) => void m.box([0.01, 0.01, 0.01], [0, -5, 0], '#000000');

function Boat() {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = reducedMotion() ? 0 : clock.elapsedTime;
    group.current!.position.set(2.6 - ((t * 0.09 + 2) % 12) + 4, 1.62 + Math.sin(t * 1.3) * 0.025, -12.5);
    group.current!.rotation.z = Math.sin(t * 1.1) * 0.04;
  });
  return (
    <group ref={group}>
      <Solid paint={nothing} glow={boat} shadow={false} />
    </group>
  );
}

/** Clientela del fondo, a lo suyo. */
function Regulars() {
  const group = useRef<Group>(null);
  const fans = useDisposable(() => FANS.map(({ fan }) => build(ONLOOKERS[fan]!)), []);
  useFrame(({ clock }) => {
    if (reducedMotion()) return;
    const t = clock.elapsedTime;
    group.current!.children.forEach((one, i) => {
      one.rotation.set(0, FANS[i]!.turn + Math.sin(t * 0.6 + i * 1.9) * 0.3, Math.sin(t * 1.5 + i * 2) * 0.03);
      one.position.y = 0.54 + Math.max(0, Math.sin(t * 0.8 + i * 2.3) - 0.85) * 0.35;
    });
  });
  return (
    <group ref={group}>
      {FANS.map(({ x, z, turn }, i) => (
        <mesh key={i} geometry={fans[i]!} position={[x, 0.54, z]} rotation-y={turn} castShadow receiveShadow dispose={null}>
          <meshStandardMaterial vertexColors roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

export function Room() {
  return (
    <>
      <Solid paint={paint} glow={bulbs} />
      <Solid paint={nothing} glow={outside} shadow={false} />
      <Boat />
      <Regulars />
      <group position={[-6.76, 3.08, -4.6]} rotation-y={Math.PI / 2}>
        <Sign text="HOY: LO IMPOSIBLE" color="#f4ead6" size={[1.5, 0.26]} position={[0, 0.16, 0]} />
        <Sign text="mañana, croquetas" color="#ffd28a" size={[1.2, 0.2]} position={[0, -0.18, 0]} />
      </group>
    </>
  );
}
