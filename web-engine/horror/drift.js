


















const hash = (n) => {
  let x = (n >>> 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

export const DRIFT = Object.freeze({
  budget: 120,            
  splitBudget: 60,        
  near: 14,               
  kinds: Object.freeze({
    
    
    stock: Object.freeze({ step: 4.5, skip: 0.2, y: 0.45, rate: 3.2, life: [3.5, 5.5], size: [0.35, 1.3], out: 0.5, rise: 0.12, along: 0.05, yMax: 2.4, alpha: 0.2, white: 0.15 }),
    
    
    processing: Object.freeze({ step: 5.0, skip: 0.2, y: 0.32, rate: 4.5, life: [5, 7.5], size: [0.5, 1.3], out: 0.75, rise: -0.01, along: 0.08, yMax: 0.6, alpha: 0.5, white: 0.6 }),
    
    dark: Object.freeze({ step: 4.0, skip: 0.15, y: 0.25, rate: 1.4, life: [7, 10], size: [1.4, 2.4], out: 0.02, rise: 0.01, along: 0.12, yMax: 0.9, alpha: 0.3, white: 0.12, floor: true }),
  }),
});






export function ventsAlong(runs, { archetype, seed = 1, width = 3.2 } = {}) {
  const k = DRIFT.kinds[archetype];
  if (!k) return [];
  const out = [];
  runs.forEach((run, ri) => {
    const dx = run.x1 - run.x0; const dz = run.z1 - run.z0;
    const len = Math.hypot(dx, dz);
    if (len < 3) return;
    const ux = dx / len; const uz = dz / len;
    const px = -uz; const pz = ux;
    for (let t = 1.5 + hash(seed * 13 + ri) * k.step * 0.5; t < len - 1; t += k.step) {
      const h = hash(seed * 7919 + ri * 131 + Math.round(t * 10) + 77);
      if (h < k.skip) continue;
      const side = hash(seed * 37 + ri * 19 + Math.round(t * 10)) < 0.5 ? -1 : 1;
      const lat = k.floor ? (hash(seed + ri * 5 + Math.round(t * 3)) - 0.5) * width * 0.6 : side * (width / 2 - 0.08);
      out.push({
        x: run.x0 + ux * t + px * lat, y: k.y, z: run.z0 + uz * t + pz * lat,
        nx: k.floor ? 0 : -px * side, nz: k.floor ? 0 : -pz * side,
        ux, uz, run: ri, kind: archetype, lat,
      });
    }
  });
  return out;
}


export function makeDrift(vents, { archetype, seed = 1, width = 3.2, height = 2.95 } = {}) {
  const cap = DRIFT.budget;
  const f = () => new Float32Array(cap);
  return {
    kind: DRIFT.kinds[archetype] || null, vents, seed, width, height, n: 0, spawned: 0,
    acc: new Float32Array(vents.length),
    x: f(), y: f(), z: f(), vx: f(), vy: f(), vz: f(),
    age: f(), life: f(), size0: f(), size1: f(), amax: f(), ph: f(),
    src: new Int32Array(cap), run: new Int32Array(cap),
  };
}

function kill(st, i) {
  const j = st.n - 1;
  if (i !== j) {
    for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'age', 'life', 'size0', 'size1', 'amax', 'ph', 'src', 'run']) st[key][i] = st[key][j];
  }
  st.n = j;
}

function spawn(st, vi) {
  const k = st.kind; const v = st.vents[vi];
  const i = st.n; st.n += 1;
  const r = (m) => hash(st.seed * 104729 + st.spawned * 7 + m);
  st.spawned += 1;
  const jitter = k.floor ? 1.2 : 0.12;
  st.x[i] = v.x + (r(1) - 0.5) * jitter * (k.floor ? v.ux || 1 : 1);
  st.z[i] = v.z + (r(2) - 0.5) * jitter * (k.floor ? v.uz || 1 : 1);
  st.y[i] = v.y + r(3) * 0.06;
  const dir = r(4) < 0.5 ? -1 : 1;
  st.vx[i] = v.nx * k.out * (0.6 + r(5) * 0.8) + v.ux * k.along * dir * (0.5 + r(6));
  st.vz[i] = v.nz * k.out * (0.6 + r(5) * 0.8) + v.uz * k.along * dir * (0.5 + r(6));
  st.vy[i] = k.rise * (0.6 + r(7) * 0.8);
  st.age[i] = 0;
  st.life[i] = k.life[0] + r(8) * (k.life[1] - k.life[0]);
  st.size0[i] = k.size[0] * (0.8 + r(9) * 0.4);
  st.size1[i] = k.size[1] * (0.8 + r(10) * 0.4);
  st.amax[i] = k.alpha * (0.7 + r(11) * 0.3);
  st.ph[i] = r(12) * 6.283;
  st.src[i] = vi; st.run[i] = v.run;
}






