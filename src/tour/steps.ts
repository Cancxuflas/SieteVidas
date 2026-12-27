import type { Path } from '../core/navigation';

/** Encuadre propio de la visita; cada zona sabe colocar la cámara en los suyos. */
export type View = 'plaza' | 'maquinas' | 'mesas' | 'derek';

export interface Step {
  title: string;
  text: string;
  /** Dirección en la que ocurre: la visita enseña los sitios de verdad, no una copia. */
  path: Path;
  view?: View;
  /** Lo que dura una vez allí. La última parada no tiene: espera a que se decida qué hacer. */
  seconds?: number;
}

/** Para cambiar la visita basta con tocar esta lista. */
export const STEPS: readonly Step[] = [
  {
    title: 'Bienvenido a Siete Vidas',
    text: 'Un centro comercial en 3D que funciona en el navegador. Los edificios, el agua y la gente están hechos con código, sin modelos ni imágenes descargados.',
    path: [],
    view: 'plaza',
    seconds: 8,
  },
  {
    title: 'Extra Life, la sala recreativa',
    text: 'Ocho juegos propios. Lo que ves en las pantallas no son vídeos: cada máquina está jugando sola de verdad.',
    path: ['extra-life'],
    view: 'maquinas',
    seconds: 8,
  },
  {
    title: 'Física hecha desde cero',
    text: 'El pinball y la máquina de gancho calculan cada choque. Los peluches son blandos, y los que ganas acaban en mi habitación.',
    path: ['extra-life'],
    view: 'mesas',
    seconds: 8,
  },
  {
    title: 'Ascensor infinito',
    text: 'Diez mil plantas, y cada número es un mundo con sus habitantes. En la 2 viven orcos con mucho carácter.',
    path: ['ascensor', '2'],
    // Cuenta también lo que tarda en subir y abrir las puertas.
    seconds: 12,
  },
  {
    title: 'Juzgado de cosas absurdas',
    text: 'Una tostadora denuncia al pan. Tú escuchas a los testigos, miras las pruebas y dictas sentencia. Hay seis casos.',
    path: ['juzgado', 'tostadora'],
    seconds: 11,
  },
  {
    title: 'Cafetería de lo imposible',
    text: 'Una nube quiere quitarse peso. Se mezclan ingredientes raros, se dibuja en la espuma, que es un líquido simulado, y se ve qué le pasa.',
    path: ['cafeteria', 'nube'],
    seconds: 11,
  },
  {
    title: 'Mi habitación, con Derek',
    text: 'Derek decide solo si pasea, salta o duerme. Puedes acariciarlo, y con el ordenador de la mesa se trabaja de verdad.',
    path: ['habitacion'],
    view: 'derek',
    seconds: 8,
  },
  {
    title: 'Mis proyectos',
    text: 'En el ordenador está mi trabajo: qué hace cada proyecto, con qué está hecho y su actividad en GitHub.',
    path: ['habitacion', 'ordenador', 'proyectos'],
    seconds: 9,
  },
  {
    title: '¿Hablamos?',
    text: 'Aquí tienes cómo encontrarme. Gracias por la visita: ahora puedes explorar a tu aire.',
    path: ['habitacion', 'ordenador', 'contacto'],
  },
];
