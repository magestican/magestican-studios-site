

import { down, lit, shade, sheen } from './light.js';

export const INK = '#1d1533';
export const FONT = 'Nunito, "Arial Black", "Arial Rounded MT Bold", Impact, system-ui, sans-serif';
export const GOLD = '#ffd93b';
const TAU = Math.PI * 2;


export function word(g, text, x, y, wanted, colour = '#ffffff', alpha = 1, most = Infinity) {
  g.save();
  g.font = `900 ${wanted}px ${FONT}`;
  const size = wanted * Math.min(1, most / (g.measureText(text).width + wanted * 0.4));
  g.globalAlpha = Math.max(0, alpha);
  g.translate(x, y); g.rotate(-0.05);
  g.textAlign = 'center'; g.lineJoin = 'round';
  g.font = `900 ${size}px ${FONT}`;
  g.lineWidth = size * 0.32; g.strokeStyle = INK; g.strokeText(text, 0, 0);
  
  const half = g.measureText(text).width / 2;
  g.save(); g.beginPath(); g.rect(-half, -size * 0.62, half * 2, size * 0.62); g.clip(); g.lineWidth = size * 0.9; g.strokeText(text, 0, 0); g.restore();
  g.fillStyle = down(g, -size * 0.78, size * 0.12, [[0, '#ffffff'], [0.34, lit(colour, 0.45)], [0.52, colour], [1, shade(colour, 0.24)]]); g.fillText(text, 0, 0);
  g.restore();
}


export const logoUrl = () => new URL('../../art/brand/fight-logo.png', import.meta.url).href;





export function drawLogo(g, img, x, y, wanted, most) {
  if (img && !(img.complete && !img.naturalWidth)) {
    if (!img.complete) return;
    const w = Math.min(most, wanted * 5.4); const h = (w * img.naturalHeight) / img.naturalWidth;
    g.drawImage(img, x - w / 2, Math.max(2, y - wanted * 0.34 - h / 2), w, h);
    return;
  }
  const text = 'Clashwell';
  g.save();
  g.font = `900 ${wanted}px ${FONT}`;
  const size = wanted * Math.min(1, most / (g.measureText(text).width + wanted * 0.5));
  g.translate(x, y); g.rotate(-0.05);
  g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `900 ${size}px ${FONT}`;
  const deep = size * 0.13;
  g.lineWidth = size * 0.42; g.strokeStyle = INK; g.strokeText(text, 0, deep); g.strokeText(text, 0, 0);
  g.lineWidth = size * 0.27; 
  for (let i = 4; i >= 0; i -= 1) { g.strokeStyle = i ? '#7a22c8' : '#b04bff'; g.strokeText(text, 0, (deep * i) / 4); }
  g.lineWidth = size * 0.05; g.strokeStyle = '#6a2a00'; g.strokeText(text, 0, 0);
  g.fillStyle = down(g, -size * 0.78, size * 0.04, [[0, '#fffdf0'], [0.3, '#ffe98a'], [0.5, '#ffc928'], [0.54, '#ff9a1e'], [1, '#ffd95a']]); g.fillText(text, 0, 0);
  g.restore();
}

export function burst(g, x, y, r, cols, turn = 0) {
  cols.forEach((c, k) => {
    const q = r * (1 - k * 0.27);
    const l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, '#ffffff'); l.addColorStop(0.55, lit(c, 0.35)); l.addColorStop(1, c);
    g.fillStyle = l; g.beginPath();
    for (let i = 0; i < 24; i += 1) { const a = (i / 24) * TAU + k * 0.2 + turn; const far = q * (i % 2 ? 0.6 : 1); g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); }
    g.closePath(); g.fill();
    if (!k) { g.lineWidth = r * 0.06; g.strokeStyle = INK; g.stroke(); }
  });
}


export function namePlate(g, b, colour, text) {
  g.fillStyle = down(g, b.y, b.y + b.h, [[0, lit(colour, 0.45)], [0.4, colour], [0.85, shade(colour, 0.42)], [1, lit(colour, 0.15)]]);
  g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, b.h / 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  g.strokeStyle = down(g, b.y, b.y + b.h, [[0, '#fff3c0'], [0.4, '#f2b63a'], [1, '#8a5410']]); g.lineWidth = 2; g.stroke();
  sheen(g, b.x + b.h * 0.32, b.y + b.h * 0.1, b.w - b.h * 0.64, b.h * 0.3, 0.55);
  if (!text) return;
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `900 ${b.h * 0.5}px ${FONT}`;
  const said = [text, b.x + b.w / 2, b.y + b.h * 0.54, b.w - b.h * 0.8];
  g.lineWidth = b.h * 0.13; g.strokeStyle = shade(colour, 0.62); g.strokeText(...said); g.fillStyle = '#ffffff'; g.fillText(...said);
  g.restore();
}
