



import * as THREE from 'three';
import { V, rgb } from './look.js';
import { GLTFLoader } from '../../../web-engine/vendor/three-0.161.0/addons/loaders/GLTFLoader.js';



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
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('acol', f(this.c, 4));
    return g;
  }
}




export const LANCER = { model: 'interceptor', gun: 'interceptor', glow: 0x35f7e6, coat: [[.95, .96, 1], [.95, .96, 1], [.16, .34, .8]], no: '07', alt: { main: 0xe4deff, second: 0x5b46e8, glow: 0xff5c86 } };
export const BULWARK = { model: 'gunner', gun: 'gunner', glow: 0xff6b2c, coat: [[1, .76, .16], [1, .76, .16], [.2, .2, .26]], no: '31', alt: { main: 0x2f74ff, second: 0x23264c, glow: 0x4fe3ff } };
export const WISP = { model: 'duelist', gun: 'interceptor', glow: 0x6dff5e, coat: [[.86, .12, .14], [.86, .12, .14], [.2, .2, .26]], no: '12', alt: { main: 0x6b3fd0, second: 0xf0e6ff, glow: 0xffb52e } };

const MODELS = {}, MOVES = {}, PARTS = /^(hips|waist|chest|pack|head|weapon|(thigh|shin|foot|upper|shoulder|fore|hand)-?1)$/;
export async function loadMachines() {
  await Promise.all(['interceptor', 'gunner', 'duelist'].map(async n => {
    const { scene } = await new GLTFLoader().loadAsync(new URL(`./machines/${n}.glb`, import.meta.url).href), M = MODELS[n] = {};
    scene.traverse(o => { if (PARTS.test(o.name)) M[o.name] = o; });
    MOVES[n] = await (await fetch(new URL(`./machines/${n}.moves.json`, import.meta.url))).json(); 
  }));
}
const meshesOf = bone => bone.isMesh ? [bone] : bone.children.filter(o => o.isMesh && !PARTS.test(o.name));
const shown = m => m.color.clone().convertLinearToSRGB(); 

function partGeometry(bone, paint, { mirror = false, skip } = {}) {
  const p = [], n = [], u = [], c = [], s = mirror ? -1 : 1;
  for (const o of meshesOf(bone)) {
    const name = o.material.name; if (name === skip) continue;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, col = paint[name], glow = name === 'glow' ? 1 : 0;
    for (let i = 0; i < P.count; i++) { const j = mirror ? i - i % 3 + [0, 2, 1][i % 3] : i; p.push(P.getX(j) * s, P.getY(j), P.getZ(j)); n.push(N.getX(j) * s, N.getY(j), N.getZ(j)); u.push(.125, .75); c.push(...col, glow); }
  }
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
  g.setAttribute('position', f(p, 3)); g.setAttribute('normal', f(n, 3)); g.setAttribute('uv', f(u, 2)); g.setAttribute('acol', f(c, 4)); return g;
}

export function buildMech(k, make) {
  const M = MODELS[k.model], paint = {}; 
  for (const b of Object.values(M)) for (const { material: m } of meshesOf(b)) { const q = shown(m); paint[m.name] = [q.r, q.g, q.b]; }
  for (const n of ['main', 'second', 'glow']) if (k[n] !== undefined) paint[n] = rgb(k[n]);
  const g = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent && parent.add(o); return o; };
  const at = (parent, n, dy = 0) => g(parent, M[n].position.x, M[n].position.y + dy, M[n].position.z), put = (grp, bone, how) => make(grp, partGeometry(bone, paint, how));
  const up = M.chest.position.y, foot = partGeometry(M.foot1, paint); foot.computeBoundingBox();
  const leg = { drop: -M.thigh1.position.y, thigh: -M.shin1.position.y, shin: -M.foot1.position.y, foot: -foot.boundingBox.min.y };
  const root = g(null, 0, 0, 0), hips = g(root, 0, leg.drop + leg.thigh + leg.shin + leg.foot, 0), torso = at(hips, 'waist'), J = { root, hips, torso, leg, blade: [8.2, 1.3], moves: MOVES[k.model] };
  put(hips, M.hips); put(torso, M.waist); put(at(torso, 'chest'), M.chest);
  J.head = at(torso, 'head', up); put(J.head, M.head); J.pack = at(torso, 'pack', up); put(J.pack, M.pack);
  for (const [S, s] of [['L', '1'], ['R', '-1']]) {
    const sh = J['sh' + S] = at(torso, 'upper' + s, up), el = J['el' + S] = at(sh, 'fore' + s), hand = J['hd' + S] = at(el, 'hand' + s), plate = J['pl' + S] = at(sh, 'shoulder' + s); plate.quaternion.copy(M['shoulder' + s].quaternion);
    put(sh, M['upper' + s]); put(plate, M['shoulder' + s]); put(el, M['fore' + s]); put(hand, M['hand-1'], { mirror: S === 'L' }); 
    const w = g(hand, S === 'L' ? -.3 : .3, -.86, 0); w.rotation.x = Math.PI / 2; 
    if (S === 'R') { put(w, MODELS[k.gun].weapon); J.muzzle = g(w, 0, .67, 5.35); } else { put(w, MODELS.duelist.weapon, { skip: 'glow' }); J.bladeA = g(w, 0, 0, 1.1); J.bladeB = g(w, 0, 0, 1.1 + J.blade[0]); } 
    const hp = J['hip' + S] = at(hips, 'thigh' + s), kn = J['knee' + S] = at(hp, 'shin' + s), an = J['ank' + S] = at(kn, 'foot' + s); put(hp, M['thigh' + s]); put(kn, M['shin' + s]); put(an, M['foot' + s]);
  }
  const jx = { interceptor: .63, gunner: .96, duelist: .75 }[k.model]; J.jets = [1, -1].map(s => g(J.pack, s * jx * 1.1, -1.9, -1.15)); J.tails = J.jets.map(j => g(j, 0, -.9, -.42)); 
  J.rack = g(torso, -2.4, up + 3, .1);
  return J;
}
