


import * as THREE from 'three';
import { shell, turned, ball, join, coarse } from './armour.js';
import { LIVERY, DARK, GUN, STEEL, gun, two } from './cityMachines.js';
import { crab } from './giants.js';

export const PLACED = ['cart', 'nest', 'wall', 'leg'];
const STONE = 0x8f8778; const OLD = 0x6f685b; const WOOD = 0x5a4630; const CLOTH = 0xcfc4a4;
const COATS = [0xb9ab88, 0x7d8a74, 0x8c6a4a, 0xa39a8c, 0x5f6b66];
const line = (a, b, r, color, end = r) => turned([a, b], [[0, r], [1, end]], color, { along: 1, around: 8 });
const slab = (a, b, w, t, color, more = {}) => shell([a, b], [[0, w * 0.9, t * 0.85], [0.1, w, t], [0.9, w, t], [1, w * 0.9, t * 0.85]], { color, ...more });

const person = (x, z, i, y = 0, k = 1.35) => [turned([[x, y, z], [x, y + 1.35 * k, z]], [[0, 0.42 * k], [0.55, 0.36 * k], [1, 0.2 * k]], COATS[i % COATS.length], { along: 1, around: 7 }), ball([x, y + 1.62 * k, z], 0.26 * k, 0xc9a88a)];

const BUILD = {
  
  cart(h) {
    const wheel = (s, z) => turned([[s * 1.75, 1.1, z], [s * 2.15, 1.1, z]], [[0, 1.1], [1, 1.1]], DARK, { along: 1, around: 12, ends: [WOOD, STEEL] });
    return [[
      slab([0, 1.9, 4], [0, 1.9, -4], 1.75, 0.3, WOOD), two((s) => [slab([s * 1.75, 2.6, 4], [s * 1.75, 2.6, -4], 0.12, 0.6, WOOD), wheel(s, 2.6), wheel(s, -2.6)]),
      shell([[0, 3.6, 4.1], [0, 4.0, 0.4], [0, 3.7, -3]], [[0, 1.75, 1.3], [0.5, 1.95, 1.55], [1, 1.7, 1.25]], { color: CLOTH, form: 'round', n: 2.6, seams: [0.33, 0.66], ends: [DARK, DARK] }),
      slab([0, 2.6, -3.2], [0, 2.6, -5.4], 1.3, 0.75, 0x7a6b4c), line([-0.9, 4.9, 1.4], [0.9, 5.2, -1.2], 0.38, 0x8c6a4a), slab([-0.8, 5.3, 1.8], [0.7, 5.4, 0.4], 0.5, 0.35, 0x5f6b66),
      line([1.5, 3, 4.3], [1.5, 5.2, 4.6], 0.1, DARK), ball([1.5, 5.2, 4.6], 0.42, h.glow),
    ], [person(-3.3, 1.8, 0), person(-3.5, -1.6, 1), person(3.4, 3, 2), person(3.6, 0.2, 3, 0, 0.95), person(3.1, -3.4, 4), person(-3.1, 4.6, 2, 0, 0.9)]];
  },
  
  nest(h) {
    const ring = Array.from({ length: 9 }, (_, i) => { const [a, b] = [(i / 9) * Math.PI * 2, ((i + 0.86) / 9) * Math.PI * 2]; const at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r];
      return shell([at(a, 7.4, 1.1), at((a + b) / 2, 7.9, 1.2), at(b, 7.4, 1.1)], [[0, 1.5, 1.7], [0.5, 1.7, 1.9], [1, 1.5, 1.7]], { color: i % 3 ? STONE : OLD }); });
    return [[ring, turned([[0, -0.4, 0], [0, 1.2, 0]], [[0, 6.4], [1, 5.8]], 0x3f3b33, { around: 14 }), line([-6.6, 2, 3.2], [-7.4, 7.6, 3.8], 0.16, STEEL), slab([-7.4, 7.2, 3.8], [-7.4, 5.4, 3.8], 0.9, 0.1, h.plate)], [
      turned([[0, 1, 0], [0, 2.6, 0]], [[0, 3], [1, 2.6]], h.frame),
      shell([[0, 3.8, 3.4], [0, 4.1, 0], [0, 3.5, -3.4]], [[0, 2, 1.1], [0.45, 3.1, 1.6], [1, 2, 1]], { color: h.main, seams: [0.5], inlay: [0.1, 0.5, h.deep] }),
      two((s) => gun([s * 1.05, 3.8, -2.6], [s * 1.05, 4.6, -11.6], 0.46)), ball([0, 5.5, 0.4], 0.5, h.glow),
    ]];
  },
  
  wall(h) {
    return [-13.4, 0, 13.4].map((x, i) => [
      shell([[x - 6.6, 4.4, 0], [x + 6.6, 4.4, 0]], [[0, 2.3, 4.6], [0.5, 2.5, 4.8], [1, 2.3, 4.6]], { color: STONE, seams: [0.5] }), slab([x - 6.5, 9.5, 0], [x + 6.5, 9.5, 0], 2.9, 0.4, OLD),
      ...[-4.4, 0, 4.4].map((q) => shell([[x + q, 0, 3.6], [x + q, 8.4, 1.9]], [[0, 0.8, 1.3], [1, 0.7, 0.4]], { color: OLD, up: [0, 0, 1] })),
      slab([x - 3, 6.2, 2.75], [x + 3, 6.2, 2.75], 0.12, 0.7, h.plate), i === 1 ? [line([x, 9.6, 0], [x, 12.4, 0], 0.3, STEEL), ball([x, 12.8, 0], 0.7, h.glow)] : [],
    ]);
  },
  
  leg(h) {
    const BONE = 0x9a6a30;
    return [
      [turned([[0, 0, 0], [0, 2.6, 0]], [[0, 5.4], [0.5, 4.2], [1, 2.4]], h.frame, { seams: [0.5] }), ...[0, 1, 2].map((q) => { const a = q * 2.09 + 0.5; return shell([[Math.cos(a) * 3.4, 1.5, Math.sin(a) * 3.4], [Math.cos(a) * 7.4, 0.3, Math.sin(a) * 7.4]], [[0, 1.6, 1.2], [0.7, 1.4, 0.7], [1, 0.4, 0.2]], { color: BONE }); })],
      [shell([[0, 0, 0], [0, LONG * 0.55, 0], [0, LONG, 0]], [[0, 1.3, 1.4], [0.35, 1.9, 2.1], [0.75, 2.9, 3], [1, 1.8, 1.9]], { color: h.main, up: [0, 0, -1], seams: [0.3, 0.6], bands: [[0, 0.22, BONE]] }), ball([0, LONG, 0], 2.7, GUN), ball([0, 0, 0], 1.9, GUN)],
      [shell([[0, 0, 0], [0, SHORT, 0]], [[0, 2, 2.1], [0.45, 2.8, 2.8], [1, 2.2, 2.2]], { color: h.main, up: [0, 0, -1], seams: [0.4, 0.75], inlay: [0.2, 0.8, h.plate] }), line([0.4, 1, 2.6], [0.4, SHORT - 1, 2.6], 0.5, STEEL)],
    ];
  },
};
const LONG = 28; const SHORT = 16; 


