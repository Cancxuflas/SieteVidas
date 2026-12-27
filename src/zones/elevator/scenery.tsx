import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  type Group,
  type Material,
  MathUtils,
  type Mesh,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import { useDisposable } from '../../core/useDisposable';
import type { Mood } from './floors';
import { dice } from '../../core/random';

/** Suelo ondulado: `height` y `color` dependen del punto, en metros. */
export function terrain(
  size: number,
  cells: number,
  height: (x: number, z: number) => number,
  color: (x: number, z: number, out: Color) => void,
  /** Cada casilla de un solo color, como las baldosas. */
  tiled = false,
) {
  const plane = new PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2).translate(0, 0, -size / 2 + 1);
  const geometry = tiled ? plane.toNonIndexed() : plane;
  if (tiled) plane.dispose();
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const tint = new Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    position.setY(i, height(x, z));
    if (!tiled) color(x, z, tint);
    else if (i % 6 === 0) {
      // Los seis vértices de una casilla van seguidos; el segundo y el tercero son esquinas opuestas.
      color((position.getX(i + 1) + position.getX(i + 5)) / 2, (position.getZ(i + 1) + position.getZ(i + 5)) / 2, tint);
    }
    colors.set([tint.r, tint.g, tint.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function Ground({ make, rough = 0.95 }: { make: () => BufferGeometry; rough?: number }) {
  const geometry = useDisposable(make, [make]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={rough} />
    </mesh>
  );
}

const clearStart = (seed: number) => dice(seed ^ 0x5bd1e995);

export function Sky({ mood, seed }: { mood: Mood; seed: number }) {
  const dome = useDisposable(() => {
    const geometry = new SphereGeometry(90, 24, 24);
    const position = geometry.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    const [top, horizon] = mood.sky.map((color) => new Color(color)) as [Color, Color];
    const tint = new Color();
    for (let i = 0; i < position.count; i++) {
      const t = MathUtils.smoothstep(position.getY(i) / 90, 0.02, 0.6);
      tint.copy(horizon).lerp(top, t);
      colors.set([tint.r, tint.g, tint.b], i * 3);
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    return geometry;
  }, [mood]);
  const stars = useDisposable(() => {
    const roll = clearStart(seed);
    const points: number[] = [];
    for (let i = 0; i < 420; i++) {
      const angle = roll.between(-1.5, 1.5);
      const y = roll.between(0.08, 0.95);
      const flat = Math.sqrt(1 - y * y);
      points.push(Math.sin(angle) * flat * 80, y * 80, -Math.cos(angle) * flat * 80);
    }
    return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  }, [seed]);
  return (
    <>
      <mesh geometry={dome} renderOrder={-2}>
        <meshBasicMaterial vertexColors side={BackSide} fog={false} depthWrite={false} toneMapped={false} />
      </mesh>
      {mood.stars && (
        <points geometry={stars} renderOrder={-1}>
          <pointsMaterial color="#dfe6ff" size={2.2} sizeAttenuation={false} fog={false} depthWrite={false} transparent opacity={0.85} />
        </points>
      )}
    </>
  );
}

/** Cosas que suben y se desvanecen: humo, vapor o burbujas. */
export function Rising({ at, count, height, size, color, speed = 0.5, spread = 0.15, bubbles = false }: {
  at: readonly [number, number, number];
  count: number;
  height: number;
  size: number;
  color: string;
  speed?: number;
  spread?: number;
  bubbles?: boolean;
}) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current!.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * speed + i / count) % 1;
      puff.position.set(Math.sin(i * 7.3 + t * 5) * spread * (0.4 + t), t * height, Math.cos(i * 4.1 + t * 4) * spread * (0.4 + t));
      puff.scale.setScalar(size * (bubbles ? 0.5 + ((i * 37) % 10) / 14 : 0.45 + t * 1.3));
      ((puff as Mesh).material as Material).opacity = (bubbles ? 0.55 : 0.34) * Math.sin(Math.PI * Math.min(1, t * 1.02));
    });
  });
  return (
    <group ref={group} position={[...at]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={color} transparent depthWrite={false} roughness={bubbles ? 0.05 : 1} />
        </mesh>
      ))}
    </group>
  );
}

/** Motas de luz que vagan por el aire: chispas, plancton o luciérnagas. */
export function Motes({ count, color, area, size, seed, drift = 0.4 }: {
  count: number;
  color: string;
  area: readonly [width: number, height: number, depth: number];
  size: number;
  seed: number;
  drift?: number;
}) {
  const points = useRef<Group>(null);
  const geometry = useDisposable(() => {
    const roll = clearStart(seed);
    const at = Array.from({ length: count }, () => [roll.between(-0.5, 0.5) * area[0], roll.between(0.05, 1) * area[1], -1.5 - roll.next() * area[2]]).flat();
    return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  }, [seed, count]);
  const bright = useMemo(() => new Color(color).multiplyScalar(1.6), [color]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * drift;
    points.current!.position.set(Math.sin(t * 0.7) * 0.5, Math.sin(t) * 0.25, Math.cos(t * 0.5) * 0.4);
  });
  return (
    <group ref={points}>
      <points geometry={geometry}>
        <pointsMaterial color={bright} size={size} transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </points>
    </group>
  );
}

/** Puntos repartidos sin amontonarse y dejando libre el centro. */
export function scatter(seed: number, count: number, area: { x: number; near: number; far: number; clear: number; gap: number }): [number, number][] {
  const roll = dice(seed);
  const points: [number, number][] = [];
  for (let tries = 0; points.length < count && tries < count * 30; tries++) {
    const x = roll.between(-area.x, area.x);
    const z = -roll.between(area.near, area.far);
    if (Math.abs(x) < area.clear && -z < 12) continue;
    if (points.every(([a, b]) => Math.hypot(a - x, b - z) > area.gap)) points.push([x, z]);
  }
  return points;
}

