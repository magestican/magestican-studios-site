




import { along, besideHole, gardenAt, gardenPlan, holeAt, inHole, MODULE, moundOf, openness, openPlaces } from '../sim/home.js';
import { leafHeight } from '../sim/colony.js';
import { FOOT as CLIMB_FROM, isScrap } from '../sim/ground.js';
import { bowAt, bowSlope, heightAt, rimAt, STALK, widthAt } from './leafBites.js';

export { moundOf };
export const FOV = 0.5;
export const TILT_MAX = 0.349; 
export const GLASS = MODULE.d / 2; 
const T = Math.tan(FOV / 2), ANT = 1.9, HEADROOM = MODULE.air + 0.9, FOOT = 1.8;

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };



export { gardenAt, gardenPlan, holeAt, inHole };
const heapK = (heap) => 1 - Math.exp(-heap / 9);
export const heapWidth = (heap) => 4.4 + 2.6 * heapK(heap);

export function groundAt(home, x, z) {
  let h = 0;
  for (const mouth of home.mouths) {
    const { heap = 2 } = mouth, d = Math.hypot(x - holeAt(mouth), z * 0.9), k = heapK(heap), wide = heapWidth(heap);
    if (d < wide) h = Math.max(h, (0.3 + 1.35 * k) * smooth((d - 1.95) / (1.1 + 0.8 * k)) * smooth((wide - d) / (2.4 + 1.2 * k)));
  }
  return h;
}


export function shaftArch(home, mouth, parts) { 
  const open = (x) => openness(x, -0.05, parts) < 0, from = mouth.hole.x;
  let a = from, b = from;
  while (a > from - 4 && open(a - 0.05)) a -= 0.05;
  while (b < from + 4 && open(b + 0.05)) b += 0.05;
  const mid = (a + b) / 2, half = (b - a) / 2, high = clamp(Math.min(...[-1, 0, 1].map((s) => groundAt(home, mid + s * half * 0.6, GLASS))) - 0.4, 0, 0.9);
  return (x) => (half > 0.2 ? high * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) : 0);
}


const LIP_AT = -0.3; 
export const shaftRoof = (home, arch, x, z, t, deep = 0.9) => (arch(x) ? (t === 0 ? arch(x) : t === 1 ? LIP_AT - 0.06 * (2 + Math.sin(x * 2.3 + z) + Math.sin(x * 4.9 + 1)) : clamp(groundAt(home, x, z) - deep, -0.3, arch(x))) : 0);
export const leafYaw = (leaf) => 0.45 * Math.sin(leaf.h);

const BROAD = 1.3; 

function onSlope(p, f, up, rise, big = 0) {
  const e = big || 0.25, sides = big && Math.max(...[-1, 1].map((s) => (rise(p[0] - f[2] * s * big, p[2] + f[0] * s * big) + rise(p[0], p[2])) / 2)), h = Math.max(sides, rise(p[0], p[2])), hx = (rise(p[0] + e, p[2]) - rise(p[0] - e, p[2])) / (2 * e), hz = (rise(p[0], p[2] + e) - rise(p[0], p[2] - e)) / (2 * e);
  const u = norm([up[0] - hx * up[1], up[1], -hz * (big ? 1 : 0.6)]); 
  return { p: [p[0], p[1] + h, p[2]], f: norm(add(f, u, -dot(f, u))), u };
}



const JAWS = 0.6; 

