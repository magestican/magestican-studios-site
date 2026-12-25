

import { workOnFace } from './digging.js';

export const HELP = { cut: 1.2, act: 0.6, rest: 2, brisk: 2, bite: 0.8 }; 


export const atWork = (a) => !!a.act || a.state === 'cut' || a.state === 'bite';


export function help(c, a) {
  if (a.act) {
    const mate = a.act.with ? c.ants.find((o) => o.id === a.act.with) : null;
    const waits = a.act.kind === 'pass' && ![a, mate].some((o) => o?.act?.done); 
    for (const o of [a, mate]) if (o?.act) {
      const { act } = o;
      act.t = Math.min(act.t, Math.max(waits ? act.span / 2 - 0.01 : 0.05, act.t - HELP.act));
    }
    return 'act';
  }
  if (a.state === 'cut') { a.wait = Math.max(0, a.wait - HELP.cut); return 'cut'; }
  if (a.state === 'bite') { workOnFace(c, a, HELP.bite); return 'bite'; }
  if (a.zone === 'leaf') { const under = c.ants.find((o) => o.id === a.on); if (under) under.brisk = c.t + HELP.brisk; return 'walk'; } 
  if (a.state === 'rest' && !a.path) a.wait = Math.min(a.wait, Math.max(0.1, a.wait - HELP.rest));
  a.brisk = c.t + HELP.brisk;
  return 'walk';
}
