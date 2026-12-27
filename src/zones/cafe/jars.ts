import { ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry } from 'three';
import type { Model } from '../../core/Model';
import { colorOf } from './cup';
import type { BaseId, ExtraId } from './menu';

const CORK = '#c79a63';
const CREAM = '#fff6e4';

/** Lo que cada tarro lleva en la tapa, para distinguirlos sin leer. Apoya en y = 0. */
const TOPS: Record<ExtraId, (m: Model) => void> = {
  niebla: (m) => {
    for (const [x, y, r] of [[-0.07, 0.05, 0.05], [0, 0.075, 0.068], [0.075, 0.05, 0.052]] as const) m.ball(r, [x, y, 0], '#ffffff');
  },
  risa: (m) => {
    m.ball(0.085, [0, 0.08, 0], '#ffc93a');
    for (const s of [-1, 1]) m.add(new TorusGeometry(0.017, 0.007, 8, 14, Math.PI), '#4a2a10', [s * 0.03, 0.095, 0.078]);
    m.add(new SphereGeometry(0.036, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1, 0.4), '#8a2a20', [0, 0.072, 0.076]);
  },
  siesta: (m) => {
    m.box([0.2, 0.07, 0.13], [0, 0, 0], '#ffffff', [0, 0.2, 0], 0.035);
    m.cone(0.055, 0.13, [0.01, 0.065, 0], '#6f86d0', 20, [0, 0, -0.35]).ball(0.022, [0.055, 0.19, 0], CREAM);
  },
  chispa: (m) => {
    const bolt = new Shape();
    for (const [i, [x, y]] of ([[0.02, 0.2], [-0.05, 0.09], [-0.008, 0.09], [-0.03, 0], [0.055, 0.12], [0.012, 0.12]] as const).entries()) i ? bolt.lineTo(x, y) : bolt.moveTo(x, y);
    m.add(new ExtrudeGeometry(bolt, { depth: 0.035, bevelEnabled: false }).translate(0, 0, -0.017), '#ffd21a');
  },
  miel: (m) => {
    m.cylinder(0.011, 0.17, [0, 0.05, 0], '#a8703a', 0.011, 10, [0, 0, -0.35]);
    for (let i = 0; i < 4; i++) m.add(new TorusGeometry(0.03 - Math.abs(i - 1.5) * 0.005, 0.012, 8, 20), '#c4864a', [-0.008 + i * 0.006, 0.015 + i * 0.019, 0], [Math.PI / 2, 0, 0]);
  },
  luna: (m) => {
    const moon = new Shape();
    moon.absarc(0, 0, 0.085, 0.7, Math.PI * 2 - 0.7, false);
    moon.absarc(0.05, 0, 0.066, Math.PI * 2 - 1.1, 1.1, true);
    m.add(new ExtrudeGeometry(moon, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }).translate(0, 0.088, -0.015), '#fff2b0');
  },
  pimienta: (m) => {
    m.group([0, 0.05, 0], [0, 0, -1.15], (chili) => chili.cone(0.042, 0.19, [0, -0.06, 0], '#e0301e', 18).ball(0.042, [0, -0.06, 0], '#e0301e').cylinder(0.01, 0.06, [0, -0.14, 0], '#4f8a3a', 0.014, 8));
  },
  menta: (m) => {
    for (const [turn, tilt] of [[0.3, 0.6], [2.4, 0.7], [4.4, 0.5]] as const) m.add(new SphereGeometry(0.075, 14, 8).scale(0.55, 0.16, 1).translate(0, 0, 0.06), '#3fb890', [0, 0.05, 0], [-tilt, turn, 0]);
  },
  confeti: (m) => {
    m.cone(0.07, 0.18, [0, 0, 0], '#f07ab0', 24).ball(0.026, [0, 0.185, 0], '#ffe14a');
    for (const y of [0.03, 0.08]) m.add(new TorusGeometry(0.068 - y * 0.38, 0.007, 8, 24), CREAM, [0, y, 0], [Math.PI / 2, 0, 0]);
  },
  recuerdo: (m) => {
    m.box([0.13, 0.08, 0.1], [0, 0, 0], CREAM, undefined, 0.008).cone(0.11, 0.075, [0, 0.078, 0], '#a85a9a', 4, [0, Math.PI / 4, 0]);
    m.box([0.03, 0.05, 0.01], [0, 0, 0.05], '#6a3a2a', undefined, 0.004).box([0.022, 0.05, 0.022], [0.042, 0.1, 0], '#c4473a', undefined, 0.004);
  },
  valor: (m) => {
    m.cylinder(0.075, 0.022, [0, 0.085, 0], '#ffcf4a', 0.075, 32, [Math.PI / 2, 0, 0]).cylinder(0.052, 0.028, [0, 0.085, 0], '#f0803a', 0.052, 28, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) m.box([0.03, 0.08, 0.008], [s * 0.025, -0.005, -0.005], '#c4473a', [0, 0, s * 0.3], 0.003);
  },
  melodia: (m) => {
    for (const s of [-1, 1]) m.add(new SphereGeometry(0.036, 16, 10).scale(1.2, 0.85, 0.8), '#2a3f6a', [s * 0.048 - 0.015, 0.036, 0], [0, 0, 0.3]).box([0.012, 0.13, 0.012], [s * 0.048 + 0.02, 0.04, 0], '#2a3f6a', undefined, 0.003);
    m.box([0.11, 0.026, 0.014], [0.018, 0.155, 0], '#2a3f6a', undefined, 0.004);
  },
};

