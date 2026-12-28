


























import * as THREE from 'three';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { insideLevel } from '../../../../web-engine/horror/level.js';
import { heap } from './geo.js';
import { DARK } from './roomKit.js';
import { wallSpot } from './deadLamps.js';


export const ROUTE = Object.freeze({
  acts: Object.freeze(['dark']), every: 1.4, end: 0.9, half: 0.2, slide: Object.freeze([0, 0.3, -0.3, 0.6, -0.6]), apart: 0.7,
  colour: 0xcfe6ff, intensity: 8, radius: 1.1, cutoff: 2.6, out: 0.4, up: 0.45, dim: 0.9,
});


export const SLITS = Object.freeze({ across: Object.freeze([0.032, 0.118]), up: Object.freeze([[0.07, 0.108], [0.132, 0.17], [0.194, 0.232]]) });
export const HOOD = 0x343b3c;



export function routeLightsFor(deck, dressing, marks = [], keep = []) {
  const out = []; let side = 1; const runs = { runs: deck.runs, rooms: [] };
  deck.runs.forEach((run, ri) => {
    const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0); const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
    
    const free = wallSpot(deck, dressing, ri, ROUTE.half, [], keep);
    const fits = (u, s) => {
      const m = free(u, s, true); if (!m) return null;
      const nx = -dz * s * 0.3; const nz = dx * s * 0.3;   
      return [-ROUTE.half, ROUTE.half].some((e) => insideLevel(runs, m.x + dx * e + nx, m.z + dz * e + nz, 0)) ? null : m;
    };
    const n = Math.max(1, Math.round((len - 2 * ROUTE.end) / ROUTE.every));
    for (let i = 0; i <= n; i += 1) {
      const u = ROUTE.end + ((len - 2 * ROUTE.end) * i) / n;
      const last = out[out.length - 1]; let hit = null;
      for (const by of ROUTE.slide) if (!hit && !(last && last.run === ri && u + by - last.u < ROUTE.apart)) hit = fits(u + by, side) || fits(u + by, -side);
      if (hit) { out.push(hit); side = -hit.side; }
    }
  });
  return out;
}


function arrow(to, y, z, L = 0.2, H = 0.18) {
  const p = [];
  for (const e of [1, -1]) {
    const q = [[L / 2, 0], [L / 2 - 0.09, 0], [-L / 2, (e * H) / 2], [-L / 2 + 0.09, (e * H) / 2]].map(([u, v]) => [to * u, y + v, z]);
    p.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return p;
}


export function standRouteLights(list, flat, parent) {
  const lights = []; const { dim } = ROUTE;
  for (const run of new Set(list.map((m) => m.run))) {
    const mine = list.filter((m) => m.run === run); const mid = mine[Math.floor(mine.length / 2)];
    const cases = heap(flat); const pos = []; const live = []; const here = [];
    for (const m of mine) {
      const sn = Math.sin(m.yaw); const cs = Math.cos(m.yaw);
      const at = (x, y, z) => [m.x - mid.x + x * cs + z * sn, y, m.z - mid.z - x * sn + z * cs];
      
      const s = -m.side;
      cases.box(0.32, 0.04, 0.17, ...at(0, 0.02, 0.085), { ry: m.yaw, hex: DARK }); cases.box(0.24, 0.24, 0.13, ...at(s * 0.03, 0.15, 0.075), { ry: m.yaw, hex: DARK });
      cases.box(0.34, 0.03, 0.18, ...at(-s * 0.01, 0.285, 0.09), { ry: m.yaw, hex: HOOD });
      const from = pos.length / 3; const [z0, z1] = SLITS.across;
      for (const [y0, y1] of SLITS.up) for (const [z, y] of [[z0, y0], [z1, y0], [z1, y1], [z0, y0], [z1, y1], [z0, y1]]) pos.push(...at(-s * 0.11, y, z));
      for (const q of arrow(s, 0.15, 0.165)) pos.push(...at(...q));
      live.push({ kind: 'route', at: at(0, 0.16, 0.075), seed: list.indexOf(m), amp: 1, from, to: pos.length / 3, lit: from + SLITS.up.length * 6, dim });
      const [x, y, z] = at(0, ROUTE.up, ROUTE.out);
      here.push({ x: mid.x + x, y, z: mid.z + z, colour: hexRgb(ROUTE.colour), intensity: ROUTE.intensity, radius: ROUTE.radius, cutoff: ROUTE.cutoff, kind: 'prop', routeLight: true, battery: true, glass: [] });
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(0.6), 3));
    const glass = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...hexRgb(ROUTE.colour)), vertexColors: true, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    glass.userData.noBake = true; glass.userData.live = live; here[0].glass.push(glass.material);
    const g = new THREE.Group(); g.position.set(mid.x, 0, mid.z); g.userData.routeLights = mine.length; g.add(cases.mesh(), glass); parent.add(g);
    lights.push(...here);
  }
  return lights;
}
