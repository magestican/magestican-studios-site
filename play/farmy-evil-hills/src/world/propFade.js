


















import * as THREE from 'three';
import { FADE, hidesAny, leftOf, rulesFor, stepAlpha } from '../../../../web-engine/horror/propFade.js';



export const PASS = Object.freeze({ veil: 40, colour: 41 });

export const MAN_PASS = Object.freeze({ veil: 39.1, colour: 39.2 });

function fadedCopy(m, see) {
  const c = m.clone();
  if (m.uniforms) c.uniforms = { ...m.uniforms, uAlpha: { value: 1 }, ...(see ? { uSee: see } : {}) };
  c.transparent = true;
  c.depthWrite = false;
  c.userData.baseOpacity = m.opacity;
  return c;
}


function veilOf(o, copy, order) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return null;
  const m = copy.clone();
  if (copy.uniforms) m.uniforms = copy.uniforms;
  m.colorWrite = false;
  m.depthWrite = true;
  const v = o.clone(false);
  v.position.set(0, 0, 0); v.quaternion.identity(); v.scale.set(1, 1, 1); v.updateMatrix();
  v.material = m;
  
  Object.defineProperty(v, 'geometry', { get: () => o.geometry });
  v.renderOrder = order;
  v.userData = { veil: true };
  v.raycast = () => {};   
  return v;
}

function setAlpha(c, a, alone) {
  
  
  c.depthWrite = alone && a > 0.5;
  if (c.uniforms && c.uniforms.uAlpha) c.uniforms.uAlpha.value = a;
  else c.opacity = c.userData.baseOpacity * a;
}

function partsOf(prop) {
  if (!prop.fadeParts) {
    const pass = prop.man ? MAN_PASS : PASS;
    prop.fadeParts = [];
    prop.mesh.traverse((o) => {
      
      if (!(o.isMesh || o.isLine) || !o.material || Array.isArray(o.material) || o.userData.veil) return;
      if (prop.man && o.material.blending === THREE.AdditiveBlending) return;   
      const copy = fadedCopy(o.material, prop.see);
      prop.fadeParts.push({ paint: !!o.userData.paint, mesh: o, orig: o.material, order: o.renderOrder, pass, copy, veil: veilOf(o, copy, pass.veil) });
    });
  }
  return prop.fadeParts;
}


function wear(q, a) {
  const faded = a < 1;
  
  
  if (q.paint) a = Math.max(0, (a - FADE.alpha) / (1 - FADE.alpha));
  q.mesh.material = faded ? q.copy : q.orig;
  q.mesh.renderOrder = faded ? q.pass.colour : q.order;
  if (faded) setAlpha(q.copy, a, !q.veil);
  if (!q.veil) return;
  if (!faded) { q.veil.removeFromParent(); return; }
  if (q.veil.parent !== q.mesh) q.mesh.add(q.veil);
  q.veil.visible = a > 0.01;   
}






export function fadeProps(props, eye, him, dt, skip = null) {
  const seen = Array.isArray(him) ? him : [him];
  for (const p of props) {
    if (!p.circles) continue;
    const was = p.alpha ?? 1;
    const by = rulesFor(p, was);
    const a = stepAlpha(was, p.mesh !== skip && hidesAny(eye, seen, p, by), dt, by, leftOf(eye, p, by));
    if (a === was) continue;
    p.alpha = a;
    for (const q of partsOf(p)) wear(q, a);
  }
}


export const createShell = (meshes) => ({ mesh: { traverse: (f) => { for (const m of meshes) m.traverse(f); } }, alpha: 1 });
export function fadeShell(shell, gone, dt, rate) {
  const was = shell.alpha; const a = Math.max(0, Math.min(1, was + (gone ? -dt : dt) * rate));
  if (a === was) return;
  shell.alpha = a;
  for (const q of partsOf(shell)) wear(q, a);
}







export const MAN_FADE = Object.freeze({ ...FADE, alpha: 0.45 });
export const createMan = (mesh) => ({ mesh, circles: [], h: 1.8, man: true, fade: MAN_FADE });


export const WINDOW = Object.freeze({ wide: 0.75, tall: 1.25, mid: 0.95 });
const MID = new THREE.Vector3(); const TOP = new THREE.Vector3();
export function windowRound(see, camera, him, w, h) {
  const c = MID.set(him.x, WINDOW.mid, him.z).project(camera); const t = TOP.set(him.x, WINDOW.mid + 1, him.z).project(camera);
  const m = Math.hypot((t.x - c.x) * 0.5 * w, (t.y - c.y) * 0.5 * h);   
  if (c.z > 1 || !(m > 0)) see.value.set(0, 0, 0, 0); else see.value.set((c.x + 1) * 0.5 * w, (c.y + 1) * 0.5 * h, WINDOW.wide * m, WINDOW.tall * m);
  return see;
}



export function manAt(man, at, lying = false) {
  man.circles = at ? [{ x: at.x, z: at.z, r: 0.3 }] : [];
  man.h = lying ? 0.5 : 1.8;
  return man;
}






export function createLensFade() {
  let alphas = new Map();   
  let looked = [];
  let worn = [];
  return {
    look(eye, dt, sets) {
      const next = new Map();
      looked = [];
      for (const [props, him, skip = null] of sets) {
        const seen = Array.isArray(him) ? him : [him];
        for (const p of props) {
          if (!p?.circles || !p.mesh) continue;
          looked.push(p);
          const was = alphas.get(p) ?? 1; const by = rulesFor(p, was);
          const a = stepAlpha(was, p.mesh !== skip && hidesAny(eye, seen, p, by), dt, by, leftOf(eye, p, by));
          if (a < 1) next.set(p, a);
        }
      }
      alphas = next;
    },
    on() {
      for (const p of looked) {
        const a = alphas.get(p) ?? 1;
        if (a === (p.alpha ?? 1)) continue;
        for (const q of partsOf(p)) wear(q, a);
        worn.push(p);
      }
    },
    off() {
      for (const p of worn) for (const q of partsOf(p)) wear(q, p.alpha ?? 1);
      worn = [];
    },
  };
}
