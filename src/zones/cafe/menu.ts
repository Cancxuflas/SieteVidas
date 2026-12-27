import type { Figure, Mood } from '../../creatures/cast/types';

/** Lo que le pasa a quien se bebe algo. */
export type EffectId = 'flota' | 'rie' | 'duerme' | 'bota' | 'mece' | 'brilla' | 'humea' | 'enfria' | 'confeti' | 'encoge' | 'crece' | 'canta';

export interface Base {
  id: 'cafe' | 'te' | 'cacao' | 'leche';
  name: string;
  note: string;
  color: string;
}
export const BASES: readonly Base[] = [
  { id: 'cafe', name: 'Café', note: 'Negro y serio.', color: '#4a2817' },
  { id: 'te', name: 'Té', note: 'Tranquilo. Da conversación.', color: '#b4682a' },
  { id: 'cacao', name: 'Cacao', note: 'Un abrazo con asa.', color: '#7a4228' },
  { id: 'leche', name: 'Leche', note: 'Tibia, suave y sin café.', color: '#f3e6cf' },
];
export type BaseId = Base['id'];

export type ExtraId = 'niebla' | 'risa' | 'siesta' | 'chispa' | 'miel' | 'luna' | 'pimienta' | 'menta' | 'confeti' | 'recuerdo' | 'valor' | 'melodia';
export interface Extra {
  id: ExtraId;
  name: string;
  note: string;
  color: string;
  effect: EffectId;
}
export const EXTRAS: readonly Extra[] = [
  { id: 'niebla', name: 'Niebla', note: 'Quita peso de encima.', color: '#cfdde8', effect: 'flota' },
  { id: 'risa', name: 'Risa floja', note: 'Se contagia.', color: '#ffc93a', effect: 'rie' },
  { id: 'siesta', name: 'Siesta', note: 'Apaga a cualquiera.', color: '#8fa4e0', effect: 'duerme' },
  { id: 'chispa', name: 'Chispa', note: 'Despierta a las farolas.', color: '#ffe14a', effect: 'bota' },
  { id: 'miel', name: 'Miel de domingo', note: 'Dulce y sin prisa.', color: '#eb9a24', effect: 'mece' },
  { id: 'luna', name: 'Rayo de luna', note: 'Brilla bajito.', color: '#f4efc4', effect: 'brilla' },
  { id: 'pimienta', name: 'Pimienta de dragón', note: 'Calienta por dentro.', color: '#e0452e', effect: 'humea' },
  { id: 'menta', name: 'Menta polar', note: 'Fresca como abrir la nevera.', color: '#7fdcc4', effect: 'enfria' },
  { id: 'confeti', name: 'Cumpleaños', note: 'Lo convierte todo en fiesta.', color: '#f07ab0', effect: 'confeti' },
  { id: 'recuerdo', name: 'Recuerdo', note: 'Huele a casa.', color: '#b98ad0', effect: 'encoge' },
  { id: 'valor', name: 'Valor en polvo', note: 'Hace grande a quien lo toma.', color: '#f0803a', effect: 'crece' },
  { id: 'melodia', name: 'Melodía', note: 'Un estribillo que no se va.', color: '#5fa8e8', effect: 'canta' },
];
/** Cuántos ingredientes caben después de la base. */
export const ROOM = 3;

export const EFFECTS: Record<EffectId, string> = {
  flota: 'Flotar',
  rie: 'Reír sin parar',
  duerme: 'Quedarse frito',
  bota: 'Dar botes',
  mece: 'Mecerse',
  brilla: 'Brillar',
  humea: 'Echar humo',
  enfria: 'Nevar un poco',
  confeti: 'Fiesta',
  encoge: 'Volverse pequeño',
  crece: 'Crecer',
  canta: 'Cantar',
};
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[];

export type Grade = 'perfecta' | 'rica' | 'rara' | 'fatal';

export interface Customer {
  /** Aparece en la dirección y se guarda: no debe cambiar una vez publicado. */
  id: string;
  who: Figure;
  name: string;
  /** Resumen en la lista. */
  about: string;
  /** Lo que pide, en frases. En ellas están todas las pistas. */
  order: readonly { text: string; mood?: Mood }[];
  base: BaseId;
  wants: readonly [ExtraId, ExtraId];
  hates: ExtraId;
  replies: Record<Grade, string>;
}

