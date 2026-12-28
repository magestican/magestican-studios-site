

import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { cutAt, landY } from './land.js';
import { crowd } from './skins.js';



const PIECE = 32; 


export const levelFor = (size, z) => {
  const px = (size * 1884) / Math.max(4, 24 - z);
  return px > 280 ? 0 : px > 110 ? 1 : 2;
};

export function seeded( seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


const FOOT = {
  pencil: 0.03,
  mug: 0.5,
  core: 0.7,
  apple: 0.35,
  stamp: 0.45,
  binder: 0.55,
  stapler_red: 1,
  stapler_green: 1,
  stapler_blue: 1,
  lamp: 0.27,
  clock: 0.35,
};

function footOf({ shapes }, name) {
  if (!shapes?.[name]) return FOOT[ (name)];
  const p = shapes[name]().attributes.position;
  let half = 0;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.1) half = Math.max(half, Math.abs(p.getX(i)));
  return half;
}

const stands = (cuts, x, z, half) => [-1, -0.5, 0, 0.5, 1].every((k) => [0, half].every((d) => cutAt(cuts, x + k * half, z + d) < 0.02));


export const hangs = (cuts, x, z, half) =>
  z < -9 && [3, 6, 9, 12].some((d) => z + d < -5 && [-half, 0, half].some((k) => cutAt(cuts, x + k, z + d) > 0.1));


export const landmarks = ({ shift, clock, cuts }) =>
  shift.marks.map(([name, bar, eighth, z, size, tilt, tint]) => {
    const half = size * (footOf(shift, name) ?? 0.12);
    const want = RUN_SPEED * clock.at(bar, eighth);
    for (let d = 0; d < 40; d += 0.5)
      for (const x of [want + d, want - d]) if (stands(cuts, x, z, half + 0.8)) return { name, x, z, size, tilt, tint, half, whole: true };
    return { name, x: want, z, size, tilt, tint, half, whole: false };
  });


export const inside = (marks, x, z, size) =>
  marks.some((o) => Math.abs(x - o.x) < o.half * 1.1 + size * 0.25 && Math.abs(z - o.z) < o.half * 0.8 + size * 0.25);


export function feet(map) {
  const { cuts, shift } = map;
  const rnd = seeded(59);
  const marks = landmarks(map);
  return marks
    .filter((o) => o.z < -9 && o.half > 2 && !o.name.startsWith('stapler'))
    .flatMap((o) =>
      Array.from({ length: Math.min(12, Math.round(o.half * 1.4)) }, (_, i, n = Math.min(12, Math.round(o.half * 1.4))) => ({
        name: shift.feet[rnd() < 0.7 ? 0 : 1],
        x: o.x + o.half * 1.15 * ((2 * (i + rnd() * 0.8)) / n - 1),
        z: o.z + o.half * 0.8 + 0.6 + 1.6 * rnd(),
        size: o.size * (0.1 + 0.09 * rnd()),
      })),
    )
    .filter(
      (p) =>
        cutAt(cuts, p.x, p.z) < 0.02 &&
        !inside(
          marks.filter((o) => o.z > p.z),
          p.x,
          p.z,
          0,
        ),
    );
}


