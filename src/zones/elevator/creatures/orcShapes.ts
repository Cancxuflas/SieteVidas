import { Color } from 'three';
import { ball, blend, egg, limb, type Shape } from '../../../core/sculpt';
import type { V } from '../../../core/vec';
import { carve, clay, mirrored, type Paint, shared, union } from './clay';

/*
 * Anatomía de un orco de metro noventa, por piezas. El origen de cada una es su articulación
 * y mira hacia +z. La piel se pinta casi blanca: su verde lo pone el material de cada uno.
 */
export const HIP = 0.8;
export const LEG = { x: 0.155, thigh: 0.36 };
export const SHOULDER: V = [0.4, 0.59, -0.02];
export const NECK: V = [0, 0.72, 0.08];
export const UPPER_ARM = 0.32;
/** Centro del puño, desde el codo. */
export const FIST: V = [0, -0.37, 0.05];

const pale = new Color('#ffffff');
const belly = new Color('#fff3c9');
const flush = new Color('#e8a68c');
const tint = new Color();
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** Manchas suaves, para que la piel no sea de plástico. */
const mottle = ([x, y, z]: V) =>
  0.93 + 0.07 * Math.sin(x * 31 + Math.sin(y * 23) * 2) * Math.sin(y * 27 + z * 19) * Math.sin(z * 33 + x * 11);

const torso = union(
  0.1,
  egg([0, 0.02, 0], [0.26, 0.17, 0.2]),
  egg([0, 0.2, 0.07], [0.3, 0.25, 0.27]),
  egg([0, 0.47, 0], [0.36, 0.24, 0.24]),
  mirrored((s) => egg([s * 0.14, 0.51, 0.14], [0.16, 0.11, 0.1])),
  egg([0, 0.67, -0.07], [0.25, 0.13, 0.16]),
  mirrored((s) => ball([s * 0.35, 0.59, -0.02], 0.13)),
  egg([0, 0.55, -0.13], [0.26, 0.22, 0.13]),
);
const navel = ball([0, 0.17, 0.35], 0.026);

const upperArm = union(0.06, limb([0, 0, 0], [0, -UPPER_ARM, 0], 0.112, 0.082), egg([0, -0.15, 0.035], [0.098, 0.13, 0.095]), ball([0, 0, 0], 0.135), ball([0, -UPPER_ARM, 0], 0.088));

const fingers: Shape = (() => {
  const all = [-0.045, -0.015, 0.015, 0.045].flatMap((x) => [
    limb([x, -0.375, 0.02], [x * 1.05, -0.425, 0.06], 0.026, 0.024),
    limb([x * 1.05, -0.425, 0.06], [x, -0.375, 0.1], 0.024, 0.021),
  ]);
  return union(0.012, ...all);
})();
const forearm = union(
  0.02,
  union(0.06, limb([0, 0, 0], [0, -0.27, 0], 0.09, 0.058), egg([0, -0.09, 0.005], [0.098, 0.12, 0.092]), egg([0, -0.345, 0.015], [0.078, 0.07, 0.05])),
  fingers,
  limb([0.07, -0.32, 0.03], [0.035, -0.36, 0.105], 0.03, 0.023),
);

const thigh = union(0.05, limb([0, 0, 0], [0, -LEG.thigh, 0], 0.15, 0.1), ball([0, -LEG.thigh, 0.015], 0.1));
const shin = union(
  0.05,
  limb([0, 0, 0], [0, -0.33, 0], 0.095, 0.066),
  egg([0, -0.12, -0.03], [0.088, 0.13, 0.09]),
  egg([0, -0.385, 0.075], [0.085, 0.056, 0.15]),
  ball([-0.05, -0.4, 0.2], 0.038),
  ball([0, -0.4, 0.215], 0.036),
  ball([0.048, -0.4, 0.195], 0.034),
);

