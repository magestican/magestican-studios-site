






export const VIEWS = [
  { aspect: 0.46, fov: 70, foot: -0.5, keys: [[12, 88, 46, 15, 0.5], [15, 68, 42, 15, 0.2], [18, 56, 42, 15, 0.1], [22, 52, 42, 15, 0], [26, 44, 44, 15, 0], [31, 40, 44, 15, 0], [37, 40, 42, 15, 0], [45, 36, 42, 15, 0], [55, 32, 42, 17, 0], [70, 32, 42, 17, 0], [95, 26, 41, 20, 0], [170, 27, 37, 17, 0]] },
  { aspect: 0.587, fov: 64, foot: -0.5, keys: [[12, 88, 38, 21, 0.5], [15, 64, 38, 17, 0.4], [18, 60, 39, 18, 0.2], [22, 56, 40, 14, 0], [26, 48, 38, 15, 0], [31, 44, 38, 15, 0], [37, 40, 38, 17, 0], [45, 40, 38, 17, 0], [55, 38, 37, 16, 0], [70, 32, 37, 16.5, 0], [95, 31, 34, 15, 0], [170, 29, 38, 19, 0]] },
  { aspect: 1, fov: 57, foot: -0.6, keys: [[12, 82, 44, 11, 0.5], [15, 67, 35, 13, 0.5], [18, 56, 32, 11.5, 0.4], [22, 52, 34, 11.5, 0.2], [26, 48, 32, 11.5, 0.2], [31, 48, 32, 11.5, 0], [37, 44, 32, 11.5, 0], [45, 40, 32, 11.5, 0], [55, 40, 30, 11.5, 0], [70, 36, 32, 11.5, 0], [95, 37, 34, 11, 0], [170, 28, 31, 12, 0]] },
  { aspect: 1.6, fov: 50, foot: -0.72, keys: [[12, 88, 38, 21, 0.5], [15, 64, 32, 15, 0.5], [18, 56, 28, 11.5, 0.5], [22, 56, 28, 11.5, 0.2], [26, 52, 28, 11.5, 0.2], [31, 52, 28, 11.5, 0], [37, 48, 28, 11.5, 0], [45, 44, 28, 11.5, 0], [55, 44, 26, 11.5, 0], [70, 40, 26, 11.5, 0], [95, 36, 28, 11.5, 0], [170, 28, 26, 11, 0]] },
];
const HALF = 6.4; 
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function shape(S, d, boost) {
  const K = S.keys; let i = 0; while (i < K.length - 2 && d > K[i + 1][0]) i++;
  const t = clamp((d - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1), [, out, back, up, pivot] = K[i].map((v, k) => mix(v, K[i + 1][k], t));
  return { out: out * Math.PI / 180, back: back + boost * 2, up, pivot, fov: S.fov + boost * 4, foot: S.foot };
}


export function frame({ me, bearing, d, aspect, boost = 0 }) {
  d = clamp(d, 12, 170); 
  let i = 0; while (i < VIEWS.length - 2 && aspect > VIEWS[i + 1].aspect) i++;
  const A = VIEWS[i], B = VIEWS[i + 1], t = clamp((aspect - A.aspect) / (B.aspect - A.aspect), 0, 1), a = shape(A, d, boost), b = shape(B, d, boost), s = {};
  for (const k of Object.keys(a)) s[k] = mix(a[k], b[k], t);
  return place(s, { me, bearing, d });
}

export function place(s, { me, bearing, d }) {
  const fx = Math.sin(bearing), fz = Math.cos(bearing), rx = -fz, rz = fx; 
  const px = me.x + fx * d * s.pivot, pz = me.z + fz * d * s.pivot, c = Math.cos(s.out), n = Math.sin(s.out);
  const x = px + (-fx * c + rx * n) * s.back, z = pz + (-fz * c + rz * n) * s.back, y = s.up;
  
  const look = (mx, mz) => { const ax = mx - x, az = mz - z, l = Math.hypot(ax, az), w = Math.asin(Math.min(0.9, HALF / l)), side = Math.atan2(ax * rx + az * rz, ax * fx + az * fz); return [side - w, side + w, l]; };
  const A = look(me.x, me.z), B = look(me.x + fx * d, me.z + fz * d), lo = Math.min(A[0], B[0]), hi = Math.max(A[1], B[1]), yaw = bearing - (lo + hi) / 2;
  
  const near = Math.min(A[2], B[2]) * Math.cos((hi - lo) / 4), pitch = -Math.atan(y / near) - Math.atan(s.foot * Math.tan(s.fov * Math.PI / 360));
  return { x, y, z, yaw, pitch, fov: s.fov };
}
