








import * as THREE from 'three';
import { boxGeo, cylGeo } from './geo.js';
import { paintGoodsSign } from './doorSign.js';


const COLOURS = Object.freeze({
  sodium: Object.freeze([0.42, 0.74, 1]),
  fluorescent: Object.freeze([1, 0.62, 0.2]),
  emergency: Object.freeze([0.5, 0.82, 1]),
});

export const GOODS_LIGHT = Object.freeze({ radius: 2.4, intensity: 5, cutoff: 2.2, fade: 0.8, glint: 0.34, halo: 1.5, beat: 2.6 });


export function goodsFixture(lamp, room, lights) {
  const { radius, intensity, cutoff } = GOODS_LIGHT;
  return { x: lamp.x, y: lamp.y, z: lamp.z, colour: COLOURS[lights] || COLOURS.sodium, kind: 'prop', goods: room, own: true, level: 1, radius, intensity, cutoff };
}


export function goodsLantern(kit, lamp, lights, map) {
  const g = new THREE.Group();
  g.position.set(lamp.x, lamp.y, lamp.z);
  const steel = (geo, x, y, z) => { const m = new THREE.Mesh(geo, kit.mat.steel); m.position.set(x, y, z); g.add(m); };
  steel(boxGeo(0.34, 0.03, 0.03, 0.4), (lamp.side ?? 1) * 0.16, 0.24, 0);
  steel(boxGeo(0.02, 0.12, 0.02, 0.4), 0, 0.18, 0);
  steel(cylGeo(0.05, 0.12, 0.07, 8, 0.3), 0, 0.1, 0);
  steel(cylGeo(0.1, 0.1, 0.02, 8, 0.3), 0, -0.12, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) steel(boxGeo(0.012, 0.2, 0.012, 0.3), sx * 0.07, -0.02, sz * 0.07);
  const c = COLOURS[lights] || COLOURS.sodium;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.17, 8), new THREE.MeshBasicMaterial({ fog: false }));
  glass.position.y = -0.02;
  glass.userData.noBake = true;
  g.add(glass);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.02, 0], 3));
  const halo = new THREE.Points(geo, new THREE.PointsMaterial({
    size: GOODS_LIGHT.halo, sizeAttenuation: true, transparent: true, map, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  halo.material.color.setRGB(c[0], c[1], c[2]);
  g.add(halo);
  g.userData.glass = glass; g.userData.halo = halo; g.userData.colour = c;
  paintGlass(g, 1);
  return g;
}

function paintGlass(lantern, k) {
  lantern.userData.halo.material.opacity = 0.9 * k;
  const c = lantern.userData.colour; const s = 0.12 + 0.88 * k;
  lantern.userData.glass.material.color.setRGB(Math.min(1, c[0] * s + 0.12 * k), Math.min(1, c[1] * s + 0.12 * k), Math.min(1, c[2] * s + 0.12 * k));
}


export function goodsGlint(map) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.3, 0], 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xfff0c8, size: GOODS_LIGHT.glint, sizeAttenuation: true, transparent: true, opacity: 0.7,
    map, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  p.userData.glint = true;
  return p;
}


export const glintAt = (t, calm = false) => (calm ? 0.7 : 0.55 + 0.45 * Math.sin((t * Math.PI * 2) / GOODS_LIGHT.beat));


export function stepGoodsLights(ctx, now, dt, { calm = false } = {}) {
  for (const it of ctx.pickups) if (it.glint && !it.taken) it.glint.material.opacity = glintAt(now + it.x, calm);
  const { look } = ctx;
  
  if (!look || ctx.player?.away) return;
  for (const l of ctx.goodsLamps || []) {
    if (l.k <= 0 || ctx.pickups.some((q) => q.room === l.room && !q.taken)) continue;
    l.k = Math.max(0, l.k - dt / GOODS_LIGHT.fade);
    const i = look.fixtures.findIndex((f) => f.goods === l.room);
    if (i >= 0) look.override(i, l.k);
    paintGlass(l.lantern, l.k); paintGoodsSign(l.sign, l.k);
  }
}