export const JAR = { radius: 0.15, height: 0.27 };

/** Contenido, tapa y adorno de un tarro. El cristal va aparte. */
export const paintJar = (id: ExtraId) => (m: Model) => {
  const color = colorOf(id);
  m.cylinder(0.126, 0.18, [0, 0.022, 0], color, 0.126, 28);
  // Lo de dentro no es liso: son bolas de lo mismo.
  for (let i = 0; i < 9; i++) m.ball(0.035 + (i % 3) * 0.008, [Math.sin(i * 2.4) * 0.03 * Math.sqrt(i), 0.2, Math.cos(i * 2.4) * 0.03 * Math.sqrt(i)], color);
  m.cylinder(0.098, 0.05, [0, 0.262, 0], CORK, 0.112, 28);
  m.box([0.15, 0.085, 0.012], [0, 0.07, 0.143], CREAM, undefined, 0.005).box([0.1, 0.014, 0.012], [0, 0.114, 0.147], color, undefined, 0.003);
  m.group([0, 0.312, 0], [0, 0, 0], (top) => TOPS[id](top));
};

const handle = (m: Model, x: number, y: number, r: number, color: string, thick = 0.02) => m.add(new TorusGeometry(r, thick, 10, 24, Math.PI * 1.15), color, [x, y, 0], [0, 0, -Math.PI * 0.575]);

/** Las cuatro bebidas, cada una en lo suyo. */
export const POTS: Record<BaseId, (m: Model) => void> = {
  // Cafetera italiana, facetada.
  cafe: (m) => {
    m.cylinder(0.19, 0.2, [0, 0, 0], '#aeb6c2', 0.14, 8).cylinder(0.145, 0.035, [0, 0.2, 0], '#8c95a3', 0.145, 24).cylinder(0.135, 0.21, [0, 0.235, 0], '#bcc4cf', 0.185, 8);
    m.cone(0.19, 0.07, [0, 0.445, 0], '#aeb6c2', 8).ball(0.032, [0, 0.53, 0], '#2f2622').cone(0.05, 0.1, [-0.17, 0.37, 0], '#bcc4cf', 12, [0, 0, 0.9]);
    m.box([0.13, 0.03, 0.045], [0.22, 0.41, 0], '#2f2622', undefined, 0.012).box([0.035, 0.24, 0.045], [0.28, 0.2, 0], '#2f2622', [0, 0, 0.12], 0.014);
  },
  // Tetera panzuda con lunares.
  te: (m) => {
    m.ball(0.21, [0, 0.19, 0], '#f0a24a', 0.88).cylinder(0.11, 0.03, [0, 0, 0], '#e08a34').cylinder(0.105, 0.025, [0, 0.355, 0], '#e08a34', 0.1).ball(0.036, [0, 0.41, 0], CREAM);
    m.cylinder(0.05, 0.22, [-0.17, 0.15, 0], '#f0a24a', 0.026, 16, [0, 0, 0.85]);
    handle(m, 0.2, 0.2, 0.095, '#e08a34', 0.022);
    for (let i = 0; i < 9; i++) m.ball(0.022, [Math.sin(i * 0.7) * 0.2 * Math.cos((i % 3) * 0.5 - 0.4), 0.19 + Math.sin((i % 3) * 0.5 - 0.4) * 0.18, Math.cos(i * 0.7) * 0.2 * Math.cos((i % 3) * 0.5 - 0.4)], CREAM);
  },
  // Cazo de cobre con chocolate.
  cacao: (m) => {
    m.cylinder(0.185, 0.24, [0, 0, 0], '#c0653a', 0.2, 36).add(new TorusGeometry(0.2, 0.016, 10, 40), '#dd8a58', [0, 0.24, 0], [Math.PI / 2, 0, 0]).cylinder(0.18, 0.012, [0, 0.232, 0], '#6a3520', 0.18, 32);
    m.cylinder(0.024, 0.32, [0.18, 0.18, 0], '#5a3220', 0.03, 14, [0, 0, -1.25]).ball(0.045, [0.04, 0.25, 0.04], CREAM, 0.6).ball(0.038, [-0.05, 0.25, -0.02], CREAM, 0.6);
  },
  // Jarra de leche con su asa.
  leche: (m) => {
    m.cylinder(0.17, 0.3, [0, 0, 0], '#fdfaf2', 0.14, 36).cylinder(0.14, 0.08, [0, 0.3, 0], '#fdfaf2', 0.165, 36).add(new TorusGeometry(0.163, 0.012, 10, 40), '#4f9fd6', [0, 0.38, 0], [Math.PI / 2, 0, 0]);
    m.cylinder(0.169, 0.045, [0, 0.07, 0], '#4f9fd6', 0.164, 36).cone(0.05, 0.09, [-0.155, 0.32, 0], '#fdfaf2', 12, [0, 0, 1]);
    handle(m, 0.155, 0.2, 0.095, '#fdfaf2', 0.021);
  },
};
