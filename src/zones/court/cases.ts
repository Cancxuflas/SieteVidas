export type Mood = 'normal' | 'enfado' | 'pena' | 'nervios' | 'alegria' | 'sorpresa';

/** Quién es quién. El secretario es de la casa; los demás, de su caso. */
export const CAST = {
  secretario: { name: 'El secretario', color: '#4a8fb8' },
  tostadora: { name: 'La tostadora', color: '#d8605a' },
  pan: { name: 'El pan', color: '#c98a45' },
  mantequilla: { name: 'La mantequilla', color: '#d9a92e' },
  cafetera: { name: 'La cafetera', color: '#6f7f92' },
  calcetin: { name: 'El calcetín izquierdo', color: '#d9583f' },
  lavadora: { name: 'La lavadora', color: '#4a8fc0' },
  pinza: { name: 'La pinza', color: '#b98a4a' },
  detergente: { name: 'El detergente', color: '#8a5fc0' },
  despertador: { name: 'El despertador', color: '#d04a3f' },
  almohada: { name: 'La almohada', color: '#7a9fd0' },
  oveja: { name: 'La oveja 47', color: '#8a8478' },
  taza: { name: 'La taza', color: '#3f9a8a' },
  muneco: { name: 'El muñeco de nieve', color: '#5f9fc4' },
  sol: { name: 'El sol', color: '#e8a020' },
  zanahoria: { name: 'La zanahoria', color: '#e07a28' },
  nube: { name: 'La nube', color: '#7f95b8' },
  paraguas: { name: 'El paraguas', color: '#b8435a' },
  charco: { name: 'El charco', color: '#3f8fc4' },
  bota: { name: 'La bota', color: '#5f9a3f' },
  luna: { name: 'La luna', color: '#8f8ab0' },
  queso: { name: 'El queso', color: '#dca22e' },
  raton: { name: 'El ratón', color: '#8f7f78' },
  telescopio: { name: 'El telescopio', color: '#a8743a' },
} as const;
export type Who = keyof typeof CAST;

export interface Line {
  who: Who;
  text: string;
  mood?: Mood;
}

export interface Topic {
  id: string;
  ask: string;
  answer: readonly Line[];
  /** Prueba que hay que haber examinado para poder preguntarlo. */
  needs?: string;
  /** Con esta respuesta sale la verdad del caso. */
  truth?: boolean;
}

export type ItemLook =
  | 'migas' | 'manual' | 'foto-pan' | 'filtro' | 'postal' | 'foto-cajon' | 'pila' | 'baba' | 'excusas'
  | 'billete' | 'crema' | 'frasco' | 'calendario' | 'varilla' | 'parte' | 'molde' | 'roca' | 'patente';

export interface Item {
  id: ItemLook;
  title: string;
  text: string;
}

export interface Verdict {
  id: string;
  title: string;
  /** Lo que pasa después. */
  after: readonly Line[];
  headline: string;
  /** La justa solo se puede dictar conociendo la verdad; las injustas dejan a alguien fatal. */
  grade: 'justa' | 'curiosa' | 'injusta';
}

export interface Case {
  /** Aparece en la dirección y se guarda: no debe cambiar una vez publicado. */
  id: string;
  title: string;
  charge: string;
  /** Denunciante, acusado y dos testigos. */
  people: readonly [Who, Who, Who, Who];
  opening: readonly Line[];
  topics: Partial<Record<Who, readonly Topic[]>>;
  items: readonly [Item, Item, Item];
  verdicts: readonly Verdict[];
}

const say = (who: Who, text: string, mood: Mood = 'normal'): Line => ({ who, text, mood });

