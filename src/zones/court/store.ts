import { create } from 'zustand';
import { playSound } from '../../engine/audio';
import type { Case, ItemLook, Who } from './cases';
import { recordEnding } from './records';
import { advance, ask, examine, openTrial, reconsider, rule, strike, type Trial } from './trial';

interface CourtState {
  trial: Trial | null;
  /** Caso cuyos protagonistas están en la sala: el abierto o el señalado en la lista. */
  staged: Case | null;
  /** Persona a la que se va a interrogar. */
  facing: Who | null;
  /** Se está eligiendo la sentencia. */
  ruling: boolean;
  /** Golpes de mazo dados, para que la escena los represente. */
  strikes: number;
  highlighted: string | null;
}

export const useCourt = create<CourtState>()(() => ({ trial: null, staged: null, facing: null, ruling: false, strikes: 0, highlighted: null }));

const change = (step: (trial: Trial) => Trial, rest: Partial<CourtState> = {}) => {
  const { trial } = useCourt.getState();
  if (trial) useCourt.setState({ trial: step(trial), ...rest });
};

export const beginTrial = (file: Case | null) => useCourt.setState({ trial: file && openTrial(file), ...(file && { staged: file }), facing: null, ruling: false });

export function next() {
  change(advance);
  const { trial } = useCourt.getState();
  if (trial?.phase === 'end') recordEnding(trial.file.id, trial.verdict!.id);
}

export const askAbout = (who: Who, topic: string) => change((trial) => ask(trial, who, topic));
export const face = (facing: Who | null) => useCourt.setState({ facing });
export function show(id: ItemLook) {
  playSound('swing');
  change((trial) => examine(trial, id), { facing: null });
}
export function hammer() {
  playSound('knocker');
  change(strike);
  useCourt.setState(({ strikes }) => ({ strikes: strikes + 1 }));
}
export function sentence(id: string) {
  hammer();
  change((trial) => rule(trial, id), { ruling: false });
}
/** Vuelve a la lista de sentencias, con todo lo averiguado. */
export const thinkAgain = () => change(reconsider, { ruling: true });
export const highlight = (highlighted: string | null) => useCourt.setState({ highlighted });
