



import * as THREE from 'three';

export const HOUSES = [
  { name: 'Greenport', main: 0xcdc7b6, hull: 0x4c4f49, light: 0x567565, glow: 0x7fe3b5, css: '#7fe3b5' },
  { name: 'Redcliff', main: 0x3d352f, hull: 0x24201d, light: 0x9a6a30, glow: 0xff7a1a, css: '#ff7a1a' },
];
const DARK = 0x23282f;
const GUN = 0x3d444d;
const STEEL = 0x7f8994;
const BRASS = 0xa8803f;


export function merge(parts) {
  const pos = []; const nor = []; const col = [];
  const c = new THREE.Color();
  for (const { g, color, at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] } of parts) {
    const flat = g.index ? g.toNonIndexed() : g.clone();
    flat.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale),
    ));
    flat.computeVertexNormals();
    for (const v of flat.attributes.position.array) pos.push(v);
    for (const v of flat.attributes.normal.array) nor.push(v);
    c.set(color);
    for (let i = 0; i < flat.attributes.position.count; i += 1) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const cut = (points, deep, b) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))),
  { depth: deep - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, b - deep / 2);

const side = (points, wide, b = 0.16) => cut(points, wide, b).rotateY(-Math.PI / 2);

const top = (points, tall, b = 0.16) => cut(points.map(([x, z]) => [x, -z]), tall, b).rotateX(-Math.PI / 2);
const both = (points) => [...points, ...points.slice().reverse().map(([x, z]) => [-x, z])]; 
const box = (w, h, d, b = 0.12) => side([[-d / 2, -h / 2], [d / 2, -h / 2], [d / 2, h / 2], [-d / 2, h / 2]], w, Math.min(b, w / 4, h / 4, d / 4));

const rod = (a, b, ra, rb = ra, n = 10) => {
  const A = new THREE.Vector3(...a); const B = new THREE.Vector3(...b); const dir = B.clone().sub(A); const l = dir.length();
  return new THREE.CylinderGeometry(rb, ra, l, n).rotateY(n === 4 ? Math.PI / 4 : 0)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...A.add(B).multiplyScalar(0.5).toArray());
};
const p = (g, color, at, turn, scale) => ({ g, color, at, turn, scale });
const two = (make) => [-1, 1].flatMap((s) => make(s));

const gun = (x, y, z0, z1, r) => {
  const l = z1 - z0; 
  return [
    p(rod([x, y, z0], [x, y, z1], r), GUN), p(rod([x, y, z0], [x, y, z0 + l * 0.38], r * 1.55, r * 1.35), STEEL),
    p(rod([x, y, z1 - l * 0.1], [x, y, z1 + l * 0.02], r * 1.7, r * 1.7, 8), DARK),
  ];
};

const pod = (h, s, x, z0, z1, high, wide) => {
  const m = (z0 + z1) / 2; const l = (z1 - z0) / 2; const n = Math.max(2, Math.round(l / 1.1));
  return [
    p(side([[z0, high * 0.62], [z0 + l * 0.35, 0.1], [z1 - l * 0.35, 0.1], [z1, high * 0.62], [z1 - l * 0.25, high], [z0 + l * 0.25, high]], wide, 0.2), DARK, [s * x, 0, 0]),
    ...Array.from({ length: n }, (_, i) => p(rod([s * (x + wide * 0.5 - 0.1), high * 0.38, m + (i - (n - 1) / 2) * (l * 1.35 / n)], [s * (x + wide * 0.5 + 0.22), high * 0.38, m + (i - (n - 1) / 2) * (l * 1.35 / n)], high * 0.27), GUN)),
    p(side([[z0 - 0.3, high * 0.72], [z0 + l * 0.2, high + 0.55], [z1 - l * 0.2, high + 0.55], [z1 + 0.2, high * 0.8], [z1 + 0.1, high * 0.55], [z0 + 0.2, high * 0.5]], wide * 1.12, 0.18), h.main, [s * x * 1.02, 0.12, 0]),
    p(box(wide * 0.5, 0.22, l * 0.8), h.light, [s * x * 1.02, high + 0.72, m]),
  ];
};