export function createScenery(map, look) {
  const { shift, clock: time, cuts } = map;
  const { places, song } = shift;
  const { crew, groundColor, sceneAt } = look;
  const length = map.length * RUN_SPEED;
  const group = new THREE.Group();
  
  const halos = [];
  
  const batches = new Map();
  const e = new THREE.Euler();
  const add = (
     name,
     p,
     r,
     s,
     c,
    soft = true,
  ) => {
    const near = p[2] > -16 && name !== shift.cover;
    const level = soft ? levelFor(s, p[2]) : 0; 
    const key = `${name}|${Math.floor(p[0] / PIECE)}|${near}|${soft}|${level}`;
    let b = batches.get(key);
    if (!b) {
      b = { name, m: [], c: [], near, soft, level };
      batches.set(key, b);
    }
    b.m.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(e.set(r[0], r[1], r[2])),
        new THREE.Vector3(s, s, s),
      ),
    );
    b.c.push(c.clone());
  };

  const rnd = seeded(95);
  const span = ( a,  b) => a + (b - a) * rnd();
  const c = new THREE.Color();
  const free = ( x,  z) => cutAt(cuts, x, z) < 0.02;
  
  for (let i = 0; shift.cover && i < (length + 80) * 6; i++) {
    const x = span(-40, length + 40);
    const z = span(8, -15);
    if ((z > -1.7 && z < 1.5) || !free(x, z)) continue;
    groundColor(rnd() < 0.6 ? 'a' : 'b', x, c).offsetHSL(0, 0.04, span(0.02, 0.14));
    if (rnd() < 0.12) c.set('#ffffff');
    add(shift.cover, [x, landY(map, cuts, x, z) - 0.05, z], [0, span(-0.6, 0.6), 0], span(0.4, 1.0), c);
  }
  const marks = landmarks(map);
  
  const staplers = marks.filter((m) => m.name.startsWith('stapler'));
  const hides = ( x,  z) =>
    staplers.some((o) => Math.abs(x - o.x) < o.half * 1.1 && z > o.z - 1 && z < o.z + o.half * 1.1);
  places.forEach((s, i) => {
    const x0 = RUN_SPEED * time.at(s.bar, 0) - (i ? 0 : 40);
    const x1 = RUN_SPEED * time.at(places[i + 1]?.bar ?? song.bars + 3, 0);
    for (const [name, perBar, zn, zf, s0, s1] of s.grows) {
      for (let k = 0; k < (perBar * (x1 - x0)) / 16; k++) {
        const x = span(x0, x1);
        const f = rnd();
        const z = zn + (zf - zn) * f;
        const size = (s0 + (s1 - s0) * f) * span(0.8, 1.15);
        if ((z > -1.9 - size * 0.25 && z < 2.2 + size * 0.2) || !free(x, z)) continue;
        const flora = sceneAt(x).flora;
        c.copy(flora[Math.floor(rnd() * flora.length)]);
        const tint = shift.tints[name];
        if (tint === 'ground') groundColor('b', x, c).offsetHSL(span(-0.03, 0.03), 0.05, span(0, 0.12));
        else if (tint === 'crew') c.copy(crew[Math.floor(rnd() * crew.length)]);
        else if (tint) c.set(tint);
        const flip = name === 'fern' && rnd() < 0.5 ? Math.PI : 0;
        const turn = [span(-0.06, 0.06), flip + span(-0.4, 0.4), span(-0.12, 0.12)];
        const foot = size * (footOf(shift, name) ?? 0); 
        if (!hides(x, z) && !inside(marks, x, z, size) && stands(cuts, x, z, foot) && !hangs(cuts, x, z, foot))
          add(name, [x, landY(map, cuts, x, z) - 0.04 * size, z], turn, size, c);
      }
    }
  });
  for (const { name, x, z, size } of feet(map)) {
    groundColor('b', x, c).offsetHSL(span(-0.02, 0.02), 0.06, span(0, 0.1));
    add(name, [x, landY(map, cuts, x, z) - 0.06 * size, z], [0, span(-0.5, 0.5), span(-0.2, 0.2)], size, c);
  }
  let clock = [0, 0, 0]; 
  for (const { name, x, z, size, tilt, tint, half } of marks) {
    
    const under = [-1, 0, 1].flatMap((k) => [-half, 0, half].map((d) => landY(map, [], x + k * half, z + d)));
    
    let y = Math.min(...under) - size * (name === 'pencil' ? 0.01 : 0.03) - half * Math.abs(Math.sin(tilt));
    let lean = tilt;
    if (name.startsWith('stapler')) {
      
      const near = [-1, -0.5, 0, 0.5, 1].map((k) => landY(map, [], x + k * half, z + size * 0.26));
      lean = Math.atan2(near[4] - near[0], 2 * half);
      y = Math.max(...near.map((h, i) => h - (i - 2) * 0.5 * half * Math.tan(lean)));
    }
    add(name, [x, y, z], [0, name === 'mug' ? -0.5 : 0, lean], size, c.set(tint), false);
    if (name === 'clock') clock = [x, y, z];
    if (name === 'clock') {
      add('clock_minute', [x, y, z], [0, 0, lean], size, c, false);
      
      const a = lean - ((shift.hours[1] % 12) / 12) * Math.PI * 2;
      const mid = size * 0.5;
      add('clock_hour', [x + (Math.sin(a) - Math.sin(lean)) * mid, y + (Math.cos(lean) - Math.cos(a)) * mid, z], [0, 0, a], size, c, false);
    }
    if (name === 'lamp') halos.push({ p: [x + size * 0.23, y + size * 0.74, z + 0.5], color: '#ffcf80', size: size * 0.6, a: 0.32 });
    if (name === 'clock') halos.push({ p: [x, y + size * 0.5, z + 0.8], color: '#fff0c0', size: size * 1.7, a: 0.12 });
  }
  for (const b of batches.values()) {
    const mesh = crowd(b.name, b.m.length, { ...(b.name === 'note' ? { note: true } : { sway: b.soft }), level: b.level });
    b.m.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, b.c[i]);
    });
    mesh.computeBoundingSphere();
    mesh.castShadow = b.near;
    mesh.receiveShadow = b.near;
    group.add(mesh);
  }
  return { group, halos, clock, front: createFront(map, groundColor) };
}

const BIG = [0.24, 0.3]; 





export function passing({ shift, clock, soft }) {
  if (typeof shift.front === 'boolean') return [];
  const rnd = seeded(17);
  return shift.front.flatMap(({ place, edge }, kind) => {
    const i = shift.places.findIndex((p) => p.id === place);
    const [from, to] = [shift.places[i].bar, shift.places[i + 1]?.bar ?? shift.song.bars];
    const list = [];
    for (let bar = from + 0.7; bar < to - 0.4; bar += 1.7 + 0.5 * rnd()) {
      const x = RUN_SPEED * clock.at(bar, 0);
      if (edge === 'low' && soft.some((s) => x > s.x0 - 8 && x < s.x1 + 8)) continue;
      list.push({ kind, edge, bar, x, tall: BIG[0] + (BIG[1] - BIG[0]) * rnd(), wide: 1 + rnd() * 0.25 });
    }
    return list;
  });
}


