
import { CARDS } from '../rules/cards.js';

const FALLS = { jelly: 'jelly-rule', moth: 'moth-rule' }, RULES = { bell: 'bell-draw' }; 
const NO_RULE = ['giant', 'bud']; 
const golden = (name, gold) => gold ? [name, 'gold'] : [name];

export const voice = (card, gold = false) => golden(CARDS[card].type === 'unit' ? `${card}-in` : `${card}-rule`, gold);
export const rule = (card, gold = false) => NO_RULE.includes(card) ? [] : golden(RULES[card] || `${card}-rule`, gold);
export const fall = card => FALLS[card] || `${card}-fall`;

export const arrive = (card, gold = false) => [...(CARDS[card].token ? [] : ['card-land']), ...voice(card, gold)];
export const gem = (mine, score) => mine ? `gem-${score}` : 'gem-his';
export const turn = mine => mine ? 'turn-mine' : 'turn-his';
export const take = mine => mine ? 'take-mine' : 'take-his';
export const boss = name => `boss-${name}`;

export const PLAIN = ['card-draw', 'card-move', 'strike', 'hit', 'grow', 'energy', 'energy-break', 'giant-rest', 'giant-wake', 'showdown', 'notyet', 'win', 'loss', 'button', 'back', 'start', 'look', 'no', 'pack-tear', 'pack-out', 'flip', 'flip-gold', 'new', 'melt', 'coins', 'room'];

export const speaks = name => /^(?!card-)[a-z]+-(in|rule|fall|draw|rest|wake)$/.test(name) || name.startsWith('boss-');

export const aria = (where, boss = null) => where === 'duel' ? [boss ? 'la-porta' : 'due-rive'] : where === 'pack' ? ['sette-lumi', 'hook'] : ['sette-lumi'];
export const ARIAS = ['sette-lumi', 'due-rive', 'la-porta'];
