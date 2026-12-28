



import * as THREE from 'three';
import { airMaterial, flatMaterial } from './haze.js';
import { drawnAt, merge, sweep } from './parts.js';
import { frontOf, seen } from './skins.js';









export const WIDE = 2048;
const NEUTRAL = '#cbcbcb'; 
const GAP = 8;


export function packed(sizes) {
  
  const at = {};
  let [x, y, row] = [0, 0, 0];
  for (const [name, w, h] of [...sizes].sort((a, b) => b[2] - a[2] || b[1] - a[1])) {
    if (x + w > WIDE) [x, y, row] = [0, y + row + GAP, 0];
    at[name] = { x, y, w, h };
    x += w + GAP;
    row = Math.max(row, h);
  }
  return { at, high: Math.ceil((y + row) / 256) * 256 };
}


export function createBoard(folder, pictures, painted) {
  
  const bare = (name, n = 8, m = 24) => {
    const { make, inks, length = 8 } = pictures[name];
    if (make) return merge(make(...inks));
    return sweep(
      [
        [0, 0, 1, 1],
        [0, length, 1, 1],
      ],
      n,
      m,
    ).toNonIndexed();
  };
  const boxes = Object.fromEntries(Object.keys(pictures).map((name) => [name, frontOf(drawnAt(0, () => bare(name)))]));
  const { at, high } = packed(
    Object.entries(boxes).map(([name, { w, h }]) => {
      const k = pictures[name].long / Math.max(w, h);
      return [name, Math.round(w * k), Math.round(h * k)];
    }),
  );
  
  const worn = (name, geo) => {
    const { position, normal } = geo.attributes;
    const [box, spot] = [boxes[name], at[name]];
    const uv = new Float32Array(position.count * 2);
    const skin = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const [x, y] = seen([position.getX(i), position.getY(i), position.getZ(i)]);
      uv.set([(spot.x + ((x - box.x) / box.w) * spot.w) / WIDE, 1 - (spot.y + (1 - (y - box.y) / box.h) * spot.h) / high], i * 2);
      skin.set([1, Math.abs(seen([normal.getX(i), normal.getY(i), normal.getZ(i)])[2]), 1], i * 3);
    }
    return { uv, skin };
  };
  
  const known = new Map();
  
  const dress = (name, key, out, as) => {
    const id = `${name}|${key}|${out.attributes.position.count}`;
    const { uv, skin } = known.get(id) ?? worn(name, as());
    known.set(id, { uv, skin });
    out.setAttribute('uv', new THREE.BufferAttribute(uv.slice(), 2));
    out.setAttribute('aSkin', new THREE.BufferAttribute(skin.slice(), 3));
    return out;
  };

  
  let texture = null;
  
  const loads = [];
  
  const hung = () => {
    const cv = Object.assign(document.createElement('canvas'), { width: WIDE, height: high });
    const g =  (cv.getContext('2d'));
    g.fillStyle = NEUTRAL;
    g.fillRect(0, 0, WIDE, high);
    const made = new THREE.CanvasTexture(cv);
    made.anisotropy = 4;
    const all = painted.map((name) => {
      const { x, y, w, h } = at[name];
      return new THREE.ImageLoader().loadAsync(`assets/art/${folder}/${name}.webp`).then(
        (im) => g.drawImage(im, x, y, w, h),
        () => {}, 
      );
    });
    
    loads.push(
      Promise.all(all).then(() => {
        made.needsUpdate = true;
      }),
    );
    return made;
  };
  const picture = () => {
    if (texture) return texture;
    const empty = !painted.length || typeof document === 'undefined';
    texture = empty ? new THREE.DataTexture(new Uint8Array([203, 203, 203, 255]), 1, 1) : hung();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };
  
  const materials = new Map();
  const kept = ( key,  make) => {
    const m = materials.get(key) ?? make();
    materials.set(key, m);
    return m;
  };

  return {
    pictures,
    painted,
    folder,
    boxes,
    at,
    high,
    bare,
    
    put(name, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}, inks = pictures[name].inks) {
      const geo = merge( (pictures[name].make)(...inks));
      dress(name, '', geo, () => geo);
      const k = typeof s === 'number' ? [s, s, s] : s;
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
      return geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), turn, new THREE.Vector3(...k)));
    },
    



    bend(name, pts, n = 20, m = 8, { ink = pictures[name].inks[0], g = 0 } = {}) {
      const geo = sweep(pts, n, m).toNonIndexed();
      const { count } = geo.attributes.position;
      const c = new THREE.Color(ink);
      const col = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) col.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(count).fill(g), 1));
      return dress(name, `${n}|${m}`, geo, () => bare(name, n, m));
    },
    
    material: (o = {}) =>
      kept(`${o.sway ?? false}|${o.note ?? false}`, () =>
        airMaterial({ ...o, side: THREE.DoubleSide, skin: { texture: picture(), on: { value: 1 }, card: false } }),
      ),
    
    flat: () => kept('flat', () => flatMaterial(picture())),
    loaded: () => Promise.all(loads),
  };
}
