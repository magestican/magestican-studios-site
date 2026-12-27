












import * as THREE from 'three';
import { hexRgb } from '../../../../web-engine/horror/prelightDeck.mjs';
import { hallMouthAt, insideLevel } from '../../../../web-engine/horror/level.js';
import { doorsInWall } from '../../../../web-engine/horror/doorWall.js';
import { cylGeo, heap } from './geo.js';
import { EXTRAS, disc, extrasFor, glow } from './deckExtras.js';
import { DARK, METAL, PAPER } from './roomKit.js';

const HALF = Math.PI / 2;

export const OUT = 0.22;

export const HANG = Object.freeze({ every: 6, other: 2.6, end: 2.9, gap: 0.35, tall: 1.05, lamp: 2.1, over: 2.6, overEvery: 7.5 });

const YELLOW = 0xc8991c; const CASE = 0x94701a; const WOOD = 0x8a6438; const RED = 0xa52a1c;


export const MARKS = Object.freeze({
  
  tagBoard: { w: 1.5, light: { colour: 0xdfeaff, intensity: 3.4, radius: 1.3, at: [0, 2.1, 0.5] }, make(s, a, n) {
    s.box(1.5, 0.95, 0.03, 0, 1.75, 0.02); a.box(1.4, 0.85, 0.02, 0, 1.75, 0.04, { hex: 0x3a4a3c });
    a.box(0.7, 0.09, 0.012, -0.28, 2.09, 0.055, { hex: PAPER });
    const COL = [0xe8b81c, 0xd8571c, 0xe8e0c8];
    for (let r = 0; r < 4; r += 1) for (let i = 0; i < 9; i += 1) {
      const x = -0.6 + i * 0.15; const y = 1.96 - r * 0.17;
      a.box(0.014, 0.014, 0.05, x, y, 0.07, { hex: METAL });
      if (r * 9 + i > 22 + (n * 5) % 11) continue;     
      
      a.live('hang', [x, y, 0.082], n - i * 0.45 - r * 0.2, () => a.box(0.085, 0.1, 0.014, x, y - 0.06, 0.082, { hex: COL[(r + (n % 3)) % 3], rz: ((i * 7 + r * 3 + n) % 5 - 2) * 0.07 }), 0.3);
    }
    s.box(0.8, 0.05, 0.12, 0, 2.3, 0.1);
    const tube = glow(new THREE.BoxGeometry(0.72, 0.03, 0.05), 0xeef4ff); tube.position.set(0, 2.265, 0.12);
    return [tube];
  } },
  
  fan: { w: 1.15, light: { colour: 0x9cc8ff, intensity: 3.6, radius: 1.4, at: [0, 1.75, 0.6] }, make(s, a, n) {
    for (const [x, y, w, h] of [[0, 2.27, 1.14, 0.1], [0, 1.23, 1.14, 0.1], [-0.52, 1.75, 0.1, 1.1], [0.52, 1.75, 0.1, 1.1]]) s.box(w, h, 0.11, x, y, 0.055);
    for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.34, 0.14, 0.05, cx * 0.38, 1.75 + cy * 0.38, 0.09, { rz: cx * cy * -HALF / 2 });
    const sky = glow(new THREE.PlaneGeometry(0.94, 0.94), 0x6fa8e8, 0.75); sky.position.set(0, 1.75, 0.012);
    a.put(disc(0.1, 0.07, 10), 0, 1.75, 0.065, { hex: DARK });
    a.live('fan', [0, 1.75, 0.075], n, () => {
      for (let i = 0; i < 5; i += 1) {
        const t = n * 0.7 + i * Math.PI * 0.4;
        a.box(0.34, 0.2, 0.012, Math.cos(t) * 0.25, 1.75 + Math.sin(t) * 0.25, 0.075, { rz: t, hex: 0x343a3a });
      }
    });
    for (let i = -2; i <= 2; i += 1) a.box(0.94, 0.014, 0.014, 0, 1.75 + i * 0.17, 0.112, { hex: DARK });
    return [sky];
  } },
  
  boarded: { w: 1.7, light: { colour: 0xff3c18, intensity: 3.2, radius: 1.3, at: [0, 1.5, 0.55] }, make(s, a, n) {
    a.box(1.15, 1.25, 0.012, 0.02, 1.45, 0.008, { hex: 0x0a0806 }); a.box(0.7, 0.4, 0.012, -0.25, 2.1, 0.008, { hex: 0x0a0806, rz: 0.3 });
    const TONE = [WOOD, 0x6e4e2c, 0x9c7748, 0x7c5a34];
    for (let i = 0; i < 6; i += 1) {
      const off = i === (n % 3) + 2; const rz = off ? -0.42 : ((i * 13 + n * 7) % 7 - 3) * 0.035;
      const y = 0.95 + i * 0.235 - (off ? 0.1 : 0); const len = 1.45 + ((i * 5 + n) % 4) * 0.08;
      const board = () => a.box(len, 0.17, 0.035, off ? 0.08 : 0, y, 0.045 + (i % 2) * 0.03, { rz, hex: TONE[(i + n) % 4] });
      
      if (off) a.live('creak', [0.08 - (len / 2 - 0.09) * Math.cos(rz), y - (len / 2 - 0.09) * Math.sin(rz), 0.045], n, board, 0.14); else board();
      for (const e of off ? [-1] : [-1, 1]) a.box(0.03, 0.03, 0.02, e * (len / 2 - 0.09) * Math.cos(rz), y + e * (len / 2 - 0.09) * Math.sin(rz), 0.1, { hex: METAL });
    }
    a.box(0.14, 1.5, 0.04, (n % 2 ? 1 : -1) * 0.3, 1.5, 0.12, { rz: 0.05, hex: TONE[n % 4] });
    const deep = glow(new THREE.PlaneGeometry(0.95, 1.0), 0x9a1c08, 0.8); deep.position.set(0.02, 1.45, 0.022);
    return [deep];
  } },
  
  porthole: { w: 1.05, light: { colour: 0xff5a1e, intensity: 3.4, radius: 1.5, at: [0, 1.6, 0.7] }, make(s, a, n) {
    for (let i = 0; i < 16; i += 1) { const t = i * Math.PI / 8; s.box(0.2, 0.1, 0.13, Math.cos(t) * 0.45, 1.72 + Math.sin(t) * 0.45, 0.065, { rz: t + HALF }); }
    for (let i = 0; i < 8; i += 1) { const t = i * Math.PI / 4 + 0.2; a.put(disc(0.022, 0.03, 6), Math.cos(t) * 0.45, 1.72 + Math.sin(t) * 0.45, 0.14, { hex: DARK }); }
    const out = [];
    
    const p = []; const R = 0.42; const ROWS = 16; const COLS = 8;
    for (let r = 0; r < ROWS; r += 1) for (let c = 0; c < COLS; c += 1) {
      const ya = R - (r * 2 * R) / ROWS; const yb = ya - (2 * R) / ROWS; const at = (y, k) => Math.sqrt(Math.max(0, R * R - y * y)) * ((2 * k) / COLS - 1);
      p.push(at(ya, c), ya, 0, at(yb, c), yb, 0, at(yb, c + 1), yb, 0, at(ya, c), ya, 0, at(yb, c + 1), yb, 0, at(ya, c + 1), ya, 0);
    }
    const sky = new THREE.BufferGeometry(); sky.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const pane = glow(sky, 0xc87a22, 0.9); pane.position.set(0, 1.72, 0.02); pane.userData.live = { kind: 'cloud', seed: n, amp: R }; out.push(pane);
    a.box(0.03, 0.84, 0.03, 0, 1.72, 0.05, { hex: DARK, rz: n % 2 ? HALF : 0 });
    return out;
  } },
  
  flyLamp: { w: 1.0, light: { colour: 0x8a5cff, intensity: 4.2, radius: 1.5, at: [0, 1.85, 0.6] }, make(s, a, n) {
    s.box(1.0, 0.07, 0.17, 0, 2.17, 0.085); s.box(1.0, 0.09, 0.17, 0, 1.6, 0.085);
    for (const x of [-1, 1]) s.box(0.06, 0.5, 0.17, x * 0.47, 1.88, 0.085);
    a.box(0.88, 0.5, 0.012, 0, 1.88, 0.01, { hex: 0x2a2440 });
    const tubes = [1.76, 1.99].map((y) => { const t = glow(new THREE.BoxGeometry(0.84, 0.045, 0.045), 0xb49cff); t.position.set(0, y, 0.07); return t; });
    for (let i = 0; i < 11; i += 1) a.box(0.01, 0.5, 0.01, -0.4 + i * 0.08, 1.88, 0.155, { hex: METAL });
    for (let i = 0; i < 14; i += 1) a.box(0.03, 0.018, 0.022, -0.4 + ((i * 37 + n * 11) % 80) / 100, 1.655 + (i % 3) * 0.008, 0.05 + (i % 4) * 0.03, { hex: 0x0c0a08 });
    a.box(0.02, 0.6, 0.02, 0.44, 2.45, 0.02, { hex: DARK });
    
    for (let i = 0; i < 7; i += 1) {
      const x = -0.36 + ((i * 29 + n * 7) % 72) / 100; const y = 1.68 + ((i * 17) % 30) / 100;
      a.live('fly', [x, y, 0.14], n + i * 1.9, () => a.box(0.016, 0.011, 0.014, x, y, 0.14, { hex: 0x0c0a08 }), 0.28);
    }
    return tubes;
  } },
  
  gauges: { w: 1.4, light: { colour: 0xff9448, intensity: 3.6, radius: 1.3, at: [0.1, 1.9, 0.5] }, make(s, a, n) {
    for (const x of [-0.58, 0.58]) { s.put(cylGeo(0.055, 0.055, 2.5, 8, 0.5), x, 1.25, 0.08); for (const y of [0.5, 1.35, 2.2]) s.put(cylGeo(0.085, 0.085, 0.05, 8, 0.5), x, y, 0.08); }
    const across = cylGeo(0.045, 0.045, 1.16, 8, 0.5); across.rotateZ(HALF); s.put(across, 0, 1.35, 0.08);
    for (let i = 0; i < 10; i += 1) { const t = i * Math.PI / 5; a.box(0.135, 0.035, 0.035, -0.1 + Math.cos(t) * 0.2, 1.35 + Math.sin(t) * 0.2, 0.18, { rz: t + HALF, hex: RED }); }
    for (const t of [0.4, 0.4 + Math.PI / 3, 0.4 + 2 * Math.PI / 3]) a.box(0.4, 0.025, 0.02, -0.1, 1.35, 0.175, { rz: t, hex: RED });
    const out = [];
    [-0.34, 0, 0.34].forEach((x, i) => {
      s.put(disc(0.155, 0.07), x, 1.95, 0.05); s.put(cylGeo(0.018, 0.018, 0.4, 6, 0.4), x, 1.6, 0.06);
      const face = glow(new THREE.CircleGeometry(0.13, 14), 0xffe0a8); face.position.set(x, 1.95, 0.1); out.push(face);
      for (let k = 0; k < 7; k += 1) { const t = -0.6 + k * 0.72; a.box(0.03, 0.009, 0.004, x + Math.cos(t) * 0.105, 1.95 + Math.sin(t) * 0.105, 0.108, { rz: t, hex: k < 2 ? RED : DARK }); }
      const t = -0.5 + ((n + i * 2) % 4) * 0.35; a.live('needle', [x, 1.95, 0.115], n * 1.3 + i * 2.1, () => a.box(0.12, 0.014, 0.006, x + Math.cos(t) * 0.05, 1.95 + Math.sin(t) * 0.05, 0.115, { rz: t, hex: DARK }), 0.45);
    });
    return out;
  } },
  
  tornWall: { w: 1.6, light: { colour: 0xbfe4ff, intensity: 2.6, radius: 1.3, at: [0, 1.5, 0.6] }, make(s, a, n) {
    a.box(1.1, 1.3, 0.012, 0, 1.55, 0.008, { hex: 0x0b0c0e });
    const inside = glow(new THREE.PlaneGeometry(0.1, 0.8), 0xcfeaff, 0.9); inside.position.set(0.36, 1.55, 0.03);
    for (const x of [-0.3, 0.02]) s.box(0.09, 1.3, 0.03, x, 1.55, 0.025);
    const LIPS = [[-0.62, 1.7, 0.3, 0.8, 0.6, 0], [-0.6, 1.08, 0.26, 0.36, 0.85, 0.1], [0.62, 1.35, 0.28, 0.7, -0.65, 0], [0.6, 1.98, 0.24, 0.42, -0.9, -0.1],
      [0.05, 0.86, 0.7, 0.16, 0, -0.8], [-0.1, 2.27, 0.6, 0.18, 0, 0.8]];
    for (const [x, y, w, h, ry, rx] of LIPS) s.box(w, h, 0.02, x, y, 0.09, { ry, rx });
    const C = [0x1c1c20, RED, 0x1c1c20, YELLOW, 0x2c3a4c];
    for (let i = 0; i < 5; i += 1) {
      const x = -0.4 + i * 0.17; const l = 0.45 + ((i * 7 + n * 3) % 5) * 0.12;
      a.box(0.028, 0.3, 0.028, x, 1.9, 0.09, { rx: -0.35, hex: C[i] });
      a.live('hang', [x + 0.01, 1.78, 0.14], n + i * 1.1, () => {
        a.box(0.028, l, 0.028, x + 0.01, 1.78 - l / 2, 0.14, { rz: ((i + n) % 3 - 1) * 0.09, hex: C[i] });
        a.box(0.02, 0.05, 0.02, x + 0.01, 1.76 - l, 0.14, { hex: 0xc8763a });
      }, 0.16);
    }
    return [inside];
  } },
  
  screens: { w: 1.35, light: { colour: 0x7fd4ff, intensity: 3, radius: 1.4, at: [0, 1.7, 0.7] }, make(s, a, n) {
    s.box(1.35, 1.12, 0.06, 0, 1.75, 0.03); s.box(1.35, 0.06, 0.18, 0, 1.17, 0.09);
    const out = [];
    for (let i = 0; i < 4; i += 1) {
      const x = i % 2 ? 0.33 : -0.33; const y = i > 1 ? 1.48 : 2.02; const kind = (i + n) % 4;
      a.box(0.6, 0.48, 0.1, x, y, 0.1, { hex: 0x1a1c20 });
      if (kind === 3) { a.box(0.5, 0.38, 0.006, x, y, 0.16, { hex: 0x050608 }); for (const t of [0.5, 1.9, 2.7]) a.box(0.36, 0.008, 0.004, x, y, 0.168, { rz: t, hex: 0x8a98a8 }); continue; }
      const face = glow(new THREE.PlaneGeometry(0.5, 0.38), 0x4aa4d8, kind === 2 ? 0.35 : 0.75); face.position.set(x, y, 0.16); out.push(face);
      const mark = (w, h, u, v, k = 1) => { const m = glow(new THREE.PlaneGeometry(w, h), 0xc8f0ff, k); m.position.set(x + u, y + v, 0.17); out.push(m); return m; };
      const roll = (m, amp) => { m.userData.live = { kind: 'roll', seed: n + i * 0.37, amp }; };
      if (kind === 2) roll(mark(0.5, 0.02, 0, 0), 0.13);
      else { for (let k = 0; k < 5; k += 1) mark(0.012, 0.16, -0.2 + k * 0.1, -0.03, 0.6); for (const v of [0.03, -0.07]) mark(0.44, 0.012, 0, v, 0.6); mark(0.1, 0.03, -0.18, 0.15);
        
        const bar = mark(0.5, 0.035, 0, 0, 0.8); bar.position.z += 0.002; roll(bar, 0.165);
        const red = glow(new THREE.PlaneGeometry(0.035, 0.035), 0xff3a22); red.position.set(x + 0.2, y + 0.15, 0.17); red.userData.live = { kind: 'blink', seed: i * 0.25, amp: 1 }; out.push(red); }
    }
    return out;
  } },
  
  airSets: { w: 1.6, light: { colour: 0xffe2a0, intensity: 2.8, radius: 1.4, at: [0, 1.6, 0.65] }, make(s, a, n) {
    const out = [];
    for (let i = 0; i < 3; i += 1) {
      const x = -0.5 + i * 0.5; const full = (i + n) % 4 === 0;
      for (const e of [-1, 1]) { a.box(0.03, 0.9, 0.11, x + e * 0.215, 1.6, 0.055, { hex: CASE }); a.box(0.46, 0.04, 0.11, x, 1.6 + e * 0.45, 0.055, { hex: CASE }); }
      const back = glow(new THREE.PlaneGeometry(0.4, 0.86), 0xf6f2dc, 0.6); back.position.set(x, 1.6, 0.012); out.push(back);
      if (full) {
        a.put(cylGeo(0.09, 0.09, 0.46, 9, 0.4), x, 1.45, 0.1, { hex: 0x2c4a66 }); a.put(cylGeo(0.035, 0.05, 0.08, 7, 0.4), x, 1.72, 0.1, { hex: METAL });
        a.put(disc(0.09, 0.05, 9), x + 0.02, 1.88, 0.09, { hex: DARK });
      } else {
        a.box(0.05, 0.03, 0.05, x, 1.9, 0.04, { hex: DARK }); a.live('hang', [x + 0.06, 1.89, 0.04], n + i, () => a.box(0.018, 0.3, 0.018, x + 0.06, 1.74, 0.04, { rz: 0.25, hex: DARK }), 0.25);
        a.live('door', [x - 0.215, 1.52, 0.1], n + i * 1.7, () => a.box(0.018, 0.86, 0.1, x - 0.215, 1.52, 0.15, { rz: (n + i) % 2 ? 0.1 : 0, hex: 0x7a5a12 }), 0.4);   
      }
    }
    a.box(1.42, 0.11, 0.02, 0, 2.16, 0.02, { hex: PAPER }); for (let k = 0; k < 9; k += 1) a.box(0.09, 0.05, 0.006, -0.55 + k * 0.137, 2.16, 0.033, { hex: RED });
    return out;
  } },
});


