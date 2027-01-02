




import { ANSWERS } from './lines.js';



export const QUIET = { turn: 2.5, same: 9, order: 14, often: 40 };
const OFTEN = { taps: 5, within: 4 }; 


export function createAnswers({ random = Math.random } = {}) {
  let last = -99; let lastOrder = -99; let lastOften = -99; let who = null;
  const spoke = new Map(); const bags = new Map(); const before = new Map(); let taps = [];

  
  function next(kind, part) {
    const key = `${kind} ${part}`; const all = ANSWERS[kind][part];
    if (!bags.get(key)?.length) {
      const bag = all.map((_, i) => i); for (let i = bag.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (part === 'picked' && !before.has(key)) { bag.splice(bag.indexOf(0), 1); bag.push(0); }
      if (bag.at(-1) === before.get(key)) bag.unshift(bag.pop());
      bags.set(key, bag);
    }
    const i = bags.get(key).pop(); before.set(key, i); return all[i][1];
  }
  const say = (kind, part, now) => { last = now; who = kind; return next(kind, part); };
  
  const speaker = (kinds) => { const l = [...new Set(kinds)].filter((k) => ANSWERS[k]); const other = l.filter((k) => k !== who); const from = other.length ? other : l; return from[Math.floor(random() * from.length)]; };

  return {
    
    picked(kinds, now, busy = false) {
      const one = [...new Set(kinds)].sort().join(' ');
      taps = [...taps.filter((t) => t.kind === one && now - t.at < OFTEN.within), { kind: one, at: now }];
      if (busy || !kinds.length) return null;
      const kind = speaker(kinds); if (!kind) return null;
      if (taps.length >= OFTEN.taps && now - lastOften >= QUIET.often && now - last >= 1) { lastOften = now; taps = []; spoke.set(kind, now); return say(kind, 'often', now); }
      if (now - last < QUIET.turn || now - (spoke.get(kind) ?? -99) < QUIET.same) return null;
      spoke.set(kind, now); return say(kind, 'picked', now);
    },
    
    sent(kinds, now, busy = false) {
      if (busy || !kinds.length || now - last < QUIET.turn || now - lastOrder < QUIET.order) return null;
      const kind = speaker(kinds); if (!kind) return null;
      lastOrder = now; return say(kind, 'sent', now);
    },
    
    clear() { last = -99; lastOrder = -99; lastOften = -99; who = null; taps = []; spoke.clear(); bags.clear(); before.clear(); },
  };
}


export const answersFor = (kinds) => [...new Set(kinds)].flatMap((k) => Object.values(ANSWERS[k] || {}).flat()).map((l) => l[1]);
