






import * as THREE from 'three';

const Z = -1.2; 


export const ROOMS = Object.freeze({
  1: { name: 'room-wreck-hold', x0: 21, x1: 41, y0: 36, y1: 42, file: null }, 
  5: { name: 'room-fur-hollow', x0: 91, x1: 117, y0: 22, y1: 28, file: null }, 
  11: { name: 'room-stand-hollow', x0: 272, x1: 290, y0: 30, y1: 34, file: null }, 
});


export function roomArt(level) {
  const r = ROOMS[level.id ?? 0];
  return r?.file && level.doors?.length ? r : null;
}


export function coverCrop(img, rect) {
  if (img > rect) {
    const rx = rect / img;
    return { repeat: [rx, 1], offset: [(1 - rx) / 2, 0] };
  }
  const ry = img / rect;
  return { repeat: [1, ry], offset: [0, (1 - ry) / 2] };
}


export function createRoomView(scene, level, track) {
  const r = roomArt(level);
  if (!r) return null;
  const w = r.x1 - r.x0;
  const h = r.y1 - r.y0;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  plane.position.set(r.x0 + w / 2, r.y0 + h / 2, Z);
  plane.visible = false; 
  scene.add(plane);
  const load = new THREE.TextureLoader().loadAsync( (r.file)).then((tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    const img =  (tex.image);
    const { repeat, offset } = coverCrop(img.width / img.height, w / h);
    tex.repeat.set(repeat[0], repeat[1]);
    tex.offset.set(offset[0], offset[1]);
    mat.map = tex;
    mat.needsUpdate = true;
    plane.visible = true;
  });
  track?.(load.catch(() => {}));
  return plane;
}
