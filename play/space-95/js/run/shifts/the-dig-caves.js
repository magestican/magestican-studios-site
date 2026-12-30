


import * as THREE from 'three';
import { RUN_SPEED } from '../../sim/constants.js';
import { airMaterial, flatMaterial, tile } from '../haze.js';
import { ball, box, drawnAt, merge, part, ring, rod } from '../parts.js';
import { smooth } from '../road.js';
import { seeded } from '../scenery.js';
import { beam, carrot, clod, crystal, digBoard, marble, mushroom, shade, thimble } from './the-dig-paint.js';



export const WALLS = [
  { z: -4.4, deep: 1.5, k: 0, wide: 1, high: 1, shift: 0 },
  { z: -19, deep: 2.4, k: 0.3, wide: 1.2, high: 1.15, shift: 6.5 },
  { z: -40, deep: 3.5, k: 0.56, wide: 1.5, high: 1.3, shift: 2 },
];

export const soilAt = (z) => ({ strength: 0.5 * Math.exp(z / 19), size: 9 - z * 0.3 });
const BACK = -78; 
const TOP = 34; 
const MIDDLE = 8.9; 


const halfBar = (clock) => {
  const mid = (RUN_SPEED * clock.bar) / 2;
  return { mid, tight: mid / MIDDLE };
};





export const CAVES = {
  roots: { w: 6.6, h: 13.5, round: 2, near: '#4a2210', far: '#ff9a3c' },
  soft: { w: 5, h: 11.5, round: 2.3, near: '#1e3818', far: '#b4f060' },
  change: { w: 6.3, h: 14, round: 2.2, near: '#5c300c', far: '#ffc23c' },
  marbles: { w: 6.6, h: 13.5, round: 2, near: '#0a3850', far: '#4ce4ec' },
  tea: { w: 7.4, h: 11.8, round: 3, near: '#6c2618', far: '#ffa860' },
  seam: { w: 6.6, h: 16, round: 1.15, near: '#241858', far: '#ff7ce0' },
  shafts: { w: 6.4, h: 16, round: 2, near: '#6c3c10', far: '#ffd860' },
  foreman: { w: 6.2, h: 8.6, round: 9, near: '#401018', far: '#ff5a24' },
};





const STOREY = {
  roots: [0, 16.8, 2.2],
  soft: [2.8, 16.2, 2],
  change: [0.6, 17.2, 2],
  marbles: [0, 16.8, 2.2],
  tea: [8.6, 17, 2.3],
  seam: [8.9, 14, 2.6],
  shafts: [8.3, 17, 2.2],
  foreman: [1.6, 13.9, 2.4],
};
const STOREY_AT = 15.5; 

const OUTSIDE = ['#8a5c34', '#bfe4ee'];



export function openings({ shift, clock }, wall) {
  const out = shift.places[shift.places.length - 1].bar;
  const { mid, tight } = halfBar(clock);
  const list = [];
  for (let bar = -6; bar < out; bar++) {
    const { id } = shift.places.findLast((p) => p.bar <= bar) ?? shift.places[0];
    const c = CAVES[id];
    list.push({
      id,
      bar,
      x: RUN_SPEED * clock.at(bar, 0) + mid + wall.shift,
      w: tight * Math.min(8.3, c.w * wall.wide),
      h: c.h * wall.high,
      round: c.round,
    });
  }
  return list;
}

export function openTo(holes, x) {
  for (const { x: mid, w, h, round } of holes) {
    const d = Math.abs(x - mid) / w;
    if (d < 1) return h * (1 - d ** round) ** (1 / round);
  }
  return 0;
}


export function windows(map) {
  const out = map.shift.places[map.shift.places.length - 1].bar;
  const { tight } = halfBar(map.clock);
  return openings(map, WALLS[0])
    .filter((h) => h.bar >= -4 && h.bar < out - 1)
    .map(({ id, bar, x }) => ({ id, bar, x: x + tight * STOREY[id][0], up: STOREY[id][1], r: STOREY[id][2] }));
}

