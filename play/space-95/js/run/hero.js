

import * as THREE from 'three';
import { currentVariant } from '../render/joSheets.js';
import { v } from '../site/assetUrl.js';
import { FLOAT_AFTER } from './sounds.js';

const DIR = 'assets/art/heroes/';

const ARM_UP = 0.24;
const ARM_DOWN = 0.12;
const HURT = 0.4; 
const RISE = 11; 
const FALL = 14;

const OPENS = 0.14;
const GONE = 0.55;

const GRIP = [0.29, 0.71, 0.45];
const AIR = 1.2; 


export const openAt = (t, paperAt) => (t - paperAt - FLOAT_AFTER) / OPENS;


export const strideAt = (clock, t) => {
  const p = ((t - clock.phase) / clock.beat + 0.5) % 1;
  return p < 0 ? p + 1 : p;
};








export function poseOf(clock, sim, { stamp, hurtAt, running, paperAt }) {
  if (!running) return { clip: 'idle', at: (((sim.t % 3) + 3) % 3) / 3 };
  const at = strideAt(clock, sim.t);
  if (sim.t - hurtAt >= 0 && sim.t - hurtAt < HURT) return { clip: 'hurt', at };
  const near = stamp !== null && stamp - sim.t < ARM_UP && sim.t - stamp < ARM_DOWN;
  if (!sim.grounded) {
    if (near) return { clip: 'air_stamp', at: Math.min(0.999, Math.max(0, 0.5 + (sim.t - stamp) / clock.beat)) };
    const open = openAt(sim.t, paperAt);
    if (sim.floating && open >= 0) {
      return open < 1 ? { clip: 'open', at: open } : { clip: 'glide', at };
    }
    return sim.vy > 0 ? { clip: 'rise', at: Math.max(0, 0.999 - sim.vy / RISE) } : { clip: 'fall', at: Math.min(0.999, -sim.vy / FALL) };
  }
  return { clip: near ? 'stamp' : 'run', at };
}





export const swimTurn = (speed, vy) => Math.atan2(vy, speed) - Math.PI / 2;


let book = null;
const readBook = () => {
  book ??= fetch(v(`${DIR}heroes.json`)).then((r) => r.json());
  return book;
};

const sheets = new Map();

const sheet = (name, url = `${DIR}${name}.webp`) =>
  new Promise((done) => {
    const t = new THREE.TextureLoader().load(
      v(url),
      () => done(),
      undefined,
      () => done(),
    );
    t.colorSpace = THREE.SRGBColorSpace;
    sheets.set(name, t);
  });
const NOTE = 'float-note';

export const heroesLoaded = async () => {
  await Promise.all([readBook(), sheet(`jo-${currentVariant()}`), sheet('bolt'), sheet(NOTE, `assets/art/brand/${NOTE}.webp`)]);
};


export const loadJo = (who) => {
  if (!sheets.has(`jo-${who}`)) sheet(`jo-${who}`);
};

export const idleStrips = async () => {
  
  const images = {};
  const load = async ( who) => {
    images[who] = new Image();
    images[who].src = v(`${DIR}jo-${who}-idle.webp`);
    await images[who].decode();
  };
  const [b] = await Promise.all([readBook(), load('woman'), load('man')]);
  return [b, images];
};


export function createPuppet(who) {
  const geo = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, depthWrite: false });
  const mesh = new THREE.Mesh(geo, material);
  mesh.visible = false;
  mesh.renderOrder = 25; 
  
  let all = null;
  let shown = '';
  readBook().then(
    (b) => {
      all = b;
    },
    () => {},
  );
  return {
    mesh,
    material,
    
    hands(clip, at) {
      const f = shown && all[shown].holds?.[clip];
      return f ? f[Math.min(f.length - 1, Math.floor(at * f.length))] : null;
    },
    
    show(clip, at) {
      let name = who();
      if (!sheets.has(name)) sheet(name); 
      if (!sheets.get(name)?.image && shown) name = shown;
      const map = sheets.get(name);
      const frames = all?.[name].clips[clip];
      if (!frames || !map?.image) return;
      const [w, h] = all[name].size;
      const [x, y, fw, fh, ox, oy] = frames[Math.min(frames.length - 1, Math.floor(at * frames.length))];
      if (material.map !== map) {
        material.map = map;
        material.needsUpdate = true;
      }
      shown = name;
      const uv = geo.attributes.uv;
      const [u0, u1, v0, v1] = [x / w, (x + fw) / w, 1 - (y + fh) / h, 1 - y / h];
      uv.setXY(0, u0, v1);
      uv.setXY(1, u1, v1);
      uv.setXY(2, u0, v0);
      uv.setXY(3, u1, v0);
      uv.needsUpdate = true;
      const k = 1 / all[name].pxu;
      mesh.scale.set(fw * k, fh * k, 1);
      mesh.position.set(ox * k, oy * k, 0.05);
      mesh.visible = true;
    },
  };
}


export function createFloatNote() {
  const material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.02, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5 - (GRIP[0] + GRIP[1]) / 2, 0.5 - GRIP[2], 0), material);
  mesh.visible = false;
  mesh.renderOrder = 24; 
  let left = -9; 
  let held = false;
  return {
    mesh,
    material,
    



    update(t, dt, her) {
      const img =  (sheets.get(NOTE)?.image);
      if (!img) return;
      if (!material.map) {
        material.map =  (sheets.get(NOTE));
        material.needsUpdate = true;
      }
      if (her) {
        held = true;
        const [ax, ay, bx, by] = her.hands;
        const [dx, dy] = [(bx - ax) * her.sx, (by - ay) * her.sy];
        const wide = Math.hypot(dx, dy) / (GRIP[1] - GRIP[0]);
        const full = 0.12 + 0.88 * Math.min(1, her.open) ** 0.6 + (her.open >= 1 ? 0.05 * Math.sin(t * 19) : 0);
        mesh.position.set(her.x + ((ax + bx) / 2) * her.sx, her.y + ((ay + by) / 2) * her.sy, 0.12);
        mesh.rotation.z = Math.atan2(dy, dx);
        mesh.scale.set(wide, ((wide * img.height) / img.width) * AIR * full, 1);
        material.opacity = 1;
        mesh.visible = true;
        return;
      }
      if (held) left = t;
      held = false;
      const k = (t - left) / GONE;
      mesh.visible = k >= 0 && k < 1;
      if (!mesh.visible) return;
      mesh.position.x += dt * 2.5; 
      mesh.position.y += dt * (3.4 - 2 * k);
      mesh.rotation.z += dt * 3.2;
      mesh.scale.y *= Math.exp(-dt * 1.6);
      material.opacity = Math.min(1, 2 * (1 - k));
    },
    clear() {
      held = false;
      left = -9;
      mesh.visible = false;
    },
  };
}
