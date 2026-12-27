import { useEffect, useRef } from 'react';
import { swapZone } from '../../core/travel';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { useBottomBar } from '../../core/useBottomBar';
import { useNavigation } from '../../core/useNavigation';
import { unlockAudio } from '../../engine/audio';
import { type Case, CASES, CAST, ENDINGS, findCase, type Verdict } from './cases';
import { endingsOf, useRecords } from './records';
import { closeCase, COURT_ID, openCase, useCasePath } from './route';
import { askAbout, beginTrial, face, hammer, highlight, next, sentence, show, thinkAgain, useCourt } from './store';
import { canRule, hasNews, line, topicsOf, type Trial, wasAsked } from './trial';

const GRADES: Record<Verdict['grade'], string> = {
  justa: 'Sentencia justa',
  curiosa: 'Sentencia curiosa',
  injusta: 'Sentencia injusta',
};

/** Resalta en la escena lo mismo que se señala en la interfaz. */
const pointAt = (id: string) => ({
  onPointerEnter: () => highlight(id),
  onPointerLeave: () => highlight(null),
  onFocus: (event: { target: HTMLElement }) => event.target.matches(':focus-visible') && highlight(id),
  onBlur: () => highlight(null),
});

export default function CourtInterface() {
  const asked = useCasePath();
  const file = findCase(asked);
  const trial = useCourt((state) => state.trial);
  const failed = useStage((state) => state.status === 'failed');
  const bar = useBottomBar<HTMLElement>();

  useEffect(() => {
    // Un caso que no existe deja en la lista.
    if (asked !== undefined && !file) useNavigation.getState().replace([COURT_ID]);
  }, [asked, file]);
  useEffect(() => beginTrial(file), [file]);
  useEffect(() => {
    // Mientras se elige, en la sala esperan los del primer caso sin sentencia.
    const { endings } = useRecords.getState();
    if (!useCourt.getState().staged) useCourt.setState({ staged: CASES.find(({ id }) => endingsOf(endings, id) === 0) ?? CASES[0]! });
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      useCourt.setState({ trial: null, staged: null, facing: null, highlighted: null });
    };
  }, []);

  const running = file && trial?.file === file ? trial : null;
  return (
    <main className="hud court">
      <header>
        <div>
          <h1>{file?.title ?? 'Juzgado de cosas absurdas'}</h1>
          <p className="notice">
            {file ? file.charge : 'Escucha a los testigos, mira las pruebas y dicta sentencia.'}
            {failed && ' Tu navegador no puede mostrar la sala en 3D, pero el juicio se celebra igual.'}
          </p>
        </div>
        <div className="tools">
          {file && (
            <button type="button" className="ghost" onClick={closeCase}>
              Otros casos
            </button>
          )}
          <button type="button" className="ghost" onClick={() => swapZone()}>
            Volver al mapa
          </button>
          <SoundControls />
        </div>
      </header>
      <section ref={bar} className="bench" aria-label={running ? 'Juicio' : 'Casos'}>
        {running ? <Hearing trial={running} /> : <Docket />}
      </section>
    </main>
  );
}

