


























import { progressAt, routeLength } from './level.js';

export const TELLS = Object.freeze(['lamps', 'far', 'steps', 'voice', 'air']);



export const TENSION = Object.freeze({
  1: ['far', '(lamps)', 'lamps'],                                
  2: ['air', 'steps', '(steps)', 'lamps'],                       
  3: ['voice', '(far)', 'far', 'lamps'],                         
  5: ['air', 'far', '(steps)', 'voice', 'steps'],                
  6: ['lamps', '-', '(far)', 'far', 'air'],                      
  7: ['steps', '-', '(air)', 'lamps', 'far'],                    
  9: ['steps', '-', '(far)', 'far', '-', 'lamps'],               
  10: ['air', '-', '(steps)', '-', '-', 'far'],                  
  11: ['voice', '(air)', 'air', '-', '-', '-'],                  
});

export const DREAD = Object.freeze({
  hush: [3, 6],         
  lead: [8, 11],        
  settle: 8,            
  falseWait: 7,         
  afterFalse: 7,        
  clear: 6,             
  clearHazard: 5,       
  hushSeconds: 1.2,     
  lateReal: 0,          
                        
  opening: [2.5, 5],    
  pace: 2.7,            
  justShort: 1,         
  lateFalse: 3,         
  before: 6,            
  fair: 3.5,            
  keep: 15,             
  musicOut: 2,          
  musicIn: 6,           
  shutHush: 0.45,       
  shutLamps: 0.55,      
  shutIn: 3,            
  shutOut: 0.4,         
  airLow: 0.35,         
  patience: 20,         
  rest: 1.5,            
                        
  restLate: 0.5,        
});

const parse = (s) => (s[0] === '(' ? { tell: s.slice(1, -1), real: false } : { tell: s === '-' ? null : s, real: true });








export function approachesFor(plan, level, scenes, { beats = [], hazards = [] } = {}) {
  const lines = TENSION[level];
  if (!lines || !scenes.length) return { approaches: [], missing: [] };
  const parsed = lines.map(parse);
  const rest = plan.rooms.find((m) => m.kind === 'safe');
  const door = rest ? progressAt(plan, rest.door.x, rest.door.z) : null;
  const [hushMin, hushMax] = DREAD.hush; const [leadMin, leadMax] = DREAD.lead;
  const approaches = []; const missing = [];
  let i = 0;                                                                
  let free = progressAt(plan, plan.start.x, plan.start.z) + DREAD.settle;   
  parsed.forEach((l, k) => {
    if (l.real) {
      const sc = scenes[i];
      if (l.tell) {
        const room = sc.at - free;
        if (room < hushMin + leadMin) missing.push(lines[k]);
        else {
          const at = sc.at - Math.min(leadMax, room - hushMin);
          approaches.push({ tell: l.tell, scene: i, from: Math.max(free, at - hushMax), at, to: sc.at });
        }
      }
      free = sc.at + DREAD.settle;
      i += 1;
      return;
    }
    
    const next = scenes[i];
    const own = parsed[k + 1] && parsed[k + 1].tell ? hushMin + leadMin : 0;
    const last = (next ? next.at : routeLength(plan)) - own - DREAD.afterFalse - DREAD.falseWait;
    const clearAt = (at) => Math.min(
      99,
      ...beats.map((b) => Math.abs(b - at) - DREAD.clear),
      ...hazards.map((h) => Math.abs(h - at) - DREAD.clearHazard),
      ...(door === null ? [] : [Math.abs(door - at) - DREAD.clear]),
    );
    let best = null; let score = -1;
    for (let at = free + hushMin; at <= last; at += 0.5) {
      const off = clearAt(at);
      const alone = Math.min(off, at - free, last + DREAD.afterFalse - at);   
      if (off >= 0 && alone > score) { score = alone; best = at; }
    }
    if (best === null) { missing.push(lines[k]); return; }
    
    let late = best;
    while (late + 0.5 <= last && clearAt(late + 0.5) >= 0) late += 0.5;
    approaches.push({
      tell: l.tell, scene: null, from: Math.max(free, best - hushMax), at: best, to: best + DREAD.falseWait,
      late: Math.max(best + DREAD.lateFalse, late - hushMin),
    });
    free = best + DREAD.falseWait + DREAD.afterFalse;
  });
  return { approaches, missing };
}





export function createDread(approaches) {
  return { approaches, next: 0, phase: 'calm', t: 0, rest: 0, off: 0, music: 1, air: 1, shut: 0, clear: false, opening: false, kept: 0, played: [], dropped: [] };
}


