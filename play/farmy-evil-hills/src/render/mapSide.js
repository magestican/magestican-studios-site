







import { projectPoint } from '../../../../web-engine/horror/dollyCamera.js';

export const MAP_SIDE = Object.freeze({
  after: 0.12,    
  home: 1.2,      
  left: 60, top0: 8,   
  pad: 10,        
  half: 0.3,      
  top: 1.9, low: 1.0,   
});


export function bodyOnGlass(place, him, w, h) {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  const dx = him.x - place.eye.x; const dz = him.z - place.eye.z; const m = Math.hypot(dx, dz) || 1;
  for (const s of [-1, 1]) for (const y of [MAP_SIDE.top, MAP_SIDE.low]) {
    const p = projectPoint(place, { x: him.x - (dz / m) * s * MAP_SIDE.half, y, z: him.z + (dx / m) * s * MAP_SIDE.half }, w / h);
    if (!(p.depth > 0.1)) return null;
    const px = ((p.x + 1) / 2) * w; const py = ((1 - p.y) / 2) * h;
    box.left = Math.min(box.left, px); box.right = Math.max(box.right, px);
    box.top = Math.min(box.top, py); box.bottom = Math.max(box.bottom, py);
  }
  return box;
}

export const createMapSide = () => ({ left: false, t: 0, spot: null });






export function stepMapSide(st, spot, body, dt) {
  if (!st.left && spot) st.spot = spot;
  const q = st.spot;
  const over = (r, pad) => body.right > r.left - pad && body.left < r.right + pad && body.bottom > r.top - pad && body.top < r.bottom + pad;
  const under = !!(q && body) && over(q, st.left ? MAP_SIDE.pad : 0)
    && !over({ left: MAP_SIDE.left, right: MAP_SIDE.left + q.right - q.left, top: MAP_SIDE.top0, bottom: MAP_SIDE.top0 + q.bottom - q.top }, st.left ? 0 : MAP_SIDE.pad);
  st.t = under === st.left ? 0 : st.t + Math.max(0, dt);
  if (st.t > (st.left ? MAP_SIDE.home : MAP_SIDE.after)) { st.left = !st.left; st.t = 0; }
  return st.left;
}
