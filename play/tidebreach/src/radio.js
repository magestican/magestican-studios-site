


import { LINES } from './lines.js';
import { MISSIONS } from './sim/missions.js';


export const readMs = (text) => 1600 + 48 * text.length;

const BATCH = 62;
const GOES_ON = /^(and a half|in|out|up|down|back|off|away|over) /; 
const CLINGS = /(^|[ ])(before|when|which|half|a|an|the|to|of|and|or|that|who|in|on|at|for|with|so|my|your|his|our|Captain|General|Governor|Old|Amber|Far)$/;
export function batches(text) {
  if (text.length <= BATCH) return [text];
  let at = 0; let best = 1e9;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
    const head = text.slice(0, i); const cost = Math.abs(i - text.length / 2) - (/[.!?]$/.test(head) ? 60 : /,$/.test(head) ? 24 : 0) + (CLINGS.test(head) || GOES_ON.test(text.slice(i + 1)) ? 12 : 0) + (Math.min(i, text.length - i) < 12 ? 20 : 0);
    if (cost < best) { best = cost; at = i; }
  }
  return at ? [...batches(text.slice(0, at)), ...batches(text.slice(at + 1))] : [text];
}

const onMs = (text) => 800 + 48 * text.length;
const GAP_MS = 350;
const FRIEND_FROM = 5; 


export function linesFor(id, part, turn = 0) {
  if (id === 'war') { const calls = LINES.war[part]; return [calls[turn % calls.length]]; }
  if (part !== 'lost') return LINES[id]?.[part] || [];
  const at = MISSIONS.findIndex((m) => m.id === id);
  const can = LINES.lost.filter(([who]) => who !== 'REYES' || at >= FRIEND_FROM);
  return [can[turn % can.length]];
}

export const sideOf = (who, id) => Number(who === 'GRANT' || (who === 'REYES' && MISSIONS.findIndex((m) => m.id === id) < FRIEND_FROM));


export const hostile = ([who, text], id) => !!sideOf(who, id) || (who === 'HELEN' && text.startsWith('All Redcliff squads'));


const OFFICE = { HELEN: 'Chief strategist', HARRIS: 'General', PARKER: 'Pilot', MILLER: 'Mechanic', REYES: 'Enemy captain', GRANT: 'Enemy governor' };
const NAME = { HELEN: 'Helen, chief strategist', HARRIS: 'General Harris', PARKER: 'Parker, pilot', MILLER: 'Miller, mechanic', REYES: 'Captain Reyes, the enemy', GRANT: 'Governor Grant, the enemy' };
const surname = (who) => who[0] + who.slice(1).toLowerCase();

export const namedIn = (text) => Object.keys(NAME).filter((who) => new RegExp(`\\b${surname(who)}\\b`).test(text));

export const introduces = ([who, text]) => namedIn(text).includes(who);

export const titleOf = (who, id, met) => (!met.includes(who) ? OFFICE : who === 'REYES' && !sideOf(who, id) ? { REYES: 'Captain Reyes' } : NAME)[who];

export const stillMet = (met, story) => [...new Set([...metBy(story), ...met.filter((who) => NAME[who])])];

export const metBy = (story) => [...new Set(MISSIONS.slice(0, story).flatMap((m) => Object.values(LINES[m.id]).flat()).filter(introduces).map((l) => l[0]))];


export const nameOn = (l, id, met) => (hostile(l, id) && !sideOf(l[0], id) ? 'Helen, on the enemy radio' : titleOf(l[0], id, met));


export const voicesFor = (id) => [LINES.war, LINES[id] || {}].flatMap((parts) => Object.values(parts).flat()).map((l) => l[2]).filter(Boolean);



export function createRadio(show, { speaking = () => false, share = () => 1, stays = false } = {}) {
  let list = []; let on = null; let left = 0; let calling = false; let people = []; let parts = []; let at = 0;
  const last = () => stays && !list.length && at === parts.length - 1;
  const put = () => show(on, people, parts[at], !last());
  const begin = (line) => { on = line; parts = batches(line[1]); at = 0; left = readMs(parts[0]); put(); };
  const turn = () => { at += 1; left = onMs(parts[at]); put(); };
  
  const due = () => share() >= parts.slice(0, at + 1).join(' ').length / on[1].length;
  const join = (lines) => { people = [...new Set([...people, ...lines.map(([who]) => who)])]; };
  const next = () => { calling = false; const line = list.shift(); if (line) { begin(line); return; } on = null; left = 0; people = []; show(null, people); };
  return {
    
    say(lines) { if (!lines.length) return; list.push(...lines); join(lines); if (!on && left <= 0) next(); else if (on) put(); else show(null, people); },
    

    call(line, grave = false) {
      if (!grave && (on || list.length)) return false;
      if (on && !calling) list.unshift(on);
      calling = true; join([line]); begin(line);
      return true;
    },
    
    clear() { list = []; on = null; calling = false; left = 0; people = []; show(null, people); },
    
    unsay(lines) { if (lines.includes(on)) { list = list.filter((l) => !lines.includes(l)); next(); } else if (list.some((l) => lines.includes(l))) list = list.filter((l) => !lines.includes(l)); },
    
    skip() { if (!on || last()) return; if (at < parts.length - 1) turn(); else next(); },
    tick(ms) {
      if (left <= 0) return;
      const voiced = on && speaking(); left -= ms;
      if (voiced && at < parts.length - 1) { if (due()) turn(); else left = Math.max(left, 1); return; }
      if (left > 0) return;
      if (voiced) { left = 1; return; }
      if (on && at < parts.length - 1) { turn(); return; }
      if (last()) return;
      if (on && list.length) { on = null; left = GAP_MS; show(null, people); } else next();
    },
    get busy() { return !!on || list.length > 0; },
    get on() { return on; },
    
    get rest() { return [...(on && at < parts.length - 1 ? [on] : []), ...list]; },
  };
}
