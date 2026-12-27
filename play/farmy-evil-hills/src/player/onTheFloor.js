












export const RISE_CLIP = Object.freeze({ seconds: 107 / 30, ahead: 0.8 / 1.75 });

export const TEND_CLIP = Object.freeze({ seconds: 100 / 30, work: [1, 56 / 30] });

export const RISE_RATE = 1.7;
export const RISE_TIME = RISE_CLIP.seconds / RISE_RATE;

export const TEND_RATE = 1.5;

export const KNEEL_TIME = TEND_CLIP.work[0] / TEND_RATE;
export const UNKNEEL_TIME = (TEND_CLIP.seconds - TEND_CLIP.work[1]) / TEND_RATE;



export const THROW = Object.freeze({
  far: 1.3,       
  slide: 0.42,    
  fold: 0.42,     
  foldIn: 0.1,    
  rate: 1.5,      
  lie: 0.25,      
  hurry: 1.25,    
  lands: 0.9,     
});

export const throwAt = (s) => (s < THROW.foldIn ? (THROW.fold * s) / THROW.foldIn : THROW.fold + (s - THROW.foldIn) * THROW.rate);

export const throwSlide = (s) => { const u = Math.max(0, Math.min(1, s / THROW.slide)); return 1 - (1 - u) ** 2; };

export const flung = () => ({ t: 0, up: null, thrown: 0 });

export const thrownFor = (deathTime) => THROW.foldIn + (deathTime - THROW.fold) / THROW.rate + THROW.lie;
export const throwLasts = (deathTime) => thrownFor(deathTime) + RISE_TIME / THROW.hurry;


export const KNEEL_LINGER = 0.4;





export function stepFloor(f, dt, down, deathTime) {
  if (!f) return down ? { t: Math.min(deathTime, dt), up: null } : null;
  if (f.thrown !== undefined) {
    
    if (down) return stepFloor({ t: f.t, up: f.up }, dt, true, deathTime);
    const s = f.thrown + dt;
    if (s < thrownFor(deathTime)) return { t: Math.min(deathTime, throwAt(s)), up: null, thrown: s };
    const up = (f.up ?? 0) + dt * THROW.hurry;
    return up >= RISE_TIME ? null : { t: deathTime, up, thrown: s };
  }
  
  if (down && f.up !== null) return { t: f.up < RISE_TIME * 0.4 ? deathTime : 0, up: null };
  if (f.t < deathTime) return { t: Math.min(deathTime, f.t + dt), up: null };
  if (down) return f;
  const up = (f.up ?? 0) + dt;
  return up >= RISE_TIME ? null : { t: f.t, up };
}





export function lyingMiddle(f, moved = 0) {
  if (!f || f.thrown === undefined) return 0;
  if (f.up === null) return 0.95 * Math.max(0, Math.min(1, (f.t - THROW.fold) / (THROW.lands - THROW.fold)));
  return (0.95 - moved) * Math.max(0, 1 - f.up / RISE_TIME);
}


export const LYING_HALF = 0.95;
export const lyingHalf = (f) => (f ? LYING_HALF : null);


export const riseAt = (f) => Math.min(RISE_CLIP.seconds, (f.up ?? 0) * RISE_RATE);

export const freshKneel = () => ({ k: 0, linger: 0, t: 0 });





export function stepKneel(s, dt, on, done = false) {
  const linger = done ? 0 : on ? KNEEL_LINGER : Math.max(0, s.linger - dt);
  const [a, b] = TEND_CLIP.work; const end = TEND_CLIP.seconds;
  let { t } = s;
  if (linger > 0) {
    if (t < a) t = Math.min(a, t + dt * TEND_RATE);
    else if (t > b) t = Math.max(b, t - dt * TEND_RATE);     
    else { t += dt; if (t >= b) t = a + (t - b); }
  } else if (t > 0) {
    
    if (t >= a && t < (a + b) / 2) { t -= dt * 2; if (t <= a) t = b; }
    else t += (t < a ? -dt : t < b ? dt * 2 / TEND_RATE : dt) * TEND_RATE;
    if (t <= 0 || t >= end) t = 0;
  }
  const k = t < a ? t / a : t > b ? (end - t) / (end - b) : 1;
  return { k, linger, t };
}