export const leanAt = (leaf, y) => (leaf.lean ?? 0) * smooth(y / 0.8);
const over = ([x, y], q) => [x * Math.cos(q) + y * Math.sin(q), y * Math.cos(q) - x * Math.sin(q)];
function onRim(a, leaf, tops) {
  const rim = tops?.[a.side > 0 ? 1 : 0], top = rim ? rim.top : leafHeight(leaf), y = clamp(a.k, 0, 1) * (top - JAWS * smooth((top - 1.2) / 1.5)), s = a.side;
  const wide = rim ? (h) => rimAt(rim, h) : (h) => widthAt(leaf.kind, h); 
  const w = wide(y), e = 0.35, lean = clamp((wide(Math.min(top, y + e)) - wide(Math.max(0, y - e))) / (2 * e), -1, 1);
  const l = Math.hypot(1, lean);
  const near = smooth((y - top + JAWS + 1) / 1), jx = Math.max(0, wide(top) - 0.2) - w, jy = Math.max(0.2, top - y), jl = Math.hypot(jx, jy); 
  let tx = (lean / l) * (1 - near) + (jx / jl) * near, ty = (1 / l) * (1 - near) + (jy / jl) * near; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
  const t = [s * tx, ty], n = [s * ty, -tx];
  const way = a.state === 'down' ? -1 : 1, yaw = leafYaw(leaf), c = Math.cos(yaw), z = Math.sin(yaw);
  let out = s * Math.max(w, 0.7 * (1 - 2 * y)), foot = y, free = 0; const face = s * (a.face ?? way); 
  const k = clamp(a.k, 0, 1), scrap = a.low ?? isScrap(leaf);
  if (scrap) { 
    const up = 0.12 + 0.5 * k;
    foot = 0.25 * k; out = s * (CLIMB_FROM.x + 0.15 * k); 
    t[0] = -s * Math.cos(up); t[1] = Math.sin(up);
  } else { 
    
    const on = smooth(y / 0.9); 
    t[0] = t[0] * on - s * 0.95 * (1 - on); t[1] = t[1] * on + 0.31 * (1 - on); const tn = Math.hypot(t[0], t[1]); t[0] /= tn; t[1] /= tn;
    const hx = Math.abs(out) - 0.9 * t[0] * s, hy = foot - 0.9 * t[1];
    free = smooth((hx - (hy > STALK ? wide(hy) : 0.3) - 0.1) / 0.4) * smooth((k * top - 0.7) / 0.6) * smooth((heightAt(leaf.kind, 0.96) - top) / 0.8); 
    out -= s * 0.7 * Math.max(0, Math.min(0.6, hx - (hy > STALK ? wide(hy) : 0.3) - 0.1)) * near * (1 - free) * smooth(top - 4); 
    const by = k * top, bx = Math.max(0.1, wide(by) - 0.1 * k), L = Math.hypot(bx, Math.max(0, by - STALK)), rx = bx / L, ry = Math.max(0, by - STALK) / L;
    foot += (by - 0.7 * ry - foot) * free; out += (s * (bx - 0.7 * rx) - out) * free;
    out = s * Math.max(s * out, 0.53 * near * smooth(top - 4)); 
    const x = t[0] + (s * rx - t[0]) * free, h = t[1] + (ry - t[1]) * free, l2 = Math.hypot(x, h) || 1;
    t[0] = x / l2; t[1] = h / l2;
  }
  n[0] = s * t[1]; n[1] = -s * t[0];
  
  const edge = scrap ? 0 : smooth(y / 0.6) * (1 - free), off = bowAt(out, foot) + face * (0.53 - 0.47 * edge - 0.48 * free) + (face > 0 ? 0.06 * free : 0); 
  const uz = face * (free + (1 - free) * Math.sin(0.6 * edge)), flat = Math.sqrt(1 - uz * uz); 
  
  const on = scrap ? 0 : edge + free, sx = bowSlope[0] * out * on, sy = bowSlope[1] * foot * on, q = leanAt(leaf, foot), turned = ([a, b, Z]) => { const [X, Y] = over([a, b], q); return [X * c + Z * z, Y, -X * z + Z * c]; }, [px, py] = over([out, foot], q);
  const f = norm([t[0] * way, t[1] * way, (t[0] * sx + t[1] * sy) * way]), side = [n[0], n[1], n[0] * sx + n[1] * sy], up = norm(add(side, f, -dot(side, f))), off3 = norm([-sx, -sy, 1]);
  return { p: [leaf.x + px * c + off * z, py, leaf.y - px * z + off * c], f: turned(f), u: turned(norm(up.map((v, i) => v * flat + off3[i] * uz))), edge };
}


