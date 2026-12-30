



















import { projectPoint } from '../../../../web-engine/horror/dollyCamera.js';

export const MAP_SIDE = Object.freeze({
  
  
  after: 0.8,
  
  
  armed: 0.2,     
  
  
  stay: 2,
  home: 1.2,      
  left: 60, top0: 8,   
  up: 34,         
  low3: 8,        
  pad: 8,         
  edge: 0.35,     
  half: 0.3,      
  
  second: 6,      
  lying: Object.freeze({ low: 0, top: 0.5, half: 0.8 }),   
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


export const FIND_VIEW = Object.freeze({ far: 9.5, side: 2.5, low: 0.3, top: 2.1, half: 0.9 });






export const MAP_REST = 1.2;

export const mapRest = (left, armed, dt) => (armed ? MAP_REST : Math.max(0, left - Math.max(0, dt)));


export function mapOverFind(finds, him, place, spot, w, h) {
  if (!spot) return false;
  return finds.some((s) => {
    const sn = Math.sin(s.yaw); const cs = Math.cos(s.yaw); const dx = him.x - s.x; const dz = him.z - s.z;
    const out = dx * sn + dz * cs;
    if (out < 0 || out > FIND_VIEW.far || Math.abs(dx * cs - dz * sn) > FIND_VIEW.side) return false;
    const b = bodyOnGlass(place, s, w, h, FIND_VIEW);
    return !!b && b.right > spot.left && b.left < spot.right && b.bottom > spot.top && b.top < spot.bottom;
  });
}


export const createMapSide = () => ({ at: 0, left: false, third: false, t: 0, since: Infinity, spot: null, ghost: false, thin: false });












export function stepMapSide(st, spot, bodies, dt, up = false, low = null, armed = false) {
  if (!st.at && spot) st.spot = spot;
  const q = st.spot;
  const size = (p) => ({ ...p, right: p.left + q.right - q.left, bottom: p.top + q.bottom - q.top });
  const places = !q ? [] : [{ r: q, bodies },
    { r: size(up ? { left: q.left, top: MAP_SIDE.up } : { left: MAP_SIDE.left, top: MAP_SIDE.top0 }), bodies },
    ...(low ? [{ r: size({ left: low.left, top: low.top }), bodies: low.bodies }] : [])];
  const over = ({ r, bodies: who }, pad, high = pad) => who.some((b) => b && b.right > r.left - pad && b.left < r.right + pad
    && b.bottom > r.top - high && b.top < r.bottom + high);
  if (st.at >= places.length) st.at = 0;                                            
  const here = !!q && over(places[st.at], 0);                                       
  const to = places.findIndex((p, i) => i !== st.at && !over(p, MAP_SIDE.pad));     
  const go = to >= 0 && (here || to < st.at);
  st.t = go ? st.t + Math.max(0, dt) : 0; st.since += Math.max(0, dt);
  const moved = go && (st.at !== 2 || st.since > MAP_SIDE.stay) && st.t > (here ? (armed ? MAP_SIDE.armed : MAP_SIDE.after) : MAP_SIDE.home);
  if (moved) { st.at = to; st.t = 0; st.since = 0; }
  st.ghost = here && !moved;   
  
  
  st.thin = st.ghost && !over(places[st.at], -MAP_SIDE.edge * (q.right - q.left), 0);
  st.left = st.at === 1; st.third = st.at === 2;
  return st.left;
}
