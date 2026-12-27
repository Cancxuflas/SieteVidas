import { useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type DirectionalLight, type Group, type HemisphereLight, MathUtils, Object3D, PCFShadowMap, type SpotLight, Vector3 } from 'three';
import { Hotspot } from '../../core/Hotspot';
import { reducedMotion } from '../../core/motion';
import type { Model } from '../../core/Model';
import { Solid } from '../../core/Solid';
import { useStage } from '../../core/stage';
import { clearShelf } from '../../creatures/clay';
import { armAngle, Octopus, OCTOPUS_PIECES, type ArmPose } from '../../creatures/Octopus';
import { useTour } from '../../tour/store';
import { Actor, type Acting } from '../../creatures/cast/Actor';
import { Bubble } from '../../creatures/cast/Bubble';
import { LOOKS, piecesOf } from '../../creatures/cast/looks';
import type { Mood } from '../../creatures/cast/types';
import { babble, murmur, speechTime } from '../../creatures/cast/voice';
import { type Case, CAST, type Item, type Who } from './cases';
import { Confetti } from '../../creatures/Confetti';
import { Crowd } from './Crowd';
import { EXHIBITS } from './exhibits';
import { CLERK, GAVEL, headOf, itemAt, SPOTS, spotOf } from './layout';
import { Room } from './Room';
import { face, hammer, highlight, next, show, useCourt } from './store';
import { line } from './trial';
import { View } from './View';

/** Quién habla ahora, con qué ánimo y hasta cuándo mueve la boca. */
const speech = { who: null as Who | null, mood: 'normal' as Mood, until: 0 };

/** Cada frase nueva pone en marcha la voz y la boca de quien la dice. */
function Speech() {
  const clock = useThree((state) => state.clock);
  const current = useCourt(({ trial }) => trial && line(trial));
  // En la visita guiada no hay a quién pulsar: la conversación sigue sola, y se para con ella.
  const alone = useTour(({ step, playing, arrived }) => step !== null && playing && arrived);
  const noisy = useCourt(({ trial }) => trial?.phase === 'noise');
  useEffect(() => {
    speech.who = current?.who ?? null;
    if (!current) return;
    const { who, text, mood = 'normal' } = current;
    Object.assign(speech, { mood, until: clock.elapsedTime + speechTime(text) });
    return babble(who, text, mood);
  }, [current, clock]);
  useEffect(() => {
    if (!alone || !current) return;
    const timer = setTimeout(next, speechTime(current.text) * 1000 + 300);
    return () => clearTimeout(timer);
  }, [alone, current]);
  useEffect(() => (noisy ? murmur() : undefined), [noisy]);
  useEffect(() => () => void (speech.who = null), []);
  return null;
}

/** Ánimo de quien escucha: cada bando reacciona a su manera a la sentencia. */
function moodOf(who: Who, seat: number): Mood {
  const { trial } = useCourt.getState();
  if (!trial) return 'normal';
  if (trial.phase === 'noise') return 'nervios';
  if (trial.phase === 'end') return trial.verdict!.grade === 'justa' ? 'alegria' : trial.verdict!.grade === 'injusta' ? 'pena' : seat % 2 ? 'sorpresa' : 'normal';
  // Se queda con la cara de lo último que ha dicho sobre lo que se está hablando.
  if (trial.phase === 'talk') for (let i = trial.at; i >= 0; i--) if (trial.lines[i]!.who === who) return trial.lines[i]!.mood ?? 'normal';
  return trial.truth || seat > 1 ? 'normal' : trial.asked.length ? 'nervios' : seat === 0 ? 'enfado' : 'nervios';
}

/** En la visita guiada el cuadro de diálogo está oculto: lo que se dice sale en un bocadillo. */
function Said({ who, tall }: { who: Who; tall: number }) {
  const touring = useTour(({ step }) => step !== null);
  const text = useCourt(({ trial }) => {
    const current = trial && line(trial);
    return current?.who === who ? current.text : null;
  });
  if (!touring || !text) return null;
  return <Bubble name={CAST[who].name} text={text} tall={tall} />;
}

