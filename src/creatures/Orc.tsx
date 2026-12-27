import { useFrame } from '@react-three/fiber';
import { type ReactNode, useMemo, useRef } from 'react';
import { type BufferGeometry, Color, type Group, MathUtils } from 'three';
import { dice } from '../core/random';
import {
  EYES_AT,
  FIST,
  type Hair,
  HAIRS,
  HIP,
  LEG,
  NECK,
  orcBeard,
  orcEyes,
  orcHair,
  orcSkin,
  orcTusks,
  orcWear,
  SHOULDER,
  UPPER_ARM,
} from './orcShapes';

/** Articulaciones que mueve cada oficio. Los brazos cuelgan en 0 y suben hacia delante en negativo. */
export interface OrcBones {
  body: Group;
  torso: Group;
  head: Group;
  armL: Group;
  armR: Group;
  elbowL: Group;
  elbowR: Group;
  legL: Group;
  legR: Group;
  kneeL: Group;
  kneeR: Group;
}
export type OrcPose = (bones: OrcBones, time: number) => void;

export interface OrcLook {
  seed: number;
  hair?: Hair;
  hairColor?: string;
  beard?: boolean;
  top?: 'vest' | 'apron' | 'shawl' | 'none';
  topColor?: string;
  pauldrons?: boolean;
}

const SKINS = ['#7fa04a', '#6b9155', '#8fa85a', '#5f8a6a', '#93934c', '#7d9a78'];
const HAIR_COLORS = ['#2b211e', '#4a2a1c', '#7a3418', '#1d2430', '#8a5a2c'];
const CLOTHS = ['#8a4030', '#3f5f7a', '#7a6a3a', '#5d4470', '#94622e', '#3f6b56'];

interface Props extends OrcLook {
  pose: OrcPose;
  /** Lo que lleva en cada mano y en el cuerpo. */
  left?: ReactNode;
  right?: ReactNode;
  wearing?: ReactNode;
  onHead?: ReactNode;
}

function Part({ geometry, color, rough = 0.85, metal = 0 }: { geometry: BufferGeometry; color: string; rough?: number; metal?: number }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow dispose={null}>
      <meshStandardMaterial vertexColors color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
}

const SIDES = [
  ['L', 1],
  ['R', -1],
] as const;

