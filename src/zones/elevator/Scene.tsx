import { useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { type ComponentType, useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { reducedMotion } from '../../core/motion';
import { useStage } from '../../core/stage';
import { useNavigation } from '../../core/useNavigation';
import { playSound } from '../../engine/audio';
import { isTouring } from '../../tour/store';
import { Cabin } from './Cabin';
import { clearShelf } from '../../creatures/clay';
import { OCTOPUS_PIECES } from '../../creatures/Octopus';
import { ORC_PIECES } from '../../creatures/orcShapes';
import { SNAIL_PIECES } from '../../creatures/Snail';
import { type Floor, floorAt, parseFloor, type PlaceId } from './floors';
import { FLIP_HEIGHT, Lighting } from './Lighting';
import { writeDown } from './notebook';
import FloodedOffice from './places/FloodedOffice';
import OrcVillage from './places/OrcVillage';
import SnailTown from './places/SnailTown';
import Void from './places/Void';
import { Ride } from './ride';
import { Sky } from './scenery';
import { greet, type Phase, shownFloor, useElevator } from './store';
import { View } from './View';

const PLACES: Record<PlaceId, ComponentType<{ floor: Floor }>> = {
  orcos: OrcVillage,
  oficina: FloodedOffice,
  caracoles: SnailTown,
  vacio: Void,
};

const PIECES: Record<PlaceId, readonly (() => unknown)[]> = {
  orcos: ORC_PIECES,
  oficina: OCTOPUS_PIECES,
  caracoles: SNAIL_PIECES,
  vacio: OCTOPUS_PIECES,
};

const SOUNDS: Partial<Record<Phase, () => void>> = {
  closing: () => playSound('ramp'),
  moving: () => playSound('plunger'),
  opening: () => playSound('bell'),
};

/** Lleva la cuenta del trayecto y avisa de sus cambios a la interfaz. */
function Motor({ ride }: { ride: Ride }) {
  const preparing = useRef<{ place: PlaceId | null; left: (() => unknown)[] }>({ place: null, left: [] });
  useEffect(() => () => useElevator.setState({ phase: 'closed', shown: null, speech: null, highlighted: null, gaze: null }), []);
  useFrame((_, delta) => {
    if (useStage.getState().status !== 'ready') return;
    const target = parseFloor(useNavigation.getState().path[1]);
    // Los habitantes se esculpen durante el viaje, una pieza por fotograma: hacerlo de golpe lo pararía.
    if (ride.phase === 'moving' && target !== null) {
      const { place } = floorAt(target);
      if (preparing.current.place !== place) preparing.current = { place, left: [...PIECES[place]] };
      preparing.current.left.pop()?.();
    }
    ride.step(Math.min(delta, 0.1), target, preparing.current.left.length === 0, reducedMotion());
    const { phase, shown } = useElevator.getState();
    if (phase === ride.phase && shown === ride.shown) return;
    if (phase !== ride.phase) {
      SOUNDS[ride.phase]?.();
      if (ride.phase === 'open') writeDown(ride.shown!);
    }
    useElevator.setState({ phase: ride.phase, shown: ride.shown, speech: null });
    // En la visita guiada no se puede pulsar a nadie: saludan ellos.
    if (ride.phase === 'open' && isTouring()) greet(shownFloor(ride.shown)!.people[0]!);
  });
  return null;
}

function World({ floor, ride }: { floor: Floor; ride: Ride }) {
  const group = useRef<Group>(null);
  const Place = PLACES[floor.place];
  const flipped = floor.quirk === 'techo';
  // Tras las puertas cerradas se sigue dibujando un instante: así llega ya compilado.
  useFrame(() => void (group.current!.visible = ride.phase !== 'closed'));
  return (
    <group ref={group}>
      <Sky mood={floor.mood} seed={floor.seed} />
      <group rotation-z={flipped ? Math.PI : 0} position-y={flipped ? FLIP_HEIGHT : 0}>
        <Place floor={floor} />
      </group>
    </group>
  );
}

export default function ElevatorScene() {
  const quality = useStage((state) => state.quality);
  const shown = useElevator((state) => state.shown);
  const pointing = useElevator((state) => state.highlighted !== null);
  const floor = useMemo(() => shownFloor(shown), [shown]);
  const ride = useMemo(() => new Ride(), []);
  useEffect(() => useStage.setState({ pointing }), [pointing]);
  useEffect(() => clearShelf, []);

  return (
    <>
      <color attach="background" args={['#120d14']} />
      <Lighting ride={ride} floor={floor} />
      <Cabin ride={ride} />
      {floor && <World key={floor.number} floor={floor} ride={ride} />}
      <Motor ride={ride} />
      <View ride={ride} flipped={floor?.quirk === 'techo'} />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.98} luminanceSmoothing={0.2} />
        <Vignette offset={0.28} darkness={0.5} />
      </EffectComposer>
    </>
  );
}
