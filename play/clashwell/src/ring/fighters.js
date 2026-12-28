










import { figureFor } from './figures.js';
import { down, lit, shade } from './light.js';

const INK = '#1d1533';
const TAU = Math.PI * 2;


export const PARTS = Object.freeze(['x', 'air', 'lean', 'rot', 'sq', 'nod', 'low',
  'bex', 'bey', 'bhx', 'bhy', 'fex', 'fey', 'fhx', 'fhy', 'bkx', 'bky', 'bfx', 'bfy', 'fkx', 'fky', 'ffx', 'ffy']);

const GUARD = {
  x: 0, air: 0, lean: 0, rot: 0, sq: 1, nod: 0, low: 0,
  bex: 0.02, bey: -0.29, bhx: 0.17, bhy: -0.43, fex: 0.21, fey: -0.28, fhx: 0.31, fhy: -0.47,
  bkx: -0.17, bky: -0.13, bfx: -0.18, bfy: -0.04, fkx: 0.17, fky: -0.14, ffx: 0.14, ffy: -0.04,
};
const LUNGE = { bkx: -0.22, bky: -0.15, bfx: -0.33, bfy: -0.04, fkx: 0.22, fky: -0.17, ffx: 0.2, ffy: -0.04 };
const pose = (face, numbers = {}, more = {}) => Object.freeze({ face, ...GUARD, ...numbers, ...more });