const spot = new Vector3();

function Seat({ who, seat, file }: { who: Exclude<Who, 'secretario'>; seat: number; file: Case }) {
  const camera = useThree((state) => state.camera);
  const acting = useRef<Acting>({ mood: 'normal', talking: false, target: new Vector3(0, 2, 6) });
  const on = useCourt((state) => state.highlighted === who || state.facing === who);
  const quiet = useCourt(({ trial, facing }) => trial?.phase !== 'menu' || facing !== null);
  const { at, facing } = SPOTS[seat]!;
  useFrame(({ clock }) => {
    const mine = speech.who === who;
    const now = acting.current;
    now.mood = moodOf(who, seat);
    now.talking = mine && clock.elapsedTime < speech.until;
    // Se mira a quien habla; si no habla nadie, al juez.
    if (speech.who && !mine) headOf(spotOf(file, speech.who), now.target);
    else now.target.copy(camera.position);
  });
  return (
    <group position={[...at]} rotation-y={facing}>
      <Hotspot
        title={CAST[who].name}
        hint="Interrogar"
        marker={[0, LOOKS[who].tall + 0.16, 0]}
        highlighted={on && !quiet}
        quiet={quiet}
        onHighlight={(over) => highlight(over && !quiet ? who : null)}
        onUse={() => !quiet && face(who)}
      >
        <Actor who={who} acting={acting} seed={seat + 1} />
      </Hotspot>
      <Said who={who} tall={LOOKS[who].tall + 0.12} />
    </group>
  );
}

/** El secretario escribe con dos brazos, sujeta papeles con otros dos y se apoya en el resto. */
const writes: ArmPose = (arms, time) => {
  arms.forEach((arm, i) => {
    const a = armAngle(i);
    const talking = speech.who === 'secretario' && !reducedMotion();
    if (i === 3 || i === 4) {
      const side = i === 3 ? 1 : -1;
      const tap = reducedMotion() ? 0 : Math.max(0, Math.sin(time * 9 + i * 2)) * 0.05;
      arm.tip.set(side > 0 ? 0.44 : 0.3, tap, 0.58);
      arm.curl = 0.25;
    } else if (i === 2 || i === 5) {
      // Al hablar levanta uno, como quien pide la palabra.
      const raised = talking && i === 2 ? 0.6 + Math.sin(time * 6) * 0.08 : 0;
      arm.tip.set(Math.sign(Math.sin(a)) * (0.62 + raised * 0.25), 0.02 + raised + Math.sin(time * 0.9 + i) * 0.03, 0.4 - raised * 0.3);
      arm.curl = 0.7;
    } else {
      arm.tip.set(Math.sin(a) * 0.55, -0.55, Math.cos(a) * 0.42);
      arm.curl = 0.8;
    }
  });
};
const specs = (m: Model) => {
  m.box([0.3, 0.02, 0.02], [0, 0.31, 0.29], '#dcab4c', undefined, 0.008);
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) m.ball(0.013, [s * 0.165 + Math.sin(i * 0.314) * 0.1, 0.31 + Math.cos(i * 0.314) * 0.1, 0.285], '#dcab4c');
  // Peluca de tribunal.
  for (let row = 0; row < 3; row++) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.ball(0.075, [s * (0.29 + Math.sin(i * 0.9) * 0.02), 0.86 - i * 0.13 - row * 0.02, 0.05 - row * 0.13], '#fbf5e8');
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) m.ball(0.088, [Math.sin((i / 8 - 0.5) * 2.4) * 0.27, 0.86 + Math.cos((i / 8 - 0.5) * 2.4) * 0.2, 0.08 - k * 0.12], '#fbf5e8');
};

function Clerk() {
  return (
    <group position={[...CLERK.at]} rotation-y={CLERK.facing}>
      <group position={[0, 0, -0.04]}>
        <Octopus seed={CLERK_SEED} pose={writes} sleepy={-0.15}>
          <Solid paint={specs} />
        </Octopus>
      </group>
      <Said who="secretario" tall={1.2} />
    </group>
  );
}
/** De su color salen el del bocadillo y el de su nombre. */
const CLERK_SEED = 3;

