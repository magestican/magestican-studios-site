



import * as THREE from 'three';
import { V, rgb } from './look.js';
import { HERO, HEAVY, JET } from './forms.js';



export class Builder {
  constructor(hi) { this.hi = hi; this.p = []; this.n = []; this.u = []; this.c = []; this.m = new THREE.Matrix4(); this.k = 0; }
  at(o) {
    const [x, y, z] = o.p || [0, 0, 0], [a, b, c] = o.r || [0, 0, 0];
    this.m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c, o.o)), V(1, 1, 1));
  }
  uv(cell, s, t) {
    const i = .035 + s * .93, j = .035 + t * .93;
    return [(cell % 4 + i) / 4, 1 - ((cell >> 2) + 1 - j) / 2];
  }
  tri(a, b, c, ua, ub, uc, col, glow, ns) {
    const P = [a, b, c].map(v => v.clone().applyMatrix4(this.m));
    let N;
    if (ns) N = ns.map(v => v.clone().transformDirection(this.m));
    else { const f = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(); N = [f, f, f]; }
    [ua, ub, uc].forEach((u, i) => {
      this.p.push(P[i].x, P[i].y, P[i].z); this.n.push(N[i].x, N[i].y, N[i].z);
      this.u.push(u[0], u[1]); this.c.push(col[0], col[1], col[2], glow || 0);
    });
  }
  quad(a, b, c, d, cell, col, glow, ns, uvs) {
    const U = uvs || [this.uv(cell, 0, 0), this.uv(cell, 1, 0), this.uv(cell, 1, 1), this.uv(cell, 0, 1)];
    this.tri(a, b, c, U[0], U[1], U[2], col, glow, ns && [ns[0], ns[1], ns[2]]);
    this.tri(a, c, d, U[0], U[2], U[3], col, glow, ns && [ns[0], ns[2], ns[3]]);
  }
  
  
  box(o) {
    this.at(o);
    const [w, h, d] = o.s, t = o.t || [1, 1], b = o.b || [1, 1], sh = o.sh || [0, 0];
    const col = rgb(o.c ?? 0xffffff), g = o.glow, any = [0, 1, 0, 2][this.k++ % 4];
    const cell = f => (o.cells && o.cells[f] !== undefined) ? o.cells[f] : (o.cell ?? any);
    const c = this.hi ? Math.min(o.ch ?? .16, w * .3, d * .3, h * .3) : 0;
    const ring = (y, inset) => {
      const f = (y + h / 2) / h, hw = w / 2 * (b[0] + (t[0] - b[0]) * f) - inset, hd = d / 2 * (b[1] + (t[1] - b[1]) * f) - inset;
      const ox = sh[0] * f, oz = sh[1] * f, q = (x, z) => V(x + ox, y, z + oz);
      return c ? [q(-hw + c, hd), q(hw - c, hd), q(hw, hd - c), q(hw, -hd + c), q(hw - c, -hd), q(-hw + c, -hd), q(-hw, -hd + c), q(-hw, hd - c)]
        : [q(-hw, hd), q(hw, hd), q(hw, -hd), q(-hw, -hd)];
    };
    const R = c ? [ring(-h / 2, c * .8), ring(-h / 2 + c, 0), ring(h / 2 - c, 0), ring(h / 2, c * .8)] : [ring(-h / 2, 0), ring(h / 2, 0)];
    const names = ['f', 'r', 'b', 'l'], n = R[0].length, edge = col.map(v => Math.min(1, v * 1.18 + .05)), mid = this.uv(0, .5, .5), M = [mid, mid, mid, mid];
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, main = c ? (k === 1 && i % 2 === 0) : true;
      this.quad(R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], main ? cell(names[c ? i / 2 : i]) : 0, main || g ? col : edge, g, null, main ? null : M);
    }
    const cap = (r, up) => {
      const ce = cell(up ? 't' : 'd'), xs = r.map(v => v.x), zs = r.map(v => v.z), x0 = Math.min(...xs), z0 = Math.min(...zs);
      const W = Math.max(...xs) - x0 || 1, D = Math.max(...zs) - z0 || 1, U = v => this.uv(ce, (v.x - x0) / W, 1 - (v.z - z0) / D);
      for (let i = 1; i < n - 1; i++) up ? this.tri(r[0], r[i], r[i + 1], U(r[0]), U(r[i]), U(r[i + 1]), col, g)
        : this.tri(r[0], r[i + 1], r[i], U(r[0]), U(r[i + 1]), U(r[i]), col, g);
    };
    cap(R[R.length - 1], true); cap(R[0], false);
  }
  
  cyl(o) {
    const turn = { x: [0, 0, -Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] }[o.ax || 'y'];
    this.at({ p: o.p, r: o.r || turn });
    const n = this.hi ? (o.n || 14) : Math.min(o.n || 7, 7), h = o.h / 2, col = rgb(o.c ?? 0x3a3d44), cell = o.cell ?? 4, ce = o.cap ?? 0;
    for (let i = 0; i < n; i++) {
      const A = i / n * 6.28319, B = (i + 1) / n * 6.28319, na = V(Math.sin(A), 0, Math.cos(A)), nb = V(Math.sin(B), 0, Math.cos(B));
      const p = (v, r, y) => V(v.x * r, y, v.z * r);
      this.quad(p(na, o.a, -h), p(nb, o.a, -h), p(nb, o.b ?? o.a, h), p(na, o.b ?? o.a, h), cell, col, o.glow, [na, nb, nb, na],
        [this.uv(cell, i / n, 0), this.uv(cell, (i + 1) / n, 0), this.uv(cell, (i + 1) / n, 1), this.uv(cell, i / n, 1)]);
      for (const s of [1, -1]) {
        const r = s > 0 ? (o.b ?? o.a) : o.a, U = v => this.uv(ce, .5 + v.x * .5, .5 + v.z * .5), O = V(0, s * h, 0), m = this.uv(ce, .5, .5);
        s > 0 ? this.tri(O, p(na, r, h), p(nb, r, h), m, U(na), U(nb), col, o.glow) : this.tri(O, p(nb, r, -h), p(na, r, -h), m, U(nb), U(na), col, o.glow);
      }
    }
  }
  
  dome(o) {
    this.at(o);
    const n = this.hi ? 16 : 7, m = this.hi ? 7 : 3, col = rgb(o.c), [a, b, c] = o.s, end = o.end || 1.9;
    const q = (i, j) => { const A = i / n * 6.28319, B = j / m * end; return V(Math.sin(B) * Math.sin(A) * a, Math.cos(B) * b, Math.sin(B) * Math.cos(A) * c); };
    const nn = v => V(v.x / a / a, v.y / b / b, v.z / c / c).normalize();
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const v = [q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), q(i, j)], ce = j === m - 1 ? 0 : (o.cell ?? 0);
      this.quad(...v, ce, col, 0, v.map(nn), v.map((_, k) => this.uv(ce, (i + (k === 1 || k === 2 ? 1 : 0)) / n * 2 % 1.0001, (k < 2 ? 0 : 1))));
    }
  }
  
  
  
  loft(o) {
    this.at(o); const S = o.e ? 2 : 1, K = o.r0, pw = 2 / (o.e || 2), R = [], turn = 6.28319, cutAt = Math.atan(.5) / turn;
    for (let j = 0; j < K.length - 1; j++) for (let s = 0; s < (j === K.length - 2 ? S + 1 : S); s++) { 
      const t = s / S, a = K[Math.max(0, j - 1)], b = K[j], c = K[j + 1], d = K[Math.min(K.length - 1, j + 2)], q = i => { const [w, x, y, z] = [a[i] || 0, b[i] || 0, c[i] || 0, d[i] || 0]; return x + .5 * t * (y - w + t * (2 * w - 5 * x + 4 * y - z + t * (3 * (x - y) + z - w))); };
      R.push([b[0] + (c[0] - b[0]) * t, Math.max(.01, q(1)), Math.max(.01, q(2)), q(3), q(4)]);
    }
    const A = []; if (o.e) { const n = this.hi ? 36 : 12; for (let i = 0; i < n; i++) A.push(i / n); }
    else for (let q = 0; q < 4; q++) { for (let i = 0; i < 5; i++) A.push(q / 4 - cutAt + cutAt * 2 * i / 5); for (let i = 0; i < 2; i++) A.push(q / 4 + cutAt + (.25 - cutAt * 2) * i / 2); }
    const n = A.length, at = a => { const s = Math.sin(a * turn), c = Math.cos(a * turn); if (o.e) return [Math.sign(s) * Math.abs(s) ** pw, Math.sign(c) * Math.abs(c) ** pw]; const k = Math.min(1 / Math.max(Math.abs(s), Math.abs(c)), 1.5 / (Math.abs(s) + Math.abs(c))); return [s * k, c * k]; };
    const P = R.map(([y, w, d, x, z]) => A.map(a => { const [s, c] = at(a); return V(x + s * w, y, z + c * d); })), m = R.length;
    const N = o.e && P.map((r, j) => r.map((_, i) => r[(i + 1) % n].clone().sub(r[(i + n - 1) % n]).cross(P[Math.min(m - 1, j + 1)][i].clone().sub(P[Math.max(0, j - 1)][i])).normalize()));
    const u = this.uv(0, .5, .5), U = [u, u, u, u], main = rgb(o.c ?? 0xffffff), g = o.glow || 0, H = R[m - 1][0] - R[0][0], ce = o.cell ?? [1, 0, 2][this.k++ % 3];
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, a = (((A[i] + (k ? A[k] : A[0] + 1)) / 2) % 1 + 1) % 1, row = j / S; let col = main, gl = g;
      for (const [r0, r1, t0, t1, c, w] of o.lit || []) if (row >= r0 && row < r1 && (t0 <= t1 ? (a >= t0 && a <= t1) || a + 1 <= t1 : a >= t0 || a <= t1)) { col = rgb(c); gl = w; }
      const face = !o.e && i % 7 < 5, s = i % 7, v = q => (R[q][0] - R[0][0]) / H, W = face && !gl ? [this.uv(ce, s / 5, v(j)), this.uv(ce, (s + 1) / 5, v(j)), this.uv(ce, (s + 1) / 5, v(j + 1)), this.uv(ce, s / 5, v(j + 1))] : U;
      this.quad(P[j][i], P[j][k], P[j + 1][k], P[j + 1][i], 0, !o.e && !face && !gl ? col.map(q => Math.min(1, q * 1.1 + .04)) : col, gl, N && [N[j][i], N[j][k], N[j + 1][k], N[j + 1][i]], W);
    }
    for (let i = 1; i < n - 1; i++) { const a = P[m - 1], b = P[0]; this.tri(a[0], a[i], a[i + 1], u, u, u, main, g); this.tri(b[0], b[i + 1], b[i], u, u, u, main, g); }
  }
  
  ring(o) {
    this.at(o); const [f, t] = o.arc || [0, 1], n = Math.max(3, Math.ceil((this.hi ? 44 : 18) * (t - f))), m = this.hi ? 8 : 5, col = rgb(o.c), u = this.uv(0, .5, .5), U = [u, u, u, u];
    const at = (i, j) => { const A = (f + (t - f) * i / n) * 6.28319, B = j / m * 6.28319, k = V(Math.sin(A), -Math.cos(A), 0), q = k.clone().multiplyScalar(Math.cos(B)); q.z = Math.sin(B); return [k.multiplyScalar(o.R).addScaledVector(q, o.a), q]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); this.quad(a[0], b[0], c[0], d[0], 0, col, o.glow || 0, [a[1], b[1], c[1], d[1]], U); }
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('acol', f(this.c, 4));
    return g;
  }
}



