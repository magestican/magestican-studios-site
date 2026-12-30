









import * as THREE from 'three';

export const SHINE = Object.freeze({
  
  
  lit: 0.85, dark: 0.5,
  near: 1.8, full: 4,          
  far: 24, gone: 34,           
  rise: 0.35,                  
  blink: 0.14, between: 5.2,   
  look: 0.1,                   
});



export const EYES = Object.freeze({
  chicken: Object.freeze({ colour: 0xff5a24, size: 0.17 }),
  porker: Object.freeze({ colour: 0xff4a24, size: 0.36 }),
  cow: Object.freeze({ colour: 0xff8a66, size: 0.28 }),
  horse: Object.freeze({ colour: 0xff3a1c, size: 0.36 }),
});

const POINT = new THREE.BufferGeometry();
POINT.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));


const WAY = { '-1': new THREE.Vector3(0.8, -0.6, 0), 1: new THREE.Vector3(0.8, 0.6, 0) };
const HERE = new THREE.Vector3(); const LOOKS = new THREE.Vector3();

const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));


export function giveEyeShine(rig, kind, map) {
  const { colour, size } = EYES[kind];
  const material = new THREE.PointsMaterial({
    color: colour, size, sizeAttenuation: true, transparent: true, opacity: 0, map, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const points = [];
  for (const [name, mesh] of Object.entries(rig.named)) {
    if (!/^eye/.test(name)) continue;
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    const p = new THREE.Points(POINT, material);
    
    const side = /(L|a)$/.test(name) ? -1 : 1;
    p.position.set((min.x + max.x) / 2 + (max.x - min.x) * 0.6, (min.y + max.y) / 2 + side * (max.y - min.y) * 0.15, (min.z + max.z) / 2);
    p.visible = false; p.userData.way = WAY[side];
    mesh.add(p);
    points.push(p);
  }
  return { points, material, k: 0, want: 0, next: 0 };
}


export function shineAt({ light, far }) {
  return ramp(light, SHINE.lit, SHINE.dark) * ramp(far, SHINE.near, SHINE.full) * ramp(far, SHINE.gone, SHINE.far);
}


export const blinking = (t, own, calm = false) => !calm && (t + own * 17) % (SHINE.between * (0.8 + 0.5 * own)) < SHINE.blink;


export function faces(p, eye) {
  HERE.setFromMatrixPosition(p.matrixWorld);
  return LOOKS.copy(p.userData.way).transformDirection(p.matrixWorld).dot(HERE.subVectors(eye, HERE)) > 0;
}


const staring = (b) => b.alive && !b.latched && (b.kind === 'horse' ? !b.fatigue?.gaveUp : b.apparition || b.entering || b.anim.state !== 'dormant');


export function stepEyeShine(birds, { look, eye, now, dt, calm = false }) {
  for (const b of birds) {
    const s = b.shine;
    if (!s) continue;
    const open = staring(b);
    s.next -= dt;
    if (s.next <= 0) {
      s.next = SHINE.look;
      s.want = look?.fieldAt ? shineAt({ light: Math.max(...look.fieldAt(b.x, 1.2, b.z)), far: Math.hypot(b.x - eye.x, b.z - eye.z) }) : 0;
    }
    const step = dt / SHINE.rise;
    s.k += Math.max(-step, Math.min(step, (open ? s.want : 0) - s.k));
    const k = b.latched || blinking(now, (b.voice || 0) % 1, calm) ? 0 : s.k;
    s.material.opacity = k;
    for (const p of s.points) p.visible = k > 0.02 && faces(p, eye);
  }
}
