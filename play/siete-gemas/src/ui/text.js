

export const NAME = {
  wolf: 'Lobo de Tormenta', stag: 'Ciervo de Musgo', jelly: 'Medusa en Flor', knight: 'Caballero del Vacío',
  moth: 'Polilla de Ceniza', queen: 'Reina de Coral', bell: 'Campanero Hundido', weaver: 'Tejedora de Vidrio',
  giant: 'Gigante de Sal', bolt: 'Rayo Partido', root: 'Raíz Vieja', eclipse: 'Eclipse', bud: 'Brote',
  pawn: 'Peón de Marfil', ferry: 'Barquero de la Noche', sphinx: 'Esfinge de Arena', basilisk: 'Basilisco Coronado', thread: 'Hilo de Ariadna', rose: 'Rosa de Midas',
};
export const RULE = {
  wolf: ['Entra listo para moverse.', 'En su primer movimiento hace 1 de daño a cada enemigo de ese santuario.'],
  stag: ['Si conserva un santuario cuando empieza tu turno, gana 1 de poder para siempre.', 'La primera vez, un aliado a su lado también gana 1.'],
  jelly: ['Cuando cae, deja dos brotes con 1 de poder en tu base.', 'Los brotes entran listos.'],
  knight: ['Recibe el daño antes que sus aliados. Si defiende, el atacante más fuerte pierde 2 de poder en ese combate.', 'El caballero suma esos 2 a su poder hasta tu próximo turno.'],
  moth: ['La primera vez que cae, vuelve a tu mano y cuesta 2 menos.', 'La polilla dorada vuelve a tu base, agotada, y no a tu mano.'],
  queen: ['Al entrar, devuelve a su base a un enemigo que está en un santuario.', 'Ese enemigo sigue agotado en su próximo turno.'],
  bell: ['Cuando toma un santuario, robas una carta.', 'Robas dos y pones una carta de tu mano al fondo del mazo.'],
  weaver: ['Al moverse, puede cambiar de lugar con un aliado.', 'El aliado llega listo.'],
  giant: ['Después de combatir, no puede moverse en tu próximo turno.', 'Mientras descansa, recibe el daño antes que sus aliados.'],
  bolt: ['Rápida. Hace 3 de daño a un campeón. Si ese campeón cae, hace 1 a otro que está a su lado.', 'Si cae, el otro recibe 3.'],
  root: ['Rápida. Un campeón tuyo que defiende gana 3 de poder en este combate.', 'Nadie puede moverlo hasta tu próximo turno.'],
  eclipse: ['Elige un santuario. Caen todos los campeones que están ahí.', 'Se salva el más débil de los tuyos.'],
  bud: ['Nació de una medusa.', ''],
  pawn: ['La primera vez que toma un santuario, gana 3 de poder para siempre.', 'Gana 4 en lugar de 3.'],
  ferry: ['Al entrar, devuelve a tu mano al último campeón tuyo que cayó.', 'También enciende dos gemas pequeñas que ya gastaste.'],
  sphinx: ['Mientras está en un santuario, las cartas de tu rival cuestan 1 más.', 'Tu rival no puede jugar cartas rápidas en ese santuario.'],
  basilisk: ['Después de su combate, aunque el basilisco caiga, derriba al enemigo más fuerte.', 'Lo vuelve piedra y lo saca del duelo, sin que haga nada al caer.'],
  thread: ['Rápida. Un campeón tuyo deja el combate y vuelve a tu base.', 'La primera vez que la juegas, la carta vuelve a tu mano.'],
  rose: ['Un campeón tuyo se vuelve oro y cae. Recibes dos gemas pequeñas más, ya encendidas, hasta diez en total.', 'Recibes tres en lugar de dos.'],
};
export const BOSS = { tide: 'La Marea', clock: 'El Relojero', hollow: 'La Reina Vacía' };

