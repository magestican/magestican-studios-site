

import { TALES } from './text.js';
import { ROAD } from '../rules/purse.js';
import { SEATS } from '../rules/guests.js';

export const SCENES = {
  'marea-antes': [
    ['beatriz', 'El río subió esta noche y hay agua en el patio. La Luna ya está sentada a la mesa.'],
    ['tide', 'Hace mucho tiempo perdí parte de mi luz en un juego. Con esa luz se hicieron cinco días.'],
    ['alfonso', 'Yo quiero siete días, Luna.'],
    ['tide', 'Gánalos, rey. Cada tres turnos, mi marea devuelve a su base al campeón más débil de cada santuario.'],
  ],
  'marea-derrota': [
    ['beatriz', 'La Luna ganó esta noche. Mi padre sigue vivo. Pon otra vez las cartas en la mesa.'],
  ],
  'marea-despues': [
    ['tide', 'Ganaste. Yo le doy al rey sus siete días. El Tiempo y la reina de los muertos también tienen que aceptar.'],
    ['alfonso', 'En siete días recupero dos villas. Beatriz, manda preparar los caballos.'],
    ['beatriz', 'Quedan cuatro caballos, padre. Sancho se llevó los demás.'],
    ['alfonso', 'Entonces empiezo por los caballos.'],
  ],
  'reloj-antes': [
    ['beatriz', 'Hay un niño sentado a la mesa, con un reloj en las manos. Dice que es el Tiempo.'],
    ['clock', '¡Me gusta este juego! Cada tres turnos, los dos santuarios cambian de lugar.'],
    ['alfonso', '¿Y quién los devuelve a su sitio, niño?'],
    ['clock', 'Nadie. Yo nunca tuve que ordenar nada.'],
  ],
  'reloj-duelo': [
    ['clock', 'Rey, tú viviste sesenta y dos años. ¿Cuántos de esos días le diste a tu hijo?'],
    ['alfonso', 'Yo le iba a dejar un reino.'],
    ['clock', 'No pregunté por el reino. Pregunté por los días.'],
  ],
  'reloj-derrota': [
    ['beatriz', 'Ganó el niño, y mi padre no quiso cenar. Reparte otra vez las cartas.'],
  ],
  'reloj-despues': [
    ['clock', 'Ganaste. Yo también le doy al rey sus siete días. ¡Pero el reloj me lo llevo!'],
    ['alfonso', 'Beatriz, ¿cuántos años tenía Sancho cuando aprendió a montar a caballo?'],
    ['beatriz', 'No lo sé, padre. Yo ya vivía en Portugal. Pensé que lo sabías tú.'],
  ],
  'salamanca': [
    ['rider', 'Señor, vengo de Salamanca. Tu hijo Sancho está muy enfermo, y los médicos ya no esperan salvarlo.'],
    ['beatriz', '¿Quién está con mi hermano?'],
    ['rider', 'Su mujer, María. Lleva tres noches sin dormir.'],
    ['alfonso', 'Beatriz, enciende las velas. Esta noche jugamos.'],
  ],
  'reina-antes': [
    ['hollow', 'Vine a buscar al rey. Después voy a Salamanca, a buscar a su hijo.'],
    ['beatriz', 'Tu casa ya está llena de muertos. ¿Para qué quieres a mi hermano?'],
    ['hollow', 'Mi casa está llena, y nadie me habla. Todos llegaron a la fuerza.'],
    ['hollow', 'Cuando cae un campeón en un santuario, los míos que están ahí ganan 1 de poder.'],
  ],
  'reina-duelo': [
    ['alfonso', 'Sigue jugando, pero cambio el premio. Los siete días son para Sancho.'],
    ['beatriz', 'Padre, sin esos días te mueres esta semana.'],
    ['alfonso', 'El niño del reloj me preguntó cuántos días le di a mi hijo. Le doy siete.'],
    ['hollow', 'Tu hijo te quitó la corona, rey.'],
    ['alfonso', 'Y yo lo maldije por escrito. Juega.'],
  ],
  'reina-derrota': [
    ['beatriz', 'La reina ganó, pero todavía no sale para Salamanca. Reparte rápido, por favor.'],
  ],
  'reina-despues': [
    ['hollow', 'Ganaste. No voy a Salamanca. El hijo del rey se queda con los vivos.'],
    ['alfonso', 'Dame unas horas, señora. Tengo que corregir un papel, y después voy contigo.'],
    ['hollow', 'Te espero en la puerta, rey. Nadie me había dicho nunca que venía conmigo.'],
  ],
  'final': [
    ['rider', 'Señor, vengo de Salamanca. Sancho se sentó en la cama y pidió agua. Los médicos no lo entienden.'],
    ['alfonso', 'Beatriz, busca el papel donde maldije a tu hermano. Tacha la maldición.'],
    ['beatriz', '¿Qué escribo en su lugar, padre?'],
    ['alfonso', 'Escribe que Sancho es mi hijo.'],
    ['beatriz', 'Mi padre murió el cuatro de abril de 1284. Yo le tenía la mano.'],
    ['beatriz', 'La crónica dice que el rey perdonó a Sancho. No dice por qué, y a mí nadie me lo preguntó.'],
    ['tide', 'Uno de mis cráteres lleva el nombre del rey Alfonso. Se ve desde la Tierra.'],
    ['beatriz', 'Guarda las cartas. Otras personas van a venir de noche a tu mesa, y cada una va a pedir unos días para alguien.'],
  ],
  
  'nuno-antes': [
    ['beatriz', 'Padre, don Nuño de Lara está sentado a la mesa. Murió hace nueve años, cerca de Écija.'],
    ['nuno', 'Rey, casi todos mis hombres murieron conmigo ese día. Quiero ganar unos días de vida para ellos.'],
  ],
  'nuno-despues': [
    ['nuno', 'Ganaste. Yo ataco siempre de frente, y así les enseñé a pelear a mis hombres.'],
    ['alfonso', 'Una vez me dejaste, Nuño, y al año siguiente volviste. No lo olvidé.'],
  ],
  'hermes-antes': [
    ['hermes', 'Una vez jugué con la Luna y le gané un poco de su luz. Con esa luz hice cinco días.'],
    ['hermes', 'Una madre los necesitaba para tener a sus hijos. Esta noche quiero un día más, para otra madre.'],
  ],
  'hermes-despues': [
    ['hermes', 'Ganaste. Yo prefiero irme antes de un combate, y esta noche me quedé demasiado.'],
    ['hermes', 'La Luna viene después de mí. Por favor, no le digas que estuve aquí.'],
  ],
  'dice-antes': [
    ['dice', 'El rey me puso al comienzo de su libro de juegos. Allí digo que la suerte vale más que la inteligencia.'],
    ['dice', 'Quiero ganar unos días para mí. Mañana los apuesto todos en otra mesa.'],
  ],
  'dice-despues': [
    ['dice', 'Ganaste, y no fue solo por suerte. Yo te vi pensar cada carta.'],
    ['alfonso', 'Para los dados hace falta suerte, maestro, y para el ajedrez, inteligencia. Este juego necesita las dos.'],
  ],
  'pupil-antes': [
    ['pupil', 'Éramos siete alumnos en una cueva de Salamanca, y el maestro era el diablo. Al final, uno tenía que quedarse con él.'],
    ['pupil', 'Yo me escapé, pero el diablo se quedó con mi sombra. Necesito unos días para ir a buscarla.'],
  ],
  'pupil-despues': [
    ['pupil', 'Ganaste. Acerca la vela y mira la pared. Tu sombra sigue ahí.'],
    ['pupil', 'Cuídala. Yo no sabía que iba a extrañar la mía.'],
  ],
  'rampsinitos-antes': [
    ['rampsinitos', 'Yo bajé vivo a la casa de los muertos y jugué a los dados con su reina. Volví con un paño de oro.'],
    ['rampsinitos', 'Un sacerdote hace ahora ese camino con los ojos vendados. Quiero ganar unos días para él.'],
  ],
  'rampsinitos-despues': [
    ['rampsinitos', 'Ganaste. La reina de los muertos también va a venir a esta mesa.'],
    ['rampsinitos', 'Conmigo jugó limpio. Unas veces ganó ella y otras gané yo, y después me dejó volver.'],
  ],
  'fernando-antes': [
    ['beatriz', 'Padre, mi hermano Fernando está en la puerta. Murió hace nueve años.'],
    ['fernando', 'Padre, mis dos hijos eran pequeños cuando me morí. Quiero ganar unos días para estar con ellos.'],
    ['alfonso', 'Siéntate cerca, hijo. Ya casi no veo, y quiero oírte jugar.'],
  ],
  'fernando-despues': [
    ['fernando', 'Ganaste, padre. Guarda bien esos días. Muy pronto los va a necesitar uno de mis hermanos.'],
    ['alfonso', '¿Cuál de ellos, Fernando?'],
  ],
};
const NIGHT = { tide: 'marea', clock: 'reloj', hollow: 'reina' };