export const POSES = Object.freeze({
  guard: pose('keen'),
  sweat: pose('worried', { lean: -0.07, low: 0.02, fhx: 0.27, fhy: -0.52, bhx: 0.13, bhy: -0.47 }),
  wobble: pose('worried', { lean: -0.13, low: 0.04, nod: -0.1, fhx: 0.26, fhy: -0.4, bhx: 0.1, bhy: -0.36 }),
  ready: pose('keen', { lean: -0.16, x: -0.04, low: 0.03, fex: 0.14, fey: -0.33, fhx: 0.1, fhy: -0.5, bhx: 0.22, bhy: -0.48 }),
  jab: pose('shout', { ...LUNGE, lean: 0.1, fex: 0.28, fey: -0.5, fhx: 0.46, fhy: -0.58, bhx: 0.12, bhy: -0.44 }, { hit: [0.5, -0.6] }),
  cross: pose('shout', { ...LUNGE, lean: 0.24, bex: 0.16, bey: -0.5, bhx: 0.47, bhy: -0.62, fex: 0.1, fey: -0.3, fhx: 0.07, fhy: -0.47 }, { hit: [0.54, -0.56] }),
  kick: pose('shout', { lean: -0.32, bkx: -0.06, bky: -0.13, bfx: -0.1, bfy: -0.04, fkx: 0.24, fky: -0.4, ffx: 0.48, ffy: -0.5, fex: 0.12, fey: -0.3, fhx: 0.14, fhy: -0.5, bhx: -0.16, bhy: -0.5, bex: -0.18, bey: -0.36 }, { hit: [0.5, -0.52] }),
  launcher: pose('shout', { air: 0.12, lean: 0.08, fex: 0.3, fey: -0.52, fhx: 0.34, fhy: -0.84, bex: -0.22, bey: -0.38, bhx: -0.24, bhy: -0.24, bkx: -0.18, bky: -0.16, bfx: -0.28, bfy: -0.1, fkx: 0.18, fky: -0.24, ffx: 0.08, ffy: -0.12 }, { hit: [0.36, -0.82] }),
  
  ringTheBell: pose('shout', { air: 0.24, lean: 0.02, rot: -0.12, fex: 0.26, fey: -0.62, fhx: 0.28, fhy: -0.98, bex: -0.2, bey: -0.4, bhx: -0.28, bhy: -0.28, bkx: -0.12, bky: -0.12, bfx: -0.2, bfy: -0.02, fkx: 0.18, fky: -0.28, ffx: 0.06, ffy: -0.16 }, { hit: [0.34, -0.86] }),
  fullSteam: pose('shout', { ...LUNGE, lean: 0.38, air: 0.03, fex: 0.24, fey: -0.46, fhx: 0.36, fhy: -0.66, bex: -0.16, bey: -0.42, bhx: -0.24, bhy: -0.32, bfx: -0.42, bfy: -0.08 }, { hit: [0.58, -0.52] }),
  lightsUp: pose('shout', { lean: -0.06, fex: 0.26, fey: -0.56, fhx: 0.34, fhy: -0.78, bex: -0.18, bey: -0.54, bhx: -0.26, bhy: -0.78 }, { hit: [0.44, -0.62] }),
  figureEight: pose('shout', { ...LUNGE, lean: 0.34, fex: 0.26, fey: -0.5, fhx: 0.46, fhy: -0.62, bex: 0.2, bey: -0.44, bhx: 0.44, bhy: -0.52, bfx: -0.42, bfy: -0.12 }, { hit: [0.56, -0.56] }),
  dandelion: pose('blow', { lean: 0.16, fex: 0.24, fey: -0.3, fhx: 0.29, fhy: -0.38, bex: -0.18, bey: -0.36, bhx: -0.2, bhy: -0.42 }, { hit: [0.5, -0.6] }),
  block: pose('shut', { lean: -0.08, low: 0.02, fex: 0.25, fey: -0.42, fhx: 0.24, fhy: -0.66, bex: 0.12, bey: -0.4, bhx: 0.17, bhy: -0.58 }),
  push: pose('shout', { ...LUNGE, lean: 0.16, fex: 0.26, fey: -0.42, fhx: 0.43, fhy: -0.52, bex: 0.12, bey: -0.36, bhx: 0.37, bhy: -0.42 }, { hit: [0.5, -0.5] }),
  hitHigh: pose('hurt', { x: -0.1, lean: -0.3, nod: -0.25, fex: 0.22, fey: -0.4, fhx: 0.3, fhy: -0.34, bex: -0.16, bey: -0.42, bhx: -0.24, bhy: -0.34 }),
  hitLow: pose('hurt', { x: -0.2, lean: -0.12, low: 0.03, nod: 0.12, fex: 0.24, fey: -0.38, fhx: 0.33, fhy: -0.5, bex: -0.02, bey: -0.32, bhx: 0.18, bhy: -0.5, ffx: 0.24 }),
  thrown: pose('hurt', { x: -0.2, air: 0.2, rot: -0.95, nod: -0.1, fex: 0.24, fey: -0.52, fhx: 0.36, fhy: -0.62, bex: 0.1, bey: -0.56, bhx: 0.2, bhy: -0.72, bkx: 0.0, bky: -0.12, bfx: 0.16, bfy: -0.04, fkx: 0.22, fky: -0.22, ffx: 0.34, ffy: -0.12 }),
  sit: pose('dizzy', { x: -0.12, low: 0.13, lean: -0.06, fex: 0.2, fey: -0.34, fhx: 0.25, fhy: -0.2, bex: -0.18, bey: -0.32, bhx: -0.25, bhy: -0.2, bkx: 0.06, bky: -0.27, bfx: 0.2, bfy: -0.17, fkx: 0.24, fky: -0.27, ffx: 0.4, ffy: -0.17 }),
  duck: pose('shut', { sq: 0.84, low: 0.02, fex: 0.28, fey: -0.62, fhx: 0.2, fhy: -0.88, bex: -0.24, bey: -0.62, bhx: -0.12, bhy: -0.9 }),
  win: pose('happy', { air: 0.02, lean: -0.05, fex: 0.28, fey: -0.62, fhx: 0.27, fhy: -0.95, bex: -0.2, bey: -0.42, bhx: -0.08, bhy: -0.5 }),
  lose: pose('sad', { x: -0.2, lean: 0.08, nod: 0.2, low: 0.03, fex: 0.24, fey: -0.34, fhx: 0.24, fhy: -0.2, bex: -0.18, bey: -0.32, bhx: -0.22, bhy: -0.2 }),
});

export const SPECIAL_POSE = Object.freeze({ rosie: 'ringTheBell', marlo: 'fullSteam', wick: 'lightsUp', juno: 'figureEight', pip: 'dandelion' });


export const hitOf = (name) => { const { hit, air } = POSES[name]; return hit && [hit[0], hit[1] - air]; };

export const numbersOf = (name) => Object.fromEntries(PARTS.map((k) => [k, POSES[name][k]]));

export function blend(now, name, share, extraX = 0) {
  const to = POSES[name];
  const out = {};
  for (const k of PARTS) out[k] = now[k] + (to[k] + (k === 'x' ? extraX : 0) - now[k]) * share;
  return out;
}

const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i += 1) { const a = (i / 10) * TAU - Math.PI / 2; const q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };


