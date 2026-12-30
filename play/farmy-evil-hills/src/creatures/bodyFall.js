











export const WATCH = Object.freeze({
  secs: 0.95,          
});



export const WAYS = Object.freeze([60, 45, 80, -60, -80]);

export const SLIDE = 0.55;
const DEG = Math.PI / 180;






export function fallWay(b, him, len, room) {
  let fx = b.x - him.x; let fz = b.z - him.z; const d = Math.hypot(fx, fz);
  if (d < 0.05) { fx = -Math.sin(him.yaw); fz = Math.cos(him.yaw); } else { fx /= d; fz /= d; }
  
  let best = null;
  for (const deg of WAYS) {
    const c = Math.cos(deg * DEG); const s = Math.sin(deg * DEG);
    const x = fx * c - fz * s; const z = fz * c + fx * s; const far = room(x, z);
    if (far >= len * (1 - SLIDE)) return { x, z, slide: Math.max(0, len - far) };
    if (!best || far > best.far + 0.35) best = { x, z, far };   
  }
  return { x: best.x, z: best.z, slide: Math.min(SLIDE * len, len - best.far) };
}


export const toppleAxis = (way) => [way.z, 0, -way.x];





export function girth(points, way) {
  let most = 0;
  for (const [x, z] of points) most = Math.max(most, x * way.x + z * way.z);
  return most;
}

export const slack = (name) => /^(arm|wing|tentacle)/i.test(name || '');


export function armRest(way, d, high, long) {
  const side = Math.sign(-d[0] * way.z + d[2] * way.x) || 1;
  const down = Math.min(0.85, Math.max(-0.3, (high - 0.06) / long)); const flat = Math.sqrt(1 - down * down);
  const x = -way.x * 0.5 - way.z * side; const z = -way.z * 0.5 + way.x * side; const l = Math.hypot(x, z);
  return [(x / l) * flat, -down, (z / l) * flat];
}
export const limpShare = (u) => Math.min(1, Math.max(0, (u - 0.35) / 0.5));

export const bears = (name) => !/^(arm|wing|tentacle|tail|ear|comb)/i.test(name || '');


export function watchFall(w, dt, { killed = null, target = null, free = true, seen = () => true } = {}) {
  if (target || !free) return null;                 
  const n = killed ? { b: killed, t: 0 } : (w ? { b: w.b, t: w.t + dt } : null);
  return n && n.t < WATCH.secs && seen(n.b) ? n : null;
}


export const GUN_DIP = Object.freeze({ shoulder: 1.38, near: 0.55, down: -0.8, low: -0.9, up: 0.25 });


export function gunDip(d, h, side = 0) {
  return Math.min(GUN_DIP.up, Math.max(GUN_DIP.down + (GUN_DIP.low - GUN_DIP.down) * side, Math.atan2(h - GUN_DIP.shoulder, Math.max(GUN_DIP.near, d))));
}




export const BUTT = Object.freeze({ most: -0.027, climb: 1.2, turned: 0.055 });

export const buttHeld = (x, long, pitch, turn = 0) => Math.max(0, BUTT.most + BUTT.turned * Math.abs(turn) - (x - long * Math.cos(pitch))) / Math.max(0.5, Math.cos(pitch));


export function lyingAt(b, heightOf) {
  if (!b || !b.fallWay) return [];
  const len = heightOf(b.kind);
  return [0.5, 0.9].map((k) => ({ x: b.x + b.fallWay.x * (len * k - b.fallWay.slide), z: b.z + b.fallWay.z * (len * k - b.fallWay.slide), lies: true }));
}





export const LIES_NEAR = 6;
export function lyingNear(bodies, him, heightOf, secs) {
  return bodies.filter((b) => !b.alive && b.dying < secs && Math.hypot(b.x - him.x, b.z - him.z) < LIES_NEAR).flatMap((b) => lyingAt(b, heightOf));
}


export const SPATTER = 0.2;


export const POOL = Object.freeze({ wait: 0.55, secs: 3.2, from: 0.12 });
export function poolShare(t) {
  if (t < POOL.wait) return 0;
  const u = Math.min(1, (t - POOL.wait) / POOL.secs);
  return POOL.from + (1 - POOL.from) * (1 - (1 - u) ** 3);
}
