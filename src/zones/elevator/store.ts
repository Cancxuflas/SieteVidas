import { create } from 'zustand';
import { floorAt, type Person } from './floors';

export type Phase = 'closed' | 'closing' | 'moving' | 'opening' | 'open';

interface ElevatorState {
  phase: Phase;
  /** Planta que hay tras las puertas; la dirección dice a cuál se quiere ir. */
  shown: number | null;
  /** Quién habla y qué dice. */
  speech: { id: string; text: string } | null;
  highlighted: string | null;
  /** Dónde está quien habla: la mirada se vuelve hacia allí si no se le ve. */
  gaze: { x: number; z: number } | null;
}

export const useElevator = create<ElevatorState>()(() => ({ phase: 'closed', shown: null, speech: null, highlighted: null, gaze: null }));

export const highlight = (highlighted: string | null) => useElevator.setState({ highlighted });

/** Cada saludo da la frase siguiente. */
export function greet({ id, lines }: Person) {
  const { phase, speech } = useElevator.getState();
  if (phase !== 'open') return;
  const last = speech?.id === id ? lines.indexOf(speech.text) : -1;
  useElevator.setState({ speech: { id, text: lines[(last + 1) % lines.length]! } });
}

export const shownFloor = (shown: number | null) => (shown === null ? null : floorAt(shown));
