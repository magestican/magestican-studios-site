


















import * as THREE from 'three';
import { stationKit, RECIPES } from '../../../../web-engine/horror/tools/stationMaterials.mjs';
import { paintMaterial } from '../../../../web-engine/ps1/materials.mjs';
import { bindSheet, texturedMaterial } from './textures.js';
import { pillarShaft } from '../../../../web-engine/horror/arenaPillar.js';
import { boulderShape, boulderStrap, stoneSheet } from '../../../../web-engine/horror/arenaBoulder.js';
import { lockerPaint, tintSheet, steelShade, LOCKER_DOOR } from '../../../../web-engine/horror/steelLook.js';

const KITS = new Map();






export function kitFor(arch, deckNo = 1) {
  let k = KITS.get(arch.name);
  if (!k) {
    const sheets = stationKit(arch, { size: 128, seed: 11 + arch.act * 7, deckNo });
    sheets.hide = paintMaterial('hidePig', { size: 64, seed: 3 + arch.act });
    
    
    
    sheets.lockerPaint = tintSheet(sheets.steel, lockerPaint(arch, sheets));
    sheets.steel = tintSheet(sheets.steel, steelShade(sheets));
    
    sheets.stone = stoneSheet(sheets.concrete);
    const tex = {}; const mat = {};
    for (const [name, sheet] of Object.entries(sheets)) {
      if (name === 'sign') continue;
      
      tex[name] = bindSheet(sheet, { flipY: true });
      mat[name] = texturedMaterial(tex[name]);
    }
    
    mat.doorLeaf = texturedMaterial(tex.door, { side: THREE.DoubleSide });
    
    mat.restSign = new THREE.MeshBasicMaterial({ map: bindSheet(RECIPES.restArea(128, 5), { repeat: false, flipY: true }), fog: false });
    k = { arch, sheets, tex, mat, signFor: -1, sign: null, signTex: null };
    KITS.set(arch.name, k);
  }
  if (k.signFor !== deckNo) {
    if (k.signTex) k.signTex.dispose();
    const line1 = arch.name === 'processing' ? 'PROC' : arch.name === 'dark' ? 'DECK' : 'STOCK';
    const sheet = RECIPES.sign(128, 10 + deckNo, arch.palette, { line1, line2: String(deckNo).padStart(2, '0') });
    k.signTex = bindSheet(sheet, { repeat: false, flipY: true });
    k.sign = texturedMaterial(k.signTex);
    k.signFor = deckNo;
  }
  return k;
}


export function kitTextureCount(kit) { return Object.keys(kit.tex).length + (kit.signTex ? 1 : 0); }





export function readyGeometry(geo, colour = null) {
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  if (colour === null) col.fill(1);
  else {
    const c = new THREE.Color(colour);
    for (let i = 0; i < n; i += 1) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  }
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}


export function boxGeo(w, h, d, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const uv = g.attributes.uv;
  
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f += 1) {
    const [fw, fh] = dims[f];
    for (let k = 0; k < 6; k += 1) {
      const i = f * 6 + k;
      uv.setXY(i, uv.getX(i) * (fw / tile), uv.getY(i) * (fh / tile));
    }
  }
  return readyGeometry(g);
}


export function cylGeo(rTop, rBot, h, segs = 8, tile = 1, { open = false } = {}) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, segs, 1, open).toNonIndexed();
  const uv = g.attributes.uv;
  const circ = Math.PI * (rTop + rBot);
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (circ / tile), uv.getY(i) * (h / tile));
  return readyGeometry(g);
}






export function buildPillar(q, height, k) {
  const g = new THREE.Group();
  const rBot = q.r * 1.12;
  
  const s = pillarShaft({ rTop: q.r, rBot, height, foot: 0.46 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2));
  g.add(new THREE.Mesh(readyGeometry(geo), k.mat.concrete));
  const ringAt = (y, h, mat, tile) => g.add(mesh(cylGeo(rBot + 0.03, rBot + 0.03, h, 10, tile), mat, 0, y, 0));
  ringAt(0.24, 0.48, k.mat.stripes, 1.5);
  ringAt(height - 0.12, 0.24, k.mat.steel, 0.7);
  return g;
}


