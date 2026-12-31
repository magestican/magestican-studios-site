









const TAU = Math.PI * 2;

export const SCENE = {
  tall: {
    w: 1152, h: 2016, table: 770,
    lamps: [[73, 298, 33], [475, 298, 33], [1078, 287, 35]],
    panes: [[741, 267, 202, 161], [968, 267, 184, 161], [735, 441, 203, 52], [954, 441, 198, 52]],
    hide: [[1056, 231, 46, 26], [963, 390, 10, 104]],
    street: [974, 375, 15],
    homes: [[735, 457, 19, 28], [777, 457, 19, 28], [890, 458, 19, 28], [989, 455, 19, 28], [1031, 455, 19, 28], [1086, 372, 19, 29], [1129, 372, 18, 29]],
    glints: [[204, 298], [539, 298], [81, 392], [180, 396], [409, 392], [508, 392], [605, 392], [189, 505], [477, 495], [572, 495]],
    wall: [664, 230, 488, 540],
  },
  wide: {
    w: 2016, h: 1248, table: 489,
    lamps: [[155, 124, 31], [534, 124, 31], [913, 124, 31], [1479, 117, 33]],
    panes: [[1166, 56, 198, 148], [1382, 56, 193, 148], [1162, 217, 198, 48], [1373, 217, 197, 48]],
    hide: [[1457, 66, 48, 32], [1478, 50, 12, 18], [1383, 169, 9, 97]],
    street: [1392, 155, 15],
    homes: [[1162, 232, 19, 26], [1204, 232, 19, 26], [1313, 233, 19, 26], [1409, 230, 19, 26], [1450, 230, 19, 26], [1500, 153, 19, 27], [1541, 153, 19, 27]],
    glints: [[327, 86], [650, 86], [972, 86], [306, 170], [401, 170], [529, 170], [623, 170], [847, 170], [942, 170], [1036, 170]],
    wall: [1090, 24, 750, 465],
  },
};


export const shapeFor = (width, height) => (width * 5 <= height * 4 ? 'tall' : 'wide');


export function cover(boxW, boxH, w, h) {
  const s = Math.max(boxW / w, boxH / h);
  return { s, x: (boxW - w * s) / 2 };
}


export const DIP = { every: 5, by: 0.1, lamp: 1 };

export function lampLight(i, t) {
  const breath = 0.02 * Math.sin(t * 0.7 + i * 2.1);
  if (i !== DIP.lamp) return 1 + breath;
  const p = (t % DIP.every) / DIP.every;
  return 1 + breath - (p > 0.8 ? DIP.by * Math.sin(((p - 0.8) / 0.2) * Math.PI) : 0);
}

export const BUS = { first: 5, every: 27, takes: 6 };

export const BUS_HEARD = 2;

export function busComes(from, to) {
  const n = (t) => Math.floor((t - BUS.first + BUS_HEARD) / BUS.every);
  return n(to) > n(from);
}

export function busAt(t) {
  const p = (t - BUS.first) % BUS.every;
  return t >= BUS.first && p < BUS.takes ? p / BUS.takes : null;
}


export function homeLit(i, t) {
  const every = 31 + i * 7;
  const p = (t + i * 5) % every;
  const dark = 6 + i;
  if (p >= dark + 1) return 1;
  return p < dark ? Math.max(0, 1 - p) : p - dark;
}

export const OUT = { off: 0.12, dark: 1.6, back: 0.9 };

export function tapped(s) {
  if (s < 0 || s > OUT.off + OUT.dark + OUT.back) return 1;
  if (s < OUT.off) return 1 - s / OUT.off;
  return Math.max(0, (s - OUT.off - OUT.dark) / OUT.back);
}

export const SWING = { lasts: 6, turn: 1.7 };

export const swingAt = (s) => (s === null || s < 0 || s > SWING.lasts ? 0 : Math.exp(-s / 1.6) * Math.sin((s / SWING.turn) * TAU));

export const DROPS = 40;
export const DUST = 12;
export const FRAME_MS = 1000 / 30;


const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function rain() {
  const r = seeded(77);
  return Array.from({ length: DROPS }, (_, i) => ({
    pane: i % 4, x: 0.03 + r() * 0.94, y: r(), at: r() * 20, every: 6 + r() * 9, hang: 0.4 + r() * 0.35, r: 1.1 + r() * 1.3,
  }));
}


export const lampAt = (scene, x, y, reach) => scene.lamps.findIndex(([lx, ly, r]) => Math.hypot(x - lx, y - ly) <= Math.max(r * 1.5, reach));


