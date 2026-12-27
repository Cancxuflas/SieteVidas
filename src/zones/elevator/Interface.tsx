import { type FormEvent, useEffect, useRef, useState } from 'react';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { useBottomBar } from '../../core/useBottomBar';
import { useNavigation } from '../../core/useNavigation';
import { unlockAudio } from '../../engine/audio';
import { LEVER } from './Cabin';
import { floorAt, LAST_FLOOR, parseFloor, placeTitle, QUIRK_IDS, QUIRKS, randomFloor } from './floors';
import { useNotebook, writeDown } from './notebook';
import { ELEVATOR_ID, goToFloor, leaveElevator, useFloorPath } from './route';
import { greet, highlight, shownFloor, useElevator } from './store';

/** Lo que se lee bajo el título: adónde se va o dónde se está. */
function useStatus(target: number | null) {
  const { phase, shown } = useElevator();
  const failed = useStage((state) => state.status === 'failed');
  const floor = shownFloor(shown);
  if (phase === 'open' && floor) {
    const { mood, quirk, title } = floor;
    return [`${title}, ${mood.title}.`, quirk && QUIRKS[quirk].text, failed && 'Tu navegador no puede mostrarla en 3D, pero puedes saludar.'].filter(Boolean).join(' ');
  }
  if (target !== null) return `Vamos a la planta ${target}…`;
  return failed ? 'Tu navegador no puede mostrar el ascensor en 3D, pero funciona igual.' : 'Cada número es un mundo distinto. ¿A qué planta vas?';
}

export default function ElevatorInterface() {
  const target = useFloorPath();
  const asked = useNavigation(({ path }) => path[1]);
  const { phase, shown, highlighted, speech } = useElevator();
  const failed = useStage((state) => state.status === 'failed');
  const bar = useBottomBar<HTMLElement>();
  const [typed, setTyped] = useState('');
  const [reading, setReading] = useState(false);
  const notebookButton = useRef<HTMLButtonElement>(null);
  const status = useStatus(target);
  const floor = shownFloor(shown);
  const there = phase === 'open' && floor !== null;
  const speaker = floor?.people.find(({ id }) => id === speech?.id);

  useEffect(() => {
    // Una planta que no existe deja en la cabina.
    if (asked !== undefined && parseFloor(asked) === null) useNavigation.getState().replace([ELEVATOR_ID]);
  }, [asked]);
  useEffect(() => {
    // Sin 3D no hay motor que haga el viaje.
    if (!failed) return;
    useElevator.setState({ phase: target === null ? 'closed' : 'open', shown: target, speech: null });
    if (target !== null) writeDown(target);
  }, [failed, target]);
  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  const travel = (number: number) => {
    unlockAudio();
    setTyped('');
    setReading(false);
    goToFloor(number);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const number = parseFloor(typed);
    if (number !== null) travel(number);
  };
  const closeNotebook = () => {
    setReading(false);
    notebookButton.current?.focus();
  };

  return (
    <main className="hud elevator">
      <header>
        <div>
          <h1>{there ? `Planta ${floor.number}` : 'Ascensor infinito'}</h1>
          <p role="status" className="notice">
            {status}
          </p>
          {/* En la escena sale en un bocadillo; sin ella, hay que leerlo aquí. */}
          <p aria-live="polite" className={failed && speaker ? 'notice' : 'only-readers'}>
            {speaker && `${speaker.name}: «${speech!.text}»`}
          </p>
        </div>
        <div className="tools">
          <button ref={notebookButton} type="button" className="ghost" aria-expanded={reading} onClick={() => setReading(!reading)}>
            Cuaderno
          </button>
          <button type="button" className="ghost" onClick={leaveElevator}>
            Volver al mapa
          </button>
          <SoundControls />
        </div>
      </header>
      {reading && <Notebook current={shown} onClose={closeNotebook} onTravel={travel} />}
      <nav ref={bar} aria-label="Ascensor">
        {there && (
          <div className="objects" role="group" aria-label="Habitantes">
            {floor.people.map((person) => (
              <button
                key={person.id}
                type="button"
                className={highlighted === person.id || speech?.id === person.id ? 'object on' : 'object'}
                onClick={() => greet(person)}
                onPointerEnter={() => highlight(person.id)}
                onPointerLeave={() => highlight(null)}
                onFocus={(event) => event.target.matches(':focus-visible') && highlight(person.id)}
                onBlur={() => highlight(null)}
              >
                <span className="only-readers">Saludar a </span>
                {person.name}
              </button>
            ))}
          </div>
        )}
        <form className="keypad" onSubmit={submit}>
          <label>
            Planta
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              placeholder={`0-${LAST_FLOOR}`}
              value={typed}
              onChange={(event) => setTyped(event.target.value.replace(/\D/g, ''))}
            />
          </label>
          <button type="submit" disabled={typed === ''}>
            Subir
          </button>
          <button
            type="button"
            className={highlighted === LEVER ? 'random on' : 'random'}
            onClick={() => travel(randomFloor(target))}
          >
            Al azar
          </button>
        </form>
      </nav>
    </main>
  );
}

function Notebook({ current, onClose, onTravel }: { current: number | null; onClose: () => void; onTravel: (number: number) => void }) {
  const { floors, quirks, count } = useNotebook();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => panel.current!.focus(), []);
  return (
    <section
      ref={panel}
      className="notebook"
      role="dialog"
      aria-label="Cuaderno de viaje"
      tabIndex={-1}
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
    >
      <header>
        <h2>Cuaderno de viaje</h2>
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </header>
      <h3>
        Rarezas: {quirks.length} de {QUIRK_IDS.length}
      </h3>
      <ul className="quirks">
        {QUIRK_IDS.map((id) => (
          <li key={id} className={quirks.includes(id) ? 'found' : undefined}>
            {quirks.includes(id) ? QUIRKS[id].title : 'Por encontrar'}
          </li>
        ))}
      </ul>
      <h3>{count === 1 ? '1 planta visitada' : `${count} plantas visitadas`}</h3>
      {floors.length === 0 ? (
        <p>Aquí se irán apuntando. Con el enlace de una planta, cualquiera llega al mismo mundo.</p>
      ) : (
        <ul className="pages">
          {floors.map((number) => {
            const { place, title, quirk } = floorAt(number);
            return (
              <li key={number}>
                <button type="button" aria-current={number === current || undefined} onClick={() => onTravel(number)}>
                  <b>{number}</b>
                  <span>
                    {title}
                    <small>{[placeTitle(place), quirk && QUIRKS[quirk].title].filter((text) => text && text !== title).join(' · ')}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
