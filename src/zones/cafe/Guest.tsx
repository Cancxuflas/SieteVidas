import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdditiveBlending, CanvasTexture, type Group, MathUtils, type PointLight, type Sprite, SRGBColorSpace, Vector3 } from 'three';
import { reducedMotion } from '../../core/motion';
import { Sign } from '../../core/Solid';
import { useDisposable } from '../../core/useDisposable';
import { Actor, type Acting } from '../../creatures/cast/Actor';
import { Bubble } from '../../creatures/cast/Bubble';
import { LOOKS, piecesOf } from '../../creatures/cast/looks';
import type { Mood } from '../../creatures/cast/types';
import { babble, speechTime } from '../../creatures/cast/voice';
import { useTour } from '../../tour/store';
import { usePuff } from './Bar';
import { effectsOf, gradeOf } from './brew';
import { cup } from './cup';
import { CLIMB, CUP, GUEST } from './layout';
import { type EffectId, type Grade, RECRUITER } from './menu';
import { type Guest as Person, useCafe } from './store';

type Mark = 'ja' | 'zeta' | 'nota' | 'copo' | 'estrella' | 'corazon' | 'rayo';
/** Dibujo que acompaña a cada efecto, y si sube o cae. */
const MARKS: Partial<Record<EffectId, { mark: Mark; color: string; falls?: boolean }>> = {
  rie: { mark: 'ja', color: '#ffd23f' },
  duerme: { mark: 'zeta', color: '#e8eeff' },
  bota: { mark: 'rayo', color: '#ffe14a' },
  mece: { mark: 'corazon', color: '#ff8a9a' },
  brilla: { mark: 'estrella', color: '#fff3b0' },
  enfria: { mark: 'copo', color: '#ffffff', falls: true },
  canta: { mark: 'nota', color: '#2f5fa8' },
};

const DRAW: Record<Mark, (ctx: CanvasRenderingContext2D) => void> = {
  ja: (ctx) => ctx.fillText('JA', 64, 70),
  zeta: (ctx) => ctx.fillText('Z', 64, 70),
  nota: (ctx) => {
    ctx.beginPath();
    ctx.ellipse(46, 96, 20, 15, -0.35, 0, 7);
    ctx.fill();
    ctx.fillRect(56, 22, 9, 74);
    ctx.beginPath();
    ctx.moveTo(56, 18);
    ctx.quadraticCurveTo(104, 34, 92, 74);
    ctx.quadraticCurveTo(90, 48, 60, 46);
    ctx.fill();
  },
  copo: (ctx) => {
    ctx.translate(64, 64);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -52);
      ctx.moveTo(-15, -44);
      ctx.lineTo(0, -28);
      ctx.lineTo(15, -44);
      ctx.stroke();
    }
  },
  estrella: (ctx) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) ctx.lineTo(64 + Math.sin((i * Math.PI) / 4) * (i % 2 ? 15 : 56), 64 - Math.cos((i * Math.PI) / 4) * (i % 2 ? 15 : 56));
    ctx.fill();
  },
  corazon: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(64, 110);
    ctx.bezierCurveTo(-14, 56, 30, 4, 64, 40);
    ctx.bezierCurveTo(98, 4, 142, 56, 64, 110);
    ctx.fill();
  },
  rayo: (ctx) => {
    ctx.beginPath();
    for (const [x, y] of [[74, 10], [30, 72], [58, 72], [46, 118], [98, 50], [68, 50]] as const) ctx.lineTo(x, y);
    ctx.fill();
  },
};

