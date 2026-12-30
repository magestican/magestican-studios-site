
import * as THREE from 'three';
import { RUN_SPEED } from '../../sim/constants.js';
import { airMaterial } from '../haze.js';
import { ball, box, drawnAt, hoop, merge, part, ring, rod, sweep } from '../parts.js';
import { within } from '../road.js';
import { seeded } from '../scenery.js';
import { shape } from '../shapes.js';
import { arch, beam, button, carrot, clod, coin, crystal, digBoard, disc, marble, mushroom, thimble } from './the-dig-paint.js';


const WALL = -3.5; 
const LIES = Math.PI / 2; 
const FACE = 1.35; 
const root = (
   x,
   y,
   long,
   thick,
   seed,
  ink = '#c89c68',
) =>
  digBoard.bend(
    'root',
    Array.from({ length: 6 }, (_, k) => [
      x + Math.sin(k * 1.3 + seed) * 0.35 * k * (0.4 + thick),
      y - (long * k) / 5,
      thick * (1.02 - k / 5.2),
      thick * 0.8,
      WALL + 0.9,
    ]),
    20,
    8,
    { ink },
  );

const HORN = '#4a2a44';
const SKIN = '#f0a878';

const fossil = (...drawn) =>
  merge([
    part(ball(24, 12), '#3a1c40', { p: [0, 0, -0.06], s: [0.42, 0.42, 0.06] }),
    part(ball(24, 12), '#e8fbf4', { p: [0, 0, -0.03], s: [0.375, 0.375, 0.06], g: 0.9 }),
    ...drawn,
  ]);
const DEEPSEA = '#0f8f94';
export const digShapes = {
  
  d_shell: () =>
    fossil(
      part(
        sweep(
          Array.from({ length: 15 }, (_, k) => {
            const [a, r] = [0.5 - k * 0.8, 0.29 - k * 0.0185];
            return [Math.cos(a) * r, Math.sin(a) * r, 0.062 - k * 0.0025, 0.05, 0.05];
          }),
          48,
          6,
        ),
        DEEPSEA,
        { g: 0.35 },
      ),
    ),
  d_trilobite: () =>
    fossil(
      
      part(ball(18, 10), DEEPSEA, { p: [0, 0.15, 0.04], s: [0.27, 0.13, 0.05], g: 0.35 }),
      ...[0, 1, 2, 3, 4].flatMap((k) =>
        [-1, 1].map((d) =>
          part(ball(10, 6), DEEPSEA, {
            p: [d * (0.12 - k * 0.014), 0.015 - k * 0.068, 0.04],
            r: [0, 0, -d * 0.45],
            s: [0.135 - k * 0.018, 0.03, 0.05],
            g: 0.35,
          }),
        ),
      ),
      part(ball(10, 8), '#0a6a70', { p: [0, -0.06, 0.06], s: [0.05, 0.25, 0.05], g: 0.35 }),
    ),
  d_pebble: () => merge([clod([0, 0, 0], [1, 0.92, 0.95], '#d8c8a8'), part(ball(8, 6), '#a89478', { p: [0.4, 0.45, 0.6], s: 0.32 })]),
  d_marble: () => marble([0, 0, 0], 1, '#38c8d8'),
  
  d_gate: () => coin([0, 1.1, 0], 1.9, '#b07c24', '#f0c25a').rotateY(0.75).translate(0, 0.2, 0),
  
  d_foreman: () =>
    merge([
      part(ball(24, 16), '#8c6cf0', { p: [1.25, 1.75, -0.1], s: [2.2, 1.8, 1.4], g: 0.3 }),
      part(box(3.6, 0.1, 0.4), '#4c34a0', { p: [1.5, 2.1, 1.16], r: [0.5, 0, 0.05] }),
      ...[0.5, 1.7, 2.6].map((x, k) =>
        part(ball(12, 8), '#c8b4ff', { p: [x, 2.6 - 0.4 * k, 1.05 - 0.12 * k], s: [0.34, 0.3, 0.2], g: 0.3 }),
      ),
      part(ball(22, 16), SKIN, { p: [-1.15, 1.5, 0.35], s: [1.3, 1.25, 1.15], g: 0.25 }),
      part(
        sweep(
          [
            [-2.1, 0.75, 0.32, 0.8],
            [-3, 0.45, 0.32, 1.1],
            [-3.7, 0.9, 0.26, 1.2],
            [-3.95, 1.9, 0.1, 1.2],
          ],
          18,
          10,
        ),
        '#f0f4fc',
        { g: 0.3 },
      ),
      
      part(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#ffc83c', {
        p: [-1.1, 2.3, 0.3],
        r: [0, 0, 0.14],
        s: [1.25, 0.95, 1.15],
        g: 0.3,
      }),
      part(rod(1, 24), '#ffc83c', { p: [-1.25, 2.22, 0.3], r: [0, 0, 0.14], s: [1.55, 0.12, 1.35], g: 0.3 }),
      disc([-1.75, 2.75, 1.05], 0.36, '#fff6d0', 0.4, 1),
      
      ...[-1.85, -0.95].flatMap((x) => [
        part(ball(14, 10), '#ffffff', { p: [x, 1.72, 1.32], s: [0.42, 0.44, 0.22], g: 0.5 }),
        part(ball(8, 6), '#2a1a40', { p: [x - 0.14, 1.64, 1.52], s: [0.19, 0.23, 0.08] }),
      ]),
      ...[-1.88, -0.9].map((x, k) => part(box(1, 0.2, 0.25), HORN, { p: [x, 2.1, 1.5], r: [0, 0, k ? 0.3 : -0.3] })),
      ...[-0.5, 0.5].map((d) => part(ball(12, 8), HORN, { p: [-1.4 + d, 1.08, 1.42], s: [0.62, 0.22, 0.2], r: [0, 0, -d * 0.6] })),
      ...[-0.9, 0.5, 1.7, 2.7].map((x) => part(rod(0.8, 8), HORN, { p: [x, -0.05, 0.95], s: [0.22, 0.85, 0.22] })),
    ]),
};



