import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Vector3 } from 'three';

const RINGS = 18;
const SIDES = 9;

/** Un brazo: sale de `base` hacia `out` y su punta llega a `tip`, donde se enrosca. */
export interface Arm {
  base: Vector3;
  out: Vector3;
  tip: Vector3;
  /** Vueltas de la punta; el signo dice hacia qué lado. */
  curl: number;
  thickness: number;
}

const p = new Vector3();
const q = new Vector3();
const tangent = new Vector3();
const side = new Vector3();
const up = new Vector3();
const UP = new Vector3(0, 1, 0);

/** Varios brazos sin huesos en una sola malla, que se recalcula en cada fotograma. */
export class Tentacles {
  readonly geometry = new BufferGeometry();
  private readonly position: BufferAttribute;
  private readonly normal: BufferAttribute;
  private readonly spine = Array.from({ length: RINGS + 1 }, () => new Vector3());

  /** `plain` los deja lisos, sin ventosas. */
  constructor(readonly arms: readonly Arm[], plain = false) {
    const count = arms.length * (RINGS + 1) * (SIDES + 1);
    this.position = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    this.normal = new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    const colors = new Float32Array(count * 3);
    const index: number[] = [];
    const skin = new Color('#ffffff');
    const under = new Color('#ffe6d8');
    const sucker = new Color('#c98f94');
    let v = 0;
    arms.forEach(() => {
      const start = v;
      for (let ring = 0; ring <= RINGS; ring++) {
        for (let s = 0; s <= SIDES; s++, v++) {
          // Las ventosas van por debajo, en dos filas.
          const below = !plain && Math.cos((s / SIDES) * Math.PI * 2) < -0.35;
          const color = below ? (ring % 2 === 0 ? sucker : under) : skin;
          colors.set([color.r, color.g, color.b], v * 3);
          if (ring < RINGS && s < SIDES) {
            const a = start + ring * (SIDES + 1) + s;
            const b = a + SIDES + 1;
            index.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
      }
    });
    this.geometry.setIndex(index);
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('normal', this.normal);
    this.geometry.setAttribute('color', new BufferAttribute(colors, 3));
  }

  update() {
    let v = 0;
    for (const { base, out, tip, curl, thickness } of this.arms) {
      this.bend(base, out, tip, curl);
      for (let ring = 0; ring <= RINGS; ring++) {
        const t = ring / RINGS;
        tangent.subVectors(this.spine[Math.min(RINGS, ring + 1)]!, this.spine[Math.max(0, ring - 1)]!).normalize();
        side.crossVectors(tangent, UP);
        if (side.lengthSq() < 0.02) side.crossVectors(tangent, out);
        side.normalize();
        up.crossVectors(side, tangent);
        const radius = thickness * ((1 - t) ** 0.75 * 0.88 + 0.12) * (ring === RINGS ? 0.3 : 1);
        const at = this.spine[ring]!;
        for (let s = 0; s <= SIDES; s++, v++) {
          const angle = (s / SIDES) * Math.PI * 2;
          p.copy(up).multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle));
          this.normal.setXYZ(v, p.x, p.y, p.z);
          this.position.setXYZ(v, at.x + p.x * radius, at.y + p.y * radius, at.z + p.z * radius);
        }
      }
    }
    this.position.needsUpdate = true;
    this.normal.needsUpdate = true;
  }

  /** Curva de Bézier hasta la punta y, en el último tramo, una espiral. */
  private bend(base: Vector3, out: Vector3, tip: Vector3, curl: number) {
    const reach = base.distanceTo(tip);
    const straight = curl === 0 ? RINGS : Math.round(RINGS * 0.68);
    for (let i = 0; i <= straight; i++) {
      const t = i / straight;
      const s = 1 - t;
      p.copy(base).addScaledVector(out, reach * 0.5);
      q.copy(tip).addScaledVector(out, reach * 0.12);
      q.y += reach * 0.3;
      this.spine[i]!.copy(base).multiplyScalar(s ** 3)
        .addScaledVector(p, 3 * s * s * t)
        .addScaledVector(q, 3 * s * t * t)
        .addScaledVector(tip, t ** 3);
    }
    if (curl === 0) return;
    // La espiral empieza en la dirección que traía el brazo y se cierra hacia arriba.
    tangent.subVectors(this.spine[straight]!, this.spine[straight - 1]!).normalize();
    side.copy(out).setY(0).normalize();
    let angle = Math.atan2(tangent.y, tangent.dot(side));
    let step = reach * 0.07 + 0.02;
    for (let i = straight + 1; i <= RINGS; i++) {
      angle += (curl * Math.PI * 2) / (RINGS - straight);
      step *= 0.88;
      this.spine[i]!.copy(this.spine[i - 1]!).addScaledVector(side, Math.cos(angle) * step);
      this.spine[i]!.y += Math.sin(angle) * step;
    }
  }

  dispose() {
    this.geometry.dispose();
  }
}
