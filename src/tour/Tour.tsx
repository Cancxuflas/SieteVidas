import { useEffect, useRef } from 'react';
import { reducedMotion } from '../core/motion';
import { toHash } from '../core/navigation';
import { useStage } from '../core/stage';
import { swapZone } from '../core/travel';
import { useNavigation } from '../core/useNavigation';
import { useMap } from '../zones/map/store';
import { openZone } from '../zones/registry';
import { STEPS } from './steps';
import { isLastStep, leaveTour, moveTour, togglePlaying, useTour } from './store';

/** Lleva la web a la parada actual. Vuelve a intentarlo cada vez que algo cambia hasta llegar. */
function useJourney() {
  const { step, arrived } = useTour();
  const path = useNavigation((state) => state.path);
  const { status, covered } = useStage();
  const target = useMap((state) => state.target);

  useEffect(() => {
    if (step === null || arrived) return;
    const wanted = STEPS[step]!.path;
    // Se adelanta la descarga del próximo sitio para que el viaje no espere.
    const upcoming = STEPS.slice(step).find((next) => next.path[0] !== path[0] && next.path.length > 0);
    openZone(upcoming?.path[0])?.preload().catch(() => {});

    if (toHash(path) === toHash(wanted)) {
      if (!covered && status !== 'loading') useTour.setState({ arrived: true });
      return;
    }
    // A medio viaje se espera: al terminar, este efecto se repite.
    if (covered || status === 'loading' || target) return;
    const [zone] = wanted;
    if (path[0] === zone) useNavigation.getState().replace(wanted);
    // Desde el mapa se vuela hasta la puerta, igual que al pulsar un edificio.
    else if (zone && path.length === 0 && status === 'ready' && !reducedMotion()) useMap.setState({ target: zone, notice: null });
    else swapZone(...wanted);
  }, [step, arrived, path, status, covered, target]);
}

/** Visita guiada: una tarjeta que acompaña mientras la web va sola de un sitio a otro. */
export function Tour() {
  const { step, playing, arrived } = useTour();
  const path = useNavigation((state) => state.path);
  const isLast = isLastStep(step);
  const card = useRef<HTMLElement>(null);
  const touring = step !== null;
  useJourney();

  useEffect(() => {
    if (!touring) return;
    card.current!.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'Escape') leaveTour();
      // En la última parada las flechas son del ordenador.
      else if (isLastStep(useTour.getState().step)) return;
      else if (event.code === 'ArrowRight') moveTour(1);
      else if (event.code === 'ArrowLeft') moveTour(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', leaveTour);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', leaveTour);
    };
  }, [touring]);

  // Al final ya se puede ir a otro sitio, y entonces la tarjeta sobra.
  useEffect(() => {
    if (isLast && arrived && path[1] !== STEPS.at(-1)!.path[1]) leaveTour();
  }, [isLast, arrived, path]);

  if (step === null) return null;
  const { title, text, seconds } = STEPS[step]!;
  return (
    // Cubre la escena: durante la visita, un toque suelto no debe abrir nada.
    <div className={isLast ? 'tour open' : 'tour'}>
      <section ref={card} tabIndex={-1} aria-label="Visita guiada">
        <ol aria-hidden="true">
          {STEPS.map((_, i) => (
            <li key={i} className={i < step || (i === step && isLast) ? 'done' : undefined}>
              {i === step && seconds && (
                <i
                  key={step}
                  style={{ animationDuration: `${seconds}s`, animationPlayState: playing && arrived ? 'running' : 'paused' }}
                  // La propia barra hace de reloj: en pausa no pierde lo que llevaba.
                  onAnimationEnd={() => moveTour(1)}
                />
              )}
            </li>
          ))}
        </ol>
        <div aria-live="polite">
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div className="tour-buttons">
          <button type="button" className="ghost" onClick={() => moveTour(-1)} disabled={step === 0}>
            Anterior
          </button>
          {!isLast && (
            <button type="button" className="ghost" onClick={togglePlaying}>
              {playing ? 'Pausar' : 'Seguir'}
            </button>
          )}
          {!isLast && (
            <button type="button" className="ghost" onClick={leaveTour}>
              Salir
            </button>
          )}
          <button type="button" className="primary" onClick={isLast ? leaveTour : () => moveTour(1)}>
            {isLast ? 'Terminar' : 'Siguiente'}
          </button>
        </div>
      </section>
    </div>
  );
}
