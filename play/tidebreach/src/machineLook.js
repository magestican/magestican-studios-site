



import { shell, turned, ball, coarse } from './armour.js';
import { LIVERY, DARK, GUN, STEEL, two, gun, piston, rack, RACK } from './cityMachines.js';
import { FITTED } from './sim/data.js';

const HOUSE = LIVERY[0];
const BANDED = 0xdcd4bd; const BAND = 0x23423a;

export const COATS = [
  HOUSE,
  { ...HOUSE, main: 0x3f9479, deep: 0xcfc6ae, plate: 0xe4dcc6 },
  { ...HOUSE, main: 0x2c5a45, deep: 0x16332a, plate: 0xcdbf97 },
  { ...HOUSE, main: BANDED, deep: BAND, plate: BAND, stripe: { on: BANDED, bands: [[0.18, 0.32, BAND], [0.5, 0.64, BAND]] } },
  { ...HOUSE, main: 0xfbf8f0, deep: 0xdfe6da, plate: 0xb7a070 },
];
export const liveryOf = (side, paint = 0) => (side === 0 && COATS[paint]) || LIVERY[side];


export const lookOf = (m) => ({ branch: m.branch ?? m.way ?? 0, parts: m.parts || [], paint: m.paint || 0, gun: m.weapon || '' });

export const lookKey = (chassis, { branch = 0, parts = [], paint = 0, gun: has = '' } = {}) => `${chassis} ${has === FITTED[chassis] ? '' : has} ${branch} ${paint} ${[...parts].sort().join('+')}`;

const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const tube = (a, b, r, color, end = r, more = {}) => turned([a, b], [[0, r], [1, end]], color, { along: 1, around: 8, ...more });
const box = (a, b, w, t, color, up = [0, 1, 0]) => shell([a, b], [[0, w * 0.82, t * 0.7], [0.12, w, t], [0.88, w, t], [1, w * 0.82, t * 0.7]], { color, up });
const drum = (a, b, r, color = GUN, end = STEEL) => turned([a, b], [[0, r * 0.8], [0.1, r], [0.9, r], [1, r * 0.8]], color, { along: 1, ends: [end, end], around: 10 });

const brake = (a, b, r) => turned([a, b], [[0, r * 0.6], [0.12, r], [0.42, r], [0.5, r * 0.6], [0.6, r], [0.9, r], [1, r * 0.7]], GUN, { along: 1, ends: [GUN, 0x07090b], around: 10 });


