


export const FLOOR = 740;
const TAU = Math.PI * 2, ring = (x, y, rx, ry = rx, a = 0, b = TAU, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + rx * Math.cos(t), y + ry * Math.sin(t)]; });

const band = (l, w, w1 = w) => { const up = [], down = []; l.forEach(([x, y], i) => { const [ax, ay] = l[Math.max(0, i - 1)], [bx, by] = l[Math.min(l.length - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, h = (w + (w1 - w) * i / (l.length - 1)) / 2, nx = -(by - ay) / d * h, ny = (bx - ax) / d * h; up.push([x + nx, y + ny]); down.unshift([x - nx, y - ny]); }); return [...up, ...down]; };
const shift = (l, x, y, m = 1) => l.map(([a, b]) => [x + a * m, y + b]);


const MASS = {
  
  tree: (p, c, x, y, n) => { const w = 150 + 34 * (n % 3), h = 250 + 60 * (n * 2 % 3); p(c.mass, shift([[-w - 90, 20], [-w - 20, -40], [-w + 6, -h], [w - 6, -h], [w + 20, -40], [w + 90, 20]], x, y)); p(c.edge, ring(x, y - h, w - 6, 17)); p(c.mass, ring(x, y - h, w * .62, 10)); p(c.edge, ring(x, y - h, w * .34, 6)); p(c.mass, shift([[w - 60, -h + 6], [w - 34, -h - 96], [w - 22, -h - 40], [w - 8, -h - 70], [w - 6, -h + 6]], x, y)); for (const o of [-.6, -.15, .4]) p(c.dark, band(shift([[w * o, -h + 40], [w * o * 1.1, -h / 2], [w * o * 1.4, -10]], x, y), 7, 14)); },
  
  web: (p, c, x, y, n, rise) => {
    const h = 520 + 70 * (n % 3) + rise, w = 74 + 12 * (n % 2), next = 470, h2 = 520 + 70 * ((n + 1) % 3) + rise; p(c.mass, shift([[-20, 10], [-14, -90], [-w, -230], [-w * .8, -330], [-13, -430], [-9, -h], [0, -h - 60], [9, -h], [13, -430], [w * .8, -330], [w, -230], [14, -90], [20, 10]], x, y)); for (let k = 0; k < 6; k++) p(c.edge, band(shift([[-w * .86, -214 - 22 * k], [0, -200 - 22 * k], [w * .86, -222 - 22 * k]], x, y), 4));
    for (const [a, b, sag, t] of [[h - 40, h2 - 40, 150, 6], [h - 130, h2 - 190, 90, 4], [330, 400, 120, 4]]) p(c.edge, band(Array.from({ length: 17 }, (_, i) => { const u = i / 16; return [x + next * u, y - a - (b - a) * u + sag * 4 * u * (1 - u)]; }), t));
  },
  
  cog: (p, c, x, y, n, rise) => {
    for (let up = y - 40 - 46 * (n % 2), z = 0; z <= rise; z += 520, up -= 520, x += (z / 520 % 2 ? 1 : -1) * 250) { const R = 215 + 50 * (n * 2 % 3), a0 = .2 * n, teeth = 22, l = []; for (let k = 0; k < teeth; k++) for (const [o, r] of [[0, R], [.32, R], [.42, R + 36], [.86, R + 36], [.98, R]]) { const t = a0 + TAU * (k + o) / teeth; l.push([x + r * Math.cos(t), up + r * Math.sin(t)]); } p(c.mass, l); p(c.edge, ring(x, up, R - 34)); p(c.hill, ring(x, up, R - 44)); for (let k = 0; k < 6; k++) { const t = a0 + TAU * k / 6; p(c.mass, band([[x, up], [x + (R - 30) * Math.cos(t), up + (R - 30) * Math.sin(t)]], 40, 26)); } p(c.mass, ring(x, up, 66)); p(c.edge, ring(x, up, 26)); p(c.dark, ring(x, up, 18)); }
  },
  
  moon: (p, c, x, y, n) => { const w = 150 + 26 * (n % 3), h = 190 + 66 * (n * 2 % 3); if (n % 2 === 0) { p('#22387a', ring(x + 170, y - 400, 182)); p('#8fa6de', ring(x + 170, y - 400, 150)); for (const [a, b, r] of [[-50, -40, 30], [40, 30, 44], [60, -70, 18], [-70, 50, 20]]) p('#7288c4', ring(x + 170 + a, y - 400 + b, r)); } p(c.mass, shift([[-w, 10], [-w, -h], [-w - 24, -h + 4], [-w * .2, -h - 150], [w * .2, -h - 150], [w + 24, -h + 4], [w, -h], [w, 10]], x, y)); p(c.mass, shift([[w * .4, -h - 90], [w * .4, -h - 210], [w * .4 + 38, -h - 210], [w * .4 + 38, -h - 60]], x, y)); p(c.edge, band(shift([[-w - 24, -h + 4], [-w * .2, -h - 150], [w * .2, -h - 150], [w + 24, -h + 4]], x, y), 5)); for (const o of [-.6, .1]) p(c.dark, shift([[0, 0], [44, 0], [44, 54], [0, 54]], x + w * o, y - h + 40)); },
  
  rib: (p, c, x, y, n) => { const h = 480 + 60 * (n % 2); for (const [m, o] of [[-1, 0], [1, 0], [-1, 128], [1, 128]]) { const q = o ? c.hill : c.mass, l = Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [x + o + m * 215 * Math.cos(t * 1.42) ** .72 - m * 6, y + 40 - (h + (o ? -50 : 0)) * Math.sin(t * Math.PI / 2)]; }); p(o ? c.edge : c.edge, band(shift(l, -3 * m, -3), o ? 26 : 50, 12)); p(q, band(l, o ? 24 : 46, 10)); } for (let k = -2; k < 5; k++) p(c.mass, ring(x + 52 * k, y - h + 34 + 6 * (k % 2), 30, 21)); },
  
  eye: (p, c, x, y, n) => {
    const w = 118 + 20 * (n % 3), h = 330 + 60 * (n * 2 % 3), a = .05 * ((n % 3) - 1), at = l => l.map(([u, v]) => [x + u - v * a, y + v]); p(c.dark, band([[x + w - 10, y - h * .72], [x + w + 128, y + 10]], 15)); p(c.dark, band([[x + w - 10, y - h * .34], [x + w + 128, y + 6]], 11)); p(c.edge, at([[-w - 7, 10], [-w - 7, -h - 6], [-w * .5, -h - 86], [0, -h - 40], [w * .5, -h - 86], [w + 7, -h - 6], [w + 7, 10]])); p(c.mass, at([[-w, 10], [-w, -h], [-w * .5, -h - 74], [0, -h - 30], [w * .5, -h - 74], [w, -h], [w, 10]]));
    for (const u of [-.62, .18]) for (const v of [.78, .46]) p(c.low, at([[w * u, -h * v], [w * u + 50, -h * v], [w * u + 50, -h * v - 62], [w * u, -h * v - 62]]));
  },
  
  flame: (p, c, x, y, n) => { for (const [o, w, h] of [[-150, 40, 470], [-30, 58, 580 - 60 * (n % 2)], [110, 36, 420 + 80 * (n % 2)]]) { p(c.mass, shift([[-w - 12, 10], [-w * .7, -h], [w * .7, -h], [w + 12, 10]], x + o, y)); p(c.edge, shift([[-w * .7 - 10, -h], [-w * .7 - 10, -h - 22], [w * .7 + 10, -h - 22], [w * .7 + 10, -h]], x + o, y)); p(c.dark, shift([[-w * .84, -h * .6], [-w * .84, -h * .6 - 12], [w * .84, -h * .6 - 12], [w * .84, -h * .6]], x + o, y)); } },
  
  wing: (p, c, x, y, n) => { for (const [o, w, h, a] of [[-120, 70, 270 + 50 * (n % 2), .1], [20, 84, 350 - 40 * (n % 2), -.09], [160, 62, 240 + 70 * (n % 2), .14]]) { const at = l => l.map(([u, v]) => [x + o + u - v * a, y + v]); p(c.mass, at([[-w, 10], [-w, -h], [w, -h], [w, 10]])); p(c.edge, at([[-w - 24, -h + 12], [w * .3, -h - 172], [w + 24, -h + 12]])); p(c.mass, at([[-w - 10, -h + 8], [w * .3, -h - 154], [w + 10, -h + 8]])); p(c.dark, at([[-20, -h + 80], [-20, -h + 26], [20, -h + 26], [20, -h + 80]])); } },
  
  sun: (p, c, x, y, n) => {
    for (const [o, h] of [[-170, 470 - 90 * (n % 2)], [170, 360 + 130 * (n % 2)]]) { p(c.mass, shift([[-40, 10], [-32, -h], [-6, -h - 26], [10, -h + 14], [32, -h - 8], [40, 10]], x + o, y)); for (const u of [-14, 8]) p(c.dark, band(shift([[u, -h + 40], [u * 1.2, 0]], x + o, y), 6)); p(c.edge, shift([[-54, 10], [-54, -26], [54, -26], [54, 10]], x + o, y)); }
    const m = n % 2 ? 1 : -1; p(c.mass, shift([[-96, 20], [-118, -120], [-104, -232], [-40, -300], [40, -296], [84, -240], [80, -196], [92, -178], [126, -104], [84, -92], [86, -66], [104, -56], [78, -40], [84, 20]], x, y, m)); p(c.edge, band(shift([[36, -192], [62, -202], [88, -186]], x, y, m), 9)); p(c.dark, shift([[40, -178], [62, -186], [82, -174], [62, -166]], x, y, m)); p(c.dark, band(shift([[30, -58], [84, -62]], x, y, m), 7)); p(c.edge, shift([[-112, -200], [-40, -306], [44, -302], [86, -238], [70, -236], [30, -280], [-34, -282], [-92, -196]], x, y, m));
  },
};

