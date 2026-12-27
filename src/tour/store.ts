import { create } from 'zustand';
import { reducedMotion } from '../core/motion';
import { useNavigation } from '../core/useNavigation';
import { STEPS } from './steps';

/** Dirección que abre la web con la visita en marcha: `#/visita`. */
export const TOUR_ID = 'visita';

interface TourState {
  /** Parada actual, o `null` si no hay visita. */
  step: number | null;
  /** Avanza sola. En pausa se pasa con los botones. */
  playing: boolean;
  /** Ya se ha llegado al sitio de la parada. */
  arrived: boolean;
}

export const useTour = create<TourState>()(() => ({ step: null, playing: false, arrived: false }));

/** En la última parada ya se puede tocar todo: están los enlaces de contacto. */
export const isLastStep = (step: number | null) => step === STEPS.length - 1;

export const isTouring = () => useTour.getState().step !== null;

/** Encuadre que pide la parada actual. Se lee en cada fotograma, sin volver a pintar. */
export const tourView = () => {
  const { step } = useTour.getState();
  return step === null ? undefined : STEPS[step]!.view;
};

export function startTour() {
  const { path, go, replace } = useNavigation.getState();
  // La visita ocupa un solo paso del historial: el botón Atrás la deja y vuelve al mapa.
  if (path[0] === TOUR_ID) replace([]);
  else go([]);
  // Con menos movimiento, cada cual marca su ritmo.
  useTour.setState({ step: 0, playing: !reducedMotion(), arrived: false });
}

export const leaveTour = () => useTour.setState({ step: null, playing: false, arrived: false });

export function moveTour(by: 1 | -1) {
  const { step } = useTour.getState();
  if (step === null) return;
  const next = Math.max(0, Math.min(STEPS.length - 1, step + by));
  if (next !== step) useTour.setState({ step: next, arrived: false });
}

export const togglePlaying = () => useTour.setState(({ playing }) => ({ playing: !playing }));
