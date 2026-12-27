import { dice } from '../../core/random';

export const LAST_FLOOR = 9999;

export type PlaceId = 'orcos' | 'oficina' | 'caracoles' | 'vacio';
export type QuirkId = 'techo' | 'gigantes' | 'diminutos' | 'flotan' | 'fiesta' | 'gemelos';

/** Rarezas que le pueden tocar a cualquier mundo. */
export const QUIRKS: Record<QuirkId, { title: string; text: string }> = {
  techo: { title: 'Boca abajo', text: 'Aquí el suelo está en el techo.' },
  gigantes: { title: 'Gigantes', text: 'Son enormes. No hagas movimientos bruscos.' },
  diminutos: { title: 'Diminutos', text: 'Son diminutos. Mira bien antes de pisar.' },
  flotan: { title: 'Sin gravedad', text: 'Alguien ha apagado la gravedad.' },
  fiesta: { title: 'Fiesta', text: 'Has llegado en plena fiesta.' },
  gemelos: { title: 'Todos iguales', text: 'Todos son la misma persona. Nadie lo menciona.' },
};
export const QUIRK_IDS = Object.keys(QUIRKS) as QuirkId[];

/** Colores y luz de un momento del día. */
export interface Mood {
  title: string;
  /** Cielo: arriba y en el horizonte, que es también el color de la niebla. */
  sky: readonly [top: string, horizon: string];
  haze: number;
  sun: { color: string; power: number; from: readonly [number, number, number] };
  ambient: { sky: string; ground: string; power: number };
  /** Fuerza de la luz propia del sitio: hoguera, lámparas o setas. */
  lamp: number;
  stars?: boolean;
}

export type Job =
  | 'cocina' | 'tambor' | 'abuela' | 'herreria' | 'cria' | 'guardia'
  | 'direccion' | 'contable' | 'centralita' | 'becario' | 'sellos'
  | 'panaderia' | 'faro' | 'cartero' | 'mudanza'
  | 'perdido';

export interface Person {
  id: string;
  name: string;
  job: Job;
  /** Lo que es, tras el nombre. */
  role: string;
  lines: readonly string[];
  /** De ella salen su piel, su tamaño y su ropa. */
  seed: number;
}

export interface Floor {
  number: number;
  place: PlaceId;
  /** Nombre propio del sitio. */
  title: string;
  mood: Mood;
  quirk: QuirkId | null;
  people: readonly Person[];
  seed: number;
}

interface PlaceInfo {
  title: string;
  /** Con qué empieza el nombre propio de cada planta. */
  prefix: string;
  names: readonly [starts: readonly string[], ends: readonly string[]];
  moods: readonly Mood[];
  /** El primero siempre está; los demás se reparten. */
  jobs: readonly Job[];
  crowd: number;
}

