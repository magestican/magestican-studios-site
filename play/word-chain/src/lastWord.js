



import { candidates } from '../../../web-engine/wordchain/wordchainBot.js';
import { isKiller, display } from '../../../web-engine/wordchain/wordchainDict.js';

export function wordThatFitted(dict, game) {
  if (!game?.over || !game.chain.length || game.reason === 'n') return null;
  const open = candidates(dict, game).filter((i) => dict.common.has(i) && !isKiller(dict, game.link, i));
  if (!open.length) return null;
  
  
  const least = /^\p{Script=Latin}/u.test(dict.words[open[0]]) ? 4 : 2;
  const size = (i) => dict.words[i].length + (dict.words[i].length < least ? 99 : 0);
  const best = open.reduce((a, b) => (size(b) < size(a) ? b : a));
  return display(dict, best);
}