const BUILD = {
  trooper: (h) => ({
    body: two((s) => [
      p(rod([s * 0.8, 3.7, 0.1], [s * 1.35, 2.2, -0.6 * s - 0.5], 0.75, 0.6, 4), h.hull),
      p(rod([s * 1.35, 2.3, -0.6 * s - 0.5], [s * 1.4, 0.5, 0.7 - 0.6 * s], 0.5, 0.62, 4), GUN),
      p(box(1, 1.3, 0.5), h.light, [s * 1.36, 2.1, -0.6 * s - 1], [-0.35, 0, 0]),
      p(side([[-1.5, 0], [1, 0], [0.9, 0.7], [-0.5, 0.8]], 1.15, 0.1), DARK, [s * 1.4, 0, 0.6 - 0.6 * s]),
    ]).concat([p(box(2.1, 1, 1.5), DARK, [0, 3.8, 0])]),
    turret: [
      p(side([[-1.2, 4.3], [-1.7, 5.7], [-0.9, 6.9], [1.1, 7], [1.2, 4.4]], 2.8, 0.2), h.main),
      p(side([[-0.9, 0], [-1.1, 0.6], [-0.5, 1.2], [0.6, 1.1], [0.7, 0]], 1.1, 0.12), h.light, [0, 6.7, -0.4]),
      p(box(0.9, 0.24, 0.2, 0.04), h.glow, [0, 7.35, -1.5]),
      ...two((s) => [
        p(top(both([[0, -1.3], [0.95, -0.9], [1.15, 0.6], [0.5, 1.4]]), 1.5, 0.22), h.main, [s * 2.25, 6.5, 0], [0, 0, -s * 0.32]),
        p(box(0.5, 1.2, 1.6), h.light, [s * 3.1, 6.2, 0], [0, 0, -s * 0.32]),
        p(rod([s * 2.4, 5.8, 0], [s * 1.9, 4.6, -1.4], 0.42, 0.36, 6), GUN),
        p(rod([s * 0.75, 6.8, 1.5], [s * 1.05, 8.3, 2], 0.26, 0.34, 8), DARK),
      ]),
      p(box(1.9, 2.2, 1.1), GUN, [0, 5.9, 1.7]),
      p(box(0.75, 1.05, 3), DARK, [1.4, 4.7, -2]), p(box(0.5, 1.2, 0.8), BRASS, [1.4, 3.9, -1.7]),
      ...gun(1.4, 4.85, -3.2, -6.3, 0.2),
    ],
    muzzle: [1.4, 4.85, -6.4],
  }),
  prowler: (h) => ({
    body: [
      p(side([[-6, 1.6], [-6.4, 2.1], [-1.6, 3.7], [2.2, 4.2], [4.8, 3.6], [5, 1.7]], 3.6), h.hull),
      p(side([[-2.2, 3.5], [0.2, 4.6], [2.6, 4.5], [3.4, 3.7]], 2.3), DARK),
      p(side([[-6.7, 1.1], [-6.9, 1.6], [-4.4, 2.2], [-4.4, 1.1]], 5), STEEL),
      ...two((s) => [
        ...[-3.8, 0.2, 3.5].flatMap((z) => [
          p(rod([s * 2.2, 1.45, z], [s * 3.6, 1.45, z], 1.45, 1.45, 12), DARK), p(rod([s * 3.5, 1.45, z], [s * 3.75, 1.45, z], 0.7, 0.6, 8), STEEL),
          p(side([[z - 1.9, 2], [z - 1.1, 3.1], [z + 1.1, 3.1], [z + 1.8, 2.2], [z + 1.1, 2.7], [z - 1.1, 2.7]], 1.7, 0.08), h.main, [s * 2.9, 0.25, 0]),
        ]),
        p(box(0.4, 0.3, 0.4, 0.05), h.glow, [s * 1.4, 2.25, -6.1]),
        p(rod([s * 1.1, 3.2, 4.4], [s * 1.3, 4.6, 5.4], 0.3, 0.36, 8), GUN),
        p(box(0.3, 0.7, 4.4), h.light, [s * 1.9, 3, 0.6]),
      ]),
    ],
    turret: [
      p(top(both([[0, -1.9], [0.9, -1.7], [1.5, 0.2], [1.1, 1.9]]), 1.3), h.main, [0, 5.1, 1]),
      p(box(0.8, 0.8, 2.2), GUN, [-1.9, 5.2, 1.2]), p(box(0.8, 0.8, 2.2), GUN, [1.9, 5.2, 1.2]),
      ...gun(-0.45, 5.2, -0.6, -5.6, 0.2), ...gun(0.45, 5.2, -0.6, -5.6, 0.2),
      p(rod([-0.8, 5.7, 2.2], [-0.9, 9.5, 2.9], 0.06, 0.03, 4), DARK),
    ],
    muzzle: [0, 5.2, -5.8],
  }),
  bastion: (h) => ({
    body: [
      p(side([[-6.4, 1.5], [-7.6, 2.8], [-3.9, 4.9], [5.6, 5], [6.9, 4], [6.2, 1.4]], 6), h.hull),
      p(side([[-7.9, 1.6], [-8.3, 2.5], [-6.9, 3.3], [-6.4, 1.6]], 7.4), STEEL),
      ...two((s) => [
        ...pod(h, s, 4.7, -7.6, -0.5, 3.3, 2.7), ...pod(h, s, 4.7, 0.3, 7, 3.5, 2.7),
        p(box(0.6, 0.45, 0.4, 0.05), h.glow, [s * 2.1, 3.5, -7]),
        p(box(1.7, 0.5, 2.6), GUN, [s * 1.4, 5.2, 5]), p(rod([s * 2.6, 4.6, 5.8], [s * 2.8, 6.4, 7.2], 0.42, 0.5, 8), DARK),
      ]),
      p(box(1.3, 0.12, 4.6, 0.04), h.light, [0, 4.35, -5.1], [0.52, 0, 0]),
    ],
    turret: [
      p(top(both([[0, -4.4], [1.7, -4.3], [3.7, -1.5], [3.4, 3.2], [2.1, 4.8]]), 2.5, 0.35), h.main, [0, 6.4, 0.2]),
      p(top(both([[0, -2.2], [1.4, -2], [2.3, 0], [1.8, 2.6]]), 0.8, 0.2), h.light, [0, 7.9, 0.8]),
      ...two((s) => [
        p(side([[-4.4, 5.5], [-4.9, 6.4], [-2.2, 7.6], [1.4, 7.5], [1.4, 5.4]], 0.6), GUN, [s * 3.6, 0, 0], [0, s * -0.12, 0]),
        ...gun(s * 0.85, 6.5, -3.6, -13, 0.42),
        ...[0, 1, 2].map((i) => p(rod([s * 3.7, 7.5, 2 + i * 0.7], [s * 4.5, 8.3, 1.7 + i * 0.7], 0.24, 0.24, 6), DARK)),
      ]),
      p(box(2.6, 1.6, 1.4), DARK, [0, 6.5, -4]),
      p(rod([1.3, 7.8, 1.6], [1.3, 8.8, 1.6], 0.75, 0.65, 8), STEEL), ...gun(1.3, 9.1, 1.4, -2, 0.16),
      p(box(3.4, 1.5, 1.6), GUN, [0, 6.5, 5.2]), p(rod([-2, 7.5, 3.8], [-2.3, 12.5, 4.6], 0.07, 0.03, 4), DARK),
    ],
    muzzle: [0, 6.5, -13.2],
  }),
  longbow: (h) => ({
    body: [
      p(top(both([[0, -4.6], [1.9, -4], [2.9, -1], [2.9, 2.6], [1.7, 4.8]]), 1.9, 0.3), h.main, [0, 5, 0]),
      p(top(both([[0, -3], [1.6, -2.6], [1.8, 2.6]]), 1.2), DARK, [0, 3.7, 0]),
      ...two((s) => [-1, 1].flatMap((f) => [
        p(rod([s * 2.2, 5, f * 2.6], [s * 5.2, 7.2, f * 4.9], 0.8, 0.62, 4), GUN),
        p(rod([s * 5.2, 7.5, f * 4.9], [s * 6.6, 0.8, f * 6.7], 0.95, 0.42, 4), h.hull),
        p(rod([s * 3.2, 4.4, f * 3.5], [s * 5.9, 3.6, f * 5.8], 0.22, 0.22, 6), STEEL),
        p(rod([s * 6.6, 1, f * 6.7], [s * 6.7, 0, f * 6.8], 0.7, 1.4, 6), DARK),
        p(box(1.5, 0.5, 1.5), h.light, [s * 5.2, 7.9, f * 4.9]),
      ])),
    ],
    turret: [
      p(top(both([[0, -2.2], [2.1, -1.8], [2.4, 2], [1.3, 3]]), 1.8, 0.25), h.main, [0, 6.8, 0.8]),
      ...two((s) => [p(side([[-1.5, 7], [-0.8, 10], [1.2, 10.4], [2.4, 7]], 0.7), GUN, [s * 1.55, 0, 0.6]), p(rod([s * 1, 8.4, 1.4], [s * 0.9, 12, -4], 0.24, 0.2, 8), STEEL)]),
      p(rod([0, 6.9, 4.4], [0, 11.2, -1.6], 1.35, 1.15, 10), GUN), p(rod([0, 11.2, -1.6], [0, 18.6, -11.6], 0.78, 0.6, 10), STEEL),
      p(rod([0, 17.6, -10.2], [0, 19.4, -12.7], 1.15, 1.15, 8), DARK), p(rod([0, 12.6, -3.5], [0, 13.5, -4.7], 1.2, 1.2, 8), BRASS),
      p(box(1.6, 1.2, 1.8), h.light, [-2.4, 8.2, 1.4]),
    ],
    muzzle: [0, 19.5, -12.8],
  }),
  kestrel: (h) => ({
    body: [
      p(side([[-8.4, -0.5], [-8.2, 0], [-3.6, 1.6], [0.6, 2.2], [6.6, 1.1], [7.2, 0.2], [2, -1.3], [-5, -1.2]], 2.4, 0.3), h.hull),
      p(side([[-5.6, 0.9], [-3.4, 2.2], [-0.8, 2.6], [0.4, 1.8]], 1.3, 0.2), DARK),
      ...two((s) => [
        p(top([[s * 0.8, 3.2], [s * 0.8, -1], [s * 8.8, -4.6], [s * 9.2, -3.6], [s * 6.2, 1.4]], 0.5, 0.12), h.main, [0, 0.8, 0], [0, 0, s * 0.08]),
        p(box(0.7, 0.3, 3), h.light, [s * 7.3, 1.6, -2.4], [0, s * -0.42, 0]),
        p(rod([s * 4.1, 0.2, -2], [s * 4.1, 0.4, 4.2], 1.35, 1.1, 10), GUN), p(rod([s * 4.1, 0.4, 4.1], [s * 4.1, 0.45, 4.8], 0.8, 0.95, 10), h.glow),
        p(box(1.5, 1.1, 3), DARK, [s * 6.2, -0.3, -1.6]), ...[-0.35, 0.35].map((o) => p(rod([s * 6.2 + o, -0.3, -3], [s * 6.2 + o, -0.3, -3.8], 0.26, 0.08, 6), h.light)),
        p(side([[4.4, 1], [6.4, 4.4], [7.6, 4.4], [7.1, 0.8]], 0.3, 0.06), h.main, [s * 1.3, 0, 0], [0, 0, -s * 0.4]),
      ]),
      ...gun(0, -1.5, -3.4, -8, 0.22), p(box(1, 0.9, 1.8), DARK, [0, -1.4, -3]),
    ],
    turret: null,
    muzzle: [0, -1.5, -8.2],
  }),
  
  mauler: (h) => ({
    body: [
      p(side([[-3.6, 3.6], [-3.9, 5.4], [-1.6, 7.6], [1.6, 7], [5.2, 4.6], [5.4, 3], [1, 2.6]], 3.6, 0.7), 0x4a3b3a),
      ...[[-3, 6.6, 2.6, 0.6], [-1, 7.6, 2.8, 0.2], [1.2, 7.2, 2.6, -0.15], [3.3, 6, 2.1, -0.4]].map(([z, y, w, t]) => p(top(both([[0, -1.3], [w * 0.7, -0.9], [w, 0.7], [w * 0.4, 1.6]]), 0.7, 0.2), h.main, [0, y, z], [t, 0, 0])),
      ...[[-2.2, 7.6, 2.4], [-0.1, 8, 2.8], [2.1, 7.1, 2.2], [4, 5.7, 1.5]].map(([z, y, l]) => p(rod([0, y, z], [0, y + l, z + l * 0.7], 0.42, 0.03, 5), 0xd8c7a4)),
      p(side([[-7.8, 2.9], [-7.6, 3.7], [-5.2, 5.3], [-3, 5.6], [-3, 3.4], [-5, 3.1]], 2.2, 0.35), h.main),
      p(side([[-7.4, 2], [-7.3, 2.6], [-4.4, 3.1], [-3.4, 2.7], [-4.6, 1.9]], 1.9, 0.2), 0x2c2224),
      ...two((s) => [
        p(rod([s * 0.9, 4.8, -4.9], [s * 2.2, 5.3, -8.6], 0.42, 0.03, 6), 0xd8c7a4), p(box(0.4, 0.22, 0.6, 0.04), h.glow, [s * 1.12, 4.2, -6.2]),
        ...[0, 1, 2].map((i) => p(rod([s * 0.7, 2.9, -7.2 + i * 0.7], [s * 0.72, 2, -7.35 + i * 0.7], 0.15, 0.02, 4), 0xd8c7a4)),
        p(rod([s * 1.8, 6, -2.2], [s * 3.6, 3.7, -3.5], 1.15, 0.8, 6), 0x4a3b3a), p(rod([s * 3.6, 3.9, -3.5], [s * 3.3, 0.6, -5], 0.85, 0.7, 6), 0x3a2e2f),
        p(top(both([[0, -1.3], [1, -0.8], [1, 1]]), 0.8, 0.2), h.light, [s * 3.2, 5.6, -2.6], [0, 0, -s * 0.6]),
        p(rod([s * 1.5, 4.6, 3.6], [s * 2.9, 2.9, 4.6], 1, 0.65, 6), 0x4a3b3a), p(rod([s * 2.9, 3, 4.6], [s * 2.7, 0.4, 3.9], 0.6, 0.5, 6), 0x3a2e2f),
        ...[-0.55, 0, 0.55].flatMap((o) => [p(rod([s * 3.3 + o, 0.7, -5.2], [s * 3.3 + o * 1.4, 0.05, -6.8], 0.26, 0.03, 5), 0xd8c7a4), p(rod([s * 2.7 + o * 0.8, 0.5, 3.8], [s * 2.7 + o, 0.05, 2.8], 0.2, 0.03, 5), 0xd8c7a4)]),
      ]),
    ],
    turret: null,
    muzzle: [0, 3.4, -8],
  }),
  
  colossus: (h) => ({
    body: [
      ...two((s) => [
        p(rod([s * 4, 16, 0.5], [s * 6.3, 10.2, -2.6 * s - 1.5], 2.5, 1.9, 4), h.hull), p(rod([s * 6.3, 10.6, -2.6 * s - 1.5], [s * 6.6, 2.4, 2.4 - 2.6 * s], 1.6, 2, 4), GUN),
        p(side([[-1.5, -2.6], [-2.2, 1.4], [-0.6, 2.8], [0.6, 1.6], [0.5, -2.4]], 3.4, 0.3), h.light, [s * 6.4, 10, -2.6 * s - 2]),
        p(rod([s * 4.9, 12.6, 1.2 - 1.4 * s], [s * 5.9, 4.4, 3.8 - 2.6 * s], 0.5, 0.5, 8), STEEL), p(rod([s * 7.4, 9.2, 0.4 - 2.6 * s], [s * 7.2, 3.6, 3.8 - 2.6 * s], 0.42, 0.42, 8), BRASS),
        p(top(both([[0, -4.4], [1.7, -4.2], [2.9, -1], [2.5, 2.6]]), 2, 0.4), DARK, [s * 6.6, 1, 1.6 - 2.6 * s]),
        ...[-1.6, 0, 1.6].map((o) => p(side([[-2.4, 0], [-1.6, 1.5], [0, 1.9], [0, 0]], 1.3, 0.15), h.main, [s * 6.6 + o, 0.6, -2 - 2.6 * s])),
      ]),
      p(box(7.4, 3.6, 5, 0.5), DARK, [0, 16.4, 0.6]),
    ],
    turret: [
      p(side([[-6.2, 19.6], [-8, 22.4], [-5.4, 27], [1.6, 29.4], [6, 27.6], [6.6, 21.4], [3, 18.2]], 11, 0.7), h.main),
      p(side([[-7.4, 21.4], [-10.4, 22.2], [-10, 23.8], [-7, 26], [-5, 25.6], [-5.4, 21.6]], 3.8, 0.4), h.light),
      p(box(3, 0.5, 0.4, 0.08), h.glow, [0, 23.9, -9.8]),
      p(top(both([[0, -4], [2.6, -3.4], [3.4, 2.4], [1.8, 4]]), 1.2, 0.3), GUN, [0, 29.4, 0.8]),
      ...two((s) => [
        p(top(both([[0, -5], [2.6, -4.2], [3.7, 0], [3, 4.6]]), 3.6, 0.6), h.main, [s * 9.2, 26.4, 0.4], [0, 0, -s * 0.2]),
        p(top(both([[0, -4.2], [1.3, -3.4], [1.7, 3.4]]), 0.5, 0.1), h.light, [s * 9.5, 28.5, 0.4], [0, 0, -s * 0.2]),
        p(rod([s * 2.6, 27, 5.2], [s * 3.4, 34.5, 7.4], 1.1, 1.3, 8), GUN), p(rod([s * 3.4, 34.4, 7.4], [s * 3.45, 35.2, 7.6], 0.95, 0.95, 8), h.glow),
        ...[0, 1, 2, 3].map((i) => p(rod([s * 9.2 + (i % 2 ? 0.9 : -0.9), 29.4 + (i > 1 ? 1.5 : 0), 2], [s * 9.2 + (i % 2 ? 0.9 : -0.9), 29.7 + (i > 1 ? 1.5 : 0), -5.4], 0.55, 0.5, 8), DARK)),
        p(box(4.2, 3.6, 4.4, 0.4), GUN, [s * 9.2, 30, 1.6]),
      ]),
      p(rod([9.8, 24.4, 0], [10.4, 19, -3], 1.7, 1.5, 6), GUN), p(box(4, 4.4, 8, 0.6), h.hull, [10.6, 18, -5]),
      ...[0, 1, 2, 3, 4, 5].map((i) => p(rod([10.6 + Math.cos(i * 1.047) * 1.05, 18 + Math.sin(i * 1.047) * 1.05, -8], [10.6 + Math.cos(i * 1.047) * 1.05, 18 + Math.sin(i * 1.047) * 1.05, -19], 0.42, 0.4, 8), STEEL)),
      p(rod([10.6, 18, -14], [10.6, 18, -15], 1.7, 1.7, 10), DARK),
      p(rod([-9.8, 24.4, 0], [-10.4, 19, -2], 1.7, 1.5, 6), GUN), p(box(4.4, 5, 8.4, 0.7), h.hull, [-10.6, 18, -4]),
      p(rod([-10.6, 18, -7], [-10.6, 18, -21], 1.7, 1.35, 10), GUN), p(rod([-10.6, 18, -20], [-10.6, 18, -23.4], 2.2, 2.2, 8), DARK), p(rod([-10.6, 18, -12], [-10.6, 18, -13.4], 2.1, 2.1, 8), BRASS),
    ],
    muzzle: [-10.6, 18, -23.6],
  }),
};