export const PLACES: Record<Exclude<PlaceId, 'vacio'>, PlaceInfo> = {
  orcos: {
    title: 'Aldea de orcos',
    prefix: 'Aldea',
    names: [['Grum', 'Zog', 'Urk', 'Mog', 'Brak', 'Dug', 'Snar', 'Throk'], ['na', 'zuk', 'da', 'bash', 'ruk', 'gha', 'mok', 'tha']],
    moods: [
      {
        title: 'al amanecer',
        sky: ['#6d8fc4', '#ffc79c'],
        haze: 0.02,
        sun: { color: '#ffc48a', power: 2.6, from: [-6, 6, 8] },
        ambient: { sky: '#b9c8ee', ground: '#8a6a52', power: 1.15 },
        lamp: 9,
      },
      {
        title: 'al atardecer',
        sky: ['#54416f', '#ff8f5c'],
        haze: 0.024,
        sun: { color: '#ff9a5c', power: 2.5, from: [6, 5, 8] },
        ambient: { sky: '#b08fbe', ground: '#6d4a44', power: 1.3 },
        lamp: 13,
      },
      {
        title: 'de noche',
        sky: ['#0b1230', '#2c3a68'],
        haze: 0.03,
        sun: { color: '#8fa9ff', power: 1, from: [-5, 8, 8] },
        ambient: { sky: '#6478b8', ground: '#3a3344', power: 1 },
        lamp: 26,
        stars: true,
      },
    ],
    jobs: ['cocina', 'tambor', 'abuela', 'herreria', 'cria', 'guardia'],
    crowd: 5,
  },
  oficina: {
    title: 'Oficina inundada',
    prefix: 'Gestoría',
    names: [['Bru', 'Glu', 'Olo', 'Plo', 'Mur', 'Sepi', 'Tin', 'Cala'], ['bub', 'pio', 'ma', 'lina', 'ton', 'ko', 'rel', 'nda']],
    moods: [
      {
        title: 'un lunes a primera hora',
        sky: ['#8fe3e6', '#2f9fb0'],
        haze: 0.045,
        sun: { color: '#d4fff4', power: 2.3, from: [3, 9, 3] },
        ambient: { sky: '#a5f0ee', ground: '#2c6b78', power: 1.2 },
        lamp: 9,
      },
      {
        title: 'en plenas horas extra',
        sky: ['#123a63', '#0d4a63'],
        haze: 0.062,
        sun: { color: '#7ab6ff', power: 1.1, from: [-3, 9, 3] },
        ambient: { sky: '#4d8fc0', ground: '#123448', power: 0.95 },
        lamp: 26,
      },
      {
        title: 'con marea roja',
        sky: ['#c9688a', '#7a3a68'],
        haze: 0.052,
        sun: { color: '#ffd0c0', power: 1.9, from: [2, 9, 4] },
        ambient: { sky: '#e29ab4', ground: '#4d2a55', power: 1.05 },
        lamp: 16,
      },
    ],
    jobs: ['direccion', 'contable', 'centralita', 'becario', 'sellos'],
    crowd: 4,
  },
  caracoles: {
    title: 'Barrio de los caracoles',
    prefix: 'Barrio',
    names: [['Baba', 'Lento', 'Espi', 'Musgo', 'Rizo', 'Cuerno', 'Lluvia', 'Hoja'], ['lina', 'mar', 'ral', 'bello', 'verde', 'luz', 'sol', 'nia']],
    moods: [
      {
        title: 'con luna llena',
        sky: ['#101638', '#3b3f86'],
        haze: 0.032,
        sun: { color: '#a9b8ff', power: 1.5, from: [-5, 9, 5] },
        ambient: { sky: '#7d86d8', ground: '#2c3a4d', power: 1 },
        lamp: 26,
        stars: true,
      },
      {
        title: 'tras la lluvia',
        sky: ['#7fb0c9', '#d9e6c9'],
        haze: 0.03,
        sun: { color: '#fff0c4', power: 2.3, from: [6, 8, 4] },
        ambient: { sky: '#cfe6ee', ground: '#5f7a55', power: 1.2 },
        lamp: 8,
      },
      {
        title: 'con aurora',
        sky: ['#0d2440', '#2d8a80'],
        haze: 0.03,
        sun: { color: '#93ffd8', power: 1.4, from: [4, 9, 4] },
        ambient: { sky: '#5cc0b4', ground: '#2a3252', power: 0.95 },
        lamp: 24,
        stars: true,
      },
    ],
    jobs: ['panaderia', 'faro', 'cartero', 'mudanza'],
    crowd: 4,
  },
};
const PLACE_IDS = Object.keys(PLACES) as (keyof typeof PLACES)[];