const WALLS = {
  roots: ({ x, y, i, rnd }) => [
    root(x + 1.5, y + 24, 17 + 2 * rnd(), 1.5, i, '#b8864e'),
    root(x + 7, y + 24, 16.5 + 2.5 * rnd(), 0.9, i + 2),
    root(x + 11.5, y + 24, 19 + rnd() * 2, 1.15, i + 4, '#a87844'),
    
    ...(i % 2 ? [digBoard.put('acorn', { p: [x - 0.6, y + 4.4, WALL] }), root(x - 0.4, y + 2.7, 2.2, 0.22, i, '#e8d0a0')] : []),
  ],
  soft: ({ x, y, i, rnd }) => [
    
    ...(i % 2
      ? [
          arch([x, y + 3.6, WALL], 2.4, 0.9, '#e8909c'),
          arch([x, y + 3.6, WALL], 2.4, 1, '#f0b0a8', 1.75, 2.25),
          ...[-2.4, 2.4].map((d) => disc([x + d, y + 3.4, WALL + 0.2], 1.25, '#141a0c', 0.9)),
        ]
      : [
          disc([x - 2.2, y + 8.2, WALL + 0.3], 1.3, '#182010', 0.6),
          disc([x + 0.5, y + 5, WALL + 0.3], 2, '#182010', 0.6),
          
          part(ball(20, 14), '#f0a0a8', { p: [x + 0.5, y + 4.7, WALL + 1], s: [1.45, 1.6, 1.2], g: 0.2 }),
          ...[-0.55, 0.45].flatMap((e) => [
            part(ball(12, 9), '#ffffff', { p: [x + 0.4 + e, y + 5.3, WALL + 2], s: [0.4, 0.5, 0.3], g: 0.5 }),
            part(ball(8, 6), '#2a1a40', { p: [x + 0.25 + e, y + 5.2, WALL + 2.26], s: [0.19, 0.25, 0.1] }),
          ]),
          part(hoop(0.5, 0.08, 6, 14, Math.PI), '#a04858', { p: [x + 0.3, y + 4.35, WALL + 2.16], r: [0, 0, Math.PI] }),
        ]),
    
    ...[5.2, 12.5 + rnd()].flatMap((d) => mushroom([x + d, y - 0.1, -2.7], 1.7, 0.85, '#8ae070')),
  ],
  change: ({ x, y, i, rnd, pick }) => [
    coin([x, y + 6.4 + (i % 2), WALL], i % 2 ? 3.7 : 2.5),
    
    button([x + 11.5, y + 2.2, -6.5], 2.3, pick(['#2fa8a0', '#d8503c', '#f0e4c8'])),
    coin([x + 7.6 + rnd(), y + 1.5, -5.6], 1.6, '#8c94a4', '#d0d8e4'),
    
    ...Array.from({ length: 7 }, (_, k) =>
      digBoard.put(
        'edge',
        { p: [x + 1 + k * 0.55, y + 0.1 + (k % 3) * 0.24, -2.6 + 0.2 * (k % 2)], s: [0.75, 0.4, 0.75], r: [0.12, 0, (k % 2) * 0.12] },
        [k % 3 ? '#e0a83c' : '#b8c0cc'],
      ),
    ),
  ],
  marbles: ({ x, y, i, pick }) => [
    marble([x + 6.2, y + 3.1, -9], 3.3, ['#2cb8c8', '#3c74d8', '#38c890', '#8860e0'][i % 4], pick(['#ffffff', '#ffd34d', '#ff8a70'])),
    marble([x + 12, y + 1.5, -6.6], 1.7, ['#ff8a50', '#5ce0e8', '#ffd34d', '#5c90f0'][i % 4]),
    marble([x - 0.4, y + 7 - 2.6 * (i % 2), WALL], 1.7, ['#a8f0e0', '#ffd34d', '#ff8a70'][i % 3]),
  ],
  tea: ({ x, y, i }) => [
    
    ...[2.5, 7.4, 12].flatMap((d, k) => {
      const [r, h] = [1.5 + 0.35 * ((k + i) % 2), 3 + 1.4 * ((k + i) % 3)];
      const p = [x + d, y - 0.1, k % 2 ? -8 : WALL + 0.5];
      return [
        thimble(p, r, h, k % 2 ? '#c8d0dc' : '#e8b850'),
        ...[-0.45, 0.45].map((e) => disc([p[0] + e * r, p[1] + h * 0.62, p[2] + r * 0.8], 0.27, '#fff0a8', 0.3, 1)),
        disc([p[0], p[1] + h * 0.2, p[2] + r * 0.92], 0.48, '#4c1c14', 0.3),
      ];
    }),
  ],
  seam: ({ x, y, i }) => [
    
    ...(i % 2
      ? [digBoard.put('shell', { p: [x - 0.5, y + 6, WALL] })]
      : ring(5, (a, k) =>
          crystal([x + 5 + k * 1.1, y + 0.4, -3], [0, k, 0.5 - k * 0.24], 0.55, 3.2 + 1.6 * Math.sin(a + 1), k % 2 ? '#a890ff' : '#7cc8ff'),
        )),
  ],
  shafts: ({ x, y, i }) => [
    
    carrot([x + 4, y + 23, WALL + 0.2], 2.7, 19 - 3.5 * (i % 2)),
    ...(i % 2 ? [carrot([x + 12.5, y + 23, WALL + 0.2], 1.8, 14, '#ff9c48', '#e07c28', -0.05)] : []),
  ],
  foreman: ({ x, y, i }) => [
    
    ...[2.4, 15.3].flatMap((d) => [
      beam([x + d, y + 4.4, -2.7], 0.7, 9, '#a8683c'),
      disc([x + d + 0.9, y + 6.6, -2.4], 0.45, '#ffd070', 0.5, 1),
      part(rod(1, 6), '#3a1c18', { p: [x + d + 0.9, y + 7, -2.5], s: [0.06, 1.6, 0.06] }),
    ]),
    beam([x + 8, y + 9, -2.7], 0.9, 17, '#8c5230', LIES + (i % 2 ? 0.02 : -0.02)),
    ...[-2, -0.5, 0.8].map((d, k) => clod([x + d, y + 0.2, -2.6], [1.1, 0.8 + 0.4 * (k % 2), 0.8], '#8c3c34')),
  ],
};

