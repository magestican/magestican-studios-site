








import * as THREE from 'three';

export const DUCT_MOUTH = Object.freeze({
  w: 0.62, h: 0.4,
  ribs: Object.freeze([1, 0.8, 0.64, 0.5]),             
  deep: Object.freeze([1, 0.5, 0.22]),                  
  floor: 1, side: 0.62, roof: 0.34, end: 0.05,
});


export function ductMouthGeometry({ w = DUCT_MOUTH.w, h = DUCT_MOUTH.h } = {}) {
  const M = { ...DUCT_MOUTH, w, h };
  const pos = []; const col = [];
  const quad = (a, b, c, d, s) => {
    for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], 0); col.push(s, s, s); }
  };
  
  const ring = (k) => {
    const x = (M.w / 2) * k; const y = (M.h / 2) * k; const up = (M.h / 2) * (1 - k) * 0.45;
    return [[-x, up - y], [x, up - y], [x, up + y], [-x, up + y]];
  };
  for (let i = 0; i + 1 < M.ribs.length; i += 1) {
    const o = ring(M.ribs[i]); const n = ring(M.ribs[i + 1]); const s = M.deep[i];
    quad(o[0], o[1], n[1], n[0], s * M.floor);
    quad(o[1], o[2], n[2], n[1], s * M.side);
    quad(o[2], o[3], n[3], n[2], s * M.roof);
    quad(o[3], o[0], n[0], n[3], s * M.side);
  }
  quad(...ring(M.ribs[M.ribs.length - 1]), M.end);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
