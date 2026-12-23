









import * as THREE from 'three';
import { hash2 } from '../constants.js';

export const STEAM = Object.freeze({
  puffs: 72,
  life: 1.0,          
  rush: Object.freeze([0.35, 2.6]),   
  clear: 2.2,         
  size: Object.freeze([0.34, 1.35]),   
  rise: 0.55,         
  hissPuffs: 12,      
  hissReach: 0.3,
  core: 3,            
  peak: 0.62,         
  lens: Object.freeze([1.2, 3.2]),    
});

const smooth = (k) => k * k * (3 - 2 * k);






export function puffAt(i, k, { y, across, width, hiss = false }) {
  const r = (n) => hash2(i * 7.31 + n, n * 3.17 + 0.7);
  const grow = STEAM.size[0] + (STEAM.size[1] - STEAM.size[0]) * smooth(k) * (0.7 + 0.5 * r(1));
  const core = !hiss && i % STEAM.core === 0;
  const size = hiss || core ? grow * 0.5 : grow;
  const rim = size * 0.36;
  const reach = across * (hiss ? STEAM.hissReach : core ? 0.06 + 0.55 * r(2) : 0.3 + 0.75 * r(2));
  const out = Math.max(Math.min(0.12, rim), Math.min(across - rim, 0.1 + reach * (1 - Math.exp(-5 * k))));
  const fan = Math.min(1, k * 3);
  const along = (r(3) - 0.5) * width * (core ? 0.35 : 0.9) * fan;
  const up = y + STEAM.rise * k * (hiss || core ? 0.4 : 1) + (r(4) - 0.62) * 1.5 * fan * (hiss || core ? 0.2 : 1);
  return {
    out, along, size, y: Math.max(rim, up),
    alpha: STEAM.peak * Math.min(1, k * 9) * (1 - smooth(Math.max(0, (k - 0.35) / 0.65))) * (hiss ? 0.7 : core ? 1.35 : 1),
    shade: core ? 1 : 0.78 + 0.22 * r(7),    
    turn: r(5) * Math.PI * 2 + (r(6) - 0.5) * 2.4 * k,
  };
}

let PUFF = null;

function puffTex() {
  if (PUFF) return PUFF;
  const n = 128; const c = document.createElement('canvas'); c.width = n; c.height = n;
  const g = c.getContext('2d');
  const blob = (x, y, r, a) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.5, `rgba(255,255,255,${a * 0.42})`); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, n, n);
  };
  blob(n / 2, n / 2, n * 0.42, 0.5);
  for (let i = 0; i < 11; i += 1) {
    const a = i * 2.4; const d = n * 0.24 * Math.sqrt(hash2(i, 5.1));
    blob(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, n * (0.12 + 0.12 * hash2(i, 9.4)), 0.38);
  }
  PUFF = new THREE.CanvasTexture(c);
  return PUFF;
}


export function makeSteam({ vent, across, width }) {
  const n = STEAM.puffs;
  const pos = new Float32Array(n * 12); const col = new Float32Array(n * 16); const uv = new Float32Array(n * 8);
  const index = [];
  for (let i = 0; i < n; i += 1) {
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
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
        const c = Math.cos(p.turn) * p.size * 0.5; const s = Math.sin(p.turn) * p.size * 0.5;
        [[-c + s, -s - c], [c + s, s - c], [c - s, s + c], [-c - s, -s + c]].forEach(([a, b], v) => {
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
