import { useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { type DirectionalLight, type Group, Object3D, PCFShadowMap } from 'three';
import { useStage } from '../../core/stage';
import { clearShelf } from '../../creatures/clay';
import { Confetti } from '../../creatures/Confetti';
import { useTour } from '../../tour/store';
import { Cup, Shelf } from './Bar';
import { effectsOf } from './brew';
import { Guest, mouthOf } from './Guest';
import { Room } from './Room';
import { add, choose, draw, next, serveCup, startArt, useCafe } from './store';
import { View } from './View';

function Lighting() {
  const gl = useThree((state) => state.gl);
  const sun = useRef<DirectionalLight>(null);
  const center = useMemo(() => {
    const target = new Object3D();
    target.position.set(0, 0.6, -1.6);
    target.updateMatrixWorld();
    return target;
  }, []);
  useLayoutEffect(() => {
    Object.assign(gl.shadowMap, { enabled: true, type: PCFShadowMap, autoUpdate: true });
    sun.current!.target = center;
    return () => void (gl.shadowMap.enabled = false);
  }, [gl, center]);
  return (
    <>
      <hemisphereLight color="#fff6e6" groundColor="#b08a70" intensity={1.9} />
      <directionalLight
        ref={sun}
        position={[-4.4, 8, 6.5]}
        color="#ffe9c4"
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-6.5}
        shadow-camera-right={6.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-camera-near={1}
        shadow-camera-far={22}
      />
    </>
  );
}

/** En la visita guiada no hay a quién pulsar: el pedido se prepara y se sirve solo. */
function Autopilot() {
  const alone = useTour(({ step, playing, arrived }) => step !== null && playing && arrived);
  const order = useCafe((state) => state.order);
  useEffect(() => {
    if (!alone || !order) return;
    const { phase, customer, at, base, extras } = order;
    const later = (wait: number, ...acts: (() => void)[]) => {
      const timer = setTimeout(() => acts.forEach((act) => act()), wait);
      return () => clearTimeout(timer);
    };
    // De todo lo que cuenta, se queda en lo que pide.
    if (phase === 'order') return at === 1 ? later(2000, next, next) : later(0, next);
    if (phase === 'brew' && base === null) return later(200, () => choose(customer.base));
    if (phase === 'brew' && extras.length < customer.wants.length) return later(350, () => add(customer.wants[extras.length]!));
    if (phase === 'brew') return later(1100, startArt, () => draw('corazon'));
    if (phase === 'art') return later(1700, serveCup);
    return undefined;
  }, [alone, order]);
  return null;
}

function Party() {
  const on = useCafe(({ tasted, order }) => tasted && order?.phase === 'served' && effectsOf(order).includes('confeti'));
  return <Confetti on={on} />;
}

export default function CafeScene() {
  const quality = useStage((state) => state.quality);
  const pointing = useCafe((state) => state.highlighted !== null || state.order?.phase === 'art');
  const staged = useCafe((state) => state.staged);
  const mouth = useRef<Group>(null);
  useEffect(() => useStage.setState({ pointing }), [pointing]);
  useEffect(() => clearShelf, []);
  return (
    <>
      <color attach="background" args={['#bfe6f6']} />
      <Lighting />
      <Room />
      <Guest />
      <group ref={mouth} position={mouthOf(staged)} />
      <Shelf />
      <Cup mouth={mouth} />
      <Party />
      <Autopilot />
      <View />
      <EffectComposer multisampling={quality === 0 ? 0 : 4}>
        <Bloom mipmapBlur intensity={0.3} luminanceThreshold={1} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.34} />
      </EffectComposer>
    </>
  );
}