const PLACE = {
  trooper: {
    stacks: [[[-0.42, 7.1, 1.7], [-0.95, 9.6, 3.2]], [[0.42, 7.1, 1.7], [0.95, 9.6, 3.2]]], stack: [0.36, 1], bore: 0.27, drums: [[[1.45, 6.0, -2.4], [2.75, 6.0, -2.4]]], wide: 0.75,
    arm: [[-1.5, 7.3, 0.9], [-2.9, 9.9, 0.7], [-3.2, 9.0, -1.9]], thick: [0.2, 1], cells: [[-1.75, 3.0, 0.9], [0, 0, 0.72], [0, 1.7, 0]], cell: [0.32, 0],
  },
  prowler: {
    stacks: [[[-1.05, 3.5, 4.3], [-1.5, 6.4, 6.6]], [[1.05, 3.5, 4.3], [1.5, 6.4, 6.6]]], stack: [0.52, 0], bore: 0.27, drums: [[[-1.5, 5.9, 1.9], [1.5, 5.9, 1.9]]], wide: 0.85,
    arm: [[-1.9, 3.1, 2.4], [-3.7, 7.4, 2.4], [-3.9, 6.2, -1.2]], thick: [0.25, 0], cells: [[-2.35, 3.1, -2.2], [0, 0, 1.0], [0, 1.5, 0]], cell: [0.42, 0], back: [[0, 1.0, 5.6], [0, 5.0, 6.0], 2.5],
  },
  bastion: {
    stacks: [[[-2.5, 4.4, 6.2], [-3.1, 8.6, 8.4]], [[2.5, 4.4, 6.2], [3.1, 8.6, 8.4]]], stack: [0.72, 0], bore: 0.6, drums: [[[-2.6, 8.1, 4.0], [2.6, 8.1, 4.0]]], wide: 1.5,
    arm: [[-5.0, 4.2, 4.0], [-6.9, 10.2, 3.6], [-7.0, 8.6, -1.6]], thick: [0.36, 0], cells: [[-5.9, 5.0, -4.6], [0, 0, 1.45], [1.9, 0, 0]], cell: [0.62, 0], back: [[0, 1.0, 8.2], [0, 5.9, 8.8], 5.4],
  },
  longbow: {
    stacks: [[[-1.7, 5.6, 4.2], [-2.4, 9.4, 6.9]], [[1.7, 5.6, 4.2], [2.4, 9.4, 6.9]]], stack: [0.66, 0], ahead: [0, 0.6, -0.8], bore: 0.95, drums: [[[-3.5, 8.2, 2.9], [-1.4, 8.2, 2.9]]], wide: 1.45,
    arm: [[2.4, 5.9, 0.6], [4.3, 11.0, 0.6], [4.4, 9.6, -3.8]], thick: [0.32, 0], cells: [[-1.3, 4.9, -4.9], [1.3, 0, 0], [0, 2.1, 0]], cell: [0.6, 0], back: [[0, 3.0, 5.4], [0, 8.4, 6.2], 3.4],
  },
  kestrel: {
    stacks: [[[0, 2.0, 2.6], [0, 2.7, 8.6]]], stack: [0.95, 0], bore: 0.34, drums: [[[-5.6, 1.7, -1.6], [-5.6, 1.7, 1.6]], [[5.6, 1.7, -1.6], [5.6, 1.7, 1.6]]], wide: 0.72,
    arm: [[-1.3, 1.5, 2.6], [-2.8, 5.2, 1.8], [-3.0, 4.2, -2.2]], thick: [0.24, 0], cells: [[-4.4, 1.35, 1.0], [0.95, 0.1, 0], [0, 0, 2.2]], cell: [0.44, 0],
  },
  mauler: { cells: [[-2.5, 5.4, 1.2], [0, -0.2, 1.05], [0, 1.7, 0.1]], cell: [0.46, 0] },
};
const LONGER = 9.5; 