const JOBS: Record<Job, { role: string; lines: readonly string[] }> = {
  cocina: {
    role: 'al mando del caldero',
    lines: ['Sopa de piedra. La piedra es de confianza.', '¿Que qué lleva? Lleva dos días.', 'El secreto es removerla enfadado.'],
  },
  tambor: {
    role: 'a cargo de la música',
    lines: ['Solo me sé una canción, pero me la sé MUY fuerte.', 'Antes tocaba la flauta. Me la comí.', 'Pum. Pum. Ahora viene lo difícil: pum.'],
  },
  abuela: {
    role: 'la mayor de la aldea',
    lines: ['Le hago una bufanda al dragón. Voy por el tercer año.', 'Ven más cerca, que estás en los huesos.', 'En mis tiempos las hachas se afilaban a mordiscos.'],
  },
  herreria: {
    role: 'en la herrería',
    lines: ['Arreglo espadas, teteras y corazones. Las teteras me cuestan más.', 'Si no suena ¡clanc!, no está arreglado.', 'Esto era una armadura. Ahora es un paraguas.'],
  },
  cria: {
    role: 'de siete años',
    lines: ['¡De mayor quiero ser ascensorista!', '¡Se me ha caído un colmillo! Mira. MIRA.', '¿Tú eres un elfo? Tienes cara de elfo.'],
  },
  guardia: {
    role: 'de guardia',
    lines: ['Alto. ¿Contraseña? …Bueno, pasa, si yo tampoco me la sé.', 'Vigilo que nadie entre. O que nadie salga. Uno de los dos.', 'Llevo aquí de pie desde el martes.'],
  },
  direccion: {
    role: 'en dirección',
    lines: ['Tengo ocho brazos y ninguno está libre.', 'Esta reunión podría haber sido una burbuja.', 'Los números están bien. Los que están mojados son los papeles.'],
  },
  contable: {
    role: 'en contabilidad',
    lines: ['Cuento con los dedos, pero no tengo. Así vamos.', 'Ocho por ocho, sesenta y cuatro ventosas. Me falta una.', 'Tecleo a cuatro manos. Con las otras cuatro, café.'],
  },
  centralita: {
    role: 'en la centralita',
    lines: ['Un momento, le paso con otro de mis brazos.', 'No, señora, la superficie es otra ventanilla.', 'Glub. Perdón, no era a usted.'],
  },
  becario: {
    role: 'en prácticas',
    lines: ['Llevo tres mareas aquí y sigo en prácticas.', 'He archivado un pez. Creo que era el jefe.', '¿Sabes dónde se seca uno por aquí?'],
  },
  sellos: {
    role: 'en ventanilla',
    lines: ['Le falta el formulario azul. Todo es azul, sí.', 'Sello, sello, sello. Hoy estoy de tinta hasta arriba.', 'Vuelva usted con la marea.'],
  },
  panaderia: {
    role: 'con la panadería a cuestas',
    lines: ['Reparto a domicilio. Yo soy el domicilio.', 'Pan recién hecho. Lo metí el jueves.', 'La cola avanza deprisa, para lo que es esto.'],
  },
  faro: {
    role: 'con un faro encima',
    lines: ['Guío a los barcos. De momento, ninguno ha llegado hasta aquí.', 'Subir las escaleras me lleva toda la tarde.', 'Desde arriba se ve mi propia espalda.'],
  },
  cartero: {
    role: 'en el reparto del correo',
    lines: ['Carta urgente. Es de 1987.', 'Mañana llego a la seta de enfrente.', 'Ni la lluvia ni… no, la lluvia me encanta.'],
  },
  mudanza: {
    role: 'siempre de mudanza',
    lines: ['Me mudo todos los días sin salir de casa.', 'Tiene salón, cocina y vistas a donde yo vaya.', 'He reformado el ático. Ahora me pesa la cabeza.'],
  },
  perdido: {
    role: 'buscando su planta',
    lines: ['Error 404. Yo también iba a otro sitio.', 'Aquí no han puesto nada todavía. Se está tranquilo.', 'Si encuentras el mundo que falta, avisa.'],
  },
};

const VOID: Mood = {
  title: 'sin hora',
  sky: ['#f4f1ea', '#fffdf8'],
  haze: 0.02,
  sun: { color: '#fff6e8', power: 2, from: [4, 9, 5] },
  ambient: { sky: '#ffffff', ground: '#d9d2c8', power: 1.5 },
  lamp: 0,
};

const person = (job: Job, name: string, seed: number): Person => ({ id: job, name, job, seed, ...JOBS[job] });

/** Todo lo que hay en una planta sale de su número: el mismo da siempre el mismo mundo. */
export function floorAt(number: number): Floor {
  const seed = Math.imul(number + 11, 2654435) >>> 0;
  if (number === 404) {
    return { number, place: 'vacio', title: 'Planta no encontrada', mood: VOID, quirk: null, people: [person('perdido', 'Pulpo desconocido', seed)], seed };
  }
  const roll = dice(seed);
  const place = roll.pick(PLACE_IDS);
  const { prefix, names, moods, jobs, crowd } = PLACES[place];
  const mood = roll.pick(moods);
  const quirk = roll.next() < 0.4 ? roll.pick(QUIRK_IDS) : null;
  const used = new Set<string>();
  const newName = () => {
    let name;
    do name = roll.pick(names[0]) + roll.pick(names[1]);
    while (used.has(name));
    used.add(name);
    return name;
  };
  const title = `${prefix} ${newName()}`;
  const twin = quirk === 'gemelos' ? { name: newName(), seed: Math.floor(roll.next() * 1e9) } : null;
  const people = [jobs[0]!, ...roll.shuffle(jobs.slice(1))].slice(0, crowd).map((job) => {
    const own = { name: newName(), seed: Math.floor(roll.next() * 1e9) };
    return person(job, (twin ?? own).name, (twin ?? own).seed);
  });
  return { number, place, title, mood, quirk, people, seed };
}

/** Lee la planta de la dirección; `null` si no es un número de planta. */
export function parseFloor(text: string | undefined): number | null {
  if (!text || !/^\d{1,4}$/.test(text)) return null;
  return Number(text);
}

/** Una planta al azar que no se parezca a la actual. */
export function randomFloor(current: number | null, random: () => number = Math.random): number {
  const here = current === null ? null : floorAt(current).place;
  for (let tries = 0; tries < 50; tries++) {
    const number = Math.floor(random() * (LAST_FLOOR + 1));
    if (floorAt(number).place !== here) return number;
  }
  return current === 0 ? 1 : 0;
}

export const placeTitle = (place: PlaceId) => (place === 'vacio' ? 'Planta no encontrada' : PLACES[place].title);
