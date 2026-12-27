import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { type RefObject, useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Color, DataTexture, type Group, LatheGeometry, LinearFilter, MathUtils, type Mesh, MeshStandardMaterial, type MeshStandardMaterial as Standard, type Sprite, SRGBColorSpace, Vector2 } from 'three';
import { Hotspot } from '../../core/Hotspot';
import { reducedMotion } from '../../core/motion';
import { Solid } from '../../core/Solid';
import { useDisposable } from '../../core/useDisposable';
import { colorOf, cup, flightOf, foam, keepStroke, levelOf, mixColor, moveFoam, paintFoam, settlePours, sinceServed, SIP, SPILL, startStroke } from './cup';
import { DOTS } from './foam';
import { JAR, paintJar, POTS } from './jars';
import { CUP, CUP_SIZE, placeOf, RETURNED } from './layout';
import { BASES, type BaseId, EXTRAS, type ExtraId } from './menu';
import { add, choose, highlight, useCafe } from './store';

const { radius: R, inner, height: H, floor } = CUP_SIZE;
const between = (t: number, a: number, b: number) => MathUtils.smoothstep(t, a, b);

/** Copo borroso para el vapor, el humo y los halos. */
export function usePuff() {
  return useDisposable(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const soft = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, 'rgb(255 255 255 / 0.9)');
    soft.addColorStop(0.5, 'rgb(255 255 255 / 0.35)');
    soft.addColorStop(1, 'rgb(255 255 255 / 0)');
    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, 64, 64);
    return new CanvasTexture(canvas);
  }, []);
}

function Steam({ on }: { on: () => number }) {
  const map = usePuff();
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    const calm = reducedMotion();
    const strength = on();
    group.current!.children.forEach((child, i) => {
      const puff = child as Sprite;
      const t = (clock.elapsedTime * 0.24 + i / 7) % 1;
      puff.position.set(Math.sin(t * 5 + i * 2) * 0.05 * (1 + t), t * 0.6, Math.cos(t * 4 + i) * 0.03);
      puff.scale.setScalar(0.13 + t * 0.24);
      puff.material.opacity = calm ? 0 : Math.sin(t * Math.PI) * 0.22 * strength;
    });
  });
  return (
    <group ref={group} position-y={H * 0.85}>
      {Array.from({ length: 7 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={map} transparent depthWrite={false} opacity={0} />
        </sprite>
      ))}
    </group>
  );
}

