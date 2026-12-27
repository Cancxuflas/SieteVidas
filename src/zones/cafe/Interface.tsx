import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { SoundControls } from '../../core/SoundControls';
import { useStage } from '../../core/stage';
import { swapZone } from '../../core/travel';
import { useBottomBar } from '../../core/useBottomBar';
import { useNavigation } from '../../core/useNavigation';
import { unlockAudio } from '../../engine/audio';
import { PATTERNS, type PatternId } from './art';
import { canAdd, canServe, effectsOf, gradeOf, hintOf, nameOf, type Order } from './brew';
import { colorOf, type Tool } from './cup';
import { FoamPad } from './FoamPad';
import { BASES, CUSTOMERS, EFFECT_IDS, EFFECTS, EXTRAS, extraOf, findCustomer, type Grade, isGuest, RECRUITER, ROOM } from './menu';
import { useRecords } from './records';
import { Resume } from './Resume';
import { CAFE_ID, CV_ID, goBack, openGuest, useGuestPath } from './route';
import { add, another, attend, choose, draw, GUESTS, highlight, leave, next, pick, preview, serveCup, startArt, tipOut, useCafe, wipe } from './store';

const GRADES: Record<Grade, string> = { perfecta: 'Taza perfecta', rica: 'Taza rica', rara: 'Taza rara', fatal: 'Taza fatal' };
const TOOLS: readonly { id: Tool; title: string }[] = [
  { id: 'leche', title: 'Echar leche' },
  { id: 'cafe', title: 'Echar café' },
  { id: 'palillo', title: 'Palillo' },
];

const pointAt = (id: string) => ({
  onPointerEnter: () => highlight(id),
  onPointerLeave: () => highlight(null),
  onFocus: (event: { target: HTMLElement }) => event.target.matches(':focus-visible') && highlight(id),
  onBlur: () => highlight(null),
});

export default function CafeInterface() {
  const asked = useGuestPath();
  const reading = asked === CV_ID;
  const customer = findCustomer(asked);
  const guest = asked === RECRUITER.id ? RECRUITER : customer;
  const order = useCafe((state) => state.order);
  const meeting = useCafe((state) => state.meeting);
  const failed = useStage((state) => state.status === 'failed');
  const bar = useBottomBar<HTMLElement>();
  const [book, setBook] = useState(false);
  const bookButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (asked !== undefined && !reading && !isGuest(asked)) useNavigation.getState().replace([CAFE_ID]);
  }, [asked, reading]);
  useEffect(() => {
    attend(guest);
    setBook(false);
  }, [guest]);
  useEffect(() => {
    // Mientras se elige, en la barra espera el primero al que aún no se ha contentado.
    const { happy } = useRecords.getState();
    if (!guest) preview(reading ? RECRUITER : (CUSTOMERS.find(({ id }) => !happy.includes(id)) ?? RECRUITER));
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      leave();
    };
  }, []);

  const closeBook = () => {
    setBook(false);
    bookButton.current?.focus();
  };
  const running = customer && order?.customer === customer ? order : null;
  // Lo que pidió queda a la vista mientras se prepara: ahí están las pistas.
  const wish = running && (running.phase === 'brew' || running.phase === 'art') ? `«${customer!.order.slice(1).map(({ text }) => text).join(' ')}»` : null;
  return (
    <>
      <main className="hud cafe" inert={reading}>
        <header>
          <div>
            <h1>{guest?.name ?? 'Cafetería de lo imposible'}</h1>
            <p className="notice">
              {wish ?? guest?.about ?? 'Cada cliente quiere algo que no está en la carta. ¿A quién atiendes?'}
              {failed && !wish && ' Tu navegador no puede mostrar la barra en 3D, pero se atiende igual.'}
            </p>
          </div>
          <div className="tools">
            <button ref={bookButton} type="button" className="ghost" aria-expanded={book} onClick={() => setBook(!book)}>
              Recetario
            </button>
            {guest && (
              <button type="button" className="ghost" onClick={goBack}>
                Otros clientes
              </button>
            )}
            <button type="button" className={guest ? 'ghost to-map' : 'ghost'} onClick={() => swapZone()}>
              Volver al mapa
            </button>
            <SoundControls />
          </div>
        </header>
        {book && <Recipes onClose={closeBook} />}
        <section ref={bar} className="bench" aria-label={guest ? 'Pedido' : 'Clientes'}>
          {running || meeting !== null ? <Service order={running} meeting={meeting} failed={failed} /> : !guest && <Queue />}
        </section>
      </main>
      {reading && <Resume />}
    </>
  );
}

