

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

export const WIDE = 2600;           
export const WORLD = WIDE * 7;      


export const PLACES = [
  { id: 'bay', tint: [0.95, 1.08, 1.02], cold: 0, hills: 0.4 },
  { id: 'forest', tint: [0.72, 1.16, 0.80], cold: 0, hills: 0.75 },
  { id: 'coral', tint: [1.55, 0.92, 1.06], cold: 0, hills: 0.5 },
  { id: 'city', tint: [0.80, 1.02, 1.22], cold: 0, hills: 0.3 },
  { id: 'cave', tint: [1.05, 0.46, 0.88], cold: 0, hills: 1.5 },
  { id: 'ice', tint: [1.75, 1.36, 1.24], cold: 1, hills: 0.5 },
  { id: 'deep', tint: [0.42, 0.46, 0.72], cold: 0, hills: 0.35 },
];

const FLOORS = [[250, -820], [2250, -820], [2950, -1200], [4900, -1200], [5500, -930], [7450, -930], [8150, -1220], [10150, -1220], [10650, -1300], [12700, -1300], [13350, -1080], [15150, -1080], [16300, -1850], [17500, -1850], [18450, -820]];

export const around = (x) => ((x % WORLD) + WORLD) % WORLD;

export const nearWay = (home, x) => home + Math.round((x - home) / WORLD) * WORLD;
export const placeAt = (x) => Math.floor(around(x) / WIDE);


export function floorAt(x) {
  let u = around(x); if (u < FLOORS[0][0]) u += WORLD;
  for (let i = 0; i < FLOORS.length; i++) { const [a, ya] = FLOORS[i], [b, yb] = FLOORS[i + 1] || [FLOORS[0][0] + WORLD, FLOORS[0][1]]; if (u <= b) return mix(ya, yb, soft((u - a) / (b - a))); }
  return FLOORS[0][1];
}

export const floorUnder = (x, rx) => Math.max(floorAt(x - rx), floorAt(x), floorAt(x + rx));
export const sandAt = (x) => floorAt(x) + 42 + Math.sin(x * TAU * 18 / WORLD) * 20 + Math.sin(x * TAU * 36 / WORLD + 1) * 11;


export const HILLS = [{ depth: 0.34, seed: 2, up: 150, turns: 2 }, { depth: 0.58, seed: 17, up: 50, turns: 4 }, { depth: 0.82, seed: 31, up: -60, turns: 5 }];
export const hillAt = (x, { seed: s, up, turns }) => { const a = x * TAU * turns / WORLD, n = .5 + .25 * Math.sin(a * 2 + s * 1.7) + .25 * Math.sin(a * 3 + s * 2.9 + 1), m = .5 + .5 * Math.sin(a * 7 + s * 4.1) * Math.sin(a * 5 + s), r = .5 + .5 * Math.sin(a * 23 + s) * Math.sin(a * 17 + s * 2); return floorAt(x) + up + (n ** 1.7 * 380 + m * 70 + r * 14) * waterAt(x).hills; };


export function waterAt(x) {
  const u = around(x) / WIDE, i = Math.floor(u), f = u - i, near = f < .5 ? (i + 6) % 7 : (i + 1) % 7, t = f < .5 ? .5 * soft(1 - f / .2) : .5 * soft((f - .8) / .2), A = PLACES[i], B = PLACES[near];
  return { tint: A.tint.map((v, k) => mix(v, B.tint[k], t)), cold: mix(A.cold, B.cold, t), hills: mix(A.hills, B.hills, t) };
}


export const SLABS = [{ x: 6450, y: -540, a: 215, b: 60 }, { x: 7950, y: -640, a: 200, b: 58 }, { x: 11050, y: -480, a: 400, b: 150 }, { x: 12250, y: -480, a: 400, b: 150 }];
const bow = (u) => (1 - Math.min(1, Math.abs(u)) ** 4) ** .25;
export function roofAt(x) { for (const s of SLABS) { const u = (nearWay(s.x, x) - x) / s.a; if (Math.abs(u) < 1) return { lo: s.y - s.b * bow(u), hi: s.y + s.b * bow(u) }; } return null; }

export function rock(x, y, rx, ry, side = 0) {
  for (const s of SLABS) {
    const dx = x - nearWay(s.x, x), dy = y - s.y, a = s.a + rx, b = s.b + ry, u = Math.abs(dx) / a, v = Math.abs(dy) / b; if (u >= 1) continue;
    if (side) { const edge = s.y + side * b * bow(u); if ((edge - y) * side > 0) return { x: 0, y: edge - y, s }; continue; }
    if (v >= 1 || u ** 4 + v ** 4 >= 1) continue;
    const py = b * bow(u) - Math.abs(dy), px = a * bow(v) - Math.abs(dx); return px < py ? { x: dx < 0 ? -px : px, y: 0, s } : { x: 0, y: dy < 0 ? -py : py, s };
  }
  return null;
}