const EYE: V = [0.069, 0.232, 0.142];
const head: Shape = (() => {
  const mass = union(
    0.05,
    egg([0, 0.24, 0], [0.155, 0.155, 0.165]),
    mirrored((s) => ball([s * 0.1, 0.15, 0.085], 0.062)),
    egg([0, 0.075, 0.09], [0.168, 0.098, 0.145]),
    egg([0, 0.035, 0.175], [0.095, 0.05, 0.055]),
    egg([0, 0.145, 0.15], [0.1, 0.05, 0.07]),
    limb([0, -0.08, -0.04], [0, 0.12, 0.01], 0.135, 0.12),
  );
  const brow = mirrored((s) => limb([s * 0.02, 0.262, 0.166], [s * 0.125, 0.288, 0.118], 0.036, 0.029));
  const lip = limb([-0.085, 0.108, 0.208], [0.085, 0.108, 0.208], 0.024, 0.024);
  const nose = union(
    0.025,
    limb([0, 0.255, 0.165], [0, 0.205, 0.21], 0.027, 0.032),
    egg([0, 0.19, 0.215], [0.05, 0.038, 0.042]),
    mirrored((s) => ball([s * 0.042, 0.183, 0.202], 0.027)),
  );
  const ears = mirrored((s) => limb([s * 0.135, 0.205, -0.015], [s * 0.33, 0.285, -0.075], 0.05, 0.008));
  const mouth = limb([-0.105, 0.128, 0.2], [0.105, 0.128, 0.2], 0.011, 0.011);
  const nostrils = mirrored((s) => ball([s * 0.024, 0.17, 0.246], 0.013));
  const sockets = mirrored((s) => ball([s * EYE[0], EYE[1], EYE[2] + 0.022], 0.036));
  const hollows = mirrored((s) => limb([s * 0.165, 0.216, 0.035], [s * 0.29, 0.267, -0.033], 0.026, 0.006));
  return (p) => {
    let d = blend(mass(p), brow(p), 0.03);
    d = blend(blend(d, lip(p), 0.022), nose(p), 0.022);
    d = blend(d, ears(p), 0.03);
    d = carve(d, mouth(p), 0.012);
    d = carve(d, nostrils(p), 0.008);
    d = carve(d, sockets(p), 0.012);
    return carve(d, hollows(p), 0.014);
  };
})();

const skin = (make: (p: V, n: V, out: Color) => void): Paint => (p, n) => {
  tint.copy(pale);
  make(p, n, tint);
  return tint.multiplyScalar(mottle(p));
};

const paintHead = skin(([x, y, z], _, out) => {
  const nose = clamp(1 - Math.hypot(x, y - 0.185, z - 0.225) / 0.065);
  const ear = clamp((Math.abs(x) - 0.2) / 0.12);
  const lip = clamp(1 - Math.abs(y - 0.112) / 0.025) * clamp((z - 0.17) / 0.04);
  const lid = clamp(1 - Math.hypot(Math.abs(x) - EYE[0], y - EYE[1], z - EYE[2]) / 0.055);
  out.lerp(flush, Math.max(nose * 0.75, ear * 0.6, lip * 0.7, lid * 0.5));
  out.lerp(belly, clamp((0.09 - y) / 0.1) * 0.5);
});

export const orcSkin = {
  torso: () =>
    shared('orco-torso', () =>
      clay((p) => carve(torso(p), navel(p), 0.02), [-0.56, -0.22, -0.34], [0.56, 0.88, 0.42], 0.027,
        skin(([x, y, z], _, out) => void out.lerp(belly, clamp((z - 0.12) / 0.14) * clamp((0.5 - Math.abs(x) - Math.max(0, y - 0.35)) / 0.3) * 0.85)), 0.09)),
  head: () => shared('orco-cabeza', () => clay(head, [-0.38, -0.24, -0.22], [0.38, 0.44, 0.3], 0.0115, paintHead, 0.04)),
  upperArm: () => shared('orco-brazo', () => clay(upperArm, [-0.16, -0.43, -0.16], [0.16, 0.16, 0.16], 0.02, skin(() => {}))),
  forearm: () =>
    shared('orco-antebrazo', () =>
      clay(forearm, [-0.14, -0.47, -0.13], [0.14, 0.11, 0.16], 0.0115, skin(([, y], __, out) => void out.lerp(flush, clamp((-0.39 - y) / 0.05) * 0.35)), 0.03)),
  thigh: () => shared('orco-muslo', () => clay(thigh, [-0.18, -0.49, -0.18], [0.18, 0.17, 0.18], 0.024, skin(() => {}))),
  shin: () => shared('orco-pierna', () => clay(shin, [-0.13, -0.47, -0.15], [0.13, 0.12, 0.27], 0.0145, skin(([, , z], __, out) => void out.lerp(flush, clamp((z - 0.17) / 0.06) * 0.35)), 0.03)),
};

