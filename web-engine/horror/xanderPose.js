







export const SPOTS = Object.freeze(['hips', 'upper_arm.L', 'upper_arm.R', 'foot.L', 'foot.R']);

export const BONES = Object.freeze(['spine', 'spine.003', 'spine.006', 'upper_arm.L', 'upper_arm.R', 'forearm.L',
  'forearm.R', 'thigh.L', 'thigh.R', 'foot.L', 'foot.R', 'toe.L', 'toe.R']);
export const FRAME_SIZE = SPOTS.length * 3 + BONES.length * 4;
export const POS_UNIT = 0.0001;
const TURNS = SPOTS.length * 3;

export const spotAt = Object.freeze(Object.fromEntries(SPOTS.map((s, i) => [s, i * 3])));
export const turnAt = Object.freeze(Object.fromEntries(BONES.map((b, i) => [b, TURNS + i * 4])));

const UPPER = Object.freeze(['spine.003', 'spine.006', 'upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R']);

export const emptyPose = () => new Float32Array(FRAME_SIZE);

function bytesOf(b64) {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const s = atob(b64); const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}


export function openClip(c) {
  const ints = new Int16Array(bytesOf(c.data).slice().buffer);
  const data = new Float32Array(ints.length);
  for (let i = 0; i < ints.length; i += 1) data[i] = ints[i] * ((i % FRAME_SIZE) < TURNS ? POS_UNIT : 1 / 32000);
  return { ...c, data };
}


export function sampleClip(clip, phase, out) {
  const at = (((phase % 1) + 1) % 1) * clip.frames;
  const i = Math.floor(at) % clip.frames; const t = at - Math.floor(at);
  const a = i * FRAME_SIZE; const b = ((i + 1) % clip.frames) * FRAME_SIZE;
  const d = clip.data;
  for (let k = 0; k < TURNS; k += 1) out[k] = d[a + k] + (d[b + k] - d[a + k]) * t;
  for (let k = TURNS; k < FRAME_SIZE; k += 4) mixTurn(out, k, d, a + k, d, b + k, t);
  return out;
}


export function sampleShot(clip, seconds, out) {
  const at = Math.max(0, Math.min(1, seconds / clip.seconds)) * (clip.frames - 1);
  const i = Math.min(clip.frames - 2, Math.floor(at)); const t = at - i;
  const a = i * FRAME_SIZE; const b = a + FRAME_SIZE; const d = clip.data;
  for (let k = 0; k < TURNS; k += 1) out[k] = d[a + k] + (d[b + k] - d[a + k]) * t;
  for (let k = TURNS; k < FRAME_SIZE; k += 4) mixTurn(out, k, d, a + k, d, b + k, t);
  return out;
}

function mixTurn(out, o, A, a, B, b, t) {
  const dot = A[a] * B[b] + A[a + 1] * B[b + 1] + A[a + 2] * B[b + 2] + A[a + 3] * B[b + 3];
  const s = dot < 0 ? -t : t; const r = 1 - t;
  const x = A[a] * r + B[b] * s; const y = A[a + 1] * r + B[b + 1] * s;
  const z = A[a + 2] * r + B[b + 2] * s; const w = A[a + 3] * r + B[b + 3] * s;
  const n = 1 / (Math.hypot(x, y, z, w) || 1);
  out[o] = x * n; out[o + 1] = y * n; out[o + 2] = z * n; out[o + 3] = w * n;
}


export function mixPose(out, a, b, t) {
  for (let k = 0; k < TURNS; k += 1) out[k] = a[k] + (b[k] - a[k]) * t;
  for (let k = TURNS; k < FRAME_SIZE; k += 4) mixTurn(out, k, a, k, b, k, t);
  return out;
}


export function mirrorPose(P) {
  const swap = (a, b, n) => { for (let k = 0; k < n; k += 1) { const v = P[a + k]; P[a + k] = P[b + k]; P[b + k] = v; } };
  for (const s of SPOTS) P[spotAt[s] + 1] *= -1;
  for (const s of SPOTS) if (s.endsWith('.L')) swap(spotAt[s], spotAt[s.replace('.L', '.R')], 3);
  for (const b of BONES) { P[turnAt[b]] *= -1; P[turnAt[b] + 2] *= -1; }
  for (const b of BONES) if (b.endsWith('.L')) swap(turnAt[b], turnAt[b.replace('.L', '.R')], 4);
  return P;
}


export function layLeftArm(out, b, t) {
  if (t > 0) for (const bone of ['upper_arm.L', 'forearm.L']) { const k = turnAt[bone]; mixTurn(out, k, out, k, b, k, t); }
  return out;
}


export function layUpper(out, b, t) {
  if (t <= 0) return out;
  for (const bone of UPPER) { const k = turnAt[bone]; mixTurn(out, k, out, k, b, k, t); }
  
  for (const s of ['upper_arm.L', 'upper_arm.R']) {
    for (let j = 0; j < 3; j += 1) {
      const k = spotAt[s] + j; const h = spotAt.hips + j;
      out[k] += (b[k] - b[h] - (out[k] - out[h])) * t;
    }
  }
  return out;
}