const ON_WALL = Object.freeze({ ...MARKS, ...EXTRAS });


export const CROSSINGS = Object.freeze({
  duct(s, a, W) {   
    s.box(W, 0.26, 0.42, 0, 2.79, 0); for (const x of [-1.05, 0, 1.05]) s.box(0.05, 0.31, 0.48, x, 2.775, 0);
    a.box(0.5, 0.012, 0.26, 0.5, 2.652, 0, { hex: DARK });
  },
  tray(s, a, W) {   
    for (const z of [-0.17, 0.17]) s.box(W, 0.07, 0.025, 0, 2.7, z);
    for (let i = 0; i < 8; i += 1) s.box(0.04, 0.02, 0.32, -W / 2 + 0.2 + i * 0.4, 2.68, 0);
    for (const [z, hex] of [[-0.1, 0x1c1c20], [-0.03, 0x5a1c16], [0.04, 0x1c1c20], [0.11, 0x2c3a4c]]) a.box(W, 0.05, 0.05, 0, 2.73, z, { hex });
    for (const x of [-0.75, 0.62]) for (const e of [-1, 1]) a.box(0.2, 0.026, 0.026, x + e * 0.09, 2.65, 0.05, { rz: e * 0.25, hex: 0x1c1c20 });
  },
  beam(s, a, W) {   
    s.box(W, 0.035, 0.24, 0, 2.93, 0); s.box(W, 0.035, 0.24, 0, 2.63, 0); s.box(W, 0.3, 0.035, 0, 2.78, 0);
    for (let i = 0; i < 9; i += 1) for (const z of [-0.021, 0.021]) a.box(0.13, 0.24, 0.006, -1.28 + i * 0.32, 2.78, z, { rz: -0.3, hex: i % 2 ? DARK : YELLOW });
  },
});