/** Tela pegada al cuerpo: la misma forma, un poco más gruesa y recortada. */
const cloth = (body: Shape, thickness: number, cut: Shape): Shape => (p) => Math.max(body(p) - thickness, cut(p));
const fabric: Paint = (p) => tint.copy(pale).multiplyScalar(0.94 + 0.06 * Math.sin(p[1] * 190) * Math.sin((p[0] + p[2]) * 190));
const wavy = ([x, , z]: V) => Math.sin(Math.atan2(x, z) * 9) * 0.013;

const apronTop = cloth(torso, 0.042, (q) => Math.max(-0.02 - q[1], q[1] - 0.57, Math.abs(q[0]) - (q[1] > 0.3 ? 0.17 : 0.25), 0.02 - q[2]));
const plate = union(
  0.02,
  cloth(ball([0, 0.005, 0], 0.15), 0.012, (q) => -0.02 - q[1]),
  limb([0.08, 0.12, 0], [0.16, 0.25, 0], 0.036, 0.004),
  limb([0, 0.13, 0.06], [0.03, 0.24, 0.11], 0.03, 0.004),
  limb([0, 0.13, -0.06], [0.03, 0.24, -0.11], 0.03, 0.004),
);

export const orcWear = {
  trousers: () =>
    shared('orco-pantalon', () => clay(cloth(torso, 0.017, (p) => p[1] - 0.075), [-0.36, -0.24, -0.32], [0.36, 0.12, 0.4], 0.025, fabric)),
  trouserLeg: () =>
    shared('orco-pernera', () => clay(cloth(thigh, 0.021, (p) => -0.3 - p[1] + wavy(p)), [-0.2, -0.36, -0.2], [0.2, 0.2, 0.2], 0.021, fabric)),
  belt: () =>
    shared('orco-cinturon', () => clay(cloth(torso, 0.034, (p) => Math.abs(p[1] - 0.06 - p[2] * -0.1) - 0.042), [-0.38, -0.04, -0.32], [0.38, 0.16, 0.42], 0.02, '#ffffff')),
  vest: () =>
    shared('orco-chaleco', () =>
      clay(
        cloth(torso, 0.024, (p) => Math.max(0.1 - p[1] + wavy(p), p[1] - 0.735, p[2] > -0.05 ? 0.075 + (p[1] - 0.1) * 0.1 - Math.abs(p[0]) : -1, Math.abs(p[0]) - 0.36)),
        [-0.45, 0.04, -0.34], [0.45, 0.82, 0.4], 0.02, fabric,
      )),
  apron: () =>
    shared('orco-delantal', () =>
      clay(
        (p) => {
          const top = apronTop(p);
          // El faldón cuelga recto desde la barriga.
          const fold = Math.sin(p[0] * 34) * 0.009;
          const flap = Math.max(Math.abs(p[2] - 0.3 - fold) - 0.016, Math.abs(p[0]) - 0.23, Math.abs(p[1] + 0.13) - 0.25);
          return blend(top, flap, 0.05);
        },
        [-0.34, -0.42, 0], [0.34, 0.66, 0.44], 0.018, fabric,
      )),
  shawl: () =>
    shared('orco-chal', () =>
      clay(cloth(torso, 0.05, (p) => Math.max(0.36 + Math.abs(p[0]) * 0.25 - p[1] + wavy(p) - (p[2] > 0 ? 0.08 : 0), p[1] - 0.76)), [-0.6, 0.2, -0.4], [0.6, 0.84, 0.44], 0.022, fabric)),
  bracer: () =>
    shared('orco-brazalete', () => clay(cloth(forearm, 0.014, (p) => Math.abs(p[1] + 0.2) - 0.07), [-0.14, -0.3, -0.14], [0.14, -0.1, 0.14], 0.014, fabric)),
  pauldron: () =>
    shared('orco-hombrera', () =>
      clay(plate,
        [-0.19, -0.05, -0.19], [0.22, 0.28, 0.19], 0.014, '#ffffff')),
};

/** Casquete que sigue el cráneo: la base de cualquier peinado. */
const scalp = (thickness: number, from: number): Shape => {
  const skull = egg([0, 0.24, 0], [0.155, 0.155, 0.165]);
  return (p) => Math.max(skull(p) - thickness, from - p[1] + p[2] * 0.55);
};
const strands: Paint = (p) => tint.copy(pale).multiplyScalar(0.82 + 0.18 * Math.sin(p[0] * 210 + Math.sin(p[1] * 40)));
const BOX: readonly [V, V] = [[-0.24, -0.2, -0.36], [0.24, 0.68, 0.24]];