export const GUEST = { nuno: 'Don Nuño de Lara', hermes: 'Hermes', dice: 'El Maestro de los Dados', pupil: 'La Estudiante sin Sombra', rampsinitos: 'El Rey Rampsinito', fernando: 'Don Fernando de la Cerda' };
export const UI = {
  play: 'Jugar', skip: 'Saltar', story: 'La historia', resume: 'Seguir el duelo', cards: 'Cartas', packs: 'Sobres', rules: 'Reglas', end: 'Terminar turno', pass: 'Pasar',
  keep: 'Empezar así', swap: 'Cambiar', next: 'Jugar otro duelo', open: 'Abrir sobre', buy: 'Comprar sobre', back: 'Volver', save: 'Guardar', leave: 'Dejar el duelo', sound: 'Sonido', pause: 'Pausa', stay: 'Seguir jugando', guideOn: 'Encender la ayuda', guideOff: 'Apagar la ayuda', guide: 'Beatriz',
  rival: 'Turno del rival', lay: 'Elige una carta', won: 'Victoria', lost: 'Derrota', melted: 'Repetida', fresh: 'Nueva', golden: 'Dorada', yours: 'Ahora es tuya',
  table: 'Rivales', waits: 'Tu próximo rival', news: n => n > 1 ? `${n} cartas nuevas` : n ? 'Una carta nueva' : 'Sin cartas nuevas',
  take: 'Elegir', clean: 'Elige una carta de tu rival. Una es dorada porque tu rival encendió muy pocas gemas.', nearly: 'Elige una carta de tu rival. La próxima vez, gana antes de que encienda tres gemas y una de las cartas será dorada.',
  odds: n => n <= 1 ? 'Este sobre trae una carta dorada segura.' : `Una carta de cada diez es dorada. Hay una segura en los próximos ${n} sobres.`,
};

export const LESSON = [
  ['gem', 'Gana quien enciende primero sus siete gemas.'],
  ['play', 'Pagas las cartas con tus gemas pequeñas. Cada turno recibes dos más.'],
  ['move', 'Lleva campeones a un santuario. Al llegar quedan agotados hasta tu próximo turno.'],
  ['take', 'Tomar un santuario enciende una gema. Conservarlo hasta tu próximo turno enciende otra.'],
  ['fight', 'Si hay enemigos, luchan todos a la vez. Si queda un defensor en pie, los atacantes vuelven a su base.'],
  ['last', 'Para encender la séptima gema, conserva un santuario o toma los dos en el mismo turno.'],
  ['break', 'Si la carta lleva una gema rota, al jugarla pierdes una de tus gemas pequeñas.'],
];

export const WHO = { beatriz: 'Beatriz', alfonso: 'Alfonso', tide: 'La Marea', clock: 'El Relojero', hollow: 'La Reina Vacía', rider: 'El jinete', ...GUEST };

export const GUIDE = {
  swap: 'Tocad hasta dos cartas que no queráis, y os daré otras. Después empezará el duelo.',
  play: 'Arrastrad a vuestra base una de las cartas encendidas. Son las que podéis pagar ahora.',
  gems: 'Pagad las cartas con vuestras gemas pequeñas. Cada turno recibís dos más.',
  take: 'Entrad con un campeón en un santuario sin enemigos. Al tomarlo, encendéis una gema.',
  move: 'Llevad a vuestro campeón a un santuario. Al llegar queda agotado hasta vuestro próximo turno.',
  keep: 'Dejad allí al campeón. Si guarda el santuario hasta vuestro turno, encenderéis otra gema.',
  end: 'Tocad Terminar turno cuando nada más queráis hacer.',
  showdown: 'Mirad las grietas antes de soltar la carta. Muestran qué campeones van a caer.',
  quick: 'Jugad ahora una carta rápida si queréis mudar el combate. Después todos golpean a la vez.',
  broken: 'Esta carta lleva una gema rota. Al jugarla, perdéis una de vuestras gemas pequeñas.',
  seventh: 'Guardad un santuario, o tomad los dos en el mismo turno. Así se enciende la séptima gema.',
  pack: 'Rasgad el sobre con el dedo, de lado a lado. Cuatro cartas hay dentro.',
  golden: 'Tocad la carta dorada y leed su última línea. Dice qué hace de más que la carta común.',
  done: 'Ya sabéis jugar. Si otra vez me habéis menester, encended la ayuda en la pausa.',
};


export const TALES = { intro: 'El rey', tide: 'Primera noche', clock: 'Segunda noche', hollow: 'Tercera noche', end: 'El final' };
export const INTRO = [
  ['king', 'Beatriz', 'Sevilla, año de 1284. Mi padre, el rey don Alfonso, se muere. Mi hermano Sancho le arrebató el reino, y con él se fue casi toda nuestra casa.'],
  ['river', 'Beatriz', 'Yo torné de Portugal para velar a mi padre.'],
  ['book', 'Beatriz', 'Un libro de juegos hizo el rey, mas el último juego no está escrito en él. Se juega de noche, contra la Luna, el Tiempo y la reina de los muertos.'],
  ['sockets', 'Alfonso', 'Cada gema que se enciende es un día más de vida. Siete quiero.'],
  ['table', 'Beatriz', 'Mi padre apenas ve ya. Vos pintasteis estas cartas y conocéis cada figura. Sentaos, y jugad por el rey.'],
];