const PART = {
  
  engine(h, p, put) {
    const [r, on] = p.stack;
    put(on, p.stacks.map(([a, b]) => [turned([a, b], [[0, r * 0.9], [0.15, r * 1.15], [0.75, r], [0.85, r * 1.3], [1, r * 1.2]], GUN, { along: 1, ends: [GUN, h.glow], around: 9 }), tube(lerp(a, b, 0.28), lerp(a, b, 0.6), r * 1.35, h.plate)]));
  },
  barrel(h, p, put) {
    const r = p.bore; const d = p.ahead || [0, 0, -1];
    if (p.rockets) { 
      put(1, p.barrels.map((at) => { const to = (k, x) => at.map((v, i) => v + d[i] * r * k + (i ? 0 : x * r)); return [two((s) => tube(to(-5, s * 2.9), to(LONGER, s * 2.9), r * 0.5, STEEL)), [2, LONGER - 0.5].map((k) => box(to(k, -3.3), to(k, 3.3), r * 0.55, r * 0.55, GUN))]; })); return;
    }
    put(1, p.barrels.map((at) => { const to = (k) => at.map((v, i) => v + d[i] * r * k); return [tube(to(-3), to(6), r, STEEL), brake(to(5), to(LONGER), r * 2.1), tube(to(-4), to(-1.5), r * 1.7, h.plate)]; }));
  },
  loader(h, p, put) { put(1, p.drums.map(([a, b]) => [drum(a, b, p.wide), drum(lerp(a, b, 0.36), lerp(a, b, 0.64), p.wide * 1.14, h.plate, h.plate)])); },
  welder(h, p, put) {
    const [a, b, c] = p.arm; const [r, on] = p.thick; const tip = [c[0], c[1] - r * 6, c[2] - r * 2];
    put(on, [ball(a, r * 2.1, GUN), tube(a, b, r * 1.5, h.main, r), ball(b, r * 1.7, DARK), tube(b, c, r * 1.2, h.plate, r * 0.8), ball(c, r * 1.4, DARK), tube(c, tip, r * 0.9, STEEL, r * 0.35), ball(tip, r * 1.15, h.glow)]);
  },
  cells(h, p, put) {
    const [at, step, long] = p.cells; const [r, on] = p.cell;
    put(on, [0, 1, 2].map((i) => { const a = at.map((v, k) => v + step[k] * i); const b = a.map((v, k) => v + long[k]); return [drum(a, b, r), tube(lerp(a, b, 0.44), lerp(a, b, 0.56), r * 1.08, h.glow)]; }));
  },
  guard(h, p, put) {
    const [a, b, w] = p.back; const out = (q) => [q[0], q[1], q[2] + 0.45];
    put(0, [box(a, b, w, 0.4, h.plate, [0, 0, 1]), box(out(lerp(a, b, 0.2)), out(lerp(a, b, 0.8)), w * 0.72, 0.3, h.main, [0, 0, 1]), two((s) => piston([s * w * 0.5, a[1] + 1.8, a[2] - 2.4], [s * w * 0.5, a[1] + 1.8, a[2] + 0.1], w * 0.07))]);
  },
  
  claws(h, p, put, m) {
    m.legs.forEach((g, k) => {
      if (!g.name.startsWith('front')) return;
      const [x, , z] = g.ankle;
      put(2 + k * 3 + 2, [-0.85, -0.28, 0.28, 0.85].map((o) => turned([[x + o, 1.35, z + 0.2], [x + o * 1.5, 1.5, z - 2.1], [x + o * 1.75, 0.05, z - 4.3]], [[0, 0.3], [0.5, 0.3], [1, 0.02]], STEEL, { around: 6 })));
    });
  },
  
  hide(h, p, put) {
    put(0, two((s) => [[-1.6, 5.9, 2.3], [0.9, 6.6, 2.5], [3.3, 6.0, 2.2]].map(([z, y, x]) => shell([[s * (x - 1.2), y + 1.6, z], [s * (x + 0.5), y + 0.3, z + 0.3], [s * (x + 0.7), y - 2.5, z + 0.8]], [[0, 1.0, 0.2], [0.4, 1.45, 0.4], [1, 0.35, 0.12]], { color: h.plate, up: [s, 0.3, 0] }))));
  },
};