export const DECK_MARKS = Object.freeze({
  1: ['tagBoard', 'duct'], 2: ['fan', 'tray'], 3: ['boarded', 'beam'],
  5: ['porthole', 'tray'], 6: ['flyLamp', 'beam'], 7: ['gauges', 'duct'],
  9: ['tornWall', 'tray'], 10: ['screens', 'duct'], 11: ['airSets', 'beam'],
});


export const TURN = Object.freeze({ sign: 1.0, mark: 0.5 });

export function turnWall(a, b, half) {
  const al = Math.hypot(a.x1 - a.x0, a.z1 - a.z0); const bl = Math.hypot(b.x1 - b.x0, b.z1 - b.z0);
  const dx = (a.x1 - a.x0) / al; const dz = (a.z1 - a.z0) / al; const ex = (b.x1 - b.x0) / bl; const ez = (b.z1 - b.z0) / bl;
  const f = ex * dx + ez * dz; if (Math.abs(f) > 0.7) return null;
  const ox = ex - dx * f; const oz = ez - dz * f; const l = Math.hypot(ox, oz);
  return { x: a.x1 + dx * half, z: a.z1 + dz * half, yaw: Math.atan2(-dx, -dz), ox: ox / l, oz: oz / l };
}





export function marksFor(deck, dressing, level, keep = []) {
  const pair = DECK_MARKS[level]; if (!pair) return [];
  const [own, cross] = pair; const half = deck.width / 2; const out = [];
  
  
  const more = extrasFor(level); const given = [level, level + 2]; let sides = 0; let owns = 0; let bends = 0; let left = null;
  const atBend = (k) => (k ? more[given[1] % more.length] : own);
  deck.runs.forEach((run, ri) => {
    const len = Math.hypot(run.x1 - run.x0, run.z1 - run.z0); const dx = (run.x1 - run.x0) / len; const dz = (run.z1 - run.z0) / len;
    const along = (p) => (p.x - run.x0) * dx + (p.z - run.z0) * dz;
    const mine = (dressing?.props || []).filter((p) => p.run === ri);
    const last = { '-1': -99, 1: -99 };
    const fits = (u, side, name, close = false) => {
      const { w } = ON_WALL[name]; const room = w / 2 + HANG.gap;
      if (close ? u - last[side] < 1.05 : u - last[side] < HANG.every || u - last[-side] < HANG.other) return null;
      const nx = -dz * side; const nz = dx * side; const x = run.x0 + dx * u + nx * half; const z = run.z0 + dz * u + nz * half;
      if (doorsInWall(deck, run, nx, nz).some((o) => o.a < u + room && o.b > u - room)) return null;
      
      if ([-room, 0, room].some((e) => hallMouthAt(deck, x + dx * e, z + dz * e, 0.4))) return null;
      if (mine.some((p) => p.place === 'wall' && p.h > (close ? HANG.lamp : HANG.tall) && (p.x - run.x0) * nx + (p.z - run.z0) * nz > 0 && Math.abs(along(p) - u) < w / 2 + p.r + 0.1)) return null;
      if (keep.some((k) => !(close && k.top < HANG.lamp) && Math.hypot(k.x - x, k.z - z) < k.r + w / 2) || Math.hypot(deck.start.x - x, deck.start.z - z) < 3.4) return null;
      return { name, x, z, yaw: Math.atan2(-nx, -nz), u, side, run: ri, w };
    };
    
    const end = deck.runs[ri + 1] && turnWall(run, deck.runs[ri + 1], half); const k1 = bends % 3 ? 1 : 0; const shown = end ? atBend(k1) : null;
    for (let u = HANG.end; u <= len - HANG.end; u += 0.3) {
      for (const side of (ri + level) % 2 ? [1, -1] : [-1, 1]) {
        const turn = owns * 2 > sides ? [   
          more[given[0] % more.length], own] : [own, more[given[0] % more.length]];
        const name = [...turn, more[(given[0] + 1) % more.length]].find((q) => !(u > len - 10 && q === shown) && !(u < 6 && q === left)); const m = fits(u, side, name);
        if (m && insideLevel(deck, m.x + Math.sin(m.yaw) * 0.5, m.z + Math.cos(m.yaw) * 0.5, 0.2)) { last[side] = u; out.push(m); if (name !== own) given[0] = more.indexOf(name) + 1; else owns += 1; sides += 1; }
      }
    }
    
    if (end) {
      
      
      const inside = -dz * end.ox + dx * end.oz > 0 ? 1 : -1; let lamp = null;
      for (let u = len - half - 0.8; !lamp && u > len - half - 3.2; u -= 0.2) lamp = fits(u, inside, 'corner', true);
      if (lamp) out.push({ ...lamp, light: { ...MARKS[own].light, at: [0, 2.2, 0.6] } });
      const name = shown; left = shown; const { w } = ON_WALL[name];
      const x = end.x - end.ox * TURN.mark; const z = end.z - end.oz * TURN.mark; const nx = Math.sin(end.yaw); const nz = Math.cos(end.yaw);
      const stood = (dressing?.props || []).some((p) => {
        const out = (p.x - x) * nx + (p.z - z) * nz;
        return p.place !== 'ceiling' && p.h > HANG.tall && out > -0.2 && out < p.r + 0.4 && Math.abs((p.x - x) * end.ox + (p.z - z) * end.oz) < w / 2 + p.r;
      });
      if (!stood && !hallMouthAt(deck, x, z, 0.4) && !keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + w / 2)) out.push({ name, x, z, yaw: end.yaw, u: len, side: 0, run: ri, w, end: true });
      if (out[out.length - 1]?.end) { if (k1) given[1] += 1; bends += 1; }
    }
    
    const taken = [...(dressing?.lights.fixtures || []).filter((f) => f.run === ri), ...mine.filter((p) => p.place === 'ceiling')].map(along);
    let was = -99;
    for (let u = 2.4; u < len - 2; u += 0.2) {
      const x = run.x0 + dx * u; const z = run.z0 + dz * u;
      if (u - was < HANG.overEvery || taken.some((l) => Math.abs(l - u) < 0.75) || keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
      was = u; out.push({ name: cross, x, z, yaw: Math.atan2(dx, dz), u, run: ri, over: true });
    }
  });
  return out;
}


