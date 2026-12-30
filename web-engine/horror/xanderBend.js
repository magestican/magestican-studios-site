







const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };


export const BEND = Object.freeze({
  
  hip: Object.freeze({ reach: 0.10, most: 0.85 }),
  knee: Object.freeze({ reach: 0.06, most: 0.5 }),
  elbow: Object.freeze({ reach: 0.045, most: 0.5 }),
});


export function bendShare(joint, d) {
  const { reach, most } = BEND[joint]; const u = Math.min(1, Math.max(0, 1 - d / reach));
  return most * u * u * (3 - 2 * u);
}


function turned(v, p, a, b) {
  const c = dot(a, b); if (c < -0.999) return v;
  const x = cross(a, b); const q = sub(v, p); const y = cross(x, q); const k = dot(x, q) / (1 + c);
  return [0, 1, 2].map((r) => p[r] + q[r] * c + y[r] + x[r] * k);
}







export const COLLAR = Object.freeze({ in: 0.62 });
export function settleCollar(mesh, neck) {
  const V = mesh.positions; let top = -Infinity; let low = Infinity;
  for (let i = 2; i < V.length; i += 3) { top = Math.max(top, V[i]); low = Math.min(low, V[i]); }
  const cut = top - (top - low) * 0.12; let back = 0;
  for (let i = 0; i < V.length; i += 3) if (V[i + 2] >= cut) back = Math.max(back, neck[0] - V[i]);
  if (!(back > 0)) return mesh;
  for (let i = 0; i < V.length; i += 3) {
    const aft = neck[0] - V[i]; if (V[i + 2] < cut || aft <= 0) continue;
    const k = aft / back; V[i] += aft * k * (1 - COLLAR.in);
  }
  relight(mesh);
  return mesh;
}


function relight(m) {
  const V = m.positions;
  for (let t = 0; t < m.indices.length; t += 3) {
    const at = [0, 1, 2].map((k) => m.indices[t + k] * 3); const q = at.map((i) => [V[i], V[i + 1], V[i + 2]]);
    const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))); for (const i of at) for (let r = 0; r < 3; r += 1) m.normals[i + r] = n[r];
  }
}








export function closeJoints(built, metres = 1.763) {
  const part = new Map(built.parts.map((p) => [p.name, p.mesh])); const bone = new Map(built.segments.map((s) => [s.part, s]));
  const DOWN = [0, 0, -1];   
  const bend = (name, p, own, other, shareOf) => {
    const m = part.get(name); if (!m) return;
    const V = m.positions;
    for (let i = 0; i < V.length; i += 3) {
      const v = [V[i], V[i + 1], V[i + 2]]; const w = shareOf(v);
      if (w <= 0) continue;
      const to = turned(v, p, own, other); for (let r = 0; r < 3; r += 1) V[i + r] += (to[r] - v[r]) * w;
    }
    relight(m);
  };
  for (const i of [0, 1]) {
    const ball = part.get(`elbow${i}Ball`); const j = (built.joints || []).find((q) => q.part === `elbow${i}`);
    if (ball && j) { const by = sub(bone.get(`foreArm${i}`).a, j.centre); for (let k = 0; k < ball.positions.length; k += 1) ball.positions[k] += by[k % 3]; }
    for (const [joint, upper, lower] of [['knee', `thigh${i}`, `shin${i}`], ['elbow', `upperArm${i}`, `foreArm${i}`]]) {
      const A = bone.get(upper); const B = bone.get(lower); const p = B.a;
      const a = unit(sub(A.b, A.a)); const b = unit(sub(B.b, B.a));
      bend(upper, p, a, b, (v) => bendShare(joint, dot(sub(p, v), a) * metres));
      bend(lower, p, b, a, (v) => bendShare(joint, dot(sub(v, p), b) * metres));
      bend(`${joint}${i}Ball`, p, b, a, () => 0.5);
    }
    const T = bone.get(`thigh${i}`); const t = unit(sub(T.b, T.a));
    bend(`thigh${i}`, T.a, t, DOWN, (v) => bendShare('hip', dot(sub(v, T.a), t) * metres));
    bend(`hip${i}Ball`, T.a, t, DOWN, () => 0.5);
  }
  return built;
}
