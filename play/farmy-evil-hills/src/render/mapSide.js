











import { projectPoint } from '../../../../web-engine/horror/dollyCamera.js';

export const MAP_SIDE = Object.freeze({
  after: 0.12,    
  home: 1.2,      
  left: 60, top0: 8,   
  up: 34,         
  pad: 10,        
  half: 0.3,      
  top: 1.9, low: 1.0,   
});





export function bodyOnGlass(place, him, w, h, { low = MAP_SIDE.low, top = MAP_SIDE.top, half = MAP_SIDE.half } = {}) {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  const dx = him.x - place.eye.x; const dz = him.z - place.eye.z; const m = Math.hypot(dx, dz) || 1;
  for (const s of [-1, 1]) for (const y of [top, low]) {
    const p = projectPoint(place, { x: him.x - (dz / m) * s * half, y, z: him.z + (dx / m) * s * half }, w / h);
    if (!(p.depth > 0.1)) return null;
    const px = ((p.x + 1) / 2) * w; const py = ((1 - p.y) / 2) * h;
    box.left = Math.min(box.left, px); box.right = Math.max(box.right, px);
    box.top = Math.min(box.top, py); box.bottom = Math.max(box.bottom, py);
  }
  return box;
}

export const createMapSide = () => ({ left: false, t: 0, spot: null, ghost: false });











export function stepMapSide(st, spot, bodies, dt, up = false) {
  if (!st.left && spot) st.spot = spot;
  const q = st.spot;
  const over = (r, pad) => bodies.some((b) => b && b.right > r.left - pad && b.left < r.right + pad && b.bottom > r.top - pad && b.top < r.bottom + pad);
  const other = q && (up ? { left: q.left, top: MAP_SIDE.up } : { left: MAP_SIDE.left, top: MAP_SIDE.top0 });
  const away = q && { ...other, right: other.left + q.right - q.left, bottom: other.top + q.bottom - q.top };
  const here = !!q && over(st.left ? away : q, 0);                 
  const there = !!q && over(st.left ? q : away, MAP_SIDE.pad);     
  st.t = !there && (here || st.left) ? st.t + Math.max(0, dt) : 0;
  if (st.t > (here ? MAP_SIDE.after : MAP_SIDE.home)) { st.left = !st.left; st.t = 0; }
  st.ghost = here && there;
  return st.left;
}