function shapeMesh(s, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2));
  geo.setAttribute('aColor', new THREE.BufferAttribute(s.colour, 3));
  return new THREE.Mesh(geo, material);
}







export function buildBoulder(radius, k) {
  const g = new THREE.Group();
  g.add(shapeMesh(boulderShape({ radius }), k.mat.stone));
  const up = [0, 1, 0];
  g.add(shapeMesh(boulderStrap({ radius, a: up, b: [1, 0, 0] }), k.mat.steel));
  g.add(shapeMesh(boulderStrap({ radius, a: up, b: [0, 0, 1], lift: 0.045 }), k.mat.steel));
  g.add(shapeMesh(boulderStrap({ radius, a: [0, 0, 1], b: [1, 0, 0], w: 0.24, lift: 0.06, tile: 0.7 }), k.mat.stripes));
  g.add(mesh(cylGeo(0.08, 0.15, 0.22, 8, 0.4), k.mat.steel, 0, radius - 0.04, 0));
  g.userData.mover = true;
  return g;
}


export function buildRockChips(n, k) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i += 1) {
    const m = shapeMesh(boulderShape({ radius: 0.5, detail: 0 }), k.mat.stone);
    m.visible = false;
    g.add(m);
  }
  g.userData.mover = true;
  return g;
}


export function buildCable(x, z, k) {
  const c = mesh(cylGeo(0.04, 0.04, 1, 6, 0.2), k.mat.steel, x, 0, z);
  c.userData.mover = true;
  return c;
}

export function hangCable(cable, top, foot) {
  cable.position.y = (top + foot) / 2;
  cable.scale.y = Math.max(0.01, top - foot);
}


export function quadGeo(w, h, tile = 1, { stretch = false } = {}) {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
  if (!stretch) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (h / tile));
  }
  return readyGeometry(g);
}

const mesh = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); return m; };






const leaning = (w, d, tile, material, foot, top, from = 0, to = 1) => {
  const at = (t) => [foot[0] + (top[0] - foot[0]) * t, foot[1] + (top[1] - foot[1]) * t];
  const [y0, z0] = at(from); const [y1, z1] = at(to);
  const m = mesh(boxGeo(w, Math.hypot(y1 - y0, z1 - z0), d, tile), material, 0, (y0 + y1) / 2, (z0 + z1) / 2);
  m.rotation.x = Math.atan2(z1 - z0, y1 - y0);
  return m;
};

const wallBehind = (spec) => spec.back ?? (spec.r || 0.4) + 0.06;








const SIMPLE = {
  strawBale: ['straw', 0.95, 0.5, 0.5, 0.6],
  feedSack: ['hessian', 0.55, 0.7, 0.4, 0.5],
  chickenCrate: ['wood', 0.7, 0.6, 0.5, 0.5],
  offalBin: ['steel', 0.7, 0.8, 0.6, 0.7],
  sandbag: ['hessian', 0.7, 0.5, 0.5, 0.5],
  bodyBag: ['vinyl', 1.8, 0.3, 0.6, 0.6],
  filingCabinet: ['steel', 0.5, 1.5, 0.6, 0.7],
  medCabinet: ['steel', 0.6, 1.6, 0.4, 0.7],
  sink: ['steel', 0.6, 0.9, 0.5, 0.7],
  switchboard: ['steel', 0.4, 1.8, 0.24, 0.6],
  scaldTank: ['steel', 1.0, 1.3, 1.0, 0.8],
  fuelDrum: null,   
};