export const CASES: readonly Case[] = [
  {
    id: 'tostadora',
    title: 'La tostadora contra el pan',
    charge: 'Fuga reiterada, todas las mañanas a las 7:40.',
    people: ['tostadora', 'pan', 'mantequilla', 'cafetera'],
    opening: [
      say('secretario', 'Caso número uno. La tostadora denuncia al pan por abandono de puesto.'),
      say('tostadora', 'Lo recibo con todo mi cariño, lo caliento dos minutos… ¡y salta! Cada mañana. ¡Sin despedirse!', 'enfado'),
      say('pan', 'Yo no salto, señoría. A mí me pasa. Un momento estoy calentito y al siguiente estoy en el suelo de la cocina.', 'pena'),
    ],
    topics: {
      tostadora: [
        { id: 'desde', ask: '¿Desde cuándo ocurre?', answer: [say('tostadora', 'Desde siempre. He visto marcharse a mil cuatrocientas rebanadas. Ninguna ha llamado.', 'pena')] },
        { id: 'clac', ask: '¿Qué siente cuando salta?', answer: [say('tostadora', 'Un «clac» por dentro, justo antes. Como un presentimiento.', 'nervios')] },
        {
          id: 'muelle',
          ask: 'Lea la página 3 de su manual',
          needs: 'manual',
          truth: true,
          answer: [
            say('tostadora', '«Al terminar, el muelle expulsará el pan». ¿Un muelle? ¿Qué muelle?', 'nervios'),
            say('tostadora', '¿El «clac» soy YO? ¿Los he estado echando yo a todos?', 'sorpresa'),
            say('pan', '¿Entonces no te caía mal?', 'sorpresa'),
          ],
        },
      ],
      pan: [
        { id: 'huye', ask: '¿Por qué huye?', answer: [say('pan', '¡Que no huyo! Si yo estaba a gusto. Era la única que me daba calor.', 'pena')] },
        { id: 'ultimo', ask: '¿Qué recuerda del último salto?', answer: [say('pan', 'Una luz naranja, un «clac» y el techo. Siempre el techo. Me sé todas sus grietas.', 'nervios')] },
      ],
      mantequilla: [
        { id: 'vio', ask: '¿Vio usted el salto?', answer: [say('mantequilla', 'Lo veo todos los días y me quedo helada. Bueno, helada ya venía.')] },
        { id: 'pan', ask: '¿Qué relación tiene con el pan?', answer: [say('mantequilla', 'Estamos muy unidos. Sobre todo cuando cae. Siempre cae de mi lado.', 'alegria')] },
      ],
      cafetera: [
        { id: 'oyo', ask: '¿Oyó algo raro?', answer: [say('cafetera', 'Un «clac». Primero el «clac» y luego el salto, nunca al revés. Y yo a esa hora estoy MUY despierta.', 'sorpresa')] },
        { id: 'caracter', ask: '¿Cómo es trabajar con la tostadora?', answer: [say('cafetera', 'Se calienta enseguida. Yo también, pero yo pito y se me pasa.')] },
      ],
    },
    items: [
      { id: 'migas', title: 'Bolsa de migas', text: 'Cayeron formando un arco perfecto. Nadie salta así por voluntad propia: esto parece un lanzamiento.' },
      { id: 'manual', title: 'Manual de instrucciones', text: 'Página 3: «Al terminar, el muelle expulsará el pan». El libro sigue en su plástico. La tostadora no lo ha leído nunca.' },
      { id: 'foto-pan', title: 'Foto de las 7:40', text: 'El pan, en pleno vuelo y con cara de susto. Detrás se ve la palanca de la tostadora, que acaba de subir.' },
    ],
    verdicts: [
      {
        id: 'pan',
        title: 'El pan es culpable: que no vuelva a salir',
        grade: 'injusta',
        headline: 'Detenido un pan. Huele a quemado',
        after: [say('tostadora', '¡Por fin juntos! Para siempre.', 'alegria'), say('pan', '¿Alguien más nota que hace calor?', 'nervios'), say('secretario', 'Cuatro minutos después se avisó a los bomberos.')],
      },
      {
        id: 'tostadora',
        title: 'La tostadora es culpable: un mes desenchufada',
        grade: 'curiosa',
        headline: 'Un mes entero desayunando cereales',
        after: [say('tostadora', '¿Un mes? ¿Y qué hago yo por las mañanas?', 'pena'), say('secretario', 'Se ha apuntado a cerámica. Dicen que tiene muy buen horno.')],
      },
      {
        id: 'cojin',
        title: 'Nadie huye, es el muelle: que pongan un cojín',
        grade: 'justa',
        headline: 'El pan aterriza en blando por primera vez',
        after: [say('pan', '¿Nunca me echaste?', 'sorpresa'), say('tostadora', 'Nunca. Te echaba de menos antes de que tocaras el suelo.', 'pena'), say('pan', 'Mañana a las 7:40, entonces.', 'alegria')],
      },
      {
        id: 'mermelada',
        title: 'Que lo decida la mermelada',
        grade: 'curiosa',
        headline: 'La mermelada se pronuncia y nadie la entiende',
        after: [say('secretario', 'La mermelada ha pedido tiempo. Es espesa hasta para eso.'), say('mantequilla', '¿Y a mí nadie me pregunta?', 'enfado')],
      },
    ],
  },
  {
    id: 'calcetin',
    title: 'El calcetín contra la lavadora',
    charge: 'Desaparición de su pareja en un programa de 40 grados.',
    people: ['calcetin', 'lavadora', 'pinza', 'detergente'],
    opening: [
      say('secretario', 'El calcetín izquierdo denuncia a la lavadora. Falta el derecho.'),
      say('calcetin', 'Entramos dos, señoría. DOS. Y salí yo solo, encogido y oliendo a lavanda.', 'pena'),
      say('lavadora', 'Yo doy vueltas. A la ropa y a las cosas. Pero comerme a alguien… que yo sepa, no.', 'nervios'),
    ],
    topics: {
      calcetin: [
        { id: 'pareja', ask: '¿Cómo era su pareja?', answer: [say('calcetin', 'Igual que yo, pero de la derecha. Últimamente decía que el cajón se le quedaba pequeño.', 'pena')] },
        { id: 'discutieron', ask: '¿Habían discutido?', answer: [say('calcetin', 'Una vez. Me dijo que yo solo pensaba en el pie.', 'enfado')] },
        {
          id: 'postal',
          ask: 'Lea esta postal, por favor',
          needs: 'postal',
          truth: true,
          answer: [
            say('calcetin', '«Querido Izquierdo: estoy en la playa. Aquí todos van descalzos y nadie me necesita…»', 'nervios'),
            say('calcetin', '«…y soy feliz. Búscate a alguien de otro estampado». Vaya. Pues tiene buena letra.', 'sorpresa'),
            say('lavadora', '¡Lo sabía! Bueno, no lo sabía. ¡Pero me alegro!', 'alegria'),
          ],
        },
      ],
      lavadora: [
        { id: 'noche', ask: '¿Qué hizo aquella noche?', answer: [say('lavadora', 'Algodón a cuarenta grados y centrifugado a mil doscientas. Tengo testigos, pero siguen mareados.')] },
        { id: 'ruido', ask: '¿Qué es ese ruido que hace?', answer: [say('lavadora', 'Una moneda de 2009. No es mía. La guardo por si alguien vuelve a buscarla.', 'nervios')] },
      ],
      pinza: [
        { id: 'vio', ask: '¿Vio usted salir al derecho?', answer: [say('pinza', 'Lo tenía bien cogido en el tendedero. Sopló el viento, me miró y me dijo: «suelta».', 'nervios'), say('pinza', 'Y solté.', 'pena')] },
        { id: 'callo', ask: '¿Por qué no lo contó antes?', answer: [say('pinza', 'A las pinzas nadie nos pregunta nada. Solo nos aprietan.', 'enfado')] },
      ],
      detergente: [
        { id: 'tension', ask: '¿Había tensión en el tambor?', answer: [say('detergente', 'Había espuma. Yo suavizo lo que puedo, pero no hago milagros.')] },
        { id: 'confia', ask: '¿Se fía de la lavadora?', answer: [say('detergente', 'Es muy limpia. Y cuando algo la preocupa, vibra hasta la cocina. Ese día no vibró.', 'alegria')] },
      ],
    },
    items: [
      { id: 'filtro', title: 'Lo que había en el filtro', text: 'Pelusa, un botón y dos céntimos. Ni un hilo de calcetín. Esto deja a la lavadora bastante limpia.' },
      { id: 'postal', title: 'Una postal sin abrir', text: 'Matasellos de la costa, a nombre de «Izquierdo». Nadie se ha atrevido a leérsela.' },
      { id: 'foto-cajon', title: 'Foto del cajón', text: 'Quince calcetines sueltos. Se ve que esto pasa mucho más de lo que se cuenta.' },
    ],
    verdicts: [
      {
        id: 'abrir',
        title: 'La lavadora es culpable: que la abran y miren',
        grade: 'injusta',
        headline: 'La colada, a mano hasta nuevo aviso',
        after: [say('lavadora', '¿Que me abran? Si se puede mirar por la puerta…', 'sorpresa'), say('secretario', 'Dentro no había ningún calcetín. Ahora tampoco hay lavadora.')],
      },
      {
        id: 'playa',
        title: 'El derecho se fue porque quiso: que sea feliz',
        grade: 'justa',
        headline: 'Desparejados y contentos',
        after: [say('calcetin', 'Me han presentado a uno de rombos. No pegamos nada.', 'nervios'), say('calcetin', 'Me encanta.', 'alegria')],
      },
      {
        id: 'cama',
        title: 'Que miren debajo de la cama',
        grade: 'curiosa',
        headline: 'Aparece un calcetín. No es el suyo',
        after: [say('secretario', 'Se han encontrado un mando, tres gomas del pelo y un calcetín. De otro.'), say('calcetin', '¿Y ese cuánto lleva ahí?', 'sorpresa')],
      },
      {
        id: 'descalzo',
        title: 'Que el pie vaya descalzo',
        grade: 'curiosa',
        headline: 'El pie recurrirá la sentencia',
        after: [say('calcetin', '¡Pero si el pie no había hecho nada!', 'sorpresa'), say('secretario', 'El pie ha pisado un juguete esta misma noche. Se le oyó desde aquí.')],
      },
    ],
  },
  {
    id: 'despertador',
    title: 'El despertador contra la almohada',
    charge: 'Retener a una persona todas las mañanas.',
    people: ['despertador', 'almohada', 'oveja', 'taza'],
    opening: [
      say('secretario', 'El despertador denuncia a la almohada. Se ruega hablar bajo.'),
      say('despertador', '¡Señoría! ¡Señoría! ¡Señoría! Perdón, me repito cada cinco minutos. ¡Esa almohada no la suelta!', 'enfado'),
      say('almohada', 'Yo no retengo a nadie. La gente viene, apoya la cabeza y se queda. Por algo será.', 'alegria'),
    ],
    topics: {
      despertador: [
        { id: 'hora', ask: '¿A qué hora suena usted?', answer: [say('despertador', 'A las siete en punto. Bueno… a las siete mías.', 'nervios')] },
        { id: 'trato', ask: '¿Cómo le tratan?', answer: [say('despertador', 'A manotazos. Todas las mañanas. Y al día siguiente vuelvo, porque soy un profesional.', 'pena')] },
        {
          id: 'atraso',
          ask: 'Mire su pila: va usted atrasado',
          needs: 'pila',
          truth: true,
          answer: [
            say('despertador', 'Imposible. Yo no voy con la hora. Yo SOY la hora.', 'enfado'),
            say('despertador', '…¿Qué hora es? ¿Qué hora ES?', 'sorpresa'),
            say('almohada', 'Cuarenta minutos más de lo que tú crees, cielo. No quería decírtelo.', 'pena'),
          ],
        },
      ],
      almohada: [
        { id: 'dice', ask: '¿Qué le dice a esa persona?', answer: [say('almohada', '«Cinco minutitos». Solo eso. Llevamos once años de cinco minutitos.', 'alegria')] },
        { id: 'complice', ask: '¿Se considera cómplice?', answer: [say('almohada', 'Me considero de plumas.')] },
      ],
      oveja: [
        { id: 'donde', ask: '¿Dónde estaba aquella noche?', answer: [say('oveja', 'En la valla, esperando turno. Soy la cuarenta y siete y nunca pasan de la cuarenta y seis.', 'pena')] },
        { id: 'culpa', ask: '¿Quién tiene la culpa?', answer: [say('oveja', 'Yo solo salto, señoría. Pero duerme bien por la noche. Lo raro es lo de la mañana.')] },
      ],
      taza: [
        { id: 'llega', ask: '¿Cómo llega esa persona a usted?', answer: [say('taza', 'Tarde y con un ojo cerrado. Me agarra como si fuera una barandilla.')] },
        { id: 'tarde', ask: '¿Quién llega tarde de verdad?', answer: [say('taza', 'El reloj de la cocina dice que el despertador. Pero es de pared: lo mira todo por encima.', 'nervios')] },
      ],
    },
    items: [
      { id: 'pila', title: 'La pila del despertador', text: 'Le queda un dos por ciento. Con esto no se da la hora: se calcula a ojo. Va cuarenta minutos atrasado.' },
      { id: 'baba', title: 'Muestra de baba', text: 'El laboratorio confirma que es de la persona. Y que durmió de maravilla.' },
      { id: 'excusas', title: 'Lista de excusas', text: '«Había tráfico», «el gato», «mi despertador». La última está subrayada tres veces.' },
    ],
    verdicts: [
      {
        id: 'almohada',
        title: 'La almohada es culpable: a dormir sin ella',
        grade: 'injusta',
        headline: 'Un cuello torcido pide explicaciones',
        after: [say('almohada', 'Os vais a acordar de mí. Concretamente, a la altura de la nuca.', 'pena'), say('secretario', 'Desde el lunes, esa persona solo puede mirar a la izquierda.')],
      },
      {
        id: 'pila',
        title: 'Es la pila: que se la cambien',
        grade: 'justa',
        headline: 'Llega puntual y nadie la reconoce',
        after: [say('despertador', 'Son las siete. Las siete DE VERDAD. Qué bonitas son.', 'alegria'), say('almohada', 'Y a las siete y cinco, ¿me la dejas un ratito?', 'alegria'), say('despertador', 'Cinco minutitos.', 'alegria')],
      },
      {
        id: 'siesta',
        title: 'Siesta obligatoria para toda la sala',
        grade: 'curiosa',
        headline: 'Se levanta la sesión. Nadie más se levanta',
        after: [say('oveja', '¡Cuarenta y siete! ¡Han dicho cuarenta y siete!', 'alegria'), say('secretario', 'Zzz… constará en… zzz… acta.')],
      },
      {
        id: 'gallo',
        title: 'Que lo sustituya un gallo',
        grade: 'curiosa',
        headline: 'El gallo pide el turno de tarde',
        after: [say('despertador', '¿Un gallo? ¡Si no tiene ni botón!', 'enfado'), say('taza', 'A las cinco. Ha cantado a las CINCO.', 'nervios')],
      },
    ],
  },
  {
    id: 'muneco',
    title: 'El muñeco de nieve contra el sol',
    charge: 'Derretimiento con alevosía y a mediodía.',
    people: ['muneco', 'sol', 'zanahoria', 'nube'],
    opening: [
      say('secretario', 'El muñeco de nieve denuncia al sol. Hay una fregona junto a la puerta.'),
      say('muneco', 'Mire cómo me ha dejado, señoría. Yo medía dos metros. ¡Y tenía cintura!', 'pena'),
      say('sol', 'Yo salgo para todo el mundo. No es nada personal. Es astronomía.', 'alegria'),
    ],
    topics: {
      muneco: [
        { id: 'donde', ask: '¿Dónde ocurrió?', answer: [say('muneco', 'En mi jardín. Bueno, cerca de mi jardín. Tirando hacia el sur.', 'nervios')] },
        { id: 'ayuda', ask: '¿Le ayudó alguien?', answer: [say('muneco', 'Un perro. Se llevó un brazo.', 'pena')] },
        {
          id: 'billete',
          ask: '¿Y este billete a la playa?',
          needs: 'billete',
          truth: true,
          answer: [
            say('muneco', 'Ese billete no es… Podría ser de otro M. de Nieve.', 'nervios'),
            say('muneco', '¡VALE! Quería verlo. Todo el mundo habla del verano y yo nunca he estado. ¡Nunca!', 'pena'),
            say('sol', 'Haberlo dicho, hombre. Te habría esperado bajito.', 'sorpresa'),
          ],
        },
      ],
      sol: [
        { id: 'mediodia', ask: '¿Dónde estaba a mediodía?', answer: [say('sol', 'Arriba. Tengo ocho planetas de testigos.')] },
        { id: 'arrepiente', ask: '¿Se arrepiente?', answer: [say('sol', 'Me pongo todas las tardes, señoría. No puedo hacer más.', 'pena')] },
      ],
      zanahoria: [
        { id: 'relacion', ask: '¿Qué relación tiene con el muñeco?', answer: [say('zanahoria', 'Soy su nariz, pero solo de temporada. Yo venía para un guiso.')] },
        { id: 'olor', ask: '¿Notó algo extraño?', answer: [say('zanahoria', 'Esa semana olía a coco. Y se lo dice una nariz.', 'nervios')] },
      ],
      nube: [
        { id: 'tapo', ask: '¿Por qué no lo tapó?', answer: [say('nube', 'Lo intenté. Me dijo, y cito: «quita, que me das sombra».', 'sorpresa')] },
        { id: 'sol', ask: '¿Cómo es el sol?', answer: [say('nube', 'Hay que quererlo de lejos. De muy lejos.')] },
      ],
    },
    items: [
      { id: 'billete', title: 'Un billete de tren', text: 'Solo ida. Destino: la playa. Ventanilla, a nombre de «M. de Nieve».' },
      { id: 'crema', title: 'Crema solar', text: 'Factor cincuenta, casi vacía. Huele a coco. Quien la usó sabía muy bien adónde iba.' },
      { id: 'frasco', title: 'Agua en un frasco', text: 'Según el laboratorio, es agua. Según el denunciante, es su tobillo.' },
    ],
    verdicts: [
      {
        id: 'sol',
        title: 'El sol es culpable: una semana apagado',
        grade: 'injusta',
        headline: 'Se suspende el día',
        after: [say('sol', '¿Una semana? ¿Y quién avisa a los girasoles?', 'pena'), say('secretario', 'Los girasoles llevan desde el martes mirando a una farola.')],
      },
      {
        id: 'nevera',
        title: 'Vacaciones en la playa, pero dentro de una nevera con ventana',
        grade: 'justa',
        headline: 'Veranea a cuatro grados bajo cero',
        after: [say('muneco', '¿Con vistas al mar? ¿Y al fresco? Me va usted a hacer llorar.', 'alegria'), say('muneco', 'Otra vez.', 'pena'), say('sol', 'Te saludo al pasar.', 'alegria')],
      },
      {
        id: 'alejamiento',
        title: 'Orden de alejamiento: 150 millones de kilómetros',
        grade: 'curiosa',
        headline: 'El sol ya cumplía la condena',
        after: [say('sol', '¿Ciento cincuenta millones? Ya estoy ahí.', 'sorpresa'), say('muneco', '¡Pues más!', 'enfado')],
      },
      {
        id: 'nariz',
        title: 'Lo importante: libertad para la zanahoria',
        grade: 'curiosa',
        headline: 'La nariz se independiza',
        after: [say('zanahoria', '¡Libre! ¡Al guiso!', 'alegria'), say('zanahoria', '…Oiga, ¿qué es exactamente un guiso?', 'nervios')],
      },
    ],
  },
  {
    id: 'paraguas',
    title: 'El paraguas contra la nube',
    charge: 'Persecución y mojaduras.',
    people: ['paraguas', 'nube', 'charco', 'bota'],
    opening: [
      say('secretario', 'El paraguas denuncia a la nube. Dejen los impermeables fuera.'),
      say('paraguas', 'Salgo a la calle y allí está. ¡Siempre! ¡No hay un solo día que yo salga y no la tenga encima!', 'enfado'),
      say('nube', 'Yo solo pasaba. Es a lo que me dedico: a pasar.', 'pena'),
    ],
    topics: {
      paraguas: [
        { id: 'cuando', ask: '¿Cuándo sale usted de casa?', answer: [say('paraguas', 'Cuando llueve, claro. ¿Cuándo voy a salir si no?')] },
        { id: 'sol', ask: '¿Y los días de sol?', answer: [say('paraguas', 'En el paragüero, a oscuras, con un bastón que no habla.', 'pena')] },
        {
          id: 'calendario',
          ask: 'Mire su propio calendario',
          needs: 'calendario',
          truth: true,
          answer: [
            say('paraguas', 'Días que salgo: el tres, el nueve, el once. Días de lluvia: el tres, el nueve, el…', 'nervios'),
            say('paraguas', 'Ay, madre. Ella ya estaba allí. ¡Soy yo el que la sigue a ella!', 'sorpresa'),
            say('nube', 'No pasa nada. A mí me hacía compañía.', 'alegria'),
          ],
        },
      ],
      nube: [
        { id: 'sigue', ask: '¿Sigue usted al paraguas?', answer: [say('nube', 'Al revés. Estoy yo trabajando tan tranquila y, de pronto, se abre.', 'sorpresa')] },
        { id: 'siente', ask: '¿Qué siente por él?', answer: [say('nube', 'Es el único que se me acerca cuando lloro.', 'pena')] },
      ],
      charco: [
        { id: 'vio', ask: '¿Qué vio usted?', answer: [say('charco', 'Todo, pero al revés. Soy un charco.')] },
        { id: 'primero', ask: '¿Quién llega primero?', answer: [say('charco', 'La nube, siempre. Si no, yo no estaría aquí declarando.', 'alegria')] },
      ],
      bota: [
        { id: 'juntos', ask: '¿Conoce bien al paraguas?', answer: [say('bota', 'Somos compañeros de lluvia. Yo pongo el pie y él pone el drama.')] },
        { id: 'viento', ask: '¿Le ha pasado algo últimamente?', answer: [say('bota', 'Un golpe de viento, en marzo. Se le dio la vuelta todo. No ha vuelto a ser el mismo.', 'pena')] },
      ],
    },
    items: [
      { id: 'calendario', title: 'Calendario del paraguas', text: 'Sus salidas están marcadas en azul. Los días de lluvia, también. Son los mismos días. Todos.' },
      { id: 'varilla', title: 'Una varilla doblada', text: 'Se dobló en marzo, por el viento. La nube no tuvo nada que ver, pero mandó flores.' },
      { id: 'parte', title: 'El parte del tiempo', text: '«Mañana, nubes y claros». Los claros no han querido declarar.' },
    ],
    verdicts: [
      {
        id: 'sequia',
        title: 'La nube es culpable: que no vuelva a llover',
        grade: 'injusta',
        headline: 'Sequía. Las lechugas, indignadas',
        after: [say('nube', 'Vale. Me lo guardo dentro.', 'pena'), say('paraguas', '¿Y ahora yo para qué salgo?', 'pena'), say('charco', 'Me noto más bajito.', 'nervios')],
      },
      {
        id: 'paseo',
        title: 'Nadie persigue a nadie: que queden un día de sol',
        grade: 'justa',
        headline: 'Paraguas y nube, vistos en un parque',
        after: [say('paraguas', '¿Un día de sol? ¿Y qué hago yo un día de sol?', 'nervios'), say('nube', 'Pasear, tonto.', 'alegria'), say('paraguas', 'Me abro. De golpe. Me he abierto entero.', 'alegria')],
      },
      {
        id: 'impermeable',
        title: 'Que contraten a un chubasquero',
        grade: 'curiosa',
        headline: 'El chubasquero acepta: «Lo mío es todo fachada»',
        after: [say('paraguas', '¿Un chubasquero? ¡Si no sabe ni cerrarse solo!', 'enfado'), say('bota', 'Es simpático. Resbala un poco todo lo que le dices.')],
      },
      {
        id: 'casa',
        title: 'Arresto domiciliario en el paragüero',
        grade: 'curiosa',
        headline: 'El bastón, por fin, habla',
        after: [say('paraguas', '¿Otra vez con el bastón?', 'pena'), say('secretario', 'El bastón ha dicho sus primeras palabras: «Me estás pisando».')],
      },
    ],
  },
  {
    id: 'luna',
    title: 'La luna contra el queso',
    charge: 'Plagio de agujeros.',
    people: ['luna', 'queso', 'raton', 'telescopio'],
    opening: [
      say('secretario', 'La luna denuncia al queso por copiarle los agujeros. La luna solo puede quedarse hasta el amanecer.'),
      say('luna', 'Llevo cuatro mil quinientos millones de años con ellos. ¡Y llega este, con tres meses de curación!', 'enfado'),
      say('queso', 'Señoría, un agujero no es de nadie. Un agujero es nada, pero con buen gusto.', 'alegria'),
    ],
    topics: {
      luna: [
        { id: 'como', ask: '¿Cómo se hizo los agujeros?', answer: [say('luna', 'A golpes. De meteorito. Cada uno me dolió, así que son míos.', 'pena')] },
        { id: 'conoce', ask: '¿De qué conoce al queso?', answer: [say('luna', 'Un niño me señaló y dijo: «mira, mamá, queso». Desde entonces no salgo llena igual.', 'enfado')] },
      ],
      queso: [
        { id: 'suyos', ask: '¿De dónde saca los suyos?', answer: [say('queso', 'De dentro. Son burbujas. Yo los hago con aire; ella, con accidentes.')] },
        { id: 'inspiro', ask: '¿Se inspiró en la luna?', answer: [say('queso', 'Me criaron en una cueva, a oscuras. Yo no sabía ni que había cielo.', 'pena')] },
        {
          id: 'dientes',
          ask: 'Este agujero tiene marcas de dientes',
          needs: 'molde',
          truth: true,
          answer: [
            say('queso', '¿Dientes? Ese no es mío. ¡Yo ahí tenía queso!', 'sorpresa'),
            say('raton', 'Uy, qué tarde. Me espera el cohete.', 'nervios'),
            say('luna', '¡Quieto ahí, roedor!', 'enfado'),
          ],
        },
      ],
      raton: [
        { id: 'oficio', ask: '¿A qué se dedica?', answer: [say('raton', 'Soy astronauta. Y crítico gastronómico. Según dónde aterrice.', 'alegria')] },
        { id: 'ambos', ask: '¿Ha estado en los dos sitios?', answer: [say('raton', 'En la luna, una vez. Seca y sosa. En el queso, todas las noches.', 'alegria'), say('raton', 'Digo ninguna. Ninguna noche.', 'nervios')] },
      ],
      telescopio: [
        { id: 'parecen', ask: '¿Se parecen de verdad?', answer: [say('telescopio', 'De lejos, muchísimo. Pero yo de lejos lo veo todo de cerca, y no.')] },
        { id: 'raro', ask: '¿Vio algo extraño?', answer: [say('telescopio', 'Un eclipse muy pequeñito. Con orejas. Justo delante del queso.', 'sorpresa')] },
      ],
    },
    items: [
      { id: 'molde', title: 'Molde de un agujero', text: 'Redondo, menos por un lado: dos marcas de dientes, muy juntas. Ni burbuja ni meteorito.' },
      { id: 'roca', title: 'Una roca lunar', text: 'Gris, seca y sin sabor a nada. El secretario la ha probado para asegurarse.' },
      { id: 'patente', title: 'Una patente de 1815', text: '«Agujero comestible», firmada por un queso. La tinta todavía mancha.' },
    ],
    verdicts: [
      {
        id: 'relleno',
        title: 'El queso es culpable: que rellenen sus agujeros',
        grade: 'injusta',
        headline: 'Nace el queso macizo. Nadie lo había pedido',
        after: [say('queso', 'Me siento… lleno. Pero no por dentro.', 'pena'), say('secretario', 'Pesa el doble y ha perdido la gracia.')],
      },
      {
        id: 'raton',
        title: 'El culpable es el ratón',
        grade: 'justa',
        headline: 'El ratón confiesa y pide galletas',
        after: [say('raton', '¡Protesto! …Con la boca llena, pero protesto.', 'enfado'), say('luna', 'Perdona, queso. Eres redondo. Por dentro.', 'alegria'), say('queso', 'Pásate una noche. Ya sabes dónde estoy: en la nevera.', 'alegria')],
      },
      {
        id: 'compartida',
        title: 'Custodia compartida de los agujeros',
        grade: 'curiosa',
        headline: 'Cada agujero, un fin de semana con cada uno',
        after: [say('luna', 'Los pares para mí.', 'enfado'), say('queso', 'Los impares para mí.', 'enfado'), say('raton', '¿Y los que haga nuevos?', 'alegria')],
      },
      {
        id: 'imagen',
        title: 'Que la luna pague al queso por parecerse',
        grade: 'curiosa',
        headline: 'La luna se pone de perfil para ahorrar',
        after: [say('luna', '¿PAGAR? Pues salgo en cuarto menguante, que sale más barato.', 'enfado'), say('telescopio', 'La encuentro más delgada.')],
      },
    ],
  },
];

export const findCase = (id: string | undefined) => CASES.find((one) => one.id === id) ?? null;
export const ENDINGS = CASES.reduce((sum, { verdicts }) => sum + verdicts.length, 0);