export function machineKit(chassis, houseSide) {
  const k = BUILD[chassis](HOUSES[houseSide]);
  return { body: merge(k.body), turret: k.turret && merge(k.turret), muzzle: k.muzzle };
}


export const OUTLINE = {
  trooper: 'M13 38V26l-3-2v-9l4-3V8l2-3h4l2 3v4l4 3v3h11v4H26v2l-3 2v12h-4l-1-10-1 10z',
  prowler: 'M4 32v-9l9-4h6l2-5h7v3h12v3H29l-1 1 8 3v8zM6 34a4 4 0 1 0 8 0zM25 34a4 4 0 1 0 8 0z',
  bastion: 'M2 34v-8l4-3h5l2-7 4-2h9l3 3h16v4H29l-1 2h7l4 4v7l-4 4H6z',
  longbow: 'M6 38l3-13h4l-1-5h5L33 4l5 5-13 12v4h6l4 13h-4l-4-8H15l-5 8z',
  kestrel: 'M2 22l12-3 8-1 4-8h4l-1 8 12 2v4l-12 2h-3v5h-7v-5l-13-1z',
  mauler: 'M5 38l2-14 4-7 3 3 3-6 4 5 4-5 2 6 7 2 5 6-6 1 2 4-5-1-3-2 1 8h-4l-2-8h-8l-3 8z',
};
