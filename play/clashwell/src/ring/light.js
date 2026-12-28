





const TAU = Math.PI * 2;

const mixed = new Map();

export function mix(from, to, q) {
  const key = from + to + q;
  if (!mixed.has(key)) {
    const at = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    mixed.set(key, `#${[0, 1, 2].map((i) => Math.round(at(from, i) + (at(to, i) - at(from, i)) * q).toString(16).padStart(2, '0')).join('')}`);
  }
  return mixed.get(key);
}
export const lit = (c, q) => mix(c, '#ffffff', q);
export const shade = (c, q) => mix(c, '#1a0d3a', q);

export function down(g, y0, y1, stops) {
  const l = g.createLinearGradient(0, y0, 0, y1);
  for (const [at, c] of stops) l.addColorStop(at, c);
  return l;
}

const sprites = new Map();
function sprite(key, w, h, draw) {
  if (!sprites.has(key)) {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    draw(canvas.getContext('2d'));
    sprites.set(key, canvas);
  }
  return sprites.get(key);
}


export function glow(g, x, y, rx, ry, colour, alpha) {
  if (alpha <= 0.004) return;
  const img = sprite(`glow${colour}`, 128, 128, (k) => {
    const r = k.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, colour); r.addColorStop(0.35, `${colour}88`); r.addColorStop(1, `${colour}00`);
    k.fillStyle = r; k.fillRect(0, 0, 128, 128);
  });
  g.save();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, alpha);
  g.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
  g.restore();
}


export function beam(g, topX, topY, x, y, spread, colour, alpha) {
  if (alpha <= 0.004) return;
  const img = sprite(`beam${colour}`, 128, 256, (k) => {
    
    const l = k.createLinearGradient(0, 0, 0, 256);
    l.addColorStop(0, `${colour}22`); l.addColorStop(0.7, `${colour}11`); l.addColorStop(1, `${colour}00`);
    k.fillStyle = l;
    for (let i = 1; i <= 12; i += 1) { const q = i / 12; k.beginPath(); k.moveTo(64 - 12 * q, 0); k.lineTo(64 + 12 * q, 0); k.lineTo(64 + 60 * q, 256); k.lineTo(64 - 60 * q, 256); k.closePath(); k.fill(); }
  });
  const h = y - topY;
  g.save();
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, alpha);
  g.transform(1, 0, (x - topX) / h, 1, topX, topY);
  g.drawImage(img, -spread, 0, spread * 2, h);
  g.restore();
}


export function sheen(g, x, y, w, h, alpha) {
  g.fillStyle = down(g, y, y + h, [[0, `rgba(255,255,255,${alpha})`], [1, `rgba(255,255,255,${alpha * 0.26})`]]);
  g.beginPath(); g.roundRect(x, y, w, h, Math.min(w, h) / 2); g.fill();
}


export function kept(keep, key, w, h, ratio, draw) {
  if (keep.key !== key) {
    keep.key = key;
    keep.canvas ??= document.createElement('canvas');
    keep.canvas.width = Math.ceil(w * ratio); keep.canvas.height = Math.ceil(h * ratio);
    const k = keep.canvas.getContext('2d');
    k.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(k);
  }
  return keep.canvas;
}

const fade = (p, last) => Math.min(1, (p.life - p.t) / last);


export function drawSparks(g, list, layer, colours) {
  g.save();
  g.lineCap = 'round';
  for (const p of list) {
    if (p.layer !== layer) continue;
    if (p.kind === 'glass') {
      g.globalAlpha = fade(p, 14);
      const c = Math.cos(p.a) * p.r; const s = Math.sin(p.a) * p.r;
      g.fillStyle = colours[p.v][0]; g.beginPath(); g.moveTo(p.x + c * 1.5, p.y + s * 1.5); g.lineTo(p.x - s, p.y + c); g.lineTo(p.x - c, p.y - s); g.lineTo(p.x + s * 0.7, p.y - c * 0.7); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(p.x + c * 1.2, p.y + s * 1.2); g.lineTo(p.x - s * 0.5, p.y + c * 0.5); g.lineTo(p.x + s * 0.2, p.y - c * 0.2); g.closePath(); g.fill();
    } else if (p.kind === 'fizz') {
      g.globalAlpha = fade(p, 16) * 0.9;
      g.lineWidth = Math.max(1, p.r * 0.35); g.strokeStyle = colours[p.v][1]; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.28, 0, TAU); g.fill();
    } else if (p.kind === 'spark') {
      g.globalAlpha = fade(p, 10);
      for (const [w, long, c] of [[1.7, 4.5, '#ff9a2e'], [0.8, 3.5, '#fffbe0']]) { g.lineWidth = p.r * w; g.strokeStyle = c; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * long, p.y - p.vy * long); g.stroke(); }
    } else if (p.kind === 'dust') {
      const q = p.t / p.life;
      g.globalAlpha = 0.5 * (1 - q); g.fillStyle = '#e9e2ff'; g.beginPath(); g.arc(p.x, p.y, p.r * (0.7 + q), 0, TAU); g.fill();
    } else {
      
      const turn = Math.cos(p.a * 2 + p.t * 0.12);
      g.globalAlpha = fade(p, 30);
      g.fillStyle = colours[p.v][turn > 0 ? 0 : 2];
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillRect(-p.r, -p.r * 0.6 * Math.abs(turn), p.r * 2, p.r * 1.2 * Math.abs(turn) + 0.6); g.restore();
    }
  }
  g.restore();
}