const BUILDERS = {
  barrel(k, spec) {
    const r = spec.r || 0.27; const h = spec.h || 0.86;
    const g = new THREE.Group();
    g.add(mesh(cylGeo(r, r, h, 8, 0.6), k.mat.rust, 0, h / 2, 0));
    
    for (const y of [h * 0.28, h * 0.72]) g.add(mesh(cylGeo(r + 0.012, r + 0.012, 0.05, 8, 0.3), k.mat.steel, 0, y, 0));
    return g;
  },
  locker(k, spec) {
    
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.72, spec.h || 2.0, 0.42, 0.7), k.mat.lockerPaint || k.mat.steel, 0, (spec.h || 2.0) / 2, 0));
    return g;
  },
  feedHopper(k, spec) {
    const h = spec.h || 1.9;
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.45, 0.16, h * 0.55, 8, 0.6), k.mat.rust, 0, h * 0.55 / 2 + 0.25, 0));
    g.add(mesh(boxGeo(0.95, h * 0.4, 0.9, 0.7), k.mat.steel, 0, h * 0.55 + 0.25 + h * 0.2, 0));
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.06, h * 0.6, 0.06, 0.3), k.mat.steel, sx * 0.4, h * 0.3, 0.3));
    g.add(mesh(boxGeo(0.5, 0.18, 0.5, 0.5), k.mat.hessian, 0, 0.09, 0.15));
    return g;
  },
  waterTrough(k, spec) {
    const len = spec.len || 1.4; const h = spec.h || 0.6;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, h, 0.55, 0.6), k.mat.steel, 0, h / 2, 0));
    const top = mesh(quadGeo(len - 0.08, 0.47, 0.8), k.mat.water, 0, h - 0.06, 0);
    top.rotation.x = -Math.PI / 2;
    g.add(top);
    return g;
  },
  penGate(k, spec) {
    const len = spec.len || 1.2; const h = spec.h || 1.2;
    const g = new THREE.Group();
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.08, h, 0.08, 0.4), k.mat.wood, sx * (len / 2 - 0.04), h / 2, 0));
    for (const y of [0.3, 0.65, 1.0]) g.add(mesh(boxGeo(len, 0.07, 0.05, 0.5), k.mat.wood, 0, y * (h / 1.2), 0));
    return g;
  },
  penRail(k, spec) { return BUILDERS.penGate(k, { len: spec.len || 1.6, h: spec.h || 1.1 }); },
  heatLamp(k) {
    
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.02, 0.02, 0.5, 6, 0.3), k.mat.rubber, 0, -0.25, 0));
    g.add(mesh(cylGeo(0.09, 0.2, 0.22, 8, 0.3, { open: true }), k.mat.rust, 0, -0.6, 0));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), new THREE.MeshBasicMaterial({ color: 0xff8a3c, fog: false }));
    glow.rotation.x = Math.PI / 2; glow.position.y = -0.7;
    g.add(glow);
    g.userData.light = { colour: 0xff7a30, intensity: 1.8, radius: 1.4, y: -0.7 };
    return g;
  },
  emergencyBeacon(k) {
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.3, 0.12, 0.2, 0.4), k.mat.steel, 0, -0.06, 0));
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xff2020, fog: false }));
    lamp.position.y = -0.19;
    g.add(lamp);
    g.userData.light = { colour: 0xff2a30, intensity: 2.4, radius: 1.8, y: -0.2, flicker: true };
    g.userData.lamp = lamp;
    return g;
  },
  meatHook(k) {
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.015, 0.015, 0.9, 5, 0.2), k.mat.steel, 0, -0.45, 0));
    
    g.add(mesh(boxGeo(0.05, 0.22, 0.05, 0.2), k.mat.steel, 0, -0.98, 0));
    const point = mesh(boxGeo(0.045, 0.16, 0.045, 0.2), k.mat.steel, 0.05, -1.02, 0);
    point.rotation.z = -0.7;
    g.add(point);
    return g;
  },
  hangingChain(k) {
    
    
    
    
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.1, 0.04, 0.1, 0.3), k.mat.steel, 0, -0.02, 0));
    for (let i = 0; i < 4; i += 1) {
      g.add(mesh(boxGeo(i % 2 ? 0.025 : 0.08, 0.12, i % 2 ? 0.08 : 0.025, 0.2), k.mat.steel, 0, -0.09 - i * 0.11, 0));
    }
    const hook = mesh(boxGeo(0.04, 0.14, 0.04, 0.2), k.mat.steel, 0.04, -0.52, 0);
    hook.rotation.z = -0.6;
    g.add(hook);
    return g;
  },
  feedBucket(k) {
    
    
    
    
    
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.012, 0.012, 0.16, 5, 0.2), k.mat.steel, 0, -0.08, 0));
    for (const s of [-1, 1]) {
      const arm = mesh(cylGeo(0.008, 0.008, 0.2, 4, 0.2), k.mat.steel, s * 0.08, -0.2, 0);
      arm.rotation.z = s * 0.72;
      g.add(arm);
    }
    g.add(mesh(cylGeo(0.16, 0.12, 0.24, 8, 0.5), k.mat.steel, 0, -0.37, 0));
    g.add(mesh(cylGeo(0.165, 0.165, 0.03, 8, 0.3), k.mat.rust, 0, -0.26, 0));
    return g;
  },
  hangingCarcass(k) {
    const g = BUILDERS.meatHook(k);
    const body = mesh(boxGeo(0.5, 1.5, 0.32, 0.5), k.mat.hide, 0, -1.82, 0);
    body.rotation.z = 0.06;
    g.add(body);
    return g;
  },
  conveyorSection(k, spec) {
    const len = spec.len || 2.4; const h = spec.h || 0.9;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.18, 0.7, 0.6), k.mat.rubber, 0, h - 0.09, 0));
    g.add(mesh(boxGeo(len, 0.1, 0.78, 0.6), k.mat.steel, 0, h - 0.23, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(boxGeo(0.07, h - 0.28, 0.07, 0.3), k.mat.steel, sx * (len / 2 - 0.15), (h - 0.28) / 2, sz * 0.3));
    return g;
  },
  chute(k, spec) {
    
    const h = spec.h || 2.2; const wall = -wallBehind(spec);
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.84, 0.62, 0.14, 0.7), k.mat.rust, 0, h - 0.31, wall + 0.07));
    const foot = [0.3, 0.14]; const top = [h - 0.3, wall + 0.2];
    g.add(leaning(0.58, 0.36, 0.7, k.mat.steel, foot, top));
    for (const t of [0.42, 0.72]) g.add(leaning(0.66, 0.44, 0.5, k.mat.rust, foot, top, t, t + 0.04));   
    
    for (const s of [-1, 1]) {
      g.add(mesh(boxGeo(0.8, 0.46, 0.05, 0.6), k.mat.rust, 0, 0.23, 0.15 + s * 0.34));
      g.add(mesh(boxGeo(0.05, 0.46, 0.64, 0.6), k.mat.rust, s * 0.375, 0.23, 0.15));
    }
    g.add(mesh(boxGeo(0.7, 0.32, 0.63, 0.5), k.mat.hide, 0, 0.16, 0.15));
    return g;
  },
  steelTable(k, spec) {
    const len = spec.len || 1.6; const h = spec.h || 0.9;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.06, 0.7, 0.7), k.mat.steel, 0, h - 0.03, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(boxGeo(0.05, h - 0.06, 0.05, 0.3), k.mat.steel, sx * (len / 2 - 0.1), (h - 0.06) / 2, sz * 0.28));
    g.add(mesh(boxGeo(0.4, 0.12, 0.3, 0.4), k.mat.hide, len * 0.2, h + 0.06, 0.05));
    return g;
  },
  hoseReel(k) {
    const g = new THREE.Group();
    const reel = mesh(cylGeo(0.3, 0.3, 0.26, 10, 0.5), k.mat.rubber, 0, 0.62, 0);
    reel.rotation.x = Math.PI / 2;
    g.add(reel);
    g.add(mesh(boxGeo(0.1, 0.62, 0.36, 0.4), k.mat.steel, 0, 0.31, -0.02));
    return g;
  },
  
  
  steamElbow(k, spec) {
    
    
    const top = (spec.top || 2.8); const y = spec.y || 0.45;
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.045, 0.045, top - y, 8, 0.5), k.mat.pipe || k.mat.steel, 0, y + (top - y) / 2, -0.02));
    g.add(mesh(cylGeo(0.06, 0.06, 0.05, 8, 0.3), k.mat.rust, 0, y + 0.02, -0.02));
    const mouth = mesh(cylGeo(0.045, 0.05, 0.14, 8, 0.3), k.mat.pipe || k.mat.steel, 0, y, 0.06);
    mouth.rotation.x = Math.PI / 2;
    g.add(mouth);
    return g;
  },
  floorVent(k) {
    
    const g = new THREE.Group();
    const q = mesh(quadGeo(0.7, 0.34, 0.55), k.mat.grille, 0, 0.012, 0.1);
    q.rotation.x = -Math.PI / 2;
    g.add(q);
    return g;
  },
  drainGrate(k) {
    const g = new THREE.Group();
    const q = mesh(quadGeo(1.1, 1.1, 0.55), k.mat.grille, 0, 0.012, 0);
    q.rotation.x = -Math.PI / 2;
    g.add(q);
    return g;
  },
  carcassTrolley(k, spec) {
    const h = spec.h || 1.4;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.8, 0.06, 0.55, 0.5), k.mat.steel, 0, 0.14, 0));
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.05, h, 0.05, 0.3), k.mat.steel, sx * 0.36, h / 2, 0));
    g.add(mesh(boxGeo(0.8, 0.05, 0.05, 0.3), k.mat.steel, 0, h - 0.02, 0));
    g.add(mesh(boxGeo(0.42, 1.0, 0.28, 0.5), k.mat.hide, 0.05, h - 0.55, 0));
    return g;
  },
  floodPool(k, spec) {
    const len = spec.len || 4.0;
    const g = new THREE.Group();
    const q = mesh(quadGeo(len, 2.9, 1.0), k.mat.water, 0, 0.02, 0);
    q.rotation.x = -Math.PI / 2;
    g.add(q);
    return g;
  },
  fallenPanel(k, spec) {
    
    const len = spec.len || 1.5; const wall = -wallBehind(spec); const foot = 0.22;
    const g = new THREE.Group();
    const run = foot - wall - 0.05;
    g.add(leaning(len, 0.05, 1.0, k.mat.wallC, [0.01, foot], [Math.sqrt(Math.max(0.2, 1.6 * 1.6 - run * run)), wall + 0.05]));
    g.add(mesh(boxGeo(len * 0.5, 0.08, 0.4, 0.5), k.mat.concrete, 0.2, 0.04, 0.38));
    return g;
  },
  burstPipe(k, spec) {
    const h = spec.h || 1.6;
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.14, 0.14, h * 0.55, 8, 0.5), k.mat.rust, 0, h * 0.55 / 2, 0));
    const top = mesh(cylGeo(0.14, 0.14, h * 0.4, 8, 0.5), k.mat.rust, -Math.sin(0.35) * h * 0.2, h * 0.55 + Math.cos(0.35) * h * 0.2 - 0.04, 0);
    top.rotation.z = 0.35;   
    g.add(top);
    g.add(mesh(cylGeo(0.18, 0.18, 0.06, 8, 0.3), k.mat.steel, 0, h * 0.55, 0));
    return g;
  },
  cableBundle(k, spec) {
    
    const len = spec.len || 1.6;
    const g = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const c = mesh(cylGeo(0.02, 0.02, len, 5, 0.3), k.mat.rubber, 0, -0.18 - i * 0.05, (i - 1) * 0.06);
      c.rotation.z = Math.PI / 2; c.rotation.y = 0.1 * (i - 1);
      g.add(c);
    }
    
    for (const sx of [-1, 1]) {
      g.add(mesh(boxGeo(0.04, 0.16, 0.04, 0.3), k.mat.steel, sx * (len / 2 - 0.08), -0.08, 0));
      g.add(mesh(boxGeo(0.05, 0.17, 0.3, 0.3), k.mat.steel, sx * (len / 2 - 0.08), -0.235, 0));
    }
    return g;
  },
  overturnedTrolley(k) {
    const g = new THREE.Group();
    const body = mesh(boxGeo(0.9, 0.5, 1.2, 0.6), k.mat.steel, 0, 0.25, 0);
    g.add(body);
    for (let i = 0; i < 2; i += 1) { const w = mesh(cylGeo(0.12, 0.12, 0.05, 8, 0.3), k.mat.rubber, -0.47, 0.18 + i * 0.16, (i - 0.5) * 0.8); w.rotation.z = Math.PI / 2; g.add(w); }
    return g;
  },
  desk(k, spec) {
    const len = spec.len || 1.4; const h = spec.h || 0.75;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.05, 0.7, 0.6), k.mat.wood, 0, h - 0.025, 0));
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.4, h - 0.05, 0.62, 0.6), k.mat.steel, sx * (len / 2 - 0.22), (h - 0.05) / 2, 0));
    return g;
  },
  chair(k) {
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.44, 0.05, 0.44, 0.5), k.mat.steel, 0, 0.45, 0));
    g.add(mesh(boxGeo(0.44, 0.45, 0.05, 0.5), k.mat.steel, 0, 0.7, -0.2));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(boxGeo(0.04, 0.45, 0.04, 0.3), k.mat.steel, sx * 0.19, 0.225, sz * 0.19));
    return g;
  },
  noticeBoard(k) {
    const g = new THREE.Group();
    const b = mesh(quadGeo(1.2, 0.9, 1.0, { stretch: true }), k.mat.hessian, 0, 1.5, 0.03);
    g.add(b);
    g.add(mesh(boxGeo(1.26, 0.04, 0.04, 0.3), k.mat.wood, 0, 1.97, 0.02));
    g.add(mesh(boxGeo(1.26, 0.04, 0.04, 0.3), k.mat.wood, 0, 1.03, 0.02));
    return g;
  },
  canteenTable(k, spec) {
    const len = spec.len || 1.6; const h = spec.h || 0.75;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.05, 0.8, 0.6), k.mat.wood, 0, h - 0.025, 0));
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.06, h - 0.05, 0.7, 0.4), k.mat.steel, sx * (len / 2 - 0.2), (h - 0.05) / 2, 0));
    return g;
  },
  vendingMachine(k) {
    const g = new THREE.Group();
    g.add(mesh(boxGeo(0.8, 1.9, 0.7, 0.7), k.mat.steel, 0, 0.95, 0));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.0), new THREE.MeshBasicMaterial({ color: 0x1d2a2a, fog: true }));
    pane.position.set(-0.1, 1.15, 0.351);
    g.add(pane);
    return g;
  },
  urn(k) {
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.22, 0.25, 0.6, 8, 0.5), k.mat.steel, 0, 0.3, 0));
    g.add(mesh(cylGeo(0.05, 0.05, 0.1, 6, 0.3), k.mat.brass, 0, 0.65, 0));
    return g;
  },
  bunk(k, spec) {
    const len = spec.len || 1.9;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.08, 0.85, 0.6), k.mat.steel, 0, 0.5, 0));
    g.add(mesh(boxGeo(len - 0.1, 0.16, 0.78, 0.6), k.mat.hessian, 0, 0.62, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(boxGeo(0.05, 0.5, 0.05, 0.3), k.mat.steel, sx * (len / 2 - 0.05), 0.25, sz * 0.4));
    return g;
  },
  ivStand(k) {
    const g = new THREE.Group();
    g.add(mesh(cylGeo(0.02, 0.02, 1.7, 6, 0.3), k.mat.steel, 0, 0.85, 0));
    g.add(mesh(cylGeo(0.25, 0.25, 0.03, 8, 0.3), k.mat.steel, 0, 0.015, 0));
    g.add(mesh(boxGeo(0.24, 0.025, 0.025, 0.3), k.mat.steel, 0.09, 1.67, 0));   
    g.add(mesh(boxGeo(0.14, 0.24, 0.06, 0.3), k.mat.vinyl, 0.12, 1.54, 0));
    return g;
  },
  generator(k, spec) {
    const h = spec.h || 1.4;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(1.5, h * 0.7, 0.9, 0.7), k.mat.rust, 0, h * 0.35, 0));
    const drum = mesh(cylGeo(0.3, 0.3, 1.2, 8, 0.5), k.mat.steel, 0, h * 0.7 + 0.28, 0);
    drum.rotation.z = Math.PI / 2;
    g.add(drum);
    g.add(mesh(boxGeo(0.5, 0.4, 0.4, 0.4), k.mat.steel, 0.4, h * 0.7 + 0.2, -0.3));
    return g;
  },
  toolBench(k, spec) {
    const len = spec.len || 1.6; const h = spec.h || 0.9;
    const g = new THREE.Group();
    g.add(mesh(boxGeo(len, 0.08, 0.7, 0.6), k.mat.wood, 0, h - 0.04, 0));
    for (const sx of [-1, 1]) g.add(mesh(boxGeo(0.08, h - 0.08, 0.6, 0.4), k.mat.steel, sx * (len / 2 - 0.1), (h - 0.08) / 2, 0));
    g.add(mesh(boxGeo(0.5, 0.1, 0.3, 0.4), k.mat.steel, -0.3, h + 0.05, 0));
    return g;
  },
  freezerRack(k, spec) {
    const len = spec.len || 1.8; const h = spec.h || 2.0;
    const g = new THREE.Group();
    for (const y of [0.3, 0.9, 1.5]) g.add(mesh(boxGeo(len, 0.05, 0.6, 0.6), k.mat.steel, 0, y, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(boxGeo(0.05, h, 0.05, 0.3), k.mat.steel, sx * (len / 2 - 0.05), h / 2, sz * 0.28));
    g.add(mesh(boxGeo(0.5, 0.3, 0.4, 0.4), k.mat.hide, -0.3, 1.07, 0));
    g.add(mesh(boxGeo(0.4, 0.25, 0.35, 0.4), k.mat.hide, 0.4, 0.44, 0.05));
    return g;
  },
};






