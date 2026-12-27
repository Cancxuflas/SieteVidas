import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CanvasTexture, CylinderGeometry, type Group, type Mesh, SRGBColorSpace } from 'three';
import type { Model } from '../../core/Model';
import { reducedMotion } from '../../core/motion';
import { Solid } from '../../core/Solid';
import { useDisposable } from '../../core/useDisposable';
import { playSound, unlockAudio } from '../../engine/audio';
import { LAST_FLOOR, randomFloor } from './floors';
import type { Ride } from './ride';
import { goToFloor } from './route';
import { highlight, useElevator } from './store';

/* Cabina de latón y madera. El umbral está en z = 0 y el mundo, en z negativa. */
const DOOR = { half: 0.86, height: 2.2 };
const HALF = 1.32;
/** Centro de la esfera de las plantas. */
const DIAL = DOOR.height + 0.17;
const CEILING = 2.85;
const DEPTH = 3;
const WOOD = '#6e3f2c';
const DARK = '#4c2a20';
const BRASS = '#d9a850';
const GREEN = '#2f5a50';
export const LEVER = 'palanca';

const cabin = (m: Model) => {
  // Suelo ajedrezado y techo.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) m.box([0.44, 0.06, 0.44], [-1.1 + i * 0.44, -0.06, 0.22 + j * 0.44], (i + j) % 2 ? '#efe3cc' : '#33443f', undefined, 0.004);
  m.box([HALF * 2, 0.1, DEPTH], [0, CEILING, DEPTH / 2], '#efe3cc');
  m.box([DOOR.half * 2 + 0.1, 0.035, 0.24], [0, -0.012, 0], BRASS, undefined, 0.01);
  // Frente: jambas y dintel; por fuera se alargan para esconder las hojas abiertas.
  for (const s of [-1, 1]) {
    m.box([1.5, CEILING, 0.12], [s * (DOOR.half + 0.75), 0, 0.02], WOOD, undefined, 0.01);
    m.box([0.07, DOOR.height, 0.2], [s * (DOOR.half + 0.02), 0, 0.03], BRASS, undefined, 0.02);
    m.box([0.31, 0.95, 0.03], [s * 1.1, 0.12, 0.08], GREEN, undefined, 0.012);
  }
  m.box([4.6, CEILING - DOOR.height, 0.12], [0, DOOR.height, 0.02], WOOD, undefined, 0.01);
  m.box([DOOR.half * 2 + 0.2, 0.07, 0.2], [0, DOOR.height - 0.02, 0.03], BRASS, undefined, 0.02);
  // Laterales con cuarterones y pasamanos.
  for (const s of [-1, 1]) {
    m.box([0.1, CEILING, DEPTH], [s * (HALF + 0.05), 0, DEPTH / 2], WOOD, undefined, 0.01);
    for (let i = 0; i < 3; i++) {
      m.box([0.03, 0.78, 0.78], [s * HALF, 0.14, 0.55 + i * 0.92], GREEN, undefined, 0.012);
      m.box([0.03, 1.35, 0.78], [s * HALF, 1.18, 0.55 + i * 0.92], '#8a5138', undefined, 0.012);
      m.box([0.05, 0.12, 0.1], [s * (HALF - 0.05), 0.98, 0.4 + i * 0.95], BRASS, undefined, 0.02);
    }
    m.cylinder(0.026, DEPTH - 0.3, [s * (HALF - 0.09), 1.05, 0.2], BRASS, 0.026, 14, [Math.PI / 2, 0, 0]);
    m.box([0.06, 0.1, DEPTH], [s * (HALF - 0.02), CEILING - 0.12, DEPTH / 2], BRASS, undefined, 0.02);
  }
  m.box([HALF * 2, CEILING, 0.1], [0, 0, DEPTH], WOOD, undefined, 0.01);
  // Esfera de las plantas, sobre la puerta.
  const half = (radius: number, depth: number) => new CylinderGeometry(radius, radius, depth, 40, 1, false, Math.PI / 2, Math.PI);
  m.add(half(0.33, 0.04), BRASS, [0, DIAL, 0.09], [Math.PI / 2, 0, 0]);
  m.add(half(0.3, 0.05), '#f7edd6', [0, DIAL, 0.09], [Math.PI / 2, 0, 0]);
  m.box([0.72, 0.045, 0.07], [0, DIAL - 0.04, 0.1], BRASS, undefined, 0.012);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1 - i / 10);
    m.box([0.012, i % 5 ? 0.03 : 0.05, 0.01], [Math.cos(a) * 0.25, DIAL + Math.sin(a) * 0.25, 0.115], '#3a2a24', [0, 0, a - Math.PI / 2], 0.002);
  }
  // Botonera: con el visor arriba y la palanca del azar.
  m.box([0.36, 0.98, 0.05], [1.1, 1.12, 0.07], BRASS, undefined, 0.03);
  m.box([0.31, 0.93, 0.055], [1.1, 1.145, 0.07], '#c08f3e', undefined, 0.025);
  for (let i = 0; i < 12; i++) m.cylinder(0.031, 0.03, [1.02 + (i % 3) * 0.08, 1.86 - Math.floor(i / 3) * 0.085, 0.09], '#fbf3df', 0.028, 18, [Math.PI / 2, 0, 0]);
  m.box([0.07, 0.34, 0.03], [1.1, 1.18, 0.09], '#33221c', undefined, 0.01);
  // Cartel de carga máxima.
  m.box([0.3, 0.2, 0.02], [-1.1, 1.62, 0.085], BRASS, undefined, 0.012);
  for (let i = 0; i < 3; i++) m.box([0.22 - i * 0.05, 0.016, 0.01], [-1.1, 1.75 - i * 0.045, 0.102], '#4a3020', undefined, 0.003);
};
const cabinGlow = (m: Model) => {
  m.cylinder(0.34, 0.05, [0, CEILING - 0.05, 1.5], '#ffe6b0', 0.34, 32);
  m.cylinder(0.025, 0.02, [1.02, 1.605, 0.11], '#ff8a4a', 0.025, 14, [Math.PI / 2, 0, 0]);
};

