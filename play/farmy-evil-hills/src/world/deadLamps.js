








import * as THREE from 'three';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { hallMouthAt, insideLevel } from '../../../../web-engine/horror/level.js';
import { doorsInWall } from '../../../../web-engine/horror/doorWall.js';
import { heap } from './geo.js';
import { DARK, METAL } from './roomKit.js';
import { SECOND } from './roomLights.js';


export const FLOOR_LAMP = Object.freeze({ reach: 2.4, half: 0.42, intensity: Object.freeze({ processing: 4.5, dark: 13 }), radius: 1.8, cutoff: 3, out: 0.95, y: 0.75 });


const COLOUR = Object.freeze({ ...SECOND, processing: 0xff5220 });





export function wallSpot(deck, dressing, i, R, marks = [], keep = []) {
  const half = deck.width / 2; const run = deck.runs[i]; const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0);
  const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
  const along = (p) => (p.x - run.x0) * dx + (p.z - run.z0) * dz;
  const stood = (dressing.props || []).filter((p) => p.run === i && p.place !== 'ceiling');
  return (u, side, strict) => {
    if (u < 0.9 || u > len - 0.9) return null;
    const nx = -dz * side; const nz = dx * side; const x = run.x0 + dx * u + nx * half; const z = run.z0 + dz * u + nz * half;
    const beside = (p, r) => (p.x - run.x0) * nx + (p.z - run.z0) * nz > half - 0.95 && Math.abs(along(p) - u) < R + r;
    if (doorsInWall(deck, run, nx, nz).some((o) => o.a < u + R && o.b > u - R)) return null;
    if ([-R, 0, R].some((e) => hallMouthAt(deck, x + dx * e, z + dz * e, 0.4)) || !insideLevel(deck, x - nx * 0.5, z - nz * 0.5, 0.2)) return null;
    if (stood.some((p) => beside(p, Math.max(p.r || 0, (p.len || 0) / 2))) || keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + R)) return null;
    if (strict && marks.some((m) => !m.over && Math.hypot(m.x - x, m.z - z) < m.w / 2 + R)) return null;
    return { x, z, yaw: Math.atan2(-nx, -nz), run: i, u, side };
  };
}


export function floorLampsFor(deck, dressing, marks = [], keep = []) {
  const out = [];
  for (const f of dressing?.lights.fixtures || []) {
    if (!f.dead) continue;
    const run = deck.runs[f.run]; const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0);
    const at = ((f.x - run.x0) * (run.x1 - run.x0) + (f.z - run.z0) * (run.z1 - run.z0)) / len;
    const fits = wallSpot(deck, dressing, f.run, FLOOR_LAMP.half, marks, keep);
    let hit = null;
    for (const strict of [true, false]) {
      for (let d = 0; d <= FLOOR_LAMP.reach && !hit; d += 0.2) for (const e of [d, -d]) for (const side of [1, -1]) hit ||= fits(at + e, side, strict);
    }
    if (hit) out.push(hit);
  }
  return out;
}


export function standFloorLamps(list, act, flat, parent) {
  return list.map((m, n) => {
    const g = new THREE.Group(); g.position.set(m.x, 0, m.z); g.rotation.y = m.yaw; g.userData.floorLamp = true; parent.add(g);
    const a = heap(flat); const s = n % 2 ? 1 : -1; const Y = 0xc8991c; const CABLE = 0x1c1c20; const z = 0.26; const tip = -0.5;
    
    for (const e of [-1, 1]) {
      a.box(0.03, 0.03, 0.34, e * 0.2, 0.015, z - 0.02, { hex: Y }); a.box(0.03, 0.34, 0.03, e * 0.2, 0.18, z - 0.08, { hex: Y });
      a.box(0.035, 0.035, 0.05, e * 0.185, 0.27, z - 0.05, { hex: DARK });
    }
    a.box(0.43, 0.03, 0.03, 0, 0.36, z - 0.08, { hex: Y }); a.box(0.13, 0.036, 0.04, 0, 0.36, z - 0.08, { hex: DARK });
    a.box(0.34, 0.24, 0.07, 0, 0.24, z, { rx: tip, hex: DARK }); a.box(0.36, 0.03, 0.09, 0, 0.35, z - 0.048, { rx: tip, hex: METAL });
    
    const x = s * 0.33;
    a.box(0.2, 0.26, 0.07, x, 1.32, 0.035, { hex: 0x8d9694 }); a.box(0.15, 0.2, 0.004, x, 1.32, 0.072, { hex: 0x15171a });
    for (const [i, hex] of [[-1, 0xb03024], [0, 0xd8d2c0], [1, 0x3a62a0]]) a.box(0.014, 0.17, 0.012, x + i * 0.035, 1.27, 0.08, { rz: i * 0.22, hex });
    a.box(0.2, 0.012, 0.26, s * 0.3, 0.007, 0.5, { ry: 0.5, hex: 0x8d9694 }); a.box(0.02, 0.02, 0.17, s * 0.06, 0.012, 0.52, { ry: -0.9, hex: 0xb03024 });
    a.box(0.024, 1.18, 0.024, x, 0.6, 0.014, { hex: CABLE }); a.box(0.024, 0.024, 0.2, x, 0.012, 0.1, { hex: CABLE });
    a.box(0.16, 0.024, 0.024, x - s * 0.08, 0.012, 0.19, { hex: CABLE });
    const c = new THREE.Color(COLOUR[act]).lerp(new THREE.Color(1, 1, 1), 0.55);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), new THREE.MeshBasicMaterial({ color: c, fog: false }));
    face.userData.noBake = true; face.position.set(0, 0.24 - Math.sin(tip) * 0.037, z + Math.cos(tip) * 0.037); face.rotation.x = tip;
    g.add(a.mesh(), face);
    const { out, y, intensity, radius, cutoff } = FLOOR_LAMP;
    return {
      x: m.x + Math.sin(m.yaw) * out, y, z: m.z + Math.cos(m.yaw) * out, colour: hexRgb(COLOUR[act]), intensity: intensity[act], radius, cutoff,
      kind: 'prop', floorLamp: true, glass: [face.material],
    };
  });
}
