

import { TALES } from './text.js';
import { ROAD } from '../rules/purse.js';
import { SEATS } from '../rules/guests.js';

export const SCENES = {
  'marea-antes': [
    ['beatriz', 'El río creció esta noche y el agua ha entrado en el patio. La Luna os aguarda ya, sentada a la mesa.'],
    ['tide', 'Hace mucho tiempo perdí en un juego parte de mi luz. De aquella luz se hicieron cinco días.'],
    ['alfonso', 'Siete días os pido yo, Luna.'],
    ['tide', 'Ganadlos, rey. Cada tres turnos, mi marea devolverá a su base al campeón más débil de cada santuario.'],
  ],
  'marea-derrota': [
    ['beatriz', 'La Luna venció esta noche, mas mi padre vive todavía. Poned otra vez las cartas en la mesa.'],
  ],
  'marea-despues': [
    ['tide', 'Habéis vencido. Yo le otorgo al rey sus siete días. También el Tiempo y la reina de los muertos han de otorgarlos.'],
    ['alfonso', 'En siete días recobro yo dos villas. Hija, mandad ensillar los caballos.'],
    ['beatriz', 'Cuatro caballos nos quedan, padre. Los demás se los llevó Sancho.'],
    ['alfonso', 'Entonces empezaré por los caballos.'],
  ],
  'reloj-antes': [
    ['beatriz', 'Hay un niño sentado a la mesa, con un reloj en las manos. Dice que él es el Tiempo.'],
    ['clock', '¡Mucho me place este juego! Cada tres turnos, los dos santuarios cambiarán de lugar.'],
    ['alfonso', '¿Y quién los vuelve a su sitio, mozo?'],
    ['clock', 'Nadie, señor. Yo nunca tuve que ordenar nada.'],
  ],
  'reloj-duelo': [
    ['clock', 'Rey, sesenta y dos años habéis vivido. ¿Cuántos de esos días disteis a vuestro hijo?'],
    ['alfonso', 'Un reino le iba a dejar.'],
    ['clock', 'No os pregunté por el reino. Os pregunté por los días.'],
  ],
  'reloj-derrota': [
    ['beatriz', 'Venció el niño, y mi padre no quiso cenar. Repartid otra vez las cartas.'],
  ],
  'reloj-despues': [
    ['clock', 'Habéis vencido. También yo le doy al rey sus siete días. ¡Mas el reloj me lo llevo!'],
    ['alfonso', 'Hija, ¿qué edad tenía Sancho cuando aprendió a montar a caballo?'],
    ['beatriz', 'No lo sé, padre. Yo vivía ya en Portugal. Pensé que vos lo sabríais.'],
  ],
  'salamanca': [
    ['rider', 'Mi señor, de Salamanca vengo. Vuestro hijo don Sancho está muy enfermo, y los físicos ya no esperan salvarlo.'],
    ['beatriz', '¿Quién vela a mi hermano?'],
    ['rider', 'Doña María, su mujer. Tres noches lleva sin dormir.'],
    ['alfonso', 'Hija, encended las velas. Esta noche jugamos.'],
  ],
  'reina-antes': [
    ['hollow', 'A buscar al rey he venido. Después iré a Salamanca, a buscar a su hijo.'],
    ['beatriz', 'Llena está ya vuestra casa de muertos, señora. ¿Para qué queréis a mi hermano?'],
    ['hollow', 'Llena está mi casa, y nadie me habla. Todos vinieron a la fuerza.'],
    ['hollow', 'Cuando caiga un campeón en un santuario, los míos que allí estén ganarán 1 de poder.'],
  ],
  'reina-duelo': [
    ['alfonso', 'Seguid jugando, mas otro ha de ser el premio. Los siete días serán para Sancho.'],
    ['beatriz', 'Padre, sin esos días moriréis antes del domingo.'],
    ['alfonso', 'El niño del reloj me preguntó cuántos días di a mi hijo. Siete le doy.'],
    ['hollow', 'Vuestro hijo os quitó la corona, rey.'],
    ['alfonso', 'Y yo lo maldije por escrito. Jugad.'],
  ],
  'reina-derrota': [
    ['beatriz', 'La reina ha vencido, mas aún no parte para Salamanca. Repartid presto, os lo ruego.'],
  ],
  'reina-despues': [
    ['hollow', 'Habéis vencido. No iré a Salamanca. El hijo del rey se queda con los vivos.'],
    ['alfonso', 'Dadme unas horas, señora. Un escrito he de enmendar, y después iré con vos.'],
    ['hollow', 'En la puerta os aguardo, rey. Nadie me había dicho nunca que vendría conmigo.'],
  ],
  'final': [
    ['rider', 'Mi señor, de Salamanca vengo. Don Sancho se sentó en la cama y pidió agua. Los físicos no lo entienden.'],
    ['alfonso', 'Hija, traed el escrito en que maldije a vuestro hermano. Tachad la maldición.'],
    ['beatriz', '¿Y qué he de escribir en su lugar, padre?'],
    ['alfonso', 'Escribid que Sancho es mi hijo.'],
    ['beatriz', 'Murió mi padre el cuatro de abril de 1284. Yo le tenía la mano.'],
    ['beatriz', 'Dice la crónica que el rey perdonó a Sancho. No dice por qué, y a mí nadie me lo preguntó.'],
    ['tide', 'Un valle redondo de mi rostro lleva el nombre del rey Alfonso. Desde la Tierra podéis verlo.'],
    ['beatriz', 'Guardad las cartas. Otras gentes vendrán de noche a vuestra mesa, y cada una os pedirá unos días para alguien.'],
  ],
  
  'nuno-antes': [
    ['beatriz', 'Padre, don Nuño de Lara está sentado a la mesa. Nueve años ha que murió, cerca de Écija.'],
    ['nuno', 'Rey, casi toda mi hueste murió conmigo aquel día. Unos días de vida quiero ganar para ellos.'],
  ],
  'nuno-despues': [
    ['nuno', 'Habéis vencido. Yo acometo siempre de frente. Así enseñé a pelear a mis hombres, y así murieron.'],
    ['alfonso', 'Una vez me dejasteis, don Nuño, y al año siguiente volvisteis. No lo he olvidado.'],
  ],
  'hermes-antes': [
    ['hermes', 'Una vez jugué con la Luna y le gané un poco de su luz. Con aquella luz hice cinco días.'],
    ['hermes', 'Una madre los había menester para dar a luz a sus hijos. Esta noche busco un día más, para otra madre.'],
  ],
  'hermes-despues': [
    ['hermes', 'Habéis vencido. Yo suelo irme antes de la pelea, y esta noche me quedé demasiado.'],
    ['hermes', 'La Luna viene detrás de mí. Hacedme merced y no le digáis que estuve aquí.'],
  ],
  'dice-antes': [
    ['dice', 'Al comienzo de su libro de juegos me puso el rey. ¡Allí digo yo que más vale suerte que seso!'],
    ['dice', 'Unos días quiero ganar para mí. ¡Y mañana, vive Dios, los apuesto todos en otra mesa!'],
  ],
  'dice-despues': [
    ['dice', 'Habéis vencido, y no solo por suerte. Bien os vi pensar cada carta.'],
    ['alfonso', 'Suerte piden los dados, maestro, y seso pide el ajedrez. Este juego pide las dos cosas.'],
  ],
  'pupil-antes': [
    ['pupil', 'Siete éramos en una cueva de Salamanca, y el maestro era el diablo. Al acabar, uno había de quedarse con él.'],
    ['pupil', 'Yo escapé, mas el diablo se quedó con mi sombra. Unos días he menester para ir a buscarla.'],
  ],
  'pupil-despues': [
    ['pupil', 'Habéis vencido. Acercad la vela y mirad la pared. Vuestra sombra sigue ahí.'],
    ['pupil', 'Cuidad de ella. Yo no sabía cuánto iba a echar de menos la mía.'],
  ],
  'rampsinitos-antes': [
    ['rampsinitos', 'Vivo bajé yo a la casa de los muertos, y jugué a los dados con su reina. Con un paño de oro volví.'],
    ['rampsinitos', 'Un sacerdote anda ahora ese camino con los ojos vendados. Unos días quiero ganar para él.'],
  ],
  'rampsinitos-despues': [
    ['rampsinitos', 'Habéis vencido. También la reina de los muertos ha de venir a esta mesa.'],
    ['rampsinitos', 'Conmigo jugó limpio. Unas veces venció ella y otras vencí yo, y después me dejó volver.'],
  ],
  'fernando-antes': [
    ['beatriz', 'Padre, mi hermano Fernando está a la puerta. Nueve años ha que murió.'],
    ['fernando', 'Padre, mis dos hijos eran pequeños cuando yo morí. Unos días quiero ganar para estar con ellos.'],
    ['alfonso', 'Siéntate cerca, hijo mío. Apenas veo ya, y quiero oírte jugar.'],
  ],
  'fernando-despues': [
    ['fernando', 'Habéis vencido, padre. Guardad bien esos días. Muy pronto los habrá menester uno de mis hermanos.'],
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