function between(a, b) { for (let i = 1; i <= 24; i++) { const t = i / 24, r = rock(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 12, 12); if (r) return r.s; } return null; }
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function detour(from, to, room) {
  const in_ = rock(to.x, to.y, room, room); if (in_) to = { x: to.x + in_.x, y: to.y + in_.y };      
  const s = between(from, to); if (!s) return null; const mid = nearWay(s.x, from.x), w = s.a + room + 30, h = s.b + room + 30;
  const c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => ({ x: mid + i * w, y: s.y + j * h })), rest = c.map((p) => (between(p, to) ? 1e9 : far(p, to)));
  for (let turn = 0; turn < 3; turn++) for (let i = 0; i < 4; i++) for (const j of [(i + 1) % 4, (i + 3) % 4]) rest[i] = Math.min(rest[i], rest[j] + far(c[i], c[j]));
  let best = null, least = 1e9; for (let i = 0; i < 4; i++) { const d = far(from, c[i]); if (d < 90 || between(from, c[i])) continue; if (d + rest[i] < least) { least = d + rest[i]; best = c[i]; } }
  return best;
}

export function clearX(x) { const free = (v) => SLABS.every((s) => Math.abs(nearWay(s.x, v) - v) > s.a + 500); for (let d = 0; d < WORLD / 2; d += 50) { if (free(x - d)) return x - d; if (free(x + d)) return x + d; } return x; }


export const RIDE = 600;
export const RIDES = [
  { x: 2600, y: [-420, -330, -470, -560, -640] }, { x: 5200, y: [-640, -760, -600, -420, -480] }, { x: 7800, y: [-460, -540, -800, -830, -880] },
  { x: 10400, y: [-560, -700, -880, -980, -1000] }, { x: 13000, y: [-960, -900, -600, -260, 30] }, { x: 15600, y: [-360, -420, -640, -960, -1240] }, { x: 18200, y: [-1200, -820, -480, -300, -360] },
];

export function riverAt(x) {
  for (const r of RIDES) {
    const d = x - nearWay(r.x, x); if (Math.abs(d) >= RIDE) continue;
    const at = (v) => { const p = clamp((v + RIDE) / RIDE * 2, 0, 4), i = Math.min(3, Math.floor(p)), t = p - i, g = (k) => r.y[clamp(k, 0, 4)], a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); };
    return { y: at(d), steep: (at(d + 10) - at(d - 10)) / 20, much: soft((RIDE - Math.abs(d)) / 140), ride: r };
  }
  return null;
}


const S = (x, note, y = null) => ({ x, note, y: y ?? Math.round(sandAt(x) + 34), hangs: false, place: placeAt(x) });
const under = (x, note, y) => ({ ...S(x, note, y), hangs: true });
export const STONES = [
  S(780, 1), S(1480, 3), S(2150, 5), S(3300, 2), S(4080, 4), S(4680, 6), S(5620, 3), S(6450, 5, -448), S(7180, 7), S(8350, 4), S(9150, 6), S(9980, 8),
  under(10980, 5, -668), S(11900, 7), under(12330, 9, -668), under(13900, 6, -330), S(14600, 8), under(14950, 10, -330), S(16420, 1), S(16950, 4, -1250), S(17480, 8),
];


export const GEMS = [[-25, 62, 11, -.34], [27, 74, 12, .28], [0, 108, 17, .03]];



export const WIDTH = 4096, ROWS = 3;
export function landMap() {
  const d = new Float32Array(WIDTH * 4 * ROWS);
  for (let i = 0; i < WIDTH; i++) {
    const x = i / WIDTH * WORLD, r = roofAt(x), w = waterAt(x), mid = SLABS.reduce((a, b) => Math.abs(nearWay(a.x, x) - x) < Math.abs(nearWay(b.x, x) - x) ? a : b).y;
    d.set([floorAt(x), r ? r.lo : mid + 60, r ? r.hi : mid - 60, w.hills], i * 4); d.set([...w.tint, w.cold], (WIDTH + i) * 4); d.set([...HILLS.map((h) => hillAt(x, h)), sandAt(x)], (WIDTH * 2 + i) * 4);
  }
  return d;
}
