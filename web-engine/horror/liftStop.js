









export const LIFT_STOP = Object.freeze({
  dip: 1.9, stop: 4,                             
  steps: Object.freeze([1.4, 2.1, 2.8, 3.4]),    
  blows: Object.freeze([4.5, 5.4]), tear: 6.2,
  through: 0.8,       
  patience: 4.5,      
  slam: 0.35,         
  lamp: 0.9, on: 1.3, 
});

export const createStop = (done = false) => ({ phase: done ? 'done' : 'idle', t: 0, said: [] });


export const ridesOn = (s) => s.phase === 'idle' || s.phase === 'warn' || s.phase === 'done';

export const canBeShot = (s) => s.phase === 'inside' && s.t >= LIFT_STOP.through;


export function hatchBent(s) {
  if (s.phase === 'idle' || s.phase === 'warn') return 0;
  if (s.phase !== 'moment') return 1;
  return LIFT_STOP.blows.filter((b) => s.t >= b).length * 0.09;
}


export function reachOf(s) {
  const ease = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
  if (s.phase === 'inside') return ease(s.t / LIFT_STOP.through);
  if (s.phase === 'out') return 1 - ease(s.t / LIFT_STOP.slam);
  return 0;
}






export function stepStop(s, dt, { ride = null, coop = false, hit = false } = {}) {
  if (s.phase === 'done') return { s, cues: [] };
  const L = LIFT_STOP; const n = { ...s, t: s.t + dt }; const cues = [];
  const go = (phase) => { n.phase = phase; n.t = 0; };
  const once = (cue, when) => { if (when && !n.said.includes(cue)) { n.said = [...n.said, cue]; cues.push(cue); } };
  if (n.phase === 'idle') {
    
    if (ride !== null && coop) go('done');
    else if (ride !== null && ride >= L.dip) { go('warn'); once('dip', true); }
  } else if (n.phase === 'warn') {
    if (ride === null || coop) go('done');
    else if (ride >= L.stop) { go('moment'); once('stop', true); }
  } else if (n.phase === 'moment') {
    L.steps.forEach((t, i) => once(`step${i + 1}`, n.t >= t));
    L.blows.forEach((t, i) => once(`blow${i + 1}`, n.t >= t));
    if (n.t >= L.tear) { go('inside'); once('tear', true); }
  } else if (n.phase === 'inside') {
    const shot = hit && canBeShot(n);
    once('hurt', shot);
    if (shot || n.t >= L.through + L.patience) { go('out'); once('slip', true); }
  } else if (n.phase === 'out') {
    once('slam', n.t >= L.slam); once('lamp', n.t >= L.lamp);
    if (n.t >= L.on) { go('done'); once('over', true); }
  }
  return { s: n, cues };
}
