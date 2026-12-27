import { useMemo } from 'react';
import { CylinderGeometry, TorusGeometry } from 'three';
import type { Model } from '../../core/Model';
import { Sign, Solid } from '../../core/Solid';
import { CAST, type Case } from './cases';
import { CLERK, DESK, GAVEL, SPOTS } from './layout';

const WALL = '#8fb5ad';
const TRIM = '#f4ead6';
const WOOD = '#b9793f';
const DARK = '#8a5228';
const GOLD = '#dcab4c';
const WINDOWS = [-4.3, -1.75, 1.1] as const;

/** Balaustre torneado. */
const baluster = (m: Model, x: number, y: number, z: number, h: number) => {
  m.cylinder(0.05, h, [x, y, z], TRIM, 0.05, 12);
  m.ball(0.085, [x, y + h * 0.36, z], TRIM, 1.25);
};

const paint = (m: Model) => {
  // Suelo de damero, con las losas algo separadas para que se lean de lejos.
  m.box([14.4, 0.1, 15], [0, -0.14, -1], '#6d5a52', undefined, 0.01);
  for (let i = -7; i < 7; i++) for (let j = -8; j < 6; j++) m.box([0.985, 0.05, 0.985], [i + 0.5, -0.05, j + 0.5], (i + j) % 2 ? '#e8dcc6' : '#c7b397', undefined, 0.012);
  // Alfombra que lleva hasta el juez.
  m.box([1.5, 0.025, 7.4], [0, 0, 0.6], '#b8433a', undefined, 0.01);
  for (const x of [-0.66, 0.66]) m.box([0.06, 0.03, 7.4], [x, 0, 0.6], GOLD, undefined, 0.01);

  // Paredes: zócalo de madera, moldura y pintura.
  m.box([14.4, 7.4, 0.3], [0, 0, -7.4], WALL, undefined, 0.02);
  for (const s of [-1, 1]) m.box([0.3, 7.4, 14], [s * 7.2, 0, -0.6], WALL, undefined, 0.02);
  m.box([14.2, 0.24, 0.5], [0, 6.6, -7.2], TRIM);
  for (const s of [-1, 1]) {
    m.box([0.5, 0.24, 13.6], [s * 7, 6.6, -0.6], TRIM);
    m.box([0.14, 1.9, 13.6], [s * 7, 0, -0.6], WOOD, undefined, 0.02);
    m.box([0.2, 0.1, 13.6], [s * 6.96, 1.9, -0.6], DARK, undefined, 0.03);
    for (let i = 0; i < 9; i++) m.box([0.06, 1.35, 1.05], [s * 6.92, 0.28, -6.4 + i * 1.42], '#c98a4d', undefined, 0.03);
  }
  // Columnas del fondo, con su capitel.
  for (const x of [-6.1, -3.35, 3.35, 6.1]) {
    m.box([0.86, 0.4, 0.7], [x, 0, -6.95], TRIM);
    m.cylinder(0.3, 5.5, [x, 0.4, -6.95], '#fbf3e2', 0.25, 28);
    for (const y of [0.42, 5.72]) m.add(new TorusGeometry(0.31, 0.06, 12, 32), GOLD, [x, y, -6.95], [Math.PI / 2, 0, 0]);
    m.box([0.8, 0.3, 0.66], [x, 5.9, -6.95], TRIM);
  }

  // Gradas del público, en dos filas.
  for (const [y, z, w] of [[1.35, -4.35, 9.6], [2.05, -5.45, 10.4]] as const) {
    m.box([w, y, 1.12], [0, 0, z], WOOD, undefined, 0.03);
    m.box([w + 0.05, 0.08, 1.16], [0, y - 0.04, z], DARK, undefined, 0.03);
    for (let i = 0; i < 8; i++) m.box([w / 8 - 0.16, y - 0.42, 0.05], [(i - 3.5) * (w / 8), 0.18, z + 0.56], '#c98a4d', undefined, 0.02);
  }
  // Barandilla delante de la primera fila.
  for (let i = 0; i < 25; i++) baluster(m, -4.68 + i * 0.39, 1.38, -3.86, 0.4);
  m.box([9.6, 0.09, 0.16], [0, 1.78, -3.86], DARK, undefined, 0.035);

  // Estrados de las partes y de los testigos.
  SPOTS.forEach(({ at: [x, y, z], facing }, i) => {
    m.group([x, 0, z], [0, facing, 0], (stand) => {
      const r = i < 2 ? 0.88 : 0.8;
      stand.cylinder(r + 0.1, 0.12, [0, 0, 0], DARK, r + 0.08, 48);
      stand.cylinder(r - 0.04, y - 0.2, [0, 0.12, 0], WOOD, r - 0.04, 48);
      stand.cylinder(r, 0.1, [0, y - 0.1, 0], DARK, r + 0.03, 48);
      stand.add(new CylinderGeometry(r - 0.05, r - 0.05, 0.016, 48), i < 2 ? '#b8433a' : '#4f7f78', [0, y - 0.002, 0]);
      stand.add(new TorusGeometry(r + 0.01, 0.02, 10, 56), GOLD, [0, y - 0.05, 0], [Math.PI / 2, 0, 0]);
      // Baranda por los lados y por detrás: por delante no tapa a nadie.
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (0.62 + (k / 6) * 0.76);
        stand.cylinder(0.022, 0.62, [Math.sin(a) * (r - 0.07), y, Math.cos(a) * (r - 0.07)], GOLD, 0.022, 10);
      }
      stand.add(new TorusGeometry(r - 0.07, 0.034, 10, 40, Math.PI * 0.76), DARK, [0, y + 0.63, 0], [Math.PI / 2, 0, Math.PI * 1.12]);
      // Placa con el nombre.
      stand.box([1.02, 0.25, 0.06], [0, y - 0.44, r - 0.02], GOLD, undefined, 0.03);
      stand.box([0.96, 0.19, 0.03], [0, y - 0.41, r + 0.015], '#3a2620', undefined, 0.012);
    });
  });

  // Mesa del juez, vista desde su lado.
  m.box([3.7, 0.09, 0.82], [0, DESK.top - 0.09, DESK.z], DARK, undefined, 0.035);
  m.box([3.5, DESK.top - 0.1, 0.62], [0, 0, DESK.z], WOOD, undefined, 0.04);
  m.box([2.5, 0.012, 0.6], [-0.35, DESK.top - 0.002, DESK.z], '#3f7a68', undefined, 0.005);
  m.cylinder(0.2, 0.05, [GAVEL[0], DESK.top, GAVEL[2]], '#6a3a20', 0.18, 32);
  m.add(new TorusGeometry(0.19, 0.012, 8, 32), GOLD, [GAVEL[0], DESK.top + 0.035, GAVEL[2]], [Math.PI / 2, 0, 0]);

  // Rincón del secretario, enterrado en papeles.
  m.group([CLERK.at[0], 0, CLERK.at[2]], [0, CLERK.facing, 0], (desk) => {
    desk.box([1.5, 0.08, 0.66], [0, 0.86, 0.44], DARK, undefined, 0.03);
    desk.box([1.4, 0.86, 0.5], [0, 0, 0.44], WOOD, undefined, 0.03);
    desk.cylinder(0.32, 0.9, [0, 0, -0.18], '#5f8f86', 0.36, 28);
    for (let i = 0; i < 9; i++) desk.box([0.36, 0.035, 0.26], [-0.52 + Math.sin(i * 7) * 0.02, 0.94 + i * 0.036, 0.42], i % 3 === 1 ? '#f2dfae' : '#fdf6e6', [0, Math.sin(i * 3) * 0.2, 0], 0.006);
    desk.box([0.42, 0.16, 0.3], [0.38, 0.94, 0.42], '#4a6f78', [0.14, 0, 0], 0.05);
    desk.cylinder(0.05, 0.46, [0.15, 1.13, 0.34], '#2f3a40', 0.05, 18, [0, 0, -Math.PI / 2]);
    desk.box([0.3, 0.24, 0.012], [0.38, 1.12, 0.3], '#fdf6e6', [-0.2, 0, 0], 0.004);
    for (let i = 0; i < 12; i++) desk.cylinder(0.018, 0.02, [0.26 + (i % 4) * 0.08, 1.075 - Math.floor(i / 4) * 0.012, 0.44 + Math.floor(i / 4) * 0.055], '#f4ead6', 0.018, 12);
  });

  // Estantería de expedientes al otro lado.
  m.group([5.1, 0, -2.3], [0, -0.75, 0], (shelf) => {
    shelf.box([2, 3.2, 0.5], [0, 0, -0.12], DARK, undefined, 0.04);
    for (let row = 0; row < 4; row++) {
      shelf.box([1.84, 0.68, 0.05], [0, 0.12 + row * 0.76, 0.12], '#5a3218', undefined, 0.01);
      for (let i = 0; i < 14; i++) {
        const n = row * 14 + i;
        if (n % 11 === 7) continue;
        const h = 0.44 + (n % 4) * 0.05;
        shelf.box([0.105, h, 0.28], [-0.82 + i * 0.126, 0.13 + row * 0.76, 0.16], ['#b8433a', '#3f7a68', '#dcab4c', '#4a6f98', '#8a5f9a', '#e8dcc6'][n % 6]!, [0, 0, n % 9 === 4 ? 0.12 : 0], 0.014);
      }
    }
    shelf.box([2.1, 0.12, 0.6], [0, 3.2, -0.12], WOOD);
    shelf.ball(0.24, [0.5, 3.6, -0.1], '#4a8fb0');
    shelf.cylinder(0.16, 0.08, [0.5, 3.32, -0.1], GOLD, 0.05, 24);
  });

  // Balanza del fondo: en un platillo, una tostada; en el otro, un calcetín.
  m.cylinder(1.45, 0.12, [0, 4.75, -7.24], GOLD, 1.45, 64, [Math.PI / 2, 0, 0]);
  m.cylinder(1.34, 0.14, [0, 4.75, -7.24], '#b8433a', 1.34, 64, [Math.PI / 2, 0, 0]);
  m.group([0, 4.75, -7.02], [0, 0, 0], (scale) => {
    scale.box([0.09, 1.3, 0.09], [0, -0.68, 0], GOLD, undefined, 0.03);
    scale.box([0.62, 0.12, 0.12], [0, -0.78, 0], GOLD);
    scale.ball(0.1, [0, 0.68, 0], GOLD);
    scale.box([1.7, 0.08, 0.08], [0, 0.5, 0], GOLD, [0, 0, -0.1], 0.03);
    for (const s of [-1, 1]) {
      const [x, y] = [s * 0.8, 0.54 - s * 0.08];
      for (const k of [-1, 1]) scale.cylinder(0.014, 0.66, [x + k * 0.26, y - 0.62, 0], GOLD, 0.014, 8, [0, 0, k * 0.41]);
      scale.cylinder(0.12, 0.09, [x, y - 0.68, 0], GOLD, 0.32, 32);
    }
    // Tostada.
    scale.box([0.27, 0.26, 0.08], [-0.8, 0.02, 0.02], '#b56a2c', undefined, 0.05);
    scale.box([0.31, 0.13, 0.08], [-0.8, 0.2, 0.02], '#b56a2c', undefined, 0.055);
    scale.box([0.21, 0.24, 0.09], [-0.8, 0.055, 0.025], '#f6dda6', undefined, 0.04);
    // Calcetín.
    scale.box([0.16, 0.34, 0.09], [0.76, -0.12, 0.02], '#f4e6c8', undefined, 0.05);
    scale.box([0.3, 0.15, 0.09], [0.84, -0.14, 0.02], '#f4e6c8', undefined, 0.06);
    for (const y of [0.02, 0.12]) scale.box([0.165, 0.045, 0.1], [0.76, y, 0.02], '#4f8fb0', undefined, 0.015);
  });

  // Ventanales de la izquierda.
  for (const z of WINDOWS) {
    m.box([0.24, 3.3, 1.66], [-7.05, 2.45, z], TRIM, undefined, 0.03);
    m.add(new CylinderGeometry(0.83, 0.83, 0.24, 40).rotateZ(Math.PI / 2), TRIM, [-7.05, 5.72, z]);
    m.box([0.5, 0.12, 1.86], [-6.98, 2.36, z], TRIM);
  }
  // Lámparas de latón del techo.
  for (const x of [-3.1, 3.1]) {
    m.cylinder(0.02, 1.7, [x, 5.3, -1.6], GOLD, 0.02, 8);
    m.add(new TorusGeometry(0.62, 0.045, 12, 44), GOLD, [x, 5.25, -1.6], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) m.cylinder(0.05, 0.1, [x + Math.sin(i * 1.047) * 0.62, 5.27, -1.6 + Math.cos(i * 1.047) * 0.62], GOLD, 0.075, 14);
  }
};