const HIGH = {
  soft: ({ x, y, i }) =>
    i % 2
      ? [disc([x - 1, y + 15, WALL + 0.3], 2.4, '#182010', 0.6)]
      : [
          arch([x + 5, y + 15, WALL], 3.6, 1.15, '#c87884'),
          disc([x + 1.4, y + 14.8, WALL + 0.3], 1.6, '#141a0c', 0.9),
          disc([x + 8.6, y + 14.8, WALL + 0.3], 1.6, '#141a0c', 0.9),
        ],
  change: ({ x, y, i }) =>
    i % 2
      ? [coin([x + 0.5, y + 16.5, WALL], 4.4, '#8c94a4', '#c4ccd8')]
      : [button([x - 1, y + 15, WALL], 3, '#d8503c'), coin([x + 5, y + 19.5, WALL], 2.8)],
  marbles: ({ x, y, i }) => [
    marble([x + 0.5, y + 16 + 2 * (i % 2), WALL], 3.8 - (i % 2), ['#3c74d8', '#8860e0', '#2cb8c8'][i % 3], '#a8f0e0'),
  ],
  tea: ({ x, y, i }) => [
    
    clod([x + 8, y + 12.6, WALL + 0.4], [6.5, 0.8, 1.2], '#8c4230'),
    ...[4.6, 8, 11.6].flatMap((d, k) => {
      const [r, h] = [1.3 + 0.3 * ((k + i) % 2), 2.6 + 1.3 * ((k + i + 1) % 3)];
      const paint = (k + i) % 2 ? '#c8d0dc' : '#e8b850';
      return [
        thimble([x + d, y + 13.1, WALL + 0.5], r, h, paint),
        ...[-0.4, 0.4].map((e) => disc([x + d + e * r, y + 13.1 + h * 0.6, WALL + 0.5 + r * 0.8], 0.25, '#fff0a8', 0.3, 1)),
      ];
    }),
  ],
  seam: ({ x, y, i }) =>
    ring(6, (a, k) =>
      crystal([x + 4 + k * 1.5, y + 21, -3], [Math.PI, k, 0.35 - k * 0.14], 0.7, 4 + 2.4 * Math.sin(a + i), k % 2 ? '#7c68d0' : '#5c8cd0'),
    ),
  foreman: ({ x, y, i }) => [
    ...[2.4, 15.3].map((d) => beam([x + d, y + 13.6, -2.8], 0.7, 9, '#8c5230')),
    beam([x + 8, y + 18, -2.8], 0.9, 17, '#744024', LIES + (i % 2 ? -0.02 : 0.02)),
    beam([x + 5, y + 13.5, -3], 0.5, 11.5, '#744024', LIES + (i % 2 ? 0.8 : -0.8)),
  ],
};