const WAY = {
  trooper: [
    
    (h, put) => put(1, [tube([0, 6.6, 1.5], [0, 10.4, 2.25], 0.42, STEEL, 0.3), shell([[0, 10.3, 2.3], [0, 11.7, 2.4], [0, 13.2, 2.5]], [[0, 0.8, 0.8], [0.5, 1.15, 1.15], [1, 0.2, 0.2]], { color: h.glow, up: [0, 0, 1] }),
      box([-1.7, 10.3, 2.25], [1.7, 10.3, 2.25], 1.6, 0.24, h.plate), box([-1.4, 13.2, 2.5], [1.4, 13.2, 2.5], 1.4, 0.28, h.plate), two((s) => tube([s * 1.35, 10.3, 2.3], [s * 1.2, 13.2, 2.5], 0.12, STEEL))]),
    
    (h, put) => put(1, [gun([-1.35, 9.0, 1.8], [-1.35, 8.8, -6.6], 0.3), box([-1.35, 8.9, 3.0], [-1.35, 8.9, 0.4], 0.75, 0.65, h.main), piston([-1.0, 7.0, 0.8], [-1.35, 8.6, 0.6], 0.16)]),
  ],
  prowler: [
    
    (h, put) => put(1, [tube([0, 5.0, 2.2], [0, 9.4, 2.7], 0.55, STEEL, 0.38), shell([[-2.6, 9.8, 1.7], [0, 9.2, 2.7], [2.6, 9.8, 1.7]], [[0, 0.5, 0.1], [0.5, 1.5, 0.14], [1, 0.5, 0.1]], { color: h.plate, up: [0, 0.2, -1] }), tube([0, 9.3, 2.6], [0, 9.4, 1.5], 0.2, STEEL), ball([0, 9.4, 1.4], 0.42, h.glow)]),
    
    (h, put) => put(1, [gun([0, 6.3, 1.6], [0, 6.3, -9.6], 0.36), box([0, 6.3, 3.4], [0, 6.3, 0.4], 1.0, 0.75, h.main), two((s) => shell([[s * 0.9, 6.4, 2.8], [s * 1.7, 8.2, 4.6]], [[0, 0.9, 0.12], [1, 0.15, 0.04]], { color: h.plate, up: [s, 0, 0] }))]),
  ],
  bastion: [
    
    (h, put) => put(0, two((s) => [box([s * 7.3, 0.9, -2.6], [s * 7.7, 8.6, -2.6], 5.4, 0.42, h.main, [s, 0, 0]), [-5.6, -2.6, 0.4].map((z) => box([s * 7.85, 1.6, z], [s * 8.15, 7.9, z], 0.42, 0.3, h.plate, [s, 0, 0])),
      [-4.6, -0.6].map((z) => piston([s * 5.4, 3.6, z], [s * 7.5, 5.2, z], 0.3)), box([s * 7.7, 8.7, -7.9], [s * 7.7, 8.7, 2.7], 0.5, 0.4, h.plate), ball([s * 7.7, 9.3, -7.4], 0.42, h.glow)])),
    
    (h, put) => put(0, [shell([[-7.2, 2.3, -8.6], [0, 2.5, -11.6], [7.2, 2.3, -8.6]], [[0, 1.9, 0.3], [0.5, 2.3, 0.6], [1, 1.9, 0.3]], { color: h.main, up: [0, 0, -1], bands: [[0.4, 0.6, h.plate]] }),
      [-6, -3.6, -1.2, 1.2, 3.6, 6].map((x) => { const z = Math.abs(x) * 0.36; return tube([x, 1.8, z - 11.4], [x * 1.05, 1.5, z - 14.6], 0.62, STEEL, 0.05, { around: 6 }); }), two((s) => piston([s * 3.4, 3.4, -6.6], [s * 3.4, 2.8, -9.8], 0.3))]),
  ],
  longbow: [
    
    (h, put, m) => m.legs.forEach((g, k) => { const [x, y, z] = g.knee; const up = (d) => [x, y + d, z]; put(2 + k * 3 + 1, [tube(up(0), up(5.2), 0.55, STEEL), drum(up(3), up(6.2), 1.25, h.plate, h.plate), tube(up(6.1), up(6.7), 0.7, h.glow, 0.5)]); }),
    
    (h, put, m) => {
      const at = (t) => lerp([0, 10, -0.2], [0, 19.4, -12.7], t);
      if (m.rockets) { 
        const over = (q) => [q[0], q[1] + 3.0, q[2] + 2.2]; const tip = at(0.3 + RACK);
        put(1, [rack(h, over(at(0)), over(at(1.15)), 0.72), rack(h, at(0.3), at(1.3), 0.72), two((s) => piston([s * 2.2, 9.4, 0.6], [s * 2.4, 14.2, -3.4], 0.3))]); return { muzzle: tip, barrels: [tip] };
      }
      put(1, [turned([at(0.34), at(0.86)], [[0, 1.5], [0.9, 1.35], [1, 1.1]], h.main, { along: 1, around: 10, bands: [[0.4, 0.6, h.plate]] }), tube(at(0.9), at(1.36), 0.78, STEEL, 0.72), brake(at(1.32), at(1.5), 1.7), two((s) => piston([s * 1.5, 9.4, 0.6], [s * 1.2, 15.2, -7.0], 0.3))]);
      return { muzzle: at(1.52), barrels: [at(1.5)] };
    },
  ],
  kestrel: [
    
    (h, put) => put(0, two((s) => [shell([[s * 7.6, 1.5, 4.4], [s * 7.8, 1.3, 0], [s * 7.6, 1.7, -4.8]], [[0, 0.7, 0.6], [0.45, 1.5, 1.05], [1, 0.15, 0.15]], { color: h.main, bands: [[0.42, 0.6, h.plate]] }), ball([s * 7.7, 2.6, -1.8], 0.45, h.glow), tube([s * 7.7, 2.3, 1.8], [s * 7.7, 3.5, 1.8], 0.8, GUN, 0.6)])),
    
    (h, put) => put(0, two((s) => [0, 1, 2].map((i) => { const at = (dy, dz) => [s * (4 + i * 1.75), 2.1 + i * 0.25 + dy, -2.2 - i * 0.5 + dz]; return [turned([at(0, 3.4), at(0, -1.9), at(0, -3.4)], [[0, 0.4], [0.7, 0.46], [1, 0.04]], i % 2 ? h.main : h.plate, { ends: [h.glow, STEEL], around: 8 }), box(at(-0.4, 1.4), at(-0.4, -1.2), 0.2, 0.4, GUN)]; }))),
  ],
  mauler: [
    
    (h, put) => put(0, [turned([[0, 6.4, -3.4], [0, 11.2, -6.4], [0, 9.2, -11.4]], [[0, 0.42], [0.6, 0.26], [1, 0.18]], STEEL, { along: 5, around: 6 }), ball([0, 8.7, -11.6], 0.7, h.glow),
      two((s) => [0, 1, 2].map((i) => shell([[s * 1.4, 5.6 - i * 0.5, -3.6 + i * 0.5], [s * (4.2 + i * 0.3), 8.6 - i * 2.0, -1.4 + i * 0.6]], [[0, 0.9, 0.12], [1, 0.12, 0.03]], { color: h.deep, up: [0, 0.3, 1] })))]),
    
    (h, put) => put(0, two((s) => [ball([s * 2.3, 7.4, -1.6], 0.9, GUN), shell([[s * 2.3, 7.4, -1.4], [s * 4.6, 10.6, -4.4], [s * 3.4, 6.2, -11.2]], [[0, 0.65, 0.3], [0.45, 0.95, 0.2], [1, 0.04, 0.03]], { color: STEEL, up: [s, 0.2, 0] }),
      shell([[s * 2.3, 7.6, -1.0], [s * 4.3, 10.4, -3.6]], [[0, 0.9, 0.45], [1, 0.5, 0.3]], { color: h.plate, up: [s, 0.2, 0] })])),
  ],
};


export function addOns(chassis, h, { branch = 0, parts = [] } = {}, m) {
  const on = []; const rockets = (m.gun || FITTED[chassis]) === 'lance'; let place = { ...PLACE[chassis], barrels: m.tips, rockets }; let { muzzle } = m; 
  const put = (i, what) => { (on[i === 1 && !m.turret ? 0 : i] ??= []).push(what); };
  coarse(true);
  try {
    const way = branch ? WAY[chassis][branch - 1](h, put, { ...m, rockets }) : null;
    if (way) { muzzle = way.muzzle; place = { ...place, barrels: way.barrels }; }
    for (const k of parts) PART[k](h, place, put, m);
  } finally { coarse(false); }
  if (parts.includes('barrel')) { const d = place.ahead || [0, 0, -1]; muzzle = muzzle.map((v, i) => v + d[i] * place.bore * LONGER); }
  return { on, muzzle };
}
