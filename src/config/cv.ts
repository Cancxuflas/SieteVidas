import { PROJECTS } from './projects';
import { SITE } from './site';

interface Entry {
  title: string;
  /** Fechas o contexto, a la derecha. */
  when?: string;
  text: string;
}

const devown = PROJECTS.find(({ repo }) => repo === 'devown')!;

/** Currículum público: aquí solo va lo que cualquiera puede ver, así que el teléfono se queda fuera. */
export const CV: {
  name: string;
  role: string;
  place: string;
  about: readonly string[];
  projects: readonly (Entry & { stack: readonly string[]; points: readonly string[] })[];
  experience: readonly Entry[];
  studies: readonly Entry[];
  lists: readonly { title: string; items: readonly string[] }[];
} = {
  name: 'Carlos Jiménez Lucas',
  role: 'Desarrollador web y multiplataforma',
  place: 'Valencia',
  about: [
    'Me dedico al desarrollo de aplicaciones web y multiplataforma. Combino creatividad, dominio técnico y un enfoque centrado en las personas para dar soluciones de calidad.',
    'Tengo experiencia en aplicaciones adaptables a cualquier pantalla, bases de datos y mejora de interfaces, y uso la IA como una herramienta más de mi trabajo.',
  ],
  projects: [
    {
      title: SITE.name,
      text: 'Centro comercial en 3D que se recorre en el navegador, con cinco zonas y ocho juegos propios. Se visita en cancxuflas.github.io/SieteVidas.',
      points: [
        'Modelos, texturas, sonidos y física hechos por código, sin motores de juego ni modelos o sonidos de terceros.',
        'Funciona con teclado, pantalla táctil y lector de pantalla, y también sin 3D.',
        'Pruebas de la lógica y del navegador, y publicación automática con GitHub Actions.',
      ],
      stack: ['TypeScript', 'React', 'Three.js', 'Vite', 'Vitest', 'Playwright'],
    },
    {
      title: devown.title,
      text: 'Plataforma web y Android para que los profesionales encuentren con quién trabajar, con chat en tiempo real, acuerdos y espacio compartido.',
      points: devown.highlights ?? [],
      stack: devown.stack ?? [],
    },
  ],
  experience: [{ title: 'Prácticas de desarrollo web · Lourdes Iniesta', text: 'Programé su página web actual.' }],
  studies: [
    { title: 'Grado Superior en Desarrollo de Aplicaciones Multiplataforma', when: '2026-2027', text: 'Digitech - Progresa Formación' },
    { title: 'Grado Superior en Desarrollo de Aplicaciones Web', when: '2024-2026', text: 'Digitech - Progresa Formación' },
  ],
  lists: [
    { title: 'Lenguajes', items: ['TypeScript', 'JavaScript', 'Java', 'Python', 'PHP', 'SQL', 'HTML', 'CSS'] },
    { title: 'Tecnologías', items: ['Angular', 'Angular Material', 'Express', 'Sass', 'Bootstrap', 'XAMPP', 'GitHub', 'Figma', 'Android Studio', 'IntelliJ IDEA', 'WebStorm', 'Visual Studio Code'] },
    {
      title: 'Habilidades',
      items: ['Resolución de problemas', 'Pruebas y depuración', 'Optimización de rendimiento', 'Seguridad web', 'Diseño de interfaces', 'Control de versiones', 'Gestión de proyectos', 'Scrum y Kanban', 'Planificación', 'Trabajo en equipo', 'Comunicación', 'Aprendizaje continuo'],
    },
    { title: 'Idiomas', items: ['Valenciano, nativo', 'Castellano, nativo'] },
    { title: 'Disponibilidad', items: ['Horario completo'] },
  ],
};