const BELOW = {
  roots: (p, k) => [clod(p, [1.1, 0.8, 0.4], k % 2 ? '#c8b89c' : '#a88c6c')],
  soft: (p) => [disc(p, 0.9, '#182010')],
  change: (p, k) => [k % 2 ? coin(p, 1.15) : button(p, 1.05, '#d8503c')],
  marbles: (p, k) => [marble(p, 0.95, k % 2 ? '#5ce0e8' : '#ff9a60')],
  tea: (p) => [
    
    ...[
      [0, 0, 0.42, 0.95, 0.75],
      [1.25, 0.35, 0.36, 0.82, -0.5],
      [1.15, -0.95, 0.32, 0.7, 1.35],
    ].map(([dx, dy, wide, long, lean]) =>
      part(ball(12, 8), '#ffe6b0', { p: [p[0] + dx, p[1] + dy, p[2]], s: [wide, long, 0.34], r: [0, 0, lean], g: 0.4 }),
    ),
  ],
  seam: (p) => [crystal([p[0], p[1] - 0.6, p[2]], [0, 0, 0], 0.5, 1.6, '#a890ff')],
  shafts: (p, k) => [clod(p, [1, 0.7, 0.4], k % 2 ? '#e8c890' : '#c89858')],
  foreman: (p) => [clod(p, [0.9, 0.7, 0.4], '#a84c40')],
};


