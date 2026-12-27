import { Html } from '@react-three/drei';

/** Bocadillo sobre quien habla. La interfaz dice lo mismo a los lectores de pantalla. */
export function Bubble({ name, text, tall }: { name: string; text: string; tall: number }) {
  return (
    <Html position={[0, tall, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div className="tag says trial" aria-hidden="true">
        <strong>{name}</strong>
        {text}
      </div>
    </Html>
  );
}
