import { Color, SphereGeometry, TorusGeometry } from 'three';
import { build, type Model, type Vec3 } from '../../core/Model';
import { ball, blend, egg, limb, type Shape } from '../../core/sculpt';
import type { V } from '../../core/vec';
import { carve, clay, mirrored, type Paint, shared, union } from '../clay';
import type { FaceSpec } from './Face';
import type { Figure } from './types';

/** Una pieza del cuerpo: geometría con su color en los vértices y cómo le da la luz. */
export interface Part {
  make: () => ReturnType<typeof build>;
  rough?: number;
  metal?: number;
  /** Luz propia, para el sol y la luna. */
  glow?: number;
  /** Menos de 1 deja ver a través. */
  clear?: number;
}

export interface Look {
  parts: readonly Part[];
  face: FaceSpec;
  /** Hombro izquierdo; el derecho es su reflejo. Sin él no hay brazos. */
  arms?: { at: Vec3; color: string; hand?: string; long?: number };
  /** Piernas: separación, altura a la que empieza el cuerpo y color. */
  legs?: { x: number; y: number; color: string; shoe: string };
  tall: number;
  /** Lo que no pisa el suelo. */
  floats?: boolean;
}

/** Todos miran hacia +z, con el suelo en y = 0. Miden entre metro y metro y medio. */
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const tint = new Color();
const hues = new Map<string, Color>();
const hue = (color: string) => {
  let known = hues.get(color);
  if (!known) hues.set(color, (known = new Color(color)));
  return known;
};
/** Caja de cantos redondos, por su centro y sus medias medidas. */
const block = ([x, y, z]: V, [a, b, c]: V, r: number): Shape => (p) => {
  const dx = Math.abs(p[0] - x) - a + r;
  const dy = Math.abs(p[1] - y) - b + r;
  const dz = Math.abs(p[2] - z) - c + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dy, dz)) - r;
};
const solid = (key: string, paint: (m: Model) => void, rest: Omit<Part, 'make'> = {}): Part => ({ make: () => shared(`figura-${key}`, () => build(paint)), ...rest });
const sculpted = (key: string, shape: Shape, min: V, max: V, cell: number, paint: Paint | string, rest: Omit<Part, 'make'> = {}, depth = 0.08): Part => ({
  make: () => shared(`figura-${key}`, () => clay(shape, min, max, cell, paint, depth)),
  ...rest,
});
const ring = (m: Model, radius: number, thick: number, at: Vec3, color: string, turn?: Vec3, arc = Math.PI * 2) => m.add(new TorusGeometry(radius, thick, 14, 40, arc), color, at, turn);

const slice: Shape = (p) => {
  const [x, y, z] = p;
  // Perfil de rebanada: un cuadrado con dos lomos arriba.
  const dx = Math.abs(x) - 0.36;
  const dy = Math.abs(y - 0.72) - 0.4;
  const base = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(0, Math.max(dx, dy)) - 0.1;
  const top = Math.hypot((Math.abs(x) - 0.23) * 0.92, y - 1.17) - 0.3;
  const flat = blend(base, top, 0.1);
  const dz = Math.abs(z) - 0.1;
  return Math.hypot(Math.max(flat + 0.05, 0), Math.max(dz, 0)) + Math.min(0, Math.max(flat + 0.05, dz)) - 0.06;
};
const paintSlice: Paint = ([x, y, z], n) => {
  const front = clamp((Math.abs(n[2]) - 0.72) / 0.16);
  const pores = Math.sin(x * 41 + Math.sin(y * 23) * 2) * Math.sin(y * 37 + Math.sin(x * 19) * 2);
  tint.copy(hue('#b56a2c')).lerp(hue('#f6dda6'), front);
  if (pores > 0.55 && z * n[2] > 0) tint.lerp(hue('#dcb574'), (pores - 0.55) * 1.6 * front);
  return tint;
};

/** Calcetín y bota comparten horma: una caña y un pie que asoma por delante. */
const sockShape = union(0.12, limb([0, 1.42, -0.12], [0, 0.42, -0.12], 0.29, 0.27), limb([0, 0.27, -0.1], [0.02, 0.2, 0.48], 0.26, 0.21));
const sock: Shape = (p) => {
  const ribs = p[1] > 1.24 ? Math.sin(Math.atan2(p[0], p[2] + 0.12) * 22) * 0.008 : 0;
  const cuff = Math.hypot(Math.max(0, Math.hypot(p[0], p[2] + 0.12) - 0.29), Math.max(0, Math.abs(p[1] - 1.38) - 0.09)) - 0.04;
  // Abierto por arriba.
  return carve(Math.max(Math.min(sockShape(p), cuff), p[1] - 1.5) - ribs, limb([0, 1.75, -0.12], [0, 1.3, -0.12], 0.25, 0.2)(p), 0.02);
};
const paintSock: Paint = ([, y, z]) => {
  if (y > 1.24 || z > 0.42 || (y < 0.32 && z < -0.2)) return tint.copy(hue('#f4e6c8'));
  return tint.copy(Math.sin((y - (z > 0 ? z * 0.9 : 0)) * 21) > 0.1 ? hue('#d9583f') : hue('#f0b94e'));
};
const boot: Shape = (p) => {
  const leg = limb([0, 1.42, -0.1], [0, 0.4, -0.1], 0.36, 0.28);
  const foot = union(0.12, limb([0, 0.27, -0.12], [0, 0.23, 0.42], 0.24, 0.25), leg);
  const rim = Math.hypot(Math.hypot(p[0], p[2] + 0.1) - 0.36, (p[1] - 1.33) * 0.8) - 0.045;
  const cut = Math.max(foot(p), p[1] - 1.36);
  const sole = Math.max(union(0.3, limb([0, 0.07, -0.14], [0, 0.07, 0.42], 0.31, 0.31))(p), p[1] - 0.12, 0.0 - p[1]);
  return carve(Math.min(cut, rim, sole), limb([0, 1.8, -0.1], [0, 1.1, -0.1], 0.32, 0.27)(p), 0.02);
};