export const CUSTOMERS: readonly Customer[] = [
  {
    id: 'lunes',
    who: 'lunes',
    name: 'El lunes',
    about: 'Quiere caer bien',
    order: [
      { text: 'Nadie se alegra de verme. Nunca. Entro por la puerta y se oye un suspiro.', mood: 'pena' },
      { text: 'Quiero contagiar alegría y que, por una vez, esto parezca una fiesta.', mood: 'normal' },
      { text: 'Con café, que soy lunes. Y nada que me apague: ya me llaman pesado.', mood: 'nervios' },
    ],
    base: 'cafe',
    wants: ['risa', 'confeti'],
    hates: 'siesta',
    replies: {
      perfecta: '¡Me han sonreído! ¡Un señor me ha sonreído! ¿Así se siente un viernes?',
      rica: 'Está rico. Me noto casi martes.',
      rara: 'Sabe a reunión de las ocho. O sea, a mí.',
      fatal: 'Se me… cierran las… hojas. Ahora sí que no me quiere nadie.',
    },
  },
  {
    id: 'despertador',
    who: 'despertador',
    name: 'El despertador',
    about: 'No duerme desde 1987',
    order: [
      { text: 'Llevo desde 1987 sin dormir. Me toca despertar a los demás y a mí nadie me apaga.', mood: 'pena' },
      { text: 'Ponme algo tibio y suave, sin café. Que huela a casa y me deje frito.', mood: 'normal' },
      { text: '¡Y nada que despierte! Eso ya lo hago yo. ¡Muy fuerte! ¿Ves?', mood: 'enfado' },
    ],
    base: 'leche',
    wants: ['siesta', 'recuerdo'],
    hates: 'chispa',
    replies: {
      perfecta: 'Cinco minutitos… zzz… por fin me toca decirlo a mí.',
      rica: 'Mmm. He bostezado. Es la primera vez y ha sonado a campana.',
      rara: 'Está bueno, pero sigo oyendo el tictac. Ah, no. Que soy yo.',
      fatal: '¡RIIIING! ¡Son las siete! ¡En algún sitio son las siete!',
    },
  },
  {
    id: 'muneco',
    who: 'muneco',
    name: 'El muñeco de nieve',
    about: 'Tiene frío y tiene miedo al calor',
    order: [
      { text: 'Soy de nieve y tengo frío. Sí, ya sé cómo suena.', mood: 'nervios' },
      { text: 'Quiero algo que me caliente por dentro, pero que por fuera me deje bien fresco.', mood: 'normal' },
      { text: 'Que sea como un abrazo. Y sin cosas de casa, que me pongo tierno y me encojo.', mood: 'pena' },
    ],
    base: 'cacao',
    wants: ['pimienta', 'menta'],
    hates: 'recuerdo',
    replies: {
      perfecta: '¡Calentito por dentro y tieso por fuera! Soy un helado frito. ¡Soy feliz!',
      rica: 'Uy, qué bien. Solo se me ha derretido una ceja.',
      rara: 'Está bien, pero me gotea algo. Creo que es el tobillo.',
      fatal: 'Huele a mi primer jardín… mira, ya he perdido dos tallas.',
    },
  },
  {
    id: 'fantasma',
    who: 'fantasma',
    name: 'El fantasma',
    about: 'Demasiado tímido para dar miedo',
    order: [
      { text: 'Hola. Perdón. Bu. Perdón.', mood: 'nervios' },
      { text: 'Nadie me ve. Querría brillar un poquito y atreverme a decir «bu» en voz alta.', mood: 'pena' },
      { text: 'Algo tranquilo, que dé conversación. Y que no me quite peso: ya atravieso las sillas.', mood: 'normal' },
    ],
    base: 'te',
    wants: ['luna', 'valor'],
    hates: 'niebla',
    replies: {
      perfecta: '¡¡BU!! ¿Has visto? ¡Te has asustado! ¡Muchísimas gracias!',
      rica: 'Bu. Oye, ese ha salido bastante bien.',
      rara: 'Está muy rico, de verdad. Perdón. Bu. Perdón.',
      fatal: '¡Que me voy! ¡Que me voy para arriba! ¡Cerrad la ventana!',
    },
  },
  {
    id: 'oveja',
    who: 'oveja',
    name: 'La oveja 47',
    about: 'Le toca saltar esta noche',
    order: [
      { text: 'Hoy me toca, seguro. Esta noche cuentan hasta la cuarenta y siete.', mood: 'nervios' },
      { text: 'Un café, por favor. Tengo que estar despierta y atreverme con la valla.', mood: 'normal' },
      { text: 'Si me duermo yo antes que ellos, ¿quién los duerme? Pues eso.', mood: 'enfado' },
    ],
    base: 'cafe',
    wants: ['chispa', 'valor'],
    hates: 'siesta',
    replies: {
      perfecta: '¡La salto! ¡La salto con los ojos cerrados! Bueno, abiertos. ¡Abiertísimos!',
      rica: 'Me veo capaz de saltar una valla. Bajita. Un bordillo.',
      rara: 'No está mal. ¿Tenéis hierba para acompañar?',
      fatal: 'Una oveja… dos ove… zzz…',
    },
  },
  {
    id: 'nube',
    who: 'nube',
    name: 'La nube',
    about: 'Está muy cargada',
    order: [
      { text: 'Vengo cargadísima. Llevo encima el agua de tres provincias.', mood: 'pena' },
      { text: 'Necesito quitarme peso y tener algo bonito en la cabeza. Un estribillo o algo así.', mood: 'normal' },
      { text: 'Tibio y suave. Nada que caliente, que entonces trueno.', mood: 'nervios' },
    ],
    base: 'leche',
    wants: ['niebla', 'melodia'],
    hates: 'pimienta',
    replies: {
      perfecta: 'La, la, laaa… Me noto como de algodón. Bueno, más.',
      rica: 'Ay, qué alivio. Creo que hoy lo dejo en llovizna.',
      rara: 'Gracias. Sigo gris, pero un gris elegante.',
      fatal: '¡BRRROUM! Perdón. ¡BRRROUM! Que alguien recoja la ropa.',
    },
  },
  {
    id: 'tostadora',
    who: 'tostadora',
    name: 'La tostadora',
    about: 'Todo le sale con prisas',
    order: [
      { text: 'Dos minutos. Todo en mi vida dura dos minutos y luego salta.', mood: 'enfado' },
      { text: 'Hoy quiero un desayuno de los largos: dulce, sin prisa y que huela a casa.', mood: 'normal' },
      { text: 'Como un abrazo. Y ni una chispa, por favor, que ya tengo bastante con el enchufe.', mood: 'nervios' },
    ],
    base: 'cacao',
    wants: ['miel', 'recuerdo'],
    hates: 'chispa',
    replies: {
      perfecta: 'Llevo aquí tres minutos. ¡TRES! Es el desayuno más largo de mi vida.',
      rica: 'Qué dulce. Por un momento no he pensado en el pan.',
      rara: 'Está bien, pero me lo he bebido en dos minutos. Lo de siempre.',
      fatal: '¡CLAC! ¿Quién ha saltado? ¿He sido yo? ¡CLAC!',
    },
  },
  {
    id: 'luna',
    who: 'luna',
    name: 'La luna',
    about: 'Es su noche libre',
    order: [
      { text: 'Es mi noche libre. La primera en cuatro mil quinientos millones de años.', mood: 'alegria' },
      { text: 'Quiero algo fresco, y que me entren ganas de cantar. Pero tranquilo, que dé conversación.', mood: 'normal' },
      { text: 'Y nada que brille. No me voy a traer el trabajo a la cafetería.', mood: 'enfado' },
    ],
    base: 'te',
    wants: ['menta', 'melodia'],
    hates: 'luna',
    replies: {
      perfecta: '¡Esa me la sé! Dile a la marea que hoy se apañe sola.',
      rica: 'Muy rico. Me quedo un cuarto más. Un cuarto creciente.',
      rara: 'No está mal, aunque me lo esperaba más redondo.',
      fatal: '¿Es de día? ¿Soy yo? ¡Que soy yo otra vez! ¡Con lo que me ha costado apagarme!',
    },
  },
];

/** No quiere beber nada: busca a alguien que programe y se le enseña el currículum. */
export const RECRUITER = {
  id: 'lupa',
  who: 'lupa' as Figure,
  name: 'La lupa',
  about: 'Busca a alguien que programe',
  order: [
    { text: 'Café no, gracias. Estoy de servicio. Busco a alguien que programe.', mood: 'normal' as Mood },
    { text: 'Me han dicho que quien hizo este sitio está por aquí. ¿Me enseñas su carta?', mood: 'alegria' as Mood },
  ],
} as const;

export const findCustomer = (id: string | undefined) => CUSTOMERS.find((one) => one.id === id) ?? null;
export const baseOf = (id: BaseId) => BASES.find((one) => one.id === id)!;
export const extraOf = (id: ExtraId) => EXTRAS.find((one) => one.id === id)!;
export const isGuest = (id: string) => id === RECRUITER.id || findCustomer(id) !== null;
