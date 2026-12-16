





export const SHAPES = Object.freeze([
  function star(x, y, r) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k]);
    }
    return [pts];
  },
  function sun(x, y, r) {
    const ur = r / 2.1, ring = [];
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.25) ring.push([x + Math.cos(a) * ur, y + Math.sin(a) * ur]);
    const rays = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      rays.push([[x + Math.cos(a) * ur * 1.5, y + Math.sin(a) * ur * 1.5], [x + Math.cos(a) * r, y + Math.sin(a) * r]]);
    }
    return [ring, ...rays];
  },
  function spiral(x, y, r) {
    const pts = [], k = r / (Math.PI * 5);
    for (let a = 0; a < Math.PI * 5; a += 0.2) pts.push([x + Math.cos(a) * a * k, y + Math.sin(a) * a * k]);
    return [pts];
  },
  function worm(x, y, r) {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push([x - r + (i / 24) * 2 * r, y + Math.sin(i / 2.2) * r * 0.3]);
    return [pts];
  },
]);


export function gapToRect(x, y, r, b) {
  const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
  return Math.hypot(dx, dy) - r;
}


export function seedDoodles(w, h, blocked = []) {
  const s = Math.min(w, h);
  
  
  const margin = s * 0.042;
  const out = [];
  for (let n = 0; n < SHAPES.length; n++) {
    let best = null;
    for (const r of [s * 0.085, s * 0.065, s * 0.05]) {
      best = null;
      for (let gy = 0; gy <= 24; gy++) {
        for (let gx = 0; gx <= 24; gx++) {
          const x = (gx / 24) * w, y = (gy / 24) * h;
          let room = Math.min(x - r, y - r, w - x - r, h - y - r) - margin;
          for (const b of blocked) room = Math.min(room, gapToRect(x, y, r, b) - margin);
          for (const p of out) room = Math.min(room, Math.hypot(p.x - x, p.y - y) - p.r - r - margin * 2);
          if (!best || room > best.room) best = { x, y, r, room };
        }
      }
      if (best.room >= 0) break;
    }
    if (best.room < 0) continue;
    out.push({ shape: n, x: best.x, y: best.y, r: best.r, lines: SHAPES[n](best.x, best.y, best.r) });
  }
  return out;
}