export function windowAt(list, x) {
  const w = list.find((o) => Math.abs(x - o.x) < o.r);
  if (!w) return null;
  const half = Math.sqrt(w.r ** 2 - (x - w.x) ** 2);
  return [w.up - half * (1 + 0.06 * Math.sin(x * 2.3)), w.up + half * (1 + 0.05 * Math.sin(x * 3.1 + 1))];
}


function paints({ shift, clock }) {
  const last = RUN_SPEED * clock.at(shift.places[shift.places.length - 1].bar, 0);
  const places = shift.places.slice(0, -1).map((p) => {
    const c = CAVES[p.id];
    return { x: RUN_SPEED * clock.at(p.bar, 0), near: new THREE.Color(c.near), far: new THREE.Color(c.far) };
  });
  const outside = { near: new THREE.Color(OUTSIDE[0]), far: new THREE.Color(OUTSIDE[1]) };
  
  const at = (end, x, out) => {
    let i = places.length - 1;
    while (i > 0 && places[i].x > x) i--;
    out.copy(places[i][end]);
    if (i === places.length - 1) return out.lerp(outside[end], smooth(last, last + 7, x));
    if (places[i + 1]) out.lerp(places[i + 1][end], 0.5 * smooth(places[i + 1].x - 6, places[i + 1].x, x));
    if (i) out.lerp(places[i - 1][end], 0.5 * (1 - smooth(places[i].x, places[i].x + 6, x)));
    return out;
  };
  return { at, last };
}

const LIGHT = new THREE.Vector3(-0.35, 0.75, 0.56).normalize();