/** La taza de cristal: se llena, humea, se dibuja encima y viaja hasta quien la pidió. */
export function Cup({ mouth }: { mouth: RefObject<Group | null> }) {
  const gl = useThree((state) => state.gl);
  const root = useRef<Group>(null);
  const liquid = useRef<Mesh>(null);
  const top = useRef<Mesh>(null);
  const stream = useRef<Mesh>(null);
  const level = useRef(0);
  const color = useMemo(() => new Color('#4a2817'), []);
  const goal = useMemo(() => new Color(), []);
  const arting = useCafe(({ order }) => order?.phase === 'art');
  // Hasta que no hay pedido, estorbaría delante del cliente.
  const out = useCafe(({ order }) => order !== null && order.phase !== 'order');
  const drawing = useRef(false);
  const painted = useRef('');

  const made = useDisposable(() => {
    const wall = [[0.001, 0], [0.2, 0], [0.25, 0.02], [0.282, 0.09], [R, H], [R - 0.012, H + 0.008], [R - 0.026, H], [0.256, 0.1], [0.22, floor], [0.001, floor]] as const;
    const glass = new LatheGeometry(wall.map(([x, y]) => new Vector2(x, y)), 56);
    const map = new DataTexture(new Uint8Array(DOTS * DOTS * 4), DOTS, DOTS);
    map.colorSpace = SRGBColorSpace;
    map.minFilter = map.magFilter = LinearFilter;
    return { glass, map };
  }, []);

  useEffect(() => {
    if (!arting) return;
    // Con el dedo se dibuja: la página no debe moverse ni ampliarse.
    const { style } = gl.domElement;
    const before = style.touchAction;
    style.touchAction = 'none';
    const stop = () => (drawing.current = false);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      style.touchAction = before;
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      stop();
    };
  }, [arting, gl]);

  useFrame((_, delta) => {
    settlePours();
    const calm = reducedMotion();
    const served = sinceServed();
    const { inside } = cup;
    const gone = served > SIP * 0.55 ? 0.35 : 1;
    level.current = MathUtils.damp(level.current, levelOf(inside) * gone, inside.length ? 5 : 14, delta);
    if (inside.length) {
      mixColor(inside, goal);
      const k = calm ? 1 : 1 - Math.exp(-4.5 * delta);
      if (level.current < 0.06) color.copy(goal);
      else color.lerp(goal, k);
    }
    const depth = Math.max(0.001, level.current * (H - floor - 0.03));
    const full = level.current > 0.03;
    liquid.current!.visible = top.current!.visible = full;
    liquid.current!.scale.set(1, depth, 1);
    liquid.current!.position.y = floor + depth / 2;
    (liquid.current!.material as Standard).color.copy(color);
    top.current!.position.y = floor + depth + 0.002;

    // La superficie solo se vuelve a pintar si algo ha cambiado.
    moveFoam(delta);
    const key = `${color.getHexString()}/${foam.version}`;
    if (full && painted.current !== key) {
      painted.current = key;
      paintFoam(made.map.image.data as Uint8Array, color, true);
      made.map.needsUpdate = true;
    }

    // Lo que cae de los tarros.
    const falling = cup.pours.find(({ id }) => {
      const t = flightOf(id);
      return t !== null && t > SPILL[0] && t < SPILL[1];
    });
    stream.current!.visible = Boolean(falling);
    if (falling) {
      const t = flightOf(falling.id)!;
      const middle = 1 - Math.abs(((t - SPILL[0]) / (SPILL[1] - SPILL[0])) * 2 - 1);
      const from = 0.8;
      const to = floor + depth;
      stream.current!.scale.set(0.4 + middle * 0.8, from - to, 0.4 + middle * 0.8);
      stream.current!.position.y = (from + to) / 2;
      (stream.current!.material as Standard).color.set(colorOf(falling.id));
    }

    // De la barra a la boca, un trago y de vuelta.
    const { position, rotation } = root.current!;
    position.set(...CUP);
    rotation.set(0, 0, 0);
    if (served > 0 && mouth.current && !calm) {
      const near = between(served, 0, SIP * 0.45) * (1 - between(served, SIP, SIP + 0.7));
      mouth.current.getWorldPosition(position);
      position.set(MathUtils.lerp(CUP[0], position.x, near), MathUtils.lerp(CUP[1], position.y - H * 0.75, near) + Math.sin(near * Math.PI) * 0.12, MathUtils.lerp(served > SIP ? RETURNED : CUP[2], position.z + R + 0.12, near));
      rotation.x = -0.75 * between(served, SIP * 0.45, SIP * 0.7) * (1 - between(served, SIP * 0.95, SIP + 0.25));
    }
  });

  const at = ({ uv }: ThreeEvent<PointerEvent>) => [uv!.x, 1 - uv!.y] as const;
  return (
    <group ref={root} position={[...CUP]} visible={out}>
      <mesh ref={liquid} visible={false}>
        <cylinderGeometry args={[inner, 0.225, 1, 44]} />
        <meshStandardMaterial roughness={0.35} />
      </mesh>
      <mesh
        ref={top}
        visible={false}
        rotation-x={-Math.PI / 2}
        onPointerDown={(event) => {
          if (!arting) return;
          event.stopPropagation();
          drawing.current = true;
          startStroke(useCafe.getState().tool, ...at(event));
        }}
        onPointerMove={(event) => {
          if (!arting || !drawing.current) return;
          event.stopPropagation();
          keepStroke(useCafe.getState().tool, ...at(event));
        }}
      >
        <circleGeometry args={[inner + 0.004, 56]} />
        <meshStandardMaterial map={made.map} roughness={0.55} />
      </mesh>
      <mesh ref={stream} visible={false}>
        <cylinderGeometry args={[0.022, 0.016, 1, 14]} />
        <meshStandardMaterial roughness={0.3} />
      </mesh>
      <mesh geometry={made.glass} dispose={null} renderOrder={3}>
        <meshStandardMaterial color="#e8f6ff" transparent opacity={0.26} roughness={0.08} metalness={0.1} depthWrite={false} />
      </mesh>
      <mesh position={[R + 0.055, H * 0.52, 0]} renderOrder={3}>
        <torusGeometry args={[0.1, 0.021, 14, 32]} />
        <meshStandardMaterial color="#e8f6ff" transparent opacity={0.5} roughness={0.08} depthWrite={false} />
      </mesh>
      <mesh position-y={H + 0.004} rotation-x={Math.PI / 2} renderOrder={4}>
        <torusGeometry args={[R - 0.013, 0.009, 10, 60]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.75} roughness={0.1} depthWrite={false} />
      </mesh>
      {/* Desde arriba taparía el dibujo. */}
      <Steam on={() => (arting || !cup.inside.length ? 0 : level.current)} />
    </group>
  );
}