const pillow: Shape = ([x, y, z]) => {
  const u = Math.abs(x) / 0.74;
  const v = Math.abs(y - 0.78) / 0.52;
  // Las esquinas se estiran y el centro abulta.
  const pinch = 1 + 0.1 * u * v;
  const fat = 0.3 * Math.sqrt(Math.max(0, 1 - (u / pinch) ** 4)) * Math.sqrt(Math.max(0, 1 - (v / pinch) ** 4));
  const creases = 0.012 * Math.sin(Math.atan2(y - 0.78, x) * 14) * clamp(u * u + v * v - 0.5);
  return Math.max((Math.abs(z) - fat - creases) * 0.6, (u / pinch - 1) * 0.6, (v / pinch - 1) * 0.45) - 0.02;
};
const wool: Shape = (() => {
  const tufts: Shape[] = [];
  for (let i = 0; i < 46; i++) {
    // Espiral de Fibonacci: mechones repartidos por igual.
    const y = 1 - ((i + 0.5) / 46) * 2;
    const a = i * 2.39996;
    const f = Math.sqrt(1 - y * y);
    tufts.push(ball([Math.cos(a) * f * 0.42, 0.72 + y * 0.36, Math.sin(a) * f * 0.4 - 0.12], 0.155));
  }
  const mop = [ball([0, 1.33, 0.12], 0.15), ball([-0.14, 1.29, 0.1], 0.12), ball([0.14, 1.29, 0.1], 0.12), ball([0, 1.28, 0.25], 0.11)];
  return union(0.035, egg([0, 0.72, -0.12], [0.46, 0.4, 0.44]), ...tufts, ...mop);
})();
const sheepHead = union(0.08, egg([0, 1.06, 0.3], [0.25, 0.29, 0.22]), mirrored((s) => limb([s * 0.2, 1.17, 0.2], [s * 0.42, 1.08, 0.17], 0.065, 0.05)));

const snow: Shape = (() => {
  const drips = [[-0.4, 0.3, 0.3], [0.44, 0.24, 0.2], [0.1, 0.2, 0.5], [-0.2, 0.22, 0.44]] as const;
  const mass = union(
    0.12,
    egg([0, 0.46, 0], [0.54, 0.44, 0.5]),
    egg([0.05, 1.13, 0.02], [0.36, 0.33, 0.34]),
    // Se está escurriendo por un lado.
    ...drips.map(([x, y, z]) => limb([x * 0.9, y + 0.14, z * 0.9], [x * 1.12, 0.03, z * 1.12], 0.07, 0.1)),
  );
  const pool: Shape = ([x, y, z]) => {
    const a = Math.atan2(z, x);
    const reach = 0.66 + Math.sin(a * 3) * 0.05 + Math.sin(a * 5 + 1) * 0.04;
    return Math.hypot(Math.max(0, Math.hypot(x, z) - reach), y) - 0.035;
  };
  const socket = ball([0.05, 1.06, 0.4], 0.055);
  return (p) => carve(blend(mass(p), pool(p), 0.1), socket(p), 0.02);
})();

const cloud = union(
  0.07,
  egg([0, 0.78, 0], [0.52, 0.34, 0.32]),
  ball([-0.44, 0.72, 0], 0.27),
  ball([0.47, 0.7, 0], 0.25),
  ball([-0.2, 1.06, -0.03], 0.31),
  ball([0.2, 1.12, -0.05], 0.27),
  ball([-0.66, 0.64, -0.02], 0.15),
  ball([0.68, 0.62, -0.02], 0.14),
  ball([0.02, 0.58, 0.08], 0.26),
);
const puddle: Shape = (() => {
  const wave = union(0.2, egg([0, 0.42, 0], [0.4, 0.42, 0.34]), limb([0, 0.7, -0.02], [0.1, 1.16, -0.1], 0.25, 0.05), ball([0.16, 1.19, -0.09], 0.07));
  return (p) => {
    const a = Math.atan2(p[2], p[0]);
    const reach = 0.66 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 4) * 0.05;
    const flat = Math.hypot(Math.max(0, Math.hypot(p[0], p[2]) - reach), p[1] - 0.02) - 0.045;
    const drops = Math.min(ball([-0.5, 0.66, 0.06], 0.055)(p), ball([0.55, 0.8, 0], 0.045)(p), ball([-0.34, 1.02, -0.06], 0.04)(p));
    return Math.min(blend(flat, wave(p), 0.22), drops);
  };
})();