export const LOOKS = Object.freeze({
  rosie: {
    size: 1, wide: 1, plate: '#e8384f', skin: '#c98a5e', hair: '#5b2a1f', body: '#e8384f', belt: '#ffc928', sleeve: '#c98a5e', glove: '#ffc928', leg: '#fff3dc', shoe: '#7b2ff0',
    behind: (g, ball) => { ball(-0.19, -0.87, 0.1, '#5b2a1f'); ball(0.17, -0.92, 0.1, '#5b2a1f'); },
  },
  marlo: {
    size: 1, wide: 1.26, plate: '#1f7ae0', skin: '#f2c29b', hair: '#2c6e8f', body: '#1f7ae0', belt: '#ffffff', sleeve: '#ffffff', glove: '#ff7a2f', leg: '#23315f', shoe: '#2a2130',
    top: (g, box) => { box(-0.2, -0.93, 0.4, 0.12, 0.05, '#ffffff'); box(0.06, -0.85, 0.2, 0.045, 0.02, '#1f7ae0'); },
  },
  wick: {
    size: 0.94, wide: 0.94, plate: '#6a48c4', skin: '#8a5a3c', hair: '#24324f', body: '#5b3fa8', belt: '#ffc928', sleeve: '#5b3fa8', glove: '#ffb340', leg: '#2c2350', shoe: '#ffc928',
    behind: (g, ball, limb) => { limb([[-0.14, -0.86], [-0.26, -0.98], [-0.34, -0.86]], 0.13, '#5b3fa8'); ball(-0.02, -0.71, 0.27, '#5b3fa8', 0.255); },
  },
  juno: {
    size: 1.04, wide: 0.86, lean: 0.09, plate: '#0f8f86', skin: '#e9b48c', hair: '#f4f0ff', body: '#12a89d', belt: '#0b5f66', sleeve: '#12a89d', glove: '#ff5c8a', leg: '#26304f', shoe: '#ffffff',
    behind: (g, ball, limb, t) => { const w = Math.sin(t / 14) * 0.04; limb([[-0.04, -0.5], [-0.3, -0.6 + w], [-0.52, -0.46 - w]], 0.085, '#ff5c8a'); ball(-0.17, -0.8, 0.09, '#f4f0ff', 0.12); },
    neck: (g, box) => box(-0.15, -0.53, 0.32, 0.085, 0.04, '#ff5c8a'),
  },
  pip: {
    size: 0.86, wide: 0.92, plate: '#2f9e54', skin: '#f6d0a6', hair: '#dfeaa8', body: '#3fb765', belt: '#8a5a2b', sleeve: '#fff3c4', glove: '#ff8fb1', leg: '#8a5a2b', shoe: '#ffd34d',
    behind: (g, ball, limb, t) => {
      for (let i = 0; i < 13; i += 1) { const a = Math.PI * (0.92 + (i / 12) * 1.16) + Math.sin(t / 30) * 0.02; const far = i % 2 ? 0.31 : 0.36; limb([[0.0, -0.72], [Math.cos(a) * far, -0.72 + Math.sin(a) * far]], 0.014, '#dfeaa8'); star(g, Math.cos(a) * (far + 0.02), -0.72 + Math.sin(a) * (far + 0.02), 0.055); g.fillStyle = '#fffdf2'; g.lineWidth = 0.014; g.strokeStyle = INK; g.fill(); g.stroke(); }
    },
  },
});
export const lookOf = (id) => LOOKS[id] ?? LOOKS.rosie;