export function lockerDoor(k) {
  const { leaf, vent, handle } = LOCKER_DOOR;
  const g = new THREE.Group();
  g.add(mesh(boxGeo(leaf.w, leaf.h, leaf.d, 0.7), k.mat.lockerPaint || k.mat.steel));
  g.add(mesh(quadGeo(vent.w, vent.h, 1, { stretch: true }), k.mat.grille, vent.x, vent.y, leaf.d / 2 + 0.003));
  g.add(mesh(boxGeo(handle.w, handle.h, handle.d, 0.3), k.mat.steel, handle.x, handle.y, leaf.d / 2 + handle.d / 2));
  return g;
}

export const PROP_NAMES = Object.freeze([...Object.keys(SIMPLE), ...Object.keys(BUILDERS)]);






export function buildProp(name, spec, kit) {
  if (BUILDERS[name]) return BUILDERS[name](kit, spec || {});
  const s = SIMPLE[name];
  if (s === null) return BUILDERS.barrel(kit, spec || {});
  if (!s) return BUILDERS.barrel(kit, spec || {});
  const [material, w0, h0, d0, tile] = s;
  const w = spec && spec.len ? spec.len : w0;
  const h = spec && spec.h ? spec.h : h0;
  const g = new THREE.Group();
  g.add(mesh(boxGeo(w, h, d0, tile), kit.mat[material], 0, h / 2, 0));
  return g;
}