const CRATERS = [[-0.62, 0.62, 0.17], [0.7, 0.5, 0.13], [0.55, -0.62, 0.17], [-0.7, -0.45, 0.12], [-0.15, 0.95, 0.12], [0.2, -0.95, 0.1], [-0.98, 0.1, 0.13], [0.99, -0.05, 0.12], [0.33, 0.83, 0.08], [-0.35, -0.86, 0.09]].map(([x, y, r]) => {
  // Repartidos por la cara que se ve, sobre la superficie.
  const z = Math.sqrt(Math.max(0, 1 - x! * x! - y! * y!));
  const n = Math.hypot(x!, y!, z) / 0.63;
  return [x! / n, y! / n + 0.82, z / n, r!] as const;
});
const moon: Shape = (p) => {
  let d = Math.hypot(p[0], p[1] - 0.82, p[2]) - 0.6;
  if (Math.abs(d) > 0.2) return d;
  for (const [x, y, z, r] of CRATERS) {
    const e = Math.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2);
    if (e > r + 0.12) continue;
    // Cada cráter tiene su reborde.
    d -= 0.022 * Math.exp(-(((e - r * 1.06) / 0.035) ** 2));
    d = carve(d, e - r * 0.95, 0.03);
  }
  return d;
};
const wedge: Shape = (() => {
  const holes = [ball([-0.52, 1, 0.3], 0.13), ball([0.5, 0.42, 0.33], 0.15), ball([-0.44, 0.38, 0.35], 0.09), ball([0.56, 1.06, 0.28], 0.08), ball([-0.1, 1.2, 0], 0.13), ball([0.26, 1.2, -0.1], 0.08), ball([0.05, 0.32, 0.36], 0.07), ball([-0.5, 0.72, -0.12], 0.1)];
  return (p) => {
    const [x, y, z] = p;
    const r = 0.05;
    // De frente es ancho; por detrás acaba en punta.
    const side = (Math.abs(x) - 0.68 + (0.3 - z) * 0.62) / 1.18 + r;
    const front = z - 0.3 + r;
    const tall = Math.abs(y - 0.72) - 0.47 + r;
    let d = Math.hypot(Math.max(side, 0), Math.max(front, 0), Math.max(tall, 0)) + Math.min(0, Math.max(side, front, tall)) - r;
    for (const hole of holes) d = carve(d, hole(p), 0.02);
    return d;
  };
})();
const mouse = {
  body: union(0.1, egg([0, 0.5, 0], [0.33, 0.36, 0.3]), mirrored((s) => egg([s * 0.16, 0.16, 0.12], [0.14, 0.1, 0.22]))),
  head: union(0.05, egg([0, 1.05, 0.02], [0.29, 0.26, 0.27]), limb([0, 0.98, 0.2], [0, 0.95, 0.36], 0.13, 0.06), mirrored((s) => egg([s * 0.29, 1.29, -0.04], [0.18, 0.18, 0.05]))),
};
const paintMouse: Paint = ([x, y, z]) => {
  if (z > 0.37) return tint.copy(hue('#e0788a'));
  const ear = clamp(1 - Math.hypot(Math.abs(x) - 0.29, y - 1.29) / 0.125) * (z > -0.03 ? 1 : 0);
  return tint.copy(hue('#a8958c')).lerp(hue('#f0b0ac'), clamp(ear * 4)).lerp(hue('#efe2d6'), clamp((z - 0.2) * 5) * (y < 1 ? 1 : 0));
};
const carrot: Shape = (p) => {
  const grooves = Math.sin(p[1] * 34 + Math.sin(Math.atan2(p[0], p[2]) * 2) * 1.5) * 0.007;
  return union(0.1, limb([0, 1.02, 0], [0, 0.18, 0], 0.32, 0.07), egg([0, 1.12, 0], [0.33, 0.2, 0.33]))(p) + grooves;
};
const greens = union(0.02, ...[-2, -1, 0, 1, 2].map((i) => limb([i * 0.04, 1.26, 0], [i * 0.15, 1.72 - Math.abs(i) * 0.09, Math.sin(i * 5) * 0.09], 0.045, 0.03)), ...[-2, -1, 0, 1, 2].map((i) => ball([i * 0.15, 1.7 - Math.abs(i) * 0.09, Math.sin(i * 5) * 0.09], 0.075)));

/** Tela de paraguas: media esfera con el borde en ondas. */
const canopy = (m: Model) => {
  for (let i = 0; i < 8; i++) {
    const geometry = new SphereGeometry(0.78, 10, 16, (i / 8) * Math.PI * 2, Math.PI / 4, 0, Math.PI * 0.46);
    const position = geometry.getAttribute('position');
    for (let v = 0; v < position.count; v++) {
      const [x, y, z] = [position.getX(v), position.getY(v), position.getZ(v)];
      const wave = Math.abs(Math.sin(Math.atan2(z, x) * 4));
      const low = clamp(1 - y / 0.78);
      const flat = Math.hypot(x, z) || 1;
      const pull = 1 - wave * 0.05 * low;
      position.setXYZ(v, x * pull, y * 0.95 + wave * 0.075 * low ** 3 - (1 - wave) * 0.01 * flat, z * pull);
    }
    geometry.computeVertexNormals();
    m.add(geometry, i % 2 ? '#b8435a' : '#d8606f', [0, 0.86, 0]);
  }
};

const sheet: Shape = (p) => {
  const a = Math.atan2(p[2], p[0]);
  const low = clamp((0.75 - p[1]) / 0.7);
  // La sábana cae en pliegues que se abren hacia abajo.
  const folds = Math.cos(a * 7) * 0.055 * low;
  const body = limb([0, 1.12, 0], [0, 0.2, 0], 0.4, 0.5)(p) - folds;
  return carve(Math.max(body, 0.14 + Math.cos(a * 7) * 0.05 - p[1]), limb([0, 0.55, 0], [0, -0.3, 0], 0.32, 0.46)(p), 0.03);
};

const LEGS = { color: '#33272b', shoe: '#5a3b2e' };