function Exhibit({ item, i }: { item: Item; i: number }) {
  const group = useRef<Group>(null);
  const lift = useRef(0);
  const showing = useCourt(({ trial }) => trial?.showing === item.id);
  const on = useCourt((state) => state.highlighted === item.id);
  const quiet = useCourt(({ trial, facing }) => trial?.phase !== 'menu' || facing !== null);
  useFrame(({ clock }, delta) => {
    const calm = reducedMotion();
    lift.current = MathUtils.damp(lift.current, showing ? 1 : 0, calm ? 60 : 7, delta);
    const { position, rotation, scale } = group.current!;
    position.y = lift.current * 0.2 + (showing && !calm ? Math.sin(clock.elapsedTime * 1.8) * 0.015 : 0);
    // Se enseña por los dos lados, sin llegar a darle la espalda al juez.
    rotation.y = calm ? 0 : lift.current * Math.sin(clock.elapsedTime * 1.1) * 0.5;
    scale.setScalar(1 + lift.current * 0.25 + (on && !quiet ? 0.08 : 0));
  });
  return (
    <group position={[...itemAt(i)]}>
      <Hotspot
        title={item.title}
        hint="Mirar"
        marker={[0, 0.56, 0]}
        highlighted={on}
        quiet={quiet}
        onHighlight={(over) => highlight(over && !quiet ? item.id : null)}
        onUse={() => !quiet && show(item.id)}
      >
        <group ref={group}>
          <Solid paint={EXHIBITS[item.id]} />
        </group>
      </Hotspot>
    </group>
  );
}

const mallet = (m: Model) => {
  m.cylinder(0.026, 0.52, [0, -0.02, 0], '#c98a4d', 0.02, 16);
  m.ball(0.035, [0, -0.03, 0], '#c98a4d');
  m.cylinder(0.092, 0.27, [-0.135, 0.46, 0], '#8a4a24', 0.092, 28, [0, 0, -Math.PI / 2]);
  for (const x of [-0.12, 0.075]) m.cylinder(0.1, 0.045, [x, 0.46, 0], '#dcab4c', 0.1, 28, [0, 0, -Math.PI / 2]);
};

function Gavel() {
  const pivot = useRef<Group>(null);
  const hit = useRef({ seen: useCourt.getState().strikes, start: -9 });
  const on = useCourt((state) => state.highlighted === 'mazo');
  const quiet = useCourt(({ trial }) => trial?.phase !== 'noise');
  useFrame(({ clock }) => {
    const { strikes } = useCourt.getState();
    const now = clock.elapsedTime;
    if (strikes !== hit.current.seen) hit.current = { seen: strikes, start: now };
    const t = (now - hit.current.start) / 0.42;
    // El golpe suena al pulsar: el mazo cae al instante y luego rebota.
    pivot.current!.rotation.z = t < 1 && !reducedMotion() ? 1.52 - Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * 1.1 : 1.52;
  });
  return (
    <group position={[...GAVEL]}>
      <Hotspot title="Mazo" hint="¡Orden en la sala!" marker={[0, 0.42, 0]} highlighted={on} quiet={quiet} onHighlight={(over) => highlight(over ? 'mazo' : null)} onUse={hammer}>
        <group position={[0.42, 0.15, 0]}>
          <group ref={pivot} rotation-z={1.52}>
            <Solid paint={mallet} />
          </group>
        </group>
      </Hotspot>
    </group>
  );
}