function whole(make) {
  coarse(true); const g = join(make()); coarse(false);
  if (!g.attributes.rim) { const all = new Float32Array(g.attributes.position.count * 2); for (let i = 0; i < all.length; i += 2) { all[i] = 9; all[i + 1] = 18; } g.setAttribute('rim', new THREE.BufferAttribute(all, 2)); }
  return g;
}

export function placedKit(chassis, side) {
  const parts = BUILD[chassis](LIVERY[side]).map((_, i) => whole(() => BUILD[chassis](LIVERY[side])[i]));
  return { chassis, parts, geo: whole(() => (chassis === 'leg' ? crab().parts : BUILD[chassis](LIVERY[side]))) };
}

const UP = new THREE.Vector3(0, 1, 0); const D = new THREE.Vector3(); const A = new THREE.Vector3(); const B = new THREE.Vector3(); const K = new THREE.Vector3();

function between(m, a, b, long) { D.subVectors(b, a); const l = D.length() || 1; m.position.copy(a); m.quaternion.setFromUnitVectors(UP, D.divideScalar(l)); m.scale.set(1, l / long, 1); }
const ease = (t) => t * t * (3 - 2 * t);
const STEP = 13; const DOWN = 0.7; 


export function createPlaced(kit, solid, ghost = null, corner = [1, 1]) {
  const mesh = new THREE.Object3D(); const inner = new THREE.Object3D(); mesh.add(inner);
  const ghosts = [];
  const parts = kit.parts.map((g) => {
    const m = new THREE.Mesh(g, solid); m.castShadow = true; m.receiveShadow = true; m.renderOrder = 2; inner.add(m);
    if (ghost) { const t = new THREE.Mesh(g, ghost); t.renderOrder = 1; t.visible = false; m.add(t); ghosts.push(t); }
    return m;
  });
  const { chassis } = kit; let gone = corner[0] * corner[1] > 0 ? 0 : 0.5; let kick = 0; let jolt = 0; let bob = 0; let facing = 0;
  const me = {
    mesh, kit, low: 0, fallTime: { cart: 1.4, nest: 1.2, wall: 2.6, leg: 2.4 }[chassis], stomp: false,
    through: { renderOrder: 1, set visible(v) { for (const g of ghosts) g.visible = v; } },
    
    hip: new THREE.Vector3(-corner[0] * 7, 27, -corner[1] * 10), gunAt: new THREE.Vector3(0, 36, 0),
  };
  me.walk = (ahead, turned1, dt) => {
    const was = gone % 1; gone += Math.abs(ahead) / (chassis === 'leg' ? STEP : 3); me.stomp = chassis === 'leg' && gone % 1 < was;
    kick = Math.max(0, kick - dt * 3); jolt = Math.max(0, jolt - dt * 4); if (chassis === 'cart') bob += Math.abs(ahead) * 1.6;
  };
  me.fire = () => { kick = 1; };
  me.hit = (hard) => { jolt = Math.min(1, jolt + hard); };
  function leg(foot, hip) {
    parts[0].position.copy(foot); A.copy(foot); A.y += 2.2; 
    K.set(hip.x * 0.42 + corner[0] * 6.5, Math.max(4, hip.y + 4.5), hip.z * 0.42 + corner[1] * 3.5); if (hip.y < 12) K.y = 3 + hip.y * 1.2;
    between(parts[1], A, K, LONG); between(parts[2], K, hip, SHORT);
  }
  me.pose = (hull, aim, still = false) => {
    facing = hull;
    if (chassis === 'cart') { inner.rotation.set(0, hull, still ? 0 : Math.sin(bob * 0.5) * 0.02 + jolt * 0.05); parts[1].position.y = still ? 0 : Math.abs(Math.sin(bob)) * 0.22; } else if (chassis === 'nest') { parts[1].rotation.y = aim; const back = still ? 0 : kick * kick * 1.1; parts[1].position.set(Math.sin(aim) * back, 0, Math.cos(aim) * back); } else if (chassis === 'leg') {
      const p = gone % 1; const q = p < DOWN ? 0 : (p - DOWN) / (1 - DOWN); const half_ = STEP * DOWN / 2;
      B.set(0, still ? 0 : Math.sin(q * Math.PI) * 5, still ? 0 : p < DOWN ? half_ - p * STEP : -half_ + 2 * half_ * ease(q)); leg(B, me.hip);
    } else inner.position.x = jolt * 0.15;
  };
  me.fall = (t, hull, aim, mirror) => {
    const s = mirror ? -1 : 1; const k = ease(Math.min(1, t));
    if (chassis === 'cart') { inner.rotation.set(0.1 * k, hull, s * 1.25 * k); inner.position.y = 0.9 * k; } else if (chassis === 'nest') { parts[1].rotation.set(0.32 * k, aim, s * 0.42 * k); parts[1].position.y = -1.3 * k; } else if (chassis === 'wall') {
      parts.forEach((p, i) => { const j = i - 1; p.position.set(0, -(5.4 + (i % 2) * 1.6) * k, (0.8 + i * 0.7) * k); p.rotation.set((0.16 + 0.1 * i) * k, 0.05 * j * k, (j || 0.4) * 0.11 * k); });
    } else { B.set(0, 0, 0); A.copy(me.hip); leg(B, D.set(A.x + corner[0] * 26 * k, A.y + (1.6 - A.y) * k * k, A.z + corner[1] * 9 * k).clone()); }
  };
  me.muzzle = (v) => (chassis === 'leg' ? v.copy(me.gunAt) : chassis === 'nest' ? v.set(1.05, 4.6, -11.6).applyAxisAngle(UP, parts[1].rotation.y) : v.set(0, 4, 0).applyAxisAngle(UP, facing));
  me.dispose = () => {}; 
  me.pose(0, 0, true);
  return me;
}