/** Un tarro o una jarra: al elegirlo, vuela sobre la taza y se vuelca. */
function Source({ id, title, note, pot, glass }: { id: BaseId | ExtraId; title: string; note: string; pot: boolean; glass?: { shape: LatheGeometry; look: MeshStandardMaterial } }) {
  const paint = useMemo(() => (pot ? POTS[id as BaseId] : paintJar(id as ExtraId)), [id, pot]);
  const group = useRef<Group>(null);
  const lift = useRef(0);
  const [x, y, z] = placeOf(id);
  const side = Math.sign(x);
  const on = useCafe(({ highlighted }) => highlighted === id);
  const used = useCafe(({ order }) => order?.base === id || order?.extras.includes(id as ExtraId) === true);
  const quiet = useCafe(({ order }) => order?.phase !== 'brew' || (!pot && order.base === null));
  useFrame((_, delta) => {
    const { position, rotation } = group.current!;
    lift.current = MathUtils.damp(lift.current, on && !quiet ? 1 : 0, 12, delta);
    const t = flightOf(id);
    const near = t === null ? 0 : between(t, 0, SPILL[0]) * (1 - between(t, SPILL[1], 1));
    const tilt = t === null ? 0 : between(t, SPILL[0] * 0.7, SPILL[0] * 1.15) * (1 - between(t, SPILL[1] * 0.95, SPILL[1] * 1.2));
    position.set(
      MathUtils.lerp(0, CUP[0] + side * (pot ? 0.36 : 0.26) - x, near),
      MathUtils.lerp(lift.current * 0.05, CUP[1] + 0.78 - y, near) + Math.sin(near * Math.PI) * 0.22,
      MathUtils.lerp(0, CUP[2] - z, near),
    );
    // Las jarras tienen el pico a la izquierda: las de ese lado se dan la vuelta.
    rotation.set(0, pot && side < 0 ? Math.PI * near : 0, 0);
    rotation.z = (pot && side < 0 ? 1 : side) * tilt * (pot ? 0.95 : 1.9);
  });
  return (
    <group position={[x, y, z]}>
      <Hotspot
        title={title}
        hint={note}
        marker={[0, pot ? 0.62 : 0.56, 0]}
        highlighted={on}
        quiet={quiet || used}
        onHighlight={(over) => highlight(over && !quiet ? id : null)}
        onUse={() => !quiet && (pot ? choose(id as BaseId) : add(id as ExtraId))}
      >
        <group ref={group}>
          <Solid paint={paint} />
          {glass && <mesh geometry={glass.shape} material={glass.look} dispose={null} renderOrder={2} />}
        </group>
      </Hotspot>
    </group>
  );
}

export function Shelf() {
  const glass = useDisposable(() => {
    const { radius: r, height: h } = JAR;
    const wall = [[0.001, 0], [r - 0.02, 0], [r, 0.025], [r, h * 0.74], [r - 0.03, h * 0.93], [r - 0.036, h]] as const;
    return {
      shape: new LatheGeometry(wall.map(([x, y]) => new Vector2(x, y)), 36),
      look: new MeshStandardMaterial({ color: '#e4f3ff', transparent: true, opacity: 0.24, roughness: 0.08, depthWrite: false }),
    };
  }, []);
  return (
    <>
      {BASES.map(({ id, name, note }) => (
        <Source key={id} id={id} title={name} note={note} pot />
      ))}
      {EXTRAS.map(({ id, name, note }) => (
        <Source key={id} id={id} title={name} note={note} pot={false} glass={glass} />
      ))}
    </>
  );
}
