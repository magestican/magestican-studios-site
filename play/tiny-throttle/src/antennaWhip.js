








export const WHIP = Object.freeze({
  drag: 0.07,        
  maxDrag: 0.35,     
  accel: 0.05,       
  corner: 0.05,      
  land: 0.5,         
  omega: 2 * Math.PI * 2.6, 
  zeta: 0.18,        
  max: 0.6,          
  maxStep: 1 / 120,  
  maxRate: 8,        
});

export function createWhip() {
  return { back: 0, vBack: 0, side: 0, vSide: 0, prevH: null, prevHeading: null, prevY: null, prevVy: 0 };
}

const clamp = (v, a) => Math.max(-a, Math.min(a, v));





export function stepWhip(w, { y, h, heading }, dt, { reduced = false } = {}) {
  if (reduced || !(dt > 0)) {
    w.back = 0; w.vBack = 0; w.side = 0; w.vSide = 0;
    w.prevH = h; w.prevHeading = heading; w.prevY = y; w.prevVy = 0;
    return w;
  }
  let aLong = 0; let aLat = 0; let kick = 0;
  if (w.prevH !== null) {
    aLong = clamp((h - w.prevH) / dt, 30);
    let dh = heading - w.prevHeading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const rate = dh / dt;
    if (Math.abs(rate) <= WHIP.maxRate) aLat = h * rate;
    const vy = (y - w.prevY) / dt;
    
    if (w.prevVy < -0.5 && vy > w.prevVy + 0.5) kick = WHIP.land * Math.min(6, vy - w.prevVy);
    w.prevVy = clamp(vy, 10);
  }
  w.prevH = h; w.prevHeading = heading; w.prevY = y;
  const tBack = Math.min(WHIP.maxDrag, WHIP.drag * h) + WHIP.accel * aLong;
  const tSide = -WHIP.corner * aLat;
  w.vBack += kick;
  const k = WHIP.omega * WHIP.omega; const c = 2 * WHIP.zeta * WHIP.omega;
  for (let left = dt; left > 1e-9; left -= WHIP.maxStep) {
    const s = Math.min(WHIP.maxStep, left);
    w.vBack += (k * (tBack - w.back) - c * w.vBack) * s;
    w.vSide += (k * (tSide - w.side) - c * w.vSide) * s;
    w.back = clamp(w.back + w.vBack * s, WHIP.max);
    w.side = clamp(w.side + w.vSide * s, WHIP.max);
  }
  return w;
}