export const kneelAt = (s) => s.t;


const CHEST = 1.28;




const ROUND = 30 * Math.PI / 180;

const BESIDE = 1.35;

export const KNEEL_CLEAR = 1.1;
const LONG = 1.6;

export function clearOf(at, lies) {
  const fx = -Math.sin(lies.yaw); const fz = Math.cos(lies.yaw);
  const along = Math.max(0, Math.min(LONG, (at.x - lies.x) * fx + (at.z - lies.z) * fz));
  return Math.hypot(at.x - lies.x - fx * along, at.z - lies.z - fz * along) >= KNEEL_CLEAR;
}






export function kneelSpot(helper, lies, open = () => true) {
  const fx = -Math.sin(lies.yaw); const fz = Math.cos(lies.yaw);
  const chest = { x: lies.x + fx * CHEST, z: lies.z + fz * CHEST };
  const off = (helper.x - lies.x) * fz - (helper.z - lies.z) * fx;
  const first = off >= 0 ? 1 : -1;
  const up = BESIDE * Math.sin(ROUND);
  for (const side of [first, -first]) {
    const out = BESIDE * Math.cos(ROUND) * side;
    const at = { x: chest.x + fz * out + fx * up, z: chest.z - fx * out + fz * up };
    if (open(at)) return { ...at, yaw: Math.atan2(-(chest.x - at.x), chest.z - at.z) };
  }
  return { x: helper.x, z: helper.z, yaw: Math.atan2(-(chest.x - helper.x), chest.z - helper.z) };
}


const GO = Object.freeze({ mps: 2.2, time: 1.5, there: 0.12, settle: 0.4 });
export const freshHelp = () => ({ spot: null, t: 0, asked: 0, kneel: freshKneel(), go: null, yaw: null });








export function stepHelp(h, dt, at, lies, { on, off = false, open }) {
  if (off) {
    const up = stepKneel({ ...h.kneel, linger: 0 }, dt * 3, false);
    return { ...freshHelp(), kneel: up };
  }
  const asked = !lies ? 0 : on ? KNEEL_LINGER : Math.max(0, h.asked - dt);
  const want = !!lies && asked > 0;
  let spot = h.spot || (want ? kneelSpot(at, lies, open) : null);
  if (!spot || (!want && h.kneel.k <= 0)) return { ...freshHelp(), asked, kneel: stepKneel(h.kneel, dt, false, !lies) };
  const t = h.t + dt;
  if (want && t > GO.time && h.kneel.k <= 0 && Math.hypot(spot.x - at.x, spot.z - at.z) >= GO.there) spot = kneelSpot(at, lies, () => false);
  const dx = spot.x - at.x; const dz = spot.z - at.z; const d = Math.hypot(dx, dz);
  const there = h.kneel.k > 0 || d < GO.there;
  const go = want && d > 1e-3 && dt > 0 ? { x: dx / d, z: dz / d, speed: Math.min(there ? GO.settle : GO.mps, d / dt) } : null;
  return { spot, t, asked, kneel: stepKneel(h.kneel, dt, want && there && (h.kneel.k > 0 || clearOf(at, lies)), !lies), go, yaw: there ? spot.yaw : null };
}


export const HELP_SIGHT = 3;




export function mustSee(man, mate = null) {
  const all = (m) => [{ x: m.x, z: m.z }, ...(m.line || [])];
  const near = mate && (man.line || mate.line) && Math.hypot(man.x - mate.x, man.z - mate.z) < HELP_SIGHT;
  return near ? [...all(man), ...all(mate)] : all(man);
}