const COUNT = 9;
/** Dibujitos que salen de quien ha bebido, o copos que le caen encima. */
function Marks({ mark, color, falls = false, tall }: { mark: Mark; color: string; falls?: boolean; tall: number }) {
  const group = useRef<Group>(null);
  const map = useDisposable(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    Object.assign(ctx, { fillStyle: '#fff', strokeStyle: '#fff', lineWidth: 9, lineCap: 'round', textAlign: 'center', textBaseline: 'middle', font: `700 ${mark === 'ja' ? 76 : 108}px "Chakra Petch", sans-serif` });
    // Un cerco oscuro para que se lea también sobre el cielo.
    Object.assign(ctx, { shadowColor: '#16283c', shadowBlur: 9 });
    for (let i = 0; i < 3; i++) {
      ctx.save();
      DRAW[mark](ctx);
      ctx.restore();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [mark]);
  useFrame(({ clock }) => {
    const calm = reducedMotion();
    group.current!.children.forEach((child, i) => {
      const one = child as Sprite;
      const t = calm ? (i + 0.5) / COUNT : (clock.elapsedTime * (falls ? 0.3 : 0.36) + i / COUNT) % 1;
      const a = i * 2.4;
      if (falls) one.position.set(Math.sin(a) * 0.75 + Math.sin(t * 6 + i) * 0.06, tall + 0.5 - t * (tall + 0.2), 0.3 + Math.cos(a) * 0.35);
      else one.position.set(Math.sin(a) * (0.5 + t * 0.35), tall * 0.72 + t * 0.75, 0.25 + Math.cos(a) * 0.2);
      one.scale.setScalar((falls ? 0.12 : 0.15 + t * 0.12) * Math.min(1, t * 6));
      one.material.opacity = Math.min(1, (1 - t) * 3);
      one.material.rotation = falls ? t * 3 + i : Math.sin(t * 7 + i) * 0.25;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: COUNT }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={map} color={color} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}

/** Nubes: bajo los pies de quien flota o por las orejas de quien echa humo. */
function Puffs({ smoke, tall }: { smoke: boolean; tall: number }) {
  const map = usePuff();
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    const calm = reducedMotion();
    group.current!.children.forEach((child, i) => {
      const puff = child as Sprite;
      const side = i % 2 ? 1 : -1;
      if (smoke) {
        const t = calm ? i / 14 : (clock.elapsedTime * 0.8 + i / 14) % 1;
        puff.position.set(side * (0.42 + t * 0.75), tall * 0.8 + t * 0.5, 0);
        puff.scale.setScalar(0.16 + t * 0.5);
        puff.material.opacity = (1 - t) * 0.75;
      } else {
        const a = i * 0.9;
        puff.position.set(Math.sin(a) * 0.42, 0.02 + Math.sin(clock.elapsedTime * 1.4 + i) * (calm ? 0 : 0.03), Math.cos(a) * 0.25);
        puff.scale.setScalar(0.52 + (i % 3) * 0.1);
        puff.material.opacity = 0.6;
      }
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 14 }, (_, i) => (
        <sprite key={i}>
          <spriteMaterial map={map} color={smoke ? '#ff9a86' : '#ffffff'} transparent depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

const MOODS: Record<Grade, Mood> = { perfecta: 'alegria', rica: 'alegria', rara: 'sorpresa', fatal: 'nervios' };
const NONE: readonly EffectId[] = [];

/** Lo que dice ahora quien está en la barra. */
function useLine(touring: boolean) {
  const { order, meeting, tasted } = useCafe();
  return useMemo(() => {
    if (meeting !== null) return RECRUITER.order[meeting]!;
    if (order?.phase === 'order') return order.customer.order[order.at]!;
    // En la visita guiada, lo que pide sigue a la vista mientras se prepara.
    if (touring && order?.phase === 'brew') return order.customer.order[1]!;
    if (order?.phase === 'served' && tasted) return { text: order.customer.replies[gradeOf(order)], mood: MOODS[gradeOf(order)] };
    return null;
  }, [order, meeting, tasted, touring]);
}

function Seated({ person }: { person: Person }) {
  const { who } = person;
  const look = LOOKS[who];
  const camera = useThree((state) => state.camera);
  const clock = useThree((state) => state.clock);
  const puff = usePuff();
  const rig = useRef<Group>(null);
  const halo = useRef<Sprite>(null);
  const lamp = useRef<PointLight>(null);
  const acting = useRef<Acting>({ mood: 'normal', talking: false, target: new Vector3(0, 1.8, 6) });
  const until = useRef(0);
  const order = useCafe((state) => state.order);
  const tasted = useCafe((state) => state.tasted);
  const touring = useTour(({ step }) => step !== null);
  const line = useLine(touring);
  const effects = useMemo(() => (tasted && order?.phase === 'served' ? effectsOf(order) : NONE), [tasted, order]);

  useEffect(() => {
    if (!line) return;
    const { text, mood = 'normal' } = line;
    until.current = clock.elapsedTime + speechTime(text);
    return babble(who, text, mood);
  }, [line, who, clock]);

  useFrame((_, delta) => {
    const time = clock.elapsedTime;
    const calm = reducedMotion();
    const has = (id: EffectId) => effects.includes(id);
    const now = acting.current;
    now.talking = line !== null && time < until.current;
    now.mood = has('duerme') ? 'sueno' : has('rie') || has('canta') || has('confeti') ? 'alegria' : (line?.mood ?? (order?.phase === 'served' ? 'normal' : order?.phase === 'art' ? 'sorpresa' : 'normal'));
    if (has('rie') || has('canta')) now.talking = true;
    // Mientras se prepara, no le quita ojo a la taza.
    if (order && order.phase !== 'order' && (cup.pours.length || order.phase === 'art')) now.target.set(CUP[0], CUP[1] + 0.2, CUP[2]);
    else now.target.copy(camera.position);

    const { position, rotation, scale } = rig.current!;
    const wave = (speed: number, size: number, phase = 0) => (calm ? 0 : Math.sin(time * speed + phase) * size);
    const small = has('encoge');
    let [y, x, turn, lean] = [small ? CLIMB[1] : 0, 0, 0, 0];
    if (has('flota')) [y, turn] = [y + 0.62 + wave(1.5, 0.08), wave(1.1, 0.14)];
    if (has('rie')) [y, turn] = [y + Math.abs(wave(15, 0.05)), turn + wave(11, 0.07)];
    if (has('duerme')) [turn, lean] = [0.2 + wave(1.2, 0.05), 0.14];
    if (has('bota')) y += Math.abs(wave(7, 0.5));
    if (has('mece')) turn += wave(1.7, 0.26);
    if (has('humea')) x += wave(43, 0.014);
    if (has('enfria')) x += wave(37, 0.01);
    if (has('canta')) [turn, x] = [turn + wave(3.2, 0.13), x + wave(3.2, 0.08)];
    const pace = calm ? 60 : 9;
    position.set(MathUtils.damp(position.x, x, 30, delta), MathUtils.damp(position.y, y, has('bota') || has('rie') ? 30 : 4, delta), MathUtils.damp(position.z, small ? CLIMB[2] : 0, calm ? 60 : 4, delta));
    rotation.set(MathUtils.damp(rotation.x, lean, pace, delta), 0, MathUtils.damp(rotation.z, turn, pace, delta));
    const big = has('crece') ? 1.42 : small ? 0.5 : 1;
    scale.setScalar(MathUtils.damp(scale.x, big, calm ? 60 : 5, delta));

    const shine = has('brilla') ? 1 : 0;
    halo.current!.material.opacity = MathUtils.damp(halo.current!.material.opacity, shine * (0.42 + wave(2.4, 0.1)), 4, delta);
    halo.current!.visible = halo.current!.material.opacity > 0.01;
    lamp.current!.intensity = MathUtils.damp(lamp.current!.intensity, shine * 0.9, 4, delta);
  });

  return (
    <group position={[...GUEST]}>
      <sprite ref={halo} position={[0, look.tall * 0.55, -0.45]} scale={3.4} visible={false}>
        <spriteMaterial map={puff} color="#ffe9a0" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
      </sprite>
      <pointLight ref={lamp} position={[0, look.tall * 0.7, 0.9]} color="#fff0b8" intensity={0} distance={5} decay={1.6} />
      <group ref={rig}>
        <Actor who={who} acting={acting} seed={1}>
          {who === 'lunes' && <Sign text="LUNES" color="#fff6e4" size={[0.7, 0.2]} position={[0, 1.215, 0.056]} />}
        </Actor>
      </group>
      <group position={effects.includes('encoge') ? [...CLIMB] : [0, 0, 0]} scale={effects.includes('encoge') ? 0.55 : 1}>
      {effects.map((id) => {
        const mark = MARKS[id];
        return mark ? <Marks key={id} {...mark} tall={look.tall} /> : id === 'flota' || id === 'humea' ? <Puffs key={id} smoke={id === 'humea'} tall={look.tall} /> : null;
      })}
      </group>
      {/* En la visita guiada no se ve la barra de abajo, donde está escrito lo que dice. */}
      {touring && line && <Bubble name={person.name} text={line.text} tall={look.tall + (effects.includes('flota') ? 0.95 : 0.25)} />}
    </group>
  );
}

/** Esculpe a quien toca sin parar la imagen, una pieza por fotograma, y lo sienta cuando está. */
export function Guest() {
  const staged = useCafe((state) => state.staged);
  const [ready, setReady] = useState<Person | null>(null);
  const queue = useRef<(() => unknown)[]>([]);
  useEffect(() => void (queue.current = [...piecesOf(staged.who)]), [staged]);
  useFrame(() => {
    if (queue.current.length) queue.current.pop()!();
    else if (ready !== staged) setReady(staged);
  });
  return ready === staged ? <Seated key={ready.id} person={ready} /> : null;
}
/** Dónde tiene la boca, respecto al suelo del local. */
export const mouthOf = ({ who }: Person): [number, number, number] => {
  const { at, drop = 0.25 } = LOOKS[who].face;
  return [GUEST[0] + at[0], GUEST[1] + at[1] - drop + 0.06, GUEST[2] + at[2]];
};
