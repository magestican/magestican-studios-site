


const ON = [-0.9, -0.6, -0.3, 0.1, 0.4, 0.7].flatMap((f) => [0.3, 0.5].map((u) => [f, u])); 
const PARTS = [[-0.62, 0.4, 0.38, 0.15, 0.16], [0.08, 0.41, 0.34, 0.15, 0.15], [0.55, 0.38, 0.34, 0.18, 0.22]]; 
const LEAF = [0.95, 0.9, 0.38, 0.5, 0.14]; 
const GO = 2 / 12, WIDER = 1.35, CLEAR_FOR = 1; 
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function hides(other, her, lens, wider = 1) {
  const axes = [other.f, other.u, cross(other.f, other.u)], own = (q) => { const d = sub(q, other.p); return axes.map((v) => dot(d, v) / other.size); };
  const L = own(lens), parts = other.leaf ? [...PARTS, LEAF] : PARTS; let n = 0;
  for (const [a, b] of ON) {
    const G = own(her.p.map((v, i) => v + her.size * (a * her.f[i] + b * her.u[i]))), d = sub(L, G);
    if (parts.some(([x, y, ...half]) => {
      const e = [G[0] - x, G[1] - y, G[2]].map((v, i) => v / (half[i] * wider)), q = d.map((v, i) => v / (half[i] * wider)), t = -dot(e, q) / dot(q, q);
      return t > 0.01 && t < 1 && Math.hypot(...e.map((v, i) => v + t * q[i])) < 1;
    })) n++;
  }
  return n / ON.length;
}


export function passer(r, other, her, lens, dt) {
  const hit = r.going ? hides(other, her, lens, WIDER) > 0 : hides(other, her, lens) >= GO - 1e-9;
  r.clear = hit ? 0 : (r.clear ?? 0) + dt;
  return (r.going = hit || (!!r.going && r.clear < CLEAR_FOR));
}


export const clearFor = (ridden, led) => (ridden?.at ? (ridden.where === 'arena' || ridden.at.p[1] > -1.2 ? ridden : null) : led?.at && led.where === 'arena' ? led : null); 
