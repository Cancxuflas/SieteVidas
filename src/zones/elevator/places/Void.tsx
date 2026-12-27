import { Color, EdgesGeometry, BoxGeometry, ConeGeometry } from 'three';
import type { Model } from '../../../core/Model';
import { Sign, Solid } from '../../../core/Solid';
import { useDisposable } from '../../../core/useDisposable';
import { Octopus } from '../../../creatures/Octopus';
import type { Floor } from '../floors';
import { Inhabitant } from '../Inhabitant';
import { Ground, terrain } from '../scenery';
import { officePose } from './FloodedOffice';

const WHITE = new Color('#f1ede4');
const LINE = new Color('#e2dccf');
/** Un plano en blanco con la cuadrícula de lo que aún no se ha construido. */
const paper = () => terrain(60, 60, () => 0, (x, z, out) => void out.copy((Math.floor(x) + Math.floor(z)) % 2 ? LINE : WHITE), true);

const things = (m: Model) => {
  // Maleta, conos y una escalera que no lleva a ningún sitio.
  m.box([0.95, 0.42, 0.62], [0, 0, -5], '#a8623f', undefined, 0.07);
  for (const x of [-0.3, 0.3]) m.box([0.07, 0.44, 0.64], [x, 0, -5], '#6b3d28');
  for (const [x, z] of [[-1.9, -3.9], [1.8, -4.2], [2.6, -6.4], [-2.9, -6.6]] as const) {
    m.box([0.42, 0.05, 0.42], [x, 0, z], '#e8743a');
    m.cone(0.16, 0.56, [x, 0.04, z], '#e8743a', 20);
    m.cylinder(0.105, 0.11, [x, 0.22, z], '#ffffff', 0.074, 20);
  }
  for (const x of [-3.8, -3.2]) m.box([0.07, 3.6, 0.07], [x, 0, -8], '#d8a94a', [-0.22, 0, 0]);
  for (let i = 0; i < 9; i++) m.box([0.6, 0.06, 0.06], [-3.5, 0.3 + i * 0.37, -8.06 - i * 0.083], '#d8a94a');
};

function Outline({ at, make }: { at: readonly [number, number, number]; make: () => BoxGeometry | ConeGeometry }) {
  const edges = useDisposable(() => {
    const solid = make();
    const lines = new EdgesGeometry(solid);
    solid.dispose();
    return lines;
  }, []);
  return (
    <lineSegments geometry={edges} position={[...at]}>
      <lineBasicMaterial color="#8f9fc9" />
    </lineSegments>
  );
}

export default function Void({ floor }: { floor: Floor }) {
  const [person] = floor.people;
  return (
    <>
      <Ground make={paper} />
      <Solid paint={things} />
      <Sign text="404" color="#e0563a" size={[6.4, 2.6]} position={[0, 3.1, -9.5]} />
      <Outline at={[4.6, 1.2, -8.6]} make={() => new BoxGeometry(2.4, 2.4, 2.4)} />
      <Outline at={[4.6, 3.1, -8.6]} make={() => new ConeGeometry(2, 1.4, 4, 1).rotateY(Math.PI / 4)} />
      <Outline at={[-5.8, 0.9, -7.2]} make={() => new BoxGeometry(1.6, 1.8, 1.6)} />
      <Inhabitant person={person!} quirk={null} at={[0, -5]} tall={1.75}>
        <group position-y={0.46}>
          <Octopus seed={person!.seed} pose={officePose('perdido')} sleepy={-0.6} />
        </group>
      </Inhabitant>
    </>
  );
}
