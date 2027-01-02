



import { sec, FIELD_W, FIELD_H, BEACON_R, CHASSIS, PINNED } from './data.js';
import { alive, harm, dist, dryFor, rooted, unseen } from './battle.js';
import { inDeep } from './ground.js';

export const BEAST = {
  sees: 62000, 
  walk: 180, 
  leash: 34000, 
  stop: 20000, 
  shell: 15000, 
  every: sec(9), warn: sec(2.5), 
  reach: 30000, far: 60000, percent: 12, 
};

const near = (ax, ay, bx, by, r) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) <= r * r;
const within = (v, most) => Math.max(6000, Math.min(most - 6000, v));


export const bedOf = (k) => ({ hx: k.x, hy: k.y, fx: 0, fy: k.y > FIELD_H / 2 || (k.y === FIELD_H / 2 && k.side !== 1) ? -1000 : 1000, next: 0, grip: null });


const prey = (b, k, u) => u.side !== k.side && !CHASSIS[u.chassis].flies && CHASSIS[u.chassis].speed > 0 && !unseen(b, u);
function closest(k, list) {
  let best = null; let most = Infinity;
  for (const u of list) { const d = (u.x - k.x) * (u.x - k.x) + (u.y - k.y) * (u.y - k.y); if (d < most) { most = d; best = u; } }
  return best;
}


function stride(b, k, gx, gy, short) {
  const d = dist(k.x, k.y, gx, gy);
  const go = Math.min(BEAST.walk, d - short);
  if (go <= 0) return;
  let dx = Math.trunc(((gx - k.x) * go) / d); let dy = Math.trunc(((gy - k.y) * go) / d);
  for (const r of b.rocks) {
    const gap = r.r + 7000;
    if (r.r <= 4200 || !near(k.x + dx, k.y + dy, r.x, r.y, gap)) continue;
    const kx = r.x - k.x; const ky = r.y - k.y;
    if (kx * dx + ky * dy <= 0) continue; 
    const kd = dist(k.x, k.y, r.x, r.y) || 1; const s = dx * ky - dy * kx > 0 ? 1 : -1;
    dx = Math.trunc((s * ky * go) / kd); dy = Math.trunc((-s * kx * go) / kd);
    break;
  }
  const shut = (x, y) => inDeep(b.deep, x, y, 4000) || !near(x, y, k.hx, k.hy, BEAST.leash);
  if (shut(k.x + dx, k.y + dy)) { if (!shut(k.x + dx, k.y)) dy = 0; else if (!shut(k.x, k.y + dy)) dx = 0; else return; }
  if (!dx && !dy) return;
  const was = { x: k.x, y: k.y };
  k.x += dx; k.y += dy;
  
  for (const u of b.units) {
    if (!alive(u) || CHASSIS[u.chassis].flies || !CHASSIS[u.chassis].speed) continue;
    const rides = u.side === k.side && u.order !== 'back' && near(u.x, u.y, was.x, was.y, BEAST.shell);
    if (rides && !inDeep(b.deep, u.x + dx, u.y + dy, 2000)) { u.x += dx; u.y += dy; }
    if (u.order !== 'back' && (rides || u.order !== 'hold') && near(u.gx, u.gy, was.x, was.y, BEACON_R)) { u.gx += dx; u.gy += dy; }
  }
  for (const c of b.commanders) if (c.rally && near(c.rally.x, c.rally.y, was.x, was.y, BEACON_R)) c.rally = { x: c.rally.x + dx, y: c.rally.y + dy };
}

function face(k, x, y) {
  const d = dist(k.x, k.y, x, y); if (!d) return;
  k.fx = Math.trunc(((x - k.x) * 1000) / d); k.fy = Math.trunc(((y - k.y) * 1000) / d);
}


function hurl(b, k, u) {
  const d = dist(k.x, k.y, u.x, u.y);
  const ax = d ? Math.trunc(((u.x - k.x) * 1000) / d) : k.fx; const ay = d ? Math.trunc(((u.y - k.y) * 1000) / d) : k.fy;
  const from = { x: u.x, y: u.y };
  const to = dryFor(b, u, within(u.x + ax * (BEAST.far / 1000), FIELD_W), within(u.y + ay * (BEAST.far / 1000), FIELD_H));
  Object.assign(u, { x: to.x, y: to.y, wasX: to.x, wasY: to.y, way: null, path: null });
  b.events.push({ kind: 'throw', id: k.id, to: u.id, side: k.side, x: from.x, y: from.y, tx: to.x, ty: to.y });
  harm(b, u, BEAST.percent, 0);
  u.sup = Math.max(u.sup, PINNED + 90); 
}


function goesFor(b, k, foes) {
  const now = k.prey ? foes.find((u) => u.id === k.prey) : null;
  if (now && near(now.x, now.y, k.hx, k.hy, BEAST.sees + 8000) && b.tick < k.preyTo) return now;
  const u = closest(k, foes.filter((e) => near(e.x, e.y, k.hx, k.hy, BEAST.sees + (e === now ? 8000 : 0))));
  k.prey = u ? u.id : 0; k.preyTo = b.tick + sec(3); return u;
}

function tires(b, k) {
  const moved = k.x !== k.atX || k.y !== k.atY; k.atX = k.x; k.atY = k.y;
  if (moved) k.steps = (k.steps || 0) + 1;
  if (b.tick % 20) return;
  if (k.steps >= 5 && near(k.x, k.y, k.wasX, k.wasY, Math.trunc((BEAST.walk * k.steps) / 2))) k.rest = b.tick + sec(3);
  k.steps = 0; k.wasX = k.x; k.wasY = k.y;
}


export function runBeasts(b, field) {
  for (const k of b.beacons) {
    if (k.seen === false) continue; 
    if (k.side < 0) { k.next = 0; k.grip = null; continue; }
    if (!k.next) k.next = b.tick + BEAST.every;
    const foes = field.filter((u) => alive(u) && prey(b, k, u));
    const foe = goesFor(b, k, foes);
    if (!b.mission && !(k.rest > b.tick)) { if (foe) stride(b, k, foe.x, foe.y, BEAST.stop); else stride(b, k, k.hx, k.hy, 0); } 
    if (!b.mission) tires(b, k);
    if (foe) face(k, foe.x, foe.y); else if (!near(k.x, k.y, k.hx, k.hy, 900)) face(k, k.hx, k.hy);
    if (k.grip) {
      if (b.tick < k.grip.at) continue;
      const u = b.units[k.grip.id - 1]; k.grip = null; k.next = b.tick + BEAST.every;
      if (alive(u) && !rooted(b, u) && near(u.x, u.y, k.x, k.y, BEAST.reach)) hurl(b, k, u);
    } else if (b.tick >= k.next) {
      const u = closest(k, foes.filter((e) => !rooted(b, e) && near(e.x, e.y, k.x, k.y, BEACON_R)));
      if (u) { k.grip = { id: u.id, at: b.tick + BEAST.warn }; b.events.push({ kind: 'grip', id: k.id, to: u.id, side: k.side, x: u.x, y: u.y }); }
    }
  }
}
