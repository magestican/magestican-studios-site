

export const NAME = {
  wolf: 'Lobo de Tormenta', stag: 'Ciervo de Musgo', jelly: 'Medusa en Flor', knight: 'Caballero del Vacío',
  moth: 'Polilla de Ceniza', queen: 'Reina de Coral', bell: 'Campanero Hundido', weaver: 'Tejedora de Vidrio',
  giant: 'Gigante de Sal', bolt: 'Rayo Partido', root: 'Raíz Vieja', eclipse: 'Eclipse', bud: 'Brote',
};
export const RULE = {
  wolf: ['Entra listo para moverse.', 'En su primer movimiento hace 1 de daño a cada enemigo de ese santuario.'],
  stag: ['Si conserva un santuario cuando empieza tu turno, gana 1 de poder para siempre.', 'La primera vez, un aliado a su lado también gana 1.'],
  jelly: ['Cuando cae, deja dos brotes con 1 de poder en tu base.', 'Los brotes entran listos.'],
  knight: ['Recibe el daño antes que sus aliados. Si defiende, el atacante más fuerte pierde 2 de poder en ese combate.', 'El caballero gana ese poder hasta tu próximo turno.'],
  moth: ['La primera vez que cae, vuelve a tu mano y cuesta 2 menos.', 'La polilla dorada vuelve a tu base, agotada, y no a tu mano.'],
  queen: ['Al entrar, devuelve a su base a un enemigo que está en un santuario.', 'Ese enemigo no despierta en su próximo turno.'],
  bell: ['Cuando toma un santuario, robas una carta.', 'Robas dos y pones una carta de tu mano al fondo del mazo.'],
  weaver: ['Al moverse, puede cambiar de lugar con un aliado.', 'El aliado llega listo.'],
  giant: ['Después de combatir, no puede moverse en tu próximo turno.', 'Mientras descansa, recibe el daño antes que sus aliados.'],
  bolt: ['Rápida. Hace 3 de daño a un campeón. Si ese campeón cae, hace 1 a otro que está a su lado.', 'Si cae, el otro recibe 3.'],
  root: ['Rápida. Un campeón tuyo que defiende gana 3 de poder en este combate.', 'Nadie puede moverlo hasta tu próximo turno.'],
  eclipse: ['Elige un santuario. Caen todos los campeones que están ahí.', 'Se salva el más débil de los tuyos.'],
  bud: ['Nació de una medusa.', ''],
};
export const BOSS = { tide: 'La Marea', clock: 'El Relojero', hollow: 'La Reina Vacía' };
export const UI = {
  play: 'Jugar', resume: 'Seguir el duelo', cards: 'Cartas', packs: 'Sobres', rules: 'Reglas', end: 'Terminar turno', pass: 'Pasar',
  keep: 'Empezar así', swap: 'Cambiar', next: 'Jugar otro duelo', open: 'Abrir sobre', buy: 'Comprar sobre', back: 'Volver', save: 'Guardar', leave: 'Dejar el duelo', sound: 'Sonido', pause: 'Pausa', stay: 'Seguir jugando', guideOn: 'Encender la ayuda', guideOff: 'Apagar la ayuda', guide: 'Beatriz',
  rival: 'Turno del rival', lay: 'Elige una carta', won: 'Victoria', lost: 'Derrota', melted: 'Repetida', fresh: 'Nueva', golden: 'Dorada',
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

export const GUIDE = {
  swap: 'Toca hasta dos cartas que no quieras y recibes otras. Después empieza el duelo.',
  play: 'Arrastra a tu base una de las cartas encendidas. Son las que puedes pagar ahora.',
  gems: 'Paga las cartas con tus gemas pequeñas. Cada turno recibes dos más.',
  take: 'Entra con un campeón en un santuario sin enemigos. Al tomar el santuario enciendes una gema.',
  move: 'Lleva a tu campeón a un santuario. Al llegar queda agotado hasta tu próximo turno.',
  keep: 'Deja a tu campeón en el santuario. Si lo conservas hasta tu próximo turno, enciendes otra gema.',
  end: 'Toca Terminar turno cuando no quieras hacer nada más.',
  showdown: 'Mira las grietas antes de soltar la carta. Muestran qué campeones van a caer.',
  quick: 'Juega ahora una carta rápida si quieres cambiar el combate. Después todos golpean a la vez.',
  broken: 'Esta carta lleva una gema rota. Al jugar la carta pierdes una de tus gemas pequeñas.',
  seventh: 'Conserva un santuario o toma los dos en el mismo turno. Así se enciende la séptima gema.',
  pack: 'Rasga el sobre con el dedo, de lado a lado. Dentro hay cuatro cartas.',
  golden: 'Toca la carta dorada y lee su última línea. Dice qué hace de más que la carta normal.',
  done: 'Ya sabes jugar. Si me necesitas otra vez, enciende la ayuda en la pausa.',
};