function drawFace(g, face, t) {
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.022;
  const eyes = [0.05, 0.18];
  const line = (...pts) => { g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
  for (const [i, e] of eyes.entries()) {
    const inward = i ? -1 : 1;
    if (face === 'hurt') line([e - 0.032 * inward, -0.69], [e + 0.028 * inward, -0.655], [e - 0.032 * inward, -0.62]);
    else if (face === 'shut' || face === 'happy') { g.beginPath(); g.arc(e, -0.645, 0.032, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (face === 'dizzy') { g.beginPath(); for (let q = 0; q < 14; q += 1) { const a = q * 0.75 + t / 12; g.lineTo(e + Math.cos(a) * q * 0.0032, -0.655 + Math.sin(a) * q * 0.0032); } g.stroke(); }
    else {
      g.beginPath(); g.ellipse(e, -0.655, 0.027, 0.046, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(e + 0.008, -0.673, 0.012, 0, TAU); g.fill(); g.fillStyle = INK;
      const slope = face === 'worried' || face === 'sad' ? -0.012 : 0.011;
      line([e - 0.036, -0.727 - slope * inward], [e + 0.036, -0.727 + slope * inward]);
    }
  }
  if (face === 'keen') { g.beginPath(); g.arc(0.12, -0.585, 0.03, 0.2, 2.9); g.stroke(); return; }
  if (face === 'sad' || face === 'worried') { g.beginPath(); g.arc(0.12, -0.545, 0.03, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
  if (face === 'shut') { line([0.09, -0.565], [0.15, -0.565]); return; }
  g.fillStyle = '#7a1230'; g.beginPath();
  if (face === 'happy') { g.arc(0.115, -0.59, 0.05, 0, Math.PI); g.closePath(); } else g.ellipse(0.12, -0.565, face === 'blow' ? 0.022 : 0.04, face === 'blow' ? 0.024 : 0.036, 0, 0, TAU);
  g.fill(); g.lineWidth = 0.012; g.stroke();
}


function intoHead(g, q, size) {
  g.translate(q.x, -q.air); g.scale(size, size); g.scale(1 / Math.sqrt(q.sq), q.sq); g.translate(0, q.low);
  g.translate(0, -0.35); g.rotate(q.rot); g.translate(0, 0.35);
  g.translate(0, -0.22); g.rotate(q.lean); g.translate(0, 0.22);
  g.translate(0, -0.47); g.rotate(q.nod); g.translate(0, 0.47);
}


function drawFeeling(g, b, t, still) {
  if (b.sweat) for (let i = 0; i < 2; i += 1) { const q = still ? 0.4 : ((t / 50 + i / 2) % 1); g.fillStyle = `rgba(150,220,255,${1 - q})`; g.beginPath(); g.ellipse(-0.2 - i * 0.04 - q * 0.06, -0.86 + q * 0.2, 0.022, 0.034, 0.3, 0, TAU); g.fill(); }
  if (b.face === 'dizzy') for (let i = 0; i < 3; i += 1) { const a = (still ? 0 : t / 22) + (i / 3) * TAU; g.fillStyle = '#ffd93b'; g.strokeStyle = INK; g.lineWidth = 0.014; star(g, Math.cos(a) * 0.27, -0.95 + Math.sin(a) * 0.05, 0.05); g.fill(); g.stroke(); }
}


function drawFigure(g, sheet, fig, size, { b, t, still, mirror, dir }) {
  const q = POSES[b.shown];
  g.translate(b.now.x - q.x, q.air - b.now.air);
  if (!still) {
    const give = Math.exp(-b.since / 5) * (q.hit ? 0.05 : (q.face === 'hurt' || q.face === 'shut' ? -0.1 : -0.03));
    const tall = 1 + give + (q.air > 0.05 ? 0 : Math.sin(t / 17 + dir) * 0.009);
    g.scale(1 / Math.sqrt(tall), tall);
  }
  g.drawImage(sheet, ...fig.from, ...fig.to);
  if (!mirror) { intoHead(g, q, size); drawFeeling(g, b, t, still); }
}






export function drawFighter(g, id, { x, y, H, dir, b, t = 0, still = false, mirror = false, sheet = null }) {
  const k = lookOf(id);
  const p = b.now;
  const breath = still ? 0 : Math.sin(t / 17 + dir) * 0.007;
  g.save();
  g.translate(x, y);
  if (!mirror) {
    g.fillStyle = 'rgba(12,4,32,.5)';
    g.beginPath(); g.ellipse(p.x * dir * H, 0, H * 0.27 * k.wide * Math.max(0.5, 1 - p.air), H * 0.04, 0, 0, TAU); g.fill();
  }
  g.scale(dir * H, H);
  const fig = figureFor(id, b.shown, sheet);
  if (fig) { drawFigure(g, sheet, fig, k.size, { b, t, still, mirror, dir }); g.restore(); return; }
  g.translate(p.x, -p.air);
  g.scale(k.size, k.size);
  g.scale(1 / Math.sqrt(p.sq), p.sq);
  g.translate(0, p.low);
  g.translate(0, -0.35); g.rotate(p.rot); g.translate(0, 0.35);
  g.lineJoin = 'round'; g.lineCap = 'round';
  
  const limb = (pts, w, colour) => {
    const line = (lw, c, up = 0) => {
      g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1] - up);
      if (pts.length > 2) g.quadraticCurveTo(pts[1][0], pts[1][1] - up, pts[2][0], pts[2][1] - up); else g.lineTo(pts[1][0], pts[1][1] - up);
      g.stroke();
    };
    line(w + 0.036, INK);
    if (w < 0.03) { line(w, colour); return; }
    line(w, shade(colour, 0.3)); line(w * 0.78, colour, w * 0.1); line(w * 0.2, lit(colour, 0.55), w * 0.26);
  };
  
  const ball = (a, d, r, c, ry = r, soft = false) => {
    g.lineWidth = 0.02; g.strokeStyle = INK;
    g.fillStyle = down(g, d - ry, d + ry, soft ? [[0, lit(c, 0.25)], [0.5, c], [1, shade(c, 0.22)]] : [[0, lit(c, 0.65)], [0.35, c], [0.82, shade(c, 0.34)], [1, lit(c, 0.12)]]);
    g.beginPath(); g.ellipse(a, d, r, ry, 0, 0, TAU); g.fill(); g.stroke();
  };
  const box = (a, d, w, h, r, c) => {
    g.lineWidth = 0.02; g.strokeStyle = INK; g.fillStyle = down(g, d, d + h, [[0, lit(c, 0.4)], [0.3, c], [1, shade(c, 0.32)]]);
    g.beginPath(); g.roundRect(a, d, w, h, r); g.fill(); g.stroke();
  };
  const shine = (a, d, r) => {
    g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.ellipse(a - r * 0.15, d - r * 0.48, r * 0.46, r * 0.2, -0.15, 0, TAU); g.fill();
    g.beginPath(); g.arc(a + r * 0.5, d - r * 0.2, r * 0.09, 0, TAU); g.fill();
  };
  
  const lean = p.lean + (k.lean ?? 0) * (1 - Math.min(1, Math.abs(p.rot)));
  const upper = (draw) => { g.save(); g.translate(0, -0.22); g.rotate(lean); g.translate(0, 0.22 + breath); draw(); g.restore(); };
  const shoulder = 0.1 * k.wide;

  if (!mirror) upper(() => { limb([[-shoulder, -0.42], [p.bex, p.bey], [p.bhx, p.bhy]], 0.09, k.sleeve); ball(p.bhx, p.bhy, 0.09, k.glove); shine(p.bhx, p.bhy, 0.09); });
  for (const [kx, ky, fx, fy, hip] of [[p.bkx, p.bky, p.bfx, p.bfy, -0.08], [p.fkx, p.fky, p.ffx, p.ffy, 0.08]]) {
    limb([[hip * k.wide, -0.22], [kx * k.wide, ky], [fx * k.wide, fy]], 0.11, k.leg);
    ball(fx * k.wide + 0.03, fy, 0.088, k.shoe, 0.052);
  }
  upper(() => {
    box(-0.15 * k.wide, -0.47, 0.3 * k.wide, 0.29, 0.1, k.body);
    g.fillStyle = down(g, -0.265, -0.223, [[0, lit(k.belt, 0.6)], [0.4, k.belt], [1, shade(k.belt, 0.35)]]); g.fillRect(-0.142 * k.wide, -0.265, 0.284 * k.wide, 0.042);
    if (mirror) return;
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.roundRect(-0.1 * k.wide, -0.445, 0.2 * k.wide, 0.03, 0.015); g.fill();
    g.save();
    g.translate(0, -0.47); g.rotate(p.nod); g.translate(0, 0.47 + breath * 0.6);
    k.behind?.(g, ball, limb, still ? 0 : t);
    ball(0.02, -0.68, 0.225, k.skin, 0.205, true);
    g.save(); g.beginPath(); g.ellipse(0.02, -0.68, 0.215, 0.195, 0, 0, TAU); g.clip();
    g.fillStyle = k.hair; g.beginPath(); g.ellipse(-0.06, -0.82, 0.27, 0.15, -0.2, 0, TAU); g.fill();
    g.fillStyle = lit(k.hair, 0.6); g.globalAlpha *= 0.75; g.beginPath(); g.ellipse(-0.03, -0.838, 0.115, 0.02, -0.12, 0, TAU); g.fill(); g.globalAlpha /= 0.75;
    g.fillStyle = 'rgba(255,120,120,.35)'; for (const e of [-0.02, 0.215]) { g.beginPath(); g.ellipse(e, -0.6, 0.032, 0.02, 0, 0, TAU); g.fill(); }
    g.restore();
    k.top?.(g, box);
    drawFace(g, b.face, still ? 0 : t);
    drawFeeling(g, b, t, still);
    g.restore();
    k.neck?.(g, box);
    limb([[shoulder, -0.42], [p.fex, p.fey], [p.fhx, p.fhy]], 0.095, k.sleeve); ball(p.fhx, p.fhy, 0.108, k.glove); shine(p.fhx, p.fhy, 0.108);
  });
  g.restore();
}