export function stepDrift(st, dt, { focus = [], budget = DRIFT.budget, calm = false, runs = null } = {}) {
  const k = st.kind;
  if (!k || calm || !(dt > 0)) return st.n;
  dt = Math.min(dt, 0.1);
  const cap = Math.min(budget, DRIFT.budget);
  const halfW = st.width / 2;
  const nearOf = (x, z) => { let d = Infinity; for (const p of focus) d = Math.min(d, Math.hypot(x - p.x, z - p.z)); return d; };
  for (let i = st.n - 1; i >= 0; i -= 1) {
    st.age[i] += dt;
    if (st.age[i] >= st.life[i] || i >= cap || nearOf(st.x[i], st.z[i]) > DRIFT.near + 2) { kill(st, i); continue; }
    
    const drag = Math.exp(-0.25 * dt);
    st.vx[i] *= drag; st.vz[i] *= drag;
    const curl = 0.04 * Math.sin(st.age[i] * 0.9 + st.ph[i]);
    const v = st.vents[st.src[i]];
    
    const cx = v.nx === 0 && v.nz === 0 ? -v.uz : v.ux;
    const cz = v.nx === 0 && v.nz === 0 ? v.ux : v.uz;
    st.x[i] += (st.vx[i] + cx * curl) * dt;
    st.z[i] += (st.vz[i] + cz * curl) * dt;
    st.y[i] += st.vy[i] * dt;
    
    const lat = (st.x[i] - v.x) * -v.uz + (st.z[i] - v.z) * v.ux + v.lat;
    const lim = halfW - 0.02;
    if (Math.abs(lat) > lim) {
      const back = lat - Math.sign(lat) * lim;
      st.x[i] -= -v.uz * back; st.z[i] -= v.ux * back;
      st.vx[i] *= 0.3; st.vz[i] *= 0.3;
    }
    st.y[i] = Math.max(0.02, Math.min(Math.min(k.yMax, st.height - 0.05), st.y[i]));
  }
  
  for (let vi = 0; vi < st.vents.length; vi += 1) {
    const v = st.vents[vi];
    if (nearOf(v.x, v.z) > DRIFT.near) { st.acc[vi] = 0; continue; }
    st.acc[vi] += k.rate * dt;
    while (st.acc[vi] >= 1) {
      st.acc[vi] -= 1;
      if (st.n >= cap) { st.acc[vi] = 0; break; }
      spawn(st, vi);
    }
  }
  return st.n;
}


export function puffOf(st, i) {
  const u = Math.max(0, Math.min(1, st.age[i] / st.life[i]));
  const env = Math.min(1, u / 0.2) * Math.min(1, (1 - u) / 0.45);
  const amax = st.amax ? st.amax[i] : 0.2;
  return { size: st.size0[i] + (st.size1[i] - st.size0[i]) * Math.sqrt(u), alpha: Math.max(0, amax * env) };
}









export const PART = Object.freeze({ left: 0.12, half: 0.25, stride: 0.45, soft: 0.5, beast: 0.3, beasts: 4 });
export function nearestBeasts(beasts, eye, most = PART.beasts) {
  const d = (b) => (b.x - eye.x) ** 2 + (b.z - eye.z) ** 2;
  return beasts.filter((b) => d(b) < DRIFT.near ** 2).sort((a, b) => d(a) - d(b)).slice(0, most).map((b) => ({ x: b.x, z: b.z, left: PART.beast }));
}
export function partedBy(x, z, size, eye, bodies) {
  const ease = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  let keep = 1;
  for (const b of bodies) {
    const dx = b.x - eye.x; const dz = b.z - eye.z; const d = Math.hypot(dx, dz);
    if (d < 0.01) continue;
    const along = ((x - eye.x) * dx + (z - eye.z) * dz) / d; const aside = Math.abs((x - eye.x) * dz - (z - eye.z) * dx) / d;
    if (along <= 0) continue;   
    
    const at = Math.max(1, d / along);
    const past = ease((along - d - PART.stride) / PART.soft); const beside = ease((aside * at - PART.half - size * 0.3 * at) / PART.soft);
    const left = b.left ?? PART.left;
    keep = Math.min(keep, left + (1 - left) * Math.max(past, beside));
  }
  return keep;
}
