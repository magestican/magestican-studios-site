














import * as THREE from 'three';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { heap } from './geo.js';
import { DARK, pick } from './roomKit.js';

const HALF = Math.PI / 2;


export const SECOND = Object.freeze({ stock: 0x86bcff, processing: 0xff6c3a, dark: 0xa4d4ff, rest: 0xffc987 });

export const REACH = Object.freeze({
  stock: Object.freeze({ intensity: 13, radius: 1.9 }),
  
  processing: Object.freeze({ intensity: 15, radius: 2 }),
  dark: Object.freeze({ intensity: 15, radius: 2.1 }),
  rest: Object.freeze({ intensity: 13, radius: 2 }),
});


const mix = (act, white, k = 1) => new THREE.Color(SECOND[act]).lerp(new THREE.Color(1, 1, 1), white).multiplyScalar(k);

const glass = (geo, hex) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hex, fog: false }));
  m.userData.noBake = true;
  return m;
};
const pane = (w, h, hex) => glass(new THREE.PlaneGeometry(w, h), hex);


function workLamp(g, flat, act, x, y, z) {
  const a = heap(flat);
  a.box(0.24, 0.02, 0.12, x, y + 0.01, z, { hex: DARK });
  for (const s of [-1, 1]) a.box(0.015, 0.17, 0.03, x + s * 0.145, y + 0.09, z, { hex: DARK });
  a.box(0.27, 0.19, 0.06, x, y + 0.15, z, { rx: 0.25, hex: 0xb98a1e });
  a.box(0.08, 0.02, 0.03, x, y + 0.262, z + 0.012, { rx: 0.25, hex: DARK });
  const face = pane(0.22, 0.14, mix(act, 0.45));
  face.position.set(x, y + 0.142, z + 0.034); face.rotation.x = 0.25;
  g.add(a.mesh(), face);
  return { at: [x, y + 0.16, z + 0.3], glass: [face] };
}


const LIT = {
  vendingMachine(g, spec, flat, act) {
    const h = spec.h || 1.9;
    const back = pane(0.55, h - 0.78, mix(act, 0.1, 0.7)); back.position.set(-0.075, 1.14, 0.276);
    const tube = pane(0.53, 0.035, mix(act, 0.75)); tube.position.set(-0.075, 1.665, 0.3);
    g.add(back, tube);
    return { at: [-0.075, 1.2, 0.75], glass: [back, tube] };
  },
  desk(g, spec, flat, act) {
    const h = spec.h || 0.75; const m = pick(spec, 2) ? 1 : -1;
    const bulb = glass(new THREE.CylinderGeometry(0.05, 0.072, 0.03, 8), mix(act, 0.6));
    bulb.position.set(m * 0.5, h + 0.232, 0);
    g.add(bulb);
    return { at: [m * 0.5, h + 0.42, 0.12], glass: [bulb] };
  },
  
  bunk(g, spec, flat, act) {
    const a = heap(flat); const x = -0.62; const y = 1.32; const z = -0.38;
    a.box(0.44, 0.09, 0.1, x, y, z, { hex: 0xc4c6b8 }); a.box(0.03, y - 0.5, 0.02, x, 0.5 + (y - 0.5) / 2, z - 0.03, { hex: DARK });
    const tube = pane(0.4, 0.075, mix(act, 0.7)); tube.position.set(x, y - 0.05, z + 0.012); tube.rotation.x = HALF - 0.35;
    const front = pane(0.42, 0.07, mix(act, 0.85)); front.position.set(x, y - 0.005, z + 0.052);
    g.add(a.mesh(), tube, front);
    return { at: [x, y - 0.05, z + 0.4], glass: [tube, front] };
  },
  freezerRack: (g, spec, flat, act) => workLamp(g, flat, act, 0.1, (spec.h || 2) - 0.02, 0.05),
  steelTable: (g, spec, flat, act) => workLamp(g, flat, act, pick(spec, 2) ? -0.5 : 0.5, spec.h || 0.9, -0.1),
  strawBale: (g, spec, flat, act) => workLamp(g, flat, act, 0.1, spec.h || 0.5, 0),
  fuelDrum: (g, spec, flat, act) => workLamp(g, flat, act, 0, spec.h || 0.9, 0),
  
  sandbag: (g, spec, flat, act) => ({ ...workLamp(g, flat, act, 0, 0.47, 0), at: [0, 0.78, 0.75] }),
};




export const SIGN_LAMP = Object.freeze({ colour: 0xfff0da, intensity: Object.freeze({ stock: 7, processing: 1.4, dark: 7 }), radius: 1.15, y: 2.3, out: 0.5 });   
export function lightSign(sign, kit, parent) {
  const g = new THREE.Group(); const { out } = SIGN_LAMP; const y = Math.min(2.84, sign.position.y - 1.75 + SIGN_LAMP.y);
  g.position.copy(sign.position); g.position.y = 0; g.rotation.y = sign.rotation.y;
  const steel = heap(kit.mat.steel);
  for (const s of [-1, 1]) steel.box(0.02, 0.02, 0.2, s * 0.18, y + 0.02, 0.1);
  steel.box(0.5, 0.05, 0.07, 0, y, 0.2);
  const tube = pane(0.46, 0.05, 0xfff4e2); tube.position.set(0, y - 0.027, 0.2); tube.rotation.x = HALF;
  const lip = pane(0.46, 0.018, 0xfff4e2); lip.position.set(0, y - 0.03, 0.237);
  g.add(steel.mesh(), tube, lip); parent.add(g);
  const s = Math.sin(sign.rotation.y); const c = Math.cos(sign.rotation.y);
  return { x: sign.position.x + s * out, y: y - 0.05, z: sign.position.z + c * out, colour: hexRgb(SIGN_LAMP.colour), intensity: SIGN_LAMP.intensity[kit.arch.name],
    radius: SIGN_LAMP.radius, cutoff: 2.6, kind: 'prop', glass: [tube.material, lip.material] };
}


export const ORDER = Object.freeze(Object.keys(LIT));





export function lightRoom(stood, act, flat, n = 1) {
  const can = ORDER.flatMap((name) => stood.filter((q) => q.p.name === name));
  const on = can.slice(0, can[0]?.p.name === 'bunk' ? 2 : n);
  return on.map(({ p, g }) => {
    const L = LIT[p.name](g, p, flat, act);
    const s = Math.sin(p.yaw || 0); const c = Math.cos(p.yaw || 0); const [x, y, z] = L.at;
    return {
      x: p.x + x * c + z * s, y, z: p.z - x * s + z * c, colour: hexRgb(SECOND[act]), ...REACH[act], intensity: REACH[act].intensity / (on.length > 1 ? 1.4 : 1),
      kind: 'prop', ...(act === 'rest' ? { battery: true } : {}), roomLight: p.name, glass: L.glass.map((m) => m.material),
    };
  });
}
