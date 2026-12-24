









const TAU = Math.PI * 2;



export const REEL = Object.freeze({
  seconds: 0.45,
  start: 0.55,      
  peakAt: 0.13,     
  again: 0.4,       
  takes: 0.7,       
  full: 0.35,       
});


export const FRONT = Object.freeze({
  chicken: Object.freeze({
    reel: Object.freeze({ roll: 0.55, twist: 0.7, shift: 0.05, lift: 0.07, hop: 0.07, headRoll: 0.5, headYaw: 0.5, near: 0.7, far: 1.5 }),
    walk: Object.freeze({ roll: 0.10, twist: 0.10, shift: 0.01, arm: 0, out: 0.10, headRoll: 0 }),
    windup: Object.freeze({ up: Object.freeze([1.25, 1.05]), fore: 0, lift: 0.05, roll: 0, headRoll: 0, shake: 0.05, struck: 0.2 }),
  }),
  porker: Object.freeze({
    reel: Object.freeze({ roll: 0.36, twist: 0.55, shift: 0.05, lift: -0.035, hop: 0, headRoll: 0.42, headYaw: 0.35, near: 0.45, far: 1.1 }),
    walk: Object.freeze({ roll: 0.13, twist: 0.26, shift: 0.022, arm: 0.62, out: 0.16, headRoll: 0.10 }),
    windup: Object.freeze({ up: Object.freeze([1.3, 1.1]), headDrop: 0.055, fore: -0.7, lift: 0.05, roll: 0.05, headRoll: 0, shake: 0.05, struck: 0.25 }),
  }),
  cow: Object.freeze({
    reel: Object.freeze({ roll: 0.27, twist: 0.42, shift: 0.035, lift: -0.03, hop: 0, headRoll: 0.36, headYaw: 0.3, near: 0.35, far: 0.75 }),
    walk: Object.freeze({ roll: 0.12, twist: 0.18, shift: 0.02, arm: 0.32, out: 0.22, headRoll: 0.12 }),
    
    windup: Object.freeze({ up: Object.freeze([1.5, 0.5]), fore: -0.6, lift: 0.05, roll: 0.24, headRoll: -0.2, shake: 0.03, struck: 0.9 }),
  }),
});

export const NO_READ = Object.freeze({
  roll: 0, twist: 0, shift: 0, lift: 0, hop: 0, headRoll: 0, headYaw: 0, outL: 0, outR: 0, foreL: 0, foreR: 0,
  headDrop: 0,      
  over: 0,          
});


export function kickReel(a, limb, amount, dir) {
  const over = (a.reelT || 0) > REEL.again;
  const across = Math.sin(dir);
  let side = over ? a.reelSide : -(a.reelSide || -1);
  if (!over) {
    if (/-l$/.test(limb)) side = 1;
    else if (/-r$/.test(limb)) side = -1;
    else if (Math.abs(across) > 0.5) side = Math.sign(across);
  }
  return {
    reelT: over ? Math.max(a.reelT, 1 - REEL.peakAt) : 1,
    reelSide: side,
    reelAmt: Math.max(over ? a.reelAmt : 0, Math.min(1, amount / REEL.full)),
  };
}


export function reelEnvelope(left) {
  if (!(left > 0)) return 0;
  const u = 1 - left;
  if (u < REEL.peakAt) return REEL.start + (1 - REEL.start) * (u / REEL.peakAt);
  const v = (u - REEL.peakAt) / (1 - REEL.peakAt);
  return Math.cos(v * Math.PI * 0.9) * (1 - v) ** 0.8;
}


export function reelRead(species, a) {
  const F = (FRONT[species] || FRONT.chicken).reel;
  const e = reelEnvelope(a.reelT) * (a.reelAmt || 0);
  if (!e) return NO_READ;
  const s = a.reelSide || 1;
  const up = Math.max(0, e);
  return {
    ...NO_READ,
    roll: s * F.roll * e,
    twist: -s * F.twist * e,
    shift: -s * F.shift * e,
    over: up,
    lift: F.lift * up,
    hop: F.hop * up,
    headRoll: s * F.headRoll * e,
    headYaw: -s * F.headYaw * e,
    outL: (s > 0 ? F.near : F.far) * up,
    outR: (s > 0 ? F.far : F.near) * up,
  };
}


export function walkRead(species, gait) {
  const F = (FRONT[species] || FRONT.chicken).walk;
  const c = Math.cos(gait * TAU);
  const s = Math.sin(gait * TAU);
  return {
    ...NO_READ,
    roll: F.roll * c,
    twist: F.twist * s,
    shift: -F.shift * c,
    headRoll: -F.headRoll * c,
    outL: F.out * (1 - 0.5 * c),
    outR: F.out * (1 + 0.5 * c),
    foreL: F.arm * s,
    foreR: -F.arm * s,
  };
}





export function attackRead(species, state, u, t, hand) {
  const F = (FRONT[species] || FRONT.chicken).windup;
  let k = 0;
  let struck = 0;
  if (state === 'windup') k = 1 - (1 - u) ** 3;
  else if (state === 'strike') { k = 1 - u; struck = u; } else if (state === 'recover') struck = Math.exp(-u * 3);
  const shake = state === 'windup' ? F.shake * k * Math.sin(t * 40) : 0;
  const [lead, other] = F.up;
  const out = (up) => up * k + F.struck * struck;
  return {
    ...NO_READ,
    roll: hand * F.roll * k + shake,
    lift: F.lift * k,
    headRoll: hand * F.headRoll * k,
    headDrop: (F.headDrop || 0) * k,
    outL: out(hand > 0 ? lead : other),
    outR: out(hand > 0 ? other : lead),
    foreL: F.fore * k,
    foreR: F.fore * k,
  };
}


export function frontRead(a, species, timing, hand, lame = false) {
  const s = a.state;
  let base = NO_READ;
  if (s === 'stalk' && !lame) base = walkRead(species, a.gait);
  else if (s === 'windup' || s === 'strike' || s === 'recover') base = attackRead(species, s, Math.min(1, a.t / timing[s]), a.t, hand);
  else if (s === 'latched' || s === 'down') return NO_READ;   
  const reel = reelRead(species, a);
  const out = {};
  
  const own = 1 - REEL.takes * reel.over;
  for (const n of Object.keys(NO_READ)) out[n] = base[n] * own + reel[n];
  return out;
}
