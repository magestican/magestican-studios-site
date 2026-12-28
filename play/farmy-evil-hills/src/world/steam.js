










import * as THREE from 'three';
import { hash2 } from '../constants.js';

export const STEAM = Object.freeze({
  puffs: 72,
  life: 0.8,          
  rush: Object.freeze([0.35, 2.6]),   
  clear: 2.2,         
  wide: Object.freeze([0.2, 0.85]),   
  long: Object.freeze([0.5, 1.15]),   
  cone: 0.36,         
  slow: 1.1,          
  rise: 0.32,         
  hissPuffs: 16,      
  hissReach: 0.24,
  billows: 4,         
  thin: 0.6,          
  peak: Object.freeze([0.55, 0.085]),   
  rim: 0.4,           
  floor: 0.4,         
  lens: Object.freeze([0.9, 2.0]),    
});

const smooth = (k) => k * k * (3 - 2 * k);






export function puffAt(i, k, { y, across, width, hiss = false }) {
  const r = (n) => hash2(i * 7.31 + n, n * 3.17 + 0.7);
  const far = across - 0.1;
  const reach = hiss ? across * STEAM.hissReach * (0.7 + 0.3 * r(2)) : far * (0.93 + 0.07 * r(2));
  const went = (1 - Math.exp(-STEAM.slow * k)) / (1 - Math.exp(-STEAM.slow));
  const out = 0.04 + (reach - 0.04) * went;
  const f = out / far;                                  
  
  const cloud = hiss ? 1 : 0.5 + 0.5 * Math.cos((i / STEAM.puffs) * Math.PI * 2 * STEAM.billows);
  const wide = (STEAM.wide[0] + (STEAM.wide[1] - STEAM.wide[0]) * f) * (0.8 + 0.4 * r(1)) * (1 - 0.35 * f * (1 - cloud));
  const room = Math.min(out, across - out) / STEAM.rim;
  const long = Math.min(STEAM.long[0] + (STEAM.long[1] - STEAM.long[0]) * f, room);
  const a = r(3) * Math.PI * 2; const off = Math.sqrt(r(4)) * STEAM.cone * f;
  const up = y + Math.sin(a) * off + STEAM.rise * f * f * f * (0.5 + r(5));
  return {
    out, long, wide, y: Math.max(wide * STEAM.rim, up),
    along: Math.cos(a) * off * Math.min(1, width),
    climb: hiss ? 0 : (Math.sin(a) * STEAM.cone + 3 * STEAM.rise * f * f) / far,
    alpha: (STEAM.peak[0] + (STEAM.peak[1] - STEAM.peak[0]) * f ** 0.4) * Math.min(1, k * 14)
      * (1 - STEAM.thin * Math.min(1, f * 2) * (1 - cloud))
      * (1 - smooth(Math.max(0, (k - 0.7) / 0.3))) * (hiss ? 0.6 * (1 - k) : 1),
    
    shade: 0.72 + 0.2 * Math.sin(a) * Math.min(1, f * 4) + 0.1 * r(7),
  };
}


export function steamTint(lit) {
  const m = Math.max(lit.x, lit.y, lit.z, 1e-6); const on = Math.min(1, m);
  const white = STEAM.floor + (0.94 - STEAM.floor) * on;
  return [lit.x, lit.y, lit.z].map((q) => white * (1 - 0.45 * on * (1 - q / m)));
}

let PUFF = null;

function puffTex() {
  if (PUFF) return PUFF;
  const w = 128; const h = 64; const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  
  const blob = (x, y, rx, ry, a) => {
    g.setTransform(1, 0, 0, ry / rx, x, y);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.5, `rgba(255,255,255,${a * 0.42})`); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2);
  };
  blob(w / 2, h / 2, w * 0.46, h * 0.44, 0.45);
  for (let i = 0; i < 13; i += 1) {
    const rx = w * (0.14 + 0.14 * hash2(i, 9.4)); const ry = h * (0.05 + 0.09 * hash2(i, 3.3));
    blob(w / 2 + (hash2(i, 5.1) - 0.5) * (w * 0.94 - rx * 2), h / 2 + (hash2(i, 7.7) - 0.5) * h * 0.5, rx, ry, 0.5);
  }
  PUFF = new THREE.CanvasTexture(c);
  return PUFF;
}


export function makeSteam({ vent, across, width }) {
  const n = STEAM.puffs;
  const pos = new Float32Array(n * 12); const col = new Float32Array(n * 16); const uv = new Float32Array(n * 8);
  const index = [];
  for (let i = 0; i < n; i += 1) {
    uv.set(i % 2 ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 1, 1, 1, 1, 0, 0, 0], i * 8);   
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: puffTex(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  }));
  mesh.frustumCulled = false; mesh.visible = false;
  
  const puffs = Array.from({ length: n }, () => ({ k: 2, hiss: false }));
  let was = 'off'; let blown = 0;
  return {
    mesh,
    step(dt, mode, camera, tint = [1, 1, 1]) {
      if (mode !== was) {
        const m = mode === 'on' ? n : mode === 'hiss' ? STEAM.hissPuffs : 0;
        for (let i = 0; i < m; i += 1) if (puffs[i].k >= 1 || puffs[i].hiss) { puffs[i].k = -i / m; puffs[i].hiss = mode === 'hiss'; }
        was = mode; blown = 0;
      }
      const e = camera.matrixWorld.elements;
      blown += dt;
      const rate = mode === 'off' ? STEAM.clear : mode === 'on' && blown <= STEAM.rush[0] ? STEAM.rush[1] : 1;
      let live = 0;
      for (let i = 0; i < n; i += 1) {
        const q = puffs[i];
        if (q.k < 1) q.k += (dt / STEAM.life) * rate;
        if (mode === 'off' && q.k <= 0) q.k = 2;            
        if (q.k >= 1 && q.k < 2 && mode === 'on') q.k -= 1;
        const on = q.k > 0 && q.k < 1;
        if (!on) { for (let v = 0; v < 4; v += 1) col[i * 16 + v * 4 + 3] = 0; continue; }
        live += 1;
        const p = puffAt(i, q.k, { y: vent.y, across, width, hiss: q.hiss });
        const x = vent.x + vent.nx * p.out - vent.nz * p.along; const z = vent.z + vent.nz * p.out + vent.nx * p.along;
        const far = Math.hypot(x - e[12], p.y - e[13], z - e[14]);
        const near = Math.max(0, Math.min(1, (far - STEAM.lens[0]) / (STEAM.lens[1] - STEAM.lens[0])));
        
        let ax = e[0] * vent.nx + e[1] * p.climb + e[2] * vent.nz; let ay = e[4] * vent.nx + e[5] * p.climb + e[6] * vent.nz;
        const flat = Math.hypot(ax, ay);
        if (flat > 1e-4) { ax /= flat; ay /= flat; } else { ax = 1; ay = 0; }
        const l = Math.max(Math.min(1, flat) * p.long, Math.min(p.wide, p.long)) * 0.5; const w = p.wide * 0.5;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, t], v) => {
          const a = ax * l * u - ay * w * t; const b = ay * l * u + ax * w * t;
          pos[i * 12 + v * 3] = x + e[0] * a + e[4] * b;
          pos[i * 12 + v * 3 + 1] = p.y + e[1] * a + e[5] * b;
          pos[i * 12 + v * 3 + 2] = z + e[2] * a + e[6] * b;
          col.set([tint[0] * p.shade, tint[1] * p.shade, tint[2] * p.shade, p.alpha * near], i * 16 + v * 4);
        });
      }
      mesh.visible = live > 0;
      if (live) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; }
    },
  };
}