/** Luces fijas en número: la de foco sigue a quien habla y la sala se atenúa un poco. */
function Lighting() {
  const gl = useThree((state) => state.gl);
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const focus = useRef<SpotLight>(null);
  const aim = useMemo(() => new Object3D(), []);
  const center = useMemo(() => {
    const target = new Object3D();
    target.position.set(0, 0.5, -1);
    target.updateMatrixWorld();
    return target;
  }, []);
  useLayoutEffect(() => {
    Object.assign(gl.shadowMap, { enabled: true, type: PCFShadowMap, autoUpdate: true });
    sun.current!.target = center;
    focus.current!.target = aim;
    return () => void (gl.shadowMap.enabled = false);
  }, [gl, aim, center]);
  useFrame((_, delta) => {
    const { trial, staged } = useCourt.getState();
    const pace = reducedMotion() ? 60 : 5;
    const item = trial?.showing ? trial.file.items.findIndex(({ id }) => id === trial.showing) : -1;
    if (item >= 0) spot.set(...itemAt(item));
    else if (speech.who) headOf(spotOf(staged, speech.who), spot);
    const lit = item >= 0 || speech.who !== null;
    const bad = trial?.phase === 'end' && trial.verdict!.grade === 'injusta';
    aim.position.set(MathUtils.damp(aim.position.x, spot.x, pace, delta), MathUtils.damp(aim.position.y, spot.y, pace, delta), MathUtils.damp(aim.position.z, spot.z, pace, delta));
    aim.updateMatrixWorld();
    focus.current!.position.set(aim.position.x * 0.6, 6.4, aim.position.z + 3.6);
    focus.current!.intensity = MathUtils.damp(focus.current!.intensity, item >= 0 ? 24 : lit ? 34 : 0, pace, delta);
    sky.current!.intensity = MathUtils.damp(sky.current!.intensity, bad ? 0.95 : lit ? 1.5 : 1.85, pace, delta);
    sun.current!.intensity = MathUtils.damp(sun.current!.intensity, bad ? 1 : lit ? 2.2 : 2.8, pace, delta);
  });
  return (
    <>
      <hemisphereLight ref={sky} color="#fff2dc" groundColor="#9a7766" intensity={1.85} />
      <directionalLight
        ref={sun}
        position={[-4.6, 8, 9.5]}
        color="#ffe2b4"
        intensity={2.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-7.5}
        shadow-camera-right={7.5}
        shadow-camera-top={6.5}
        shadow-camera-bottom={-6}
        shadow-camera-near={1}
        shadow-camera-far={24}
      />
      <spotLight ref={focus} color="#fff0d0" intensity={0} angle={0.27} penumbra={0.75} distance={16} decay={1.6} />
    </>
  );
}

/** Esculpe a los de cada caso sin parar la imagen: una pieza por fotograma, y salen cuando están todos. */
function useCast(): Case | null {
  const staged = useCourt((state) => state.staged);
  const [ready, setReady] = useState<Case | null>(null);
  const queue = useRef<(() => unknown)[]>([]);
  useEffect(() => {
    queue.current = staged ? staged.people.flatMap((who) => (who === 'secretario' ? [] : piecesOf(who))) : [];
  }, [staged]);
  useFrame(() => {
    if (queue.current.length) queue.current.pop()!();
    else if (ready !== staged) setReady(staged);
  });
  return ready === staged ? ready : null;
}

/** Papelillos cuando se hace justicia. */
function Celebration() {
  const fair = useCourt(({ trial }) => trial?.verdict?.grade === 'justa');
  return <Confetti on={fair} />;
}

export default function CourtScene() {
  const quality = useStage((state) => state.quality);
  const pointing = useCourt((state) => state.highlighted !== null);
  const [clerk, setClerk] = useState(false);
  const file = useCast();
  const pieces = useRef([...OCTOPUS_PIECES]);
  useFrame(() => {
    if (pieces.current.length) pieces.current.pop()!();
    else if (!clerk) setClerk(true);
  });
  useEffect(() => useStage.setState({ pointing }), [pointing]);
  useEffect(() => clearShelf, []);

  return (
    <>
      <color attach="background" args={['#5a4038']} />
      <Lighting />
      <Room file={file} />
      <Crowd />
      {clerk && <Clerk />}
      {file?.people.map((who, seat) => who !== 'secretario' && <Seat key={`${file.id}/${who}`} who={who} seat={seat} file={file} />)}
      {file?.items.map((item, i) => <Exhibit key={item.id} item={item} i={i} />)}
      <Gavel />
      <Celebration />
      <Speech />
      <View />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.35} luminanceThreshold={1} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.42} />
      </EffectComposer>
    </>
  );
}
