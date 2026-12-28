



import { nearWay, placeAt, sandAt } from './world.js';

export const KINDS = ['shell', 'bud', 'flower', 'jar', 'drawing', 'snow', 'spiral'];      
export const TOUCH = 130, HEARD = 300;      

const F = (x, y = null, more = {}) => ({ x, y: y ?? Math.round(sandAt(x) + 26), touch: TOUCH, heard: HEARD, place: placeAt(x), kind: KINDS[placeAt(x)], ...more });

const onRock = (x, of) => F(x, -480, { touch: 310, heard: 400, of });
export const FINDS = [
  F(320), F(990), F(1680), F(2380),
  F(3050, -1010), F(3620, -960), F(4380, -520), F(4900, -1000),
  F(5350), F(6130), F(6700), F(7420),
  F(8150), F(8900), F(9500), F(10200),
  onRock(10800, 'turtle'), onRock(11300, 'starfish'), onRock(12000, 'seahorse'), onRock(12500, 'fish'),
  F(13700, -700), F(13950, -900), F(14780, -560), F(15150, -800),
  F(16080, -1400), F(16520, -1090), F(17250, -1000), F(17700, -1480),
];


export const HOOP = 74, AGAIN = 7;      
export const ROWS = [
  { x: 1260, y: -330, dx: 125, dy: 0, bow: 90 }, { x: 4070, y: -330, dx: 120, dy: 0, bow: 100 }, { x: 6150, y: -300, dx: 140, dy: 0, bow: 110 }, { x: 9040, y: -850, dx: 125, dy: 0, bow: -120 },
  { x: 11650, y: -680, dx: 0, dy: 125, bow: 0 }, { x: 14180, y: -800, dx: 125, dy: 0, bow: -90 }, { x: 16250, y: -640, dx: 125, dy: -30, bow: 90 },
];
export const HOOPS = ROWS.flatMap((r, row) => Array.from({ length: 5 }, (_, n) => ({ row, n, place: row, x: r.x + r.dx * n, y: r.y + r.dy * n + r.bow * Math.sin(n / 4 * Math.PI), a: r.dx ? Math.atan2(r.dy + r.bow * Math.cos(n / 4 * Math.PI) * Math.PI / 4, r.dx) : Math.PI / 2 })));

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const homeOf = (f, x) => ({ x: nearWay(f.x, x), y: f.y });

export function nearestFind(found, d, within = Infinity) {
  let best = null, least = within; FINDS.forEach((f, i) => { if (found.has(i)) return; const at = homeOf(f, d.x), q = far(at, d); if (q < least) { least = q; best = { i, kind: f.kind, ...at }; } }); return best;
}

export function through(h, a, b) {
  const x = nearWay(h.x, b.x), c = Math.cos(h.a), s = Math.sin(h.a), on = (p) => [(p.x - x) * c + (p.y - h.y) * s, (p.y - h.y) * c - (p.x - x) * s], [u, v] = on(a), [w, z] = on(b);
  return u * w <= 0 && u !== w && Math.abs(v + (z - v) * u / (u - w)) < HOOP;
}