export function Orc({ seed, pose, hair, hairColor, beard, top = 'vest', topColor, pauldrons, left, right, wearing, onHead }: Props) {
  const bones = useRef({} as OrcBones);
  const eyes = useRef<Group>(null);
  const look = useMemo(() => {
    const roll = dice(seed);
    const skin = new Color(roll.pick(SKINS)).offsetHSL(roll.between(-0.02, 0.02), roll.between(-0.04, 0.05), roll.between(-0.03, 0.04));
    return {
      skin: `#${skin.getHexString()}`,
      hair: roll.pick(HAIRS),
      hairColor: roll.pick(HAIR_COLORS),
      beard: roll.next() < 0.4,
      top: roll.pick(CLOTHS),
      trousers: roll.pick(['#5a4636', '#4a4a52', '#6b5238', '#4d3a40']),
      wide: roll.between(0.94, 1.1),
      blink: roll.between(2.6, 5),
      jaw: roll.between(0.95, 1.08),
    };
  }, [seed]);
  const bone = (name: keyof OrcBones) => ((group: Group | null) => {
    if (!group) return;
    // Primero se sube el miembro y luego se abre hacia fuera.
    group.rotation.order = 'YXZ';
    bones.current[name] = group;
  });

  useFrame(({ clock }) => {
    const time = clock.elapsedTime + (seed % 100);
    const { torso } = bones.current;
    // Respira: el pecho se ensancha un poco.
    const breath = Math.sin(time * 1.6) * 0.012;
    torso.scale.set(look.wide + breath, 1, look.wide + breath * 1.6);
    const closed = time % look.blink < 0.13 || time % (look.blink * 2.7) < 0.1;
    eyes.current!.scale.setScalar(closed ? 0.01 : 1);
    pose(bones.current, time);
  });

  const cloth = topColor ?? look.top;
  return (
    <group ref={bone('body')}>
      <group position-y={HIP}>
        <group ref={bone('torso')}>
          <Part geometry={orcSkin.torso()} color={look.skin} />
          <Part geometry={orcWear.trousers()} color={look.trousers} />
          <Part geometry={orcWear.belt()} color="#4a2f1e" rough={0.6} />
          <mesh position={[0, 0.02, 0.345]} rotation-x={-0.15} castShadow>
            <cylinderGeometry args={[0.052, 0.052, 0.03, 6]} />
            <meshStandardMaterial color="#d8a94a" roughness={0.35} metalness={0.7} />
          </mesh>
          {top !== 'none' && <Part geometry={orcWear[top]()} color={cloth} />}
          {wearing}
          {SIDES.map(([side, x]) => (
            <group key={side} position={[SHOULDER[0] * x, SHOULDER[1], SHOULDER[2]]}>
              <group ref={bone(`arm${side}`)}>
                <Part geometry={orcSkin.upperArm()} color={look.skin} />
                {pauldrons && (
                  <group scale-x={x}>
                    <Part geometry={orcWear.pauldron()} color="#9aa0a8" rough={0.4} metal={0.65} />
                  </group>
                )}
                <group position-y={-UPPER_ARM} ref={bone(`elbow${side}`)}>
                  <group scale-x={-x}>
                    <Part geometry={orcSkin.forearm()} color={look.skin} />
                  </group>
                  <Part geometry={orcWear.bracer()} color="#6b4428" rough={0.65} />
                  <group position={FIST}>{side === 'L' ? left : right}</group>
                </group>
              </group>
            </group>
          ))}
          <group position={NECK}>
            <group ref={bone('head')} scale-x={look.jaw}>
              <Part geometry={orcSkin.head()} color={look.skin} rough={0.72} />
              <Part geometry={orcTusks()} color="#ffffff" rough={0.4} />
              <group ref={eyes} position={EYES_AT}>
                <Part geometry={orcEyes()} color="#ffffff" rough={0.18} />
              </group>
              <Part geometry={orcHair(hair ?? look.hair)} color={hairColor ?? look.hairColor} />
              {(beard ?? look.beard) && <Part geometry={orcBeard()} color={hairColor ?? look.hairColor} />}
              <mesh position={[0.205, 0.2, -0.02]} rotation-y={0.4}>
                <torusGeometry args={[0.028, 0.006, 8, 20]} />
                <meshStandardMaterial color="#e2b04a" roughness={0.3} metalness={0.8} />
              </mesh>
              {onHead}
            </group>
          </group>
        </group>
        {SIDES.map(([side, x]) => (
          <group key={side} position-x={LEG.x * x} ref={bone(`leg${side}`)}>
            <Part geometry={orcSkin.thigh()} color={look.skin} />
            <Part geometry={orcWear.trouserLeg()} color={look.trousers} />
            <group position-y={-LEG.thigh} ref={bone(`knee${side}`)}>
              <Part geometry={orcSkin.shin()} color={look.skin} />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}

/** De pie, con las piernas algo abiertas. */
export function stand({ legL, legR, kneeL, kneeR, body }: OrcBones) {
  body.position.y = 0;
  legL.rotation.set(-0.1, 0, 0.09);
  legR.rotation.set(-0.1, 0, -0.09);
  kneeL.rotation.x = 0.1;
  kneeR.rotation.x = 0.1;
}

/** Sentado sobre algo a `height` del suelo. */
export function sit({ legL, legR, kneeL, kneeR, body }: OrcBones, height: number) {
  body.position.y = height - HIP + 0.13;
  legL.rotation.set(-1.4, 0.3, 0);
  legR.rotation.set(-1.4, -0.3, 0);
  const bend = MathUtils.clamp(1.4 + (0.44 - height) * 0.4, 1.1, 1.7);
  kneeL.rotation.x = bend;
  kneeR.rotation.x = bend;
}