export const HAIRS = ['cresta', 'moño', 'trenzas', 'rapado'] as const;
export type Hair = (typeof HAIRS)[number] | 'abuela' | 'cria';
const hairs: Record<Hair, Shape> = {
  cresta: union(0.03, ...Array.from({ length: 7 }, (_, i) => {
    const a = -0.5 + i * 0.42;
    const at = (r: number): V => [0, 0.24 + Math.cos(a) * r, -Math.sin(a) * r + 0.0];
    return limb(at(0.14), at(0.29 - Math.abs(i - 2.5) * 0.018), 0.04, 0.009);
  })),
  'moño': union(0.02, scalp(0.016, 0.31), limb([0, 0.39, -0.04], [0, 0.45, -0.07], 0.045, 0.03), egg([0, 0.5, -0.09], [0.07, 0.06, 0.07]), limb([0, 0.51, -0.12], [0, 0.38, -0.27], 0.045, 0.01)),
  trenzas: union(0.012, scalp(0.02, 0.29), mirrored((s) => union(0.01, ...Array.from({ length: 7 }, (_, i) => ball([s * (0.15 + i * 0.006), 0.2 - i * 0.05, 0.02 + i * 0.012], 0.036 - i * 0.002))))),
  rapado: scalp(0.005, 0.33),
  abuela: union(0.02, scalp(0.022, 0.29), egg([0, 0.44, -0.09], [0.095, 0.085, 0.09]), mirrored((s) => egg([s * 0.12, 0.27, 0.07], [0.035, 0.05, 0.045]))),
  cria: union(0.02, scalp(0.012, 0.33), mirrored((s) => limb([s * 0.09, 0.37, -0.03], [s * 0.18, 0.5, -0.06], 0.035, 0.02)), limb([0, 0.38, 0.06], [0.03, 0.45, 0.12], 0.03, 0.008)),
};
export const orcHair = (kind: Hair) => shared(`orco-pelo-${kind}`, () => clay(hairs[kind], ...BOX, 0.0125, strands, 0.035));

const beard = union(
  0.02,
  mirrored((s) => limb([s * 0.14, 0.13, 0.08], [s * 0.1, 0.02, 0.15], 0.034, 0.045)),
  limb([-0.07, 0.01, 0.185], [0.07, 0.01, 0.185], 0.045, 0.045),
  limb([0, 0, 0.18], [0, -0.17, 0.2], 0.065, 0.014),
  mirrored((s) => limb([s * 0.05, 0, 0.17], [s * 0.06, -0.12, 0.18], 0.05, 0.01)),
);
export const orcBeard = () => shared('orco-barba', () => clay(beard, [-0.22, -0.22, 0.02], [0.22, 0.2, 0.28], 0.0125, strands, 0.035));

/** Colmillos, ojos y lo que no depende de cada uno. */
const ivory: Paint = (p) => tint.set('#fff4d6').lerp(flush.clone().set('#b98a55'), clamp((0.135 - p[1]) / 0.03));
export const orcTusks = () =>
  shared('orco-colmillos', () =>
    clay(
      mirrored((s) => union(0.012, limb([s * 0.068, 0.095, 0.206], [s * 0.08, 0.14, 0.228], 0.021, 0.017), limb([s * 0.08, 0.14, 0.228], [s * 0.076, 0.195, 0.222], 0.017, 0.003))),
      [-0.12, 0.05, 0.16], [0.12, 0.22, 0.27], 0.0065, ivory, 0.02,
    ));

const iris = new Color('#ffc531');
const pupil = new Color('#140c06');
const white = new Color('#fff3c4');
export const orcEyes = () =>
  shared('orco-ojos', () =>
    clay(
      mirrored((s) => ball([s * EYE[0], 0, 0], 0.033)),
      [-0.12, -0.05, -0.05], [0.12, 0.05, 0.05], 0.0055,
      ([x, y]) => {
        const r = Math.hypot(Math.abs(x) - EYE[0] + 0.004, y);
        return tint.copy(r < 0.01 ? pupil : r < 0.0225 ? iris : white);
      },
      0.02,
    ));
export const EYES_AT: V = [0, EYE[1] - 0.004, EYE[2] - 0.004];

/** Todo lo que se esculpe para una aldea, en pasos sueltos. */
export const ORC_PIECES: readonly (() => unknown)[] = [
  ...Object.values(orcSkin),
  ...Object.values(orcWear),
  ...([...HAIRS, 'abuela', 'cria'] as const).map((kind) => () => orcHair(kind)),
  orcBeard,
  orcTusks,
  orcEyes,
];
