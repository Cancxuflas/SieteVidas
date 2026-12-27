import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, type DirectionalLight, FogExp2, type HemisphereLight, MathUtils, Object3D, PCFShadowMap, type PointLight } from 'three';
import { reducedMotion } from '../../core/motion';
import type { Floor, PlaceId } from './floors';
import { GLOW } from './places/SnailTown';
import { LAMP } from './places/FloodedOffice';
import { FIRE } from './places/OrcVillage';
import type { Ride } from './ride';

/** La luz propia de cada sitio, que además parpadea si es fuego. */
const LAMPS: Record<PlaceId, { at: readonly [number, number, number]; color: string; flicker: number }> = {
  orcos: { at: [FIRE[0], 1.9, FIRE[2] + 0.5], color: '#ff8a3c', flicker: 0.16 },
  oficina: { at: LAMP, color: '#ffc49a', flicker: 0 },
  caracoles: { at: GLOW, color: '#ffc27a', flicker: 0 },
  vacio: { at: [0, 4, -4], color: '#ffffff', flicker: 0 },
};
const INSIDE = { sky: new Color('#ffe6c4'), ground: new Color('#6b4a3a'), power: 1.05 };
/** Altura del techo-suelo cuando el mundo está boca abajo. */
export const FLIP_HEIGHT = 4.7;

/**
 * Las mismas cuatro luces para todas las plantas: solo cambian de color y de fuerza,
 * porque añadir o quitar una obligaría a recompilar los materiales.
 */
export function Lighting({ ride, floor }: { ride: Ride; floor: Floor | null }) {
  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const hemisphere = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);
  const bulb = useRef<PointLight>(null);
  const colors = useMemo(() => ({ sky: new Color(), ground: new Color(), party: new Color() }), []);

  useLayoutEffect(() => {
    Object.assign(gl.shadowMap, { enabled: true, type: PCFShadowMap, autoUpdate: true });
    const target = new Object3D();
    target.position.set(0, 0, -6.5);
    target.updateMatrixWorld();
    sun.current!.target = target;
    return () => {
      gl.shadowMap.enabled = false;
      scene.fog = null;
    };
  }, [gl, scene]);
  useLayoutEffect(() => {
    // La niebla existe siempre; sin planta, no se nota.
    scene.fog = new FogExp2(floor?.mood.sky[1] ?? '#120d14', floor ? floor.mood.haze : 0.0001);
    if (!floor) return;
    const { mood, place, quirk } = floor;
    const { at, color } = LAMPS[place];
    const flipped = quirk === 'techo';
    lamp.current!.position.set(at[0], flipped ? FLIP_HEIGHT - at[1] : at[1], at[2]);
    lamp.current!.color.set(color);
    const [x, y, z] = mood.sun.from;
    sun.current!.position.set(x * 1.6, flipped ? -y * 1.6 : y * 1.6, z * 1.6 - 6.5);
    sun.current!.color.set(mood.sun.color);
  }, [floor, scene]);

  useFrame(({ clock }) => {
    const { door } = ride;
    const t = clock.elapsedTime;
    const mood = floor?.mood;
    const outside = mood ? door : 0;
    const flipped = floor?.quirk === 'techo';
    colors.sky.copy(INSIDE.sky);
    colors.ground.copy(INSIDE.ground);
    if (mood) {
      colors.sky.lerp(colors.party.set(flipped ? mood.ambient.ground : mood.ambient.sky), outside);
      colors.ground.lerp(colors.party.set(flipped ? mood.ambient.sky : mood.ambient.ground), outside);
    }
    hemisphere.current!.color.copy(colors.sky);
    hemisphere.current!.groundColor.copy(colors.ground);
    hemisphere.current!.intensity = MathUtils.lerp(INSIDE.power, mood?.ambient.power ?? 0, outside);
    sun.current!.intensity = mood ? mood.sun.power : 0;
    if (floor) {
      const { flicker, color } = LAMPS[floor.place];
      let power = floor.mood.lamp * (1 + flicker * (Math.sin(t * 11) * 0.5 + Math.sin(t * 17.3) * 0.5));
      if (floor.quirk === 'fiesta') {
        // Luces de discoteca, que cambian con suavidad: nada de destellos.
        lamp.current!.color.setHSL((t * (reducedMotion() ? 0.02 : 0.12)) % 1, 0.9, 0.6);
        power = Math.max(power, 26) * 1.3;
      } else lamp.current!.color.set(color);
      lamp.current!.intensity = power;
    } else lamp.current!.intensity = 0;
    const jolt = ride.phase === 'moving' && !reducedMotion() ? 1 + Math.sin(t * 23) * Math.sin(t * 7) * 0.12 : 1;
    bulb.current!.intensity = MathUtils.lerp(5.2, 2.6, outside) * jolt;
  });

  return (
    <>
      <hemisphereLight ref={hemisphere} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={0.5}
        shadow-camera-far={45}
      />
      <pointLight ref={lamp} distance={18} decay={1.7} />
      <pointLight ref={bulb} position={[0, 2.45, 1.5]} color="#ffd9a0" distance={5} decay={1.6} />
    </>
  );
}
