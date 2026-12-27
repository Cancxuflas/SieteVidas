import { type PointerEvent, useEffect, useRef } from 'react';
import { cup, foam, keepStroke, mixColor, moveFoam, paintFoam, settlePours, startStroke } from './cup';
import { DOTS } from './foam';
import { useCafe } from './store';

/** La espuma sin 3D: la misma simulación, vista desde arriba en un lienzo. */
export function FoamPad() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const image = ctx.createImageData(DOTS, DOTS);
    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      settlePours();
      moveFoam((now - last) / 1000);
      last = now;
      paintFoam(image.data, mixColor(cup.inside), false);
      ctx.putImageData(image, 0, 0);
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const at = (event: PointerEvent) => {
    const { left, top, width, height } = canvas.current!.getBoundingClientRect();
    return [(event.clientX - left) / width, (event.clientY - top) / height] as const;
  };
  return (
    <canvas
      ref={canvas}
      className="foam"
      width={DOTS}
      height={DOTS}
      role="img"
      aria-label={foam.touched ? 'Taza con dibujo, vista desde arriba' : 'Taza vista desde arriba'}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        startStroke(useCafe.getState().tool, ...at(event));
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && keepStroke(useCafe.getState().tool, ...at(event))}
    />
  );
}
