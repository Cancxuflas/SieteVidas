import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import { type Group, Vector3 } from 'three';
import { reducedMotion } from '../../core/motion';
import type { Person, QuirkId } from './floors';
import { greet, highlight, useElevator } from './store';

interface Props {
  person: Person;
  quirk: QuirkId | null;
  at: readonly [x: number, z: number];
  facing?: number;
  /** Altura a la que sale el bocadillo. */
  tall: number;
  children: ReactNode;
}

const SCALE: Partial<Record<QuirkId, number>> = { gigantes: 2, diminutos: 0.42 };
/** Los gigantes se ven desde más lejos y los diminutos, desde más cerca. */
const REACH: Partial<Record<QuirkId, number>> = { gigantes: 1.5, diminutos: 0.62 };

/** Un habitante con sus cosas: se le puede saludar, y la rareza de la planta le afecta entero. */
export function Inhabitant({ person, quirk, at, facing = 0, tall, children }: Props) {
  const { id } = person;
  const group = useRef<Group>(null);
  const said = useElevator((state) => (state.speech?.id === id ? state.speech.text : null));
  const on = useElevator((state) => state.highlighted === id);
  const scale = SCALE[quirk!] ?? 1;
  const reach = REACH[quirk!] ?? 1;
  const hop = useRef({ said: null as string | null, start: -9 });

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const { position, rotation } = group.current!;
    // Al saludarle da un saltito.
    if (hop.current.said !== said) {
      hop.current = { said, start: said ? time : -9 };
      if (said) {
        const { x, z } = group.current!.getWorldPosition(new Vector3());
        useElevator.setState({ gaze: { x, z } });
      }
    }
    const since = time - hop.current.start;
    position.y = since < 0.4 && !reducedMotion() ? Math.sin((since / 0.4) * Math.PI) * 0.16 : 0;
    rotation.set(0, facing, 0);
    if (quirk === 'flotan') {
      const t = time * 0.5 + at[0] * 2;
      position.y += 0.75 + Math.sin(t) * 0.28;
      rotation.set(Math.sin(t * 0.8) * 0.3, facing + Math.sin(t * 0.4) * 0.6, Math.cos(t * 0.6) * 0.32);
    } else if (quirk === 'fiesta' && !reducedMotion()) {
      const beat = time * Math.PI * 2;
      position.y += Math.abs(Math.sin(beat)) * 0.13;
      rotation.y += Math.sin(beat / 2) * 0.35;
      rotation.z = Math.sin(beat) * 0.07;
    }
  });

  return (
    <group position={[at[0] * reach, 0, at[1] * reach]} scale={scale}>
      <group
        ref={group}
        onClick={(event) => {
          event.stopPropagation();
          // Arrastrar para mirar no cuenta como saludar.
          if (event.delta <= 8) greet(person);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          highlight(id);
        }}
        onPointerOut={() => highlight(null)}
      >
        {children}
        {(said ?? on) && (
          <Html position={[0, tall, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            {/* La interfaz dice lo mismo a los lectores de pantalla. */}
            <div className={said ? 'tag says' : 'tag'} aria-hidden="true">
              <strong>{person.name}</strong>
              {said ?? person.role}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
