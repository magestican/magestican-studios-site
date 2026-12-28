




















export const ENTRANCE = Object.freeze({
  duct: { telegraph: 1.2, burst: 0.35, emerge: 0.9 },
  breach: { telegraph: 2.6, burst: 0.45, emerge: 1.4 },
  drop: { telegraph: 1.8, burst: 0.4, emerge: 1.0 },
});

export const PHASES = Object.freeze(['telegraph', 'burst', 'emerge', 'done']);

export function createEntrance(kind) {
  if (!ENTRANCE[kind]) throw new Error(`unknown entrance kind: ${kind}`);
  return { kind, phase: 'telegraph', t: 0, event: null };
}







export function stepEntrance(e, dt, held = false) {
  if (e.phase === 'done') return e.event ? { ...e, event: null } : e;
  const cfg = ENTRANCE[e.kind];
  const n = { ...e, t: e.t + Math.max(0, dt), event: null };
  const dur = cfg[n.phase];
  if (held && n.phase === 'telegraph') n.t = Math.min(n.t, dur);
  else if (n.t >= dur) {
    n.t -= dur;
    if (n.phase === 'telegraph') { n.phase = 'burst'; n.event = 'burst'; }
    else if (n.phase === 'burst') n.phase = 'emerge';
    else if (n.phase === 'emerge') { n.phase = 'done'; n.event = 'emerged'; }
  }
  n.k = n.phase === 'done' ? 1 : Math.min(1, n.t / ENTRANCE[n.kind][n.phase]);
  return n;
}


export const POUND = Object.freeze({ duct: 0.45, breach: 0.9, drop: 0.45 });







export function pound(kind, n, prev, seed = 0) {
  const base = POUND[kind];
  const s = Math.sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  let g = 0.5 + (s - Math.floor(s));
  const was = prev / base;
  if (prev && Math.abs(g - was) < 0.25) g += was > 1 ? -0.4 : 0.4;
  const drew = prev ? Math.min(1, was / 1.5) : 0.5;
  return { gap: g * base, gain: 0.5 + 0.5 * drew, rate: 1.1 - 0.2 * drew };
}



export function isProtectedPhase(e) {
  return e.phase !== 'done';
}




export const REACH = Object.freeze({ duct: 0.55, breach: 1, drop: 1 });




export function emergeAt(gate, k) {
  const ease = k * k * (3 - 2 * k);
  const from = -0.7;
  const to = REACH[gate.kind] ?? 1;
  const d = from + (to - from) * ease;
  return { x: gate.x + gate.nx * d, z: gate.z + gate.nz * d };
}



export function emergeY(k, ceiling = 2.95) {
  const fall = Math.min(1, k / 0.75);
  return ceiling * (1 - fall * fall);
}


















export function createWithdrawal(kind) {
  if (!ENTRANCE[kind]) throw new Error(`unknown entrance kind: ${kind}`);
  return { kind, phase: 'withdraw', t: 0, k: 0, event: null };
}



export function stepWithdrawal(w, dt) {
  if (w.phase === 'gone') return w.event ? { ...w, event: null } : w;
  const dur = ENTRANCE[w.kind].emerge;
  const n = { ...w, t: w.t + Math.max(0, dt), event: null };
  n.k = Math.min(1, n.t / dur);
  if (n.t >= dur) { n.phase = 'gone'; n.k = 1; n.event = 'gone'; }
  return n;
}



export function withdrawAt(gate, k) {
  return emergeAt(gate, 1 - Math.min(1, Math.max(0, k)));
}