/** Una hoja: latón con un sol naciente repujado y un ojo de buey. */
const leaf = (side: 1 | -1) => (m: Model) => {
  const w = DOOR.half + 0.01;
  m.box([w, 0.72, 0.05], [0, 0, 0], '#b98a43', undefined, 0.008);
  m.box([w, 0.42, 0.05], [0, DOOR.height - 0.42, 0], '#b98a43', undefined, 0.008);
  m.box([0.19, 1.1, 0.05], [-w / 2 + 0.095, 0.7, 0], '#b98a43', undefined, 0.008);
  m.box([0.19, 1.1, 0.05], [w / 2 - 0.095, 0.7, 0], '#b98a43', undefined, 0.008);
  // Marco de la ventanilla.
  for (const x of [-0.25, 0.25]) m.box([0.03, 1.1, 0.075], [x, 0.7, 0], BRASS, undefined, 0.01);
  for (const y of [0.7, 1.78]) m.box([0.53, 0.03, 0.075], [0, y, 0], BRASS, undefined, 0.01);
  for (const x of [-0.08, 0.08]) m.box([0.012, 1.08, 0.03], [x, 0.71, 0], BRASS, undefined, 0.004);
  // Rayos que salen del centro de la puerta.
  for (let i = 0; i < 6; i++) {
    const a = 0.12 + i * 0.26;
    m.box([0.024, 0.86 - i * 0.055, 0.02], [side * -(w / 2) + side * 0.02, 0.04, 0.032], i % 2 ? '#e6bd6a' : DARK, [0, 0, -side * a], 0.005);
  }
  m.box([w, 0.05, 0.065], [0, 0.66, 0], BRASS, undefined, 0.012);
  m.box([w, 0.04, 0.065], [0, 0, 0], BRASS, undefined, 0.012);
  m.box([0.03, 0.5, 0.05], [side * -(w / 2 - 0.05), 0.95, 0.05], '#f0cd82', undefined, 0.012);
};
const leafL = leaf(-1);
const leafR = leaf(1);

