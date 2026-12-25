


















import * as THREE from 'three';
import { FADE, hidesAny, stepAlpha } from '../../../../web-engine/horror/propFade.js';



export const PASS = Object.freeze({ veil: 40, colour: 41 });

export const MAN_PASS = Object.freeze({ veil: 39.1, colour: 39.2 });

function fadedCopy(m) {
  const c = m.clone();
  if (m.uniforms) c.uniforms = { ...m.uniforms, uAlpha: { value: 1 } };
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
      const copy = fadedCopy(o.material);
      prop.fadeParts.push({ mesh: o, orig: o.material, order: o.renderOrder, pass, copy, veil: veilOf(o, copy, pass.veil) });
    });
  }
  return prop.fadeParts;
}


function wear(q, a) {
  const faded = a < 1;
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
    const a = stepAlpha(was, p.mesh !== skip && hidesAny(eye, seen, p, p.fade), dt, p.fade);
    if (a === was) continue;
    p.alpha = a;
    for (const q of partsOf(p)) wear(q, a);
  }
}







export const MAN_FADE = Object.freeze({ ...FADE, alpha: 0.45 });
export const createMan = (mesh) => ({ mesh, circles: [], h: 1.8, man: true, fade: MAN_FADE });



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
          const a = stepAlpha(alphas.get(p) ?? 1, p.mesh !== skip && hidesAny(eye, seen, p, p.fade), dt, p.fade);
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