function createFront(map, groundColor) {
  const length = map.length * RUN_SPEED;
  const { front } = map.shift;
  const own = typeof front === 'boolean' ? null : front;
  const rnd = seeded(7);
  const pictures = (own ?? [0, 1, 2, 3]).map((kind) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 192;
    const g =  (cv.getContext('2d'));
    g.fillStyle = g.strokeStyle = '#fff';
    g.filter = 'blur(2.4px)';
    g.scale(3, 3);
    g.lineCap = 'round';
    const line = ( a,  w) => {
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(a[2], a[3], a[4], a[5]);
      g.stroke();
    };
    const blob = ( x,  y,  w,  h, turn = 0) => {
      g.beginPath();
      g.ellipse(x, y, w, h, turn, 0, 7);
      g.fill();
    };
    if (typeof kind === 'object') kind.draw(g);
    if (kind === 0)
      for (const a of [-22, -14, -7, 1, 9, 16, 22]) line([32 + a * 0.5, 70, 32 + a * 0.5, 36, 32 + a, 9 + Math.abs(a) * 0.7], 4);
    if (kind === 1) {
      
      line([18, 72, 20, 26, 56, 14], 3);
      for (let k = 0.2; k < 1; k += 0.09) {
        const [x, y] = [18 * (1 - k) ** 2 + 40 * k * (1 - k) + 56 * k * k, 72 * (1 - k) ** 2 + 52 * k * (1 - k) + 14 * k * k];
        const l = 15 * (1.15 - k);
        for (const d of [-1, 1]) {
          const a = -1.3 + k * 1.1 + d * 1.05;
          blob(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, l * 0.62, 2.3, a);
        }
      }
    }
    if (kind === 2) {
      
      for (const [x, y, r] of [
        [24, 24, 11],
        [46, 44, 7],
      ]) {
        line([x + 2, 72, x - r, y + r * 2, x - r, y], 4);
        g.beginPath();
        for (let i = 0; i <= 30; i++) {
          const a = Math.PI + (i / 30) * Math.PI * 3;
          g.lineTo(x + Math.cos(a) * r * (1 - i / 38), y + Math.sin(a) * r * (1 - i / 38));
        }
        g.stroke();
      }
    }
    if (kind === 3)
      for (const [x, y, r] of [
        [19, 46, -0.5],
        [32, 36, 0],
        [45, 46, 0.5],
      ])
        blob(x, y, 7, 27, r);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: own ? THREE.DoubleSide : THREE.FrontSide, 
    });
  });
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const inks = pictures.map((p) => p.color);
  
  const all = [];
  for (const { kind, edge, x, tall, wide } of passing(map)) {
    const m = new THREE.Mesh(geo, pictures[kind]);
    m.position.z = 9;
    m.renderOrder = 23; 
    m.frustumCulled = false;
    all.push({ m, x, tall, wide, top: edge === 'top' });
    group.add(m);
  }
  for (let x = 6; !own && x < length; x += 5 + rnd() * 11) {
    const m = new THREE.Mesh(geo, pictures[Math.floor(rnd() * 4)]);
    m.position.z = 8 + rnd() * 3;
    m.renderOrder = 30;
    m.frustumCulled = false;
    all.push({ m, x, tall: 0.15 + rnd() * 0.13, wide: (rnd() < 0.5 ? -1 : 1) * (1 + rnd() * 0.5) });
    group.add(m);
  }
  return {
    group,
    



    update(camera, x) {
      groundColor('b', x, inks[0]).getHSL(tone);
      for (const ink of inks) ink.setHSL(tone.h, Math.min(1, tone.s * 1.25 + 0.1), tone.l * (own ? 0.2 : 0.32));
      const e = seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      const slope = Math.tan((camera.fov * Math.PI) / 360);
      for (const o of all) {
        o.m.visible = Math.abs(o.x - x - 6) < 34;
        if (!o.m.visible) continue;
        
        const { z } = o.m.position;
        const k = o.top ? -1 : 1;
        const low = -((e[1] + k * e[3]) * o.x + (e[9] + k * e[11]) * z + e[13] + k * e[15]) / (e[5] + k * e[7]);
        const h = 2 * slope * (camera.position.z - o.m.position.z);
        
        const s = o.tall * h * 1.35 * Math.min(1, camera.aspect * (o.top ? 1.8 : 1.1));
        o.m.position.set(o.x, low - k * s * 0.16, o.m.position.z);
        o.m.scale.set(s * o.wide, k * s, 1);
      }
    },
  };
}
const seen = new THREE.Matrix4();
const tone = { h: 0, s: 0, l: 0 };
