



import { HEAT_MAX } from './sim.js';


export const SFX_TAKES = Object.freeze({
  bounce: 4, wall: 3, bell: 4, cloud: 3, spring: 3, crumble: 3, spark: 4, regain: 2, heat: 3, flare: 3, blaze: 3,
  hit: 3, lantern: 2, fail: 1, clear: 1,
});
export const SFX_NAMES = Object.freeze(Object.keys(SFX_TAKES));


export const UI_TAKES = Object.freeze({ focus: 3, select: 3, back: 2, start: 1, pause: 1, tick: 3, star: 3 });
export const UI_NAMES = Object.freeze(Object.keys(UI_TAKES));



const HEAT_SEMITONES = 5;


export function cueFor(ev) {
  switch (ev.type) {
    case 'bounce': {
      if (ev.ledge === 'bell') return { cue: 'bell', rate: 1 };
      if (ev.ledge === 'cloud') return { cue: 'cloud', rate: 1 };
      const h = Math.max(0, Math.min(HEAT_MAX, ev.heat || 0)) / HEAT_MAX;
      return { cue: 'bounce', rate: 2 ** ((h * HEAT_SEMITONES) / 12) };
    }
    case 'spark': return { cue: ev.regained ? 'regain' : 'spark', rate: 1 };
    case 'spring': case 'wall': case 'crumble': case 'heat': case 'flare': case 'blaze': case 'hit': case 'lantern':
    case 'fail': case 'clear':
      return { cue: ev.type, rate: 1 };
    default: return null;
  }
}




export const MUSIC_DUCK = Object.freeze({
  clear: Object.freeze({ depth: 0.3, ms: 2200 }),
  fail: Object.freeze({ depth: 0.25, ms: 2600 }),
});


export function musicDuckFor(action) {
  return Object.prototype.hasOwnProperty.call(MUSIC_DUCK, action) ? MUSIC_DUCK[action] : null;
}


export function followSound(music, soundOn) {
  if (!music) return false;
  if (music.isOn() !== !!soundOn) music.setOn(!!soundOn);
  return music.isOn();
}


const PER_FRAME = 1;


export function cuesFor(events) {
  const out = [];
  const seen = new Map();
  for (const ev of events) {
    const c = cueFor(ev);
    if (!c) continue;
    const n = seen.get(c.cue) || 0;
    if (n >= PER_FRAME) continue;
    seen.set(c.cue, n + 1);
    out.push(c);
  }
  return out;
}
