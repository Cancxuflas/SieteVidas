import type { Phase } from './store';

/** Lo que dura cada tramo, en segundos. */
export const TIMES = { closing: 0.9, moving: 2.4, opening: 1.2 };
/** La planta nueva se monta con las puertas ya cerradas y el ascensor en marcha. */
const SWAP = 0.35;

/** El trayecto: cierra, sube, cambia de mundo sin que se vea y vuelve a abrir. */
export class Ride {
  phase: Phase = 'closed';
  shown: number | null = null;
  /** De 0, puertas cerradas, a 1, abiertas. */
  door = 0;
  /** Segundos de marcha. */
  time = 0;
  /** Planta que marca la aguja. */
  needle = 0;
  /** Lo recorrido y a qué velocidad, para las luces que pasan. */
  travelled = 0;
  speed = 0;

  /**
   * `ready` dice si el mundo de destino ya está preparado: mientras no, se sigue subiendo.
   * `hurry` acorta la espera para quien prefiere menos movimiento.
   */
  step(delta: number, target: number | null, ready = true, hurry = false) {
    const speed = hurry ? 3 : 1;
    const cruise = this.phase === 'moving' ? Math.min(1, Math.max(0.12, (TIMES.moving - this.time) / 0.9)) * 3.4 : 0;
    this.speed += (cruise - this.speed) * Math.min(1, delta * 5);
    this.travelled += this.speed * delta;
    if (this.phase === 'open' && target !== this.shown) this.phase = 'closing';
    if (this.phase === 'closed' && target !== null) this.start();
    if (this.phase === 'closing') {
      this.door = Math.max(0, this.door - (delta * speed) / TIMES.closing);
      if (this.door === 0) {
        if (target === null) {
          this.phase = 'closed';
          this.shown = null;
        } else this.start();
      }
    } else if (this.phase === 'moving') {
      this.time += delta * speed;
      if (!ready) this.time = Math.min(this.time, SWAP);
      if (target === null) {
        this.phase = 'closed';
        this.shown = null;
        return;
      }
      if (this.time > SWAP && this.shown !== target) {
        this.shown = target;
        // Si se cambia de idea a medio camino, el viaje se alarga.
        this.time = Math.min(this.time, SWAP + 0.01);
      }
      this.needle += (target - this.needle) * Math.min(1, (delta * speed * 2.6) / TIMES.moving);
      if (this.time >= TIMES.moving) {
        this.needle = target;
        this.phase = 'opening';
      }
    } else if (this.phase === 'opening') {
      this.door = Math.min(1, this.door + (delta * speed) / TIMES.opening);
      if (this.door === 1) this.phase = 'open';
    }
  }

  private start() {
    this.phase = 'moving';
    this.time = 0;
  }
}

/** Fuerza del traqueteo: arranca y frena con un tirón. */
export function shake(ride: Ride): number {
  if (ride.phase !== 'moving') return 0;
  const t = ride.time / TIMES.moving;
  return 0.35 + Math.exp(-t * 14) * 1.2 + Math.exp(-(1 - t) * 14) * 1.2;
}