export function washed(geo, k, near, far, up) {
  const [pos, nor, col, glow] = ['position', 'normal', 'color', 'aGlow'].map((n) => geo.attributes[n]);
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  const skin = geo.attributes.aSkin;
  for (let i = 0; i < pos.count; i++) {
    if (skin) skin.setZ(i, skin.getZ(i) * (1 - 1.6 * k)); 
    n.fromBufferAttribute(nor, i);
    const own = glow.getX(i);
    const lit = (0.46 + 0.54 * Math.max(0, n.dot(LIGHT))) * (0.5 + 0.5 * smooth(-0.5, 3.5, up(pos.getX(i), pos.getY(i)))); 
    const edge = (1 - Math.min(1, Math.abs(n.z))) ** 2 * 0.35 * (0.6 + 0.4 * n.y);
    c.fromBufferAttribute(col, i).multiplyScalar(lit + (1 - lit) * own);
    c.lerp(near, 0.14 * (1 - own));
    c.lerp(far, Math.min(1, (k + edge) * (1 - 0.6 * own)));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  geo.deleteAttribute('normal');
  geo.deleteAttribute('aGlow');
  return geo;
}



const GIANTS = {
  
  roots: ({ i, z }) => [
    ...[-5.5, 2.5, 9].map((x, k) =>
      digBoard.bend(
        'root',
        [
          [x - 3 + k, -1, 3.2, 2],
          [x - 0.8, 2.4, 1.5, 1.4],
          [x + Math.sin(i + k) * 1.2, 9, 1.05, 1],
          [x + 1.5 * Math.sin(i * 2 + k), 17, 1.4, 1.2],
          [x + 2, 30, 2.4, 2],
        ],
        24,
        10,
        { ink: k % 2 ? '#a86c3c' : '#8c5028' },
      ),
    ),
    ...(z ? [] : [digBoard.put('acorn', { p: [6, 1.9, 2], r: [0, 0, 1.1], s: [1, 1.1, 1.25] }, ['#e09848', '#6c4420'])]),
  ],
  
  soft: ({ i, z, rnd }) =>
    [-6.5, -1.5, 4, 8.5].flatMap((x, k) => {
      const h = (z ? 9 : 5.5) + 5 * ((k * 3 + i) % 4) * 0.45;
      const r = 2.1 + 1.5 * rnd();
      return [...mushroom([x, -0.3, k % 2], h, r, ['#58c878', '#e87890', '#8ae070'][(k + i) % 3], 0.05 * (k - 1.5))];
    }),
  
  change: ({ i, z, rnd }) => [
    ...[-7, -3.6, 0, 7.4].flatMap((x, k) => {
      const n = Math.round((z ? 13 : 7) + 8 * rnd() * (k % 2 ? 1 : 0.5));
      return Array.from({ length: n }, (_, m) =>
        digBoard.put('edge', { p: [x + 0.16 * Math.sin(m * 2.1 + k), m * 0.82, k % 2], s: 1.6 }, [
          k % 2 ? (m % 2 ? '#c4ccd8' : '#98a0b0') : m % 2 ? '#f0b844' : '#c08428',
        ]),
      );
    }),
    ...(i % 2 ? [digBoard.put('key', { p: [3.9, 0, 1.4], r: [0, 0.3, -0.06] })] : []),
  ],
  
  marbles: ({ i, z, rnd }) =>
    [-5.6, 2.2, 8.6].flatMap((x, k) => {
      const r = (z ? 4.4 : 2.6) * (0.75 + 0.6 * ((k + i) % 2)) + 0.4 * rnd();
      const color = ['#3c74e8', '#38c890', '#ff9a58', '#9a68f0', '#2cc4d4'][(i * 2 + k + z) % 5];
      return [marble([x, r - 0.3, 0], r, color)];
    }),
  
  seam: ({ i, z }) => [
    ...[-6, -1, 4].map((x, k) =>
      digBoard.bend(
        'bone',
        [
          [x + 3.4, -1, 0.75, 0.7],
          [x + 4.6, 5, 0.7, 0.7],
          [x + 3.4, 10 + 2 * z, 0.62, 0.7],
          [x - 0.4, 13.4 + 2.6 * z, 0.45, 0.6],
          [x - 3, 13 + 2.6 * z, 0.12, 0.2],
        ],
        26,
        10,
        { g: 0.15 + 0.05 * k },
      ),
    ),
    ...[-7.4, -5.8, -4.6, 7.2, 8.4, 9.8].map((x, k) =>
      crystal([x, -0.6, 1.5], [0, k, 0.3 - 0.14 * (k % 4)], 0.95, 4 + 3 * Math.abs(Math.sin(k * 2 + i)), k % 2 ? '#a878ff' : '#64c0ff'),
    ),
  ],
  
  tea: ({ i, z, rnd }) => [
    ...[-7.6, -4.2, 3.6, 6.8, 9.8].flatMap((x, k) => {
      const [r, h] = [1.35 + 0.3 * rnd(), (z ? 6.5 : 3.6) + 3.2 * rnd()];
      const paint = ['#d8dce4', '#f0b850', '#e88c5c'][(k + i) % 3];
      return [
        thimble([x, -0.2, k % 2], r, h, paint, shade(paint, 0.7)),
        ...[0.4, 0.68].flatMap((y) =>
          [-0.4, 0.36].map((d) => part(box(0.42, 0.62, 0.2), '#fff4b0', { p: [x + d * r, y * h, (k % 2) + r * 0.86], g: 1 })),
        ),
      ];
    }),
    ...(i % 2 !== z ? [digBoard.put('teapot', { p: [-0.4, 0, 1] })] : []),
  ],
  
  shafts: ({ i, z }) => [
    
    ...[-5.2, -2.6, 1.2, 6.4].map((x, k) =>
      clod([x, 0.9, 2.6 + (k % 2)], [2 - 0.3 * (k % 2), 1.3 + 0.2 * ((k + i) % 2), 1.3], k % 2 ? '#b07838' : '#d8a058', [
        0,
        0,
        0.3 * (k - 1.5),
      ]),
    ),
    digBoard.put('garlic', { p: [4 - 7 * (i % 2), 0, 3.8] }),
    ...[-6.6, -1.6, 3.4, 8.6].flatMap((x, k) => {
      const y = 1.5 + 4 * ((k * 2 + i) % 3) + 1.5 * z;
      if ((k + i) % 3 === 1)
        return [digBoard.put('beet', { p: [x, y, 0] }), part(rod(1, 8), '#8cc048', { p: [x, y + 8, 0], s: [0.4, 26, 0.4] })];
      return [carrot([x, 32, 0], 2.3, 32 - y, (k + i) % 2 ? '#ff8a30' : '#f0a850', '#c85c18')];
    }),
  ],
  
  foreman: ({ i, z }) => [
    ...[-7.4, 0.6, 8.6].flatMap((x) => [
      beam([x, 5, 0], 0.9, 11, '#b06c40'),
      part(ball(12, 10), '#ffe08a', { p: [x + 1.5, 6.4, 0.6], s: 0.62, g: 1 }),
      part(rod(1, 6), '#3a1c18', { p: [x + 1.5, 6.9, 0.6], s: [0.07, 3, 0.07] }),
    ]),
    beam([0.6, 10, 0], 1.1, 18, '#8c5230', Math.PI / 2),
    beam([-4.6, 7.6, 0], 0.6, 6.6, '#8c5230', Math.PI / 2 + 0.72),
    part(box(18, 0.3, 0.3), '#5c3440', { p: [0.6, 0.35, 3.3] }),
    ...(i % 2 !== z
      ? [
          digBoard.put('wagon', { p: [4.4, 0, 2.4] }),
          ...ring(6, (a, k) =>
            clod(
              [4.4 + Math.cos(a) * 1.6, 4.1 + 0.4 * (k % 3), 2.4 + Math.sin(a) * 0.7],
              [0.85, 0.75, 0.85],
              k % 2 ? '#ffc048' : '#ff8848',
              [0, 0, k],
              0.7,
            ),
          ),
        ]
      : [clod([-3.6, 0, 1.6], [3, 2.4, 1.8], '#a03c38'), clod([4.6, 0, 1.4], [2.4, 3.2, 1.6], '#8c3034')]),
  ],
};

export const ROWS = [
  { z: -11.5, k: 0.07, size: 0.8 },
  { z: -29, k: 0.32, size: 1.25 },
];




const roof = (x, end, n) => TOP * (1 - smooth(end - 4 + 2 * n, end + 11 + 4 * n, x) ** 0.8) - 1.5 * smooth(end, end + 11 + 4 * n, x);



export const caves = (map, _from, { calm }) => {
  const group = new THREE.Group();
  const { hill, clock, shift } = map;
  const { at, last } = paints(map);
  const [near, far, c, d] = [0, 0, 0, 0].map(() => new THREE.Color());
  const soil = airMaterial({ ground: shift.tiles });
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  
  const { growth, cliff } = shift.tiles;
  const farther = WALLS.map((wall) => (cliff ? flatMaterial(tile(cliff), soilAt(wall.z).strength) : flat));
  const trodden = growth ? flatMaterial(tile(growth), 0.3) : flat;
  const start = RUN_SPEED * clock.at(-6, 0);
  const [grass, day] = ['#5ca03c', OUTSIDE[1]].map((k) => new THREE.Color(k));

  
  const pile = new Map();
  
  const cut = () => {
    for (const [mat, { index, ...points }] of pile) {
      const g = new THREE.BufferGeometry();
      const count = points.position.length / 3;
      for (const [name, list] of Object.entries(points))
        if (list.length) g.setAttribute(name, new THREE.Float32BufferAttribute(list, list.length / count));
      if (points.normal.length) g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(count), 1));
      g.setIndex(index);
      group.add(new THREE.Mesh(g, mat));
    }
    pile.clear();
  };
  
  const sheet = (rows, inks, mat, normals) => {
    const cols = rows[0].length;
    const to = pile.get(mat) ?? { position: [], color: [], normal: [], uv: [], index: [] };
    pile.set(mat, to);
    const first = to.position.length / 3;
    for (const [list, more] of  ([
      [to.position, rows],
      [to.color, inks],
      [to.normal, normals ?? []],
    ]))
      for (const v of more.flat(2)) list.push(v);
    
    if (mat !== flat && mat !== soil)
      for (const [x, y, z] of rows.flat()) {
        const { size } = soilAt(mat === trodden ? -12 : z);
        to.uv.push(x / size, (mat === trodden ? z : y) / size);
      }
    for (let r = 0; r + 1 < rows.length; r++)
      for (let k = 0; k + 1 < cols; k++) {
        const v = first + r * cols + k;
        to.index.push(v, v + 1, v + cols, v + 1, v + cols + 1, v + cols);
      }
  };
  soil.side = THREE.DoubleSide;

  const standing = WALLS.map((wall) => openings(map, wall));
  WALLS.forEach((wall, n) => {
    const holes = standing[n];
    const high = n ? [] : windows(map);
    const end = last + 12 + 4 * n;
    
    const xs = new Set(holes.flatMap((h) => Array.from({ length: 25 }, (_, k) => h.x - h.w * Math.cos((k / 24) * Math.PI))));
    for (const w of high) for (let k = 0; k <= 16; k++) xs.add(w.x - w.r * Math.cos((k / 16) * Math.PI));
    for (let x = start; x < end; x += 1.6) xs.add(x);
    
    const spill = (x, y) => {
      let k = 0;
      const i = holes.findIndex((h) => h.x > x); 
      for (const h of holes.slice(Math.max(0, i - 1), i < 0 ? undefined : i + 1)) {
        const away = Math.abs(x - h.x) / h.w;
        k += 0.3 * Math.exp((1 - (away ** h.round + (Math.max(0, y) / h.h) ** h.round) ** (1 / h.round)) * h.w * 0.55);
      }
      for (const w of high) if (Math.abs(x - w.x) < 6) k += 0.34 * Math.exp(Math.min(0, w.r - Math.hypot(x - w.x, y - w.up)) * 0.8);
      return Math.min(0.4, k);
    };
    const all = [...xs].sort((p, q) => p - q);
    const PIECE = 90;
    for (let i = 0; i < all.length - 1; i += PIECE) {
      const line = all.slice(i, i + PIECE + 1);
      const foot = line.map((x) => {
        const up = openTo(holes, x);
        
        return up ? up + Math.min(1, up / 3) * (0.3 * Math.sin(x * 1.7) + 0.2 * Math.sin(x * 3.9 + n)) : -1.2;
      });
      const head = line.map((x, k) => Math.max(roof(x, last, n), foot[k]));
      const between = line.map((x, k) => (windowAt(high, x) ?? [STOREY_AT, STOREY_AT]).map((y) => Math.min(head[k], Math.max(foot[k], y))));
      const [sill, top] = [0, 1].map((e) => between.map((b) => b[e]));
      for (const [from, to, steps] of  (
        n
          ? [[foot, head, 22]]
          : [
              [foot, sill, 14],
              [top, head, 9],
            ]
      )) {
        const [rows, inks, nor] = [[], [], []].map(() =>  ([]));
        for (let r = 0; r <= steps; r++) {
          rows.push(line.map((x, k) => [x, hill(x) + from[k] + (to[k] - from[k]) * (r / steps), wall.z]));
          nor.push(line.map(() => [0, 0, 1]));
          inks.push(
            line.map((x, k) => {
              const y = rows[r][k][1];
              at('near', x, near);
              at('far', x, far);
              if (!n) {
                
                c.copy(near).multiplyScalar(1.3 + 0.4 * Math.sin(y * 0.8 + Math.sin(x * 0.11) + 0.3 * Math.sin(x * 0.37)));
                c.lerp(far, spill(x, y - hill(x)));
              } else {
                const band = Math.floor(y * 0.42 + 0.5 * Math.sin(x * 0.12 + n));
                
                c.copy(near).multiplyScalar((1.05 + 0.2 * (((band % 3) + 3) % 3)) * (0.35 + 0.65 * smooth(-0.3, 3.4, y - hill(x))));
                
                c.lerp(far, wall.k * (1 - 0.5 * smooth(4, 20, y - hill(x))) * (0.45 + 0.55 * smooth(-0.3, 3.4, y - hill(x))));
                
                d.copy(grass).multiplyScalar(0.62 + 0.4 * smooth(0, 20, y - hill(x)) + 0.1 * Math.sin(y * 0.7 + x * 0.5));
                c.lerp(d.lerp(day, wall.k * 0.45), smooth(last - 9, last - 1, x));
              }
              return n ? [c.r, c.g, c.b] : [c.r, c.g, c.b, 0];
            }),
          );
        }
        sheet(rows, inks, n ? farther[n] : soil, n ? undefined : nor);
      }
      
      const rim = line.map((x) => {
        at('near', x, near);
        at('far', x, far);
        return near.clone().lerp(far, Math.min(0.92, wall.k + 0.42));
      });
      
      const rings = high.map((w) => line.flatMap((x, k) => (Math.abs(x - w.x) <= w.r ? [k] : []))).filter((l) => l.length > 1);
      for (const [edge, cols] of  ([
        [foot, [...line.keys()]],
        ...rings.flatMap((l) => [
          [sill, l],
          [top, l],
        ]),
      ])) {
        const lip = cols.map((k) => [line[k], hill(line[k]) + edge[k], wall.z]);
        const ink = cols.map((k) => rim[k].toArray());
        sheet([lip, lip.map(([x, y, z]) => [x, y, z - wall.deep])], [ink.map((l) => l.map((v) => v * 0.8)), ink], flat);
      }
      
      if (line[line.length - 1] > last - 14) {
        const ridge = line.map((x, k) => [x, hill(x) + head[k], wall.z + 0.15]);
        const green = line.map((x) =>
          c
            .copy(grass)
            .lerp(at('far', x, d), wall.k * 0.5)
            .toArray(),
        );
        sheet(
          [ridge.map(([x, y, z]) => [x, y - 1.1 - 0.4 * Math.sin(x * 2.3), z]), ridge, ridge.map(([x, y, z]) => [x, y, z - 6])],
          [green, green, green],
          flat,
        );
      }
      cut();
    }
  });

  
  const depths = [-4.2, ...Array.from({ length: 20 }, (_, i) => -5.6 - 1.4 * i), -36, -42, -50, -62, BACK];
  const floor = [];
  for (let x = start; x <= last + 2; x += 2.5) floor.push(Math.min(x, last + 2));
  
  const shadow = (x, z) => {
    let k = 1;
    for (const [n, wall] of WALLS.entries()) {
      const before = z - wall.z;
      if (n && before > -1.5 && before < 5)
        k = Math.min(k, 1 - 0.55 * (1 - smooth(0.5, 5, before)) * (1 - smooth(0, 5, openTo(standing[n], x))));
    }
    return k;
  };
  
  const lie = (x, z) => hill(x) - 0.08 + (0.35 * Math.sin(x * 0.31 + z * 0.4) + 0.2 * Math.sin(x * 0.8 - z)) * smooth(5, 9, -z);
  for (let i = 0; i < floor.length - 1; i += 40) {
    const line = floor.slice(i, i + 41);
    sheet(
      depths.map((z) => line.map((x) => [x, lie(x, z), z])),
      depths.map((z) =>
        line.map((x) =>
          at('near', x, c)
            .multiplyScalar(1.3 + 0.12 * Math.sin(x * 0.9 + z * 1.3))
            .lerp(at('far', x, d), 0.06 + 0.84 * smooth(6, 60, -z))
            
            .lerp(at('near', x, d), (0.3 + 0.24 * Math.sin(z * 1.12 + 0.9 * Math.sin(x * 0.21))) * (1 - smooth(10, 46, -z)))
            .multiplyScalar(shadow(x, z))
            .toArray(),
        ),
      ),
      trodden,
    );
    
    const ups = [-2, 4, 10, 18, 28, 44];
    const shade = [1, 1, 0.86, 0.6, 0.4, 0.28];
    sheet(
      ups.map((y) => line.map((x) => [x, hill(x) + Math.min(y, Math.max(-2, roof(x, last, 2) * 1.3)), BACK])),
      ups.map((_, r) =>
        line.map((x) =>
          at('near', x, c)
            .lerp(at('far', x, d), shade[r])
            .toArray(),
        ),
      ),
      flat,
    );
    cut();
  }

  
  const panes = windows(map);
  const small = seeded(16);
  
  const room = ({ id, bar, x, up, r }) => {
    const y = hill(x) + up;
    const ground = y - r * 0.7;
    const k = r / 6.5;
    at('near', x, near);
    at('far', x, far);
    const wall = new THREE.CircleGeometry(r * 1.4, 20).toNonIndexed().translate(x, y + 0.2, -7.4);
    const earth = new THREE.PlaneGeometry(r * 2.8, r).toNonIndexed().translate(x, ground - r / 2, -6);
    for (const g of [wall, earth]) {
      const p = g.attributes.position;
      
      const ink = Array.from({ length: p.count }, (_, v) =>
        c
          .copy(near)
          .lerp(far, g === earth ? 0.12 : 0.95 - 0.55 * smooth(0, 1.4 * r, p.getY(v) - y))
          .toArray(),
      );
      g.setAttribute('color', new THREE.Float32BufferAttribute(ink.flat(), 3));
    }
    const things = drawnAt(2, () => merge(GIANTS[id]({ i: 2 * bar + 9, z: 0, rnd: small })));
    things.scale(k, k, k * 0.25).translate(x, ground, -6.6);
    return [wall, earth, washed(things, 0.05, near, far, (_, py) => (py - ground) / k)];
  };

  
  const out = shift.places[shift.places.length - 1].bar;
  const rnd = seeded(62);
  const { mid } = halfBar(clock);
  for (let bar = -4; bar < out - 1; bar++) {
    const { id } = shift.places.findLast((p) => p.bar <= bar) ?? shift.places[0];
    const all = ROWS.map(({ z, k, size }, row) => {
      const x = RUN_SPEED * clock.at(bar, 0) + mid + (row ? 7 : 0);
      const g = drawnAt(1 + row, () => merge(GIANTS[id]({ i: bar + 8, z: row, rnd }))); 
      g.scale(size, size, size).translate(x, -0.2, z);
      
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) + lie(p.getX(v), z));
      return washed(g, k, at('near', x, near), at('far', x, far), (px, py) => py - lie(px, z));
    });
    all.push(...panes.filter((w) => w.bar === bar).flatMap(room));
    const whole = merge(all);
    whole.deleteAttribute('normal');
    whole.deleteAttribute('aGlow');
    group.add(new THREE.Mesh(whole, digBoard.flat()));
  }

  
  const disc = new THREE.CircleGeometry(1, 28);
  const fade = Array.from({ length: disc.attributes.position.count }, (_, i) => (i ? 0 : 1)).flatMap((k) => [k, k, k]);
  disc.setAttribute('color', new THREE.Float32BufferAttribute(fade, 3));
  const shine = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.24,
  });
  const spots = openings(map, WALLS[2]).filter((h) => h.bar < out - 2);
  const glows = new THREE.InstancedMesh(disc, shine, spots.length);
  const o = new THREE.Object3D();
  spots.forEach((h, i) => {
    o.position.set(h.x, hill(h.x) + 5, -52);
    o.scale.set(17, 13, 1);
    o.updateMatrix();
    glows.setMatrixAt(i, o.matrix);
    glows.setColorAt(i, at('far', h.x, c));
  });
  glows.computeBoundingSphere();
  group.add(glows);
  for (const m of group.children) m.matrixAutoUpdate = false; 
  return {
    group,
    update(t) {
      shine.opacity = calm ? 0.24 : 0.22 + 0.08 * Math.cos(clock.barAt(t) * Math.PI * 2);
    },
  };
};
