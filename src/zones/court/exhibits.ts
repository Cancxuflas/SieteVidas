import { TorusGeometry } from 'three';
import type { Model } from '../../core/Model';
import { dice } from '../../core/random';
import type { ItemLook } from './cases';

const PAPER = '#fdf6e6';
const INK = '#4a3c40';

/** Hoja de pie, algo inclinada hacia atrás, para poder leerla. */
const sheet = (m: Model, w: number, h: number, color: string, draw: (m: Model) => void) =>
  m.group([0, 0, 0], [-0.22, 0, 0], (page) => {
    page.box([w, h, 0.022], [0, 0, 0], color, undefined, 0.008);
    page.group([0, 0, 0.012], [0, 0, 0], draw);
  });
const flat = (m: Model, w: number, h: number, x: number, y: number, color: string, turn = 0) => m.box([w, h, 0.008], [x, y, 0], color, [0, 0, turn], 0.002);
const disc = (m: Model, r: number, x: number, y: number, color: string, z = 0) => m.cylinder(r, 0.01, [x, y, z], color, r, 24, [Math.PI / 2, 0, 0]);
const writing = (m: Model, rows: number, w: number, x: number, y: number, gap: number, color = INK) => {
  for (let i = 0; i < rows; i++) {
    const long = w * (i === rows - 1 ? 0.55 : 0.86 + (i % 2) * 0.14);
    flat(m, long, 0.012, x - (w - long) / 2, y - i * gap, color);
  }
};
const polaroid = (m: Model, back: string, draw: (m: Model) => void) =>
  sheet(m, 0.38, 0.44, '#ffffff', (page) => {
    flat(page, 0.32, 0.3, 0, 0.11, back);
    page.group([0, 0, 0.006], [0, 0, 0], draw);
    flat(page, 0.16, 0.012, 0, 0.05, INK);
  });