export const holdingBreath = (d) => d.phase === 'hush' || d.phase === 'wait';

const lateAt = (a) => (a.scene === null ? a.late ?? a.at + DREAD.lateFalse : a.to - DREAD.lateReal);


export const sceneWaits = (d) => {
  if (!holdingBreath(d) || d.opening) return false;
  return d.approaches[d.next].scene === null ? d.clear : d.phase === 'hush' || d.t < DREAD.fair;
};
const toward = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));














export function stepDread(d, dt, ctx) {
  const n = { ...d, t: d.t + dt };
  const cues = [];
  const a = n.approaches[n.next];
  const end = (how) => {
    cues.push({ do: 'back' });
    n[how] = [...n[how], a.tell];
    n.next += 1; n.phase = 'rest'; n.t = 0; n.rest = 0; n.kept = 0; n.opening = false;
  };

  if (n.phase === 'rest') {
    if (!ctx.hold) {
      if (n.rest === 0) cues.push({ do: 'breath' });
      n.rest += dt;
      if (n.rest >= (a && ctx.here > a.from ? DREAD.restLate : DREAD.rest)) { n.phase = 'calm'; n.t = 0; }
    }
  } else if (n.phase === 'calm') {
    const [least, most] = DREAD.opening;
    if (a && ctx.opening >= least && ctx.opening <= most && n.music === 0 && ctx.here + DREAD.pace * ctx.opening > a.from - DREAD.justShort) {
      n.phase = 'wait'; n.t = 0; n.opening = true;     
      cues.push({ do: 'tell', tell: a.tell, real: true });
    } else if (a && ((a.scene !== null && ctx.scene > a.scene) || ctx.here > lateAt(a))) {
      
      n.dropped = [...n.dropped, a.tell]; n.next += 1; n.kept = 0;
    } else if (a && ctx.here >= a.from && !ctx.hold) { n.phase = 'hush'; n.t = 0; }
  } else if (n.opening) {
    if (!ctx.opening) end('played');
  } else {
    const started = a.scene !== null && ctx.scene > a.scene;
    
    if (!started && ctx.hold && n.phase === 'hush') { n.phase = 'calm'; n.t = 0; }   
    else if (started ? ctx.burst : ctx.hold) end(started || (n.phase === 'wait' && n.t >= DREAD.fair) ? 'played' : 'dropped');
    else if (!started && n.t >= DREAD.patience) end('dropped');
    else if (a.scene === null && n.phase === 'wait' && ctx.here >= n.off) end('played');
    else if (!started && n.phase === 'hush' && n.t >= DREAD.hushSeconds && ctx.here >= a.at) {
      n.phase = 'wait'; n.t = 0; n.off = ctx.here + DREAD.falseWait;
      cues.push({ do: 'tell', tell: a.tell, real: a.scene !== null });
    }
  }

  
  
  const b = n.approaches[n.next];
  
  
  
  
  const near = (n.phase === 'calm' || n.phase === 'rest') && !!b && ctx.here >= b.from - DREAD.before && ctx.here <= lateAt(b);
  n.clear = !!b && (n.phase === 'hush' || (n.phase === 'wait' && n.t < DREAD.fair) || (near && n.kept < DREAD.keep));
  if (near && !ctx.hold) n.kept += dt;

  const ours = holdingBreath(n);
  const quiet = ours || !!ctx.opening;
  const air = !quiet ? 1 : (ours && n.phase === 'wait' && a.tell === 'air' ? 0 : DREAD.airLow);
  const pace = dt / (quiet ? DREAD.musicOut : DREAD.musicIn);
  n.music = toward(n.music, quiet ? 0 : 1, pace);
  n.air = toward(n.air, air, pace);
  const shut = !quiet ? 0 : (n.phase === 'hush' ? DREAD.shutHush
    : ours && a.tell === 'lamps' ? DREAD.shutLamps : 1);
  n.shut = toward(n.shut, shut, dt / (shut < n.shut ? DREAD.shutOut : DREAD.shutIn));
  return { d: n, cues };
}

export const LAMPS = Object.freeze({ ahead: [1.5, 18], apart: 0.45, dark: 0.06, max: 6 });






export function lampOrder(lamps, here) {
  return lamps.filter((l) => l.p >= here + LAMPS.ahead[0] && l.p <= here + LAMPS.ahead[1])
    .sort((a, b) => a.p - b.p).slice(0, LAMPS.max).reverse()
    .map((l, k) => ({ i: l.i, when: k * LAMPS.apart }));
}
