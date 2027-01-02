

import { LINES } from './lines.js';
import { MISSIONS } from './sim/missions.js';


export const readMs = (text) => 1600 + 48 * text.length;
const GAP_MS = 350;
const FRIEND_FROM = 5; 


export function linesFor(id, part, turn = 0) {
  if (id === 'war') { const calls = LINES.war[part]; return [calls[turn % calls.length]]; }
  if (part !== 'lost') return LINES[id]?.[part] || [];
  const at = MISSIONS.findIndex((m) => m.id === id);
  const can = LINES.lost.filter(([who]) => who !== 'VANE' || at >= FRIEND_FROM);
  return [can[turn % can.length]];
}

export const sideOf = (who, id) => Number(who === 'PYRE' || (who === 'VANE' && MISSIONS.findIndex((m) => m.id === id) < FRIEND_FROM));


export const voicesFor = (id) => [LINES.war, LINES[id] || {}].flatMap((parts) => Object.values(parts).flat()).map((l) => l[2]).filter(Boolean);


export function createRadio(show, { speaking = () => false } = {}) {
  let list = []; let on = null; let left = 0; let calling = false;
  const next = () => { calling = false; on = list.shift() || null; left = on ? readMs(on[1]) : 0; show(on); };
  return {
    say(lines) { list.push(...lines); if (!on && left <= 0) next(); },
    

    call(line, grave = false) {
      if (!grave && (on || list.length)) return false;
      if (on && !calling) list.unshift(on);
      on = line; calling = true; left = readMs(line[1]); show(on);
      return true;
    },
    
    clear() { list = []; on = null; calling = false; left = 0; show(null); },
    
    skip() { if (on) next(); },
    tick(ms) {
      if (left <= 0) return;
      left -= ms; if (left > 0) return;
      if (on && speaking()) { left = 1; return; }
      if (on && list.length) { on = null; left = GAP_MS; show(null); } else next();
    },
    get busy() { return !!on || list.length > 0; },
    get on() { return on; },
  };
}