const LANDS = {
  tree: { sky: ['#06140f', '#123a2a'], low: '#4f9566', hill: '#1f5540', far: '#143a2d', mass: '#0a2119', edge: '#3f7a55', dark: '#061610', near: '#122c22', step: '#4b6b4a', every: 560 },
  web: { sky: ['#0d0820', '#2b1c52'], low: '#8a62b8', hill: '#432e72', far: '#2c1e50', mass: '#150d2c', edge: '#6b4f9c', dark: '#0d0820', near: '#231a40', step: '#5d4c80', every: 470 },
  cog: { sky: ['#140d05', '#3f2b0e'], low: '#b07f2c', hill: '#5e4216', far: '#3b2a11', mass: '#1c1408', edge: '#8c6526', dark: '#100b04', near: '#2e2212', step: '#77603a', every: 600 },
  moon: { sky: ['#03061a', '#0a1546'], low: '#2c4596', hill: '#14245c', far: '#0f1b48', mass: '#070d28', edge: '#3a529e', dark: '#030617', near: '#111b40', step: '#43538c', every: 520 },
  rib: { sky: ['#17060b', '#4a121c'], low: '#b8433e', hill: '#6a1f28', far: '#43151d', mass: '#1e090e', edge: '#96403c', dark: '#120508', near: '#32151a', step: '#7a4a46', every: 640 },
  eye: { sky: ['#11181c', '#33454e'], low: '#93b0b8', hill: '#4c646e', far: '#364952', mass: '#1c282e', edge: '#7e98a2', dark: '#10181c', near: '#26343b', step: '#65787f', every: 540 },
  flame: { sky: ['#0a0607', '#1f1012'], low: '#c85a1c', hill: '#4a2118', far: '#2a1614', mass: '#110a0b', edge: '#5a2f24', dark: '#070405', near: '#221618', step: '#6a5450', every: 480 },
  wing: { sky: ['#03181d', '#0d4a50'], low: '#d08c6a', hill: '#256a68', far: '#174a4c', mass: '#07262b', edge: '#357c7a', dark: '#041619', near: '#11383c', step: '#4c7c78', every: 520 },
  sun: { sky: ['#2a2010', '#6e5728'], low: '#d9b768', hill: '#8a7038', far: '#5c4a26', mass: '#33280f', edge: '#a88b4a', dark: '#1f180a', near: '#42361d', step: '#93804f', every: 620 },
};


