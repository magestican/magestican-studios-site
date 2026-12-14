


















export const FAR_SHAPES = {
  
  
  flues: {
    aspect: 0.36,
    parts: [
      { rect: [0.22, 0.1, 0.32, 0.9] },
      { rect: [0.14, 0.05, 0.48, 0.07] },
      { rect: [0.54, 0.42, 0.24, 0.03] },
      { rect: [0.7, 0.45, 0.04, 0.03] },
      { rect: [0.62, 0.48, 0.2, 0.15] },
      
      { poly: [[0.6, 0.48], [0.66, 0.44], [0.78, 0.44], [0.84, 0.48]] },
      { rect: [0.66, 0.63, 0.12, 0.02] },
    ],
  },
  
  bells: {
    aspect: 0.45,
    parts: [
      { rect: [0.47, 0, 0.06, 0.56] },
      { poly: [[0.38, 0.55], [0.62, 0.55], [0.69, 0.62], [0.72, 0.77], [0.86, 0.87], [0.86, 0.9], [0.14, 0.9], [0.14, 0.87], [0.28, 0.77], [0.31, 0.62]] },
      { circle: [0.5, 0.91, 0.07] }, 
    ],
  },
  
  spire: {
    aspect: 0.34,
    parts: [
      { poly: [[0.5, 0], [0.6, 0.3], [0.72, 0.62], [0.84, 1], [0.66, 0.92], [0.54, 0.99], [0.4, 0.9], [0.26, 0.98], [0.16, 1], [0.28, 0.62], [0.4, 0.3]] },
      { poly: [[0.58, 0.28], [0.74, 0.24], [0.62, 0.36]] },
      { poly: [[0.31, 0.56], [0.27, 0.65], [0.14, 0.52]] },
    ],
  },
  
  
  summit: {
    aspect: 0.45,
    parts: [
      { circle: [0.5, 0.86, 0.3] },
      { circle: [0.28, 0.79, 0.2] },
      { circle: [0.72, 0.8, 0.2] },
      { circle: [0.4, 0.63, 0.24] },
      { circle: [0.66, 0.6, 0.2] },
      { circle: [0.5, 0.45, 0.22] },
      { circle: [0.32, 0.43, 0.16] },
      { circle: [0.62, 0.3, 0.18] },
      { circle: [0.44, 0.2, 0.16] },
      { circle: [0.54, 0.08, 0.13] },
    ],
  },
};




export function farParts(shape, flip) {
  if (!flip) return shape.parts;
  return shape.parts.map((p) => {
    if (p.rect) return { rect: [1 - p.rect[0] - p.rect[2], p.rect[1], p.rect[2], p.rect[3]] };
    if (p.poly) return { poly: p.poly.map(([u, v]) => [1 - u, v]).reverse() };
    return { circle: [1 - p.circle[0], p.circle[1], p.circle[2]] };
  });
}
export const FAR_PARALLAX = 0.35;
const FAR_H = 0.62; 
const FAR_GAP = 0.85; 
const FAR_OUT = 0.35; 



export function farSilhouettes(camY, scale, fieldW, viewH, imgW, imgH) {
  const h = viewH * FAR_H;
  const w = (h * imgW) / imgH;
  const gap = viewH * FAR_GAP;
  const s = camY * FAR_PARALLAX * scale; 
  const out = [];
  
  const iMin = Math.ceil((s - h) / gap);
  const iMax = Math.floor((s + viewH - h) / gap + h / gap);
  for (let i = iMin; i <= iMax; i++) {
    const y = s - i * gap + (viewH - h);
    if (y >= viewH || y + h <= 0) continue;
    const left = ((i % 2) + 2) % 2 === 0;
    out.push({ x: left ? -w * FAR_OUT : fieldW - w * (1 - FAR_OUT), y, w, h, left });
  }
  return out;
}




export const FAR_SHADE = 0.5;
export const WALL_ALPHA = 0.3;


export const farTint = (tint) => tint.map((c) => Math.round(c * FAR_SHADE));
