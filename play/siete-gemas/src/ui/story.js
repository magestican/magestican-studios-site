

import { BOSS, TALES } from './text.js';
import { ROAD } from '../rules/purse.js';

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
};
const NIGHT = { tide: 'marea', clock: 'reloj', hollow: 'reina' };

export function chapters(tale, stop) {
  const beaten = b => stop > ROAD.indexOf(b), kept = (b, names) => names.filter(n => tale.told.includes(n) || beaten(b) && !n.endsWith('derrota'));
  const of = k => Object.keys(SCENES).filter(n => n.startsWith(k + '-'));
  return [[TALES.intro], ...[['tide', of('marea')], ['clock', of('reloj')], ['hollow', ['salamanca', ...of('reina')]], ['hollow', ['final'], TALES.end]].map(([b, names, title]) => [title || BOSS[b], kept(b, names), title ? 'beatriz' : b]).filter(([, names]) => names.length)];
}

const SPEAKS_AT = { clock: 5, hollow: 4 };
export const newTale = () => ({ told: [] });

export const untold = tale => !tale.told.includes('intro');
export function tell(tale, ...names) { for (const n of names) if (!tale.told.includes(n)) tale.told.push(n); }
const due = (tale, ...names) => names.filter(n => SCENES[n] && !tale.told.includes(n));

export const before = (tale, boss) => boss ? due(tale, ...(boss === 'hollow' ? ['salamanca'] : []), `${NIGHT[boss]}-antes`) : [];
export const during = (tale, boss, score) => score >= (SPEAKS_AT[boss] ?? Infinity) ? due(tale, `${NIGHT[boss]}-duelo`) : [];
export const after = (tale, boss, won) => !boss ? [] : won ? due(tale, `${NIGHT[boss]}-despues`, ...(boss === 'hollow' ? ['final'] : [])) : due(tale, `${NIGHT[boss]}-derrota`);