const IN_SIGHT = [30, 55];



export const buried = (map, _from, { calm }) => {
  const group = new THREE.Group();
  const { clock, hill, cuts, soft, shift } = map;
  const mat = airMaterial({ side: THREE.DoubleSide });
  const rnd = seeded(95);
  const pick = ( l) => l[Math.floor(rnd() * l.length)];
  const placeAt = ( bar) => shift.places.findLast((p) => p.bar <= bar) ?? shift.places[0];
  const last = shift.places[shift.places.length - 1].bar;
  const barOf = ( id) => shift.places.find((p) => p.id === id)?.bar ?? 0;
  const xOf = ( bar) => RUN_SPEED * clock.at(bar, 0);
  for (let bar = -2; bar < last; bar++) {
    const { id } = placeAt(bar);
    const x = xOf(bar);
    
    const all = [];
    if (WALLS[id]) all.push(...WALLS[id]({ x, y: hill(x + 6), i: bar + 2, rnd, pick }));
    
    if (HIGH[id]) all.push(...drawnAt(1, () => HIGH[id]({ x, y: hill(x + 6), i: bar + 2 })));
    for (let k = 0; k < 4; k++) {
      const [px, down] = [x + 2 + k * 4 + rnd(), 2 + 3 * rnd()];
      
      if (soft.some((s) => px > s.x0 - 3 && px < s.x1 + 6) || cuts.some((c) => px > c.x0 - 2 && px < c.x1 + 2)) continue;
      all.push(...BELOW[id]([px, hill(px) - down, FACE + 0.03 * down], bar + k));
    }
    if (!all.length) continue;
    const mesh = new THREE.Mesh(merge(all), digBoard.material());
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }

  
  const SEEDS = Math.round((xOf(last) - xOf(0)) / 2); 
  const seeds = new THREE.InstancedMesh(merge([part(ball(8, 6), '#ffffff', { g: 1 })]), mat, SEEDS);
  const spots = Array.from({ length: SEEDS }, (_, i) => {
    const x = xOf(0) - 24 + (i / SEEDS) * (xOf(last) - xOf(0) + 20);
    const front = i % 5 === 0;
    const y = front ? -1.2 - rnd() * 5 : 1.4 + rnd() * 11;
    const tint = new THREE.Color(placeAt(clock.barAt(x / RUN_SPEED)).ground.flora[0]);
    const hidden = front && (within(cuts, x) || soft.some((s) => x > s.x0 - 3 && x < s.x1 + 6));
    return { p: [x, hill(x) + y, front ? FACE + 0.35 : WALL + 0.35], s: hidden ? 0 : 0.09 + 0.15 * rnd() ** 2, a: rnd() * 7, tint };
  });
  seeds.frustumCulled = false;
  
  const CRUMBS = calm ? 0 : 46;
  const crumbs = new THREE.InstancedMesh(merge([part(ball(5, 4), '#ffffff')]), mat, Math.max(1, CRUMBS));
  crumbs.count = CRUMBS;
  crumbs.frustumCulled = false;
  const dust = new THREE.Color();
  for (let i = 0; i < CRUMBS; i++) crumbs.setColorAt(i, dust);
  const lot = Array.from({ length: CRUMBS }, () => [rnd(), rnd(), rnd()]);
  
  const ANTS = 26;
  const ants = new THREE.InstancedMesh(shape('ant', 1), mat, ANTS);
  ants.frustumCulled = false;
  const posts = Array.from({ length: ANTS }, (_, i) => {
    const bar = i < 18 ? barOf('tea') + 0.2 + i * 0.33 : barOf('foreman') + 0.2 + (i - 18) * 0.95;
    const x = xOf(bar);
    return [x, hill(x), within(cuts, x) || cuts.some((c) => Math.abs(x - c.x0) < 1.5 || Math.abs(x - c.x1) < 1.5) ? 0 : 1.15];
  });
  
  const beam = new THREE.MeshBasicMaterial({
    color: '#fff0b8',
    vertexColors: true,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ray = new THREE.PlaneGeometry(1, 1, 6, 6).translate(0, -0.5, 0);
  const at = ray.attributes.position;
  const fades = Array.from({ length: at.count }, (_, i) => (1 - (2 * at.getX(i)) ** 2) * (1 + at.getY(i)) ** 0.7).flatMap((k) => [k, k, k]);
  ray.setAttribute('color', new THREE.Float32BufferAttribute(fades, 3));
  const beams = Array.from({ length: 9 }, (_, i) => {
    const x = xOf(barOf('shafts') + 0.3 + i * 0.66);
    const m = new THREE.Mesh(ray, beam);
    m.position.set(x, hill(x) + 24, -1.9);
    m.scale.set(3 + 2.4 * rnd(), 24.4, 1);
    m.rotation.z = -0.22;
    m.renderOrder = 5;
    return m;
  });
  
  const dark = new THREE.MeshBasicMaterial({ color: '#080404', vertexColors: true, transparent: true, depthWrite: false });
  const pits = cuts.flatMap(({ x0, x1, back }) => {
    if (!back) return []; 
    const wide = x1 - x0;
    const g = new THREE.PlaneGeometry(wide, 12, Math.ceil(wide), 6).translate((x0 + x1) / 2, -6, 0);
    const p = g.attributes.position;
    const ink = Array.from({ length: p.count }, (_, i) => [1, 1, 1, Math.min(0.94, -p.getY(i) * 0.24)]).flat();
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + hill(p.getX(i)) - 0.1);
    g.setAttribute('color', new THREE.Float32BufferAttribute(ink, 4));
    const m = new THREE.Mesh(g, dark);
    m.position.z = -0.9;
    m.renderOrder = 4;
    return m;
  });
  group.add(seeds, crumbs, ants, ...beams, ...pits);

  const o = new THREE.Object3D();
  const set = ( m,  i) => {
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  };
  return {
    group,
    update(t, _look, at) {
      
      const seen = ( x) => x > at.x - IN_SIGHT[0] && x < at.x + IN_SIGHT[1];
      o.rotation.set(0, 0, 0);
      seeds.count = 0;
      for (const { p, s, a, tint } of spots) {
        if (!s || !seen(p[0])) continue;
        o.position.set(p[0], p[1] + (calm ? 0 : 0.12 * Math.sin(t * 0.9 + a)), p[2]);
        o.scale.setScalar(s * (calm ? 1 : 0.8 + 0.3 * Math.sin(t * 1.6 + a * 3)));
        seeds.setColorAt(seeds.count, tint);
        set(seeds, seeds.count++);
      }
      seeds.instanceMatrix.needsUpdate = true;
      if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
      const out = xOf(last);
      for (let i = 0; i < CRUMBS; i++) {
        const [p, q, r] = lot[i];
        const age = (t * (0.4 + 0.3 * q) + r) % 1;
        const x = Math.floor(at.x / 40) * 40 + ((p * 40 + (p * 40 < at.x % 40 ? 40 : 0)) % 80) - 18;
        o.position.set(x, hill(x) + 12 - 13 * age * age, -2.6 + q);
        o.scale.setScalar(x > out ? 0 : 0.07 + 0.1 * r);
        set(crumbs, i);
        crumbs.setColorAt(i, dust.set(placeAt(clock.barAt(x / RUN_SPEED)).ground.path));
      }
      crumbs.instanceMatrix.needsUpdate = true;
      if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
      ants.count = 0;
      posts.forEach(([x, y, s], i) => {
        if (!s || !seen(x)) return;
        const swing = Math.abs(Math.sin((clock.beatAt(t) + (i % 3) * 0.33) * Math.PI));
        o.position.set(x, y + (calm ? 0 : 0.18 * swing), -2.3 - 0.4 * (i % 2));
        o.rotation.set(0, 0, -0.12 - (calm ? 0 : 0.18 * swing));
        o.scale.setScalar(s);
        set(ants, ants.count++);
      });
      ants.instanceMatrix.needsUpdate = true;
      beam.opacity = calm ? 0.4 : 0.4 + 0.06 * Math.sin(t * 0.7);
    },
  };
};