function Queue() {
  const happy = useRecords((state) => state.happy);
  const staged = useCafe((state) => state.staged);
  return (
    <ul className="cases">
      {GUESTS.map((guest) => (
        <li key={guest.id}>
          <button
            type="button"
            className={staged.id === guest.id ? 'case on' : 'case'}
            onClick={() => openGuest(guest.id)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && preview(guest)}
            onFocus={(event) => event.target.matches(':focus-visible') && preview(guest)}
          >
            <strong>{guest.name}</strong>
            <span className="charge">{guest.about}</span>
            <span className="found">{guest.id === RECRUITER.id ? 'Quiere ver mi currículum' : happy.includes(guest.id) ? 'Se fue feliz' : 'Esperando'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Service({ order, meeting, failed }: { order: Order | null; meeting: number | null; failed: boolean }) {
  const tasted = useCafe((state) => state.tasted);
  const drawn = useCafe((state) => state.drawn);
  const panel = useRef<HTMLDivElement>(null);
  const step = order ? `${order.phase}/${tasted}` : 'meeting';
  useEffect(() => {
    // Al cambiar de paso desaparece el botón que se acaba de usar: el foco va al siguiente.
    const { activeElement } = document;
    if (activeElement === document.body || !activeElement) panel.current?.querySelector<HTMLElement>('[data-first]')?.focus();
  }, [step]);

  const name = order?.customer.name ?? RECRUITER.name;
  const grade = order && gradeOf(order);
  const line =
    meeting !== null ? RECRUITER.order[meeting]!.text
    : order?.phase === 'order' ? order.customer.order[order.at]!.text
    : order?.phase === 'served' && tasted ? order.customer.replies[grade!] + (drawn && grade !== 'fatal' ? ' ¡Y con dibujo!' : '')
    : null;
  const last = meeting !== null ? meeting === RECRUITER.order.length - 1 : order?.at === (order?.customer.order.length ?? 0) - 1;
  return (
    <div ref={panel} className="hearing">
      {/* Siempre montado: así los lectores de pantalla anuncian cada frase. */}
      <div aria-live="polite" className={line ? 'speech' : 'only-readers'}>
        {line && (
          <>
            <strong>{name}</strong>
            <p>{line}</p>
          </>
        )}
        {order?.phase === 'served' && !tasted && 'Lo está probando.'}
      </div>
      {(meeting !== null || order?.phase === 'order') && (
        <div className="acts">
          <button type="button" className="main" data-first onClick={next}>
            {!last ? 'Seguir' : meeting !== null ? 'Enseñarle el currículum' : 'Preparar la taza'}
          </button>
        </div>
      )}
      {order?.phase === 'brew' && <Counter order={order} />}
      {order?.phase === 'art' && <Art failed={failed} />}
      {order?.phase === 'served' && tasted && <Ticket order={order} />}
    </div>
  );
}

const swatch = (id: Parameters<typeof colorOf>[0]) => ({ '--swatch': colorOf(id) }) as CSSProperties;

function Counter({ order }: { order: Order }) {
  const { base, extras } = order;
  const lastNote = extras.length ? extraOf(extras.at(-1)!).note : null;
  return (
    <div className="counter">
      <div className="bases" role="group" aria-label="Bebida">
        {BASES.map(({ id, name, note }, i) => (
          <button key={id} type="button" className="option" style={swatch(id)} aria-pressed={base === id} data-first={i === 0 || undefined} onClick={() => choose(id)} {...pointAt(id)}>
            {name}
            <small>{note}</small>
          </button>
        ))}
      </div>
      <div className="extras" role="group" aria-label="Ingredientes">
        {EXTRAS.map(({ id, name, note }) => (
          <button
            key={id}
            type="button"
            className="option"
            style={swatch(id)}
            aria-pressed={extras.includes(id)}
            aria-disabled={!canAdd(order, id) && !extras.includes(id)}
            onClick={() => add(id)}
            {...pointAt(id)}
          >
            {name}
            <small>{note}</small>
          </button>
        ))}
      </div>
      <div className="mix">
        <p role="status">
          <strong>{base ? nameOf(order) : 'Elige una bebida'}</strong>
          <span>
            {base === null ? 'Después, hasta tres ingredientes.' : extras.length === ROOM ? 'No cabe nada más.' : lastNote ?? 'Ahora, los ingredientes.'}
          </span>
        </p>
        <div className="acts">
          <button type="button" className="ghost" disabled={base === null} onClick={tipOut}>
            Vaciar
          </button>
          <button type="button" className="ghost" disabled={!canServe(order)} onClick={startArt}>
            Dibujar en la espuma
          </button>
          <button type="button" className="main" disabled={!canServe(order)} onClick={serveCup}>
            Servir
          </button>
        </div>
      </div>
    </div>
  );
}

function Art({ failed }: { failed: boolean }) {
  const tool = useCafe((state) => state.tool);
  return (
    <div className="counter art">
      {failed && <FoamPad />}
      <p>Dibuja encima de la taza con el ratón o el dedo, o elige un dibujo ya hecho.</p>
      <div className="acts">
        <div className="group" role="group" aria-label="Herramienta">
          {TOOLS.map(({ id, title }, i) => (
            <button key={id} type="button" className="option" aria-pressed={tool === id} data-first={i === 0 || undefined} onClick={() => pick(id)}>
              {title}
            </button>
          ))}
        </div>
        <div className="group" role="group" aria-label="Dibujos hechos">
          {(Object.keys(PATTERNS) as PatternId[]).map((id) => (
            <button key={id} type="button" className="option" onClick={() => draw(id)}>
              {PATTERNS[id].title}
            </button>
          ))}
        </div>
      </div>
      <div className="acts">
        <button type="button" className="ghost" onClick={wipe}>
          Borrar
        </button>
        <button type="button" className="main" onClick={serveCup}>
          Servir
        </button>
      </div>
    </div>
  );
}

function Ticket({ order }: { order: Order }) {
  const happy = useRecords((state) => state.happy);
  const { customer } = order;
  const grade = gradeOf(order);
  const perfect = grade === 'perfecta';
  // Al primero que siga esperando; si no queda nadie, a quien busca programador.
  const from = CUSTOMERS.indexOf(customer);
  const following = [...CUSTOMERS.slice(from + 1), ...CUSTOMERS.slice(0, from)].find(({ id }) => !happy.includes(id)) ?? RECRUITER;
  return (
    <div className="ending">
      <article className={`receipt ${grade}`}>
        <h2>{GRADES[grade]}</h2>
        <p>{nameOf(order)}</p>
        <p>
          <b>Efecto:</b> {effectsOf(order).map((id) => EFFECTS[id].toLowerCase()).join(' y ')}
        </p>
        <p>{hintOf(order)}</p>
      </article>
      <div className="acts">
        <button type="button" className={perfect ? 'ghost' : 'main'} data-first={!perfect || undefined} onClick={another}>
          Probar otra mezcla
        </button>
        <button type="button" className={perfect ? 'main' : 'ghost'} data-first={perfect || undefined} onClick={() => useNavigation.getState().replace([CAFE_ID, following.id])}>
          Siguiente cliente
        </button>
      </div>
    </div>
  );
}

function Recipes({ onClose }: { onClose: () => void }) {
  const { happy, upset, effects } = useRecords();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => panel.current!.focus(), []);
  return (
    <section ref={panel} className="notebook" role="dialog" aria-label="Recetario" tabIndex={-1} onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <header>
        <h2>Recetario</h2>
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </header>
      <h3>
        Efectos: {effects.length} de {EFFECT_IDS.length}
      </h3>
      <ul className="recipes">
        {EXTRAS.map(({ id, name, effect }) => (
          <li key={id} style={swatch(id)}>
            <b>{name}</b>
            <span>{effects.includes(effect) ? EFFECTS[effect] : 'Por descubrir'}</span>
          </li>
        ))}
      </ul>
      <h3>
        Clientes felices: {happy.length} de {CUSTOMERS.length}
      </h3>
      {happy.length === 0 ? (
        <p>Cuando aciertes con alguien, aquí quedará su receta.</p>
      ) : (
        <ul className="recipes">
          {CUSTOMERS.filter(({ id }) => happy.includes(id)).map((customer) => (
            <li key={customer.id} style={swatch(customer.base)}>
              <b>{customer.name}</b>
              <span>{nameOf({ customer, base: customer.base, extras: customer.wants, phase: 'served', at: 0 })}</span>
            </li>
          ))}
        </ul>
      )}
      {upset.length > 0 && (
        <p>
          Clientes disgustados a conciencia: {upset.length} de {CUSTOMERS.length}.
        </p>
      )}
    </section>
  );
}