export const GROUND = {
  
  body: () => whole(() => { const c = crab(); return [c.parts[0], c.parts[2], c.parts[3]]; }),
  
  dropship: () => whole(() => {
    const h = LIVERY[0];
    return [
      shell([[-7, 1.6, 15], [-5.5, 2.6, 8], [-3.5, 2.2, 2]], [[0, 1.2, 1.3], [0.3, 3.4, 2.7], [1, 3.6, 2.9]], { color: h.main, seams: [0.3, 0.7], ends: [h.main, DARK] }),
      shell([[3.4, 2.2, -1.5], [5, 2.4, -8], [8.6, 1, -15]], [[0, 3.5, 2.9], [0.55, 3.3, 2.6], [1, 1.2, 0.9]], { color: h.main, seams: [0.25, 0.6], ends: [DARK, h.plate] }),
      shell([[-7.6, 2.6, 8.6], [-13, 7.6, 9.8], [-17, 14.4, 11.5]], [[0, 2.8, 0.5], [0.6, 2.1, 0.35], [1, 1.1, 0.2]], { color: h.plate, up: [0, 0, 1], seams: [0.5] }),
      shell([[8, 1.4, -5], [17, 0.5, -3]], [[0, 2.6, 0.5], [1, 1.5, 0.25]], { color: h.plate, seams: [0.4] }),
      turned([[13, 1.8, -7], [14.6, 1.8, 0.6]], [[0, 1.7], [0.5, 2.1], [1, 1.6]], GUN, { ends: [DARK, DARK] }), ...[-1.4, 0, 1.6].map((x, i) => line([x, 1.8 + i * 0.4, 1.6 - i * 0.5], [x + 0.6, 2.6, -1.5], 0.18, STEEL)),
    ];
  }),
  person: () => whole(() => person(0, 0, 1, 0, 1.6)),
  street: () => whole(() => [line([0, 0, 0], [0, 7, 0], 0.2, DARK), line([0, 7, 0], [1.4, 7.4, 0], 0.16, DARK), turned([[0, 0, 0], [0, 0.6, 0]], [[0, 0.7], [1, 0.4]], OLD)]),
};
