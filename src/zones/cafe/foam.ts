/** Lados de la rejilla del líquido y de la del dibujo: el movimiento es suave y no necesita tanto detalle. */
const N = 48;
export const DOTS = 200;
const PULLS = 14;

/** Primer y último punto de cada fila que caen dentro de la taza; lo de fuera no se ve ni se calcula. */
const ROWS = Array.from({ length: DOTS }, (_, j) => {
  const half = Math.sqrt(Math.max(0, 0.25 - ((j + 0.5) / DOTS - 0.5) ** 2)) + 1.5 / DOTS;
  return [Math.max(0, Math.floor((0.5 - half) * DOTS)), Math.min(DOTS, Math.ceil((0.5 + half) * DOTS))] as const;
});

const clamp = (x: number, min: number, max: number) => (x < min ? min : x > max ? max : x);

/**
 * La superficie de una taza, vista desde arriba en un cuadrado de 0 a 1. Lo que se vierte aparta lo que
 * había, como en el papel marmolado, y el palillo arrastra el líquido, que sigue moviéndose al soltarlo.
 */
export class Foam {
  /** Cuánta leche hay en cada punto, de 0 a 1. */
  milk = new Float32Array(DOTS * DOTS);
  private spare = new Float32Array(DOTS * DOTS);
  private u = new Float32Array(N * N);
  private v = new Float32Array(N * N);
  private nextU = new Float32Array(N * N);
  private nextV = new Float32Array(N * N);
  private pressure = new Float32Array(N * N);
  private spill = new Float32Array(N * N);
  /** Rapidez del punto más movido; por debajo de un mínimo, está en calma. */
  private energy = 0;
  /** Se ha dibujado algo. */
  touched = false;
  /** Cambia cada vez que cambia el dibujo, para no repintarlo en balde. */
  version = 0;

  clear() {
    for (const field of [this.milk, this.u, this.v, this.pressure]) field.fill(0);
    this.energy = 0;
    this.touched = false;
    this.version++;
  }

  get calm() {
    return this.energy < 0.002;
  }

  /** Deja caer una gota de leche (o de café, con `milk` a 0) que empuja el resto hacia fuera. */
  drop(x: number, y: number, radius: number, milk: number) {
    const { milk: from, spare: to } = this;
    const square = radius * radius;
    for (let j = 0; j < DOTS; j++) {
      const dy = (j + 0.5) / DOTS - y;
      for (let i = 0; i < DOTS; i++) {
        const dx = (i + 0.5) / DOTS - x;
        const far = dx * dx + dy * dy;
        if (far < square) {
          to[j * DOTS + i] = milk;
          continue;
        }
        // De dónde venía lo que ahora está aquí: el área que entra es la que se aparta.
        const back = Math.sqrt(1 - square / far);
        to[j * DOTS + i] = this.sample(from, DOTS, x + dx * back, y + dy * back);
      }
    }
    this.milk = to;
    this.spare = from;
    this.version++;
    this.touched = true;
  }

  /** Mueve el palillo hasta un punto; `dx` y `dy` son lo que ha avanzado en `delta` segundos. */
  drag(x: number, y: number, dx: number, dy: number, delta: number, reach = 0.05) {
    const push = 1 / Math.max(delta, 1 / 120);
    const [speedX, speedY] = [clamp(dx * push, -2.4, 2.4), clamp(dy * push, -2.4, 2.4)];
    // Más allá apenas se nota.
    const far = Math.ceil(reach * 2.2 * N);
    const [col, row] = [Math.floor(x * N), Math.floor(y * N)];
    for (let j = Math.max(0, row - far); j <= Math.min(N - 1, row + far); j++) for (let i = Math.max(0, col - far); i <= Math.min(N - 1, col + far); i++) {
      const [cx, cy] = [(i + 0.5) / N - x, (j + 0.5) / N - y];
      const pull = Math.exp(-(cx * cx + cy * cy) / (reach * reach));
      if (pull < 0.01) continue;
      const k = j * N + i;
      this.u[k]! += (speedX - this.u[k]!) * pull;
      this.v[k]! += (speedY - this.v[k]!) * pull;
    }
    this.energy = Math.max(this.energy, Math.hypot(speedX, speedY));
    this.touched = true;
  }

  step(delta: number) {
    if (this.calm) return;
    this.settle();
    this.carry(delta);
  }

  /** Quita lo que haría que el líquido se comprimiera, y lo frena. */
  private settle() {
    const { u, v, pressure, spill } = this;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i;
      // Contra la pared de la taza no se mueve nada.
      if (Math.hypot((i + 0.5) / N - 0.5, (j + 0.5) / N - 0.5) > 0.485) u[k] = v[k] = 0;
    }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      spill[k] = -0.5 * (u[k + 1]! - u[k - 1]! + v[k + N]! - v[k - N]!);
    }
    for (let turn = 0; turn < PULLS; turn++) {
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const k = j * N + i;
        pressure[k] = (spill[k]! + pressure[k - 1]! + pressure[k + 1]! + pressure[k - N]! + pressure[k + N]!) / 4;
      }
    }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i;
      u[k]! -= 0.5 * (pressure[k + 1]! - pressure[k - 1]!);
      v[k]! -= 0.5 * (pressure[k + N]! - pressure[k - N]!);
    }
  }

  private carry(delta: number) {
    const { u, v, nextU, nextV } = this;
    const drag = Math.exp(-3.4 * delta);
    this.energy = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const x = (i + 0.5) / N - u[k]! * delta;
      const y = (j + 0.5) / N - v[k]! * delta;
      nextU[k] = this.sample(u, N, x, y) * drag;
      nextV[k] = this.sample(v, N, x, y) * drag;
      this.energy = Math.max(this.energy, Math.abs(nextU[k]!), Math.abs(nextV[k]!));
    }
    [this.u, this.nextU, this.v, this.nextV] = [nextU, u, nextV, v];
    const { milk, spare } = this;
    spare.set(milk);
    for (let j = 0; j < DOTS; j++) {
      const y = (j + 0.5) / DOTS;
      const [first, last] = ROWS[j]!;
      for (let i = first; i < last; i++) {
        const x = (i + 0.5) / DOTS;
        const du = this.sample(this.u, N, x, y);
        const dv = this.sample(this.v, N, x, y);
        if (Math.abs(du) + Math.abs(dv) > 0.004) spare[j * DOTS + i] = this.sample(milk, DOTS, x - du * delta, y - dv * delta);
      }
    }
    this.version++;
    this.milk = spare;
    this.spare = milk;
  }

  private sample(field: Float32Array, size: number, x: number, y: number) {
    const fx = clamp(x * size - 0.5, 0, size - 1.001);
    const fy = clamp(y * size - 0.5, 0, size - 1.001);
    const i = fx | 0;
    const j = fy | 0;
    const s = fx - i;
    const t = fy - j;
    const k = j * size + i;
    return (field[k]! * (1 - s) + field[k + 1]! * s) * (1 - t) + (field[k + size]! * (1 - s) + field[k + size + 1]! * s) * t;
  }
}
