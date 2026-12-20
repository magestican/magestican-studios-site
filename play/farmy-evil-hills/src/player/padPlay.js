

















export const DEAD_ZONE = 0.2;

export const RUN_TRAVEL = 0.9;

export const TRIGGER_ON = 0.5;



export const SLASH_RELEASE_S = 0.12;

const B = Object.freeze({ A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7 });

function btn(p, i) {
  const b = p?.buttons?.[i];
  if (!b) return 0;
  return typeof b === 'object' ? (b.pressed ? Math.max(1, b.value || 0) : (b.value || 0)) : Number(b) || 0;
}


export function stick(x = 0, y = 0) {
  const m = Math.hypot(x, y);
  if (m < DEAD_ZONE) return { x: 0, y: 0, m: 0 };
  const k = Math.min(1, (m - DEAD_ZONE) / (1 - DEAD_ZONE)) / m;
  return { x: x * k, y: y * k, m: Math.min(1, (m - DEAD_ZONE) / (1 - DEAD_ZONE)) };
}


export function readPad(p) {
  if (!p) return null;
  const [lx = 0, ly = 0, rx = 0, ry = 0] = p.axes || [];
  const l = stick(lx, ly);
  const r = stick(rx, ry);
  return {
    
    fwd: -l.y,
    strafe: l.x,
    moving: l.m > 0,
    run: btn(p, B.B) >= TRIGGER_ON || l.m >= RUN_TRAVEL,
    fire: btn(p, B.RT) >= TRIGGER_ON || btn(p, B.RB) >= TRIGGER_ON,
    aimLow: btn(p, B.LT) >= TRIGGER_ON || btn(p, B.LB) >= TRIGGER_ON,
    use: btn(p, B.A) >= TRIGGER_ON,
    reload: btn(p, B.X) >= TRIGGER_ON,
    face: [B.A, B.B, B.X, B.Y].filter((i) => btn(p, i) >= TRIGGER_ON),
    
    dial: r.m > l.m ? { x: rx, y: ry } : { x: lx, y: ly },
    dialOn: Math.max(Math.hypot(lx, ly), Math.hypot(rx, ry)) >= DEAD_ZONE,
    any: l.m > 0 || r.m > 0 || [0, 1, 2, 3, 4, 5, 6, 7].some((i) => btn(p, i) >= TRIGGER_ON),
  };
}








export function stepPad(state, p, dt, { struggling = false, verb = 'mash' } = {}) {
  const now = readPad(p);
  const was = state?.held || null;
  const ev = {
    move: null, run: false, aimLow: false,
    fireDown: false, fireUp: false, useDown: false, useUp: false, reload: false,
    mash: 0, point: null, release: false, stroke: null, active: false,
  };
  let from = state?.from ?? null;
  let to = state?.to ?? null;
  if (!now) {
    
    if (was?.fire) ev.fireUp = true;
    if (was?.use) ev.useUp = true;
    return { state: { held: null, restT: 0, slashing: false }, ev };
  }
  ev.active = now.any;
  let restT = state?.restT ?? 0;
  let slashing = state?.slashing ?? false;
  if (struggling) {
    for (const i of now.face) if (!was?.face?.includes(i)) ev.mash += 1;
    if (now.dialOn) {
      
      if (verb !== 'cross') ev.point = now.dial;
      if (!from) from = now.dial;
      to = now.dial;
      slashing = true;
      restT = 0;
    } else if (slashing) {
      restT += Math.max(0, dt);
      if (restT >= SLASH_RELEASE_S) {
        ev.release = true;
        
        
        
        if (verb === 'cross' && from && to) {
          ev.stroke = to.y > from.y ? { from: to, to: from } : { from, to };
        }
        slashing = false; restT = 0; from = null; to = null;
      }
    }
    
    if (was?.fire) ev.fireUp = true;
    return { state: { held: { ...now, fire: false }, restT, slashing, from, to }, ev };
  }
  if (slashing) { ev.release = true; slashing = false; restT = 0; }
  if (now.moving) ev.move = { fwd: now.fwd, strafe: now.strafe };
  ev.run = now.run && now.moving;
  ev.aimLow = now.aimLow;
  if (now.fire && !was?.fire) ev.fireDown = true;
  if (!now.fire && was?.fire) ev.fireUp = true;
  if (now.use && !was?.use) ev.useDown = true;
  if (!now.use && was?.use) ev.useUp = true;
  if (now.reload && !was?.reload) ev.reload = true;
  return { state: { held: now, restT, slashing }, ev };
}
