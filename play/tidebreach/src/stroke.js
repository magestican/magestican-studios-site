



import { CHASSIS, WEAPONS } from './sim/data.js';

export const KEYS = 3; 
const roleOf = (u) => (CHASSIS[u.chassis].flies ? 'air' : u.chassis === 'longbow' ? 'guns' : 'front');
const ROLES = ['front', 'guns', 'air'];





export function teams(squad) {
  const list = ROLES.map((role) => squad.filter((u) => roleOf(u) === role)).filter((l) => l.length);
  while (list.length < KEYS) {
    const most = Math.max(...list.map((l) => l.length)); const at = list.findIndex((l) => l.length === most); const l = list[at];
    if (!l || l.length < 2) break;
    const kind = l[0].chassis; const same = l.filter((u) => u.chassis === kind); const rest = l.filter((u) => u.chassis !== kind);
    if (rest.length) list.splice(at, 1, same, rest);
    else list.splice(at, 1, l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2)));
  }
  return list.map((l) => l.map((u) => u.id));
}





export function why(team) {
  const l = team.filter((u) => u.here && !u.back);
  if (!l.length) return '';
  return l.some((u) => u.hurt) ? 'hurt' : l.some((u) => u.able) ? 'able' : l.every((u) => u.out) ? 'out' : '';
}

const far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

function off(p, a, b) {
  const dx = b.x - a.x; const dz = b.z - a.z; const l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}
function plain(pts, tol) {
  if (pts.length < 3) return pts;
  let at = 0; let most = 0;
  for (let i = 1; i < pts.length - 1; i += 1) { const d = off(pts[i], pts[0], pts[pts.length - 1]); if (d > most) { most = d; at = i; } }
  return most <= tol ? [pts[0], pts[pts.length - 1]] : [...plain(pts.slice(0, at + 1), tol).slice(0, -1), ...plain(pts.slice(at), tol)];
}
export const POINTS = 9; 

export function wayOf(pts) {
  let tol = 3; let way = plain(pts, tol);
  while (way.length > POINTS + 1) { tol *= 1.5; way = plain(pts, tol); }
  return way.slice(1);
}

export function fromKey(pts) {
  let at = 1;
  for (let i = 2; i < pts.length; i += 1) { if (far(pts[i], pts[0]) < far(pts[at], pts[0])) at = i; else if (far(pts[i], pts[0]) > far(pts[at], pts[0]) + 15) break; }
  return [pts[0], ...pts.slice(at)];
}

export const long = (pts) => pts.reduce((s, p, i) => (i ? s + far(pts[i - 1], p) : 0), 0);

const WATCH = 130; 




export function edges(foes, box, { most = 3, size = 56 } = {}) {
  const cx = (box.l + box.r) / 2; const cy = (box.t + box.b) / 2; const marks = [];
  for (const f of foes.filter((u) => u.m <= WATCH && !(u.x >= box.l && u.x <= box.r && u.y >= box.t && u.y <= box.b)).sort((a, b) => a.m - b.m)) {
    const dx = f.x - cx; const dy = f.y - cy; const w = (box.r - box.l - size) / 2; const h = (box.b - box.t - size) / 2;
    const k = Math.min(dx ? w / Math.abs(dx) : Infinity, dy ? h / Math.abs(dy) : Infinity); const x = cx + dx * k; const y = cy + dy * k;
    const near = marks.find((q) => Math.hypot(q.x - x, q.y - y) < size * 1.5);
    if (near) near.n += 1; else marks.push({ x, y, turn: Math.atan2(dy, dx), n: 1, id: f.id, chassis: f.chassis, m: f.m });
  }
  return marks.slice(0, most);
}

const hit = (u, e) => { const w = WEAPONS[u.weapon]; return (w.dmg / w.every) * (w.vs[CHASSIS[e.chassis].cls] || 0); };




export function odds(team, foe) {
  const ours = team.reduce((s, u) => s + hit(u, foe), 0) / foe.maxHp;
  const theirs = team.length ? team.reduce((s, u) => s + hit(foe, u) / u.maxHp, 0) / team.length : 0;
  if (!ours) return -1;
  return ours > theirs * team.length * 1.6 ? 1 : theirs * team.length > ours * 1.6 ? -1 : 0;
}