function glow(g, x, y, r, rgb, a) {
  if (a <= 0.003 || r <= 0) return;
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, `rgba(${rgb},${a})`);
  f.addColorStop(0.4, `rgba(${rgb},${a * 0.42})`);
  f.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawWindow(g, scene, t, drops) {
  g.save();
  
  g.beginPath();
  for (const [x, y, w, h] of scene.panes) g.rect(x, y, w, h);
  g.clip();
  g.beginPath();
  g.rect(0, 0, scene.w, scene.h);
  for (const [x, y, w, h] of scene.hide) g.rect(x, y, w, h);
  const [lx, ly, lr] = scene.lamps.at(-1);
  g.moveTo(lx + lr + 1, ly);
  g.arc(lx, ly, lr + 1, 0, TAU);
  g.clip('evenodd');

  scene.homes.forEach(([x, y, w, h], i) => {
    const dark = 1 - homeLit(i, t);
    if (dark > 0) { g.fillStyle = `rgba(5,12,34,${dark * 0.96})`; g.fillRect(x - 1, y - 1, w + 2, h + 2); }
  });

  g.globalCompositeOperation = 'lighter';
  const left = scene.panes[0][0];
  const right = scene.panes[1][0] + scene.panes[1][2];
  const foot = scene.panes[2][1] + scene.panes[2][3];
  const [sx, sy, sr] = scene.street;
  glow(g, sx, sy, sr * 4.6, '190,205,255', 0.3 + 0.03 * Math.sin(t * 1.1));
  const bus = busAt(t);
  if (bus !== null) {
    const x = right + 120 - bus * (right - left + 330);
    glow(g, x, foot - 8, 118, '255,226,160', 0.75);
    glow(g, x + 34, foot - 14, 70, '255,240,205', 0.6);
    for (let k = 0; k < 3; k += 1) glow(g, x + 84 + k * 40, foot - 44, 34, '255,206,120', 0.34);
    glow(g, x + 196, foot - 12, 44, '255,60,40', 0.5);
  }

  
  g.lineCap = 'round';
  for (const d of drops) {
    const [px, py, pw, ph] = scene.panes[d.pane];
    const p = ((t + d.at) % d.every) / d.every;
    const run = p < d.hang ? 0 : ((p - d.hang) / (1 - d.hang)) ** 1.7;
    const y0 = py + d.y * ph * 0.5;
    const y = y0 + run * (py + ph - y0);
    const x = px + d.x * pw + Math.sin(y * 0.06 + d.at) * 2.2;
    const tail = Math.min(y - y0, 46);
    if (tail > 1) {
      const f = g.createLinearGradient(0, y - tail, 0, y);
      f.addColorStop(0, 'rgba(150,185,240,0)');
      f.addColorStop(1, 'rgba(150,182,232,.3)');
      g.strokeStyle = f;
      g.lineWidth = d.r * 1.1;
      g.beginPath(); g.moveTo(x, y - tail); g.lineTo(x, y); g.stroke();
    }
    g.fillStyle = 'rgba(160,188,232,.46)';
    g.beginPath(); g.ellipse(x, y, d.r * 0.8, d.r * 1.15, 0, 0, TAU); g.fill();
  }
  g.restore();

  if (bus !== null) { 
    const [x, y, w, h] = scene.wall;
    const at = x + bus * (w + 240) - 120;
    const f = g.createLinearGradient(at - 120, 0, at + 120, 0);
    f.addColorStop(0, 'rgba(255,214,140,0)');
    f.addColorStop(0.5, `rgba(255,214,140,${0.13 * Math.sin(bus * Math.PI)})`);
    f.addColorStop(1, 'rgba(255,214,140,0)');
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = f; g.fillRect(at - 120, y, 240, h);
    g.restore();
  }
}


const onTable = (s, u, v) => [s.w / 2 + u * s.w * (0.55 + 0.75 * v), s.table + (s.h - s.table) * v];

function drawTable(g, scene, t, { lamp, swing, bus }) {
  const wide = scene.w * 0.4;
  const deep = (scene.h - scene.table) * 0.36;
  const [px, py] = onTable(scene, swing * 0.42, 0.34);
  g.save();
  g.beginPath(); g.rect(0, scene.table, scene.w, scene.h - scene.table); g.clip();
  g.globalCompositeOperation = 'lighter';
  g.save(); 
  g.translate(px, py); g.scale(1, deep / wide);
  glow(g, 0, 0, wide, '255,186,92', (0.17 + 0.32 * Math.min(1, Math.abs(swing) * 2)) * lamp ** 3);
  g.restore();

  if (bus !== null) { 
    const u = 0.72 - 1.44 * bus;
    const a = 0.05 * Math.min(1, Math.sin(bus * Math.PI) * 2);
    for (const [c, r] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      for (const soft of [0, 0.006, 0.012, 0.018]) {
        const [u0, u1] = c < 0 ? [u - 0.17 - soft, u - 0.018 + soft] : [u + 0.018 - soft, u + 0.17 + soft];
        const [v0, v1] = r ? [0.34 - soft, 0.62 + soft] : [0.14 - soft, 0.31 + soft];
        g.fillStyle = `rgba(255,206,130,${a})`;
        g.beginPath();
        g.moveTo(...onTable(scene, u0 + 0.05, v0)); g.lineTo(...onTable(scene, u1 + 0.05, v0));
        g.lineTo(...onTable(scene, u1 - 0.03, v1)); g.lineTo(...onTable(scene, u0 - 0.03, v1));
        g.fill();
      }
    }
  }

  for (let i = 0; i < DUST; i += 1) { 
    const p = (t / (9 + i) + i * 0.37) % 1;
    const [x, y] = onTable(scene, Math.sin(i * 2.4 + t * 0.11) * 0.36, 0.1 + 0.5 * ((i * 0.618) % 1));
    g.fillStyle = `rgba(255,226,170,${0.5 * Math.sin(p * Math.PI) * lamp})`;
    g.beginPath(); g.arc(x, y - p * 90, 1.5 + (i % 3) * 0.6, 0, TAU); g.fill();
  }
  g.restore();
}