export function pose(a, see) {
  if (a.leaf) { const l = see.leaf(a.leaf); if (l) { const at = onRim(a, l, see.tops?.(a.leaf)); if (see.home) at.p[1] += groundAt(see.home, l.x, l.y); return at; } } 
  if (a.zone === 'arena') { const [x, z] = besideHole(see.home, a.x, a.y, true); return onSlope([x, 0, z], [Math.cos(a.h), 0, Math.sin(a.h)], [0, 1, 0], (x, z) => groundAt(see.home, x, z), a.caste === 'major' ? BROAD : 0); }
  const walking = a.path && a.onPath, f = walking ? [a.tx ?? 1, a.ty ?? 0, 0] : [Math.cos(a.h), 0, Math.sin(a.h)], up = norm([a.nx, a.ny, 0]);
  const flat = smooth((up[1] - 0.75) / 0.2), room = flat && see.home.rooms.find((r) => see.fills[r.id] > 0 && Math.abs(r.x - a.x) < r.hw && Math.abs(r.y - a.y) < 0.8);
  if (!room) return { p: [a.x, a.y, a.z], f: norm(add(f, up, -dot(f, up))), u: up };
  return onSlope([a.x, a.y, a.z], f, up, (x, z) => gardenAt(room, x, z, see.fills[room.id]) * flat);
}



export function footing(a, see, { p, f, u }, out, size = 1) {
  const o = along(a.path, a.s, a.hint), face = o.tx * f[0] + o.ty * f[1], here = a.s + (p[0] - o.x) * o.tx + (p[1] - o.y) * o.ty; 
  return [1, -1].flatMap((way) => {
    const s = here + way * Math.sign(face) * out * size; if (s < 0 || s > a.path.len) return [0, 0]; 
    const q = along(a.path, s, a.hint), d = add(pose({ zone: 'nest', path: a.path, onPath: true, x: q.x, y: q.y, z: p[2], nx: q.nx, ny: q.ny, tx: q.tx, ty: q.ty }, see).p, p, -1);
    return [dot(d, f) / size - way * out, dot(d, u) / size].map((v) => v * face * face); 
  });
}



export const tankBox = (home) => ({ x0: home.x0 - 1.5, x1: home.x1 + 1.5, y0: home.bottom - FOOT, y1: MODULE.air + 1, z: GLASS + 1.5 });