export const land = door => {
  const c = LANDS[door], mass = MASS[door];
  
  const plate = (end, foot = () => FLOOR, more, { rise = 0, bare = false } = {}) => (g, r, p) => {
    const w = end + 640, sky = g.createLinearGradient(0, -260 - rise, 0, 600); sky.addColorStop(0, c.sky[0]); sky.addColorStop(.45, c.sky[1]); sky.addColorStop(1, c.low); r(sky, -320, -3200, w, 4800);
    const row = (col, base, a, b, k) => { const l = []; for (let x = -320; x <= end + 320; x += 20) l.push([x, base + foot(x) - FLOOR - a * Math.sin(x / b + k) - a * .4 * Math.sin(x / (b * .37) + k * 2)]); p(col, [...l, [end + 320, 1600], [-320, 1600]]); };
    row(c.hill, 500, 60, 700, 1); if (!bare) for (let x = -120, n = 0; x < end + 460; x += c.every, n++) mass(p, c, x, foot(x), n, rise); row(c.far, 660, 26, 480, 2.6); more?.(g, r, p, 'back');
    const l = []; for (let x = -320; x <= end + 320; x += 10) l.push([x, foot(x)]); p(c.step, [...l, [end + 320, 1600], [-320, 1600]]); p(c.near, [...l.map(([x, y]) => [x, y + 26]), [end + 320, 1600], [-320, 1600]]); p(c.dark, [...l.map(([x, y]) => [x, y + 150 + 16 * Math.sin(x / 90)]), [end + 320, 1600], [-320, 1600]]); more?.(g, r, p, 'front');
  };
  return { plate, NIGHT: c.dark, FAR: c.far, NEAR: c.near, STEP: c.step, MASS: c.mass, EDGE: c.edge, LOW: c.low, HILL: c.hill };
};
