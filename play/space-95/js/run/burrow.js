

import * as THREE from 'three';
import { RUN_SPEED } from '../sim/constants.js';
import { pathAt } from './beatmap.js';
import { airMaterial } from './haze.js';
import { ball, part } from './parts.js';
import { smooth, within } from './road.js';

const STEP = 0.3; 
const R = 1.35;
const MIDDLE = 1; 
const BEHIND = 24; 
const OWN = 80; 
const OFF = 0.8; 
const CRUMBS = 9; 

export const BEFORE_HER = 0.6;
const SHUT = 0.35; 
const DEEP = 9; 

const LAYERS =  ([
  [R + 0.17, 0, 'path', 0.95],
  [R, 0, 'b', 0.42],
  [R * 0.8, 0.17, 'b', 0.16],
]);
const PLANE = 1.36; 

const faceAt = (down) => 1.1 + 0.05 * Math.max(0, down);


export const inFront = (down) => smooth(-0.5, 0.8, down);





export function tunnelsOf({ path, hill, length, soft }) {
  
  const slices = [];
  
  const mouths = [];
  const feet = ( x) => pathAt({ path }, x / RUN_SPEED);
  let open = false;
  for (let x = 0; x < length * RUN_SPEED; x += 0.05) {
    const [y, road] = [feet(x) + MIDDLE, hill(x)];
    
    const digs = within(soft, x);
    const now = digs && road > y - 0.4;
    if (now !== open) mouths.push({ x, out: open });
    open = now;
    const last = slices[slices.length - 1];
    
    if (digs && y - R < road - 0.55 && !(last && Math.hypot(x - last.x, y - last.y) < STEP)) slices.push({ x, y });
  }
  return { slices, mouths };
}


const o = new THREE.Object3D();
const c = new THREE.Color();


function createTube(hill, groundColor) {
  const MAX = Math.ceil(((2 * (BEHIND + 40)) / STEP + OWN) * LAYERS.length);
  const geo = new THREE.CircleGeometry(1, 26);
  const lid = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); 
  lid.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aLid', lid);
  const mat = new THREE.MeshBasicMaterial();
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLid; varying float vOver;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvec4 at = instanceMatrix * vec4(position, 1.); vOver = at.y - aLid.y - (at.x - aLid.x) * aLid.z;',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOver;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vOver > 0.) discard;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.setColorAt(0, c);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.name = 'burrow';
  return {
    mesh,
    
    cut({ x, y }) {
      const road = hill(x);
      const r = 1 + 0.05 * Math.sin(x * 2.3) + 0.04 * Math.sin(x * 5.1);
      LAYERS.forEach(([wide, up, tone, lit], k) => {
        if (mesh.count >= MAX) return;
        const i = mesh.count++;
        o.position.set(x, y + up, PLANE + 0.05 * k);
        o.scale.set(wide * r, wide * r, 1);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        mesh.setColorAt(i, groundColor(tone, x, c).multiplyScalar(lit));
        lid.setXYZ(i, x, road + 0.04 * k, hill(x + 0.5) - hill(x - 0.5)); 
      });
    },
    done() {
      for (const a of [mesh.instanceMatrix, mesh.instanceColor, lid]) if (a) a.needsUpdate = true;
    },
  };
}


function createMouths(mouths, hill, groundColor) {
  const round = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const holes = new THREE.InstancedMesh(round, new THREE.MeshBasicMaterial(), mouths.length);
  const crumbs = new THREE.InstancedMesh(part(ball(7, 5), '#ffffff'), airMaterial(), mouths.length * CRUMBS);
  holes.frustumCulled = crumbs.frustumCulled = false;
  crumbs.castShadow = true;
  mouths.forEach(({ x }, i) => {
    holes.setColorAt(i, groundColor('b', x, c).multiplyScalar(0.2));
    for (let k = 0; k < CRUMBS; k++) crumbs.setColorAt(i * CRUMBS + k, groundColor(k % 3 ? 'a' : 'path', x, c));
  });
  
  function open(i, grown) {
    const { x } = mouths[i];
    o.rotation.set(0, 0, Math.atan(hill(x + 0.5) - hill(x - 0.5)));
    o.position.set(x, hill(x) + 0.04, 0.45);
    o.scale.set(1.5 * grown, 1, 0.75 * grown);
    o.updateMatrix();
    holes.setMatrixAt(i, o.matrix);
    o.rotation.set(0, 0, 0);
    for (let k = 0; k < CRUMBS; k++) {
      const a = ((k + 0.5 * Math.sin(i * 7 + k * 3)) / CRUMBS) * Math.PI * 2;
      const [px, pz] = [x + Math.cos(a) * (1.75 + 0.2 * Math.sin(k * 5 + i)), 0.3 + Math.sin(a) * 0.75];
      const s = (0.12 + 0.09 * Math.abs(Math.sin(k * 2.4 + i))) * grown;
      o.position.set(px, hill(px) + s * 0.5, pz);
      o.scale.set(s * 1.2, s, s);
      o.updateMatrix();
      crumbs.setMatrixAt(i * CRUMBS + k, o.matrix);
    }
  }
  return {
    meshes: [holes, crumbs],
    
    update(grown) {
      mouths.forEach(({ x }, i) => {
        open(i, grown(x));
      });
      holes.instanceMatrix.needsUpdate = crumbs.instanceMatrix.needsUpdate = true;
    },
  };
}