/** Los casos pendientes. */
function Docket() {
  const endings = useRecords((state) => state.endings);
  const staged = useCourt((state) => state.staged);
  const preview = (file: Case) => useCourt.setState({ staged: file });
  return (
    <>
      <ul className="cases">
        {CASES.map((file) => {
          const found = endingsOf(endings, file.id);
          return (
            <li key={file.id}>
              <button
                type="button"
                className={staged === file ? 'case on' : 'case'}
                onClick={() => openCase(file.id)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && preview(file)}
                onFocus={(event) => event.target.matches(':focus-visible') && preview(file)}
              >
                <strong>{file.title}</strong>
                <span className="charge">{file.charge}</span>
                <span className="found">
                  {found === 0 ? 'Sin juzgar' : `${found} de ${file.verdicts.length} sentencias`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="tally">
        {endings.length} de {ENDINGS} sentencias dictadas
      </p>
    </>
  );
}

/** Lo que se puede hacer en cada momento del juicio. */
function Hearing({ trial }: { trial: Trial }) {
  const facing = useCourt((state) => state.facing);
  const panel = useRef<HTMLDivElement>(null);
  const said = line(trial);
  const step = `${trial.phase}/${facing}`;
  useEffect(() => {
    // Al cambiar de paso desaparece el botón que se acaba de usar: el foco va al siguiente.
    const { activeElement } = document;
    if (activeElement === document.body || !activeElement) panel.current?.querySelector<HTMLElement>('[data-first]')?.focus();
  }, [step]);

  return (
    <div ref={panel} className="hearing">
      {/* Siempre montado: así los lectores de pantalla anuncian cada frase. */}
      <div aria-live="polite" className={said ? 'speech' : 'only-readers'} style={said ? { borderColor: CAST[said.who].color } : undefined}>
        {said && (
          <>
            <strong>{CAST[said.who].name}</strong>
            <p>{said.text}</p>
          </>
        )}
        {trial.phase === 'noise' && 'El público se ha alborotado. Pon orden.'}
      </div>
      {said && (
        <div className="acts">
          <button type="button" className="main" data-first onClick={next}>
            Seguir
          </button>
        </div>
      )}
      {trial.phase === 'noise' && (
        <div className="uproar">
          <p aria-hidden="true">El público se ha alborotado.</p>
          <button type="button" className="main" data-first onClick={hammer} {...pointAt('mazo')}>
            ¡Orden en la sala!
          </button>
        </div>
      )}
      {trial.phase === 'menu' && (facing ? <Questions trial={trial} /> : <Options trial={trial} />)}
      {trial.phase === 'end' && <Ending trial={trial} />}
    </div>
  );
}

function Questions({ trial }: { trial: Trial }) {
  const who = useCourt((state) => state.facing)!;
  return (
    <div className="questions" role="group" aria-label={`Preguntas: ${CAST[who].name}`}>
      <h2>{CAST[who].name}</h2>
      <ul>
        {topicsOf(trial, who).map(({ id, ask, needs }, i) => {
          const done = wasAsked(trial, who, id);
          return (
            <li key={id}>
              <button type="button" className={needs ? 'option key' : 'option'} data-first={i === 0 || undefined} onClick={() => askAbout(who, id)}>
                {ask}
                {(done || needs) && <small>{done ? 'Ya preguntado' : 'Pregunta nueva'}</small>}
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" className="ghost" onClick={() => face(null)}>
        Preguntar a otro
      </button>
    </div>
  );
}

function Options({ trial }: { trial: Trial }) {
  const { file } = trial;
  const ruling = useCourt((state) => state.ruling);
  const toggle = (on: boolean) => useCourt.setState({ ruling: on });
  if (ruling) {
    return (
      <div className="questions" role="group" aria-label="Sentencias">
        <h2>¿Qué sentencia dictas?</h2>
        <ul>
          {file.verdicts.map((verdict, i) => {
            const can = canRule(trial, verdict);
            return (
              <li key={verdict.id}>
                <button type="button" className="option" disabled={!can} data-first={i === 0 || undefined} onClick={() => sentence(verdict.id)}>
                  {can ? verdict.title : 'Sentencia por descubrir'}
                  {!can && <small>Falta averiguar qué pasó de verdad</small>}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="ghost" onClick={() => toggle(false)}>
          Seguir investigando
        </button>
      </div>
    );
  }
  return (
    <div className="options">
      <div role="group" aria-labelledby="court-people">
        <h2 id="court-people">Interrogar</h2>
        {file.people.map((who, i) => (
          <button key={who} type="button" className="option" data-first={i === 0 || undefined} onClick={() => face(who)} {...pointAt(who)}>
            {CAST[who].name}
            <small>{hasNews(trial, who) ? 'Tiene algo que decir' : 'Ya lo ha dicho todo'}</small>
          </button>
        ))}
      </div>
      <div role="group" aria-labelledby="court-items">
        <h2 id="court-items">Pruebas</h2>
        {file.items.map(({ id, title }) => (
          <button key={id} type="button" className="option" onClick={() => show(id)} {...pointAt(id)}>
            {title}
            <small>{trial.seen.includes(id) ? 'Ya vista' : 'Sin mirar'}</small>
          </button>
        ))}
      </div>
      <button type="button" className="main" onClick={() => toggle(true)}>
        Dictar sentencia
      </button>
    </div>
  );
}

function Ending({ trial }: { trial: Trial }) {
  const endings = useRecords((state) => state.endings);
  const { file } = trial;
  const verdict = trial.verdict!;
  const left = file.verdicts.length - endingsOf(endings, file.id);
  const following = CASES[(CASES.indexOf(file) + 1) % CASES.length]!;
  return (
    <div className="ending">
      <article className={`gazette ${verdict.grade}`} aria-live="polite">
        <p className="masthead">El Eco del Juzgado</p>
        <h2>{verdict.headline}</h2>
        <p>
          <b>{GRADES[verdict.grade]}.</b> {verdict.title}.
        </p>
        <p className="left">
          {left > 0 ? `En este caso ${left === 1 ? 'queda 1 sentencia' : `quedan ${left} sentencias`} por probar.` : 'Has dictado todas las sentencias de este caso.'}
          {left > 0 && !trial.truth && ' Hay una prueba que lo cambia todo.'}
        </p>
      </article>
      <div className="acts">
        <button type="button" className="main" data-first onClick={thinkAgain}>
          Probar otra sentencia
        </button>
        <button type="button" className="ghost" onClick={() => useNavigation.getState().replace([COURT_ID, following.id])}>
          Siguiente caso
        </button>
      </div>
    </div>
  );
}