export const OVER_PANEL = 2.32;
export function clearSigns(signs, panels, wide = 1.5) {
  for (const s of signs) {
    const nx = Math.sin(s.rotation.y); const nz = Math.cos(s.rotation.y);
    if (panels.some((p) => {
      const dx = p.x - s.position.x; const dz = p.z - s.position.z;
      return Math.abs(dx * nx + dz * nz) < 0.4 && Math.abs(dx * nz - dz * nx) < wide / 2 + 0.36;
    })) s.position.y = OVER_PANEL;
  }
}


function oneGlass(list) {
  const pos = []; const col = []; const live = [];
  for (const m of list) {
    m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); const c = m.material.color;
    const from = pos.length / 3; if (m.userData.live) live.push({ ...m.userData.live, at: m.position.toArray(), from, to: from + q.attributes.position.count });
    pos.push(...q.attributes.position.array); for (let i = 0; i < q.attributes.position.count; i += 1) col.push(c.r, c.g, c.b);
    m.geometry.dispose(); m.material.dispose(); q.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const one = glow(g, 0xffffff); one.material.vertexColors = true; if (live.length) one.userData.live = live;
  return one;
}


export function hangMarks(list, kit, flat, parent) {
  const lights = [];
  list.forEach((m, n) => {
    const g = new THREE.Group(); g.position.set(m.x, 0, m.z); g.rotation.y = m.yaw; g.userData.mark = m.name;
    parent.add(g);
    const s = heap(kit.mat.steel); const a = heap(flat);
    const glass = m.over ? (CROSSINGS[m.name](s, a, 3.2), []) : ON_WALL[m.name].make(s, a, n, m.light?.colour);
    for (const h of [s, a]) { const q = h.mesh(); if (q.geometry.attributes.position.count) g.add(q); }
    const pane = glass.length ? oneGlass(glass) : null; if (pane) g.add(pane);
    const L = m.over ? null : m.light || ON_WALL[m.name].light; if (!L) return;
    const [x, y, z] = L.at; const sn = Math.sin(m.yaw); const c = Math.cos(m.yaw);
    lights.push({
      x: m.x + x * c + z * sn, y, z: m.z - x * sn + z * c, colour: hexRgb(L.colour), intensity: L.intensity, radius: L.radius, cutoff: 2.8,
      kind: 'prop', mark: m.name, glass: pane ? [pane.material] : [],
    });
  });
  return lights;
}