function createPlug({ hill, shift }, { x0, x1 }, groundColor) {
  const wide = x1 - x0 + 0.3;
  const g = new THREE.BoxGeometry(wide, 1, 6, Math.ceil(wide / 0.4), 4, 8).translate((x0 + x1) / 2, -0.5, -1.9);
  const p = g.attributes.position;
  const ink = new Float32Array(p.count * 4);
  const w = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, down, z] = [p.getX(i), Math.max(0, -p.getY(i)) * DEEP, p.getZ(i)];
    const top = down < 0.01;
    p.setXYZ(i, x, hill(x) - down + (top ? 0.1 * Math.sin(x * 2.7 + z) : 0), z > 1 ? faceAt(down) - 0.03 : z);
    groundColor(top ? 'a' : 'wall', x, c);
    if (top && z > -2.2) c.lerp(groundColor('path', x, w), 0.6);
    ink.set([c.r, c.g, c.b, 0], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(ink, 4));
  g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(p.count), 1));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, airMaterial({ ground: shift.tiles }));
  mesh.receiveShadow = true;
  return mesh;
}


export function createBurrow(map, { groundColor }) {
  const { hill, fills, soft, things } = map;
  if (!soft.length) return null;
  const { slices, mouths } = tunnelsOf(map);
  const tube = createTube(hill, groundColor);
  const doors = createMouths(mouths, hill, groundColor);
  const plugs = fills.map((f) => createPlug(map, f, groundColor));
  const group = new THREE.Group();
  group.add(tube.mesh, ...doors.meshes, ...plugs);
  const hollows = things.filter((th) => th.deep && th.kind === 'bug').map((th) => ({ x: th.x + BEFORE_HER, y: (th.y ?? 0) + MIDDLE }));
  
  let own = [];

  function herOwn( sim) {
    const last = own.length ? own[own.length - 1].x : -Infinity;
    if (sim.x < last || sim.x > last + 60) own = [];
    const off = sim.under && Math.abs(sim.y - pathAt(map, sim.t)) > OFF;
    if (off && sim.x - last > STEP) own.push({ x: sim.x, y: sim.y + MIDDLE });
    while (own.length && (own.length > OWN || own[0].x < sim.x - BEHIND)) own.shift();
  }
  return {
    group,
    
    update(sim, boltX) {
      herOwn(sim);
      tube.mesh.count = 0;
      o.rotation.set(0, 0, 0);
      for (const s of slices) if (s.x > sim.x - BEHIND && s.x < boltX + 0.3) tube.cut(s);
      for (const s of own) tube.cut(s);
      
      for (const s of hollows) if (s.x >= boltX && s.x < sim.x + 40) tube.cut(s);
      tube.done();
      doors.update((x) => (x > sim.x - 40 ? smooth(0, 1.5, boltX - x) : 0));
      plugs.forEach((m, i) => {
        const k = (sim.t - sim.fills[i]) / SHUT;
        m.visible = sim.fills[i] >= 0 && k > 0;
        
        m.position.y = -DEEP * (1 - Math.min(1, k)) ** 2 + (k > 1 ? 0.25 * Math.sin((k - 1) * 9) * Math.exp(-(k - 1) * 3) : 0);
      });
    },
    
    softAt: (x) => [-1.5, 0, 1.5].some((d) => within(soft, x + d)),
  };
}