export function paint(g, scene, t, drops, { tap = null, truco = null } = {}) {
  const burns = (i) => lampLight(i, t) * (tap && tap[0] === i ? tapped(tap[1]) : 1);
  drawWindow(g, scene, t, drops);
  drawTable(g, scene, t, { lamp: burns(DIP.lamp), swing: swingAt(truco), bus: busAt(t) });

  scene.lamps.forEach(([x, y, r], i) => {
    const on = burns(i);
    if (on < 0.985) { 
      const less = Math.min(1, 1 - on);
      glow(g, x, y, r * 9, '12,5,2', less * 0.8);
      g.fillStyle = `rgba(46,24,10,${less * 0.86})`;
      g.beginPath(); g.arc(x, y, r + 0.5, 0, TAU); g.fill();
    }
    g.save();
    g.globalCompositeOperation = 'lighter';
    glow(g, x, y, r * 3.6, '255,196,96', Math.max(0, on - 0.72) * 0.75);
    g.restore();
  });

  g.save();
  g.globalCompositeOperation = 'lighter';
  const turn = t / 1.7;
  const [bx, by] = scene.glints[(Math.floor(turn) * 7) % scene.glints.length];
  const shine = Math.sin((turn % 1) * Math.PI);
  glow(g, bx, by, 13, '255,236,190', shine * 0.85);
  g.fillStyle = `rgba(255,246,222,${shine * 0.8})`;
  g.fillRect(bx - 0.9, by - 11, 1.8, 22);
  g.restore();

  const [mx, my, mr] = scene.lamps[1];
  
  const w = t % 19;
  const far = w < 13 ? Math.min(1, w, 13 - w) : 0;
  const a = t * 2.3 + Math.sin(t * 1.7) * 0.9;
  const x = mx + Math.cos(a) * (mr + 20 + 9 * Math.sin(t * 3.1)) * far;
  const y = my - (mr + 9) * (1 - far) + Math.sin(a * 1.3) * (mr + 12) * far;
  const flap = far > 0 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 17)) : 0.8;
  g.fillStyle = 'rgba(74,48,26,.92)';
  for (const side of [-1, 1]) { g.beginPath(); g.ellipse(x + side * 3.1 * flap, y, 3.6 * flap, 2.7, side * 0.5, 0, TAU); g.fill(); }
}





export function startRoom(box, { still = () => false, onBus = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'tr-room-life';
  box.append(canvas);
  const g = canvas.getContext('2d');
  if (!g) return { truco() {}, frames: () => 0 };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const drops = rain();
  let scene, at, t = 0, last = 0, tap = null, called = null, asked = 0, frames = 0;

  const draw = () => {
    frames += 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(at.k, 0, 0, at.k, at.x * at.d, 0);
    paint(g, scene, t, drops, { tap: tap && [tap[0], t - tap[1]], truco: called === null ? null : t - called });
  };
  const fit = () => {
    const [w, h] = [box.clientWidth, box.clientHeight];
    if (!w || !h) return;
    scene = SCENE[shapeFor(innerWidth, innerHeight)];
    const c = cover(w, h, scene.w, scene.h);
    const d = Math.min(globalThis.devicePixelRatio || 1, 2, Math.sqrt(3e6 / (w * h))); 
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    at = { ...c, d, k: c.s * d };
    draw();
  };
  const step = (now) => {
    asked = 0;
    if (calm.matches || document.hidden) return;
    asked = requestAnimationFrame(step);
    if (now - last < FRAME_MS - 3) return;
    if (!still()) {
      const before = t;
      t += Math.min(0.1, (now - last) / 1000);
      if (busComes(before, t)) onBus();
      draw();
    }
    last = now;
  };
  const go = () => { if (!asked && at) asked = requestAnimationFrame(step); };

  fit();
  
  new ResizeObserver(() => { fit(); go(); }).observe(box);
  calm.addEventListener?.('change', () => { fit(); go(); });
  document.addEventListener('visibilitychange', go);
  document.addEventListener('pointerdown', (e) => {
    if (!at || calm.matches || still() || e.target.closest?.('button, a, input, .tr-card')) return;
    const r = canvas.getBoundingClientRect();
    const i = lampAt(scene, (e.clientX - r.left - at.x) / at.s, (e.clientY - r.top) / at.s, 24 / at.s);
    if (i >= 0) tap = [i, t];
  });
  return { truco() { called = t; }, frames: () => frames };
}
