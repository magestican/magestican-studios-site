

import * as THREE from 'three';
import { alive } from './sim/battle.js';
import { spots } from './sim/missions.js';
import { GROUND } from './placed.js';

const BONE = 0xe6dcc0; const BRASS = 0xf3d08a; const WARM = 0xffc070;
const RISE = 14; 
const V = new THREE.Vector3(); const Q = new THREE.Quaternion(); const S = new THREE.Vector3(); const M = new THREE.Matrix4(); const E = new THREE.Euler();


export const lightOf = (plan) => (plan?.dark ? { sun: 0.5, sky: 0.9, air: 0.62, haze: 0.0022 } : { sun: 1, sky: 1, air: 1, haze: 0.0017 });

export const cornerOf = (b, u) => { const legs = b.units.filter((o) => o.chassis === 'leg'); const mid = (k) => legs.reduce((s, o) => s + o.spot[k], 0) / legs.length; return [Math.sign(u.spot.x - mid('x')), Math.sign(u.spot.y - mid('y'))]; };







export function createMissionScene({ b, group, solid, units, fx, still, tall }) {
  const flat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o });
  const throwAway = [];

  
  const legs = b.units.filter((u) => u.chassis === 'leg'); let gun = null;
  if (legs.length) {
    const mesh = new THREE.Mesh(GROUND.body(), solid); mesh.castShadow = true; mesh.renderOrder = 2; group.add(mesh); throwAway.push(mesh.geometry);
    gun = { mesh, y: RISE, roll: 0, nose: 0, down: 0, lost: 0 };
  }
  function carry(dt, time) {
    const up = legs.filter(alive); const spread = 18; 
    if (up.length) { gun.z = up.reduce((s, u) => s + units.get(u.id).dz - units.get(u.id).corner[1] * spread, 0) / up.length; gun.x = up.reduce((s, u) => s + units.get(u.id).dx - units.get(u.id).corner[0] * spread, 0) / up.length; }
    
    const lost = legs.filter((u) => !alive(u)); const lean = (i) => lost.reduce((s, u) => s + units.get(u.id).corner[i], 0);
    const k = 1 - Math.exp(-dt * 1.6); gun.roll += (-lean(0) * 0.13 - gun.roll) * k; gun.nose += (lean(1) * 0.11 - gun.nose) * k; gun.y += (RISE - lost.length * 1.7 - gun.y) * k;
    if (!up.length) { 
      const was = gun.down; gun.down = Math.min(1, gun.down + dt / 1.7); gun.y = RISE - 5 - 13 * gun.down * gun.down;
      if (was < 1 && gun.down >= 1) { for (const [x, z] of [[-14, 6], [0, -8], [13, 7], [4, 14]]) { fx.splash(gun.x + x, gun.z + z, 24); fx.blast(gun.x + x, 6, gun.z + z, 22, 1); } fx.blaze({ x: gun.x, y: 12, z: gun.z + 4, life: 30, flame: 8, size: 8, rise: 14 }); gun.fell = true; }
    }
    const sway = still || !up.length ? 0 : Math.sin(time * 0.45);
    gun.mesh.position.set(gun.x, gun.y + sway * 0.4, gun.z); gun.mesh.rotation.set(gun.nose, Math.PI, gun.roll + sway * 0.015, 'YXZ');
    gun.mesh.updateMatrix();
    for (const u of up) {
      const m = units.get(u.id); const [cx, cz] = m.corner; m.rig.hip.set(-cx * 10.5, 12.5, -cz * 6.5).applyMatrix4(gun.mesh.matrix); m.rig.hip.x -= m.dx; m.rig.hip.z -= m.dz;
      m.rig.gunAt.set(-cx * 5.2, 23, -17.4).applyMatrix4(gun.mesh.matrix); m.rig.gunAt.x -= m.dx; m.rig.gunAt.z -= m.dz;
    }
  }

  
  const { crew } = b.mission; let people = null; let squares = null;
  if (crew.length) {
    const x = crew.reduce((s, c) => s + c.x, 0) / crew.length / 1000; const z = crew.reduce((s, c) => s + c.y, 0) / crew.length / 1000;
    const ship = new THREE.Mesh(GROUND.dropship(), solid); ship.position.set(x + 1, -0.3, z - 13); ship.rotation.y = 0.9; ship.castShadow = true; ship.receiveShadow = true; group.add(ship); throwAway.push(ship.geometry); tall.push({ x, z: z - 12, r: 9, h: 9 });
    fx.blaze({ x: x + 9, y: 3, z: z - 16, flame: 2.4, size: 3, rise: 9 });
    people = new THREE.InstancedMesh(GROUND.person(), solid, crew.length); people.castShadow = true; people.frustumCulled = false; group.add(people); throwAway.push(people.geometry);
    squares = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ color: BONE, depthTest: false, transparent: true, toneMapped: false }), crew.length); squares.renderOrder = 9; squares.frustumCulled = false; group.add(squares); throwAway.push(squares.geometry, squares.material);
  }
  function crewed(camera, time) {
    let n = 0; let s = 0; const held = {};
    crew.forEach((c, i) => {
      if (c.home) return;
      if (c.by) { 
        const m = units.get(c.by); held[c.by] = (held[c.by] ?? -1) + 1; const wide = crew.filter((o) => o.by === c.by).length;
        M.compose(V.set(m.dx + (held[c.by] - (wide - 1) / 2) * 2.5, (m.lift || 0) + 14.4, m.dz), camera.quaternion, S.set(1, 1, 1)); squares.setMatrixAt(s, M); s += 1; return;
      }
      const wave = still ? 0 : Math.max(0, Math.sin(time * 2.2 + i * 1.7)) * 0.35;
      M.compose(V.set(c.x / 1000, wave, c.y / 1000), Q.setFromEuler(E.set(0, i * 1.3, 0)), S.set(1, 1, 1)); people.setMatrixAt(n, M); n += 1;
    });
    people.count = n; squares.count = s; people.instanceMatrix.needsUpdate = true; squares.instanceMatrix.needsUpdate = true;
  }

  
  let street = null;
  if (b.mission.id === 'gullhome') {
    const [k] = b.beacons; const at = [];
    for (const [r, n, o] of [[31, 7, 0.2], [52, 11, 0.5], [74, 12, 0]]) for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + o; const x = k.x / 1000 + Math.cos(a) * r; const z = k.y / 1000 + Math.sin(a) * r * 0.8;
      if ([...b.rocks, ...b.deep].every((q) => Math.hypot(q.x / 1000 - x, q.y / 1000 - z) > q.r / 1000 + 2)) at.push([x, z, a]);
    }
    const set = (geo, mat, y, dx) => { const m = new THREE.InstancedMesh(geo, mat, at.length); m.frustumCulled = false; at.forEach(([x, z, a], i) => m.setMatrixAt(i, M.compose(V.set(x + Math.cos(a) * dx, y, z - Math.sin(a) * dx), Q.setFromEuler(E.set(0, a, 0)), S.set(1, 1, 1)))); group.add(m); throwAway.push(geo); return m; };
    set(GROUND.street(), solid, 0, 0).castShadow = true;
    const globe = new THREE.MeshBasicMaterial({ color: 0x151310, toneMapped: false }); const pool = flat({ color: WARM, opacity: 0, blending: THREE.AdditiveBlending, vertexColors: true });
    const light = new THREE.CircleGeometry(9, 28).rotateX(-Math.PI / 2); light.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: light.attributes.position.count * 3 }, (_, i) => Number(i < 3)), 3)); 
    set(new THREE.SphereGeometry(0.62, 10, 8), globe, 7.1, 1.4); set(light, pool, 0.5, 1.4).renderOrder = 1; throwAway.push(globe, pool);
    street = { globe, pool, on: 0 };
  }
  function lit(dt) {
    const on = b.mission.done & 1; if (!on || street.on >= 1) return; street.on = Math.min(1, street.on + dt * 0.8); street.globe.color.set(WARM).multiplyScalar(0.1 + 2.4 * street.on); street.pool.opacity = 0.3 * street.on;
  }

  return {
    
    draw(dt, time, camera, ring) {
      if (gun) carry(dt, time); if (people) crewed(camera, time); if (street) lit(dt);
      if (!b.over) for (const p of spots(b)) for (const k of [0, 0.5]) { const t = still ? k : (time * 0.28 + k) % 1; ring(p.x / 1000, p.y / 1000, gun ? 9 + 5 * t : 16 + 11 * t, BRASS, 0.7); }
    },
    sleep: () => b.mission.id === 'whitewake' && b.over?.side === 0, 
    
    white: (i) => b.mission.id === 'whitewake' && i === 0 && b.over?.side === 0,
    get shakes() { const f = gun?.fell; if (gun) gun.fell = false; return !!f; },
    dispose() { for (const o of throwAway) o.dispose(); },
  };
}