const needle = (m: Model) => {
  m.box([0.014, 0.235, 0.01], [0, -0.03, 0], '#b8332c', undefined, 0.004);
  m.cylinder(0.026, 0.02, [0, 0, -0.005], '#3a2a24', 0.026, 16, [Math.PI / 2, 0, 0]);
};
const lever = (m: Model) => {
  m.cylinder(0.018, 0.24, [0, 0, 0], '#e9e2d4', 0.014, 12);
  m.ball(0.05, [0, 0.26, 0], '#c9382f');
};

/** Luces de los rellanos, que pasan ante las ventanillas mientras se viaja. */
function Shaft({ ride }: { ride: Ride }) {
  const wall = useRef<Mesh>(null);
  const lights = useRef<Group>(null);
  useFrame(() => {
    const still = ride.phase === 'opening' || ride.phase === 'open' || ride.phase === 'closing';
    wall.current!.visible = !still;
    lights.current!.visible = !still;
    lights.current!.children.forEach((light, i) => {
      light.position.y = 3.4 - ((ride.travelled + i * 1.35 + 0.6) % 4.05);
    });
  });
  return (
    <>
      <mesh ref={wall} position={[0, 1.4, -0.45]}>
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial color="#120d14" fog={false} />
      </mesh>
      <group ref={lights}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0, -0.42]}>
            <planeGeometry args={[3.4, 0.09]} />
            <meshBasicMaterial color="#ffd38a" fog={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Visor con el número por el que se va pasando. */
function Counter({ ride }: { ride: Ride }) {
  const screen = useDisposable(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  const text = useRef('');
  useFrame(() => {
    const next = ride.phase === 'closed' ? '----' : String(Math.round(ride.needle)).padStart(4, '0');
    if (next === text.current) return;
    text.current = next;
    const canvas = screen.image as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1d1210';
    ctx.fillRect(0, 0, 256, 96);
    ctx.font = '700 78px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb14a';
    ctx.fillText(next, 128, 54);
    screen.needsUpdate = true;
  });
  return (
    <mesh position={[1.1, 1.985, 0.128]}>
      <planeGeometry args={[0.24, 0.09]} />
      <meshBasicMaterial map={screen} toneMapped={false} />
    </mesh>
  );
}

function Lever() {
  const handle = useRef<Group>(null);
  const pulled = useRef(-9);
  useFrame(({ clock }) => {
    if (pulled.current === 0) pulled.current = clock.elapsedTime;
    const since = clock.elapsedTime - pulled.current;
    const pull = since < 0.7 ? Math.sin(Math.min(1, since / 0.7) * Math.PI) : 0;
    handle.current!.rotation.x = 0.5 + pull * 1.5;
  });
  return (
    <group
      position={[1.1, 1.35, 0.1]}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta > 8) return;
        unlockAudio();
        playSound('switch');
        pulled.current = 0;
        goToFloor(randomFloor(useElevator.getState().shown));
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        highlight(LEVER);
      }}
      onPointerOut={() => highlight(null)}
    >
      <group ref={handle}>
        <Solid paint={lever} />
      </group>
      <mesh visible={false}>
        <boxGeometry args={[0.3, 0.6, 0.4]} />
      </mesh>
    </group>
  );
}

export function Cabin({ ride }: { ride: Ride }) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const hand = useRef<Group>(null);
  useFrame(({ clock }) => {
    const open = ride.door * ride.door * (3 - 2 * ride.door) * (DOOR.half + 0.01);
    const x = (DOOR.half + 0.01) / 2;
    left.current!.position.x = -x - open;
    right.current!.position.x = x + open;
    const tremble = ride.phase === 'moving' && !reducedMotion() ? Math.sin(clock.elapsedTime * 41) * 0.012 : 0;
    hand.current!.rotation.z = Math.PI * (0.5 - ride.needle / LAST_FLOOR) + tremble;
  });
  return (
    <>
      <Solid paint={cabin} glow={cabinGlow} />
      <group ref={left} position={[0, 0, -0.09]}>
        <Solid paint={leafL} />
      </group>
      <group ref={right} position={[0, 0, -0.09]}>
        <Solid paint={leafR} />
      </group>
      <group ref={hand} position={[0, DIAL, 0.13]}>
        <Solid paint={needle} shadow={false} />
      </group>
      <Counter ride={ride} />
      <Lever />
      <Shaft ride={ride} />
    </>
  );
}