/** Las dieciocho pruebas, cada una con su base en y = 0. */
export const EXHIBITS: Record<ItemLook, (m: Model) => void> = {
  migas: (m) => {
    m.box([0.34, 0.3, 0.1], [0, 0, 0], '#e8eef2', [-0.1, 0, 0], 0.045);
    m.box([0.35, 0.035, 0.05], [0, 0.29, -0.03], '#c4473a', [-0.1, 0, 0], 0.012);
    const roll = dice(4);
    for (let i = 0; i < 26; i++) {
      const u = roll.between(-1, 1);
      m.ball(roll.between(0.012, 0.024), [u * 0.13, 0.05 + (1 - u * u) * 0.15 + roll.between(-0.015, 0.015), 0.05], roll.pick(['#c98a45', '#a8662c', '#e2b878']), 0.8);
    }
  },
  manual: (m) => {
    m.group([0, 0, 0], [-0.22, 0, 0], (book) => {
      book.box([0.33, 0.44, 0.055], [0, 0, 0], PAPER, undefined, 0.012);
      book.box([0.35, 0.46, 0.018], [0, -0.01, 0.034], '#4f86b5', undefined, 0.008);
      book.box([0.35, 0.46, 0.018], [0, -0.01, -0.034], '#3d6f9a', undefined, 0.008);
      book.box([0.2, 0.13, 0.02], [0, 0.2, 0.046], '#d8483f', undefined, 0.03);
      for (const x of [-0.05, 0.05]) book.box([0.08, 0.05, 0.012], [x, 0.31, 0.046], '#f6dda6', undefined, 0.01);
      book.group([0, 0, 0.046], [0, 0, 0], (front) => writing(front, 2, 0.24, 0, 0.13, 0.045, '#fdf6e6'));
    });
  },
  'foto-pan': (m) =>
    polaroid(m, '#8fc0c8', (page) => {
      flat(page, 0.32, 0.07, 0, 0.11, '#c98f5a');
      page.box([0.13, 0.08, 0.02], [0, 0.17, 0], '#d8483f', undefined, 0.02);
      page.box([0.09, 0.1, 0.016], [0.02, 0.28, 0], '#b56a2c', [0, 0, 0.3], 0.02);
      page.box([0.068, 0.078, 0.02], [0.017, 0.291, 0], '#f6dda6', [0, 0, 0.3], 0.014);
      for (const x of [-0.055, 0, 0.055]) flat(page, 0.006, 0.03, x, 0.262, '#ffffff');
    }),
  filtro: (m) => {
    m.cylinder(0.2, 0.035, [0, 0, 0], '#e9eef0', 0.22, 40);
    m.cylinder(0.185, 0.012, [0, 0.03, 0], '#c3d0d6', 0.185, 40);
    const roll = dice(9);
    for (let i = 0; i < 12; i++) m.ball(roll.between(0.035, 0.06), [roll.between(-0.11, 0.05), 0.06, roll.between(-0.1, 0.09)], roll.pick(['#a9a3b5', '#bcb6c6', '#96a4b8']), 0.7);
    m.cylinder(0.05, 0.02, [0.12, 0.05, 0.05], '#d9583f', 0.05, 24, [0.4, 0, 0]);
    for (const [x, z] of [[0.08, 0.13], [0.0, 0.15]] as const) m.cylinder(0.032, 0.012, [x, 0.045, z], '#c98a4a', 0.032, 24, [0.3, 0, 0]);
  },
  postal: (m) =>
    sheet(m, 0.52, 0.36, PAPER, (page) => {
      flat(page, 0.48, 0.32, 0, 0.02, '#9fdcf0');
      flat(page, 0.48, 0.11, 0, 0.1, '#3f9fc9');
      flat(page, 0.48, 0.09, 0, 0.02, '#f4d58f');
      disc(page, 0.045, 0.15, 0.27, '#ffb02e');
      page.group([-0.13, 0.05, 0.006], [0, 0, 0], (palm) => {
        flat(palm, 0.02, 0.17, 0, 0, '#8a5a30', 0.12);
        for (const a of [-1.2, -0.5, 0.4, 1.1]) flat(palm, 0.03, 0.1, -0.02, 0.16, '#5f9a3f', a);
      });
      // Una silueta de calcetín tumbada en la arena.
      page.box([0.11, 0.035, 0.014], [0.07, 0.05, 0.004], '#d9583f', [0, 0, 0.1], 0.014);
      page.box([0.035, 0.06, 0.014], [0.12, 0.055, 0.004], '#f4e6c8', [0, 0, 0.1], 0.014);
    }),
  'foto-cajon': (m) =>
    polaroid(m, '#a8743a', (page) => {
      flat(page, 0.28, 0.24, 0, 0.14, '#6a4424');
      ['#d9583f', '#4f8fb0', '#5f9a3f', '#f0b94e', '#8a5fc0', '#e6e0d6', '#d85f86', '#3f9a8a', '#e07a28'].forEach((color, i) => {
        page.box([0.05, 0.07, 0.014], [-0.085 + (i % 3) * 0.085, 0.15 + Math.floor(i / 3) * 0.075, 0.004], color, [0, 0, Math.sin(i * 5) * 0.5], 0.014);
      });
    }),
  pila: (m) => {
    m.cylinder(0.095, 0.34, [0, 0, 0], '#2f2a34', 0.095, 32);
    m.cylinder(0.097, 0.1, [0, 0.24, 0], '#d9a850', 0.097, 32);
    m.cylinder(0.034, 0.03, [0, 0.34, 0], '#cfd3da', 0.034, 20);
    // Medidor casi vacío.
    m.box([0.07, 0.16, 0.02], [0, 0.05, 0.09], '#fdf6e6', undefined, 0.008);
    m.box([0.05, 0.014, 0.02], [0, 0.058, 0.095], '#e0483a', undefined, 0.004);
  },
  baba: (m) => {
    m.cylinder(0.2, 0.05, [0, 0.07, 0], '#cfe6ee', 0.21, 40, [0.5, 0, 0]);
    m.group([0, 0.09, 0.02], [0.5, 0, 0], (dish) => {
      dish.cylinder(0.18, 0.012, [0, 0.04, 0], '#f2f7f5', 0.18, 40);
      dish.ball(0.075, [-0.02, 0.05, 0.01], '#8fd0dc', 0.35);
      dish.ball(0.04, [0.07, 0.05, 0.05], '#8fd0dc', 0.4);
      dish.ball(0.022, [0.02, 0.05, -0.08], '#8fd0dc', 0.4);
    });
    m.box([0.24, 0.05, 0.14], [0, 0, -0.02], '#a8743a', undefined, 0.015);
  },
  excusas: (m) =>
    sheet(m, 0.32, 0.44, '#ffe9a0', (page) => {
      flat(page, 0.32, 0.05, 0, 0.385, '#c4473a');
      writing(page, 4, 0.24, 0, 0.33, 0.055);
      writing(page, 1, 0.42, 0, 0.09, 0.05, INK);
      for (const y of [0.07, 0.05, 0.03]) flat(page, 0.23, 0.008, 0, y, '#d8362a');
    }),
  billete: (m) =>
    sheet(m, 0.54, 0.24, '#f6c0a8', (page) => {
      flat(page, 0.54, 0.05, 0, 0.19, '#c4473a');
      flat(page, 0.006, 0.17, 0.13, 0.01, INK);
      writing(page, 3, 0.26, -0.09, 0.145, 0.045);
      disc(page, 0.04, 0.2, 0.1, '#ffb02e');
      for (const y of [0.03, 0.045]) flat(page, 0.09, 0.008, 0.2, y, '#3f9fc9');
    }),
  crema: (m) => {
    m.cylinder(0.085, 0.06, [0, 0, 0], '#ffffff', 0.09, 28);
    m.box([0.2, 0.31, 0.12], [0, 0.055, 0], '#ffa83a', undefined, 0.05);
    m.box([0.22, 0.03, 0.03], [0, 0.355, 0], '#ff9320', undefined, 0.012);
    disc(m, 0.055, 0, 0.255, '#fff0b8', 0.06);
    for (const x of [-0.034, 0.034]) m.box([0.05, 0.075, 0.012], [x, 0.09, 0.06], '#fffaf0', undefined, 0.01);
  },
  frasco: (m) => {
    m.cylinder(0.13, 0.16, [0, 0.015, 0], '#6fbfe0', 0.13, 36);
    m.cylinder(0.145, 0.018, [0, 0, 0], '#e4f3f8', 0.145, 36);
    for (const y of [0.17, 0.27]) m.add(new TorusGeometry(0.138, 0.012, 10, 36), '#e4f3f8', [0, y, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) m.cylinder(0.007, 0.26, [Math.sin(i * 0.785) * 0.138, 0.01, Math.cos(i * 0.785) * 0.138], '#e4f3f8', 0.007, 8);
    m.cylinder(0.12, 0.06, [0, 0.28, 0], '#c4473a', 0.12, 32);
    m.box([0.15, 0.08, 0.012], [0, 0.05, 0.135], PAPER, undefined, 0.006);
    m.box([0.09, 0.012, 0.012], [0, 0.085, 0.141], INK, undefined, 0.003);
  },
  calendario: (m) =>
    sheet(m, 0.42, 0.42, PAPER, (page) => {
      flat(page, 0.42, 0.075, 0, 0.345, '#b8435a');
      for (let i = 0; i < 20; i++) {
        const on = [2, 6, 8, 13, 17].includes(i);
        const [x, y] = [-0.15 + (i % 5) * 0.075, 0.265 - Math.floor(i / 5) * 0.075];
        flat(page, 0.06, 0.06, x, y, on ? '#4f8fd0' : '#ece2cc');
        if (on) page.ball(0.014, [x, y + 0.03, 0.008], '#ffffff', 1.4);
      }
      for (const x of [-0.12, 0.12]) page.cylinder(0.012, 0.05, [x, 0.4, 0.004], '#8f98a4');
    }),
  varilla: (m) => {
    m.box([0.46, 0.05, 0.16], [0, 0, 0], '#8a5a30', undefined, 0.02);
    m.cylinder(0.014, 0.22, [-0.14, 0.04, 0], '#aeb6c0', 0.014, 12, [0, 0, 0.1]);
    m.cylinder(0.014, 0.25, [-0.162, 0.255, 0], '#aeb6c0', 0.014, 12, [0, 0, -1.25]);
    m.ball(0.026, [0.075, 0.335, 0], '#f0d9a0');
    m.box([0.1, 0.11, 0.005], [0.04, 0.215, 0.012], '#b8435a', [0, 0, 0.35], 0.002);
  },
  parte: (m) => {
    m.box([0.5, 0.37, 0.1], [0, 0.03, 0], '#5a4a52', undefined, 0.04);
    m.box([0.44, 0.31, 0.02], [0, 0.06, 0.045], '#7fc0e4', undefined, 0.02);
    disc(m, 0.06, 0.08, 0.27, '#ffc93a', 0.05);
    for (const [x, y, r] of [[-0.08, 0.2, 0.055], [-0.02, 0.23, 0.065], [0.05, 0.2, 0.05]] as const) disc(m, r, x, y, '#ffffff', 0.056);
    for (const x of [-0.07, 0, 0.06]) m.box([0.012, 0.04, 0.01], [x, 0.09, 0.055], '#2f6fb0', [0, 0, -0.3], 0.004);
    for (const x of [-0.14, 0.14]) m.box([0.05, 0.04, 0.12], [x, 0, 0], '#3a2e34');
  },
  molde: (m) => {
    m.box([0.44, 0.4, 0.06], [0, 0, 0], '#f3ede2', [-0.2, 0, 0], 0.03);
    m.group([0, 0.2, 0.0], [-0.2, 0, 0], (cast) => {
      disc(cast, 0.14, 0, 0, '#b8a88e', 0.028);
      disc(cast, 0.118, 0, 0, '#8f7f68', 0.032);
      // Las dos paletas del culpable.
      for (const x of [-0.029, 0.029]) cast.box([0.052, 0.085, 0.022], [x, 0.055, 0.034], '#fffdf6', undefined, 0.012);
    });
  },
  roca: (m) => {
    m.cylinder(0.17, 0.05, [0, 0, 0], '#8a5a30', 0.15, 32);
    for (const [r, x, y, z, c] of [[0.13, 0, 0.16, 0, '#a7a5ad'], [0.1, 0.08, 0.2, 0.02, '#98959f'], [0.09, -0.08, 0.13, 0.04, '#b5b3ba'], [0.075, -0.03, 0.25, -0.02, '#a19ea8']] as const) m.ball(r, [x, y, z], c, 0.88);
    for (const [x, y, z, r] of [[0.02, 0.17, 0.125, 0.026], [-0.09, 0.14, 0.12, 0.018], [0.11, 0.22, 0.11, 0.02]] as const) m.cylinder(r, 0.012, [x, y, z - 0.006], '#77747f', r, 18, [Math.PI / 2, 0, 0]);
  },
  patente: (m) =>
    sheet(m, 0.36, 0.42, '#f0dcae', (page) => {
      for (const y of [0, 0.42]) page.cylinder(0.03, 0.42, [-0.21, y, 0], '#dcc089', 0.03, 18, [0, 0, -Math.PI / 2]);
      disc(page, 0.075, -0.05, 0.28, '#ffcf4e');
      for (const [x, y, r] of [[-0.075, 0.3, 0.018], [-0.03, 0.26, 0.022], [-0.035, 0.315, 0.012]] as const) disc(page, r, x, y, '#c98f20', 0.004);
      writing(page, 3, 0.24, 0, 0.17, 0.04);
      disc(page, 0.035, 0.1, 0.06, '#c4473a', 0.004);
    }),
};
