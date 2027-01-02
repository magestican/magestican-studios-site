


import { BEAT, COUNT, placing } from './sim/setup.js';
import { TICKS, sec } from './sim/data.js';

export const GO = sec(0.9); 
const FROM = 3;


export function counted(b) {
  if (b.setup) return placing(b) ? null : Math.max(1, Math.min(FROM, Math.ceil(b.setup.left / BEAT)));
  return b.stood && b.tick < GO ? 'go' : null;
}

export const secondsLeft = (b) => (placing(b) ? Math.ceil((b.setup.left - COUNT) / TICKS) : null);


export function createStart(show) {
  let shown = null; let of = null;
  const put = (v) => { if (v !== shown) { shown = v; show(v); } };
  return {
    look(b) { of = b; put(counted(b)); },
    clear() { of = null; put(null); },
    
    get holds() { return !!of?.setup; },
  };
}