export const LEG = { drop: .3, thigh: 4.4, shin: 4.9, foot: .9 };
export const HIP = LEG.drop + LEG.thigh + LEG.shin + LEG.foot;


export const LANCER = { form: HERO, main: 0x10b5ae, light: 0xd9f7f3, dark: 0x23264c, glow: 0x35f7e6, no: '07', alt: { main: 0x5b46e8, light: 0xe4deff, glow: 0xff5c86 } };
export const BULWARK = { form: HEAVY, main: 0xffb11c, light: 0xfff1d2, dark: 0x2d2448, glow: 0xff6b2c, no: '13', alt: { main: 0x2f74ff, light: 0xdbe9ff, glow: 0x4fe3ff } };
export const WISP = { form: JET, main: 0xf23c98, light: 0xffe3f3, dark: 0x2d2152, glow: 0xd07bff, no: '21', alt: { main: 0x7fd63a, light: 0xf0ffd8, glow: 0xd8ff4a } };

export function buildMech(k, hi, make) {
  const F = k.form, g = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent && parent.add(o); return o; };
  const root = g(null, 0, 0, 0), hips = g(root, 0, HIP, 0), torso = g(hips, 0, .65, 0), J = { root, hips, torso, spin: [], reach: F.reach ?? 10, blade: F.blade || [10, 1.4] };
  J.head = g(torso, 0, 4, .1); J.pack = g(torso, 0, 2.6, -1.95);
  const c = { D: k.dark, M: k.main, L: k.light, G: k.glow }, put = (grp, draw) => { const b = new Builder(hi); draw(b); make(grp, b.geometry()); };
  const add = (grp, part, s) => put(grp, b => F[part](b, c, s));
  add(hips, 'hips'); add(torso, 'torso'); add(J.head, 'head');
  put(J.pack, b => { F.pack(b, c); for (const r of F.ring) b.ring({ ...r, c: c.G, glow: 1 }); });
  for (const r of F.ring) { 
    const s = g(J.pack, ...r.p); s.rotation.set(...(r.r || [0, 0, 0])); J.spin.push(s);
    put(s, b => { for (let i = 0; i < r.arms; i++) { const a = i / r.arms; b.ring({ R: r.R + r.a * .35, a: r.a * 1.55, arc: [a, a + .3 / r.arms], c: c.L }); b.ring({ R: r.R + r.a * .35, a: r.a * 1.8, arc: [a + .1 / r.arms, a + .2 / r.arms], c: c.D }); } });
  }
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R';
    const sh = J['sh' + S] = g(torso, s * (F.sx ?? 2.55), 2.95, 0), el = J['el' + S] = g(sh, s * .15, -2.6, 0); add(sh, 'shoulder', s); add(el, 'arm', s);
    const hp = J['hip' + S] = g(hips, s * 1.15, -LEG.drop, 0), kn = J['knee' + S] = g(hp, 0, -LEG.thigh, 0), an = J['ank' + S] = g(kn, 0, -LEG.shin, 0);
    add(hp, 'thigh', s); add(kn, 'shin', s); add(an, 'foot', s);
  }
  J.muzzle = g(J.elR, 0, -J.reach, .6);
  J.bladeA = g(J.elL, 0, -4.3, 0); J.bladeB = g(J.elL, 0, -4.3 - J.blade[0], 0);
  J.jets = [1, -1].map(s => g(J.pack, s * F.jets[0], F.jets[1], F.jets[2])); J.tails = J.jets.map(j => g(j, 0, -.9, -.42)); 
  J.wings = (F.wings || []).flatMap(([x, y, a, l, w]) => [1, -1].map(s => ({ a: g(J.pack, s * x, y, 0), b: g(J.pack, s * (x + Math.sin(a) * l), y + Math.cos(a) * l, -l * .28), w })));
  J.rack = g(torso, 1.9, 4.2, -.6);
  return J;
}