export const LOOKS: Record<Figure, Look> = {
  tostadora: {
    tall: 1.3,
    parts: [
      solid('tostadora', (m) => {
        m.box([1.2, 0.82, 0.62], [0, 0.32, 0], '#d8483f', undefined, 0.2);
        m.box([0.1, 0.4, 0.06], [0.6, 0.55, 0], '#5a2320');
      }, { rough: 0.22 }),
      solid('tostadora-metal', (m) => {
        m.box([1.24, 0.1, 0.66], [0, 0.26, 0], '#cfd3da', undefined, 0.045);
        m.box([0.9, 0.05, 0.42], [0, 1.13, 0], '#cfd3da', undefined, 0.02);
        for (const z of [-0.11, 0.11]) m.box([0.76, 0.02, 0.1], [0, 1.175, z], '#2a2022', undefined, 0.008);
        m.box([0.2, 0.09, 0.2], [0.68, 0.82, 0], '#33292c', undefined, 0.04);
        m.cylinder(0.075, 0.05, [0.4, 0.45, 0.3], '#f4e9d8', 0.075, 24, [Math.PI / 2, 0, 0]);
        m.box([0.02, 0.06, 0.02], [0.4, 0.46, 0.35], '#d8483f', undefined, 0.005);
      }, { rough: 0.3, metal: 0.35 }),
    ],
    face: { at: [0, 0.83, 0.31], eye: 0.115, gap: 0.16, drop: 0.24, mouth: 0.18, lid: '#d8483f' },
    arms: { at: [-0.6, 0.62, 0.05], color: '#33292c' },
    legs: { x: 0.3, y: 0.3, ...LEGS },
  },
  pan: {
    tall: 1.5,
    parts: [sculpted('pan', slice, [-0.62, 0.15, -0.22], [0.62, 1.55, 0.22], 0.026, paintSlice, { rough: 0.9 })],
    face: { at: [0, 0.98, 0.155], eye: 0.105, gap: 0.145, drop: 0.24, mouth: 0.15, lid: '#e2bd7c', brow: '#8a4e20' },
    arms: { at: [-0.46, 0.76, 0.02], color: '#b56a2c' },
    legs: { x: 0.2, y: 0.28, ...LEGS },
  },
  mantequilla: {
    tall: 1.05,
    parts: [
      solid('mantequilla', (m) => {
        m.box([1.02, 0.62, 0.5], [0, 0.24, 0], '#ffd95c', undefined, 0.07);
        // Lascas que se le van rizando.
        ring(m, 0.09, 0.035, [0.28, 0.93, 0], '#ffe58a', [0, 0.5, 0], 5);
        ring(m, 0.06, 0.03, [0.06, 0.91, 0.08], '#ffe58a', [0, -0.4, 0], 4.6);
      }, { rough: 0.35 }),
      solid('mantequilla-papel', (m) => {
        m.box([0.3, 0.66, 0.54], [-0.42, 0.22, 0], '#dfe8f2', undefined, 0.05);
        m.box([0.05, 0.665, 0.545], [-0.33, 0.219, 0], '#4f7fc0', undefined, 0.02);
        m.cylinder(0.72, 0.06, [0, 0.14, 0], '#f7f2ea', 0.82, 48);
        m.cylinder(0.45, 0.14, [0, 0, 0], '#e9e0d2', 0.4, 40);
      }, { rough: 0.25 }),
    ],
    face: { at: [0.1, 0.66, 0.25], eye: 0.1, gap: 0.135, drop: 0.22, mouth: 0.16, lid: '#f0c640', brow: '#a8781c' },
    arms: { at: [-0.5, 0.5, 0.05], color: '#e3b435' },
  },
  cafetera: {
    tall: 1.5,
    parts: [
      solid('cafetera', (m) => {
        m.cylinder(0.44, 0.44, [0, 0.26, 0], '#a9b3c0', 0.33, 8, [0, Math.PI / 8, 0]);
        m.cylinder(0.35, 0.08, [0, 0.7, 0], '#7d8896', 0.35, 32);
        m.cylinder(0.32, 0.56, [0, 0.78, 0], '#b9c2cd', 0.43, 8, [0, Math.PI / 8, 0]);
        m.cone(0.44, 0.13, [0, 1.34, 0], '#a9b3c0', 8, [0, Math.PI / 8, 0]);
        m.box([0.16, 0.2, 0.26], [-0.4, 1.12, 0], '#b9c2cd', [0, 0, 0.5], 0.05);
      }, { rough: 0.26, metal: 0.4 }),
      solid('cafetera-asa', (m) => {
        m.ball(0.065, [0, 1.5, 0], '#2b2430');
        m.box([0.24, 0.08, 0.1], [0.5, 1.2, 0], '#2b2430');
        m.box([0.09, 0.44, 0.1], [0.6, 0.82, 0], '#2b2430', [0, 0, -0.1]);
        m.cylinder(0.035, 0.06, [0.28, 0.48, 0.24], '#d9a850', 0.03, 16, [Math.PI / 2, 0, 0.9]);
      }, { rough: 0.4 }),
    ],
    face: { at: [0, 1.12, 0.355], eye: 0.1, gap: 0.12, drop: 0.21, mouth: 0.12, bend: 0.3, lid: '#8f9aa8', tilt: 0.12 },
    arms: { at: [-0.4, 0.55, 0.05], color: '#4a4250' },
    legs: { x: 0.18, y: 0.28, ...LEGS },
  },
  calcetin: {
    tall: 1.6,
    parts: [sculpted('calcetin', sock, [-0.42, -0.06, -0.52], [0.42, 1.56, 0.76], 0.029, paintSock, { rough: 0.95 })],
    face: { at: [0, 1.03, 0.158], eye: 0.105, gap: 0.12, drop: 0.23, mouth: 0.12, bend: 1.5, lid: '#c44a34' },
    arms: { at: [-0.27, 0.78, -0.08], color: '#d9583f' },
  },
  lavadora: {
    tall: 1.6,
    parts: [
      solid('lavadora', (m) => {
        m.box([1.14, 1.34, 0.86], [0, 0.18, 0], '#f3f4f2', undefined, 0.1);
        m.box([1.0, 0.03, 0.02], [0, 1.31, 0.43], '#c3cbd0', undefined, 0.008);
        m.box([0.3, 0.09, 0.03], [-0.32, 1.37, 0.43], '#d3dce2', undefined, 0.012);
        for (const x of [0.14, 0.26]) m.box([0.07, 0.07, 0.05], [x, 1.38, 0.43], x < 0.2 ? '#e07a5a' : '#69b58c', undefined, 0.02);
        m.cylinder(0.065, 0.06, [0.42, 1.415, 0.42], '#9aa6b0', 0.06, 24, [Math.PI / 2, 0, 0]);
        for (const x of [-0.42, 0.42]) m.cylinder(0.08, 0.2, [x, 0, 0.25], '#4a5560', 0.08, 16);
      }, { rough: 0.3 }),
      solid('lavadora-puerta', (m) => {
        ring(m, 0.29, 0.055, [0, 0.52, 0.45], '#9fb0bc');
        m.box([0.07, 0.14, 0.06], [0.33, 0.45, 0.47], '#7d8c98');
        m.add(new SphereGeometry(0.28, 32, 16).scale(1, 1, 0.34), '#3f86b0', [0, 0.52, 0.41]);
        for (const [x, y, r] of [[-0.1, 0.55, 0.05], [0.09, 0.48, 0.065], [0, 0.64, 0.035], [-0.03, 0.42, 0.04]] as const) m.ball(r, [x, y, 0.475], '#e3f4fb', 0.9);
      }, { rough: 0.12 }),
    ],
    face: { at: [0, 1.13, 0.43], eye: 0.105, gap: 0.16, drop: 0.2, mouth: 0.15, lid: '#cdd8de', brow: '#4a5560' },
    arms: { at: [-0.57, 0.85, 0.1], color: '#7f95a4' },
  },
  pinza: {
    tall: 1.6,
    parts: [
      solid('pinza', (m) => {
        for (const s of [-1, 1]) {
          m.box([0.27, 0.74, 0.32], [s * 0.15, 0.86, 0], '#dba65e', [0, 0, -s * 0.045], 0.06);
          m.box([0.25, 0.62, 0.32], [s * 0.18, 0.27, 0], '#d29a50', [0, 0, s * 0.09], 0.06);
          for (const y of [1.36, 1.44]) m.box([0.2, 0.022, 0.01], [s * 0.18, y, 0.16], '#b07c38', undefined, 0.004);
        }
      }, { rough: 0.8 }),
      solid('pinza-muelle', (m) => {
        for (const z of [-0.12, -0.04, 0.04, 0.12]) ring(m, 0.1, 0.028, [0, 0.83, z * 1.35], '#aeb6c0');
        // Por detrás de la boca se ven unidas las dos maderas.
        m.box([0.12, 0.3, 0.2], [0, 0.96, 0.05], '#c98f45', undefined, 0.03);
        m.box([0.62, 0.05, 0.05], [0, 0.82, 0.2], '#aeb6c0', undefined, 0.024);
      }, { rough: 0.3, metal: 0.4 }),
    ],
    face: { at: [0, 1.26, 0.165], eye: 0.1, gap: 0.135, drop: 0.2, mouth: 0.13, lid: '#c98f45', brow: '#7a4e1e' },
    arms: { at: [-0.3, 0.74, 0.02], color: '#8f98a4' },
    legs: { x: 0.19, y: 0.3, ...LEGS },
  },
  detergente: {
    tall: 1.65,
    parts: [
      sculpted('detergente', (p) => {
        const body = blend(block([0, 0.74, 0], [0.42, 0.48, 0.24], 0.16)(p), limb([-0.08, 1.2, 0], [-0.08, 1.36, 0], 0.19, 0.15)(p), 0.2);
        // Hueco del asa.
        return carve(body, limb([0.3, 1.0, -0.5], [0.3, 1.0, 0.5], 0.075, 0.075)(p), 0.04);
      }, [-0.52, 0.18, -0.34], [0.52, 1.56, 0.34], 0.03, '#8a5fc0', { rough: 0.28 }),
      solid('detergente-tapa', (m) => {
        m.cylinder(0.2, 0.2, [-0.08, 1.42, 0], '#f0b43e', 0.17, 28);
        for (let i = 0; i < 14; i++) m.box([0.02, 0.15, 0.02], [-0.08 + Math.sin(i * 0.449) * 0.195, 1.43, Math.cos(i * 0.449) * 0.195], '#d9992a', [0, i * 0.449, 0], 0.006);
        m.box([0.6, 0.6, 0.02], [-0.03, 0.4, 0.235], '#fbf5ff', undefined, 0.009);
        for (const [x, y, r] of [[-0.24, 0.5, 0.055], [-0.14, 0.45, 0.035], [0.2, 0.48, 0.05]] as const) m.cylinder(r, 0.012, [x, y, 0.25], '#a9d8f0', r, 20, [Math.PI / 2, 0, 0]);
      }, { rough: 0.35 }),
    ],
    face: { at: [-0.03, 0.84, 0.258], eye: 0.095, gap: 0.13, drop: 0.2, mouth: 0.14, lid: '#a98ad6' },
    arms: { at: [-0.41, 0.7, 0.02], color: '#6f48a4' },
    legs: { x: 0.2, y: 0.3, ...LEGS },
  },
  despertador: {
    tall: 1.62,
    parts: [
      solid('despertador', (m) => {
        m.cylinder(0.56, 0.42, [0, 0.8, -0.2], '#d04a3f', 0.56, 48, [Math.PI / 2, 0, 0]);
        ring(m, 0.55, 0.05, [0, 0.8, 0.22], '#e8c05a');
        for (const s of [-1, 1]) {
          m.group([s * 0.32, 1.3, 0], [0, 0, -s * 0.5], (bell) => {
            bell.cylinder(0.03, 0.1, [0, -0.06, 0], '#b8913a');
            bell.add(new SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#e8c05a', [0, 0.02, 0]);
            bell.ball(0.035, [0, 0.23, 0], '#b8913a');
          });
          m.group([s * 0.3, 0.34, 0.02], [0, 0, s * 0.45], (foot) => foot.cylinder(0.045, 0.3, [0, -0.26, 0], '#b8913a', 0.06, 16).ball(0.075, [0, -0.27, 0], '#b8913a'));
        }
        m.cylinder(0.022, 0.24, [0, 1.34, 0], '#b8913a');
        m.ball(0.065, [0, 1.58, 0], '#5a3b2e');
      }, { rough: 0.25 }),
      solid('despertador-esfera', (m) => {
        m.cylinder(0.52, 0.03, [0, 0.8, 0.2], '#fbf4e2', 0.52, 48, [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          m.box([i % 3 ? 0.022 : 0.036, i % 3 ? 0.06 : 0.09, 0.012], [Math.sin(a) * 0.4, 0.8 + Math.cos(a) * 0.4, 0.23], '#3a2a2a', [0, 0, -a], 0.004);
        }
        // Las agujas, a las ocho y veinte, hacen de bigote.
        for (const s of [-1, 1]) m.box([0.036, s < 0 ? 0.2 : 0.26, 0.014], [0, 0.76, 0.245], '#3a2a2a', [0, 0, s * 1.95], 0.006);
        m.ball(0.045, [0, 0.76, 0.25], '#d04a3f');
      }, { rough: 0.5 }),
    ],
    face: { at: [0, 0.95, 0.24], eye: 0.1, gap: 0.14, drop: 0.36, mouth: 0.12, lid: '#e6d8b8' },
    arms: { at: [-0.54, 0.76, 0], color: '#8f3029' },
  },
  almohada: {
    tall: 1.4,
    parts: [
      sculpted('almohada', pillow, [-0.92, 0.16, -0.38], [0.92, 1.4, 0.38], 0.034, ([x]) => tint.copy(Math.sin(x * 34) > 0.55 ? hue('#8fb2de') : hue('#eef3fb')), { rough: 0.95 }),
    ],
    face: { at: [0, 0.9, 0.3], eye: 0.11, gap: 0.16, drop: 0.24, mouth: 0.16, bend: 0.16, lid: '#c3d4ec', brow: '#5a78a8' },
    arms: { at: [-0.68, 0.68, 0.05], color: '#9db9de' },
    legs: { x: 0.26, y: 0.32, color: '#9db9de', shoe: '#5a78a8' },
  },
  oveja: {
    tall: 1.5,
    parts: [
      sculpted('oveja-lana', wool, [-0.68, 0.14, -0.74], [0.68, 1.52, 0.5], 0.036, '#f7f0e0', { rough: 1 }, 0.1),
      sculpted('oveja-cara', sheepHead, [-0.52, 0.72, 0], [0.52, 1.4, 0.56], 0.028, '#574c5c', { rough: 0.7 }),
      solid('oveja-dorsal', (m) => m.box([0.36, 0.26, 0.03], [0, 0.42, 0.39], '#fffaf0', [-0.1, 0, 0], 0.012)
        // El cuarenta y siete, a trazos.
        .box([0.03, 0.09, 0.012], [-0.115, 0.55, 0.415], '#c4473a', undefined, 0.004)
        .box([0.1, 0.026, 0.012], [-0.08, 0.535, 0.415], '#c4473a', undefined, 0.004)
        .box([0.03, 0.17, 0.012], [-0.04, 0.47, 0.415], '#c4473a', undefined, 0.004)
        .box([0.12, 0.026, 0.012], [0.08, 0.615, 0.415], '#c4473a', undefined, 0.004)
        .box([0.03, 0.16, 0.012], [0.09, 0.465, 0.415], '#c4473a', [0, 0, -0.3], 0.004)),
    ],
    face: { at: [0, 1.12, 0.49], eye: 0.095, gap: 0.11, drop: 0.2, mouth: 0.1, bend: 1.4, lid: '#6f6276', brow: '#f7f0e0' },
    arms: { at: [-0.46, 0.72, 0.05], color: '#574c5c', hand: '#2f2834' },
    legs: { x: 0.2, y: 0.36, color: '#574c5c', shoe: '#2f2834' },
  },
  taza: {
    tall: 1.35,
    parts: [
      solid('taza', (m) => {
        m.cylinder(0.38, 0.86, [0, 0.28, 0], '#46a797', 0.46, 48);
        ring(m, 0.445, 0.03, [0, 1.14, 0], '#5fc0b0', [Math.PI / 2, 0, 0]);
        ring(m, 0.22, 0.06, [0.47, 0.74, 0], '#46a797');
        m.cylinder(0.405, 0.07, [0, 0.36, 0], '#f6ecd8', 0.412, 48);
      }, { rough: 0.2 }),
      solid('taza-cafe', (m) => {
        m.cylinder(0.425, 0.02, [0, 1.12, 0], '#5a3322', 0.425, 40);
        ring(m, 0.2, 0.012, [0.04, 1.14, 0.03], '#c99a6a', [Math.PI / 2, 0, 0], 5);
      }, { rough: 0.15 }),
    ],
    face: { at: [0, 0.83, 0.425], eye: 0.105, gap: 0.13, drop: 0.23, mouth: 0.13, bend: 1.15, lid: '#3a8f82' },
    arms: { at: [-0.42, 0.66, 0.02], color: '#2f7d70' },
    legs: { x: 0.18, y: 0.3, ...LEGS },
  },
  muneco: {
    tall: 1.95,
    parts: [
      sculpted('muneco', snow, [-0.82, -0.06, -0.82], [0.82, 1.56, 0.86], 0.037, '#f2f8fd', { rough: 0.45 }),
      solid('muneco-ropa', (m) => {
        m.group([0.06, 1.42, -0.02], [-0.05, 0, -0.2], (hat) => {
          hat.cylinder(0.42, 0.045, [0, 0, 0], '#38303c', 0.42, 36);
          hat.cylinder(0.27, 0.36, [0, 0.03, 0], '#38303c', 0.29, 36);
          hat.cylinder(0.282, 0.08, [0, 0.05, 0], '#c4473a', 0.284, 36);
        });
        ring(m, 0.31, 0.075, [0.03, 0.86, 0.01], '#c4473a', [Math.PI / 2 - 0.08, 0, 0]);
        m.box([0.15, 0.42, 0.06], [0.24, 0.43, 0.42], '#c4473a', [-0.22, 0.4, 0.12], 0.025);
        for (const y of [0.42, 0.6]) m.ball(0.042, [-0.06, y, y < 0.5 ? 0.5 : 0.48], '#2f2a34');
      }, { rough: 0.85 }),
    ],
    face: { at: [0.05, 1.2, 0.345], eye: 0.095, gap: 0.125, drop: 0.24, mouth: 0.13, bend: 1.2, lid: '#cfe2ef' },
    arms: { at: [-0.5, 0.64, 0], color: '#7a5236', hand: '#7a5236' },
  },
  sol: {
    tall: 1.6,
    floats: true,
    parts: [
      solid('sol', (m) => m.ball(0.5, [0, 0.82, 0], '#ffc93a').ball(0.07, [-0.33, 0.72, 0.36], '#ff9a5a').ball(0.07, [0.33, 0.72, 0.36], '#ff9a5a'), { rough: 0.6, glow: 0.5 }),
      solid('sol-rayos', (m) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          m.cone(0.11, i % 2 ? 0.2 : 0.3, [Math.sin(a) * 0.55, 0.82 + Math.cos(a) * 0.55, -0.02], i % 2 ? '#ffb02e' : '#ff8f2a', 20, [0, 0, -a]);
        }
      }, { rough: 0.6, glow: 0.6 }),
    ],
    face: { at: [0, 0.92, 0.475], eye: 0.11, gap: 0.145, drop: 0.25, mouth: 0.19, bend: 0.9, lid: '#f0a828', brow: '#c96a14' },
    arms: { at: [-0.47, 0.64, 0.1], color: '#f09a26' },
  },
  zanahoria: {
    tall: 1.85,
    parts: [
      sculpted('zanahoria', carrot, [-0.42, 0.06, -0.42], [0.42, 1.38, 0.42], 0.029, '#ee8430', { rough: 0.7 }),
      sculpted('zanahoria-hojas', greens, [-0.44, 1.16, -0.2], [0.44, 1.84, 0.2], 0.024, '#5f9a3f', { rough: 0.8 }),
    ],
    face: { at: [0, 1.06, 0.315], eye: 0.1, gap: 0.125, drop: 0.23, mouth: 0.13, bend: 1.3, tilt: 0.1, lid: '#d9701f', brow: '#8f4412' },
    arms: { at: [-0.25, 0.78, 0.02], color: '#d9701f' },
    legs: { x: 0.12, y: 0.42, ...LEGS },
  },
  nube: {
    tall: 1.55,
    floats: true,
    parts: [sculpted('nube', cloud, [-0.9, 0.24, -0.46], [0.9, 1.5, 0.46], 0.038, ([, y]) => tint.copy(hue('#aebfdc')).lerp(hue('#ffffff'), clamp((y - 0.4) / 0.5)), { rough: 0.95 }, 0.14)],
    face: { at: [0, 0.88, 0.35], eye: 0.11, gap: 0.155, drop: 0.24, mouth: 0.15, bend: 0.3, tilt: -0.18, lid: '#d6e0f0', brow: '#7f95b8' },
    arms: { at: [-0.6, 0.58, 0.06], color: '#c3d0e6' },
  },
  paraguas: {
    tall: 1.8,
    parts: [
      { ...solid('paraguas-tela', canopy, { rough: 0.55 }) },
      solid('paraguas-palo', (m) => {
        m.cylinder(0.035, 1.72, [0, 0.12, 0], '#6a4a38', 0.028, 16);
        ring(m, 0.13, 0.045, [0.13, 0.17, 0], '#a8743a', [0, 0, Math.PI], Math.PI);
        m.ball(0.045, [0.26, 0.17, 0], '#a8743a');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          m.ball(0.026, [Math.sin(a) * 0.775, 0.94, Math.cos(a) * 0.775], '#f0d9a0');
        }
      }, { rough: 0.5 }),
    ],
    face: { at: [0, 1.29, 0.645], eye: 0.11, gap: 0.15, drop: 0.23, mouth: 0.14, bend: 0.75, tilt: -0.42, lid: '#a03a4e' },
    arms: { at: [-0.05, 0.72, 0.03], color: '#6a4a38', long: 1.25 },
  },
  charco: {
    tall: 1.35,
    parts: [sculpted('charco', puddle, [-0.86, -0.06, -0.86], [0.86, 1.3, 0.86], 0.037, ([, y]) => tint.copy(hue('#2f7fb8')).lerp(hue('#7fd0ea'), clamp(y / 0.95)), { rough: 0.06 }, 0.12)],
    face: { at: [0, 0.6, 0.31], eye: 0.105, gap: 0.135, drop: 0.23, mouth: 0.14, bend: 0.9, tilt: -0.12, lid: '#4fa4d0' },
    arms: { at: [-0.36, 0.4, 0.05], color: '#4fa4d0', hand: '#8fd8ee' },
  },
  bota: {
    tall: 1.5,
    parts: [
      sculpted('bota', boot, [-0.48, -0.06, -0.58], [0.48, 1.46, 0.82], 0.031, ([, y, z]) => (y < 0.115 ? tint.copy(hue('#3a3a2e')) : y > 1.27 ? tint.copy(hue('#f0d25a')) : tint.copy(hue('#6fae4a')).lerp(hue('#8a6a48'), clamp((0.34 - y) * 5 + Math.sin(z * 17) * 0.4) * 0.6)), { rough: 0.22 }),
    ],
    face: { at: [0, 0.98, 0.235], eye: 0.11, gap: 0.135, drop: 0.24, mouth: 0.14, bend: 1.3, lid: '#5a9239' },
    arms: { at: [-0.32, 0.74, -0.05], color: '#4f8433' },
  },
  luna: {
    tall: 1.5,
    floats: true,
    parts: [sculpted('luna', moon, [-0.7, 0.12, -0.7], [0.7, 1.52, 0.7], 0.034, '#e3dccb', { rough: 0.9, glow: 0.07 }, 0.06)],
    face: { at: [0, 0.92, 0.565], eye: 0.115, gap: 0.155, drop: 0.26, mouth: 0.16, bend: 0.85, lid: '#cfc6b4', brow: '#8a8272' },
    arms: { at: [-0.55, 0.64, 0.08], color: '#cfc6b4' },
  },
  queso: {
    tall: 1.35,
    parts: [sculpted('queso', wedge, [-0.8, 0.18, -0.92], [0.8, 1.26, 0.4], 0.036, ([, , z], n) => tint.copy(hue('#ffcf4e')).lerp(hue('#e8963a'), clamp((-n[2] - 0.2) * 2) * (z < 0 ? 0.5 : 0)), { rough: 0.5 })],
    face: { at: [0, 0.84, 0.3], eye: 0.11, gap: 0.15, drop: 0.24, mouth: 0.17, lid: '#eab238', brow: '#a86a14' },
    arms: { at: [-0.64, 0.62, 0.12], color: '#d9982c' },
    legs: { x: 0.24, y: 0.3, ...LEGS },
  },
  raton: {
    tall: 1.75,
    parts: [
      sculpted('raton-traje', mouse.body, [-0.44, 0.02, -0.4], [0.44, 0.94, 0.44], 0.03, ([, y]) => tint.copy(y < 0.2 ? hue('#c4473a') : hue('#f1f0ec')), { rough: 0.6 }),
      sculpted('raton', mouse.head, [-0.54, 0.72, -0.34], [0.54, 1.52, 0.5], 0.026, paintMouse, { rough: 0.8 }),
      solid('raton-equipo', (m) => {
        ring(m, 0.26, 0.05, [0, 0.82, 0.01], '#e09a3a', [Math.PI / 2, 0, 0]);
        m.box([0.26, 0.17, 0.05], [0, 0.47, 0.29], '#6f8fa8', [-0.1, 0, 0], 0.02);
        for (const [x, color] of [[-0.07, '#e0584a'], [0, '#f0c040'], [0.07, '#6fbf7a']] as const) m.ball(0.022, [x, 0.565, 0.31], color);
        m.box([0.46, 0.5, 0.2], [0, 0.34, -0.36], '#c9ccd2', undefined, 0.07);
      }, { rough: 0.4 }),
      solid('raton-casco', (m) => m.ball(0.55, [0, 1.17, 0.04], '#d8f0ff', 0.94), { rough: 0.03, clear: 0.11 }),
    ],
    face: { at: [0, 1.13, 0.255], eye: 0.09, gap: 0.115, drop: 0.235, mouth: 0.07, bend: 1.1, lid: '#8f7d75' },
    arms: { at: [-0.3, 0.6, 0.02], color: '#e4e2dc', hand: '#e09a3a' },
  },
  telescopio: {
    tall: 1.75,
    parts: [
      solid('telescopio', (m) => {
        m.group([0, 1.18, 0], [Math.PI / 2 - 0.16, 0, 0], (tube) => {
          tube.cylinder(0.28, 0.6, [0, -0.2, 0], '#8a3a34', 0.31, 40);
          tube.cylinder(0.21, 0.4, [0, -0.56, 0], '#d9a850', 0.24, 36);
          tube.cylinder(0.14, 0.26, [0, -0.78, 0], '#8a3a34', 0.16, 32);
          for (const y of [-0.22, 0.12]) tube.cylinder(0.325, 0.07, [0, y, 0], '#e0b45c', 0.325, 40);
          tube.cylinder(0.33, 0.13, [0, 0.36, 0], '#e0b45c', 0.37, 44);
          tube.cylinder(0.3, 0.02, [0, 0.482, 0], '#2f3a58', 0.3, 40);
        });
      }, { rough: 0.25, metal: 0.2 }),
      solid('telescopio-pie', (m) => {
        m.box([0.34, 0.36, 0.22], [0, 0.58, 0.1], '#a8743a', undefined, 0.08);
        for (const a of [0.5, 2.6, 4.7]) m.group([Math.sin(a) * 0.08, 0.66, Math.cos(a) * 0.08], [0, a, 0], (leg) => leg.group([0, 0, 0], [-0.42, 0, 0], (tilted) => tilted.cylinder(0.035, 0.72, [0, -0.7, 0], '#8a5a30', 0.05, 14)));
      }, { rough: 0.6 }),
    ],
    face: { at: [0, 1.255, 0.475], eye: 0.2, gap: 0, drop: 0.515, mouth: 0.11, tilt: 0, lid: '#d9a850', brow: '#6a3a20' },
    arms: { at: [-0.17, 0.74, 0.1], color: '#8a5a30' },
  },
  lunes: {
    tall: 1.4,
    parts: [
      solid('lunes', (m) => {
        for (let i = 0; i < 4; i++) m.box([0.92, 1, 0.03], [i * 0.012, 0.3 - i * 0.012, -0.03 * i], i ? '#e8dfca' : '#fffaf0', undefined, 0.012);
        m.box([0.96, 0.27, 0.16], [0, 1.08, -0.03], '#c4473a', undefined, 0.04);
        for (const x of [-0.28, 0.28]) m.add(new TorusGeometry(0.07, 0.02, 10, 24), '#cfd3da', [x, 1.35, 0], [0, Math.PI / 2, 0]);
        // La esquina de la hoja se levanta.
        m.box([0.2, 0.2, 0.012], [0.36, 0.3, 0.03], '#f0e6d0', [0.5, 0, 0.78], 0.004);
      }, { rough: 0.85 }),
    ],
    face: { at: [0, 0.82, 0.02], eye: 0.11, gap: 0.15, drop: 0.26, mouth: 0.16, lid: '#d9cdb4' },
    arms: { at: [-0.46, 0.66, 0], color: '#c4473a' },
    legs: { x: 0.22, y: 0.3, ...LEGS },
  },
  fantasma: {
    tall: 1.62,
    floats: true,
    parts: [sculpted('fantasma', sheet, [-0.68, 0.02, -0.68], [0.68, 1.6, 0.68], 0.036, ([, y]) => tint.copy(hue('#a9b8e6')).lerp(hue('#ffffff'), clamp((y - 0.2) / 0.7)), { rough: 0.6, clear: 0.86 })],
    face: { at: [0, 1.14, 0.395], eye: 0.105, gap: 0.135, drop: 0.24, mouth: 0.13, bend: 1.1, tilt: -0.34, lid: '#d3dcf4', brow: '#7a86b4' },
    arms: { at: [-0.4, 0.84, 0.05], color: '#e8edfb', hand: '#ffffff' },
  },
  lupa: {
    tall: 1.85,
    parts: [
      solid('lupa', (m) => {
        ring(m, 0.44, 0.065, [0, 1.12, 0], '#d9a43c');
        m.cylinder(0.44, 0.05, [0, 1.12, -0.03], '#d5ecf5', 0.44, 48, [Math.PI / 2, 0, 0]);
        m.cylinder(0.05, 0.14, [0, 0.55, 0], '#d9a43c', 0.05, 20);
        m.cylinder(0.075, 0.42, [0, 0.16, 0], '#6a3a2a', 0.095, 24);
      }, { rough: 0.22 }),
      solid('lupa-gorro', (m) => {
        // Gorra de detective, con visera delante y detrás.
        m.add(new SphereGeometry(0.34, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 0.9), '#a8784a', [0, 1.5, 0]);
        for (const s of [-1, 1]) m.add(new SphereGeometry(0.26, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.16, 0.75), '#8a5c36', [0, 1.5, s * 0.25], [s * 0.18, 0, 0]);
        for (const s of [-1, 1]) m.box([0.05, 0.02, 0.5], [s * 0.12, 1.7, -0.02], '#8a5c36', [0, 0, -s * 0.3], 0.008);
        m.ball(0.045, [0, 1.75, 0], '#c4473a');
      }, { rough: 0.9 }),
    ],
    face: { at: [0, 1.2, 0.02], eye: 0.19, gap: 0, drop: 0.3, mouth: 0.13, lid: '#c2dfea', brow: '#6a3a2a' },
    arms: { at: [-0.09, 0.5, 0.02], color: '#6a3a2a' },
    legs: { x: 0.12, y: 0.2, ...LEGS },
  },
};

export const piecesOf = (who: Figure): readonly (() => unknown)[] => LOOKS[who].parts.map(({ make }) => make);
