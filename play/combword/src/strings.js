


import { MORE } from './stringsMore.js';

export const STRINGS = {
  en: {
    rows: ['COMB', 'WORD'], sub: '',
    allGames: 'All games', tag: 'Seven letters. The middle one goes in every word.', start: 'START', menu: 'Menu',
    hive: 'Hive {n}', count: '{n} of {m} words', del: 'Delete', mix: 'Mix', enter: 'Enter',
    short: 'Four letters or more', letter: 'That letter is not in this hive', centre: 'Every word needs the {c}', again: 'You have {w} already',
    unknown: '{w} is not in the dictionary', seven: '{w}! All seven letters', done: 'The comb is full', next: 'Next hive', prev: 'Previous hive',
    found: 'Your words', none: 'No words yet', left: 'You can still find {list}.', leftOne: '{n} with {k} letters',
    close: 'Close', language: 'Letters and words in', title: 'Title screen', howTitle: 'How to play',
    how: 'Make words of four letters or more. The middle letter goes in every word.',
    howFill: 'Use a letter twice when you need it. Each word fills a cell of the comb.',
    howBig: 'Fill the big cell with a word that has all seven letters.',
    hints: 'Hints', hintsHow: 'Each number says how many words you can still find that start with those two letters.', sound: 'Sound', on: 'on', off: 'off',
    prizes: 'Prizes', newPrize: 'You won “{w}”', p_ten: 'Ten words in one hive', p_seven: 'A word with all seven letters',
    p_full: 'One full comb', p_full5: 'Five full combs', p_full10: 'Ten full combs', p_full25: 'Twenty-five full combs',
    together: 'Play together', togetherHow: 'Fill one comb with up to three friends, each on their own phone.', open: 'Open a room',
    code: 'Room code', join: 'Join', badCode: 'A room code has six letters and numbers. Check it and type it again.', share: 'Send the link', leave: 'Leave the room',
    shared: 'One comb for all', race: 'One comb each', yourName: 'Your name', you: 'You', findBy: '{who} found {w}',
    s_opening: 'Opening a room', s_open: 'The room is open. Send the link.', s_joining: 'Looking for the room', s_joined: 'A friend is here', s_back: 'You are back in the room',
    s_away: 'A friend lost the connection', s_left: 'A friend left', s_host: 'You choose the hive now', s_failed: 'That room is closed. Open a new one.', s_trouble: 'The connection is slow. Wait a moment.', s_gone: 'You left the room',
    say_nice: 'Nice one!', say_stuck: "I'm stuck", say_go: 'Your turn', say_wait: 'Hang on', say_look: 'Use the middle letter', say_bye: 'I have to go',
  },
  es: {
    rows: ['PANAL', 'DE', 'LETRAS'], sub: 'Combword',
    allGames: 'Juegos', tag: 'Siete letras. La del centro va en todas las palabras.', start: 'JUGAR', menu: 'Menú',
    hive: 'Panal {n}', count: '{n} de {m} palabras', del: 'Borrar', mix: 'Mezclar', enter: 'Enviar',
    short: 'Cuatro letras o más', letter: 'Esa letra no está en el panal', centre: 'Falta la {c}', again: 'Ya tienes {w}',
    unknown: '{w} no está en el diccionario', seven: '¡{w}! Las siete letras', done: 'El panal está lleno', next: 'Panal siguiente', prev: 'Panal anterior',
    found: 'Tus palabras', none: 'Todavía no hay palabras', left: 'Faltan: {list}', leftOne: '{n} de {k} letras',
    close: 'Cerrar', language: 'Letras y palabras en', title: 'Pantalla de inicio', howTitle: 'Cómo se juega',
    how: 'Forma palabras de cuatro letras o más. La letra del centro va en todas, y puedes repetir letras. Los acentos no hacen falta.',
    howFill: 'Cada palabra llena una celda del panal.',
    howBig: 'La celda grande espera una palabra con las siete letras.',
    hints: 'Pistas', hintsHow: 'Cuántas palabras faltan, según sus dos primeras letras.', sound: 'Sonido', on: 'sí', off: 'no',
    prizes: 'Premios', newPrize: 'Premio nuevo: {w}', p_ten: 'Diez palabras en un panal', p_seven: 'Una palabra con las siete letras',
    p_full: 'Un panal lleno', p_full5: 'Cinco panales llenos', p_full10: 'Diez panales llenos', p_full25: 'Veinticinco panales llenos',
    together: 'Jugar con amigos', togetherHow: 'Llena un panal con hasta tres amigos, cada uno en su teléfono.', open: 'Abrir una sala',
    code: 'Código de la sala', join: 'Entrar', badCode: 'Ese código no vale. Son seis letras y números.', share: 'Enviar el enlace', leave: 'Salir de la sala',
    shared: 'Un panal para todos', race: 'Cada uno con su panal', yourName: 'Tu nombre', you: 'Tú', findBy: '{who}: {w}',
    s_opening: 'Abriendo una sala', s_open: 'La sala está abierta. Envía el enlace.', s_joining: 'Buscando la sala', s_joined: 'Ha llegado un amigo', s_back: 'Estás de nuevo en la sala',
    s_away: 'Un amigo perdió la conexión', s_left: 'Un amigo se fue', s_host: 'Ahora eliges tú el panal', s_failed: 'Esa sala está cerrada. Abre una nueva.', s_trouble: 'La conexión va lenta. Espera un momento.', s_gone: 'Saliste de la sala',
    say_nice: '¡Muy bien!', say_stuck: 'No se me ocurre nada', say_go: 'Te toca', say_wait: 'Espera', say_look: 'Mira la del centro', say_bye: 'Tengo que irme',
  },
  ...MORE,
};

export const stringsFor = (lang) => STRINGS[String(lang).split('-')[0]] ?? STRINGS.en;
export const fill = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (all, k) => vars[k] ?? all);