export function chapters(tale, stop) {
  const at = (b, n) => { const i = SEATS.indexOf(n.split('-')[0]); return i < 0 ? ROAD.indexOf(b) : i; }; 
  const kept = (b, names) => names.filter(n => tale.told.includes(n) || stop > at(b, n) && !n.endsWith('derrota'));
  const own = k => Object.keys(SCENES).filter(n => n.startsWith(k + '-')), of = (b, ...first) => [...SEATS.slice(ROAD.indexOf(b) - 2, ROAD.indexOf(b)).flatMap(own), ...first, ...own(NIGHT[b])];
  return [[TALES.intro], ...[['tide', of('tide')], ['clock', of('clock')], ['hollow', of('hollow', 'salamanca')], ['hollow', ['final'], TALES.end]].map(([b, names, title]) => [title || TALES[b], kept(b, names), title ? 'beatriz' : b]).filter(([, names]) => names.length)];
}

const SPEAKS_AT = { clock: 5, hollow: 4 };
export const newTale = () => ({ told: [] });

export const untold = tale => !tale.told.includes('intro');
export function tell(tale, ...names) { for (const n of names) if (!tale.told.includes(n)) tale.told.push(n); }
const due = (tale, ...names) => names.filter(n => SCENES[n] && !tale.told.includes(n));

export const before = (tale, boss, guest) => guest ? due(tale, `${guest}-antes`) : boss ? due(tale, ...(boss === 'hollow' ? ['salamanca'] : []), `${NIGHT[boss]}-antes`) : [];
export const during = (tale, boss, score) => score >= (SPEAKS_AT[boss] ?? Infinity) ? due(tale, `${NIGHT[boss]}-duelo`) : [];

export const after = (tale, boss, won, guest) => guest ? (won ? due(tale, `${guest}-despues`) : []) : !boss ? [] : won ? due(tale, `${NIGHT[boss]}-despues`, ...(boss === 'hollow' ? ['final'] : [])) : due(tale, `${NIGHT[boss]}-derrota`);
