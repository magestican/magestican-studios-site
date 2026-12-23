













export const SWAY = Object.freeze({
  g: 9.81,
  draughtMax: 4 * Math.PI / 180,   
  maxAngle: 22 * Math.PI / 180,    
  damping: 1.4,                    
  kickSpeed: 1.0,                  
  shotReach: 0.6,                  
  bodyReach: 0.8,                  
});


export const SWAYERS = Object.freeze({
  heatLamp: { length: 0.7 },
  meatHook: { length: 1.0 },
  hangingCarcass: { length: 1.9 },
  cableBundle: { length: 0.25 },
  hangingChain: { length: 0.55 },
  feedBucket: { length: 0.45 },
});







export const HANGING = Object.freeze({
  near: 1.2,
  heatLamp: { r: 0.2, reach: 0.72 },
  meatHook: { r: 0.08, reach: 1.12 },
  hangingCarcass: { r: 0.28, reach: 2.62 },
  cableBundle: { r: 0.5, reach: 0.3 },
  hangingChain: { r: 0.08, reach: 0.6 },
  feedBucket: { r: 0.18, reach: 0.5 },
});
export function hangFade(name, x, z, roof) {
  const { r, reach } = HANGING[name];
  return { circles: [{ x, z, r }], h: roof, base: roof - reach, near: HANGING.near };
}









export function hangersAlong(runs, { archetype, seed = 1, width = 3.2, step = 4.2 } = {}) {
  if (archetype !== 'stock') return [];
  const out = [];
  runs.forEach((run, ri) => {
    const dx = run.x1 - run.x0; const dz = run.z1 - run.z0;
    const len = Math.hypot(dx, dz);
    if (len < 4) return;
    const ux = dx / len; const uz = dz / len;
    const px = -uz; const pz = ux;
    for (let t = 2; t < len - 1.5; t += step) {
      const h = hash(seed * 7919 + ri * 131 + Math.round(t * 10));
      if (h < 0.25) continue;
      const side = hash(seed * 31 + ri * 17 + Math.round(t * 10)) < 0.5 ? -1 : 1;
      const off = side * width * (0.36 + 0.08 * hash(seed + ri * 3 + Math.round(t * 7)));
      const along = t + (h - 0.5) * 1.2;
      out.push({
        name: h < 0.6 ? 'hangingChain' : 'feedBucket',
        x: run.x0 + ux * along + px * off,
        z: run.z0 + uz * along + pz * off,
        yaw: Math.atan2(ux, uz),
        offset: off / width,
      });
    }
  });
  return out;
}

const hash = (n) => {
  let x = (n >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

export function makeSwing({ seed = 1, length = 1 } = {}) {
  const L = Math.max(0.1, length);
  const h = (k) => hash(seed * 31 + k);
  return {
    t: h(1) * 100,
    omega: Math.sqrt(SWAY.g / L),
    
    ax: 0, vx: 0, az: 0, vz: 0,
    
    w: [0.35 + h(2) * 0.3, 0.9 + h(3) * 0.5, 0.3 + h(4) * 0.3, 0.8 + h(5) * 0.6],
    p: [h(6) * 6.283, h(7) * 6.283, h(8) * 6.283, h(9) * 6.283],
    share: 0.55 + h(10) * 0.15,
    still: false,
  };
}

const draught = (s, axis) => {
  const i = axis * 2;
  const a = s.share; const b = 1 - a;
  return SWAY.draughtMax * (a * Math.sin(s.w[i] * s.t + s.p[i]) + b * Math.sin(s.w[i + 1] * s.t + s.p[i + 1]));
};

const clampAxis = (s, k) => {
  const room = SWAY.maxAngle - SWAY.draughtMax;
  const a = s[`a${k}`];
  if (a > room) { s[`a${k}`] = room; if (s[`v${k}`] > 0) s[`v${k}`] = 0; }
  if (a < -room) { s[`a${k}`] = -room; if (s[`v${k}`] < 0) s[`v${k}`] = 0; }
};


export function stepSwing(s, dt, { calm = false } = {}) {
  if (calm) { s.ax = 0; s.vx = 0; s.az = 0; s.vz = 0; s.still = true; return s; }
  s.still = false;
  s.t += dt;
  
  const n = Math.max(1, Math.ceil(dt * s.omega * 4));
  const h = dt / n;
  const w2 = s.omega * s.omega;
  for (let i = 0; i < n; i += 1) {
    s.vx += (-w2 * s.ax - SWAY.damping * s.vx) * h; s.ax += s.vx * h;
    s.vz += (-w2 * s.az - SWAY.damping * s.vz) * h; s.az += s.vz * h;
  }
  clampAxis(s, 'x'); clampAxis(s, 'z');
  return s;
}


export function kickSwing(s, dx, dz, strength = 1) {
  if (s.still) return s;
  const m = Math.hypot(dx, dz) || 1;
  s.vx += (dx / m) * SWAY.kickSpeed * strength;
  s.vz += (dz / m) * SWAY.kickSpeed * strength;
  clampAxis(s, 'x'); clampAxis(s, 'z');
  return s;
}


export function angleOf(s) {
  if (s.still) return { x: 0, z: 0 };
  const cap = (a) => Math.max(-SWAY.maxAngle, Math.min(SWAY.maxAngle, a));
  return { x: cap(s.ax + draught(s, 0)), z: cap(s.az + draught(s, 1)) };
}


export function toLocal(dx, dz, yaw) {
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}







export function stepSwingers(list, dt, { calm = false, bodies = [] } = {}) {
  let brushed = 0;
  for (const w of list) {
    if (!calm && dt > 0) {
      for (const b of bodies) {
        if (Math.hypot(b.x - w.x, b.z - w.z) > SWAY.bodyReach) continue;
        const mx = b.x - b.px; const mz = b.z - b.pz;
        const speed = Math.hypot(mx, mz) / dt;
        if (speed < 0.3) continue;
        const d = toLocal(mx, mz, w.yaw || 0);
        kickSwing(w.s, d.x, d.z, Math.min(1, speed / 3) * dt * 5);
        brushed += 1;
      }
    }
    stepSwing(w.s, dt, { calm });
  }
  return brushed;
}


export function shotPastSwingers(list, ax, az, bx, bz) {
  let hit = 0;
  const dx = bx - ax; const dz = bz - az;
  for (const w of list) {
    const d = segmentDistanceXZ(w.x, w.z, ax, az, bx, bz);
    if (d > SWAY.shotReach) continue;
    const l = toLocal(dx, dz, w.yaw || 0);
    kickSwing(w.s, l.x, l.z, 1 - 0.5 * (d / SWAY.shotReach));
    hit += 1;
  }
  return hit;
}


export function tiltOf(s) {
  const a = angleOf(s);
  return { rx: -a.z, rz: a.x };
}


export function segmentDistanceXZ(px, pz, ax, az, bx, bz) {
  const ux = bx - ax; const uz = bz - az;
  const L2 = ux * ux + uz * uz;
  let t = L2 > 0 ? ((px - ax) * ux + (pz - az) * uz) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + ux * t), pz - (az + uz * t));
}
