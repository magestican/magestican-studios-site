












import { BLOWS, heldLow, latchHold } from '../creatures/latchHold.js';

export { BLOWS };








export const KICK = Object.freeze({
  free: 0.2, fists: Object.freeze([0.33, 0.12, 1.54]),
  clip: 'kick', out: 0.45, time: 0.75, toe: Object.freeze({ fwd: 1.18, up: 0.88, side: -0.12 }),
});


export const LAST_RATE = 1.3;
export const STAY = 0.09;

const SHORTEST = 0.1;


export function blowFrom(phase, loop) {
  const ahead = BLOWS.map((b) => (((b - phase) % 1) + 1) % 1).sort((a, b) => a - b);
  const share = ahead.find((s) => (s * loop) / LAST_RATE >= SHORTEST) ?? ahead[0] + 1;
  const out = (share * loop) / LAST_RATE;
  return { clip: 'boot', out, time: out + STAY, phase, loop };
}


export const shakeOff = (low, phase, loop) => (low ? blowFrom(phase, loop) : KICK);


export const blowPhase = (off, t) => (off.phase + (Math.min(t, off.out) * LAST_RATE) / off.loop) % 1;








export const heldLowNow = (kind, heightScale, off) => (off ? off.clip === 'boot' : heldLow(kind, heightScale));


const PULL = 0.1;

export const TAKE = 0.14;


export const NEAR = Object.freeze({ porker: 0.395, cow: 0.21 });










export function onItsWay(kind, off, from, u, body, room = Infinity, tall = 1, palms = null) {
  if (off.clip !== 'kick') return from;
  const k = Math.max(0, Math.min(1, u));
  const hen = kind === 'chicken';
  const near = hen ? body.near : (NEAR[kind] ?? 0.42);
  
  const grip = Math.max(from.grip, Math.min(KICK.toe.fwd * tall + near, room));
  if (hen) {
    
    const inFists = (p) => { const h = latchHold(kind, 1, 0, body, p); return { ...h, grip: Math.max(h.grip, from.grip - PULL) }; };
    const t = k * off.out;
    if (t < off.free) {
      const at = inFists(palms || [off.fists, off.fists]);
      const s = Math.min(1, t / TAKE);
      const w = s * s * (3 - 2 * s);
      return { grip: from.grip + (at.grip - from.grip) * w, y: from.y + (at.y - from.y) * w, side: from.side + (at.side - from.side) * w };
    }
    
    const at = inFists([off.fists, off.fists]);
    const air = off.out - off.free;
    const f = (t - off.free) / air;
    const arc = 4.9 * air * air * f * (1 - f);
    const mix = (a, b) => a + (b - a) * f;
    return { grip: mix(at.grip, Math.max(at.grip, grip)), y: mix(at.y, KICK.toe.up * tall - body.mid) + arc, side: mix(at.side, KICK.toe.side * tall) };
  }
  
  const s = 1 - (1 - k) * (1 - k);
  return { grip: from.grip + (grip - from.grip) * s, y: from.y, side: from.side };
}