const glow = (m: Model) => {
  for (const z of WINDOWS) {
    for (const dz of [-0.35, 0.35]) for (let i = 0; i < 4; i++) m.box([0.04, 0.72, 0.62], [-6.91, 2.6 + i * 0.77, z + dz], i > 1 ? '#fdeec6' : '#f9e2b2', undefined, 0.01);
    m.add(new CylinderGeometry(0.64, 0.64, 0.04, 36, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), '#fdf3d6', [-6.91, 5.72, z], [0, 0, 0]);
  }
  for (const x of [-3.1, 3.1]) for (let i = 0; i < 6; i++) m.ball(0.085, [x + Math.sin(i * 1.047) * 0.62, 5.44, -1.6 + Math.cos(i * 1.047) * 0.62], '#ffe6ae', 1.2);
};

const ROLES = ['Denuncia', 'Se defiende', 'Testigo', 'Testigo'] as const;

export function Room({ file }: { file: Case | null }) {
  const names = useMemo(() => SPOTS.map((_, i) => (file ? CAST[file.people[i]!].name.replace(/^(El|La) /, '') : ROLES[i]!)), [file]);
  return (
    <>
      <Solid paint={paint} glow={glow} />
      {SPOTS.map(({ at: [x, y, z], facing }, i) => (
        <group key={i} position={[x, 0, z]} rotation-y={facing}>
          <Sign text={names[i]!.toUpperCase()} color="#ffe7b0" size={[0.9, 0.15]} position={[0, y - 0.315, (i < 2 ? 0.88 : 0.8) + 0.034]} />
        </group>
      ))}
    </>
  );
}