export function steady(o, box) {
  const tilt = clamp(o.tilt, 0, TILT_MAX), out = [Math.sin(o.yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(o.yaw) * Math.cos(tilt)];
  let dist = o.dist;
  const p = add([o.x, o.y, o.z ?? 0], out, dist);
  if (p[0] > box.x0 && p[0] < box.x1 && p[1] > box.y0 && p[1] < box.y1 && Math.abs(p[2]) < box.z) { 
    const way = (v, d, lo, hi) => (d > 1e-9 ? (hi - v) / d : d < -1e-9 ? (lo - v) / d : Infinity);
    dist += Math.min(way(p[0], out[0], box.x0, box.x1), way(p[1], out[1], box.y0, box.y1), way(p[2], out[2], -box.z, box.z)) + 0.01;
  }
  const fwd = out.map((v) => -v), right = norm(cross(fwd, [0, 1, 0]));
  return { p: add([o.x, o.y, o.z ?? 0], out, dist), fwd, right, up: cross(right, fwd), dist };
}

const scaleAt = (lens, dist) => lens.h / (2 * dist * T); 
const freeW = (lens) => Math.max(80, lens.w - lens.inset.left - lens.inset.right), freeH = (lens) => Math.max(80, lens.h - lens.inset.top - lens.inset.bottom);

const fitDist = (lens, w, h) => Math.max((w * lens.h) / freeW(lens), (h * lens.h) / freeH(lens)) / (2 * T) + GLASS;

const lift = (lens, dist) => (lens.inset.bottom - lens.inset.top) / 2 / scaleAt(lens, dist);


export function aside(lens, shot, px = (lens.inset.left - lens.inset.right) / 2) {
  const k = px / scaleAt(lens, shot.dist);
  return { ...shot, x: shot.x - k * Math.cos(shot.yaw), z: (shot.z ?? 0) + k * Math.sin(shot.yaw) };
}


const within = (lo, hi, want, room, slack = 0) => (hi - lo <= room + slack ? (lo + hi) / 2 : clamp(want, lo + room / 2, hi - room / 2));


function restBase(home, lens) {
  const whole = fitDist(lens, home.x1 - home.x0 + 1, HEADROOM - home.bottom + FOOT), dist = Math.min(whole, (lens.h * ANT) / (17 * 2 * T));
  const w = freeW(lens) / scaleAt(lens, dist), h = freeH(lens) / scaleAt(lens, dist), tall = HEADROOM - home.bottom + FOOT;
  return { whole, dist, tall, x: within(home.x0, home.x1, 0, w, 2), y: tall <= h + 2 ? (HEADROOM + home.bottom - FOOT) / 2 : HEADROOM - h / 2 };
}

const BELOW = 2;
const lowest = (home, lens, dist) => { const foot = home.bottom - FOOT; return Math.max(home.bottom + 2, Math.min((HEADROOM + foot) / 2 - 1e-6, foot - BELOW + freeH(lens) / scaleAt(lens, dist) / 2)); }; 

export function restShot(home, lens, view) {
  const b = restBase(home, lens), dist = clamp(b.dist / view.zoom, 13, b.whole * 1.15);
  return aside(lens, { x: clamp(b.x + view.x, home.x0 + 2, home.x1 - 2), y: clamp(b.y + view.y, lowest(home, lens, dist), 6) - lift(lens, dist), z: 0, yaw: view.yaw, tilt: clamp(view.tilt, 0, TILT_MAX), dist });
}

export function tidyView(home, lens, v) {
  const b = restBase(home, lens), zoom = clamp(v.zoom, b.dist / (b.whole * 1.15), b.dist / 13);
  return { ...v, zoom, tilt: clamp(v.tilt, 0, TILT_MAX), x: clamp(v.x, home.x0 + 2 - b.x, home.x1 - 2 - b.x), y: clamp(v.y, lowest(home, lens, b.dist / zoom) - b.y, 6 - b.y) };
}

export function turnView(home, lens, v, dx, dy) {
  const b = restBase(home, lens), cm = 1 / scaleAt(lens, b.dist / v.zoom), closer = b.tall > freeH(lens) * cm * 1.05;
  return tidyView(home, lens, { ...v, yaw: v.yaw - (dx / Math.min(lens.w, 900)) * Math.PI, ...(closer ? { y: v.y + dy * cm } : { tilt: v.tilt + dy * 0.0016 }) });
}

export function moveView(home, lens, v, dx, dy) {
  const cm = 1 / scaleAt(lens, restBase(home, lens).dist / v.zoom);
  return tidyView(home, lens, { ...v, x: v.x - dx * cm * Math.cos(v.yaw), y: v.y + dy * cm });
}

export function viewOf(home, lens, v, x, y, zoom) {
  const b = restBase(home, lens);
  return tidyView(home, lens, { ...v, x: x - b.x, y: y - b.y, zoom });
}




export function sightView(home, lens, v, x, y, near = 1, z = 0, wide = 0) {
  const scale = Math.min(Math.max(45, freeH(lens) / 11) * near, wide ? freeW(lens) / wide : Infinity);
  return viewOf(home, lens, { ...v, tilt: TILT_MAX }, x, y - z * Math.tan(TILT_MAX), restBase(home, lens).dist / (lens.h / (2 * scale * T)));
}

export function wholeView(home, lens, v) {
  const b = restBase(home, lens);
  return viewOf(home, lens, v, (home.x0 + home.x1) / 2, (HEADROOM + home.bottom - FOOT) / 2, ((home.modules.length > 1 ? 0.96 : 1) * b.dist) / b.whole); 
}



export function freeTop(home, lens, row) {
  if (home.x1 - home.x0 > MODULE.w + 1) return row.down;
  const free = { ...lens, inset: { ...lens.inset, top: 20 } }, front = { x: 0, y: 0, zoom: 1, yaw: 0, tilt: 0.2 }, box = tankBox(home);
  const end = Math.max(...[wholeView(home, free, front), moduleView(home, free, front, 0, 0)].map((v) => project([box.x1, box.y1, GLASS], steady(restShot(home, free, v), box), free).x));
  return end > lens.w - row.wide ? row.down : 20;
}


const SKY = 5.6;

export function moduleView(home, lens, v, c, r) {
  const b = restBase(home, lens), top = r ? 1 - r * MODULE.h : lens.inset.over ? SKY : HEADROOM, low = -(r + 1) * MODULE.h - FOOT, zoom = ((lens.inset.over ? 1 : 0.95) * b.dist) / fitDist(lens, MODULE.w + 1, top - low), mid = (top + low) / 2;
  return viewOf(home, lens, v, within(home.x0 - 1.5, home.x1 + 1.5, c * MODULE.w, freeW(lens) / scaleAt(lens, b.dist / zoom - GLASS)), lens.inset.over && !r ? Math.min(mid, top - freeH(lens) / scaleAt(lens, b.dist / zoom) / 2) : mid, zoom);
}


export function isStrip(home, lens) {
  const front = { x: 0, y: 0, zoom: 1, yaw: 0, tilt: 0.2 };
  return lens.w < lens.h && moduleView(home, lens, front, 0, 0).zoom > 2.2 * wholeView(home, lens, front).zoom;
}

export function moduleAt(modules, { x, y, zone }) {
  const down = zone === 'nest' ? -y : 0, off = ([c, r]) => Math.hypot(Math.max(0, Math.abs(x - c * MODULE.w) - MODULE.w / 2), Math.max(0, r * MODULE.h - down, down - (r + 1) * MODULE.h));
  return modules.reduce((a, b) => (off(b) < off(a) ? b : a));
}


export function leafView(home, lens, v, x) {
  const b = restBase(home, lens), near = v.zoom > 1, zoom = Math.min(v.zoom, 1), room = freeW(lens) / scaleAt(lens, b.dist / zoom);
  const side = Math.max(0, room / 2 - 4), mid = near ? x : clamp(b.x + v.x, x - side, x + side);
  return tidyView(home, lens, { ...v, zoom, y: 0, x: within(home.x0, home.x1, mid, room, 2) - b.x });
}


export function joinedView(home, lens, v, c, r) {
  const b = restBase(home, lens), top = 4, low = -(r + 1) * MODULE.h - FOOT, zoom = r ? Math.min(1, b.dist / fitDist(lens, 1, top - low)) : 1;
  const room = freeW(lens) / scaleAt(lens, b.dist / zoom - GLASS - ((r ? top - low : 0) / 2) * Math.sin(v.tilt)), x = within(home.x0 - 0.5, home.x1 + 0.5, c * MODULE.w, room); 
  const to = viewOf(home, lens, v, x, (top + low) / 2, zoom);
  return r ? to : { ...v, zoom, x: to.x }; 
}

export const closeShot = (home, x, y, high, yaw = 0, tilt = 0.08) => ({ x, y, z: 0, yaw, tilt: clamp(tilt, 0, TILT_MAX), dist: high / (2 * T) });
const PLUS = 7.5; 


export function joinShot(home, lens, yaw = 0, slide = 0, from = 0) {
  const places = [...openPlaces(home.modules), ...home.modules], xs = places.map(([c]) => c * MODULE.w), low = Math.max(...places.map(([, r]) => r + 1)) * MODULE.h;
  const x0 = Math.min(...xs) - PLUS, x1 = Math.max(...xs) + PLUS, all = fitDist(lens, x1 - x0 + 1, low + MODULE.air), dist = Math.min(all, (lens.h * MODULE.w) / ((lens.w < lens.h ? 112 : 40) * 2 * T));
  const first = dist < all ? openPlaces(home.modules).map(([c]) => c * MODULE.w).reduce((a, b) => (Math.abs(b - from) < Math.abs(a - from) ? b : a)) : (x0 + x1) / 2;
  return aside(lens, { x: clamp(first + slide, x0, x1), y: (MODULE.air - low) / 2 - lift(lens, dist), z: 0, yaw, tilt: 0.06, dist });
}

export function throughGlass(yaw, most) { const pane = Math.round(yaw / Math.PI) * Math.PI; return pane + clamp(yaw - pane, -most, most); }


const TINY = 0.5; 
export function rideShot(at, size, where, yaw, lens) {
  const s = Math.max(TINY, size), through = throughGlass(yaw, 0.12), wall = Math.max(0, -Math.sign(Math.sin(through)) * at.u[0]);
  const most = where === 'tunnel' ? 0.12 * Math.max(0, 1 - 2 * wall) : where === 'arena' ? 0.6 : 0.45;
  return { x: at.p[0] + at.u[0] * 0.6 * s, y: at.p[1] + at.u[1] * 0.6 * s, z: at.p[2], yaw: throughGlass(yaw, most), tilt: where === 'tunnel' ? 0.03 : where === 'arena' ? 0.12 : 0.09, dist: ((lens.w > lens.h ? 8.5 : 11.5) * s) / (2 * T) };
}


export function overHeap(home, at, size, shot) {
  const [x, , z] = at.p, s = Math.max(TINY, size), y = at.p[1] + 0.6 * s, sx = Math.sin(shot.yaw), sz = Math.cos(shot.yaw);
  let tilt = shot.tilt;
  for (let d = 0.2; d < 14; d += 0.2) {
    const h = groundAt(home, x + sx * d, z + sz * d);
    if (Math.abs(z + sz * d) > GLASS) break;
    if (h > 0) tilt = Math.max(tilt, Math.atan2(h + 0.1 - y, d), d < 0.9 * s ? 0 : Math.atan2(h - at.p[1], d));
  }
  return { ...shot, tilt: Math.min(tilt, TILT_MAX), behind: tilt > TILT_MAX + 0.02 };
}

export function bothShot(shot, a, sizeA, b, sizeB, lens) {
  const mid = a.p.map((v, i) => (v + b.p[i]) / 2), big = Math.max(sizeA, sizeB);
  const wide = Math.abs((b.p[0] - a.p[0]) * Math.cos(shot.yaw) - (b.p[2] - a.p[2]) * Math.sin(shot.yaw)) + 1.5 * (sizeA + sizeB);
  return { ...shot, x: mid[0], y: mid[1] + 0.55 * big, z: mid[2], dist: Math.max(shot.dist, (wide * lens.h) / lens.w / (2 * T) + 1.5, (wide * 0.8) / (2 * T)) };
}

export const nearBig = (p, q) => clamp((5 - Math.hypot(p[0] - q[0], (p[1] - q[1]) * 2, (p[2] - q[2]) * 0.5)) / 1.6, 0, 1);




export function project(point, cam, lens) {
  const d = add(point, cam.p, -1), z = dot(d, cam.fwd), k = lens.h / (2 * T * z);
  return { x: lens.w / 2 + dot(d, cam.right) * k, y: lens.h / 2 - dot(d, cam.up) * k, z };
}
const ray = (px, py, cam, lens) => add(add(cam.fwd, cam.right, ((2 * px - lens.w) / lens.h) * T), cam.up, (1 - (2 * py) / lens.h) * T);

export function under(px, py, cam, lens) {
  const d = ray(px, py, cam, lens), t = Math.abs(d[2]) > 0.05 ? -cam.p[2] / d[2] : -1;
  if (t <= 0) return null;
  const p = add(cam.p, d, t);
  return { x: p[0], y: p[1], zone: p[1] < 0 ? 'nest' : 'arena' };
}


export function dropSpot(px, py, cam, lens, home) {
  const d = ray(px, py, cam, lens), x0 = home.x0 + 2.5, x1 = home.x1 - 2.5, z0 = -1.6, z1 = 2.2;
  const t = d[1] < -1e-6 ? -cam.p[1] / d[1] : -1, hit = t > 0 ? add(cam.p, d, t) : null;
  const on = hit && Math.abs(hit[2]) < GLASS, mid = cam.p[0] + cam.fwd[0] * cam.dist;
  const want = { x: on ? hit[0] : clamp(mid, x0, x1), y: on ? hit[2] : 0.3 };
  const n = norm(cross(cam.up, ray(px, lens.h / 2, cam, lens))), far = (x, z) => n[0] * (x - cam.p[0]) - n[1] * cam.p[1] + n[2] * (z - cam.p[2]); 
  let best = null, top = Infinity;
  const look = (x, y) => { x = clamp(x, x0, x1); y = clamp(y, z0, z1); const s = Math.abs(far(x, y)) * 1000 + Math.hypot(x - want.x, y - want.y); if (s < top) { top = s; best = { x, y }; } };
  for (let i = 0; i <= 20; i++) {
    const z = z0 + ((z1 - z0) * i) / 20, x = x0 + ((x1 - x0) * i) / 20;
    if (Math.abs(n[0]) > 1e-3) look(-far(0, z) / n[0], z);
    if (Math.abs(n[2]) > 1e-3) look(x, -far(x, 0) / n[2]);
  }
  if (on && Math.abs(n[0]) > 1e-3) look(-far(0, clamp(hit[2], z0, z1)) / n[0], hit[2]);
  return best;
}


export function pickNearest(points, x, y, reach) {
  let best = null, top = reach;
  for (const p of points) {
    const d = Math.hypot(p.x - x, p.y - y) - (p.bonus ?? 0);
    if (p.z > 0 && d < top) { top = d; best = p; }
  }
  return best;
}
